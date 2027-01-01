import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";
import axios from "axios";

import {
    MatchEvent,
    PROTOCOL_VERSION,
    RoomView,
    ServerMessage,
} from "@conquiztador/core";

import { en } from "app/i18n/en";
import { localPlayerId } from "app/i18n";
import { installMemoryStorage } from "app/testing/memoryStorage";

import { chatStore, setChatDraft, setChatReading } from "./chatStore";
import { gameClient, multiplayerStore } from "./GameClient";

jest.mock("axios");

const post = axios.post as jest.MockedFunction<typeof axios.post>;
const isAxiosError = (axios.isAxiosError as unknown) as jest.Mock;

const TOKEN_KEY = "conquiztador.token";
const USER = { uuid: "u-alice", displayName: "alice", points: 10, avatar: "" };

/** Records what the client sends; tests drive the server side. */
class FakeSocket {
    static readonly OPEN = 1;
    static all: FakeSocket[] = [];

    readyState = 0;
    sent: Record<string, unknown>[] = [];
    closedWith: number | null = null;
    onopen: () => void = () => undefined;
    onmessage: (event: { data: string }) => void = () => undefined;
    onclose: (event: { code: number }) => void = () => undefined;

    constructor(readonly url: string) {
        FakeSocket.all.push(this);
    }

    send(data: string) {
        this.sent.push(JSON.parse(data));
    }

    close(code: number) {
        this.readyState = 3;
        this.closedWith = code;
    }

    // Server side ------------------------------------------------------

    open() {
        this.readyState = FakeSocket.OPEN;
        this.onopen();
    }

    receive(message: ServerMessage | string) {
        this.onmessage({
            data:
                typeof message === "string" ? message : JSON.stringify(message),
        });
    }

    drop(code: number) {
        this.readyState = 3;
        this.onclose({ code });
    }

    /** Opens the socket and welcomes the user, as after a good token. */
    welcome(inRoom = false) {
        this.open();
        this.receive({ type: "welcome", user: USER, inRoom });
    }

    types() {
        return this.sent.map((m) => m.type);
    }
}

const socket = () => FakeSocket.all[FakeSocket.all.length - 1];
const state = () => multiplayerStore.get();
const notice = () => state().notice?.(en);

function room(overrides: Partial<RoomView> = {}): RoomView {
    return ({
        id: "r1",
        name: "Room",
        status: "waiting",
        countdownMs: null,
        seats: [],
        ...overrides,
    } as unknown) as RoomView;
}

let storage: Map<string, string>;

beforeEach(() => {
    jest.useFakeTimers();
    jest.resetAllMocks();
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    isAxiosError.mockImplementation(
        (e) => (e as { isAxiosError?: boolean })?.isAxiosError === true
    );
    storage = installMemoryStorage();
    Object.defineProperty(globalThis, "WebSocket", {
        value: FakeSocket,
        configurable: true,
        writable: true,
    });
    Object.defineProperty(globalThis, "location", {
        value: { protocol: "https:", host: "example.com" },
        configurable: true,
        writable: true,
    });
    FakeSocket.all = [];
    gameClient.onExit = jest.fn();
    gameClient.onMatchEvent = jest.fn();
    gameClient.onMatchLost = jest.fn();
    gameClient.onMatchError = jest.fn();
});

afterEach(() => {
    gameClient.exit();
    jest.useRealTimers();
    jest.restoreAllMocks();
});

describe("withLogin", () => {
    it("acts at once when there's a saved login", () => {
        storage.set(TOKEN_KEY, "tok");
        const action = jest.fn();

        gameClient.withLogin(action);

        expect(action).toHaveBeenCalledTimes(1);
        expect(state().screen).toBe("closed");
    });

    it("asks for a login first, then acts", async () => {
        post.mockResolvedValue({ data: { token: "tok" } });
        const action = jest.fn();

        gameClient.withLogin(action);
        expect(state().screen).toBe("login");
        expect(action).not.toHaveBeenCalled();

        await gameClient.login("a@example.com", "secret");
        expect(action).toHaveBeenCalledTimes(1);
        expect(state().screen).toBe("closed");
        expect(FakeSocket.all).toHaveLength(0);
    });

    it("forgets the action when the player goes back", async () => {
        post.mockResolvedValue({ data: { token: "tok" } });
        const action = jest.fn();

        gameClient.withLogin(action);
        const login = gameClient.login("a@example.com", "secret");
        gameClient.exit();
        await login;

        expect(action).not.toHaveBeenCalled();
        expect(state().screen).toBe("closed");
    });
});

/** Logged in, connected and looking at the room list. */
function openRooms() {
    storage.set(TOKEN_KEY, "tok");
    gameClient.open();
    socket().welcome();
}

describe("opening multiplayer", () => {
    it("asks for a login when there is no token", () => {
        gameClient.open();

        expect(state().screen).toBe("login");
        expect(FakeSocket.all).toHaveLength(0);
    });

    it("connects with a saved token and starts watching rooms", () => {
        storage.set(TOKEN_KEY, "tok");
        gameClient.open();

        expect(state()).toMatchObject({
            screen: "rooms",
            connection: "connecting",
        });
        expect(socket().url).toBe("wss://example.com/ws");

        socket().open();
        expect(socket().sent[0]).toEqual({
            type: "auth",
            token: "tok",
            protocol: PROTOCOL_VERSION,
        });

        socket().receive({ type: "welcome", user: USER, inRoom: false });
        expect(state()).toMatchObject({ connection: "online", user: USER });
        expect(socket().types()).toEqual(["auth", "watchRooms"]);
    });

    it("uses ws:// on plain http", () => {
        ((globalThis as unknown) as {
            location: { protocol: string };
        }).location.protocol = "http:";
        storage.set(TOKEN_KEY, "tok");
        gameClient.open();

        expect(socket().url).toBe("ws://example.com/ws");
    });

    it("ignores messages that aren't JSON", () => {
        openRooms();
        const before = state();

        socket().receive("{oops");

        expect(state()).toBe(before);
    });

    it("sends nothing while the socket isn't open", () => {
        storage.set(TOKEN_KEY, "tok");
        gameClient.open();

        gameClient.leaveRoom();

        expect(socket().sent).toEqual([]);
    });
});

describe("accounts", () => {
    it("logs in, then connects", async () => {
        post.mockResolvedValueOnce({ data: { token: "fresh" } });
        gameClient.open();

        const pending = gameClient.login("a@example.com", "pw");
        expect(state().busy).toBe(true);
        await pending;

        expect(state()).toMatchObject({ busy: false, screen: "rooms" });
        socket().open();
        expect(socket().sent[0]).toMatchObject({
            type: "auth",
            token: "fresh",
        });
    });

    it.each([
        [400, en.account.loginFailed],
        [429, en.account.tooManyLogins],
    ])("explains a failed login (%i)", async (status, message) => {
        post.mockRejectedValueOnce({
            isAxiosError: true,
            response: { status, data: {} },
        });
        gameClient.open();

        await gameClient.login("a@example.com", "bad");

        expect(state()).toMatchObject({ busy: false, screen: "login" });
        expect(notice()).toBe(message);
        expect(FakeSocket.all).toHaveLength(0);
    });

    it("says the server is unreachable on other errors", async () => {
        post.mockRejectedValueOnce(new Error("offline"));
        gameClient.open();

        await gameClient.login("a@example.com", "pw");

        expect(notice()).toBe(en.account.serverUnreachable);
    });

    it.each([
        [{ username: ["taken"] }, en.account.usernameProblem],
        [{ password: ["short"] }, en.account.passwordProblem],
        [{ email: ["taken"] }, en.account.emailProblem],
    ])("explains a rejected registration (%j)", async (data, message) => {
        post.mockRejectedValueOnce({
            isAxiosError: true,
            response: { status: 400, data },
        });
        gameClient.open();
        gameClient.showRegister();

        await gameClient.register("a@example.com", "pw", "ivan");

        expect(state().screen).toBe("register");
        expect(notice()).toBe(message);
    });

    it("registers, then asks to check the email", async () => {
        post.mockResolvedValueOnce({ data: {} });
        gameClient.open();
        gameClient.showRegister();

        await gameClient.register("a@example.com", "pw", "");

        expect(state().screen).toBe("login");
        expect(notice()).toBe(en.account.checkEmail("a@example.com"));
        expect(FakeSocket.all).toHaveLength(0);
    });

    it("confirms the email from a link", async () => {
        post.mockResolvedValueOnce({ data: {} });

        await gameClient.openLink({ kind: "confirm", uid: "MQ", token: "t" });

        expect(state()).toMatchObject({ screen: "login", busy: false });
        expect(notice()).toBe(en.account.confirmed);
    });

    it("sets a new password from a link, logging out", async () => {
        localStorage.setItem(TOKEN_KEY, "old");
        post.mockResolvedValueOnce({ data: {} });
        await gameClient.openLink({ kind: "reset", uid: "MQ", token: "t" });
        expect(state().screen).toBe("reset");

        await gameClient.resetPassword("new-password");

        expect(state().screen).toBe("login");
        expect(notice()).toBe(en.account.passwordChanged);
        expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
    });

    it("switches between the login and register forms, clearing notices", async () => {
        post.mockRejectedValueOnce(new Error("offline"));
        gameClient.open();
        await gameClient.login("a@example.com", "pw");

        gameClient.showRegister();
        expect(state()).toMatchObject({ screen: "register", notice: null });

        gameClient.showLogin();
        expect(state().screen).toBe("login");
    });

    it("logout forgets the token and closes the socket", () => {
        openRooms();
        const s = socket();

        gameClient.logout();

        expect(storage.has(TOKEN_KEY)).toBe(false);
        expect(s.closedWith).toBe(1000);
        expect(state()).toMatchObject({ screen: "login", user: null });
    });

    it("keeps the login when the accounts service is unavailable", () => {
        storage.set(TOKEN_KEY, "tok");
        gameClient.open();
        socket().open();

        socket().drop(4005);

        expect(storage.get(TOKEN_KEY)).toBe("tok");
        expect(state().screen).toBe("rooms");
        expect(state().lost(en)).toBe(en.rooms.disconnected);
    });

    it("a rejected token sends the player back to the login", () => {
        openRooms();

        socket().drop(4001);

        expect(storage.has(TOKEN_KEY)).toBe(false);
        expect(state().screen).toBe("login");
    });
});

describe("rooms", () => {
    it("forwards room commands to the server", () => {
        openRooms();
        const settings = { rounds: 5 } as never;

        gameClient.createRoom("Mine", "", settings);
        gameClient.createRoom("Secret", "pw", settings);
        gameClient.joinRoom("r1");
        gameClient.joinRoom("r2", "pw");
        gameClient.updateSettings({ rounds: 7 });
        gameClient.setSeat(1, { kind: "open" } as never);
        gameClient.lock();
        gameClient.unlock();
        gameClient.leaveRoom();

        expect(socket().sent.slice(2)).toEqual([
            { type: "createRoom", name: "Mine", settings },
            { type: "createRoom", name: "Secret", password: "pw", settings },
            { type: "joinRoom", roomId: "r1" },
            { type: "joinRoom", roomId: "r2", password: "pw" },
            { type: "updateSettings", settings: { rounds: 7 } },
            { type: "setSeat", index: 1, seat: { kind: "open" } },
            { type: "lockRoom" },
            { type: "unlockRoom" },
            { type: "leaveRoom" },
        ]);
    });

    it("mirrors the room list", () => {
        openRooms();
        const rooms = [{ id: "r1" }] as never;

        socket().receive({ type: "rooms", rooms });

        expect(state().rooms).toEqual(rooms);
    });

    it("enters a room, clearing list notices, and tracks the countdown", () => {
        openRooms();
        socket().receive({ type: "error", code: "room_full", message: "" });
        expect(notice()).toBe(en.rooms.errors.room_full);
        jest.setSystemTime(1_000_000);

        socket().receive({ type: "room", room: room() });
        expect(state()).toMatchObject({
            screen: "room",
            notice: null,
            countdownEndsAt: null,
        });

        socket().receive({ type: "error", code: "not_author", message: "" });
        socket().receive({ type: "room", room: room({ countdownMs: 3000 }) });
        expect(state().countdownEndsAt).toBe(1_003_000);
        expect(notice()).toBe(en.rooms.errors.not_author);

        gameClient.dismissNotice();
        expect(state().notice).toBeNull();
    });

    it("falls back to a generic message for unknown error codes", () => {
        openRooms();

        socket().receive({
            type: "error",
            code: "mystery",
            message: "",
        } as never);

        expect(notice()).toBe(en.rooms.errors.invalid);
    });

    it.each([
        ["removed", en.rooms.removed],
        ["closed", en.rooms.closed],
        ["left", undefined],
    ] as const)(
        "leaving a room (%s) goes back to the list",
        (reason, message) => {
            openRooms();
            socket().receive({ type: "room", room: room() });

            socket().receive({ type: "roomLeft", roomId: "r1", reason });

            expect(state()).toMatchObject({ screen: "rooms", room: null });
            expect(notice()).toBe(message);
            expect(socket().types().slice(-1)[0]).toBe("watchRooms");
        }
    );

    it("updates the points balance", () => {
        openRooms();

        socket().receive({ type: "balance", points: 99 });

        expect(state().user.points).toBe(99);
    });

    it("ignores a balance before the welcome and pongs", () => {
        storage.set(TOKEN_KEY, "tok");
        gameClient.open();
        socket().open();
        const before = state();

        socket().receive({ type: "balance", points: 99 });
        socket().receive({ type: "pong" });

        expect(state()).toBe(before);
    });
});

describe("matches", () => {
    const started = ({
        kind: "started",
        you: "u-alice",
        state: {},
    } as unknown) as MatchEvent;

    function inMatch() {
        openRooms();
        socket().receive({ type: "room", room: room() });
        socket().receive({ type: "match", event: started });
    }

    it("shows the match when it starts and forwards every event", () => {
        inMatch();

        expect(state().screen).toBe("match");
        expect(localPlayerId()).toBe("u-alice");
        const other = { kind: "roundEnd" } as MatchEvent;
        socket().receive({ type: "match", event: other });
        expect(gameClient.onMatchEvent).toHaveBeenCalledWith(started);
        expect(gameClient.onMatchEvent).toHaveBeenCalledWith(other);
    });

    it("forwards match input", () => {
        inMatch();

        gameClient.selectRegion("sofia");
        gameClient.answer(2);
        gameClient.usePowerUp("fortify", "varna");
        gameClient.usePowerUp("scout");

        expect(socket().sent.slice(-4)).toEqual([
            { type: "selectRegion", regionId: "sofia" },
            { type: "answer", value: 2 },
            { type: "usePowerUp", kind: "fortify", regionId: "varna" },
            { type: "usePowerUp", kind: "scout" },
        ]);
    });

    it("hands errors to the match screen", () => {
        inMatch();

        socket().receive({ type: "error", code: "invalid", message: "no" });

        expect(gameClient.onMatchError).toHaveBeenCalledWith("invalid", "no");
        expect(state().notice).toBeNull();
    });

    it("keeps the match screen while the room updates in the background", () => {
        inMatch();

        socket().receive({
            type: "room",
            room: room({ name: "Renamed", status: "playing" }),
        });
        expect(state()).toMatchObject({ screen: "match" });
        expect(state().room.name).toBe("Renamed");

        socket().receive({ type: "roomLeft", roomId: "r1", reason: "closed" });
        expect(state()).toMatchObject({ screen: "match", room: null });
    });

    it("quitting a multiplayer match goes back to the room list", () => {
        inMatch();

        gameClient.quitMatch();

        expect(state()).toMatchObject({ screen: "rooms", room: null });
        expect(socket().types().slice(-2)).toEqual(["leaveRoom", "watchRooms"]);
    });

    it("after the match: back to the room, the list, or the menu", () => {
        inMatch();

        gameClient.afterMatch("again");
        expect(state().screen).toBe("room");

        socket().receive({ type: "roomLeft", roomId: "r1", reason: "closed" });
        gameClient.afterMatch("again");
        expect(state().screen).toBe("rooms");

        gameClient.afterMatch("menu");
        expect(state().screen).toBe("closed");
        expect(gameClient.onExit).toHaveBeenCalled();
    });

    it("reconnects to a running match after a drop", () => {
        inMatch();
        const first = socket();

        first.drop(1006);
        expect(state()).toMatchObject({
            screen: "match",
            connection: "offline",
            reconnecting: true,
        });

        jest.advanceTimersByTime(1500);
        expect(socket()).not.toBe(first);
        socket().welcome(true);
        socket().receive({ type: "room", room: room({ status: "playing" }) });
        expect(state().screen).toBe("match");
        expect(state()).toMatchObject({
            connection: "online",
            reconnecting: false,
        });
        expect(gameClient.onMatchLost).not.toHaveBeenCalled();
    });

    it("gives up on the match after the reconnect window", () => {
        inMatch();

        for (let i = 0; i < 60; i++) {
            socket().drop(1006);
            jest.advanceTimersByTime(1500);
        }
        socket().drop(1006);

        expect(state()).toMatchObject({
            screen: "rooms",
            reconnecting: false,
            room: null,
        });
        expect(state().lost(en)).toBe(en.rooms.disconnected);
        expect(gameClient.onMatchLost).toHaveBeenCalled();
    });

    it("notices a connection that went silent", () => {
        inMatch();
        const first = socket();

        jest.advanceTimersByTime(10_000);
        expect(first.types().slice(-1)).toEqual(["ping"]);
        first.receive({ type: "pong" });
        jest.advanceTimersByTime(10_000);
        expect(state().reconnecting).toBe(false);

        jest.advanceTimersByTime(10_000);
        expect(state()).toMatchObject({ screen: "match", reconnecting: true });
        expect(first.closedWith).toBe(1000);
        jest.advanceTimersByTime(1500);
        expect(socket()).not.toBe(first);
    });

    it("retries a connection attempt that hangs", () => {
        inMatch();
        socket().drop(1006);
        jest.advanceTimersByTime(1500);
        const hanging = socket();

        jest.advanceTimersByTime(10_000 + 1500);

        expect(socket()).not.toBe(hanging);
    });

    it("goes to the room list when the match is gone after a reconnect", () => {
        inMatch();
        socket().drop(1006);
        jest.advanceTimersByTime(1500);

        socket().welcome(false);

        expect(gameClient.onMatchLost).toHaveBeenCalled();
        expect(state()).toMatchObject({ screen: "rooms", room: null });
        expect(notice()).toBe(en.rooms.gone);
        expect(socket().types().slice(-1)).toEqual(["watchRooms"]);
    });

    it("goes back to the room when the match ended while offline", () => {
        inMatch();
        socket().drop(1006);
        jest.advanceTimersByTime(1500);

        socket().welcome(true);
        socket().receive({ type: "room", room: room() });

        expect(gameClient.onMatchLost).toHaveBeenCalled();
        expect(state().screen).toBe("room");
    });

    it("keeps the results on screen when the room is gone", () => {
        inMatch();
        socket().receive({
            type: "match",
            event: { kind: "gameOver" } as MatchEvent,
        });
        socket().drop(1006);
        jest.advanceTimersByTime(1500);

        socket().welcome(false);

        expect(gameClient.onMatchLost).not.toHaveBeenCalled();
        expect(state()).toMatchObject({ screen: "match", room: null });
    });

    it("doesn't fight another window that took over", () => {
        inMatch();

        socket().drop(4004);

        expect(state().lost(en)).toBe(en.rooms.replaced);
        expect(state().reconnecting).toBe(false);
        jest.advanceTimersByTime(1500);
        expect(FakeSocket.all).toHaveLength(1);
    });

    it("a drop on the room list offers a manual reconnect", () => {
        openRooms();

        socket().drop(1006);
        expect(state()).toMatchObject({
            screen: "rooms",
            connection: "offline",
        });
        expect(state().lost(en)).toBe(en.rooms.disconnected);

        gameClient.reconnect();
        expect(FakeSocket.all).toHaveLength(2);
        expect(state().lost).toBeNull();
    });

    it("reconnect without a token goes to the login", () => {
        openRooms();
        socket().drop(1006);
        storage.clear();

        gameClient.reconnect();

        expect(state().screen).toBe("login");
    });

    it("ignores the close of a socket it replaced itself", () => {
        openRooms();
        const old = socket();
        gameClient.reconnect();

        old.drop(1006);

        expect(state().lost).toBeNull();
    });
});

describe("single player", () => {
    const settings = { rounds: 3 } as never;

    it("asks for a login first, then starts after it", async () => {
        post.mockResolvedValueOnce({ data: { token: "fresh" } });

        gameClient.startSolo(settings);
        expect(state()).toMatchObject({ mode: "solo", screen: "login" });

        await gameClient.login("a@example.com", "pw");
        expect(state().screen).toBe("solo");
        socket().welcome();

        expect(socket().sent.slice(1)).toEqual([
            { type: "startSolo", settings },
        ]);
    });

    it("starts right away on an open connection", () => {
        openRooms();

        gameClient.startSolo(settings);

        expect(state().screen).toBe("solo");
        expect(socket().sent.slice(-1)[0]).toEqual({
            type: "startSolo",
            settings,
        });
    });

    it("keeps the waiting screen while its room updates", () => {
        storage.set(TOKEN_KEY, "tok");
        gameClient.startSolo(settings);
        socket().welcome();

        socket().receive({ type: "room", room: room() });
        socket().receive({ type: "roomLeft", roomId: "r1", reason: "closed" });

        expect(state()).toMatchObject({ screen: "solo", room: null });
    });

    it("quitting mid-match gives up the seat before closing", () => {
        storage.set(TOKEN_KEY, "tok");
        gameClient.startSolo(settings);
        socket().welcome();
        socket().receive({ type: "room", room: room() });

        gameClient.quitMatch();

        expect(socket().types().slice(-1)).toEqual(["leaveRoom"]);
        expect(socket().closedWith).toBe(1000);
    });

    it("quitting or playing again leaves the server's screens", () => {
        storage.set(TOKEN_KEY, "tok");
        gameClient.startSolo(settings);
        socket().welcome();

        gameClient.afterMatch("again");
        expect(state().screen).toBe("closed");

        gameClient.quitMatch();
        expect(gameClient.onExit).toHaveBeenCalled();
        expect(socket().closedWith).toBe(1000);
    });
});

describe("settings and leaderboards", () => {
    it("open without a connection and lead back to where they came from", () => {
        openRooms();
        const rooms = socket();

        gameClient.openPage("leaderboard");
        expect(rooms.closedWith).toBe(1000);
        gameClient.openPage("settings");
        expect(state()).toMatchObject({ screen: "settings", user: USER });

        gameClient.back();
        expect(state().screen).toBe("rooms");
        expect(socket()).not.toBe(rooms);

        gameClient.exit();
        gameClient.openPage("settings");
        gameClient.back();
        expect(state().screen).toBe("closed");
        expect(gameClient.onExit).toHaveBeenCalledTimes(2);
    });

    it("come back after logging in", async () => {
        post.mockResolvedValue({ data: { token: "tok" } });
        gameClient.openPage("settings");
        expect(state().screen).toBe("login");

        await gameClient.login("a@example.com", "secret");
        expect(state().screen).toBe("settings");

        gameClient.loginExpired();
        expect(state().screen).toBe("login");
        expect(notice()).toMatch(/logged out/);
        expect(storage.has(TOKEN_KEY)).toBe(false);

        await gameClient.login("a@example.com", "secret");
        expect(state().screen).toBe("settings");
    });

    it("forget the login of a deleted account", () => {
        storage.set(TOKEN_KEY, "tok");
        gameClient.openPage("settings");

        gameClient.accountDeleted();

        expect(storage.has(TOKEN_KEY)).toBe(false);
        expect(state()).toMatchObject({ screen: "login", user: null });
        expect(notice()).toBe("Your account was deleted.");
    });
});

describe("chat", () => {
    const BOB = { uuid: "u-bob", displayName: "bob", avatar: "" };
    const say = (id: number, text: string, from = BOB) =>
        socket().receive({ type: "chat", message: { id, from, text } });
    const texts = () => chatStore.get().messages.map((m) => m.text);

    beforeEach(() => {
        openRooms();
        socket().receive({ type: "room", room: room({ id: "r1" }) });
    });
    afterEach(() => {
        setChatReading(false);
        enterAnotherRoom();
    });
    const enterAnotherRoom = () =>
        socket().receive({ type: "room", room: room({ id: "other" }) });

    it("collects messages and counts the unread ones", () => {
        say(1, "hi");
        say(2, "mine", USER);
        expect(texts()).toEqual(["hi", "mine"]);
        expect(chatStore.get().unread).toBe(1);

        setChatReading(true);
        say(3, "seen");
        expect(chatStore.get().unread).toBe(0);
    });

    it("keeps the messages in the same room and drops them in another", () => {
        say(1, "hi");
        socket().receive({ type: "room", room: room({ id: "r1" }) });
        expect(texts()).toEqual(["hi"]);

        enterAnotherRoom();
        expect(texts()).toEqual([]);

        socket().receive({
            type: "chatHistory",
            messages: [{ id: 7, from: BOB, text: "earlier" }],
        });
        expect(texts()).toEqual(["earlier"]);
        expect(chatStore.get().unread).toBe(0);
    });

    it("sends, and gives the text back when it was too fast", () => {
        setChatDraft("hello");
        gameClient.sendChat("hello");
        expect(socket().sent).toContainEqual({
            type: "sendChat",
            text: "hello",
        });
        expect(chatStore.get().draft).toBe("");

        socket().receive({ type: "error", code: "chat_too_fast", message: "" });
        expect(chatStore.get()).toMatchObject({
            draft: "hello",
            tooFast: true,
        });
        expect(state().notice).toBeNull();
    });

    it("keeps the text while offline", () => {
        setChatDraft("hello");
        socket().readyState = 3;

        gameClient.sendChat("hello");

        expect(chatStore.get().draft).toBe("hello");
    });
});

/** @jest-environment jsdom */
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";
import {
    act,
    cleanup,
    fireEvent,
    render,
    screen,
} from "@testing-library/react";
import {
    ALL_POWER_UPS,
    Difficulty,
    RoomSettings,
    RoomSummary,
    RoomView,
} from "@conquiztador/core";

import { era, setEra } from "app/era";
import { setLanguage } from "app/i18n";
import { gameClient, MultiplayerState, multiplayerStore } from "./GameClient";
import { MultiplayerView } from "./MultiplayerView";

const ALICE = {
    uuid: "u-alice",
    displayName: "alice",
    points: 1234,
    avatar: "",
};
const SETTINGS: RoomSettings = {
    map: "bulgaria",
    rounds: 5,
    placement: "draft",
    seats: 2,
    language: "en",
    powerUps: ALL_POWER_UPS,
    category: "any",
    neutralForces: true,
};

const INITIAL = multiplayerStore.get();

function show(state: Partial<MultiplayerState>) {
    render(<MultiplayerView />);
    act(() => multiplayerStore.set({ ...INITIAL, ...state }));
}

/** Logged in, online, on the given screen. */
function online(state: Partial<MultiplayerState> = {}) {
    show({
        screen: "rooms",
        connection: "online",
        user: ALICE,
        ...state,
    });
}

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const field = (label: string | RegExp) =>
    screen.getByLabelText(label) as HTMLInputElement;

function summary(overrides: Partial<RoomSummary> = {}): RoomSummary {
    return {
        id: "r1",
        name: "Open room",
        author: "bob",
        hasPassword: false,
        status: "waiting",
        settings: SETTINGS,
        filled: 1,
        ...overrides,
    };
}

function room(overrides: Partial<RoomView> = {}): RoomView {
    return {
        id: "r1",
        name: "Alice's room",
        hasPassword: false,
        authorUuid: ALICE.uuid,
        status: "waiting",
        settings: SETTINGS,
        countdownMs: null,
        seats: [
            {
                kind: "open",
                player: { uuid: ALICE.uuid, displayName: "alice", avatar: "" },
            },
            { kind: "open", player: null },
        ],
        ...overrides,
    };
}

let calls: Record<string, jest.Mock>;

beforeEach(() => {
    setLanguage("en");
    setEra("modern");
    calls = {};
    for (const method of [
        "exit",
        "logout",
        "login",
        "register",
        "showLogin",
        "showRegister",
        "showForgotPassword",
        "requestPasswordReset",
        "resetPassword",
        "reconnect",
        "dismissNotice",
        "createRoom",
        "joinRoom",
        "leaveRoom",
        "updateSettings",
        "setSeat",
        "lock",
        "unlock",
    ] as const) {
        calls[method] = jest
            .spyOn(gameClient, method)
            .mockImplementation(() => undefined) as jest.Mock;
    }
});

afterEach(() => {
    cleanup();
    multiplayerStore.set(INITIAL);
    jest.restoreAllMocks();
});

describe("visibility", () => {
    it("renders nothing while closed or during a match", () => {
        show({ screen: "closed" });
        expect(document.body.textContent).toBe("");

        act(() => multiplayerStore.set({ ...INITIAL, screen: "match" }));
        expect(document.body.textContent).toBe("");
    });

    it("shows a banner while a match reconnects", () => {
        show({ screen: "match", reconnecting: true });

        expect(
            screen.getByText("Connection lost — reconnecting…")
        ).toBeTruthy();
    });
});

describe("account forms", () => {
    it("logs in", () => {
        show({ screen: "login" });

        fireEvent.change(field("Email"), { target: { value: "a@b.c" } });
        fireEvent.change(field("Password"), { target: { value: "pw" } });
        fireEvent.click(button("Log in"));

        expect(calls.login).toHaveBeenCalledWith("a@b.c", "pw");
    });

    it("registers with an optional player name", () => {
        show({ screen: "register" });

        fireEvent.change(field("Email"), { target: { value: "a@b.c" } });
        fireEvent.change(field("Player name (optional)"), {
            target: { value: "ivan" },
        });
        fireEvent.change(field("Password"), { target: { value: "pw" } });
        fireEvent.change(field("Repeat password"), {
            target: { value: "pw" },
        });
        fireEvent.click(button("Create account"));

        expect(calls.register).toHaveBeenCalledWith("a@b.c", "pw", "ivan");
    });

    it("won't register or reset with passwords that differ", () => {
        for (const [shown, label, submit] of [
            ["register", "Password", "Create account"],
            ["reset", "New password", "Change password"],
        ] as const) {
            show({ screen: shown });
            if (shown === "register")
                fireEvent.change(field("Email"), {
                    target: { value: "a@b.c" },
                });
            fireEvent.change(field(label), { target: { value: "one" } });
            fireEvent.change(field("Repeat password"), {
                target: { value: "two" },
            });
            fireEvent.click(button(submit));

            expect(screen.getByRole("alert").textContent).toBe(
                "The passwords don't match."
            );
            cleanup();
        }
        expect(calls.register).not.toHaveBeenCalled();
        expect(calls.resetPassword).not.toHaveBeenCalled();
    });

    it("sets a new password typed twice", () => {
        show({ screen: "reset" });

        fireEvent.change(field("New password"), { target: { value: "pw" } });
        fireEvent.change(field("Repeat password"), {
            target: { value: "pw" },
        });
        fireEvent.click(button("Change password"));

        expect(calls.resetPassword).toHaveBeenCalledWith("pw");
    });

    it("asks for a reset link", () => {
        show({ screen: "login" });
        fireEvent.click(button("Forgot your password?"));
        expect(calls.showForgotPassword).toHaveBeenCalled();

        act(() => multiplayerStore.set((s) => ({ ...s, screen: "forgot" })));
        fireEvent.change(field("Email"), { target: { value: "a@b.c" } });
        fireEvent.click(button("Email me a link"));

        expect(calls.requestPasswordReset).toHaveBeenCalledWith("a@b.c");
    });

    it("switches between the forms", () => {
        show({ screen: "login" });
        fireEvent.click(button("New here? Create an account"));
        expect(calls.showRegister).toHaveBeenCalled();

        act(() => multiplayerStore.set((s) => ({ ...s, screen: "register" })));
        fireEvent.click(button("Already have an account? Log in"));
        expect(calls.showLogin).toHaveBeenCalled();
    });

    it("disables submitting while a request runs", () => {
        show({ screen: "login", busy: true });

        expect((button("Log in") as HTMLButtonElement).disabled).toBe(true);
    });

    it("shows notices, dismissed by clicking", () => {
        show({ screen: "login", notice: (m) => m.account.loginFailed });

        fireEvent.click(screen.getByText("Wrong email or password."));

        expect(calls.dismissNotice).toHaveBeenCalled();
    });

    it("goes back to the menu", () => {
        show({ screen: "login" });

        fireEvent.click(button("Back"));

        expect(calls.exit).toHaveBeenCalled();
    });
});

describe("connection", () => {
    it("shows the account and logs out", () => {
        online();

        expect(screen.getByText(/Logged in as alice/)).toBeTruthy();
        expect(screen.getByText(/1,234 points/)).toBeTruthy();
        fireEvent.click(button("Log out"));
        expect(calls.logout).toHaveBeenCalled();
    });

    it("says it's connecting or reconnecting", () => {
        show({ screen: "rooms", connection: "connecting" });
        expect(screen.getByText("Connecting…")).toBeTruthy();

        act(() => multiplayerStore.set((s) => ({ ...s, reconnecting: true })));
        expect(
            screen.getByText("Connection lost — reconnecting…")
        ).toBeTruthy();
    });

    it("offers to reconnect after losing the connection", () => {
        show({ screen: "rooms", lost: (m) => m.rooms.disconnected });

        expect(
            screen.getByText("Lost connection to the game server.")
        ).toBeTruthy();
        fireEvent.click(button("Reconnect"));
        expect(calls.reconnect).toHaveBeenCalled();
    });

    it("waits for a single-player match", () => {
        online({ screen: "solo" });

        expect(screen.getByText("Starting your match…")).toBeTruthy();
    });
});

describe("room list", () => {
    it("says when there are no rooms", () => {
        online();

        expect(screen.getByText("No rooms yet. Create one!")).toBeTruthy();
    });

    it("lists rooms and joins an open one", () => {
        online({ rooms: [summary()] });

        expect(screen.getByText("Open room")).toBeTruthy();
        expect(
            screen.getByText(/by bob · Bulgaria · 5 rounds · EN · One of each/)
        ).toBeTruthy();
        expect(screen.getByText("1/2")).toBeTruthy();
        fireEvent.click(button("Join"));

        expect(calls.joinRoom).toHaveBeenCalledWith("r1");
    });

    it("blocks full, locked and playing rooms", () => {
        online({
            rooms: [
                summary({ id: "a", filled: 2 }),
                summary({ id: "b", status: "countdown" }),
                summary({ id: "c", status: "playing" }),
            ],
        });

        for (const name of ["Full", "Locked", "Playing"])
            expect((button(name) as HTMLButtonElement).disabled).toBe(true);
    });

    it("asks for the password of a protected room", () => {
        online({ rooms: [summary({ hasPassword: true, name: "Secret" })] });

        fireEvent.click(button("Join"));
        fireEvent.change(field("This room needs a password"), {
            target: { value: "pw" },
        });
        fireEvent.click(button("Join"));

        expect(calls.joinRoom).toHaveBeenCalledWith("r1", "pw");
    });

    it("cancels joining a protected room", () => {
        online({ rooms: [summary({ hasPassword: true })] });

        fireEvent.click(button("Join"));
        fireEvent.click(button("Cancel"));

        expect(screen.getByText("Rooms")).toBeTruthy();
        expect(calls.joinRoom).not.toHaveBeenCalled();
    });

    it("creates a room with a default name and chosen settings", () => {
        online();

        fireEvent.click(button("Create room"));
        expect(field("Room name").value).toBe("alice's room");
        fireEvent.change(field("Password (optional)"), {
            target: { value: "pw" },
        });
        fireEvent.click(button("4"));
        fireEvent.click(button("Bulgarian"));
        fireEvent.click(button("Random"));
        fireEvent.click(button("Short · 3"));
        fireEvent.click(button("Create room"));

        expect(calls.createRoom).toHaveBeenCalledWith("alice's room", "pw", {
            ...SETTINGS,
            seats: 4,
            language: "bg",
            placement: "random",
            rounds: 3,
        });
    });

    it("creates a medieval room, explaining the mode and the map", () => {
        online();

        fireEvent.click(button("Create room"));
        expect(screen.queryByRole("button", { name: "Iberia" })).toBeNull();
        fireEvent.click(button("Medieval"));
        expect(screen.getByText(/Historic realms, thrones/)).toBeTruthy();
        expect(screen.getByText(/^32 lands of tsars/)).toBeTruthy();
        fireEvent.click(button("Iberia"));
        fireEvent.click(button("Create room"));

        expect(calls.createRoom.mock.calls[0][2]).toMatchObject({
            map: "iberia",
        });
    });

    it("cancels creating a room", () => {
        online();

        fireEvent.click(button("Create room"));
        fireEvent.click(button("Cancel"));

        expect(screen.getByText("No rooms yet. Create one!")).toBeTruthy();
    });
});

describe("room", () => {
    it("takes the style of its map, and drops it back in the list", () => {
        online({
            screen: "room",
            room: room({ settings: { ...SETTINGS, map: "europe" } }),
        });
        expect(era()).toBe("medieval");

        act(() =>
            multiplayerStore.set((s) => ({ ...s, screen: "rooms", room: null }))
        );
        expect(era()).toBe("modern");
    });

    it("the host edits settings and seats, but can't start until full", () => {
        online({ screen: "room", room: room() });

        expect(screen.getByText("Host")).toBeTruthy();
        expect(screen.getByText("(you)")).toBeTruthy();
        expect(screen.getByText("Fill every seat to start.")).toBeTruthy();
        expect((button("Lock & start") as HTMLButtonElement).disabled).toBe(
            true
        );

        fireEvent.click(button("Long · 7"));
        expect(calls.updateSettings).toHaveBeenCalledWith({ rounds: 7 });

        // Only the free seat can be changed; the host's own can't.
        const seats = screen
            .getAllByRole("combobox")
            .filter((s) => s.querySelector('option[value="open"]'));
        expect(seats).toHaveLength(1);
        fireEvent.change(seats[0], { target: { value: "bot:HARD" } });
        expect(calls.setSeat).toHaveBeenCalledWith(1, {
            kind: "bot",
            difficulty: Difficulty.Hard,
        });
        fireEvent.change(seats[0], { target: { value: "open" } });
        expect(calls.setSeat).toHaveBeenLastCalledWith(1, { kind: "open" });
    });

    it("the host starts a full room", () => {
        online({
            screen: "room",
            room: room({
                seats: [
                    room().seats[0],
                    { kind: "bot", name: "Krum", difficulty: Difficulty.Easy },
                ],
            }),
        });

        expect(screen.getByText(/Krum/)).toBeTruthy();
        expect(screen.getByText("· Easy")).toBeTruthy();
        fireEvent.click(button("Lock & start"));

        expect(calls.lock).toHaveBeenCalled();
    });

    it("counts down and lets the host cancel", () => {
        jest.useFakeTimers();
        try {
            online({
                screen: "room",
                room: room({ status: "countdown" }),
                countdownEndsAt: Date.now() + 3000,
            });

            expect(screen.getByText("Starting in 3…")).toBeTruthy();
            act(() => jest.advanceTimersByTime(1200));
            expect(screen.getByText("Starting in 2…")).toBeTruthy();

            fireEvent.click(button("Cancel"));
            expect(calls.unlock).toHaveBeenCalled();
        } finally {
            jest.useRealTimers();
        }
    });

    it("lets you write to the others", () => {
        const sendChat = jest
            .spyOn(gameClient, "sendChat")
            .mockImplementation(() => undefined);
        online({ screen: "room", room: room() });

        fireEvent.change(screen.getByLabelText("Write a message"), {
            target: { value: "hi" },
        });
        fireEvent.click(screen.getByRole("button", { name: "Send" }));

        expect(sendChat.mock.calls).toEqual([["hi"]]);
    });

    it("guests see read-only settings and wait for the host", () => {
        online({
            screen: "room",
            room: room({
                hasPassword: true,
                authorUuid: "u-bob",
                seats: [
                    {
                        kind: "open",
                        player: {
                            uuid: "u-bob",
                            displayName: "bob",
                            avatar: "",
                        },
                    },
                    {
                        kind: "open",
                        player: {
                            uuid: ALICE.uuid,
                            displayName: "alice",
                            avatar: "",
                        },
                    },
                ],
            }),
        });

        expect(screen.getByRole("heading").textContent).toContain(
            "Alice's room"
        );
        expect(screen.getByTitle("Password protected")).toBeTruthy();
        expect(screen.getByText("Waiting for the host to start…")).toBeTruthy();
        expect(
            screen.queryByRole("button", { name: "Lock & start" })
        ).toBeNull();
        expect((button("Long · 7") as HTMLButtonElement).disabled).toBe(true);

        fireEvent.click(button("Leave"));
        expect(calls.leaveRoom).toHaveBeenCalled();
    });

    it("guests wait for players too", () => {
        online({ screen: "room", room: room({ authorUuid: "u-bob" }) });

        expect(screen.getAllByText("Waiting for a player…")).toHaveLength(2);
    });

    it("can't be left once the match starts", () => {
        online({ screen: "room", room: room({ status: "playing" }) });

        expect(screen.getByText("The match is starting!")).toBeTruthy();
        expect((button("Leave") as HTMLButtonElement).disabled).toBe(true);
    });
});

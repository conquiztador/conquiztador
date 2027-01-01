import {
    ClientMessage,
    ErrorCode,
    MatchEvent,
    PowerUpKind,
    PROTOCOL_VERSION,
    PublicUser,
    RoomSettings,
    RoomSummary,
    RoomView,
    SeatSetting,
    ServerMessage,
    SoloSettings,
} from "@conquiztador/core";

import { environment } from "src/environments/environment";
import { Messages, setLocalPlayerId } from "app/i18n";
import {
    confirmEmail,
    EmailLink,
    EmailUnconfirmedError,
    InvalidLinkError,
    login,
    LoginFailedError,
    logout,
    register,
    RegisterFailedError,
    requestPasswordReset,
    resetPassword,
    savedToken,
    TooManyLoginsError,
    WeakPasswordError,
} from "app/services/AuthService";
import { sfx } from "app/audio/sfx";
import { createStore } from "app/ui/store";
import {
    addChatMessage,
    chatRefused,
    chatSent,
    enterRoomChat,
    showChatHistory,
} from "./chatStore";

/** Must match the server's CloseCode. */
const CLOSE_AUTH_FAILED = 4001;
const CLOSE_REPLACED = 4004;
/** What browsers report for a connection that broke. */
const CLOSE_NO_ANSWER = 1006;
const RECONNECT_DELAY_MS = 1500;
/**
 * How long to keep trying: the server holds the seat for 60 s, counted from
 * when it notices, which can take it two heartbeats.
 */
const RECONNECT_WINDOW_MS = 90_000;
/** The server must be heard from between two checks (agents.md §2.8). */
const HEARTBEAT_MS = 10_000;

type Text = (m: Messages) => string;

/**
 * - login/register/forgot/reset: account forms
 * - settings/leaderboard: pages about the account, without a connection
 * - rooms/room: multiplayer room list and room
 * - solo: waiting for a single-player match to start
 * - match: a match is on screen (the PIXI pages take over)
 */
export type Screen =
    | "closed"
    | "login"
    | "register"
    | "forgot"
    | "reset"
    | "settings"
    | "leaderboard"
    | "rooms"
    | "room"
    | "solo"
    | "match";

export interface MultiplayerState {
    screen: Screen;
    mode: "multi" | "solo";
    connection: "offline" | "connecting" | "online";
    user: PublicUser | null;
    rooms: RoomSummary[];
    room: RoomView | null;
    /** Local clock time the countdown ends, while the room counts down. */
    countdownEndsAt: number | null;
    /** A short message for the player (errors, "you were removed"…). */
    notice: Text | null;
    /** Set when the connection dropped; the screen offers to reconnect. */
    lost: Text | null;
    /** Trying to get back into a running match or room. */
    reconnecting: boolean;
    /** An account request is in flight. */
    busy: boolean;
}

const INITIAL: MultiplayerState = {
    screen: "closed",
    mode: "multi",
    connection: "offline",
    user: null,
    rooms: [],
    room: null,
    countdownEndsAt: null,
    notice: null,
    lost: null,
    reconnecting: false,
    busy: false,
};

export const multiplayerStore = createStore<MultiplayerState>(INITIAL);

function patch(p: Partial<MultiplayerState>) {
    multiplayerStore.set((s) => ({ ...s, ...p }));
}

function gameServerUrl(): string {
    const scheme = location.protocol === "https:" ? "wss" : "ws";
    return `${scheme}://${location.host}${environment.gameServerPath}`;
}

/**
 * The browser side of the game server connection: logs in, keeps the
 * socket, mirrors rooms into `multiplayerStore`, and hands match events to
 * the match screen.
 */
class GameClient {
    private socket: WebSocket | null = null;
    private pendingSolo: SoloSettings | null = null;
    /** What the player wanted to do when we asked them to log in. */
    private afterLogin: (() => void) | null = null;
    /** The emailed reset link being used. */
    private resetLink: EmailLink | null = null;
    /** When to give up reconnecting; null while connected. */
    private reconnectUntil: number | null = null;
    private heartbeat: ReturnType<typeof setInterval> | null = null;
    /** From a match's start to its end, as far as the server told us. */
    private matchRunning = false;
    private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    /** Settings or leaderboards were opened from the room list. */
    private cameFromRooms = false;

    /** Called when the player goes back to the main menu. */
    onExit: () => void = () => undefined;
    /** Receives every match event (the match screen sets this). */
    onMatchEvent: (event: MatchEvent) => void = () => undefined;
    /** The connection to a running match is gone for good. */
    onMatchLost: () => void = () => undefined;
    /** The server refused something during a match (e.g. a power-up). */
    onMatchError: (code: ErrorCode, message: string) => void = () => undefined;

    /** Opens the multiplayer screens: login first if there's no token. */
    open(): void {
        const token = savedToken();
        patch({ ...INITIAL, mode: "multi", screen: token ? "rooms" : "login" });
        if (token) this.connect(token);
    }

    /** Opens the settings or the leaderboards, after logging in if needed. */
    openPage(screen: "settings" | "leaderboard"): void {
        const { user, screen: from } = multiplayerStore.get();
        // One page can lead to the other; "Back" skips both.
        if (from !== "settings" && from !== "leaderboard")
            this.cameFromRooms = from === "rooms";
        // Connecting again later also tells the game server about a new avatar.
        this.disconnect();
        this.withLogin(() => patch({ ...INITIAL, user, screen }));
    }

    /** Leaves the screen: to the room list if it led here, else the menu. */
    back(): void {
        const { screen } = multiplayerStore.get();
        const page = screen === "settings" || screen === "leaderboard";
        if (page && this.cameFromRooms) this.open();
        else this.exit();
    }

    setUser(user: PublicUser): void {
        patch({ user });
    }

    /** The saved login stopped working: back to this page after a new one. */
    loginExpired(): void {
        this.logout();
        patch({ notice: (m) => m.profile.loginExpired });
    }

    accountDeleted(): void {
        this.disconnect();
        logout();
        patch({
            ...INITIAL,
            screen: "login",
            notice: (m) => m.profile.deleted,
        });
    }

    /** Runs `action` right away with a saved login, else after logging in. */
    withLogin(action: () => void): void {
        if (savedToken()) {
            action();
            return;
        }
        this.afterLogin = action;
        patch({ ...INITIAL, mode: "solo", screen: "login" });
    }

    /**
     * Starts a single-player match on the server (logging in first if
     * needed). The match screen appears once the server starts it.
     */
    startSolo(settings: SoloSettings): void {
        this.pendingSolo = settings;
        const token = savedToken();
        const s = multiplayerStore.get();
        patch({
            mode: "solo",
            notice: null,
            screen: token ? "solo" : "login",
        });
        if (!token) return;
        if (s.connection === "online") this.flushSolo();
        else this.connect(token);
    }

    /** Back to the main menu, leaving any room or match. */
    exit(): void {
        this.pendingSolo = null;
        this.afterLogin = null;
        this.reconnectUntil = null;
        // Mid-match, just closing the socket would hold the seat for a reconnect.
        const s = multiplayerStore.get();
        if (s.room || s.screen === "solo") this.leaveRoom();
        this.disconnect();
        patch({ ...INITIAL, user: multiplayerStore.get().user });
        this.onExit();
    }

    showLogin(): void {
        patch({ screen: "login", notice: null });
    }

    showRegister(): void {
        patch({ screen: "register", notice: null });
    }

    async login(email: string, password: string): Promise<void> {
        await this.authenticate(
            () => login(email, password),
            (e) =>
                e instanceof LoginFailedError
                    ? (m) => m.account.loginFailed
                    : e instanceof EmailUnconfirmedError
                    ? (m) => m.account.unconfirmed
                    : e instanceof TooManyLoginsError
                    ? (m) => m.account.tooManyLogins
                    : null
        );
    }

    async register(
        email: string,
        password: string,
        username: string
    ): Promise<void> {
        await this.submit(
            async () => {
                await register(email, password, username);
                patch({
                    screen: "login",
                    notice: (m) => m.account.checkEmail(email),
                });
            },
            (e) => {
                if (!(e instanceof RegisterFailedError)) return null;
                const first = e.problems[0];
                return first === "username"
                    ? (m) => m.account.usernameProblem
                    : first === "password"
                    ? (m) => m.account.passwordProblem
                    : (m) => m.account.emailProblem;
            }
        );
    }

    showForgotPassword(): void {
        patch({ screen: "forgot", notice: null });
    }

    async requestPasswordReset(email: string): Promise<void> {
        await this.submit(async () => {
            await requestPasswordReset(email);
            patch({ screen: "login", notice: (m) => m.account.resetSent });
        });
    }

    /** The game was opened from a link in an account email. */
    async openLink(link: EmailLink): Promise<void> {
        this.disconnect();
        if (link.kind === "reset") {
            this.resetLink = link;
            patch({ ...INITIAL, screen: "reset" });
            return;
        }
        patch({ ...INITIAL, screen: "login" });
        await this.submit(
            async () => {
                await confirmEmail(link);
                patch({ notice: (m) => m.account.confirmed });
            },
            (e) =>
                e instanceof InvalidLinkError
                    ? (m) => m.account.confirmFailed
                    : null
        );
    }

    async resetPassword(password: string): Promise<void> {
        const link = this.resetLink;
        if (!link) return;
        await this.submit(
            async () => {
                await resetPassword(link, password);
                // The server dropped the old token.
                logout();
                patch({
                    screen: "login",
                    notice: (m) => m.account.passwordChanged,
                });
            },
            (e) =>
                e instanceof WeakPasswordError
                    ? (m) => m.account.passwordProblem
                    : e instanceof InvalidLinkError
                    ? (m) => m.account.resetFailed
                    : null
        );
    }

    logout(): void {
        const { screen } = multiplayerStore.get();
        this.disconnect();
        logout();
        if (screen === "settings" || screen === "leaderboard")
            this.afterLogin = () => this.openPage(screen);
        patch({
            ...INITIAL,
            mode: multiplayerStore.get().mode,
            screen: "login",
        });
    }

    reconnect(): void {
        const token = savedToken();
        if (token) this.connect(token);
        else this.logout();
    }

    // Rooms ------------------------------------------------------------

    createRoom(name: string, password: string, settings: RoomSettings): void {
        this.send({
            type: "createRoom",
            name,
            password: password || undefined,
            settings,
        });
    }

    joinRoom(roomId: string, password?: string): void {
        this.send({
            type: "joinRoom",
            roomId,
            password: password || undefined,
        });
    }

    leaveRoom(): void {
        this.send({ type: "leaveRoom" });
    }

    updateSettings(settings: Partial<RoomSettings>): void {
        this.send({ type: "updateSettings", settings });
    }

    setSeat(index: number, seat: SeatSetting): void {
        this.send({ type: "setSeat", index, seat });
    }

    lock(): void {
        this.send({ type: "lockRoom" });
    }

    unlock(): void {
        this.send({ type: "unlockRoom" });
    }

    sendChat(text: string): void {
        // Offline: it stays in the field until we're back.
        if (this.socket?.readyState !== WebSocket.OPEN) return;
        this.send({ type: "sendChat", text });
        chatSent(text);
    }

    dismissNotice(): void {
        patch({ notice: null });
    }

    // Match ------------------------------------------------------------

    selectRegion(regionId: string): void {
        this.send({ type: "selectRegion", regionId });
    }

    answer(value: number): void {
        this.send({ type: "answer", value });
    }

    /** `regionId`: the region to fortify. */
    usePowerUp(kind: PowerUpKind, regionId?: string): void {
        this.send({ type: "usePowerUp", kind, regionId });
    }

    /** Quit mid-match: a bot takes the seat (agents.md §2.8). */
    quitMatch(): void {
        if (multiplayerStore.get().mode === "solo") {
            this.exit();
            return;
        }
        this.leaveRoom();
        patch({ screen: "rooms", room: null, notice: null });
        this.send({ type: "watchRooms" });
    }

    /** After the game-over screen: the menu, or play again. */
    afterMatch(choice: "menu" | "again"): void {
        const s = multiplayerStore.get();
        if (choice === "menu") {
            this.exit();
        } else if (s.mode === "solo") {
            patch({ screen: "closed" }); // the lobby page takes over
        } else {
            patch({ screen: s.room ? "room" : "rooms", notice: null });
        }
    }

    // Internals --------------------------------------------------------

    private flushSolo() {
        if (!this.pendingSolo) return;
        this.send({ type: "startSolo", settings: this.pendingSolo });
        this.pendingSolo = null;
    }

    private async authenticate(
        request: () => Promise<string>,
        explain: (e: unknown) => Text | null
    ) {
        await this.submit(async () => {
            const token = await request();
            // They went back while the request was running.
            if (multiplayerStore.get().screen === "closed") return;
            const next = this.afterLogin;
            if (next) {
                this.afterLogin = null;
                patch({ screen: "closed" });
                next();
                return;
            }
            const solo = multiplayerStore.get().mode === "solo";
            patch({ screen: solo ? "solo" : "rooms" });
            this.connect(token);
        }, explain);
    }

    /** Runs an account request, showing why if it fails. */
    private async submit(
        request: () => Promise<void>,
        explain: (e: unknown) => Text | null = () => null
    ) {
        patch({ busy: true, notice: null });
        try {
            await request();
            patch({ busy: false });
        } catch (e) {
            console.error(e);
            patch({
                busy: false,
                notice: explain(e) ?? ((m) => m.account.serverUnreachable),
            });
        }
    }

    private connect(token: string): void {
        this.disconnect();
        patch({ connection: "connecting", lost: null });
        const socket = new WebSocket(gameServerUrl());
        this.socket = socket;

        socket.onopen = () =>
            this.send({ type: "auth", token, protocol: PROTOCOL_VERSION });
        let heard = false;
        this.heartbeat = setInterval(() => {
            if (heard) {
                heard = false;
                this.send({ type: "ping" });
                return;
            }
            // Dead or never connected; the browser may take minutes to say so.
            this.disconnect();
            this.onClosed(CLOSE_NO_ANSWER);
        }, HEARTBEAT_MS);
        socket.onmessage = (event) => {
            heard = true;
            let message: ServerMessage;
            try {
                message = JSON.parse(event.data as string) as ServerMessage;
            } catch {
                return;
            }
            this.receive(message);
        };
        socket.onclose = (event) => {
            if (this.socket !== socket) return; // we closed it on purpose
            this.disconnect();
            this.onClosed(event.code);
        };
    }

    private onClosed(code: number) {
        if (code === CLOSE_AUTH_FAILED) {
            // The token no longer works: log in again.
            logout();
            patch({ ...INITIAL, screen: "login" });
            return;
        }
        const s = multiplayerStore.get();
        const inGame =
            s.screen === "match" || s.screen === "room" || s.screen === "solo";
        if (inGame) this.reconnectUntil ??= Date.now() + RECONNECT_WINDOW_MS;
        if (
            code !== CLOSE_REPLACED &&
            inGame &&
            Date.now() < this.reconnectUntil
        ) {
            // Keep the screen; the server holds the seat for a while.
            patch({ connection: "offline", reconnecting: true });
            this.reconnectTimer = setTimeout(() => {
                this.reconnectTimer = null;
                const token = savedToken();
                if (token) this.connect(token);
            }, RECONNECT_DELAY_MS);
            return;
        }
        this.reconnectUntil = null;
        patch({
            connection: "offline",
            reconnecting: false,
            room: null,
            countdownEndsAt: null,
            screen:
                s.screen === "match" || s.screen === "solo"
                    ? "rooms"
                    : s.screen,
            lost:
                code === CLOSE_REPLACED
                    ? (m) => m.rooms.replaced
                    : (m) => m.rooms.disconnected,
        });
        if (s.screen === "match") this.onMatchLost();
    }

    /** Back online, but our room or match is gone (e.g. the server restarted). */
    private seatGone(screen: Screen) {
        patch({ room: null, countdownEndsAt: null });
        if (screen === "match" && !this.matchRunning) return; // reading the results
        this.matchRunning = false;
        patch({ mode: "multi", screen: "rooms", notice: (m) => m.rooms.gone });
        this.send({ type: "watchRooms" });
        if (screen === "match") this.onMatchLost();
    }

    private disconnect(): void {
        if (this.heartbeat) clearInterval(this.heartbeat);
        this.heartbeat = null;
        if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
        const socket = this.socket;
        this.socket = null;
        socket?.close(1000);
    }

    private send(message: ClientMessage): void {
        if (this.socket?.readyState === WebSocket.OPEN)
            this.socket.send(JSON.stringify(message));
    }

    private receive(message: ServerMessage): void {
        const s = multiplayerStore.get();
        switch (message.type) {
            case "welcome":
                this.reconnectUntil = null;
                patch({
                    connection: "online",
                    reconnecting: false,
                    user: message.user,
                });
                if (this.pendingSolo) this.flushSolo();
                else if (
                    !message.inRoom &&
                    (s.screen === "match" ||
                        s.screen === "room" ||
                        s.screen === "solo")
                )
                    this.seatGone(s.screen);
                // A room we're still in arrives as a `room` message next.
                else if (s.mode === "multi" && s.screen === "rooms")
                    this.send({ type: "watchRooms" });
                return;
            case "rooms":
                patch({ rooms: message.rooms });
                return;
            case "room": {
                const room = message.room;
                enterRoomChat(room.id);
                const countdownEndsAt =
                    room.countdownMs === null
                        ? null
                        : Date.now() + room.countdownMs;
                // The match ended while we were offline.
                const missedEnd =
                    s.screen === "match" &&
                    this.matchRunning &&
                    room.status !== "playing";
                if (missedEnd) {
                    this.matchRunning = false;
                    this.onMatchLost();
                }
                // During a match (or a solo start) the room only updates
                // in the background.
                else if (s.screen === "match" || s.screen === "solo") {
                    patch({ room, countdownEndsAt });
                    return;
                }
                patch({
                    // Entering a room clears notices from the room list.
                    ...(s.screen !== "room" ? { notice: null } : {}),
                    screen: "room",
                    room,
                    countdownEndsAt,
                });
                return;
            }
            case "roomLeft":
                if (s.mode === "solo" || s.screen === "match") {
                    patch({ room: null, countdownEndsAt: null });
                    return;
                }
                patch({
                    screen: "rooms",
                    room: null,
                    countdownEndsAt: null,
                    notice:
                        message.reason === "removed"
                            ? (m) => m.rooms.removed
                            : message.reason === "closed"
                            ? (m) => m.rooms.closed
                            : null,
                });
                this.send({ type: "watchRooms" });
                return;
            case "match":
                if (message.event.kind === "gameOver")
                    this.matchRunning = false;
                if (message.event.kind === "started") {
                    this.matchRunning = true;
                    setLocalPlayerId(message.event.you);
                    patch({ screen: "match", notice: null });
                }
                this.onMatchEvent(message.event);
                return;
            case "chatHistory":
                showChatHistory(message.messages);
                return;
            case "chat": {
                const mine = message.message.from.uuid === s.user?.uuid;
                addChatMessage(message.message, mine);
                if (!mine) sfx.message();
                return;
            }
            case "balance":
                if (s.user)
                    patch({ user: { ...s.user, points: message.points } });
                return;
            case "error": {
                const code = message.code;
                if (code === "chat_too_fast") {
                    chatRefused();
                    return;
                }
                // The match screen shows its own errors briefly.
                if (s.screen === "match") {
                    this.onMatchError(code, message.message);
                    return;
                }
                patch({
                    notice: (m) =>
                        m.rooms.errors[code] ?? m.rooms.errors.invalid,
                });
                return;
            }
            case "pong":
                return;
        }
    }
}

export const gameClient = new GameClient();

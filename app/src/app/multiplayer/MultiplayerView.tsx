import { FormEvent, ReactNode, useEffect, useState } from "react";
import {
    ALL_POWER_UPS,
    DEFAULT_MAP,
    Difficulty,
    MAPS,
    ROOM_SEATS_MAX,
    ROOM_SEATS_MIN,
    RoomSettings,
    RoomSummary,
    RoomView,
    SeatSetting,
    SeatView,
} from "@conquiztador/core";

import { LeaderboardScreen } from "app/account/LeaderboardScreen";
import { SettingsScreen } from "app/account/SettingsScreen";
import { useRepeatedPassword } from "app/account/useRepeatedPassword";
import { setEra } from "app/era";
import { formatNumber, language, playerName, useMessages } from "app/i18n";
import { DEFAULT_ROUNDS } from "app/settings/matchSettings";
import {
    CategoryField,
    Choice,
    ModeFields,
    NeutralForcesField,
    PowerUpFields,
    RoundsField,
    Setting,
} from "app/settings/MatchSettingsFields";
import { Avatar } from "app/ui/Avatar";
import { Icon } from "app/ui/Icon";
import { ChatPanel } from "./Chat";
import { gameClient, multiplayerStore } from "./GameClient";
import "./Multiplayer.css";

/** Accounts, leaderboards, room list and room, shown over the menu background. */
export function MultiplayerView() {
    const state = multiplayerStore.use();
    const m = useMessages();
    // A room is shown in the style of its map; lists and settings are neutral.
    // Elsewhere the page on screen decides.
    const { screen, room } = state;
    const shown =
        screen === "room" && room
            ? MAPS[room.settings.map].era
            : screen === "rooms" ||
              screen === "settings" ||
              screen === "leaderboard"
            ? "modern"
            : null;
    useEffect(() => {
        if (shown) setEra(shown);
    }, [shown]);
    if (state.screen === "closed") return null;
    // During a match the PIXI pages are on screen; only say if we lost them.
    if (state.screen === "match")
        return state.reconnecting ? (
            <div className="mp-banner">{m.rooms.reconnecting}</div>
        ) : null;

    let body: ReactNode;
    if (state.screen === "login" || state.screen === "register")
        body = <AccountForm mode={state.screen} busy={state.busy} />;
    else if (state.screen === "forgot")
        body = <ForgotPasswordForm busy={state.busy} />;
    else if (state.screen === "reset")
        body = <ResetPasswordForm busy={state.busy} />;
    else if (state.screen === "settings") body = <SettingsScreen />;
    else if (state.screen === "leaderboard") body = <LeaderboardScreen />;
    else if (state.lost)
        body = (
            <div className="mp-center">
                <p>{state.lost(m)}</p>
                <button
                    className="button primary"
                    onClick={() => gameClient.reconnect()}
                >
                    {m.rooms.reconnect}
                </button>
            </div>
        );
    else if (state.connection !== "online")
        body = (
            <p className="mp-center">
                {state.reconnecting ? m.rooms.reconnecting : m.rooms.connecting}
            </p>
        );
    else if (state.screen === "solo")
        body = <p className="mp-center">{m.rooms.startingSolo}</p>;
    else if (state.screen === "room" && state.room)
        body = (
            <RoomScreen
                room={state.room}
                countdownEndsAt={state.countdownEndsAt}
            />
        );
    else body = <RoomList rooms={state.rooms} />;

    return (
        <div className="screen">
            <div className="card">
                <header className="mp-top">
                    <button
                        className="link mp-back"
                        onClick={() => gameClient.back()}
                    >
                        <Icon name="back" /> {m.account.back}
                    </button>
                    {state.user && (
                        <span className="mp-user">
                            <Avatar
                                id={state.user.avatar}
                                name={state.user.displayName}
                            />{" "}
                            {m.account.loggedInAs(state.user.displayName)} ·{" "}
                            {m.account.points(formatNumber(state.user.points))}{" "}
                            ·{" "}
                            {(screen === "rooms" ||
                                screen === "leaderboard") && (
                                <>
                                    <button
                                        className="link"
                                        onClick={() =>
                                            gameClient.openPage("settings")
                                        }
                                    >
                                        {m.profile.title}
                                    </button>{" "}
                                    ·{" "}
                                </>
                            )}
                            <button
                                className="link"
                                onClick={() => gameClient.logout()}
                            >
                                {m.account.logout}
                            </button>
                        </span>
                    )}
                </header>
                {state.notice && (
                    <button
                        className="mp-notice"
                        onClick={() => gameClient.dismissNotice()}
                    >
                        <span>{state.notice(m)}</span>
                        <Icon name="close" />
                    </button>
                )}
                {body}
            </div>
        </div>
    );
}

// ---------------------------------------------------------------- account

function AccountForm({
    mode,
    busy,
}: {
    mode: "login" | "register";
    busy: boolean;
}) {
    const m = useMessages();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [username, setUsername] = useState("");
    const registering = mode === "register";
    const repeat = useRepeatedPassword(password);

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (registering && !repeat.check()) return;
        if (registering) void gameClient.register(email, password, username);
        else void gameClient.login(email, password);
    };

    return (
        <form className="form" onSubmit={submit}>
            <h2>{registering ? m.account.register : m.account.login}</h2>
            <label>
                {m.account.email}
                <input
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                />
            </label>
            {registering && (
                <label>
                    {m.account.username}
                    <input
                        autoComplete="nickname"
                        maxLength={150}
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                    />
                </label>
            )}
            <label>
                {m.account.password}
                <input
                    type="password"
                    autoComplete={
                        registering ? "new-password" : "current-password"
                    }
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />
            </label>
            {registering && repeat.field}
            <button className="button primary" type="submit" disabled={busy}>
                {registering ? m.account.register : m.account.login}
            </button>
            {!registering && (
                <button
                    type="button"
                    className="link"
                    onClick={() => gameClient.showForgotPassword()}
                >
                    {m.account.forgotPassword}
                </button>
            )}
            <button
                type="button"
                className="link"
                onClick={() =>
                    registering
                        ? gameClient.showLogin()
                        : gameClient.showRegister()
                }
            >
                {registering ? m.account.haveAccount : m.account.noAccount}
            </button>
        </form>
    );
}

function ForgotPasswordForm({ busy }: { busy: boolean }) {
    const m = useMessages();
    const [email, setEmail] = useState("");
    return (
        <form
            className="form"
            onSubmit={(e) => {
                e.preventDefault();
                void gameClient.requestPasswordReset(email);
            }}
        >
            <h2>{m.account.resetPassword}</h2>
            <label>
                {m.account.email}
                <input
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                />
            </label>
            <button className="button primary" type="submit" disabled={busy}>
                {m.account.sendLink}
            </button>
            <button
                type="button"
                className="link"
                onClick={() => gameClient.showLogin()}
            >
                {m.account.backToLogin}
            </button>
        </form>
    );
}

function ResetPasswordForm({ busy }: { busy: boolean }) {
    const m = useMessages();
    const [password, setPassword] = useState("");
    const repeat = useRepeatedPassword(password);
    return (
        <form
            className="form"
            onSubmit={(e) => {
                e.preventDefault();
                if (repeat.check()) void gameClient.resetPassword(password);
            }}
        >
            <h2>{m.account.resetPassword}</h2>
            <label>
                {m.account.newPassword}
                <input
                    type="password"
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />
            </label>
            {repeat.field}
            <button className="button primary" type="submit" disabled={busy}>
                {m.account.changePassword}
            </button>
            <button
                type="button"
                className="link"
                onClick={() => gameClient.showForgotPassword()}
            >
                {m.account.newLink}
            </button>
        </form>
    );
}

// ---------------------------------------------------------------- room list

const DEFAULT_SETTINGS: RoomSettings = {
    map: DEFAULT_MAP,
    rounds: DEFAULT_ROUNDS,
    placement: "draft",
    seats: 2,
    language: "en",
    powerUps: ALL_POWER_UPS,
    category: "any",
    neutralForces: true,
};

function RoomList({ rooms }: { rooms: RoomSummary[] }) {
    const m = useMessages();
    const [creating, setCreating] = useState(false);
    const [joining, setJoining] = useState<RoomSummary | null>(null);

    if (creating) return <CreateRoomForm onCancel={() => setCreating(false)} />;
    if (joining)
        return (
            <PasswordForm room={joining} onCancel={() => setJoining(null)} />
        );

    return (
        <>
            <div className="mp-row">
                <h2>{m.rooms.title}</h2>
                <div className="actions">
                    <button
                        className="button"
                        onClick={() => gameClient.openPage("leaderboard")}
                    >
                        {m.leaderboard.title}
                    </button>
                    <button
                        className="button primary"
                        onClick={() => setCreating(true)}
                    >
                        {m.rooms.create}
                    </button>
                </div>
            </div>
            {rooms.length === 0 ? (
                <p className="muted">{m.rooms.none}</p>
            ) : (
                <ul className="mp-rooms">
                    {rooms.map((r) => {
                        const full = r.filled >= r.settings.seats;
                        const blocked =
                            r.status !== "waiting"
                                ? r.status === "playing"
                                    ? m.rooms.playing
                                    : m.rooms.locked
                                : full
                                ? m.rooms.full
                                : null;
                        return (
                            <li key={r.id} className="mp-room">
                                <div className="mp-room-info">
                                    <span className="mp-room-name">
                                        {r.hasPassword && (
                                            <span title={m.rooms.protected}>
                                                <Icon name="lock" />
                                            </span>
                                        )}
                                        {r.name}
                                    </span>
                                    <span className="muted">
                                        {m.rooms.byAuthor(r.author)} ·{" "}
                                        {m.modes.maps[r.settings.map]} ·{" "}
                                        {m.rooms.rounds(r.settings.rounds)} ·{" "}
                                        {r.settings.language.toUpperCase()} ·{" "}
                                        {r.settings.category !== "any" &&
                                            `${
                                                m.settings.categories[
                                                    r.settings.category
                                                ]
                                            } · `}
                                        {!r.settings.neutralForces &&
                                            `${m.settings.noNeutrals} · `}
                                        {
                                            m.powerUps.modes[
                                                r.settings.powerUps.mode
                                            ]
                                        }
                                    </span>
                                </div>
                                <span className="mp-seats">
                                    {m.rooms.seats(r.filled, r.settings.seats)}
                                </span>
                                <button
                                    className="button"
                                    disabled={blocked !== null}
                                    onClick={() =>
                                        r.hasPassword
                                            ? setJoining(r)
                                            : gameClient.joinRoom(r.id)
                                    }
                                >
                                    {blocked ?? m.rooms.join}
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
        </>
    );
}

function CreateRoomForm({ onCancel }: { onCancel: () => void }) {
    const m = useMessages();
    const user = multiplayerStore.get().user;
    const [name, setName] = useState(
        user ? m.rooms.defaultName(user.displayName) : ""
    );
    const [password, setPassword] = useState("");
    const [settings, setSettings] = useState<RoomSettings>({
        ...DEFAULT_SETTINGS,
        language: language(),
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        gameClient.createRoom(name, password, settings);
    };
    return (
        <form className="form" onSubmit={submit}>
            <h2>{m.rooms.create}</h2>
            <label>
                {m.rooms.name}
                <input
                    required
                    maxLength={40}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                />
            </label>
            <label>
                {m.rooms.passwordOptional}
                <input
                    type="password"
                    autoComplete="new-password"
                    maxLength={64}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />
            </label>
            <SettingsEditor
                settings={settings}
                onChange={(p) => setSettings({ ...settings, ...p })}
            />
            <div className="actions">
                <button type="button" className="button" onClick={onCancel}>
                    {m.rooms.cancel}
                </button>
                <button type="submit" className="button primary">
                    {m.rooms.create}
                </button>
            </div>
        </form>
    );
}

function PasswordForm({
    room,
    onCancel,
}: {
    room: RoomSummary;
    onCancel: () => void;
}) {
    const m = useMessages();
    const [password, setPassword] = useState("");
    return (
        <form
            className="form"
            onSubmit={(e) => {
                e.preventDefault();
                gameClient.joinRoom(room.id, password);
            }}
        >
            <h2>
                <Icon name="lock" /> {room.name}
            </h2>
            <label>
                {m.rooms.enterPassword}
                <input
                    type="password"
                    autoFocus
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />
            </label>
            <div className="actions">
                <button type="button" className="button" onClick={onCancel}>
                    {m.rooms.cancel}
                </button>
                <button type="submit" className="button primary">
                    {m.rooms.join}
                </button>
            </div>
        </form>
    );
}

// ---------------------------------------------------------------- settings

function SettingsEditor({
    settings,
    onChange,
}: {
    settings: RoomSettings;
    onChange?: (patch: Partial<RoomSettings>) => void;
}) {
    const m = useMessages();
    const seatCounts: number[] = [];
    for (let n = ROOM_SEATS_MIN; n <= ROOM_SEATS_MAX; n++) seatCounts.push(n);
    return (
        <div className="settings">
            <ModeFields
                map={settings.map}
                onChange={onChange && ((map) => onChange({ map }))}
            />
            <Setting label={m.rooms.seatCount}>
                <Choice<number>
                    options={seatCounts.map((n) => ({
                        value: n,
                        label: `${n}`,
                    }))}
                    value={settings.seats}
                    onChange={onChange && ((seats) => onChange({ seats }))}
                />
            </Setting>
            <Setting label={m.rooms.roundsLabel}>
                <RoundsField
                    rounds={settings.rounds}
                    onChange={onChange && ((rounds) => onChange({ rounds }))}
                />
            </Setting>
            <Setting label={m.rooms.placement}>
                <Choice<RoomSettings["placement"]>
                    options={[
                        { value: "draft", label: m.lobby.choose },
                        { value: "random", label: m.lobby.random },
                    ]}
                    value={settings.placement}
                    onChange={
                        onChange && ((placement) => onChange({ placement }))
                    }
                />
            </Setting>
            <Setting label={m.rooms.language}>
                <Choice<RoomSettings["language"]>
                    options={[
                        { value: "en", label: m.rooms.languages.en },
                        { value: "bg", label: m.rooms.languages.bg },
                    ]}
                    value={settings.language}
                    onChange={
                        onChange && ((language) => onChange({ language }))
                    }
                />
            </Setting>
            <CategoryField
                category={settings.category}
                onChange={onChange && ((category) => onChange({ category }))}
            />
            <NeutralForcesField
                neutralForces={settings.neutralForces}
                onChange={
                    onChange && ((neutralForces) => onChange({ neutralForces }))
                }
            />
            <PowerUpFields
                settings={settings.powerUps}
                onChange={onChange && ((powerUps) => onChange({ powerUps }))}
            />
        </div>
    );
}

// ---------------------------------------------------------------- room

function useSecondsLeft(endsAt: number | null): number | null {
    const [now, setNow] = useState(Date.now());
    useEffect(() => {
        if (endsAt === null) return;
        const timer = setInterval(() => setNow(Date.now()), 200);
        return () => clearInterval(timer);
    }, [endsAt]);
    return endsAt === null
        ? null
        : Math.max(0, Math.ceil((endsAt - now) / 1000));
}

function RoomScreen({
    room,
    countdownEndsAt,
}: {
    room: RoomView;
    countdownEndsAt: number | null;
}) {
    const m = useMessages();
    const me = multiplayerStore.get().user?.uuid;
    const isAuthor = room.authorUuid === me;
    const editable = isAuthor && room.status === "waiting";
    const allFilled = room.seats.every(
        (s) => s.kind === "bot" || s.player !== null
    );
    const secondsLeft = useSecondsLeft(countdownEndsAt);

    let status: string;
    if (room.status === "playing") status = m.rooms.starting;
    else if (room.status === "countdown")
        status = m.rooms.startsIn(secondsLeft ?? 0);
    else if (!allFilled)
        status = isAuthor ? m.rooms.needAllSeats : m.rooms.waitingForPlayer;
    else status = isAuthor ? "" : m.rooms.waitingForHost;

    return (
        <>
            <div className="mp-row">
                <h2>
                    {room.hasPassword && (
                        <span title={m.rooms.protected}>
                            <Icon name="lock" />{" "}
                        </span>
                    )}
                    {room.name}
                </h2>
            </div>
            <ul className="mp-seat-list">
                {room.seats.map((seat, i) => (
                    <Seat
                        key={i}
                        index={i}
                        seat={seat}
                        room={room}
                        me={me}
                        editable={editable}
                    />
                ))}
            </ul>
            <p
                className={`mp-status${
                    room.status === "countdown" ? " counting" : ""
                }`}
            >
                {status}
            </p>
            <div className="actions">
                <button
                    className="button"
                    onClick={() => gameClient.leaveRoom()}
                    disabled={room.status === "playing"}
                >
                    {m.rooms.leave}
                </button>
                {isAuthor && room.status === "waiting" && (
                    <button
                        className="button primary"
                        disabled={!allFilled}
                        onClick={() => gameClient.lock()}
                    >
                        {m.rooms.lock}
                    </button>
                )}
                {isAuthor && room.status === "countdown" && (
                    <button
                        className="button"
                        onClick={() => gameClient.unlock()}
                    >
                        {m.rooms.unlock}
                    </button>
                )}
            </div>
            <ChatPanel />
            <details className="fold">
                <summary>
                    <span>{m.rooms.settings}</span>
                    <span className="muted">
                        {m.modes.maps[room.settings.map]} ·{" "}
                        {m.rooms.rounds(room.settings.rounds)} ·{" "}
                        {room.settings.language.toUpperCase()} ·{" "}
                        {room.settings.category !== "any" &&
                            `${
                                m.settings.categories[room.settings.category]
                            } · `}
                        {!room.settings.neutralForces &&
                            `${m.settings.noNeutrals} · `}
                        {m.powerUps.modes[room.settings.powerUps.mode]}
                    </span>
                    <Icon name="chevron" />
                </summary>
                <div className="fold-body">
                    <SettingsEditor
                        settings={room.settings}
                        onChange={
                            editable
                                ? (p) => gameClient.updateSettings(p)
                                : undefined
                        }
                    />
                </div>
            </details>
        </>
    );
}

const DIFFICULTIES = [Difficulty.Easy, Difficulty.Medium, Difficulty.Hard];

function seatValue(seat: SeatView): string {
    return seat.kind === "bot" ? `bot:${seat.difficulty}` : "open";
}

function parseSeatValue(value: string): SeatSetting {
    if (value === "open") return { kind: "open" };
    return { kind: "bot", difficulty: value.slice(4) as Difficulty };
}

function Seat({
    index,
    seat,
    room,
    me,
    editable,
}: {
    index: number;
    seat: SeatView;
    room: RoomView;
    me: string | undefined;
    editable: boolean;
}) {
    const m = useMessages();
    const difficultyName = (d: Difficulty) =>
        d === Difficulty.Easy
            ? m.lobby.easy
            : d === Difficulty.Hard
            ? m.lobby.hard
            : m.lobby.medium;

    let who: ReactNode;
    if (seat.kind === "bot")
        who = (
            <>
                <Icon name="bot" />{" "}
                {playerName({ id: `bot-${index}`, name: seat.name })}{" "}
                <span className="muted">
                    · {difficultyName(seat.difficulty)}
                </span>
            </>
        );
    else if (seat.player)
        who = (
            <>
                <Avatar
                    id={seat.player.avatar}
                    name={seat.player.displayName}
                />{" "}
                {seat.player.displayName}
                {seat.player.uuid === me && (
                    <span className="muted"> ({m.rooms.you})</span>
                )}
                {seat.player.uuid === room.authorUuid && (
                    <span className="mp-badge">{m.rooms.author}</span>
                )}
            </>
        );
    else who = <span className="muted">{m.rooms.waitingForPlayer}</span>;

    const isAuthorSeat =
        seat.kind === "open" && seat.player?.uuid === room.authorUuid;
    return (
        <li className="mp-seat">
            <span className="mp-seat-n">{index + 1}</span>
            <span className="mp-seat-who">{who}</span>
            {editable && !isAuthorSeat && (
                <select
                    value={seatValue(seat)}
                    onChange={(e) =>
                        gameClient.setSeat(
                            index,
                            parseSeatValue(e.target.value)
                        )
                    }
                >
                    <option value="open">{m.rooms.open}</option>
                    {DIFFICULTIES.map((d) => (
                        <option key={d} value={`bot:${d}`}>
                            {m.rooms.bot} · {difficultyName(d)}
                        </option>
                    ))}
                </select>
            )}
        </li>
    );
}

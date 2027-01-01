import { z } from "zod";

import type { PublicGameState } from "./GameEngine";
import { MAP_IDS, MapId } from "./maps";
import {
    BattleResult,
    Difficulty,
    McqAnswer,
    NumericAnswer,
    PlayerId,
    POWER_UP_KINDS,
    POWER_UP_MODES,
    PowerUpEffect,
    PowerUpGrantReason,
    PowerUpKind as PowerUpKindType,
    RegionId,
    Side,
} from "./types";

/**
 * WebSocket protocol between the web client and the game server.
 *
 * Every message is a JSON object with a `type`. Client messages are
 * validated on the server with these schemas; nothing from the client is
 * trusted beyond its shape. Messages added in later steps (rooms, match)
 * extend the two unions below.
 */

export const PROTOCOL_VERSION = 5;

// ---------------------------------------------------------------- client → server

export const AuthMessage = z.object({
    type: z.literal("auth"),
    /** Django REST token (`/api/token/`). */
    token: z.string().min(1).max(200),
    protocol: z.literal(PROTOCOL_VERSION),
});

export const PingMessage = z.object({ type: z.literal("ping") });

// Rooms (agents.md §2.6) -------------------------------------------------

export const ROOM_SEATS_MIN = 2;
export const ROOM_SEATS_MAX = 5;
/** Preset match lengths (agents.md §2.1); any whole number in range is allowed. */
export const ROOM_ROUNDS = [3, 5, 7] as const;
export const ROUNDS_MIN = 1;
export const ROUNDS_MAX = 15;
export const ROOM_COUNTDOWN_MS = 5000;

export const QuestionLanguage = z.enum(["en", "bg"]);
export type QuestionLanguage = z.infer<typeof QuestionLanguage>;

/** Which questions a match asks: any, or one top category (agents.md §3.6). */
export const QUESTION_CATEGORIES = [
    "any",
    "history",
    "geography",
    "science",
    "nature",
    "culture",
    "entertainment",
    "sports",
    "literature",
] as const;
export const QuestionCategory = z.enum(QUESTION_CATEGORIES);
export type QuestionCategory = z.infer<typeof QuestionCategory>;

export const PowerUpKindSchema = z.enum(POWER_UP_KINDS);
export const PowerUpSettingsSchema = z
    .object({
        mode: z.enum(POWER_UP_MODES),
        kinds: z.array(PowerUpKindSchema).max(POWER_UP_KINDS.length),
    })
    .refine((p) => p.mode === "none" || p.kinds.length > 0, {
        message: "Choose at least one power-up",
        path: ["kinds"],
    });

/** The map decides the mode: e.g. medieval maps are played in medieval style. */
export const MapIdSchema = z.enum(MAP_IDS);

export const RoomSettings = z.object({
    map: MapIdSchema,
    rounds: z.number().int().min(ROUNDS_MIN).max(ROUNDS_MAX),
    placement: z.enum(["draft", "random"]),
    seats: z.number().int().min(ROOM_SEATS_MIN).max(ROOM_SEATS_MAX),
    /** Pool every player's questions come from. */
    language: QuestionLanguage,
    category: QuestionCategory,
    /** Whether unowned regions fight back (agents.md §2.1). */
    neutralForces: z.boolean(),
    powerUps: PowerUpSettingsSchema,
});
export type RoomSettings = z.infer<typeof RoomSettings>;

/** What the author can set a seat to. Players fill open seats by joining. */
export const SeatSetting = z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("open") }),
    z.object({ kind: z.literal("bot"), difficulty: z.enum(Difficulty) }),
]);
export type SeatSetting = z.infer<typeof SeatSetting>;

const RoomName = z.string().trim().min(1).max(40);
const RoomPassword = z.string().min(1).max(64);
const RoomId = z.string().min(1).max(64);

/** Start receiving `rooms` updates (the room list). */
export const WatchRoomsMessage = z.object({ type: z.literal("watchRooms") });
export const UnwatchRoomsMessage = z.object({ type: z.literal("unwatchRooms") });
export const CreateRoomMessage = z.object({
    type: z.literal("createRoom"),
    name: RoomName,
    /** Omitted or empty: open room. */
    password: z.string().max(64).optional(),
    settings: RoomSettings,
});
export const JoinRoomMessage = z.object({
    type: z.literal("joinRoom"),
    roomId: RoomId,
    password: RoomPassword.optional(),
});
export const LeaveRoomMessage = z.object({ type: z.literal("leaveRoom") });
/** Author only. */
export const UpdateSettingsMessage = z.object({
    type: z.literal("updateSettings"),
    settings: RoomSettings.partial(),
});
/** Author only. Making an occupied seat a bot removes its player. */
export const SetSeatMessage = z.object({
    type: z.literal("setSeat"),
    index: z.number().int().min(0).max(ROOM_SEATS_MAX - 1),
    seat: SeatSetting,
});
/** Author only, when every seat is filled: starts the countdown. */
export const LockRoomMessage = z.object({ type: z.literal("lockRoom") });
/** Author only: stops the countdown and unlocks. */
export const UnlockRoomMessage = z.object({ type: z.literal("unlockRoom") });

// Chat (agents.md §2.10) ----------------------------------------------------

export const CHAT_MAX_LENGTH = 200;
/** A room keeps this many messages for players who join or reconnect. */
export const CHAT_HISTORY = 50;

/** Says something to everyone in the room, before, during or after a match. */
export const SendChatMessage = z.object({
    type: z.literal("sendChat"),
    text: z.string().trim().min(1).max(CHAT_MAX_LENGTH),
});

// Matches ------------------------------------------------------------------

/**
 * How long the server gives each step of a match. The client's animations
 * fit inside these, so every player sees the same moment at the same time.
 */
export const MATCH_TIMING = {
    /** A human choosing a capital or a target (agents.md §2.8). */
    choiceMs: 20_000,
    /** Revealing a capital chosen by a bot or placed at random. */
    capitalRevealMs: 2_900,
    /** Revealing a capital a human clicked (no "selecting…" pause). */
    ownCapitalRevealMs: 1_800,
    botThinkMs: 1_500,
    botAttackMs: 2_000,
    /** The attack crosses the map and the two sides clash. */
    battleIntroMs: 3_000,
    chainAnnounceMs: 2_800,
    /** Extra wait for answers in flight when a question's time runs out. */
    answerGraceMs: 600,
    /** A bots-only question is shown this long. */
    spectateMs: 4_000,
    mcqRevealMs: 3_800,
    tieBreakerMs: 3_000,
    numericRevealMs: 4_800,
    /** The result in words, then on the map (conquest, hit or defence). */
    resultMs: 5_600,
    /** A region taken without a fight, shown on the map. */
    claimMs: 1_200,
    roundEndMs: 2_400,
} as const;

/** Points per event, for human players only (agents.md §2.7). */
export const POINT_VALUES = {
    correct_answer: 10,
    tiebreaker_win: 10,
    region_taken: 25,
    capital_hit: 25,
    capital_captured: 100,
    victory: 200,
} as const;
export type PointsReason = keyof typeof POINT_VALUES;
/** How many times each event happened. */
export type PointsTally = Partial<Record<PointsReason, number>>;

export function pointsTotal(tally: PointsTally): number {
    return (Object.keys(tally) as PointsReason[]).reduce(
        (sum, reason) => sum + (tally[reason] ?? 0) * POINT_VALUES[reason],
        0
    );
}

export const SoloSettings = z.object({
    map: RoomSettings.shape.map,
    rounds: RoomSettings.shape.rounds,
    placement: RoomSettings.shape.placement,
    language: QuestionLanguage,
    category: RoomSettings.shape.category,
    neutralForces: RoomSettings.shape.neutralForces,
    powerUps: PowerUpSettingsSchema,
    /** One entry per opponent (1–4). */
    bots: z.array(z.enum(Difficulty)).min(1).max(ROOM_SEATS_MAX - 1),
});
export type SoloSettings = z.infer<typeof SoloSettings>;

/** Single-player: a private room with bots that starts at once. */
export const StartSoloMessage = z.object({
    type: z.literal("startSolo"),
    settings: SoloSettings,
});
/** A capital, a region to claim, or a target (on your turn). */
export const SelectRegionMessage = z.object({
    type: z.literal("selectRegion"),
    regionId: z.string().min(1).max(64),
});
/**
 * Use a power-up (agents.md §2.5). `regionId` is the region to fortify.
 * The server answers with a private `powerUpEffect` event, or an error.
 */
export const UsePowerUpMessage = z.object({
    type: z.literal("usePowerUp"),
    kind: PowerUpKindSchema,
    regionId: z.string().min(1).max(64).optional(),
});
/** Option index (multiple choice) or the number (tie-breaker). */
export const AnswerMessage = z.object({
    type: z.literal("answer"),
    value: z.number().finite(),
});

export const ClientMessage = z.discriminatedUnion("type", [
    StartSoloMessage,
    SelectRegionMessage,
    AnswerMessage,
    UsePowerUpMessage,
    AuthMessage,
    PingMessage,
    WatchRoomsMessage,
    UnwatchRoomsMessage,
    CreateRoomMessage,
    JoinRoomMessage,
    LeaveRoomMessage,
    UpdateSettingsMessage,
    SetSeatMessage,
    LockRoomMessage,
    UnlockRoomMessage,
    SendChatMessage,
]);
export type ClientMessage = z.infer<typeof ClientMessage>;

// ---------------------------------------------------------------- server → client

/**
 * The pictures a player can choose from; the app draws them (ui/Avatar.tsx).
 * Keep in step with `Avatar` in Django's users/models.py, which checks them.
 */
export const AVATARS = [
    "knight",
    "king",
    "queen",
    "hoplite",
    "centurion",
    "khan",
    "grenadier",
    "admiral",
    "pilot",
    "commando",
    "lion",
    "owl",
] as const;
export type AvatarId = (typeof AVATARS)[number];

export const PublicUser = z.object({
    uuid: z.string(),
    /** What other players see: username, or the part of the email before @. */
    displayName: z.string(),
    points: z.number().int(),
    /** One of `AVATARS`, or "" for none. */
    avatar: z.string(),
});
export type PublicUser = z.infer<typeof PublicUser>;

/** A player as the others in the room see them. */
export type RoomPlayer = Pick<PublicUser, "uuid" | "displayName" | "avatar">;

export interface ChatMessage {
    /** Counts up within a room. */
    id: number;
    from: RoomPlayer;
    text: string;
}

export const ErrorCode = z.enum([
    "bad_message",
    "unauthenticated",
    "auth_failed",
    "auth_timeout",
    "protocol_mismatch",
    /** Another connection logged in as the same user. */
    "replaced",
    "room_not_found",
    "wrong_password",
    /** Too many wrong room passwords; wait a while. */
    "too_many_attempts",
    "room_full",
    "room_locked",
    "already_in_room",
    "not_in_room",
    "not_author",
    "invalid",
    "not_your_turn",
    "no_questions",
    /** Too many chat messages at once. */
    "chat_too_fast",
    "internal",
]);
export type ErrorCode = z.infer<typeof ErrorCode>;

export type RoomStatus = "waiting" | "countdown" | "playing";

/** One row in the room list. */
export interface RoomSummary {
    id: string;
    name: string;
    author: string;
    hasPassword: boolean;
    status: RoomStatus;
    settings: RoomSettings;
    /** Seats taken by players or bots. */
    filled: number;
}

export type SeatView =
    | {
          kind: "open";
          /** null while the seat is free. */
          player: RoomPlayer | null;
      }
    | { kind: "bot"; difficulty: Difficulty; name: string };

/** The room the client is in, in full. */
export interface RoomView {
    id: string;
    name: string;
    hasPassword: boolean;
    authorUuid: string;
    status: RoomStatus;
    settings: RoomSettings;
    seats: SeatView[];
    /** Time left until the match starts, while `status` is "countdown". */
    countdownMs: number | null;
}

/** Game state as players see it: no map (clients have it), no battle. */
export type MatchSnapshot = Omit<PublicGameState, "map" | "battle">;

export type PublicQuestion =
    | { kind: "mcq"; text: string; category?: string; options: string[] }
    | { kind: "numeric"; text: string; category?: string };

export type MatchEvent =
    | {
          kind: "started";
          matchId: string;
          you: PlayerId;
          map: MapId;
          state: MatchSnapshot;
          /** Re-sent after a reconnect: show the board as it is, no intro. */
          resumed: boolean;
      }
    /** New state, e.g. after capitals were placed. */
    | { kind: "state"; state: MatchSnapshot }
    /** Sent to the player who must choose. */
    | {
          kind: "prompt";
          prompt: "capital" | "claim" | "target";
          options: RegionId[];
          timeMs: number;
      }
    | { kind: "turn"; playerId: PlayerId }
    /** `auto`: the player's time ran out and the server chose for them. */
    | { kind: "target"; playerId: PlayerId; targetId: RegionId; auto: boolean }
    /** A region taken without a fight (neutral forces off). */
    | {
          kind: "claimed";
          playerId: PlayerId;
          regionId: RegionId;
          state: MatchSnapshot;
      }
    | {
          kind: "battle";
          attackerId: PlayerId;
          defenderId: PlayerId | null;
          targetId: RegionId;
          chainIndex: number;
          isCapital: boolean;
          hp: number;
          walled: boolean;
      }
    | {
          kind: "question";
          question: PublicQuestion;
          timeMs: number;
          /** When a bot opponent answers (ms after the question appears). */
          opponentMs: number | null;
      }
    | { kind: "answered"; side: Side }
    | {
          kind: "mcqResult";
          correctIndex: number;
          answers: Partial<Record<Side, McqAnswer>>;
      }
    | { kind: "tieBreaker" }
    | {
          kind: "numericResult";
          correctValue: number;
          answers: Partial<Record<Side, NumericAnswer>>;
          winner: Side;
      }
    | { kind: "battleResult"; result: BattleResult; state: MatchSnapshot }
    | { kind: "roundEnd"; round: number; final: boolean }
    /**
     * Someone used a power-up (to everyone). `state` carries the new charges
     * and, for fortify, the wall. What it revealed goes only to the user, in
     * `powerUpEffect`.
     */
    | {
          kind: "powerUpUsed";
          playerId: PlayerId;
          powerUp: PowerUpKindType;
          state: MatchSnapshot;
      }
    /** Private: what the power-up you used revealed or changed. */
    | { kind: "powerUpEffect"; effect: PowerUpEffect }
    /** Someone earned a power-up (reward / catch-up modes), to everyone. */
    | {
          kind: "powerUpGranted";
          playerId: PlayerId;
          powerUp: PowerUpKindType;
          reason: PowerUpGrantReason;
          state: MatchSnapshot;
      }
    /** A player quit or didn't come back; a bot plays for them now. */
    | { kind: "botTakeover"; playerId: PlayerId; state: MatchSnapshot }
    | {
          kind: "gameOver";
          state: MatchSnapshot;
          /** What each human player earned, by event. */
          points: Record<PlayerId, PointsTally>;
      };

export type RoomLeftReason = "left" | "removed" | "closed";

export type ServerMessage =
    /** `inRoom`: the player still has a seat; its `room` message follows. */
    | { type: "welcome"; user: PublicUser; inRoom: boolean }
    | { type: "pong" }
    | { type: "error"; code: ErrorCode; message: string }
    | { type: "rooms"; rooms: RoomSummary[] }
    | { type: "room"; room: RoomView }
    | { type: "roomLeft"; roomId: string; reason: RoomLeftReason }
    | { type: "match"; event: MatchEvent }
    /** What was said in the room so far, after joining or reconnecting. */
    | { type: "chatHistory"; messages: ChatMessage[] }
    | { type: "chat"; message: ChatMessage }
    /** The account's points balance changed (points were saved). */
    | { type: "balance"; points: number };

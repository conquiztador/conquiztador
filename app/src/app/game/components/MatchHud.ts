import type { PowerUpInventory } from "@conquiztador/core";
import type { Messages } from "app/i18n";
import { createStore } from "app/ui/store";

export interface HudPlayer {
    id: string;
    name: string;
    color: number;
    isBot: boolean;
    /** One of `AVATARS`, or "" for none. */
    avatar: string;
    regions: number;
    capitalHp: number;
    eliminated: boolean;
    active: boolean;
    /** Power-up charges (null when power-ups are off). */
    charges: PowerUpInventory | null;
}

/**
 * Where the HUD goes, in window CSS pixels.
 * - side: a column on the right `width` px wide (landscape).
 * - top: a bar across the top `barHeight` px tall, with the player grid
 *   starting at `playersTop` under the map (portrait).
 */
export type HudLayout =
    | { kind: "side"; width: number }
    | { kind: "top"; barHeight: number; playersTop: number };

export interface MatchHudState {
    visible: boolean;
    round: number;
    rounds: number;
    /** Status line, rendered in the current language. */
    message: (m: Messages) => string;
    /** `performance.now()` time your choice is due (capital/target), or null. */
    deadline: number | null;
    players: HudPlayer[];
    layout: HudLayout;
    onQuit: () => void;
}

export const matchHud = createStore<MatchHudState>({
    visible: false,
    round: 1,
    rounds: 1,
    message: () => "",
    deadline: null,
    players: [],
    layout: { kind: "side", width: 240 },
    onQuit: () => undefined,
});

const BANNER_MS = 1300;

/** The round shown in big letters across the map, or null. */
export const bannerStore = createStore<number | null>(null);

/** Announces the round that's about to start. */
export function showBanner(round: number) {
    bannerStore.set(round);
    setTimeout(() => bannerStore.set(null), BANNER_MS);
}

/** Sizes shared by the HUD view and the map layout. */
export const HUD = {
    margin: 8,
    sideMin: 240,
    sideMax: 300,
    barHeight: 96,
    /** Height of one row in the portrait player grid. */
    playerRow: 58,
    /** Height of the portrait power-up bar (above the player grid). */
    powerUpBar: 64,
};

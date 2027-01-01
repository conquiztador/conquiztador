import * as PIXI from "pixi.js";

import { era, MapEra } from "app/era";

export const FONT = '"Onest Variable", system-ui, sans-serif';
const FONTS: Record<MapEra, string> = {
    modern: FONT,
    medieval: "Alegreya, Georgia, serif",
    ancient: "Philosopher, Georgia, serif",
    napoleonic: "Alegreya, Georgia, serif",
    worldWar1: '"Old Standard TT", Georgia, serif',
    worldWar2: FONT,
};

/** The canvas's colours; everything else uses the CSS variables. */
const MODERN = {
    background: 0xeef1f6,
    text: 0x1a2130,
    neutral: 0x8792a5,
    /** Unowned land on the map. */
    land: 0xd3dae5,
    border: 0xffffff,
    correct: 0x1a7f4b,
    wrong: 0xc9353d,
    /** Regions you can choose. */
    highlight: 0xffc53d,
    /** Gold that stays readable as text on white. */
    gold: 0x8a5a00,
};
const COLORS: Record<MapEra, typeof MODERN> = {
    modern: MODERN,
    /** Ink and dyes on parchment, over a pale sea. */
    medieval: {
        background: 0xb4c4b7,
        text: 0x2f1c0e,
        neutral: 0x7c684a,
        land: 0xdccba0,
        border: 0xf6ecd0,
        correct: 0x3f6b2a,
        wrong: 0x9c2420,
        highlight: 0xe2ab35,
        gold: 0x7a4d00,
    },
    /** Marble and terracotta by the Aegean. */
    ancient: {
        background: 0xa8c8d2,
        text: 0x1f2a36,
        neutral: 0x7d8078,
        land: 0xe6dcc4,
        border: 0xfdfaf2,
        correct: 0x3d6b35,
        wrong: 0xa63a22,
        highlight: 0xe8b23a,
        gold: 0x7d5200,
    },
    /** An engraved map tinted with watercolour: cream land, misty blue sea. */
    napoleonic: {
        background: 0xa9bfcd,
        text: 0x1c2438,
        neutral: 0x76798a,
        land: 0xe9e0ce,
        border: 0xfffaf0,
        correct: 0x2f6b45,
        wrong: 0xa32a35,
        highlight: 0xe6b137,
        gold: 0x7a5200,
    },
    /** A staff map: khaki land, grey sea. */
    worldWar1: {
        background: 0xa9b5b3,
        text: 0x25251d,
        neutral: 0x77745f,
        land: 0xddd5bb,
        border: 0xf6f1e2,
        correct: 0x466a2f,
        wrong: 0xa52f25,
        highlight: 0xe0ab33,
        gold: 0x735000,
    },
    /** An operations map: field grey-green land, steel sea. */
    worldWar2: {
        background: 0x9fb0b8,
        text: 0x1e2622,
        neutral: 0x6c756c,
        land: 0xd3d6c2,
        border: 0xf3f4ea,
        correct: 0x356b3c,
        wrong: 0xa8322c,
        highlight: 0xe8b62e,
        gold: 0x6d5000,
    },
};

/** Distinct, colour-blind-friendly-ish player colours (index = seat). */
export const PLAYER_COLORS = [0x2f6fe0, 0xdc4450, 0x2b9a5a, 0xe5850f, 0x8b4fd0];
const SEAT_COLORS: Record<MapEra, number[]> = {
    modern: PLAYER_COLORS,
    /** Heraldic tinctures: azure, gules, vert, or, purpure. */
    medieval: [0x2c5a9c, 0xa93232, 0x3f7a3a, 0xc07a10, 0x6f3f83],
    /** Aegean blue, terracotta, olive, saffron, Tyrian purple. */
    ancient: [0x1f6390, 0xb4452a, 0x66782c, 0xc98a12, 0x7b2d5e],
    /** Imperial blue, redcoat scarlet, rifle green, cuirass brass, violet. */
    napoleonic: [0x2b4f9e, 0xb52f3c, 0x356e50, 0xc68a1a, 0x74458c],
    /** Horizon blue, poppy red, olive drab, brass, plum. */
    worldWar1: [0x3d6a93, 0xb03a2e, 0x5f7031, 0xbd8318, 0x6d4470],
    /** Air force blue, signal red, olive drab, desert ochre, dusk purple. */
    worldWar2: [0x2f5f8a, 0xb5382f, 0x566b2f, 0xc07f1c, 0x68497e],
};

/** The current era's canvas colours. Read when drawing, not cached. */
export const colors = () => COLORS[era()];
export const playerColors = () => SEAT_COLORS[era()];

export function label(
    text: string,
    size = 20,
    color: number = colors().text,
    options: Partial<PIXI.TextStyleOptions> = {}
): PIXI.Text {
    return new PIXI.Text({
        text,
        style: {
            fontFamily: FONTS[era()],
            fontSize: size,
            fill: color,
            fontWeight: "600",
            ...options,
        },
    });
}

export function wait(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Runs `update(t)` with t going 0→1 over `durationMs` on the given ticker. */
export function tween(
    ticker: PIXI.Ticker,
    durationMs: number,
    update: (t: number) => void
): Promise<void> {
    return new Promise((resolve) => {
        // By the clock: Pixi caps its delta when frames are slow, and the
        // animation would outlast the server's pause.
        const start = performance.now();
        const step = () => {
            const t = Math.min(1, (performance.now() - start) / durationMs);
            update(t);
            if (t >= 1) {
                ticker.remove(step);
                resolve();
            }
        };
        ticker.add(step);
    });
}

export const easeOut = (t: number) => 1 - (1 - t) ** 3;

export const easeOutBack = (t: number) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

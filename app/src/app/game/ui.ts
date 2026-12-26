import * as PIXI from "pixi.js";

export const FONT = '"Onest Variable", system-ui, sans-serif';

/** Shared by the canvas and the battle texts; the rest is in main.css. */
export const COLORS = {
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

/** Distinct, colour-blind-friendly-ish player colours (index = seat). */
export const PLAYER_COLORS = [0x2f6fe0, 0xdc4450, 0x2b9a5a, 0xe5850f, 0x8b4fd0];

export function label(
    text: string,
    size = 20,
    color: number = COLORS.text,
    options: Partial<PIXI.TextStyleOptions> = {}
): PIXI.Text {
    return new PIXI.Text({
        text,
        style: {
            fontFamily: FONT,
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

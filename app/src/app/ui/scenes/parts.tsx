import type { ReactNode } from "react";

export type SceneKind =
    /** Two tanks facing off as a battle opens. */
    | "versus"
    /** Radar sweep: a siege goes on, or a tie-breaker decides. */
    | "radar"
    /** Tanks roll into a city under the winner's flag. */
    | "conquer"
    /** Air defence stops the attack. */
    | "defended"
    /** You lost a region or your attack failed. */
    | "fallen"
    /** A missile hits a capital or its wall. */
    | "strike"
    /** The winner's flag over a fallen capital. */
    | "capital"
    | "victory"
    | "defeat";

/**
 * Artwork is 800×600, cropped to fill its box from the bottom centre: keep
 * what matters low and within x 240–560, the part a phone shows.
 */
export const W = 800;
export const GROUND = 530;

/** Sky from top to horizon, the light on the horizon, far and near skyline. */
export type Palette = [string, string, string, string, string];

/** Outlines of a skyline and its lit windows, as paths. */
export interface Skyline {
    outline: string;
    windows: string;
}

/** What a scene is drawn with; the frame (`Scene`) provides it. */
export interface SceneTools {
    /** The winner's (or attacker's) player colour, and the other side's. */
    color: string;
    rival: string;
    /** The light on the horizon, for rims, and the nearest ground. */
    light: string;
    near: string;
    glow: (x: number, y: number, r: number, fill?: Glow) => ReactNode;
    smoke: (x: number, y: number, scale?: number) => ReactNode;
    fire: (x: number, y: number, scale?: number) => ReactNode;
    blast: (x: number, y: number, scale?: number) => ReactNode;
    /** Fill for the gradients `glow` uses, and the radar's sweep. */
    url: (name: Glow | "sweep") => string;
}
export type Glow = "glow" | "mine" | "rival" | "fire" | "smoke";

/** The artwork of one era. */
export interface SceneSet {
    palettes: Record<SceneKind, Palette>;
    /** Far and near. */
    skyline: [Skyline, Skyline];
    ruins: [Skyline, Skyline];
    /** Scenes that fill the box themselves, without skyline and ground. */
    bare: SceneKind[];
    /** What tells each scene apart from the others. */
    actors: (tools: SceneTools) => Record<SceneKind, () => ReactNode>;
}

/** Always the same "random" numbers, so a scene never changes shape. */
export function dice(seed: number) {
    let n = seed;
    return () => {
        n = (n * 16807) % 2147483647;
        return n / 2147483647;
    };
}

export interface At {
    x: number;
    y: number;
    scale?: number;
    flip?: boolean;
}

export const place = ({ x, y, scale = 1, flip }: At) =>
    `translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})`;

export function Flag({ color, ...at }: At & { color: string }) {
    return (
        <g transform={place(at)}>
            <path d="M-2 0V-124H2V0Z" fill="#0b0f18" />
            <g className="scene-flag">
                <path
                    d="M2-122C22-134 38-110 58-120S84-122 92-118V-68C78-74 70-64 54-70S20-82 2-70Z"
                    fill={color}
                />
                <path
                    d="M30-122C38-118 48-116 58-120V-70C48-68 38-74 30-77Z"
                    fill="#000"
                    opacity="0.16"
                />
            </g>
        </g>
    );
}

/** A burst with long and short rays. */
export const SPARK =
    "M" +
    Array.from({ length: 24 }, (_, i) => {
        const a = (i * Math.PI) / 12;
        const reach = i % 2 ? 9 : i % 4 ? 20 : 32;
        return `${Math.cos(a) * reach} ${Math.sin(a) * reach}`;
    }).join("L") +
    "Z";

export const RAIN = (() => {
    const next = dice(7);
    return Array.from(
        { length: 130 },
        () => `M${next() * 860} ${next() * 640 - 40}l-7 24`
    ).join("");
})();

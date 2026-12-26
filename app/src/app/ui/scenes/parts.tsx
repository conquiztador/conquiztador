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

/** Silhouettes of the historic scenes. */
export const INK = "#120d0c";

/** Galloping to the right. */
export const Horse = () => (
    <>
        <path d="M-72-80C-96-84-108-60-116-36-100-44-88-52-70-62Z" />
        <path d="M-62-56-88-34-104-6-94-2-78-26-46-42ZM-46-50-58-26-76 0H-64L-46-20-28-44Z" />
        <path d="M40-50 72-34 92-46 98-40 74-22 34-36ZM54-56 88-52 104-70 111-66 94-42 50-42Z" />
        <path d="M-74-78C-54-94 14-88 40-94 52-118 66-138 84-144L88-156 95-142C108-134 118-118 124-108L116-98C106-102 98-104 90-104 84-80 74-56 56-46 20-38-24-38-52-44-76-52-80-68-74-78Z" />
    </>
);

/** Three crows circling. */
export const Crows = ({ x, y }: At) => (
    <g transform={`translate(${x} ${y})`} fill={INK}>
        <g className="scene-hover">
            {[
                "",
                "translate(58 -34) scale(0.8)",
                "translate(-52 -26) scale(0.7)",
            ].map((t) => (
                <path
                    key={t}
                    transform={t}
                    d="M0 0C8-14 20-16 30-6 40-16 52-14 60 0 48-7 38-4 31 7 22-4 12-7 0 0Z"
                />
            ))}
        </g>
    </g>
);

/** Shot over the walls in both directions, from the middle of the scene. */
export const Arrows = () => (
    <>
        {[
            ["M330 372C270 270 190 270 96 372", 96, 372, 135],
            ["M322 392C260 310 200 320 140 440", 140, 440, 118],
            ["M470 372C530 270 610 270 704 372", 704, 372, 45],
            ["M478 392C540 310 600 320 660 440", 660, 440, 62],
        ].map(([d, x, y, turn]) => (
            <g key={d}>
                <path
                    className="scene-launch"
                    pathLength="1"
                    d={d as string}
                    fill="none"
                    stroke="#e9f1f8"
                    strokeWidth="2.5"
                    opacity="0.6"
                />
                <path
                    transform={`translate(${x} ${y}) rotate(${turn})`}
                    d="M-34-1.5H0V-6L14 0 0 6V1.5H-34L-42 6V-6Z"
                    fill="#f3ead6"
                />
            </g>
        ))}
    </>
);

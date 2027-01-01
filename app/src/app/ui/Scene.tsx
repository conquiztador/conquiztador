import { useId } from "react";

import { MapEra, useEra } from "app/era";
import { ancient } from "./scenes/ancient";
import { medieval } from "./scenes/medieval";
import { modern } from "./scenes/modern";
import { napoleonic } from "./scenes/napoleonic";
import { worldWar1 } from "./scenes/worldWar1";
import { worldWar2 } from "./scenes/worldWar2";
import { Glow, GROUND, SceneKind, SceneSet, W } from "./scenes/parts";
import "./Scene.css";

export type { SceneKind };

const SETS: Record<MapEra, SceneSet> = {
    modern,
    medieval,
    ancient,
    napoleonic,
    worldWar1,
    worldWar2,
};

/** Animated artwork behind a big moment, in the style of the era. */
export function Scene({
    kind,
    color = "#ffc53d",
    rival = "#8792a5",
    era,
}: {
    kind: SceneKind;
    /** The winner's (or attacker's) player colour, for flags and lights. */
    color?: string;
    /** The other side's colour. */
    rival?: string;
    /** Artwork of this era instead of the one on screen. */
    era?: MapEra;
}) {
    const id = useId();
    const current = useEra();
    const set = SETS[era ?? current];
    const [top, low, light, far, near] = set.palettes[kind];
    const url = (name: string) => `url(#${id}${name})`;
    const ruined = kind === "fallen" || kind === "defeat";
    const [back, front] = ruined ? set.ruins : set.skyline;

    const glow = (x: number, y: number, r: number, fill: Glow = "glow") => (
        <circle cx={x} cy={y} r={r} fill={url(fill)} />
    );
    const smoke = (x: number, y: number, scale = 1) => (
        <g transform={`translate(${x} ${y}) scale(${scale})`}>
            <g className="scene-smoke">
                {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                    <circle
                        key={i}
                        cx={i * i * 2.6 + (i % 2 ? 9 : -5)}
                        cy={-i * 40}
                        r={26 + i * 11}
                        fill={url("smoke")}
                    />
                ))}
            </g>
        </g>
    );
    const fire = (x: number, y: number, scale = 1) => (
        <g transform={`translate(${x} ${y}) scale(${scale})`}>
            {glow(0, -8, 62, "fire")}
            <g className="scene-fire">
                <path
                    d="M-20 0C-28-20-10-26-13-46 0-38 0-28 4-22 10-32 8-40 7-48 22-34 28-16 18 0Z"
                    fill="#ff8a3c"
                />
                <path
                    d="M-9 0C-13-12-3-16-3-26 6-18 13-10 9 0Z"
                    fill="#ffe08a"
                />
            </g>
        </g>
    );
    const blast = (x: number, y: number, scale = 1) => (
        <g transform={`translate(${x} ${y}) scale(${scale})`}>
            <g className="scene-blast">
                {glow(0, -30, 190, "fire")}
                {Array.from({ length: 14 }, (_, i) => {
                    const a = Math.PI * (0.04 + (i / 13) * 0.92);
                    const r = i % 2 ? 150 : 112;
                    const [c, s] = [Math.cos(a), -Math.sin(a)];
                    return (
                        <path
                            key={i}
                            d={`M${-s * 5} ${c * 5}L${c * r} ${s * r}L${
                                s * 5
                            } ${-c * 5}Z`}
                            fill="#ffd27a"
                            opacity="0.7"
                        />
                    );
                })}
                <path
                    d="M-86 0C-108-28-82-50-66-48-70-82-34-94-18-80-6-108 38-102 38-74 66-84 86-54 70-38 96-34 98-8 86 0Z"
                    fill="#e8602c"
                />
                <path
                    d="M-58 0C-74-20-52-36-40-32-40-58-14-66-4-54 8-74 34-62 30-44 52-46 60-14 52 0Z"
                    fill="#ffab45"
                />
                <path
                    d="M-32 0C-40-14-26-24-18-20-14-40 8-40 12-26 28-28 34-10 28 0Z"
                    fill="#fff0b8"
                />
            </g>
        </g>
    );

    const actors = set.actors({
        color,
        rival,
        light,
        near,
        glow,
        smoke,
        fire,
        blast,
        url,
    });

    return (
        <svg
            className="scene"
            viewBox={`0 0 ${W} 600`}
            preserveAspectRatio="xMidYMax slice"
            aria-hidden="true"
        >
            <defs>
                <linearGradient id={`${id}sky`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0.1" stopColor={top} />
                    <stop offset="0.9" stopColor={low} />
                </linearGradient>
                <linearGradient id={`${id}sweep`} x1="0" y1="0" x2="1" y2="0.4">
                    <stop stopColor="#5fb4e8" stopOpacity="0" />
                    <stop offset="1" stopColor="#5fb4e8" stopOpacity="0.4" />
                </linearGradient>
                {[
                    ["glow", light, 0.95],
                    ["mine", color, 0.75],
                    ["rival", rival, 0.75],
                    ["fire", "#ffb14d", 0.85],
                    ["smoke", ruined ? "#0c0a10" : "#1a1a26", 0.6],
                ].map(([name, fill, opacity]) => (
                    <radialGradient key={name} id={`${id}${name}`}>
                        <stop
                            stopColor={fill as string}
                            stopOpacity={opacity}
                        />
                        <stop
                            offset="1"
                            stopColor={fill as string}
                            stopOpacity="0"
                        />
                    </radialGradient>
                ))}
            </defs>
            <rect width={W} height="600" fill={url("sky")} />
            {set.bare.includes(kind) ? (
                actors[kind]()
            ) : (
                <>
                    {glow(400, 470, 360)}
                    <path d={back.outline} fill={far} />
                    <path d={back.windows} fill={light} opacity="0.4" />
                    <path d={front.outline} fill={near} />
                    <path d={front.windows} fill={light} opacity="0.55" />
                    <path d={`M0 ${GROUND - 2}h800v80h-800Z`} fill={near} />
                    {actors[kind]()}
                </>
            )}
        </svg>
    );
}

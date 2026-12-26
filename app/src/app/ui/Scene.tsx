import { ReactNode, useId } from "react";

import "./Scene.css";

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
const W = 800;
const GROUND = 530;

/** Sky from top to horizon, the light on the horizon, far and near city. */
const PALETTES: Record<SceneKind, [string, string, string, string, string]> = {
    versus: ["#0d1424", "#33415f", "#8fa3c8", "#26324b", "#121a2b"],
    radar: ["#08111f", "#10233a", "#24496b", "#17304a", "#0b1626"],
    conquer: ["#12283f", "#c9743f", "#ffd08a", "#5b4350", "#1b2233"],
    defended: ["#071226", "#1e4272", "#6fb1ee", "#1b355a", "#0b172b"],
    fallen: ["#1a0d14", "#7c2a24", "#ff7b45", "#46202a", "#170f18"],
    strike: ["#1b1220", "#8a3d20", "#ffb347", "#4b2a2d", "#191420"],
    capital: ["#1c1b38", "#b0673c", "#ffd98f", "#5a4152", "#1c1d30"],
    victory: ["#173a5e", "#e59a55", "#ffe3a6", "#7d5f68", "#232b3f"],
    defeat: ["#0e131c", "#38424f", "#77838f", "#28313d", "#10151e"],
};

/** Always the same "random" numbers, so a scene never changes shape. */
function dice(seed: number) {
    let n = seed;
    return () => {
        n = (n * 16807) % 2147483647;
        return n / 2147483647;
    };
}

function city(seed: number, low: number, high: number, ruined: boolean) {
    const next = dice(seed);
    let outline = "";
    let windows = "";
    for (let x = -10; x < W; ) {
        const w = 26 + next() * 38;
        const top = GROUND - low - next() * (high - low);
        const right = x + w;
        if (ruined)
            outline +=
                `M${x} ${GROUND}V${top + next() * 20}l${w * 0.25} ${
                    8 + next() * 14
                }l${w * 0.2} ${-14 * next()}l${w * 0.25} ${20 + next() * 22}` +
                `L${right} ${top + 14 + next() * 30}V${GROUND}Z`;
        else {
            outline += `M${x} ${GROUND}V${top}H${right}V${GROUND}Z`;
            const roof = next();
            if (roof > 0.6) outline += `M${x + w / 2 - 1} ${top}v-24h2v24Z`;
            else if (roof > 0.25)
                outline += `M${x + 5} ${top}v-9h${w * 0.4}v9Z`;
        }
        for (let wy = top + 38; wy < GROUND - 12; wy += 13)
            for (let wx = x + 6; wx < right - 8; wx += 9)
                if (next() > (ruined ? 0.95 : 0.72))
                    windows += `M${wx} ${wy}h4v5h-4Z`;
        x = right + (next() > 0.7 ? 6 : 0);
    }
    return { outline, windows };
}

const FAR = city(11, 90, 190, false);
const NEAR = city(29, 40, 105, false);
const FAR_RUINS = city(17, 70, 170, true);
const NEAR_RUINS = city(41, 24, 90, true);

interface At {
    x: number;
    y: number;
    scale?: number;
    flip?: boolean;
}

const place = ({ x, y, scale = 1, flip }: At) =>
    `translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})`;

/** Faces right; (x, y) is the ground under its middle. */
function Tank({ rim, wreck, ...at }: At & { rim: string; wreck?: boolean }) {
    return (
        <g transform={place(at)}>
            <g transform="translate(-100 -69)" fill="#0b0f18">
                <rect x="8" y="42" width="180" height="27" rx="13" />
                <path d="M2 43 24 33H170L194 42 184 54H12Z" />
                <g transform={wreck ? "rotate(9 100 30)" : undefined}>
                    <path d="M46 34 54 17 74 10H126L150 18 154 34Z" />
                    <path d="M84 11V4h24v7ZM92 5l20-4v2l-16 4Z" />
                    <g transform={wreck ? "rotate(10 148 24)" : undefined}>
                        <path d="M148 19h40v-2h22v2h30v-2h9v10h-9v-2h-30v2h-22v-2h-40Z" />
                        <path
                            d="M150 19h38M210 19h30"
                            stroke={rim}
                            strokeWidth="1.6"
                        />
                    </g>
                    <path
                        d="M54 17 74 10H84M108 10H126L150 18M62 14 55-24M70 12 68-14"
                        fill="none"
                        stroke={rim}
                        strokeWidth="1.8"
                    />
                </g>
                <path
                    d="M2 43 24 33H46M154 33H170L194 42"
                    fill="none"
                    stroke={rim}
                    strokeWidth="1.8"
                />
                <g fill="#2a3244">
                    {[24, 48, 72, 96, 120, 144, 170].map((x) => (
                        <circle key={x} cx={x} cy="57" r="8" />
                    ))}
                </g>
                <path d="M10 44H188L184 52H14Z" fill="#161c2a" />
            </g>
        </g>
    );
}

/** Seen from below, nose up before `turn`. */
function Jet({ turn, trail, ...at }: At & { turn: number; trail?: string }) {
    return (
        <g transform={`${place(at)} rotate(${turn})`}>
            {trail && (
                <path d="M-3 34 -9 520H9L3 34Z" fill={trail} opacity="0.6" />
            )}
            <path
                d="M0-46 4-30 6-12 34 14V20L9 15 8 26 19 36V41L0 36-19 41V36L-8 26-9 15-34 20V14L-6-12-4-30Z"
                fill="#0b0f18"
            />
            <path d="M0-34 2.5-24 0-16-2.5-24Z" fill="#7f93b5" />
        </g>
    );
}

function Helicopter({ rim, ...at }: At & { rim: string }) {
    return (
        <g transform={place(at)}>
            <g className="scene-hover">
                <path
                    d="M64 2C62-9 50-14 40-15L30-24H-12L-28-13-98-17-112-40H-120L-114-10-34 7-22 15H40C54 15 65 10 64 2ZM4-24V-34H10V-24Z"
                    fill="#0b0f18"
                />
                <path
                    d="M-8 4H26V11H-8ZM28 15l6 8h8v3H22v-3h6l-4-8ZM-20 15l-4 9h-6v3h16v-3h-4l3-9ZM44 14l12 3v3l-14-2Z"
                    fill="#0b0f18"
                />
                <path d="M40-12 59-4 44-3 34-12Z" fill={rim} opacity="0.75" />
                <path
                    d="M-112-40-98-17-28-13-12-24H30"
                    fill="none"
                    stroke={rim}
                    strokeWidth="1.5"
                />
                <ellipse
                    className="scene-rotor"
                    cx="7"
                    cy="-36"
                    rx="104"
                    ry="3"
                    fill="#0b0f18"
                    opacity="0.75"
                />
                <circle
                    cx="-115"
                    cy="-28"
                    r="17"
                    fill="none"
                    stroke="#0b0f18"
                    strokeWidth="2.5"
                    opacity="0.6"
                />
            </g>
        </g>
    );
}

function Flag({ color, ...at }: At & { color: string }) {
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

/** Launcher truck with its tubes raised. */
function Launcher({ rim, ...at }: At & { rim: string }) {
    return (
        <g transform={place(at)} fill="#0b0f18">
            <path d="M-78-14H64V-24H78L92-44H112V-14Z" />
            <path
                d="M-78-14V-24H78L92-44H112V-14"
                fill="none"
                stroke={rim}
                strokeWidth="1.6"
            />
            <path d="M84-28 94-41H106V-28Z" fill={rim} opacity="0.6" />
            {[-60, -36, 20, 44, 94].map((x) => (
                <circle
                    key={x}
                    cx={x}
                    cy="-9"
                    r="9"
                    stroke={rim}
                    strokeOpacity="0.5"
                />
            ))}
            <g transform="translate(-58 -24) rotate(-52)">
                <path d="M0-30H104V0H0Z" />
                <path
                    d="M0-30H104M0-15H104M104-30V0"
                    stroke={rim}
                    strokeWidth="1.6"
                />
            </g>
            <path d="M-20-24-6-60 0-58-8-24Z" />
        </g>
    );
}

function Capitol({ rim }: { rim: string }) {
    return (
        <g transform={`translate(400 ${GROUND}) scale(0.82)`} fill="#141727">
            <path d="M-190 0V-66H-92V-78H92V-66H190V0Z" />
            <path d="M-78-78 0-112 78-78Z" />
            <path d="M-46-98V-128H46V-98ZM-40-128C-40-196 40-196 40-128ZM-7-176V-196H7V-176Z" />
            <path
                d="M-190-66H-92V-78H-78L-46-92M46-92 78-78H92V-66H190M-40-128C-40-196 40-196 40-128"
                fill="none"
                stroke={rim}
                strokeWidth="2"
            />
            <g fill={rim} opacity="0.55">
                {[-68, -44, -20, 12, 36, 60].map((x) => (
                    <path key={x} d={`M${x}-70h8V-8h-8Z`} />
                ))}
                {[-176, -152, -128, 118, 142, 166].map((x) => (
                    <path key={x} d={`M${x}-50h9v16h-9ZM${x}-26h9v14h-9Z`} />
                ))}
            </g>
        </g>
    );
}

export function Scene({
    kind,
    color = "#ffc53d",
    rival = "#8792a5",
}: {
    kind: SceneKind;
    /** The winner's (or attacker's) player colour, for flags and lights. */
    color?: string;
    /** The other side's colour. */
    rival?: string;
}) {
    const id = useId();
    const [top, low, light, far, near] = PALETTES[kind];
    const url = (name: string) => `url(#${id}${name})`;
    const ruined = kind === "fallen" || kind === "defeat";
    const [back, front] = ruined ? [FAR_RUINS, NEAR_RUINS] : [FAR, NEAR];

    const glow = (x: number, y: number, r: number, fill = "glow") => (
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

    /** What tells this scene apart from the others. */
    const actors: Record<SceneKind, () => ReactNode> = {
        versus: () => (
            <>
                {glow(230, 500, 260, "mine")}
                {glow(570, 500, 260, "rival")}
                <g className="scene-from-left">
                    <Tank x={292} y={566} scale={0.86} rim={color} />
                </g>
                <g className="scene-from-right">
                    <Tank x={508} y={566} scale={0.86} rim={rival} flip />
                </g>
            </>
        ),
        radar: () => (
            <g transform="translate(400 330)">
                <g fill="none" stroke="#5fb4e8" strokeWidth="1.5">
                    {[70, 140, 210, 280, 350, 420].map((r) => (
                        <circle key={r} r={r} opacity={0.5 - r / 1100} />
                    ))}
                    <path
                        d="M-420 0H420M0-420V420M-297-297 297 297M-297 297 297-297"
                        opacity="0.22"
                    />
                </g>
                <path
                    className="scene-sweep"
                    d="M0 0V-420A420 420 0 0 1 297-297Z"
                    fill={url("sweep")}
                />
                {[
                    [-96, 122],
                    [118, 158],
                    [66, -132],
                    [-128, -108],
                    [-250, 40],
                    [262, -40],
                ].map(([x, y]) => (
                    <g key={x} transform={`translate(${x} ${y})`}>
                        <circle r="12" fill="#ffc53d" opacity="0.25" />
                        <circle r="4.5" fill="#ffc53d" />
                    </g>
                ))}
                <g
                    className="scene-lock"
                    fill="none"
                    stroke="#ff6b5e"
                    strokeWidth="3"
                >
                    <path d="M92 146V132H106M130 132H144V146M144 170V184H130M106 184H92V170" />
                </g>
            </g>
        ),
        conquer: () => (
            <>
                <g className="scene-fly">
                    <Jet x={300} y={150} turn={62} scale={0.8} trail="#fff" />
                    <Jet x={410} y={92} turn={62} scale={0.8} trail="#fff" />
                </g>
                {smoke(170, 470, 0.9)}
                {smoke(640, 480, 0.8)}
                <Flag x={478} y={532} scale={1.15} color={color} />
                <g className="scene-from-left">
                    <Tank x={196} y={546} scale={0.7} rim={light} />
                    <Tank x={372} y={574} scale={1.05} rim={light} />
                </g>
            </>
        ),
        defended: () => (
            <>
                {[
                    ["M350 470C335 340 320 220 286 140", 286, 140],
                    ["M362 470C372 330 410 210 500 126", 500, 126],
                    ["M372 474C420 380 500 300 640 246", 640, 246],
                ].map(([d, x, y]) => (
                    <g key={d}>
                        <path
                            className="scene-launch"
                            pathLength="1"
                            d={d as string}
                            fill="none"
                            stroke="#d8ecff"
                            strokeWidth="4"
                            strokeLinecap="round"
                            opacity="0.75"
                        />
                        <g transform={`translate(${x} ${y})`}>
                            <g className="scene-burst">
                                {glow(0, 0, 60, "fire")}
                                <path d={SPARK} fill="#fff0b8" />
                            </g>
                        </g>
                    </g>
                ))}
                <Launcher x={400} y={568} scale={1.05} rim={light} />
                <Launcher x={150} y={552} scale={0.7} rim={light} />
                <Launcher x={650} y={552} scale={0.7} rim={light} />
            </>
        ),
        fallen: () => (
            <>
                {smoke(250, 470, 1.25)}
                {smoke(600, 460, 1.1)}
                {fire(258, 512, 0.9)}
                {fire(604, 508, 0.8)}
                {smoke(404, 500, 0.9)}
                <Tank x={392} y={572} rim={light} wreck />
                {fire(376, 510, 0.9)}
            </>
        ),
        strike: () => (
            <>
                {smoke(300, 470, 1.1)}
                {smoke(500, 470, 1.2)}
                {blast(400, 536, 1.15)}
                <g className="scene-fly">
                    <Jet x={330} y={150} turn={70} scale={0.9} trail="#fff" />
                </g>
                <Helicopter x={640} y={172} scale={0.75} rim={light} flip />
                <path d={`M0 ${GROUND + 6}h800v80h-800Z`} fill={near} />
            </>
        ),
        capital: () => (
            <>
                <Capitol rim={light} />
                <Flag x={400} y={371} scale={0.62} color={color} />
                <Helicopter x={296} y={168} scale={0.6} rim={light} />
                <Helicopter x={580} y={150} scale={0.5} rim={light} flip />
                <Tank x={290} y={574} scale={0.72} rim={light} />
                <Tank x={510} y={574} scale={0.72} rim={light} flip />
            </>
        ),
        victory: () => (
            <>
                {/* The Bulgarian colours, trailing across the sky. */}
                <g className="scene-fly">
                    <Jet x={420} y={176} turn={74} scale={0.8} trail="#fff" />
                    <Jet
                        x={470}
                        y={206}
                        turn={74}
                        scale={0.8}
                        trail="#1f9d63"
                    />
                    <Jet
                        x={420}
                        y={236}
                        turn={74}
                        scale={0.8}
                        trail="#e0403f"
                    />
                </g>
                <Helicopter x={690} y={300} scale={0.7} rim={light} flip />
                <Flag x={236} y={534} scale={1.35} color={color} />
                <Flag x={590} y={534} scale={1.1} color={color} />
                <g className="scene-from-left">
                    <Tank x={120} y={576} scale={1.05} rim={light} />
                    <Tank x={400} y={584} scale={0.9} rim={light} />
                </g>
                <Tank x={676} y={576} scale={1.05} rim={light} flip />
            </>
        ),
        defeat: () => (
            <>
                {smoke(120, 470, 1.4)}
                {smoke(650, 470, 1.5)}
                {smoke(400, 480, 1.1)}
                {fire(122, 520, 0.9)}
                {fire(392, 528, 0.7)}
                <Tank x={400} y={584} scale={0.85} rim={light} wreck />
                <Tank x={180} y={576} scale={1.1} rim={light} wreck />
                <Tank x={650} y={574} rim={light} wreck flip />
                {fire(668, 508, 0.9)}
                <path
                    className="scene-rain"
                    d={RAIN}
                    stroke="#b8c6d6"
                    strokeWidth="1.2"
                    opacity="0.35"
                />
            </>
        ),
    };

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
            {kind === "radar" ? (
                actors.radar()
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

/** A burst with long and short rays. */
const SPARK =
    "M" +
    Array.from({ length: 24 }, (_, i) => {
        const a = (i * Math.PI) / 12;
        const reach = i % 2 ? 9 : i % 4 ? 20 : 32;
        return `${Math.cos(a) * reach} ${Math.sin(a) * reach}`;
    }).join("L") +
    "Z";

const RAIN = (() => {
    const next = dice(7);
    return Array.from(
        { length: 130 },
        () => `M${next() * 860} ${next() * 640 - 40}l-7 24`
    ).join("");
})();

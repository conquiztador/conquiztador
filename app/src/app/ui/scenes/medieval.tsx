import {
    At,
    dice,
    GROUND,
    place,
    RAIN,
    SceneSet,
    Skyline,
    SPARK,
    W,
} from "./parts";

const INK = "#120d0c";

const PALETTES: SceneSet["palettes"] = {
    versus: ["#1b1a2e", "#6a4a4a", "#e8b57a", "#443446", "#1c161d"],
    radar: ["#0c1020", "#2b2a44", "#c98a4a", "#26243a", "#131120"],
    conquer: ["#22314f", "#c9743f", "#ffd08a", "#6b4a48", "#241a1c"],
    defended: ["#14233f", "#4f7199", "#d5e2ee", "#33475f", "#141b28"],
    fallen: ["#1a0d14", "#7c2a24", "#ff7b45", "#46202a", "#170f14"],
    strike: ["#1b1220", "#8a3d20", "#ffb347", "#4b2a2d", "#1a1216"],
    capital: ["#231b3d", "#a8623c", "#ffd98f", "#574058", "#201826"],
    victory: ["#2a4a78", "#e8a55c", "#ffe9b4", "#84665e", "#2a2220"],
    defeat: ["#0e131c", "#3a4048", "#838a90", "#2a2f36", "#12141a"],
};

/** A wall top with merlons, going right from the current point. */
function merlons(width: number, size = 9): string {
    const n = Math.max(2, Math.round((width / size - 1) / 2));
    const w = width / (2 * n + 1);
    return `v-${w}h${w}` + `v${w}h${w}v-${w}h${w}`.repeat(n) + `v${w}`;
}

/** Towers joined by curtain walls; ruined ones have broken tops. */
function ramparts(
    seed: number,
    low: number,
    high: number,
    ruined: boolean
): Skyline {
    const next = dice(seed);
    let outline = "";
    let windows = "";
    let tower = false;
    for (let x = -20; x < W; tower = !tower) {
        const w = tower ? 34 + next() * 24 : 50 + next() * 80;
        const rise = tower ? high - next() * (high - low) * 0.5 : low;
        const top = GROUND - rise;
        outline += `M${x} ${GROUND}V${top}`;
        if (ruined)
            outline += `l${w * 0.3} ${rise * 0.3 * next()}l${w * 0.15} ${
                -8 * next()
            }l${w * 0.25} ${rise * 0.4 * next()}L${x + w} ${
                top + rise * 0.3 * next()
            }`;
        else if (tower && next() > 0.45)
            // a pointed roof with a pennant
            outline += `h-5L${x + w / 2 - 1} ${top - w * 1.1}v-14l13 5-11 5v4L${
                x + w + 5
            } ${top}h-5`;
        else outline += merlons(w);
        outline += `V${GROUND}Z`;
        if (tower)
            for (let y = top + 18; y < GROUND - 20; y += 30)
                if (next() > (ruined ? 0.85 : 0.4))
                    windows += `M${x + w / 2 - 2} ${y}q2-4 4 0v10h-4Z`;
        x += w;
    }
    return { outline, windows };
}

/** A lord's banner: swallow-tailed, with a cross. */
function Banner({
    color,
    torn,
    ...at
}: At & { color: string; torn?: boolean }) {
    return (
        <g transform={place(at)}>
            <path d="M-2 0V-140H2V0ZM-4-140 0-154 4-140Z" fill={INK} />
            <path d="M-3-132H62V-128H-3Z" fill={INK} />
            <g className="scene-flag">
                {torn ? (
                    <path
                        d="M2-129H58L52-104 58-90 44-96 40-70 30-84 22-58 14-78 2-66Z"
                        fill={color}
                    />
                ) : (
                    <>
                        <path d="M2-129H58V-52L30-70 2-52Z" fill={color} />
                        <path
                            d="M26-129h8v24h24v8H34v29l-4-2-4 2v-29H2v-8h24Z"
                            fill="#fff"
                            opacity="0.45"
                        />
                    </>
                )}
            </g>
        </g>
    );
}

/** On foot with a spear and a kite shield, facing right. */
function Soldier({ color, rim, ...at }: At & { color: string; rim: string }) {
    return (
        <g transform={place(at)}>
            <path d="M-17 4-13-150h3L-14 4ZM-17-148l6-20 5 20Z" fill={INK} />
            <path
                d="M-11 0-8-38H9L15 0H6L1-25-3 0ZM-13-34C-15-60-11-73 0-75 12-73 15-58 13-34Z"
                fill={INK}
            />
            <path
                d="M-9-78V-88C-9-99-1-104 1-110 4-104 12-99 11-88V-78L6-74H-4Z"
                fill={INK}
            />
            <path
                d="M1-110C4-104 12-99 11-88V-78"
                fill="none"
                stroke={rim}
                strokeWidth="1.6"
            />
            <path
                d="M2-70C12-76 22-75 28-71 30-48 24-30 15-20 6-32 1-48 2-70Z"
                fill={color}
                stroke={INK}
                strokeWidth="2.5"
            />
        </g>
    );
}

/** Charging with a lance, facing right. */
function Knight({ color, rim, ...at }: At & { color: string; rim: string }) {
    return (
        <g transform={place(at)}>
            <g fill={INK}>
                <path d="M-72-80C-96-84-108-60-116-36-100-44-88-52-70-62Z" />
                <path d="M-62-56-88-34-104-6-94-2-78-26-46-42ZM-46-50-58-26-76 0H-64L-46-20-28-44Z" />
                <path d="M40-50 72-34 92-46 98-40 74-22 34-36ZM54-56 88-52 104-70 111-66 94-42 50-42Z" />
                <path d="M-74-78C-54-94 14-88 40-94 52-118 66-138 84-144L88-156 95-142C108-134 118-118 124-108L116-98C106-102 98-104 90-104 84-80 74-56 56-46 20-38-24-38-52-44-76-52-80-68-74-78Z" />
            </g>
            {/* the horse's cloth, in the lord's colour */}
            <path
                d="M-70-78C-50-91 14-86 42-92 50-104 58-116 68-126L84-98C78-74 70-56 58-44L50-28 40-36 30-24 20-34 8-22-2-33-14-22-24-33-36-24-44-35-58-28C-74-48-78-66-70-78Z"
                fill={color}
            />
            <path
                d="M-70-78C-50-91 14-86 42-92 52-118 66-138 84-144"
                fill="none"
                stroke={rim}
                strokeWidth="1.8"
            />
            <g fill={INK}>
                <path d="M-22-84C-24-118-18-134-2-138 12-134 16-116 12-84L22-54 28-50 26-46H14L-4-82Z" />
                <path d="M-15-140V-166L-2-171 13-165 15-150 11-138Z" />
                <path d="M-60-111 176-132 177-128-59-105Z" />
            </g>
            <path d="M0-153H15v3H0Z" fill={rim} />
            <path
                d="M-15-166-2-171 13-165"
                fill="none"
                stroke={rim}
                strokeWidth="1.8"
            />
            <path
                d="M-4-170C-12-190-30-192-40-180-28-182-18-178-12-168Z"
                fill={color}
            />
            <path d="M146-129 116-150 120-126Z" fill={color} />
            <path
                d="M-12-130C0-136 12-136 20-132 22-112 14-98 4-90-6-100-12-112-12-130Z"
                fill={color}
                stroke={INK}
                strokeWidth="3"
            />
        </g>
    );
}

/** Its arm just let go, throwing to the right. */
function Trebuchet({ rim, ...at }: At & { rim: string }) {
    return (
        <g transform={place(at)}>
            <g fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round">
                <path d="M-74-8H74M-52-8 0-112 52-8M-34-44H34" />
                <path d="M-34-74 70-176" strokeWidth="8" />
                <path d="M70-176 112-206" strokeWidth="2.5" />
            </g>
            <path
                d="M-52-8 0-112 52-8M-34-74 70-176"
                fill="none"
                stroke={rim}
                strokeWidth="1.5"
                opacity="0.7"
            />
            <path d="M-58-82-26-88-20-46-62-40Z" fill={INK} />
            {[-54, 54].map((x) => (
                <circle key={x} cx={x} cy="-6" r="13" fill={INK} stroke={rim} />
            ))}
        </g>
    );
}

/** A gatehouse between two towers and a tall keep behind. */
function Castle({
    rim,
    breached,
    ...at
}: At & { rim: string; breached?: boolean }) {
    const tower = (x: number, w: number, h: number) =>
        `M${x - w / 2} 0V${-h}h-5v-14${merlons(w + 10, 10).slice(1)}`.replace(
            /v-14/,
            ""
        ) + `v14h-5V0Z`;
    return (
        <g transform={place(at)}>
            <path
                d={`${tower(0, 92, 214)}${tower(-168, 62, 120)}${tower(
                    168,
                    62,
                    120
                )}M-168 0V-84${merlons(336, 11)}V0Z`}
                fill="#241b26"
            />
            <path
                d={`${tower(-56, 54, 138)}${tower(
                    56,
                    54,
                    138
                )}M-40 0V-104${merlons(80, 10)}V0Z`}
                fill="#171118"
            />
            <path
                d={
                    breached
                        ? "M-30 0C-34-30-18-34-24-58-8-50 2-74 14-54 32-46 18-28 32 0Z"
                        : "M-22 0V-42C-22-66 22-66 22-42V0Z"
                }
                fill={rim}
                opacity={breached ? 0.95 : 0.75}
            />
            {!breached && (
                <path
                    d="M-12 0V-56M0 0V-60M12 0V-56M-22-16H22M-22-34H22"
                    stroke="#171118"
                    strokeWidth="3"
                />
            )}
            <g fill={rim} opacity="0.7">
                {[
                    [-56, -112],
                    [56, -112],
                    [-24, -184],
                    [18, -184],
                    [-3, -150],
                    [-168, -92],
                    [168, -92],
                ].map(([x, y]) => (
                    <path key={x} d={`M${x} ${y}q3-6 6 0v15h-6Z`} />
                ))}
            </g>
        </g>
    );
}

const Sword = (at: At & { turn?: number }) => (
    <g transform={`${place(at)} rotate(${at.turn ?? 0})`}>
        <path d="M-7-28V-196L0-214 7-196V-28Z" fill="#cfd6dd" />
        <path d="M0-28V-214L7-196V-28Z" fill="#8f9aa6" />
        <path d="M-34-30H34V-20H-34ZM-5-20H5V16H-5Z" fill="#7a5a2c" />
        <circle cy="22" r="9" fill="#d9a531" />
    </g>
);

const Crown = ({ rim, ...at }: At & { rim: string }) => (
    <g transform={place(at)}>
        <g className="scene-hover">
            <path
                d="M-46 0-56-52-28-28 0-66 28-28 56-52 46 0Z"
                fill="#e9b53c"
                stroke={rim}
                strokeWidth="2.5"
                strokeLinejoin="round"
            />
            <path d="M-46 0H46V13H-46Z" fill="#c48a1d" />
            {[
                [-56, -55, 6],
                [0, -70, 7.5],
                [56, -55, 6],
            ].map(([x, y, r]) => (
                <circle key={x} cx={x} cy={y} r={r} fill={rim} />
            ))}
            {[-28, 0, 28].map((x) => (
                <circle
                    key={x}
                    cx={x}
                    cy="6.5"
                    r="4.5"
                    fill={x ? "#3565b0" : "#b3252c"}
                />
            ))}
        </g>
    </g>
);

/** Three crows circling. */
const Crows = ({ x, y }: At) => (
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

/** Knights, castles and siege engines. */
export const medieval: SceneSet = {
    palettes: PALETTES,
    skyline: [ramparts(11, 70, 170, false), ramparts(23, 30, 86, false)],
    ruins: [ramparts(17, 70, 170, true), ramparts(41, 34, 90, true)],
    bare: [],
    actors: ({ color, rival, light, near, glow, smoke, fire, blast }) => ({
        versus: () => (
            <>
                {glow(230, 500, 260, "mine")}
                {glow(570, 500, 260, "rival")}
                <g className="scene-from-left">
                    <Banner x={150} y={556} scale={1.05} color={color} />
                    {[60, 104, 214].map((x) => (
                        <Soldier
                            key={x}
                            x={x}
                            y={560}
                            color={color}
                            rim={light}
                        />
                    ))}
                    <Knight
                        x={250}
                        y={584}
                        scale={0.92}
                        color={color}
                        rim={light}
                    />
                </g>
                <g className="scene-from-right">
                    <Banner x={650} y={556} scale={1.05} color={rival} flip />
                    {[740, 696, 586].map((x) => (
                        <Soldier
                            key={x}
                            x={x}
                            y={560}
                            color={rival}
                            rim={light}
                            flip
                        />
                    ))}
                    <Knight
                        x={550}
                        y={584}
                        scale={0.92}
                        color={rival}
                        rim={light}
                        flip
                    />
                </g>
            </>
        ),
        radar: () => (
            <>
                {glow(400, 400, 300, "fire")}
                <g
                    className="scene-lock"
                    style={{ transformOrigin: "400px 400px" }}
                >
                    <Sword x={318} y={512} scale={1.25} turn={38} />
                    <Sword x={482} y={512} scale={1.25} turn={-38} />
                    <g transform="translate(400 420) scale(1.15)">
                        <path
                            d="M-58-70C-30-62-14-66 0-78 14-66 30-62 58-70 62-6 40 48 0 76-40 48-62-6-58-70Z"
                            fill="#3a2517"
                            stroke="#d9a531"
                            strokeWidth="6"
                        />
                        <path
                            d="M0-70V68C-36 42-54-6-51-62-30-56-14-59 0-70Z"
                            fill={color}
                        />
                        <path
                            d="M0-70V68C36 42 54-6 51-62 30-56 14-59 0-70Z"
                            fill={rival}
                        />
                    </g>
                </g>
                <path d={`M0 ${GROUND + 24}h800v80h-800Z`} fill={near} />
                {fire(120, 552, 0.8)}
                {fire(680, 552, 0.8)}
            </>
        ),
        conquer: () => (
            <>
                {smoke(170, 470, 0.9)}
                {smoke(650, 480, 0.8)}
                <Castle x={420} y={536} scale={0.98} rim={light} />
                <Banner x={420} y={322} scale={0.72} color={color} />
                <g className="scene-from-left">
                    {[150, 196, 242, 288].map((x, i) => (
                        <Soldier
                            key={x}
                            x={x}
                            y={578 + (i % 2) * 8}
                            scale={0.9}
                            color={color}
                            rim={light}
                        />
                    ))}
                    <Knight
                        x={392}
                        y={592}
                        scale={0.8}
                        color={color}
                        rim={light}
                    />
                </g>
            </>
        ),
        defended: () => (
            <>
                <Castle x={400} y={544} scale={1.18} rim={light} />
                <Banner x={400} y={288} scale={0.8} color={color} />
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
                {[250, 300, 500, 550].map((x) => (
                    <Soldier
                        key={x}
                        x={x}
                        y={584}
                        scale={0.92}
                        color={color}
                        rim={light}
                        flip={x < 400}
                    />
                ))}
            </>
        ),
        fallen: () => (
            <>
                {smoke(250, 470, 1.25)}
                {smoke(600, 460, 1.1)}
                {fire(240, 520, 1)}
                {fire(590, 514, 0.9)}
                {smoke(404, 500, 0.9)}
                <g transform="rotate(-24 420 580)">
                    <Banner x={420} y={582} scale={1.5} color={rival} torn />
                </g>
                <Sword x={318} y={484} scale={0.55} turn={188} />
                {fire(500, 560, 0.8)}
                <Crows x={330} y={210} />
            </>
        ),
        strike: () => (
            <>
                {smoke(470, 440, 1.1)}
                <Castle x={500} y={536} scale={1.05} rim={light} breached />
                {blast(500, 536, 0.85)}
                <path
                    className="scene-launch"
                    pathLength="1"
                    d="M262 344C330 210 430 260 486 440"
                    fill="none"
                    stroke="#ffcf8a"
                    strokeWidth="5"
                    strokeLinecap="round"
                    opacity="0.55"
                />
                <g className="scene-burst">
                    <path
                        d={SPARK}
                        fill="#fff0b8"
                        transform="translate(488 446) scale(1.3)"
                    />
                </g>
                <Trebuchet x={170} y={586} scale={1.1} rim={light} />
                <path d={`M0 ${GROUND + 44}h800v40h-800Z`} fill={near} />
            </>
        ),
        capital: () => (
            <>
                <Castle x={400} y={544} scale={1.22} rim={light} />
                {glow(400, 500, 170)}
                <Crown x={400} y={540} scale={1.35} rim="#fff3cf" />
                <Banner x={236} y={584} scale={1.1} color={color} />
                <Banner x={564} y={584} scale={1.1} color={color} flip />
                {[180, 312, 488, 620].map((x) => (
                    <Soldier
                        key={x}
                        x={x}
                        y={590}
                        scale={0.85}
                        color={color}
                        rim={light}
                        flip={x > 400}
                    />
                ))}
            </>
        ),
        victory: () => (
            <>
                <Castle x={400} y={540} scale={1.1} rim={light} />
                <Banner x={400} y={302} scale={0.85} color={color} />
                {[70, 200, 600, 730].map((x) => (
                    <Banner
                        key={x}
                        x={x}
                        y={572}
                        scale={1.25}
                        color={color}
                        flip={x > 400}
                    />
                ))}
                <g className="scene-from-left">
                    <Knight
                        x={250}
                        y={590}
                        scale={0.95}
                        color={color}
                        rim={light}
                    />
                </g>
                <g className="scene-from-right">
                    <Knight
                        x={560}
                        y={590}
                        scale={0.95}
                        color={color}
                        rim={light}
                        flip
                    />
                </g>
            </>
        ),
        defeat: () => (
            <>
                {smoke(120, 470, 1.4)}
                {smoke(650, 470, 1.5)}
                {fire(150, 526, 0.8)}
                <g transform="rotate(14 560 586)">
                    <Banner x={560} y={588} scale={1.3} color={color} torn />
                </g>
                <Sword x={400} y={452} scale={0.85} turn={184} />
                <path
                    d="M270 590C280 560 330 552 350 572 380 556 430 560 440 590Z"
                    fill={INK}
                />
                <Crows x={310} y={230} />
                <Crows x={560} y={300} />
                {fire(668, 540, 0.8)}
                <path
                    className="scene-rain"
                    d={RAIN}
                    stroke="#b8c6d6"
                    strokeWidth="1.2"
                    opacity="0.35"
                />
            </>
        ),
    }),
};

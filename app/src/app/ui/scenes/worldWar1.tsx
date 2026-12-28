import {
    At,
    Crows,
    dice,
    Flag,
    GROUND,
    INK,
    place,
    RAIN,
    SceneSet,
    Skyline,
    SPARK,
    W,
} from "./parts";

const IRON = "#2b2c2a";

const PALETTES: SceneSet["palettes"] = {
    versus: ["#232b30", "#8a7a5c", "#e8d3a0", "#4c4a40", "#1c1b17"],
    radar: ["#070d18", "#1c2a3a", "#6b8296", "#1b2733", "#0c1117"],
    conquer: ["#2f4452", "#c08a4e", "#ffdc9a", "#5d5140", "#221d16"],
    defended: ["#1c3040", "#6f8a90", "#dfe6dc", "#3f5054", "#161c1c"],
    fallen: ["#1b100f", "#7a3422", "#ff8a4c", "#43251d", "#17100d"],
    strike: ["#1a1c22", "#85502c", "#ffbd5c", "#43352b", "#191511"],
    capital: ["#25304a", "#b07748", "#ffe0a0", "#584b4a", "#1f1c1e"],
    victory: ["#3d6c8c", "#e6bd84", "#fff0cc", "#7d7a62", "#2a2a1d"],
    defeat: ["#10161a", "#474e4c", "#90968c", "#2f3634", "#121513"],
};

/** Low hills with villages; ruined ones have only stumps and walls left. */
function front(
    seed: number,
    low: number,
    high: number,
    ruined: boolean
): Skyline {
    const next = dice(seed);
    let outline = `M-20 ${GROUND}`;
    let windows = "";
    const hill = (x: number) =>
        GROUND - low * (0.7 + 0.3 * Math.sin(x / 90 + seed));
    for (let x = -20; x <= W + 20; x += 20) outline += `L${x} ${hill(x)}`;
    outline += `V${GROUND}Z`;
    for (let x = 0, i = 0; x < W; i++) {
        const foot = hill(x) + 6;
        if (i % 5 === 2) {
            // a village church
            const h = (high - low) * (0.8 + next() * 0.2);
            outline += ruined
                ? `M${x} ${foot}V${foot - h * 0.8}l7 9 5-13 10 26V${foot}Z`
                : `M${x} ${foot}V${foot - h * 0.6}L${x + 11} ${
                      foot - h * 1.2
                  } ${x + 22} ${foot - h * 0.6}V${foot}Z`;
            outline += `M${x + 20} ${foot}v${-h * 0.35}l${
                ruined ? "14 9 9-6 9 12" : "8-10h24l8 10"
            }V${foot}Z`;
            if (!ruined) windows += `M${x + 9} ${foot - h * 0.5}h4v9h-4Z`;
            x += 80;
        } else if (ruined || i % 5 === 4) {
            // a shelled tree
            const h = 26 + next() * (high - low) * 0.6;
            const lean = (next() - 0.5) * 12;
            outline +=
                `M${x - 3} ${foot}L${x + lean - 1} ${foot - h}l3 1L${
                    x + 4
                } ${foot}Z` +
                `M${x + lean * 0.6} ${foot - h * 0.6}l${
                    lean > 0 ? -13 : 13
                } -13 -1 4 ${lean > 0 ? 13 : -11} 14Z`;
            x += 26 + next() * 30;
        } else {
            const w = 24 + next() * 16;
            const h = 14 + next() * 10;
            outline += `M${x} ${foot}v${-h}l${w / 2}-11 ${w / 2} 11V${foot}Z`;
            if (next() > 0.4)
                windows += `M${x + w / 2 - 2} ${foot - h}h4v5h-4Z`;
            x += w + 6 + next() * 24;
        }
    }
    return { outline, windows };
}

/** On foot with a fixed bayonet, facing right. */
function Soldier({
    color,
    rim,
    cheer,
    ...at
}: At & { color: string; rim: string; cheer?: boolean }) {
    return (
        <g transform={place(at)}>
            <path d="M-19 0-11-40H1L-7-15V0ZM7 0 2-40H14L18 0Z" fill={INK} />
            <path d="M-26-76H-11V-50H-26Z" fill={INK} />
            <path
                d="M-16-28C-17-58-13-76 0-78 13-76 16-58 18-28L2-33Z"
                fill={color}
                stroke={INK}
                strokeWidth="2.5"
            />
            <path d="M-15-51H16V-46H-15Z" fill={INK} />
            <circle cx="2" cy="-86" r="8.5" fill={INK} />
            <path
                d="M-11-90C-9-106 13-106 15-90L22-87H-17Z"
                fill={IRON}
                stroke={rim}
                strokeWidth="1.5"
            />
            {cheer ? (
                <>
                    <path d="M8-72 24-104 30-101 17-64Z" fill={color} />
                    <path d="M26-152 29-88 25-88 23-152Z" fill={INK} />
                    <path d="M23-152 24.5-176 26-152Z" fill={rim} />
                </>
            ) : (
                <>
                    <path d="M-16-55 50-80 52-76 6-52-14-45Z" fill={INK} />
                    <path d="M50-80 76-91 52-76Z" fill={rim} />
                    <path d="M-2-72 24-62 20-54-6-60Z" fill={color} />
                </>
            )}
        </g>
    );
}

/** One of the first tanks, facing right. */
function Tank({ color, rim, ...at }: At & { color: string; rim: string }) {
    const hull =
        "M-106-30-72-66C-66-72-60-74-52-74H58C66-74 72-71 77-66L105-36C110-28 106-17 98-11L86-3C82 0 78 0 74 0H-76C-82 0-86-2-90-6L-104-18C-109-22-110-26-106-30Z";
    return (
        <g transform={place(at)}>
            <path d="M14-72V-88H46V-72Z" fill={INK} stroke={rim} />
            <path d="M28-82H44V-78H28Z" fill={rim} opacity="0.7" />
            <path d={hull} fill={INK} />
            <path
                d={hull}
                fill="none"
                stroke="#4a483e"
                strokeWidth="7"
                strokeDasharray="7 4"
            />
            <path
                d="M-88-28-60-58H52L84-30 70-14H-70Z"
                fill={IRON}
                stroke={rim}
                strokeWidth="1.2"
                strokeOpacity="0.6"
            />
            <path d="M42-44H92V-37H42Z" fill={INK} />
            <path
                d="M-26-56H30L46-46V-28L34-20H-26Z"
                fill={color}
                stroke={INK}
                strokeWidth="3"
            />
            <path
                d="M-106-30-72-66C-66-72-60-74-52-74H58C66-74 72-71 77-66L105-36"
                fill="none"
                stroke={rim}
                strokeWidth="1.8"
            />
        </g>
    );
}

/** Seen from the side, flying right. */
function Biplane({ color, rim, ...at }: At & { color: string; rim: string }) {
    return (
        <g transform={place(at)}>
            <g className="scene-hover">
                <path
                    d="M-78-26-90-50C-82-58-70-54-62-30ZM-94-22H-58V-17H-94Z"
                    fill={color}
                />
                <path
                    d="M-80-24C-46-32 6-36 38-32L50-24V-6L38 0C0 2-44-10-80-18Z"
                    fill={INK}
                />
                <path
                    d="M-8-32-2-62M24-32 30-62M-2 0-4 14M26 0 28 14M-2-62 28 14M30-62-4 14"
                    stroke={INK}
                    strokeWidth="2.5"
                />
                <path
                    d="M-22-62C-10-69 36-69 48-62 36-58-10-58-22-62ZM-24 14C-12 8 34 8 44 14 34 19-12 19-24 14Z"
                    fill={color}
                    stroke={INK}
                    strokeWidth="1.5"
                />
                <path d="M10 0 18 28M34-2 18 28" stroke={INK} strokeWidth="3" />
                <circle cx="18" cy="30" r="9" fill={INK} stroke={rim} />
                <circle cx="-16" cy="-38" r="7" fill={INK} />
                <path
                    d="M-80-24C-46-32 6-36 38-32L50-24"
                    fill="none"
                    stroke={rim}
                    strokeWidth="1.6"
                />
                <circle cx="-38" cy="-18" r="7" fill="#f3ead6" />
                <circle cx="-38" cy="-18" r="4" fill={color} />
                <ellipse
                    cx="54"
                    cy="-15"
                    rx="3"
                    ry="34"
                    fill={rim}
                    opacity="0.45"
                />
            </g>
        </g>
    );
}

/** A field gun with its barrel raised, facing right. */
function Howitzer({ color, rim, ...at }: At & { color: string; rim: string }) {
    return (
        <g transform={place(at)}>
            <path d="M-8-34-112-8V0H-96L6-22Z" fill={INK} />
            <g transform="translate(0 -44) rotate(-34)">
                <path d="M-46-13H40V-9H132V9H40V13H-46Z" fill={INK} />
                <path d="M128-12H140V12H128Z" fill={INK} />
                <path
                    d="M-46-13H40V-9H132"
                    fill="none"
                    stroke={rim}
                    strokeWidth="1.8"
                />
            </g>
            <path
                d="M12-96 34-88 30-18 14-14Z"
                fill={color}
                stroke={INK}
                strokeWidth="3"
            />
            <g stroke={INK} fill="none">
                <circle cy="-32" r="31" strokeWidth="8" />
                <path
                    d="M0-62V-2M-30-32H30M-21-53 21-11M21-53-21-11"
                    strokeWidth="4"
                />
                <circle
                    cy="-32"
                    r="35"
                    stroke={rim}
                    strokeWidth="1.4"
                    opacity="0.7"
                />
            </g>
            <circle cy="-32" r="7" fill={rim} opacity="0.8" />
        </g>
    );
}

/** Coils of barbed wire on stakes, from x to x + width. */
function Wire({ x, y, width }: { x: number; y: number; width: number }) {
    const posts = Math.round(width / 58);
    const step = width / posts;
    let coils = `M0-14`;
    for (let i = 0; i < width / 15; i++) coils += "c10-26 26-4 8 6s-6-26 7-6";
    return (
        <g
            transform={`translate(${x} ${y})`}
            fill="none"
            stroke={INK}
            strokeLinecap="round"
        >
            {Array.from({ length: posts + 1 }, (_, i) => (
                <path
                    key={i}
                    d={`M${i * step - 9} 4 ${i * step + 9}-36M${
                        i * step + 9
                    } 4 ${i * step - 9}-36`}
                    strokeWidth="4"
                />
            ))}
            <path d={coils} strokeWidth="1.8" />
            <path d={`M0-28H${width}`} strokeWidth="1.5" />
        </g>
    );
}

/** A breastwork of sandbags, centred on x. */
function Sandbags({
    rim,
    rows = 3,
    bags = 7,
    ...at
}: At & {
    rim: string;
    rows?: number;
    bags?: number;
}) {
    return (
        <g transform={place(at)}>
            {Array.from({ length: rows }, (_, row) =>
                Array.from({ length: bags - row }, (_, i) => (
                    <rect
                        key={`${row} ${i}`}
                        x={(i - (bags - row) / 2) * 38}
                        y={-(row + 1) * 17}
                        width="37"
                        height="17"
                        rx="8"
                        fill="#3b3527"
                        stroke={rim}
                        strokeOpacity="0.4"
                    />
                ))
            )}
        </g>
    );
}

/** The country house where the staff works; a shelled one lost its roof. */
function Headquarters({
    rim,
    breached,
    ...at
}: At & { rim: string; breached?: boolean }) {
    return (
        <g transform={place(at)}>
            <g fill="#1d1b1f">
                <path d="M-168 0V-84H168V0Z" />
                <path d="M-52 0V-112H52V0Z" />
                {breached ? (
                    <path d="M-176-84-158-122-96-122-84-98-70-116-56-90-44-112-34-146-8-132 6-108 24-120 36-96 60-84 84-104 98-84Z" />
                ) : (
                    <>
                        <path d="M-176-84-158-124H158L176-84Z" />
                        <path d="M-60-112-42-164H42L60-112Z" />
                        <path d="M-122-124V-146H-108V-124ZM108-124V-146H122V-124Z" />
                    </>
                )}
            </g>
            <path
                d={
                    breached
                        ? "M-168-84H-60M-176-84-158-122-96-122"
                        : "M-176-84-158-124H-56M56-124H158L176-84M-60-112-42-164H42L60-112M-168-84H-52M52-84H168"
                }
                fill="none"
                stroke={rim}
                strokeWidth="1.8"
            />
            <g fill={rim} opacity="0.65">
                {[-150, -118, -86, 74, 106, 138].map((x) => (
                    <path
                        key={x}
                        d={`M${x}-70h12v22h-12ZM${x}-34h12v22h-12Z`}
                    />
                ))}
                {[-36, -6, 24].map((x) => (
                    <path key={x} d={`M${x}-98h12v24h-12Z`} />
                ))}
                <path d="M-13 0V-42C-13-58 13-58 13-42V0Z" />
            </g>
        </g>
    );
}

const Airship = ({ rim, ...at }: At & { rim: string }) => (
    <g transform={place(at)}>
        <g className="scene-hover">
            <path
                d="M-168 0-206-36H-176L-140-14ZM-168 0-206 36H-176L-140 14Z"
                fill={INK}
            />
            <path
                d="M-184 0C-140-40-60-46 30-44 110-42 160-24 176 0 160 24 110 42 30 44-60 46-140 40-184 0Z"
                fill="#3b434b"
                stroke={rim}
                strokeWidth="2"
            />
            <path
                d="M-184 0H176M-150-18C-60-30 90-30 162-14M-150 18C-60 30 90 30 162 14"
                fill="none"
                stroke={INK}
                strokeWidth="1.5"
                opacity="0.6"
            />
            <path d="M34 44H78L70 58H42ZM-70 44H-36L-42 56H-64Z" fill={INK} />
        </g>
    </g>
);

/** A medal on a ribbon in the winner's colour. */
const Medal = ({ color, rim, ...at }: At & { color: string; rim: string }) => (
    <g transform={place(at)}>
        <g className="scene-hover">
            <path d="M-26-118H26L14-46H-14Z" fill={color} />
            <path d="M-7-118H7L4-46H-4Z" fill="#fff" opacity="0.55" />
            <path
                d="M-12-10-22-52H22L12-10 54-20V20L12 10 22 52H-22L-12 10-54 20V-20Z"
                fill="#e2ad3b"
                stroke={rim}
                strokeWidth="2.5"
                strokeLinejoin="round"
            />
            <circle r="15" fill="#a8741a" stroke={rim} strokeWidth="2" />
            <path d="M0-10 3-3 10-3 5 2 7 9 0 5-7 9-5 2-10-3-3-3Z" fill={rim} />
        </g>
    </g>
);

const POPPIES = (() => {
    const next = dice(31);
    return Array.from({ length: 44 }, () => ({
        x: next() * W,
        y: GROUND + 14 + next() * 54,
        r: 2.5 + next() * 2.5,
    }));
})();

/** They grew where the ground had been churned up. */
const Poppies = () => (
    <g>
        {POPPIES.map(({ x, y, r }) => (
            <g key={x}>
                <path
                    d={`M${x} ${y}q2 7 0 ${r * 4}`}
                    stroke="#4d5a34"
                    strokeWidth="1.5"
                    fill="none"
                />
                <circle cx={x} cy={y} r={r} fill="#c8372d" />
                <circle cx={x} cy={y} r={r * 0.35} fill={INK} />
            </g>
        ))}
    </g>
);

/** Trenches, field guns, biplanes and the first tanks. */
export const worldWar1: SceneSet = {
    palettes: PALETTES,
    skyline: [front(11, 60, 150, false), front(29, 26, 90, false)],
    ruins: [front(17, 50, 140, true), front(43, 24, 90, true)],
    bare: [],
    actors: ({ color, rival, light, near, glow, smoke, fire, blast }) => ({
        versus: () => (
            <>
                {glow(230, 500, 260, "mine")}
                {glow(570, 500, 260, "rival")}
                <Biplane
                    x={262}
                    y={190}
                    scale={0.7}
                    color={color}
                    rim={light}
                />
                <Biplane
                    x={546}
                    y={160}
                    scale={0.7}
                    color={rival}
                    rim={light}
                    flip
                />
                <Wire x={346} y={566} width={112} />
                <g className="scene-from-left">
                    {[108, 178, 246, 312].map((x) => (
                        <Soldier
                            key={x}
                            x={x}
                            y={568}
                            color={color}
                            rim={light}
                        />
                    ))}
                    <Sandbags x={200} y={596} rim={light} rows={2} bags={8} />
                </g>
                <g className="scene-from-right">
                    {[692, 622, 554, 488].map((x) => (
                        <Soldier
                            key={x}
                            x={x}
                            y={568}
                            color={rival}
                            rim={light}
                            flip
                        />
                    ))}
                    <Sandbags x={600} y={596} rim={light} rows={2} bags={8} />
                </g>
            </>
        ),
        radar: () => (
            <>
                <g fill="#e8f1ff" opacity="0.2">
                    <path d="M214 540 330 330 470 330 226 540Z" />
                    <path d="M586 540 470 330 330 330 574 540Z" />
                </g>
                {glow(400, 372, 190)}
                <g
                    className="scene-lock"
                    style={{ transformOrigin: "400px 380px" }}
                >
                    <Airship x={404} y={384} scale={0.86} rim="#e8f1ff" />
                </g>
                {[220, 580].map((x) => (
                    <g key={x} transform={`translate(${x} 556)`}>
                        <path d="M-16 0-10-22H10L16 0Z" fill={INK} />
                        <circle cy="-28" r="15" fill={INK} />
                        <circle cy="-30" r="10" fill="#e8f1ff" />
                    </g>
                ))}
                <Wire x={270} y={572} width={260} />
                <path d={`M0 ${GROUND + 38}h800v40h-800Z`} fill={near} />
            </>
        ),
        conquer: () => (
            <>
                {smoke(150, 470, 0.9)}
                {smoke(670, 480, 0.8)}
                <Flag x={520} y={552} scale={1.25} color={color} />
                <g className="scene-from-left">
                    <Tank
                        x={380}
                        y={562}
                        scale={1.05}
                        color={color}
                        rim={light}
                    />
                    {[150, 216, 282, 474].map((x, i) => (
                        <Soldier
                            key={x}
                            x={x}
                            y={584 + (i % 2) * 8}
                            scale={0.92}
                            color={color}
                            rim={light}
                        />
                    ))}
                </g>
            </>
        ),
        defended: () => (
            <>
                {[
                    [180, 420, 0.42],
                    [636, 430, 0.38],
                ].map(([x, y, s]) => (
                    <g key={x}>{blast(x, y + 100, s)}</g>
                ))}
                <Flag x={400} y={548} scale={1.2} color={color} />
                <Wire x={150} y={546} width={170} />
                <Wire x={480} y={546} width={170} />
                {[352, 300, 248].map((x) => (
                    <Soldier
                        key={x}
                        x={x}
                        y={578}
                        color={color}
                        rim={light}
                        flip
                    />
                ))}
                {[448, 500, 552].map((x) => (
                    <Soldier key={x} x={x} y={578} color={color} rim={light} />
                ))}
                <Sandbags x={400} y={600} rim={light} rows={3} bags={12} />
            </>
        ),
        fallen: () => (
            <>
                {smoke(250, 470, 1.25)}
                {smoke(600, 460, 1.1)}
                {fire(270, 536, 1)}
                {fire(590, 530, 0.9)}
                {smoke(404, 500, 0.9)}
                <g transform="rotate(-22 420 580)">
                    <Flag x={420} y={582} scale={1.35} color={rival} />
                </g>
                <Wire x={230} y={588} width={340} />
                <Crows x={330} y={210} />
            </>
        ),
        strike: () => (
            <>
                {smoke(500, 440, 1.1)}
                <Headquarters
                    x={530}
                    y={540}
                    scale={0.9}
                    rim={light}
                    breached
                />
                {blast(500, 530, 0.8)}
                <path
                    className="scene-launch"
                    pathLength="1"
                    d="M344 464C390 380 450 370 494 452"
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
                        transform="translate(494 454) scale(1.3)"
                    />
                </g>
                <path d={`M0 ${GROUND + 44}h800v40h-800Z`} fill={near} />
                <Howitzer
                    x={246}
                    y={588}
                    scale={0.95}
                    color={color}
                    rim={light}
                />
            </>
        ),
        capital: () => (
            <>
                <Headquarters x={400} y={544} scale={1.15} rim={light} />
                <Flag x={400} y={360} scale={0.55} color={color} />
                {glow(400, 500, 160)}
                <Medal x={400} y={522} color={color} rim="#fff3cf" />
                {[196, 266, 316].map((x) => (
                    <Soldier
                        key={x}
                        x={x}
                        y={590}
                        scale={0.92}
                        color={color}
                        rim={light}
                        cheer
                    />
                ))}
                {[484, 534, 604].map((x) => (
                    <Soldier
                        key={x}
                        x={x}
                        y={590}
                        scale={0.92}
                        color={color}
                        rim={light}
                        cheer
                        flip
                    />
                ))}
            </>
        ),
        victory: () => (
            <>
                <g className="scene-fly">
                    <Biplane
                        x={300}
                        y={180}
                        scale={0.8}
                        color={color}
                        rim={light}
                    />
                    <Biplane
                        x={500}
                        y={130}
                        scale={0.65}
                        color={color}
                        rim={light}
                    />
                </g>
                <Flag x={232} y={560} scale={1.4} color={color} />
                <Flag x={560} y={560} scale={1.4} color={color} />
                <Tank x={400} y={574} scale={0.95} color={color} rim={light} />
                {[150, 292, 508, 650].map((x) => (
                    <Soldier
                        key={x}
                        x={x}
                        y={588}
                        color={color}
                        rim={light}
                        cheer
                        flip={x > 400}
                    />
                ))}
                <Poppies />
            </>
        ),
        defeat: () => (
            <>
                {smoke(120, 470, 1.3)}
                {smoke(660, 470, 1.4)}
                <Wire x={90} y={556} width={200} />
                <Wire x={510} y={556} width={220} />
                {/* a rifle in the ground with a helmet on it */}
                <g transform="translate(400 584)">
                    <path d="M-3 0-6-132H6L3 0Z" fill={INK} />
                    <path
                        d="M-8-92C-24-84-24-62-6-56V-60C-16-66-16-80-6-86Z"
                        fill={INK}
                    />
                    <path
                        d="M-30-128C-28-162 28-162 30-128L42-120H-42Z"
                        fill={IRON}
                        stroke={light}
                        strokeWidth="2"
                    />
                    <path
                        d="M-30-130C-10-136 10-136 30-130V-126H-30Z"
                        fill={color}
                    />
                    <path d="M-52 4C-40-18 38-20 54 4Z" fill={INK} />
                </g>
                <Poppies />
                <Crows x={300} y={230} />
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

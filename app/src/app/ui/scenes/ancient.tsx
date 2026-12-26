import {
    Arrows,
    At,
    Crows,
    dice,
    GROUND,
    Horse,
    INK,
    place,
    RAIN,
    SceneSet,
    Skyline,
    SPARK,
    W,
} from "./parts";

const STONE = "#2a2430";
const IVORY = "#f3ead6";

const PALETTES: SceneSet["palettes"] = {
    versus: ["#17304a", "#b0694a", "#ffd9a0", "#5c4653", "#221a20"],
    radar: ["#0c1826", "#24425a", "#d79a55", "#203448", "#101a26"],
    conquer: ["#1f4a6b", "#d8834a", "#ffd890", "#7a5350", "#2a1d1c"],
    defended: ["#12395a", "#5b9ab0", "#e6f0ee", "#3d6478", "#14232f"],
    fallen: ["#1c0e12", "#8a3322", "#ff8648", "#4d2326", "#180f12"],
    strike: ["#16202f", "#95482a", "#ffb851", "#4b3036", "#1a1318"],
    capital: ["#28204a", "#b9684a", "#ffdf9c", "#604560", "#221828"],
    victory: ["#1f5c88", "#f0b066", "#fff0c4", "#8a6f66", "#2c2422"],
    defeat: ["#0d141c", "#39454c", "#87928f", "#28323a", "#11161b"],
};

/** Temples, flat-roofed houses and cypresses; ruined ones have lost roofs. */
function polis(
    seed: number,
    low: number,
    high: number,
    ruined: boolean
): Skyline {
    const next = dice(seed);
    let outline = "";
    let windows = "";
    for (let x = -20, i = 0; x < W; i++) {
        const temple = i % 3 === 1;
        const w = temple ? 90 + next() * 50 : 40 + next() * 40;
        const h = temple
            ? high - next() * (high - low) * 0.4
            : low * (0.6 + next() * 0.4);
        const top = GROUND - h;
        if (temple) {
            const columns = Math.round(w / 20);
            const step = (w - 8) / columns;
            const foot = GROUND - h * 0.35;
            outline += `M${x - 6} ${GROUND}V${foot}H${x + w + 6}V${GROUND}Z`;
            for (let c = 0; c <= columns; c++) {
                const head = ruined ? top + next() * (foot - top) * 0.9 : top;
                outline += `M${x + c * step} ${foot}V${head}h8V${foot}Z`;
            }
            if (!ruined) {
                outline += `M${x - 5} ${top + 2}v-7L${x + w / 2} ${
                    top - w * 0.2
                } ${x + w + 5} ${top - 5}v7Z`;
                windows += `M${x + w / 2 - 6} ${foot}V${top + 8}h12V${foot}Z`;
            }
        } else {
            outline += ruined
                ? `M${x} ${GROUND}V${top}l${w * 0.4} ${h * 0.4 * next()}L${
                      x + w
                  } ${top + h * 0.5 * next()}V${GROUND}Z`
                : `M${x} ${GROUND}V${top}L${x + w / 2} ${top - 10} ${
                      x + w
                  } ${top}V${GROUND}Z`;
            if (next() > (ruined ? 0.8 : 0.3))
                windows += `M${x + w * 0.4} ${top + 12}h6v8h-6Z`;
            if (!ruined)
                outline += `M${x + w - 2} ${GROUND}C${x + w - 9} ${top - 6} ${
                    x + w - 2
                } ${top - 30} ${x + w} ${top - 38}C${x + w + 2} ${top - 30} ${
                    x + w + 9
                } ${top - 6} ${x + w + 2} ${GROUND}Z`;
        }
        x += w + 10;
    }
    return { outline, windows };
}

/** A standard with a hanging cloth under a gilded eagle. */
function Standard({
    color,
    torn,
    ...at
}: At & { color: string; torn?: boolean }) {
    return (
        <g transform={place(at)}>
            <path d="M-2.5 0V-146H2.5V0ZM-34-132H34V-127H-34Z" fill={INK} />
            {!torn && (
                <path
                    d="M0-146C-3-152-6-153-10-153-20-154-27-162-30-172-20-168-10-166-4-162-4-168 0-171 4-169L8-166 4-164V-162C10-166 20-168 30-172 27-162 20-154 10-153 6-153 3-152 0-146Z"
                    fill="#e2ad3b"
                />
            )}
            <g className="scene-hover">
                <path
                    d={
                        torn
                            ? "M-29-127H29L24-104 30-88 16-94 10-68 0-86-10-60-16-84-28-74Z"
                            : "M-29-127H29V-66H-29Z"
                    }
                    fill={color}
                />
                {!torn && (
                    <>
                        <path
                            d="M-29-72H29V-66H-29ZM-29-66H29L25-58 21-66 17-58 13-66 9-58 5-66 1-58-3-66-7-58-11-66-15-58-19-66-23-58Z"
                            fill="#e2ad3b"
                        />
                        <circle
                            cy="-99"
                            r="13"
                            fill="none"
                            stroke="#fff"
                            strokeWidth="4"
                            opacity="0.5"
                            strokeDasharray="6 2"
                        />
                    </>
                )}
            </g>
        </g>
    );
}

/** On foot with a round shield and a crested helmet, facing right. */
function Hoplite({
    color,
    rim,
    level,
    ...at
}: At & { color: string; rim: string; level?: boolean }) {
    return (
        <g transform={place(at)}>
            <path
                d={
                    level
                        ? "M-50-74 96-88V-85L-50-70ZM94-92 114-88 95-81Z"
                        : "M-20 4-12-156h3L-17 4ZM-16-154l6-20 5 20Z"
                }
                fill={INK}
            />
            <path
                d="M-12 0-9-40H9L16 0H7L1-27-4 0ZM-14-32C-14-60-11-74 0-76 12-74 14-58 13-32Z"
                fill={INK}
            />
            <path
                d="M-16-74C-22-104-8-121 8-119 14-118 18-113 18-108 6-111-5-105-8-90L-9-72Z"
                fill={color}
            />
            <path
                d="M-9-74V-90C-8-103-1-109 6-107 14-105 17-98 16-91L10-89 13-76 5-70-5-72Z"
                fill={INK}
            />
            <path
                d="M6-107C14-105 17-98 16-91L10-89 13-76"
                fill="none"
                stroke={rim}
                strokeWidth="1.6"
            />
            <circle
                cx="13"
                cy="-50"
                r="24"
                fill={color}
                stroke={INK}
                strokeWidth="3"
            />
            <circle
                cx="13"
                cy="-50"
                r="16"
                fill="none"
                stroke="#fff"
                strokeWidth="2"
                opacity="0.45"
            />
            <circle cx="13" cy="-50" r="5" fill={rim} opacity="0.8" />
        </g>
    );
}

/** A war elephant with a tower on its back, facing right. */
function Elephant({ color, rim, ...at }: At & { color: string; rim: string }) {
    return (
        <g transform={place(at)}>
            <path d="M-46-50H-18L-14-4H-38ZM10-50H36L30-4H6Z" fill={STONE} />
            <path
                d="M-93-92C-106-80-108-58-103-42"
                fill="none"
                stroke={INK}
                strokeWidth="4"
            />
            <path
                d="M-94-60C-100-112-60-133-10-131 34-130 56-120 62-104V-60L58 0H31L28-46H-32L-36 0H-66L-68-38C-84-42-92-50-94-60Z"
                fill={INK}
            />
            <path
                d="M-60-127C-40-134 4-134 26-128L30-72C8-64-38-64-62-72Z"
                fill={color}
            />
            <path
                d="M-62-72C-38-64 8-64 30-72V-66C8-58-38-58-62-66Z"
                fill="#e2ad3b"
            />
            {[-30, 0].map((x) => (
                <g key={x} fill={INK}>
                    <path
                        d={`M${x - 9}-160V-176C${x - 9}-184 ${x + 9}-184 ${
                            x + 9
                        }-176V-160Z`}
                    />
                    <circle cx={x + 1} cy="-190" r="7.5" />
                    <path d={`M${x + 6}-150 ${x + 22}-224l3 1-15 74Z`} />
                </g>
            ))}
            <path
                d="M-54-130V-172H-42V-164H-30V-172H-18V-164H-6V-172H6V-164H18V-130Z"
                fill={STONE}
                stroke={rim}
                strokeWidth="1.4"
            />
            <path
                d="M50-134C66-153 98-149 108-128 114-114 108-98 106-88 104-70 112-54 124-48 136-44 142-52 140-62L149-64C153-44 142-32 126-32 104-32 92-52 90-72 74-68 56-78 50-96Z"
                fill={INK}
            />
            <path
                d="M50-134C66-153 98-149 108-128 114-114 108-98 106-88"
                fill="none"
                stroke={rim}
                strokeWidth="1.8"
            />
            <path
                d="M92-84C104-73 120-73 136-86 126-64 104-62 90-74Z"
                fill={IVORY}
            />
            <path
                d="M46-138C68-136 78-116 72-94 68-78 54-74 46-86 36-104 34-128 46-138Z"
                fill={STONE}
                stroke={rim}
                strokeWidth="1.2"
            />
            <circle cx="90" cy="-116" r="3" fill={rim} />
        </g>
    );
}

/** Two horses pulling a chariot to the right. */
function Chariot({ color, rim, ...at }: At & { color: string; rim: string }) {
    return (
        <g transform={place(at)}>
            <g transform="translate(26 -10)" fill={STONE}>
                <Horse />
            </g>
            <g fill={INK}>
                <Horse />
                <path d="M-178-32 40-62V-56L-178-25Z" />
                {/* the driver */}
                <path d="M-190-76C-192-112-186-128-174-130-162-128-158-112-160-76ZM-178-126-124-112-126-105-176-112Z" />
                <circle cx="-172" cy="-140" r="10" />
            </g>
            <path
                d="M-184-138C-186-152-172-158-162-150M-126-108 70-122M-126-108 96-112"
                fill="none"
                stroke={rim}
                strokeWidth="2"
            />
            <path
                d="M-176-128C-196-124-212-104-220-74-206-82-194-84-184-82Z"
                fill={color}
            />
            <path
                d="M-70-78C-50-91 14-86 42-92 52-118 66-138 84-144"
                fill="none"
                stroke={rim}
                strokeWidth="1.8"
            />
            <path
                d="M-216-34C-220-70-206-84-150-88-146-72-146-54-152-34Z"
                fill={color}
                stroke={INK}
                strokeWidth="3"
            />
            <g fill="none" stroke={INK} strokeWidth="6">
                <circle cx="-184" cy="-27" r="26" fill={STONE} />
                <path
                    d="M-210-27H-158M-184-53V-1M-202-45-166-9M-166-45-202-9"
                    strokeWidth="3"
                />
            </g>
            <circle
                cx="-184"
                cy="-27"
                r="29"
                fill="none"
                stroke={rim}
                strokeWidth="1.4"
            />
        </g>
    );
}

/** Its arm just let go, throwing to the right. */
function Catapult({ rim, ...at }: At & { rim: string }) {
    return (
        <g transform={place(at)}>
            <path
                d="M-84-24H84V-10H-84ZM10-24 22-104H34L46-24ZM-50-24 20-92 26-84-28-24Z"
                fill={INK}
            />
            <path
                d="M-22-22 34-158"
                stroke={INK}
                strokeWidth="10"
                strokeLinecap="round"
            />
            <path
                d="M18-160C22-182 50-184 58-164 48-150 30-148 18-160Z"
                fill={INK}
            />
            <path
                d="M22-104H34M-22-22 34-158M-84-24H84"
                fill="none"
                stroke={rim}
                strokeWidth="1.5"
                opacity="0.7"
            />
            {[-58, 58].map((x) => (
                <g key={x}>
                    <circle cx={x} cy="-8" r="16" fill={INK} stroke={rim} />
                    <circle cx={x} cy="-8" r="4" fill={rim} />
                </g>
            ))}
        </g>
    );
}

/** A temple on its rock; a breached one has lost half of its roof. */
function Temple({
    rim,
    breached,
    ...at
}: At & { rim: string; breached?: boolean }) {
    const heads = breached
        ? [-128, -128, -128, -92, -60, -104, -44]
        : Array(7).fill(-128);
    return (
        <g transform={place(at)}>
            <path
                d="M-236 0-214-30-190-34-176-52H176L194-32 216-28 236 0Z"
                fill="#1b1620"
            />
            <g transform="translate(0 -44)">
                {!breached && (
                    <path
                        d="M-122-24H122V-128H-122Z"
                        fill={rim}
                        opacity="0.45"
                    />
                )}
                <path d="M-26-24V-104H26V-24Z" fill={rim} opacity="0.85" />
                <path
                    d="M-160 0V-9H-148V-17H-136V-26H136V-17H148V-9H160V0Z"
                    fill={STONE}
                />
                {heads.map((head, i) => {
                    const x = -120 + i * 40;
                    return (
                        <g key={x}>
                            <path
                                d={
                                    head === -128
                                        ? `M${x - 9}-26 ${x - 7}-120H${
                                              x - 12
                                          }V-128H${x + 12}V-120H${x + 7}L${
                                              x + 9
                                          }-26Z`
                                        : `M${x - 9}-26 ${
                                              x - 8
                                          } ${head}l6 -9 5 7 5 -4L${x + 9}-26Z`
                                }
                                fill={STONE}
                            />
                            <path
                                d={`M${x - 3}-30V${head + 14}`}
                                stroke={rim}
                                strokeWidth="1.2"
                                opacity="0.5"
                            />
                        </g>
                    );
                })}
                <path
                    d={
                        breached
                            ? "M-142-128V-146H-150L-52-184-44-166-30-172-34-150-20-140-26-128Z"
                            : "M-142-128V-146H-152L0-206 152-146H142V-128Z"
                    }
                    fill={STONE}
                />
                {!breached && (
                    <>
                        <path
                            d="M-152-146 0-206 152-146M-116-150 0-194 116-150Z"
                            fill="none"
                            stroke={rim}
                            strokeWidth="1.6"
                            opacity="0.8"
                        />
                        <circle cy="-166" r="9" fill={rim} opacity="0.7" />
                    </>
                )}
            </g>
        </g>
    );
}

const LEAVES = Array.from({ length: 11 }, (_, i) => 100 + i * 15);

/** Gold laurels, open at the top. */
const Laurels = ({ rim, ...at }: At & { rim: string }) => (
    <g transform={place(at)}>
        <g className="scene-hover">
            {[1, -1].map((side) => (
                <g key={side} transform={`scale(${side} 1)`}>
                    <path
                        d="M0 58C-34 58-58 30-58 0-58-18-50-34-40-44"
                        fill="none"
                        stroke="#a8741a"
                        strokeWidth="4"
                    />
                    {LEAVES.map((deg, i) => {
                        const a = (deg * Math.PI) / 180;
                        const x = Math.cos(a) * 58;
                        const y = Math.sin(a) * 58;
                        return (
                            <path
                                key={deg}
                                transform={`translate(${x} ${y}) rotate(${
                                    deg + 90 + (i % 2 ? 32 : -32)
                                })`}
                                d="M0 0C6-9 20-10 28 0 20 10 6 9 0 0Z"
                                fill={i % 2 ? "#e9b53c" : "#f6d37a"}
                                stroke="#a8741a"
                                strokeWidth="1"
                            />
                        );
                    })}
                </g>
            ))}
            <circle cy="60" r="7" fill={rim} />
        </g>
    </g>
);

const Spear = (at: At & { turn?: number }) => (
    <g transform={`${place(at)} rotate(${at.turn ?? 0})`}>
        <path d="M-3.5 40V-190H3.5V40Z" fill="#8a6236" />
        <path d="M0-236 11-204 4-188H-4L-11-204Z" fill="#cfd6dd" />
        <path d="M0-236 11-204 4-188H0Z" fill="#8f9aa6" />
    </g>
);

/** A broken column, standing or on its side. */
const Column = ({ rim, ...at }: At & { rim: string }) => (
    <g transform={place(at)}>
        <path
            d="M-30 0V-10H-22L-18-96-8-110 0-98 10-106 18-92 22-10H30V0Z"
            fill={STONE}
        />
        <path
            d="M-10-14-8-96M0-14V-94M10-14 8-98"
            stroke={rim}
            strokeWidth="1.4"
            opacity="0.45"
        />
    </g>
);

/** Left behind on the ground. */
const Helmet = ({ color, rim, ...at }: At & { color: string; rim: string }) => (
    <g transform={place(at)}>
        <path
            d="M-44-4C-58-60-22-92 14-86 28-84 36-76 38-66 14-72-10-60-18-36L-22 0Z"
            fill={color}
        />
        <path
            d="M-24 0V-36C-22-62-2-72 14-68 32-64 38-48 36-34L20-30 28 0 8 6-12 4Z"
            fill={INK}
            stroke={rim}
            strokeWidth="2"
        />
        <path d="M12-36 34-32 33-24 18-24Z" fill={rim} opacity="0.6" />
    </g>
);

/** Hoplites, elephants, chariots and temples. */
export const ancient: SceneSet = {
    palettes: PALETTES,
    skyline: [polis(11, 60, 150, false), polis(29, 30, 80, false)],
    ruins: [polis(17, 60, 150, true), polis(43, 34, 84, true)],
    bare: [],
    actors: ({ color, rival, light, near, glow, smoke, fire, blast }) => ({
        versus: () => (
            <>
                {glow(230, 500, 260, "mine")}
                {glow(570, 500, 260, "rival")}
                <g className="scene-from-left">
                    <Standard x={128} y={556} scale={1.05} color={color} />
                    <Elephant
                        x={212}
                        y={568}
                        scale={0.95}
                        color={color}
                        rim={light}
                    />
                    {[70, 200, 268, 326].map((x) => (
                        <Hoplite
                            key={x}
                            x={x}
                            y={590}
                            scale={0.85}
                            color={color}
                            rim={light}
                        />
                    ))}
                </g>
                <g className="scene-from-right">
                    <Standard x={672} y={556} scale={1.05} color={rival} />
                    <Elephant
                        x={588}
                        y={568}
                        scale={0.95}
                        color={rival}
                        rim={light}
                        flip
                    />
                    {[730, 600, 532, 474].map((x) => (
                        <Hoplite
                            key={x}
                            x={x}
                            y={590}
                            scale={0.85}
                            color={rival}
                            rim={light}
                            flip
                        />
                    ))}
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
                    <Spear x={310} y={516} scale={1.1} turn={38} />
                    <Spear x={490} y={516} scale={1.1} turn={-38} />
                    <g transform="translate(400 420)">
                        <circle r="84" fill="#3a2517" />
                        <path d="M0-74A74 74 0 0 0 0 74Z" fill={color} />
                        <path d="M0-74A74 74 0 0 1 0 74Z" fill={rival} />
                        <circle
                            r="79"
                            fill="none"
                            stroke="#d9a531"
                            strokeWidth="9"
                        />
                        <circle
                            r="79"
                            fill="none"
                            stroke="#7a5a2c"
                            strokeWidth="3"
                            strokeDasharray="9 7"
                        />
                        <circle r="20" fill="#d9a531" />
                        <circle r="11" fill="#a8741a" />
                    </g>
                </g>
                <path d={`M0 ${GROUND + 24}h800v80h-800Z`} fill={near} />
                {fire(120, 552, 0.8)}
                {fire(680, 552, 0.8)}
            </>
        ),
        conquer: () => (
            <>
                {smoke(150, 470, 0.9)}
                {smoke(670, 480, 0.8)}
                <Temple x={430} y={540} scale={0.9} rim={light} />
                <g className="scene-from-left">
                    <Standard x={236} y={580} scale={1.1} color={color} />
                    {[150, 196, 282, 328].map((x, i) => (
                        <Hoplite
                            key={x}
                            x={x}
                            y={580 + (i % 2) * 8}
                            scale={0.9}
                            color={color}
                            rim={light}
                        />
                    ))}
                    <Elephant
                        x={440}
                        y={592}
                        scale={0.72}
                        color={color}
                        rim={light}
                    />
                </g>
            </>
        ),
        defended: () => (
            <>
                <Temple x={400} y={540} scale={0.9} rim={light} />
                <Arrows />
                <Standard x={400} y={580} scale={1} color={color} />
                {[336, 284, 232, 180].map((x) => (
                    <Hoplite
                        key={x}
                        x={x}
                        y={588}
                        color={color}
                        rim={light}
                        level
                        flip
                    />
                ))}
                {[464, 516, 568, 620].map((x) => (
                    <Hoplite
                        key={x}
                        x={x}
                        y={588}
                        color={color}
                        rim={light}
                        level
                    />
                ))}
            </>
        ),
        fallen: () => (
            <>
                {smoke(250, 470, 1.25)}
                {smoke(600, 460, 1.1)}
                <Column x={250} y={556} scale={1.2} rim={light} />
                <Column x={548} y={550} scale={0.95} rim={light} />
                {fire(300, 540, 1)}
                {fire(600, 530, 0.9)}
                {smoke(404, 500, 0.9)}
                <g transform="rotate(-22 420 580)">
                    <Standard x={420} y={582} scale={1.4} color={rival} torn />
                </g>
                {fire(496, 562, 0.8)}
                <Crows x={330} y={210} />
            </>
        ),
        strike: () => (
            <>
                {smoke(480, 440, 1.1)}
                <Temple x={470} y={540} scale={0.95} rim={light} breached />
                {blast(490, 526, 0.8)}
                <path
                    className="scene-launch"
                    pathLength="1"
                    d="M300 414C350 280 430 300 484 440"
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
                        transform="translate(486 446) scale(1.3)"
                    />
                </g>
                <path d={`M0 ${GROUND + 44}h800v40h-800Z`} fill={near} />
                <Catapult x={262} y={586} scale={1} rim={light} />
            </>
        ),
        capital: () => (
            <>
                <Temple x={400} y={544} scale={0.95} rim={light} />
                {glow(400, 490, 170)}
                <Laurels x={400} y={500} scale={1.15} rim="#fff3cf" />
                <Standard x={246} y={584} scale={1.1} color={color} />
                <Standard x={554} y={584} scale={1.1} color={color} />
                {[180, 306, 494, 620].map((x) => (
                    <Hoplite
                        key={x}
                        x={x}
                        y={590}
                        scale={0.88}
                        color={color}
                        rim={light}
                        flip={x > 400}
                    />
                ))}
            </>
        ),
        victory: () => (
            <>
                <Temple x={400} y={530} scale={1.05} rim={light} />
                {[90, 220, 580, 710].map((x) => (
                    <Standard key={x} x={x} y={566} scale={1.2} color={color} />
                ))}
                <g className="scene-from-left">
                    <Chariot
                        x={440}
                        y={592}
                        scale={0.92}
                        color={color}
                        rim={light}
                    />
                </g>
                {[150, 640].map((x) => (
                    <Hoplite
                        key={x}
                        x={x}
                        y={592}
                        scale={0.95}
                        color={color}
                        rim={light}
                        flip={x > 400}
                    />
                ))}
            </>
        ),
        defeat: () => (
            <>
                {smoke(120, 470, 1.4)}
                {smoke(650, 470, 1.5)}
                {fire(150, 526, 0.8)}
                <Column x={270} y={574} scale={1.35} rim={light} />
                <g transform="rotate(16 540 586)">
                    <Standard x={540} y={588} scale={1.3} color={color} torn />
                </g>
                <Helmet
                    x={404}
                    y={578}
                    scale={1.05}
                    color={color}
                    rim={light}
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

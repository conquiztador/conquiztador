import {
    At,
    Crows,
    dice,
    Flag,
    GROUND,
    Horse,
    INK,
    place,
    SceneSet,
    Skyline,
    SPARK,
    W,
} from "./parts";

const STEEL = "#8e99a8";
const BRASS = "#d0a044";
const BELTS = "#efe6d2";

const PALETTES: SceneSet["palettes"] = {
    versus: ["#26344e", "#9a8a86", "#f3dcae", "#56566a", "#1d1e2a"],
    radar: ["#070d1e", "#25304c", "#e0b878", "#1e2740", "#0c1020"],
    conquer: ["#2c4a70", "#cf9a62", "#ffe2a6", "#6a5a58", "#25202a"],
    defended: ["#22405c", "#8aa0a8", "#eef0e2", "#4b5e6c", "#191f28"],
    fallen: ["#1d0f14", "#8a3820", "#ff9450", "#4d231f", "#180e10"],
    strike: ["#1b1d2e", "#8f5836", "#ffc266", "#493733", "#1a1516"],
    capital: ["#25335c", "#b98058", "#ffe3a6", "#5d5060", "#201d2a"],
    victory: ["#3a6ca0", "#f0c890", "#fff3d2", "#857c7c", "#2c2a34"],
    defeat: ["#2a3340", "#8b96a2", "#dfe7ee", "#59636f", "#2a313b"],
};

/** A town: gabled houses, church spires, domes; burnt-out when ruined. */
function town(
    seed: number,
    low: number,
    high: number,
    ruined: boolean
): Skyline {
    const next = dice(seed);
    let outline = "";
    let windows = "";
    for (let x = -10, i = seed % 3; x < W; i++) {
        const w = 30 + next() * 26;
        const h = low * (0.55 + next() * 0.45);
        const top = GROUND - h;
        if (ruined && i % 7 !== 3) {
            // walls without a roof, and chimneys
            outline += `M${x} ${GROUND}V${top}l${w * 0.2} ${h * 0.14} ${
                w * 0.16
            } ${-h * 0.2} ${w * 0.2} ${h * 0.34} ${w * 0.24} ${-h * 0.12} ${
                w * 0.2
            } ${h * 0.2}V${GROUND}Z`;
            outline += `M${x + w * 0.1} ${GROUND}v${-h * 1.25}h7V${GROUND}Z`;
            if (next() > 0.5)
                windows += `M${x + w * 0.5} ${top + h * 0.5}h6v10h-6Z`;
        } else if (i % 7 === 3) {
            // a church with a spire
            const s = high * (0.75 + next() * 0.25);
            outline +=
                `M${x} ${GROUND}V${GROUND - s * 0.6}` +
                (ruined
                    ? `l6-9 5 12 7-16V${GROUND}Z`
                    : `h-2L${x + 9} ${GROUND - s}L${x + 20} ${
                          GROUND - s * 0.6
                      }h-2V${GROUND}Z`);
            outline += `M${x + 16} ${GROUND}V${GROUND - s * 0.34}l${w / 2} ${
                -s * 0.12
            } ${w / 2} ${s * 0.12}V${GROUND}Z`;
            if (!ruined) windows += `M${x + 7} ${GROUND - s * 0.52}h4v10h-4Z`;
            x += 18;
        } else if (i % 7 === 6) {
            // a dome with a lantern
            const d = high * 0.5;
            outline +=
                `M${x} ${GROUND}V${GROUND - d * 0.7}H${x + w}V${GROUND}Z` +
                `M${x + 2} ${GROUND - d * 0.7}C${x + 2} ${GROUND - d * 1.3} ${
                    x + w - 2
                } ${GROUND - d * 1.3} ${x + w - 2} ${GROUND - d * 0.7}Z` +
                `M${x + w / 2 - 3} ${GROUND - d * 1.1}v-14l3-7 3 7v14Z`;
            windows += `M${x + w / 2 - 2} ${GROUND - d * 0.5}h4v9h-4Z`;
        } else {
            outline += `M${x - 2} ${GROUND}V${top}L${x + w / 2} ${
                top - w * 0.48
            }L${x + w + 2} ${top}V${GROUND}Z`;
            outline += `M${x + w * 0.7} ${top}v${-w * 0.42}h6V${top}Z`;
            for (const at of [0.2, 0.58])
                if (next() > 0.45)
                    windows += `M${x + w * at} ${top + 8}h6v9h-6Z`;
        }
        x += w + next() * 5;
    }
    return { outline, windows };
}

/** A tall cap with its plume, standing on the origin. */
const Shako = ({ color, rim }: { color: string; rim: string }) => (
    <>
        <path
            d="M1-25C-4-36-3-46 2-50 8-46 9-36 6-25Z"
            fill={color}
            stroke={INK}
        />
        <path
            d="M-10 0-12-26H15L12 0 20 4H-10Z"
            fill={INK}
            stroke={rim}
            strokeWidth="1.5"
        />
        <path d="M3-18h8v9H3Z" fill={BRASS} />
    </>
);

/** Infantry of the line with a levelled musket, facing right. */
function Infantryman({
    color,
    rim,
    cheer,
    ...at
}: At & { color: string; rim: string; cheer?: boolean }) {
    return (
        <g transform={place(at)}>
            <path d="M-18 0-10-40H1L-6-14V0ZM6 0 2-40H13L17 0Z" fill={INK} />
            <path d="M-27-75H-12V-53H-27Z" fill={INK} stroke={rim} />
            <path
                d="M-15-32C-16-60-12-76 0-78 12-76 15-60 15-37L5-36-5-20-19-18Z"
                fill={color}
                stroke={INK}
                strokeWidth="2"
            />
            <path
                d="M-11-71 12-41M12-71-12-41"
                stroke={BELTS}
                strokeWidth="3"
            />
            <circle cx="2" cy="-85" r="8.5" fill={INK} />
            {cheer ? (
                <>
                    <path d="M8-72 24-104 31-100 17-63Z" fill={color} />
                    <path d="M26-136 30-84H25L23-136Z" fill={INK} />
                    <g transform="translate(25 -130) rotate(8) scale(0.85)">
                        <Shako color={color} rim={rim} />
                    </g>
                </>
            ) : (
                <>
                    <g transform="translate(1 -89)">
                        <Shako color={color} rim={rim} />
                    </g>
                    <path d="M-18-50 54-72 56-68 4-46-16-41Z" fill={INK} />
                    <path d="M54-72 82-80 56-67Z" fill={rim} />
                    <path d="M-3-73 24-58 20-50-7-61Z" fill={color} />
                </>
            )}
        </g>
    );
}

/** Heavy cavalry charging right: steel breastplate, crested helmet. */
function Cuirassier({
    color,
    rim,
    ...at
}: At & { color: string; rim: string }) {
    return (
        <g transform={place(at)}>
            <g fill={INK}>
                <Horse />
            </g>
            <path
                d="M-74-78C-54-94 14-88 40-94 52-118 66-138 84-144"
                fill="none"
                stroke={rim}
                strokeWidth="2"
            />
            <path
                d="M-44-94C-20-98 10-96 26-94L28-60-38-58Z"
                fill={color}
                stroke={INK}
                strokeWidth="2"
            />
            <path d="M-43-63-37-58 28-60V-66Z" fill={BRASS} />
            <path d="M-8-98 14-90 20-48 32-40 28-34 6-38-2-72Z" fill={INK} />
            <path
                d="M-16-94C-20-124-12-142 4-142 18-140 22-122 16-94Z"
                fill={STEEL}
                stroke={INK}
                strokeWidth="2.5"
            />
            <path d="M-17-100H17V-93H-17Z" fill={color} />
            <circle cx="6" cy="-151" r="8.5" fill={INK} />
            <path
                d="M0-170C-14-182-32-172-34-134-24-144-14-148-5-152Z"
                fill={INK}
            />
            <path
                d="M-5-152C-8-172 18-174 18-155L25-151H-5Z"
                fill={BRASS}
                stroke={INK}
                strokeWidth="1.5"
            />
            <path
                d="M0-169C4-178 14-176 17-166 12-170 6-171 0-169Z"
                fill={INK}
            />
            <path
                d="M38-148C62-158 84-176 96-200 92-172 70-150 40-142Z"
                fill={rim}
            />
            <path d="M6-134 36-152 42-143 12-118Z" fill={color} stroke={INK} />
        </g>
    );
}

/** A bronze field gun facing right. */
function Cannon({ color, rim, ...at }: At & { color: string; rim: string }) {
    return (
        <g transform={place(at)}>
            <path
                d="M-6-40-112-6V4H-92L14-22Z"
                fill={color}
                stroke={INK}
                strokeWidth="2.5"
            />
            <g transform="translate(0 -46) rotate(-13)">
                <circle cx="-49" r="6" fill={INK} />
                <path
                    d="M-44-13H14L82-9V-12H90V12H82V9L14 13H-44Z"
                    fill="#80602e"
                    stroke={INK}
                    strokeWidth="2"
                />
                <path d="M-44-12H14L82-8" stroke={rim} strokeWidth="2" />
                <path d="M-26-13V13M14-13V13" stroke={INK} strokeWidth="3" />
            </g>
            <g stroke={INK} fill="none">
                <circle cy="-32" r="30" strokeWidth="7" />
                <path
                    d="M0-62V-2M-30-32H30M-21-53 21-11M21-53-21-11"
                    strokeWidth="4"
                />
                <circle cy="-32" r="34" stroke={rim} opacity="0.6" />
            </g>
            <circle cy="-32" r="7" fill={BRASS} />
        </g>
    );
}

/** Columns, a pediment and a dome; the bombarded one has lost it. */
function Palace({
    rim,
    breached,
    ...at
}: At & { rim: string; breached?: boolean }) {
    const columns = [-60, -38, -16, 6, 28, 50];
    return (
        <g transform={place(at)}>
            <g fill="#35304a">
                {!breached && (
                    <path d="M-42-144C-42-206 42-206 42-144ZM-6-190V-206L0-220 6-206V-190Z" />
                )}
                <path d="M-194 0V-92H194V0Z" />
                {breached ? (
                    <path d="M-202-92V-106H-120L-96-94-70-120-52-102-34-138-14-112 8-128 26-98 60-116 84-92Z" />
                ) : (
                    <>
                        <path d="M-202-92V-106H202V-92Z" />
                        <path d="M-82-106V-118L0-160 82-118V-106Z" />
                    </>
                )}
                <path d="M-88 0V-8H88V0Z" />
            </g>
            <path
                d={
                    breached
                        ? "M-202-106H-120M-194-92H-90M84-92H194"
                        : "M-202-106H-82V-118L0-160 82-118V-106H202M-194-92H194M-42-144C-42-206 42-206 42-144"
                }
                fill="none"
                stroke={rim}
                strokeWidth="1.8"
            />
            <g fill={rim}>
                {columns.slice(0, breached ? 3 : 6).map((x) => (
                    <path
                        key={x}
                        d={`M${x}-88h11v4h-2v76h-7v-76h-2Z`}
                        opacity="0.55"
                    />
                ))}
                {[-178, -150, -122, -94, 84, 112, 140, 168].map((x) => (
                    <path
                        key={x}
                        d={`M${x}-78h12v22h-12ZM${x}-38h12v26h-12Z`}
                        opacity={breached && x > 0 ? 0.15 : 0.5}
                    />
                ))}
            </g>
        </g>
    );
}

/** A triumphal arch. */
const Arch = ({ rim, ...at }: At & { rim: string }) => (
    <g transform={place(at)}>
        <path
            d="M-130 0V-196H130V0H46V-92C46-148-46-148-46-92V0ZM-140-196V-212H140V-196ZM-124-212V-246H124V-212Z"
            fill="#3a3440"
        />
        <path
            d="M-46 0V-92C-46-148 46-148 46-92V0M-130 0V-196M130 0V-196M-140-196V-212H140V-196ZM-124-212V-246H124V-212"
            fill="none"
            stroke={rim}
            strokeWidth="2"
        />
        <g fill={rim} opacity="0.35">
            <path d="M-112-176H-64V-142H-112ZM64-176H112V-142H64ZM-108-120H-68V-24H-108ZM68-120H108V-24H68Z" />
            <path d="M-108-238H108V-220H-108Z" />
        </g>
    </g>
);

/** An observer's balloon with its crew. */
const Balloon = ({
    color,
    rim,
    ...at
}: At & { color: string; rim: string }) => (
    <g transform={place(at)}>
        <g className="scene-hover">
            <path
                d="M-72 46-18 128M72 46 18 128M-30 84-8 128M30 84 8 128"
                stroke={INK}
                strokeWidth="2"
            />
            <path
                d="M0-96C62-96 92-48 90-8 88 34 42 74 16 96H-16C-42 74-88 34-90-8-92-48-62-96 0-96Z"
                fill={BELTS}
            />
            <path
                d="M0-96C-34-80-44-40-42-8-40 34-22 74-6 96H-16C-42 74-88 34-90-8-92-48-62-96 0-96ZM0-96C34-80 44-40 42-8 40 34 22 74 6 96H16C42 74 88 34 90-8 92-48 62-96 0-96Z"
                fill={color}
            />
            <path
                d="M-90-8C-40 10 40 10 90-8L88 8C40 26-40 26-88 8Z"
                fill={BRASS}
            />
            <path
                d="M0-96C62-96 92-48 90-8 88 34 42 74 16 96H-16C-42 74-88 34-90-8-92-48-62-96 0-96Z"
                fill="none"
                stroke={rim}
                strokeWidth="2"
            />
            <path
                d="M0-94C44-90 80-50 78-8 76 30 40 70 15 95 50 60 62 20 56-20 50-60 30-84 0-94Z"
                fill="#000"
                opacity="0.25"
            />
            <path d="M-24 128H24L19 154H-19Z" fill="#6b4a2c" stroke={INK} />
            <path
                d="M-14 128V116M-4 128V112M10 128V114"
                stroke={INK}
                strokeWidth="7"
                strokeLinecap="round"
            />
            <path d="M12 113 36 104" stroke={BRASS} strokeWidth="3" />
        </g>
    </g>
);

const Tent = ({ rim, ...at }: At & { rim: string }) => (
    <g transform={place(at)}>
        <path
            d="M-44 0 0-56 44 0Z"
            fill="#3c3d52"
            stroke={rim}
            strokeWidth="1.5"
        />
        <path d="M-10 0 0-56 12 0Z" fill={INK} />
    </g>
);

const star = (points: number, outer: number, inner: number) =>
    "M" +
    Array.from({ length: points * 2 }, (_, i) => {
        const a = (i * Math.PI) / points - Math.PI / 2;
        const r = i % 2 ? inner : outer;
        return `${Math.cos(a) * r} ${Math.sin(a) * r}`;
    }).join("L") +
    "Z";

/** The star of an order of merit, on a ribbon in the winner's colour. */
const Order = ({ color, rim, ...at }: At & { color: string; rim: string }) => (
    <g transform={place(at)}>
        <g className="scene-hover">
            <path d="M-26-120H26L12-52H-12Z" fill={color} />
            <path
                d="M-20-120-8-52M20-120 8-52"
                stroke={BELTS}
                strokeWidth="3"
            />
            <circle
                r="39"
                fill="none"
                stroke="#5c8a4a"
                strokeWidth="9"
                strokeDasharray="10 3"
            />
            <path
                d={star(5, 58, 20)}
                fill="#fdf7e8"
                stroke={BRASS}
                strokeWidth="4"
                strokeLinejoin="round"
            />
            <circle r="17" fill={BRASS} stroke={rim} strokeWidth="2.5" />
            <path d={star(5, 11, 4.6)} fill={rim} />
        </g>
    </g>
);

const SNOW = (() => {
    const next = dice(23);
    return Array.from(
        { length: 150 },
        () => `M${next() * 860 - 30} ${next() * 680 - 40}h0`
    ).join("");
})();

/** The long way home through the snow. */
const STRAGGLERS = [72, 104, 150, 184, 232, 566, 612, 648, 700, 738];

/** Lines of musketeers, cuirassiers, cannon and palaces. */
export const napoleonic: SceneSet = {
    palettes: PALETTES,
    skyline: [town(13, 74, 170, false), town(37, 34, 96, false)],
    ruins: [town(19, 80, 170, true), town(41, 38, 90, true)],
    bare: [],
    actors: ({ color, rival, light, near, glow, smoke, fire, blast }) => ({
        versus: () => (
            <>
                {glow(230, 500, 260, "mine")}
                {glow(570, 500, 260, "rival")}
                {smoke(110, 520, 0.55)}
                {smoke(690, 520, 0.55)}
                <g className="scene-from-left">
                    {[40, 96, 152].map((x) => (
                        <Infantryman
                            key={x}
                            x={x}
                            y={562}
                            color={color}
                            rim={light}
                        />
                    ))}
                    <Cuirassier
                        x={290}
                        y={582}
                        scale={0.86}
                        color={color}
                        rim={light}
                    />
                </g>
                <g className="scene-from-right">
                    {[760, 704, 648].map((x) => (
                        <Infantryman
                            key={x}
                            x={x}
                            y={562}
                            color={rival}
                            rim={light}
                            flip
                        />
                    ))}
                    <Cuirassier
                        x={510}
                        y={582}
                        scale={0.86}
                        color={rival}
                        rim={light}
                        flip
                    />
                </g>
            </>
        ),
        radar: () => (
            <>
                {glow(400, 300, 230)}
                <g
                    className="scene-lock"
                    style={{ transformOrigin: "400px 300px" }}
                >
                    <Balloon x={400} y={290} color={color} rim={light} />
                </g>
                {[150, 262, 560, 672].map((x, i) => (
                    <Tent
                        key={x}
                        x={x}
                        y={556 + (i % 2) * 10}
                        rim={light}
                        scale={i % 2 ? 1 : 0.85}
                    />
                ))}
                {fire(400, 566, 0.6)}
                {[340, 464].map((x) => (
                    <Infantryman
                        key={x}
                        x={x}
                        y={578}
                        scale={0.8}
                        color={color}
                        rim={light}
                        flip={x > 400}
                    />
                ))}
                <path d={`M0 ${GROUND + 44}h800v40h-800Z`} fill={near} />
            </>
        ),
        conquer: () => (
            <>
                {smoke(140, 480, 0.8)}
                {smoke(680, 480, 0.8)}
                <Flag x={548} y={552} scale={1.25} color={color} />
                <g className="scene-from-left">
                    <Cuirassier
                        x={424}
                        y={574}
                        scale={0.92}
                        color={color}
                        rim={light}
                    />
                    {[96, 152, 208, 264].map((x, i) => (
                        <Infantryman
                            key={x}
                            x={x}
                            y={584 + (i % 2) * 6}
                            scale={0.95}
                            color={color}
                            rim={light}
                        />
                    ))}
                </g>
            </>
        ),
        defended: () => (
            <>
                {smoke(180, 500, 0.6)}
                {smoke(620, 500, 0.6)}
                <Flag x={400} y={540} scale={1.3} color={color} />
                {[366, 314, 262, 150].map((x) => (
                    <Infantryman
                        key={x}
                        x={x}
                        y={562}
                        color={color}
                        rim={light}
                        flip
                    />
                ))}
                {[434, 486, 538, 650].map((x) => (
                    <Infantryman
                        key={x}
                        x={x}
                        y={562}
                        color={color}
                        rim={light}
                    />
                ))}
                <Cannon
                    x={276}
                    y={594}
                    scale={0.85}
                    color={color}
                    rim={light}
                    flip
                />
                <Cannon
                    x={524}
                    y={594}
                    scale={0.85}
                    color={color}
                    rim={light}
                />
            </>
        ),
        fallen: () => (
            <>
                {smoke(250, 470, 1.2)}
                {smoke(590, 460, 1.15)}
                {fire(256, 536, 1.1)}
                {fire(600, 532, 1)}
                {fire(486, 528, 0.6)}
                <g transform="rotate(-24 400 584)">
                    <Flag x={400} y={586} scale={1.35} color={rival} />
                </g>
                {/* a gun without its wheel */}
                <g transform="translate(470 592) rotate(16)">
                    <Cannon
                        x={0}
                        y={0}
                        scale={0.72}
                        color={rival}
                        rim={light}
                    />
                </g>
                <Crows x={330} y={210} />
            </>
        ),
        strike: () => (
            <>
                {smoke(520, 430, 1.1)}
                <Palace x={540} y={540} scale={0.9} rim={light} breached />
                {blast(510, 530, 0.75)}
                <path
                    className="scene-launch"
                    pathLength="1"
                    d="M336 498C390 420 450 410 504 456"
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
                        transform="translate(506 458) scale(1.3)"
                    />
                </g>
                {glow(338, 500, 60, "fire")}
                <Cannon x={246} y={588} color={color} rim={light} />
                <Infantryman x={150} y={590} color={color} rim={light} cheer />
            </>
        ),
        capital: () => (
            <>
                <Palace x={400} y={544} rim={light} />
                <Flag x={400} y={326} scale={0.5} color={color} />
                {glow(400, 490, 170)}
                <Order x={400} y={506} color={color} rim="#fff3cf" />
                {[190, 246, 302].map((x) => (
                    <Infantryman
                        key={x}
                        x={x}
                        y={590}
                        scale={0.92}
                        color={color}
                        rim={light}
                        cheer
                    />
                ))}
                {[498, 554, 610].map((x) => (
                    <Infantryman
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
                {[
                    [250, 170, 1.9],
                    [556, 130, 2.2],
                    [410, 90, 1.5],
                ].map(([x, y, s], i) => (
                    <g key={x}>
                        {glow(x, y, 90, i % 2 ? "glow" : "mine")}
                        <g className="scene-burst">
                            <path
                                d={SPARK}
                                fill={i % 2 ? "#fff0b8" : color}
                                transform={`translate(${x} ${y}) scale(${s})`}
                            />
                        </g>
                    </g>
                ))}
                <Arch x={400} y={548} scale={0.95} rim={light} />
                <Flag x={236} y={560} scale={1.3} color={color} />
                <Flag x={552} y={560} scale={1.3} color={color} />
                <Cuirassier
                    x={394}
                    y={584}
                    scale={0.84}
                    color={color}
                    rim={light}
                />
                {[120, 180, 268, 532, 620, 680].map((x) => (
                    <Infantryman
                        key={x}
                        x={x}
                        y={592}
                        scale={0.95}
                        color={color}
                        rim={light}
                        cheer
                        flip={x > 400}
                    />
                ))}
            </>
        ),
        defeat: () => (
            <>
                <path
                    d="M0 516C120 500 240 520 400 510 560 500 690 520 800 506V600H0Z"
                    fill="#c3ccd6"
                />
                <g fill={INK} opacity="0.75">
                    {STRAGGLERS.map((x, i) => (
                        <path
                            key={x}
                            transform={`translate(${x} ${
                                528 + (i % 3) * 5
                            }) rotate(${i % 2 ? 4 : -3})`}
                            d="M-7 0-4-22-9-38-2-46-5-52 0-59 5-52 3-46 8-34 5-20 8 0 1-16Z"
                        />
                    ))}
                </g>
                <path
                    d="M0 556C180 530 300 560 430 552 580 544 680 562 800 546V600H0Z"
                    fill="#dde4ea"
                />
                {/* a sabre and a hat left in the snow */}
                <g transform="translate(400 574)">
                    <g transform="translate(34 2) rotate(14)">
                        <path
                            d="M-4 0C-8-50-8-90-3-128H4C1-90 0-50 4 0Z"
                            fill="#6d7887"
                            stroke={INK}
                        />
                        <path
                            d="M-16-126H17V-132H-16ZM-4-132-6-160H6L4-132Z"
                            fill={BRASS}
                            stroke={INK}
                        />
                        <path
                            d="M15-130C26-140 22-158 4-160"
                            fill="none"
                            stroke={BRASS}
                            strokeWidth="4"
                        />
                    </g>
                    <path
                        d="M-96 2C-84-6-74-14-64-28-46-54-26-66-2-66 22-66 42-54 58-28 68-14 78-6 90 2 50 12-56 12-96 2Z"
                        fill={INK}
                        stroke={light}
                        strokeWidth="2"
                    />
                    <path
                        d="M-84 0C-62-8-50-22-40-34-28-48-16-54-2-54 12-54 24-48 36-34 46-22 58-8 78 0"
                        fill="none"
                        stroke={BRASS}
                        strokeWidth="2.5"
                    />
                    <circle cx="14" cy="-36" r="11" fill={color} />
                    <circle cx="14" cy="-36" r="5" fill={BELTS} />
                    <path d="M-112 10C-60-6 60-8 108 10Z" fill="#eef3f7" />
                </g>
                <Crows x={290} y={220} />
                <path
                    className="scene-rain"
                    d={SNOW}
                    style={{ animationDuration: "2.4s" }}
                    stroke="#f6fafd"
                    strokeWidth="5"
                    strokeLinecap="round"
                    opacity="0.8"
                />
            </>
        ),
    }),
};

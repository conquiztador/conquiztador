import {
    At,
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

const ARMOUR = "#3a4133";
const IRON = "#2a2e2b";
const CONCRETE = "#4b4e4a";

const PALETTES: SceneSet["palettes"] = {
    versus: ["#1d2a33", "#7d7f6c", "#e6d6a4", "#454b46", "#171b19"],
    radar: ["#060d16", "#1b3442", "#8fb4bd", "#142531", "#081018"],
    conquer: ["#2b4350", "#b98a54", "#ffdf9c", "#585243", "#1f1e18"],
    defended: ["#0d1826", "#3a4c5c", "#cfd9da", "#26333f", "#0e1419"],
    fallen: ["#170f10", "#74301f", "#ff8748", "#3c211d", "#140e0d"],
    strike: ["#15191f", "#7e4c2b", "#ffb85a", "#3b3029", "#15120f"],
    capital: ["#1e3048", "#a67650", "#ffe0a2", "#4f4a4c", "#1b1b1d"],
    victory: ["#3c7296", "#e9c48c", "#fff1ce", "#757a6c", "#25281f"],
    defeat: ["#0f151a", "#434c50", "#8d979a", "#2b3338", "#101415"],
};

/** Factories, chimneys and tenements; bombed ones are shells. */
function city(
    seed: number,
    low: number,
    high: number,
    ruined: boolean
): Skyline {
    const next = dice(seed);
    let outline = "";
    let windows = "";
    for (let x = -14, i = seed % 4; x < W; i++) {
        const w = 44 + next() * 34;
        const h = low + next() * (high - low) * 0.55;
        const top = GROUND - h;
        if (i % 4 === 1) {
            // a factory: saw-tooth roof and a chimney
            const hall = h * 0.6;
            const teeth = 3;
            const step = w / teeth;
            outline += `M${x} ${GROUND}V${GROUND - hall}`;
            for (let n = 0; n < teeth; n++)
                outline +=
                    ruined && n === 1
                        ? `l${step * 0.5} ${hall * 0.4} ${step * 0.5} ${
                              -hall * 0.4
                          }`
                        : `v${-hall * 0.3}l${step} ${hall * 0.3}`;
            outline += `V${GROUND}Z`;
            const c = high * (ruined ? 0.6 : 0.95);
            outline += `M${x + w * 0.72} ${GROUND}L${x + w * 0.76} ${
                GROUND - c
            }${ruined ? "l4 7 3-5 4 9" : "h10"}L${
                x + w * 0.76 + 14
            } ${GROUND}Z`;
            for (let n = 0; n < teeth; n++)
                if (!ruined || next() > 0.6)
                    windows += `M${x + n * step + 5} ${GROUND - hall * 0.6}h${
                        step * 0.5
                    }v8h${-step * 0.5}Z`;
        } else if (ruined) {
            // a façade with the sky behind its windows
            outline += `M${x} ${GROUND}V${top}l${w * 0.18} ${-h * 0.06} ${
                w * 0.1
            } ${h * 0.2} ${w * 0.2} ${h * 0.1} ${w * 0.14} ${h * 0.24} ${
                w * 0.22
            } ${-h * 0.1} ${w * 0.16} ${h * 0.22}V${GROUND}Z`;
            for (let y = top + h * 0.3; y < GROUND - 22; y += 20)
                windows += `M${x + w * 0.12} ${y}h6v10h-6Z`;
        } else {
            // a tenement
            outline += `M${x} ${GROUND}V${top}h3v-5H${
                x + w - 3
            }v5h3V${GROUND}Z`;
            outline += `M${x + w * 0.2} ${top}v-16h8V${top}Z`;
            for (let y = top + 10; y < GROUND - 18; y += 19)
                for (let at = x + 7; at < x + w - 10; at += 13)
                    if (next() > 0.66) windows += `M${at} ${y}h6v9h-6Z`;
        }
        x += w + next() * 4;
    }
    return { outline, windows };
}

/** On foot with a rifle at the ready, facing right. */
function Soldier({
    color,
    rim,
    cheer,
    ...at
}: At & { color: string; rim: string; cheer?: boolean }) {
    return (
        <g transform={place(at)}>
            <path
                d="M-24 0-10-42H4L-10-14-13 0ZM10 0 2-42H15L21-18 22 0Z"
                fill={INK}
            />
            <path d="M-27-72C-27-78-12-78-12-72V-48H-27Z" fill={INK} />
            <path
                d="M-15-34C-17-60-13-76 1-78 14-76 17-60 16-34Z"
                fill={color}
                stroke={INK}
                strokeWidth="2.5"
            />
            <path d="M-16-43H17V-34H-16Z" fill={INK} />
            <circle cx="3" cy="-86" r="8.5" fill={INK} />
            <path
                d="M-11-87C-13-108 18-108 17-88L20-84H-12Z"
                fill={IRON}
                stroke={rim}
                strokeWidth="1.5"
            />
            {cheer ? (
                <>
                    <path d="M8-72 24-104 31-100 17-63Z" fill={color} />
                    <path d="M22-146H27L30-92 24-84Z" fill={INK} />
                    <path d="M-10-72-28-98-22-103-2-76Z" fill={color} />
                </>
            ) : (
                <>
                    <path
                        d="M-20-52-4-62 30-68H56V-64H32L8-54-16-43Z"
                        fill={INK}
                    />
                    <path d="M-3-72 24-62 20-54-7-60Z" fill={color} />
                </>
            )}
        </g>
    );
}

/** A medium tank, facing right; a wrecked one hangs its gun. */
function Tank({
    color,
    rim,
    wrecked,
    ...at
}: At & { color: string; rim: string; wrecked?: boolean }) {
    return (
        <g transform={place(at)}>
            <g
                transform={
                    wrecked ? "translate(-8 4) rotate(-7 0 -58)" : undefined
                }
            >
                <g
                    transform={wrecked ? "rotate(20 40 -76)" : undefined}
                    fill={INK}
                >
                    <path d="M38-82H132V-73H38Z" />
                    <path d="M124-86H142V-69H124Z" />
                    <path
                        d="M50-82H124"
                        stroke={rim}
                        strokeWidth="1.6"
                        fill="none"
                    />
                </g>
                <path d="M-14-94V-104H18V-94Z" fill={INK} stroke={rim} />
                <path
                    d="M-46-58-34-86C-31-92-24-95-16-95H24C36-95 44-90 48-82L56-58Z"
                    fill={ARMOUR}
                    stroke={INK}
                    strokeWidth="2.5"
                />
                {!wrecked && <path d="M-38-77H50L54-65H-43Z" fill={color} />}
                <path
                    d="M-46-58-34-86C-31-92-24-95-16-95H24C36-95 44-90 48-82"
                    fill="none"
                    stroke={rim}
                    strokeWidth="1.8"
                />
            </g>
            <path
                d="M-98-36-82-60H62L100-36 92-24H-92Z"
                fill={ARMOUR}
                stroke={INK}
                strokeWidth="2.5"
            />
            <path
                d="M-98-36-82-60H62L100-36"
                fill="none"
                stroke={rim}
                strokeWidth="1.8"
            />
            <path
                d="M-88-36H88C106-36 110-20 98-10L86 0H-82L-98-12C-110-24-104-36-88-36Z"
                fill={INK}
            />
            <path
                d="M-88-36H88C106-36 110-20 98-10L86 0H-82L-98-12C-110-24-104-36-88-36Z"
                fill="none"
                stroke="#565b4c"
                strokeWidth="5"
                strokeDasharray="6 4"
            />
            {[-66, -33, 0, 33, 66].map((x) => (
                <g key={x}>
                    <circle cx={x} cy="-15" r="13" fill={ARMOUR} />
                    <circle cx={x} cy="-15" r="5" fill={INK} />
                </g>
            ))}
        </g>
    );
}

/** A single-seat fighter from the side, flying right. */
function Fighter({
    color,
    rim,
    still,
    ...at
}: At & { color: string; rim: string; still?: boolean }) {
    return (
        <g transform={place(at)}>
            <g className={still ? undefined : "scene-hover"}>
                <path
                    d="M-88-4-98-38C-88-42-76-38-62-14Z"
                    fill={color}
                    stroke={INK}
                    strokeWidth="1.5"
                />
                <path
                    d="M-90-8C-60-18-24-22 16-20 46-20 66-14 76-2 66 10 30 14-10 11-50 6-78 2-90 0Z"
                    fill={IRON}
                />
                <path
                    d="M-16-19C-10-34 14-34 26-20Z"
                    fill="#a9c6cf"
                    stroke={INK}
                    strokeWidth="2"
                />
                <path
                    d="M62-15C72-12 78-6 80-2 76 4 70 8 62 10Z"
                    fill={color}
                />
                <path d="M-96-6H-62V0H-96Z" fill={INK} />
                <path
                    d="M-22-2 26 0 6 20C0 24-12 24-26 20Z"
                    fill={INK}
                    stroke={rim}
                    strokeWidth="1.5"
                />
                <circle cx="-44" cy="-7" r="8" fill="#f1eee0" />
                <circle cx="-44" cy="-7" r="4.5" fill={color} />
                <path
                    d="M-90-8C-60-18-24-22 16-20 46-20 66-14 76-2"
                    fill="none"
                    stroke={rim}
                    strokeWidth="1.6"
                />
                <ellipse
                    cx="82"
                    cy="-2"
                    rx="3"
                    ry="34"
                    fill={rim}
                    opacity="0.4"
                />
            </g>
        </g>
    );
}

/** An anti-aircraft gun pointing up to the right. */
function FlakGun({ color, rim, ...at }: At & { color: string; rim: string }) {
    return (
        <g transform={place(at)}>
            <path d="M-54 0-24-16-10-46H12L26-16 56 0Z" fill={INK} />
            <g transform="translate(0 -52) rotate(-58)">
                <path
                    d="M-20-11H22V-6H146V6H22V11H-20Z"
                    fill={INK}
                    stroke={rim}
                    strokeWidth="1.2"
                />
                <path d="M140-9H154V9H140Z" fill={INK} />
            </g>
            <path
                d="M-16-84 22-92 30-44-8-34Z"
                fill={color}
                stroke={INK}
                strokeWidth="3"
            />
        </g>
    );
}

/** Crossed steel beams against tanks. */
const Hedgehog = (at: At) => (
    <path
        transform={place(at)}
        d="M-28 0 22-50M28 0-22-50M-36-16 38-30"
        stroke="#4a4f48"
        strokeWidth="8"
        strokeLinecap="square"
    />
);

/** The command post: a bunker with a radio mast. */
function CommandPost({
    rim,
    breached,
    ...at
}: At & { rim: string; breached?: boolean }) {
    return (
        <g transform={place(at)}>
            {!breached && (
                <g fill="none" stroke={INK} strokeWidth="3.5">
                    <path d="M-120-112-108-236-96-112M-117-140H-99L-114-172H-102L-111-204" />
                    <path
                        d="M-108-236V-262M-108-230-176-112M-108-230-44-136"
                        strokeWidth="1.6"
                    />
                </g>
            )}
            <path d="M-194 0-170-82H170L194 0Z" fill={CONCRETE} />
            {breached ? (
                <path
                    d="M-180-82-172-106H-96L-78-88-52-116-30-90-6-104 14-82Z"
                    fill={CONCRETE}
                />
            ) : (
                <>
                    <path d="M-180-82-168-110H168L180-82Z" fill={CONCRETE} />
                    <path d="M-74-110-64-140H64L74-110Z" fill={CONCRETE} />
                    <path d="M-50-130H50V-120H-50Z" fill={INK} />
                </>
            )}
            <path
                d={
                    breached
                        ? "M-180-82-172-106H-96M-194 0-170-82H-20"
                        : "M-180-82-168-110H-74L-64-140H64L74-110H168L180-82ZM-194 0-170-82M194 0 170-82"
                }
                fill="none"
                stroke={rim}
                strokeWidth="2"
            />
            <path d="M-148-56H-58V-40H-152ZM58-56H148L152-40H58Z" fill={INK} />
            <path
                d="M-140-51H-66V-45H-142ZM66-51H140L142-45H66Z"
                fill={rim}
                opacity={breached ? 0.3 : 0.8}
            />
            <path d="M-26 0V-54H26V0Z" fill={INK} />
            {!breached && (
                <path d="M-18 0V-46H18V0Z" fill={rim} opacity="0.35" />
            )}
        </g>
    );
}

/** A lorry with rockets on rails, facing right. */
function RocketLorry({
    color,
    rim,
    ...at
}: At & { color: string; rim: string }) {
    return (
        <g transform={place(at)}>
            <path d="M-104-22H104V-34H-104Z" fill={INK} />
            <path
                d="M44-34V-84H74L88-58 106-54V-24H44Z"
                fill={color}
                stroke={INK}
                strokeWidth="3"
            />
            <path d="M56-76H71L80-58H56Z" fill="#a9c6cf" />
            <path d="M-56-34-40-66M-10-34-26-72" stroke={INK} strokeWidth="6" />
            <g transform="translate(-62 -58) rotate(-27)">
                {[0, -14].map((y) => (
                    <g key={y}>
                        <path
                            d={`M-34 ${y}H112`}
                            stroke={INK}
                            strokeWidth="5"
                        />
                        {[-20, 40].map((x) => (
                            <path
                                key={x}
                                d={`M${x} ${y - 9}h40l12 4.5-12 4.5h-40Z`}
                                fill={ARMOUR}
                                stroke={rim}
                                strokeWidth="1.2"
                            />
                        ))}
                    </g>
                ))}
            </g>
            {[-76, -40, 76].map((x) => (
                <g key={x}>
                    <circle cx={x} cy="-16" r="17" fill={INK} stroke={rim} />
                    <circle cx={x} cy="-16" r="7" fill={ARMOUR} />
                </g>
            ))}
        </g>
    );
}

/** A freighter on the horizon, sailing right; its waterline is y. */
const Freighter = ({
    color,
    rim,
    ...at
}: At & { color: string; rim: string }) => (
    <g transform={place(at)}>
        <g className="scene-hover" style={{ animationDuration: "4s" }}>
            <path
                d="M-150-34H-104L-96-26H92L104-40H152L128 6H-138Z"
                fill="#0d1519"
            />
            <path
                d="M-36-26V-62H34V-26ZM-22-62V-80H22V-62Z"
                fill="#16232a"
                stroke={rim}
                strokeWidth="1"
            />
            <path d="M-8-80V-116H12V-80Z" fill={color} />
            <path d="M-8-116H12V-106H-8Z" fill="#0d1519" />
            <path
                d="M-82-26V-96M74-26V-100M-82-90-52-30M74-94 44-30"
                stroke="#0d1519"
                strokeWidth="3"
            />
            <path
                d="M-150-34H-104L-96-26H92L104-40H152"
                fill="none"
                stroke={rim}
                strokeWidth="1.5"
            />
            <path
                d="M-30-52h8v8h-8ZM-14-52h8v8h-8ZM4-52h8v8h-8ZM20-52h8v8h-8Z"
                fill={rim}
                opacity="0.7"
            />
        </g>
    </g>
);

/** A dove in flight, for the peace that follows. */
const Dove = (at: At) => (
    <g transform={place(at)}>
        <g className="scene-hover">
            <path
                d="M-34 8C-20 2-12-2-4-6-10-22-8-40 6-54 12-40 18-26 16-10 26-14 36-12 42-4L50 0 40 4C32 14 14 18-2 14-12 14-22 16-38 18Z"
                fill="#fdfaf0"
            />
            <path
                d="M-2-4C-18-14-30-28-30-44-14-38 4-24 12-8Z"
                fill="#dfe3dd"
            />
        </g>
    </g>
);

/** Beams of light into the night sky, from the ground at x. */
const Searchlight = ({ x, to }: { x: number; to: number }) => (
    <path
        d={`M${x - 5} ${GROUND + 10}L${to - 44} 0H${to + 44}L${x + 5} ${
            GROUND + 10
        }Z`}
        fill="#eaf3ff"
        opacity="0.16"
    />
);

/** Tanks, fighters, flak and bombed cities. */
export const worldWar2: SceneSet = {
    palettes: PALETTES,
    skyline: [city(13, 62, 170, false), city(30, 30, 92, false)],
    ruins: [city(17, 74, 170, true), city(46, 34, 90, true)],
    bare: ["radar"],
    actors: ({ color, rival, light, glow, smoke, fire, blast, url }) => ({
        versus: () => (
            <>
                {glow(230, 500, 260, "mine")}
                {glow(570, 500, 260, "rival")}
                <Fighter
                    x={270}
                    y={200}
                    scale={0.66}
                    color={color}
                    rim={light}
                />
                <Fighter
                    x={536}
                    y={160}
                    scale={0.66}
                    color={rival}
                    rim={light}
                    flip
                />
                <Hedgehog x={400} y={566} scale={0.9} />
                <g className="scene-from-left">
                    <Tank
                        x={250}
                        y={576}
                        scale={0.92}
                        color={color}
                        rim={light}
                    />
                    {[56, 112].map((x) => (
                        <Soldier
                            key={x}
                            x={x}
                            y={584}
                            color={color}
                            rim={light}
                        />
                    ))}
                </g>
                <g className="scene-from-right">
                    <Tank
                        x={550}
                        y={576}
                        scale={0.92}
                        color={rival}
                        rim={light}
                        flip
                    />
                    {[744, 688].map((x) => (
                        <Soldier
                            key={x}
                            x={x}
                            y={584}
                            color={rival}
                            rim={light}
                            flip
                        />
                    ))}
                </g>
            </>
        ),
        // A ship in a periscope.
        radar: () => (
            <>
                {glow(400, 320, 250)}
                <path d="M0 350H800V600H0Z" fill="#0c2029" />
                <path
                    d="M170 372h70M560 368h60M250 398h120M430 392h150M200 430h160M420 440h200M280 474h240M340 510h130"
                    stroke={light}
                    strokeWidth="2.5"
                    opacity="0.35"
                />
                <Freighter x={404} y={352} color={rival} rim={light} />
                <path
                    fillRule="evenodd"
                    d="M0 0H800V600H0ZM400 78A252 252 0 1 0 400.1 78Z"
                    fill="#04080b"
                />
                <circle
                    cx="400"
                    cy="330"
                    r="252"
                    fill="none"
                    stroke="#41565c"
                    strokeWidth="5"
                />
                <g
                    className="scene-lock"
                    style={{ transformOrigin: "400px 330px" }}
                    fill="none"
                    stroke="#d6ecee"
                    strokeWidth="2"
                    opacity="0.85"
                >
                    <path d="M150 330H360M440 330H650M400 80V290M400 370V580" />
                    <path d="M200 320v20M240 320v20M280 320v20M320 320v20M480 320v20M520 320v20M560 320v20M600 320v20M390 130h20M390 170h20M390 210h20M390 250h20M390 410h20M390 450h20M390 490h20M390 530h20" />
                    <circle cx="400" cy="330" r="40" stroke={color} />
                </g>
            </>
        ),
        conquer: () => (
            <>
                {smoke(150, 470, 0.9)}
                {smoke(680, 480, 0.8)}
                <Flag x={548} y={548} scale={1.25} color={color} />
                <g className="scene-from-left">
                    <Tank
                        x={176}
                        y={556}
                        scale={0.7}
                        color={color}
                        rim={light}
                    />
                    <Tank
                        x={384}
                        y={574}
                        scale={1.05}
                        color={color}
                        rim={light}
                    />
                    {[228, 268, 526].map((x, i) => (
                        <Soldier
                            key={x}
                            x={x}
                            y={590 + (i % 2) * 4}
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
                <Searchlight x={250} to={420} />
                <Searchlight x={560} to={330} />
                <Searchlight x={120} to={90} />
                {[
                    [250, 130, 0.5],
                    [520, 190, 0.6],
                    [610, 100, 0.4],
                ].map(([x, y, s]) => (
                    <g key={x}>
                        {glow(x, y, 70 * s + 30, "fire")}
                        <path
                            className="scene-burst"
                            d={SPARK}
                            fill="#ffe6a0"
                            transform={`translate(${x} ${y}) scale(${s * 1.3})`}
                        />
                    </g>
                ))}
                {/* the raider they hit, going down */}
                <g transform="translate(366 224) rotate(28)">
                    <g transform="translate(-70 -20) rotate(-118)">
                        {smoke(0, 0, 0.5)}
                    </g>
                    {fire(-52, 2, 0.6)}
                    <Fighter
                        x={0}
                        y={0}
                        scale={0.7}
                        color={rival}
                        rim={light}
                        still
                    />
                </g>
                <Flag x={400} y={548} scale={1.2} color={color} />
                <FlakGun x={270} y={586} color={color} rim={light} />
                <FlakGun x={530} y={586} color={color} rim={light} flip />
                {[196, 604].map((x) => (
                    <Soldier
                        key={x}
                        x={x}
                        y={590}
                        color={color}
                        rim={light}
                        flip={x > 400}
                    />
                ))}
                {[110, 400, 690].map((x) => (
                    <Hedgehog key={x} x={x} y={588} />
                ))}
            </>
        ),
        fallen: () => (
            <>
                {smoke(260, 480, 1.25)}
                {smoke(590, 460, 1.1)}
                {fire(590, 532, 1)}
                <g transform="rotate(22 500 580)">
                    <Flag x={500} y={584} scale={1.35} color={rival} />
                </g>
                <Tank
                    x={326}
                    y={584}
                    scale={1.05}
                    color={rival}
                    rim={light}
                    wrecked
                />
                {fire(300, 498, 0.9)}
                <Hedgehog x={170} y={588} />
                <Hedgehog x={610} y={592} />
            </>
        ),
        strike: () => (
            <>
                {smoke(520, 440, 1.1)}
                <CommandPost
                    x={540}
                    y={542}
                    scale={0.88}
                    rim={light}
                    breached
                />
                {blast(520, 530, 0.8)}
                {[
                    "M296 470C360 330 450 320 512 448",
                    "M312 486C370 380 450 370 500 462",
                ].map((d) => (
                    <path
                        key={d}
                        className="scene-launch"
                        pathLength="1"
                        d={d}
                        fill="none"
                        stroke="#ffcf8a"
                        strokeWidth="5"
                        strokeLinecap="round"
                        opacity="0.55"
                    />
                ))}
                <g className="scene-burst">
                    <path
                        d={SPARK}
                        fill="#fff0b8"
                        transform="translate(508 454) scale(1.4)"
                    />
                </g>
                {glow(150, 540, 90, "fire")}
                <RocketLorry
                    x={262}
                    y={588}
                    scale={1.05}
                    color={color}
                    rim={light}
                />
            </>
        ),
        capital: () => (
            <>
                <Searchlight x={210} to={330} />
                <Searchlight x={590} to={470} />
                <CommandPost x={400} y={548} rim={light} />
                <circle cx="400" cy="420" r="150" fill={url("glow")} />
                <Flag x={400} y={412} scale={1.15} color={color} />
                {[190, 250, 316].map((x) => (
                    <Soldier
                        key={x}
                        x={x}
                        y={590}
                        scale={0.95}
                        color={color}
                        rim={light}
                        cheer
                    />
                ))}
                {[484, 550, 610].map((x) => (
                    <Soldier
                        key={x}
                        x={x}
                        y={590}
                        scale={0.95}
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
                    {[
                        [330, 176, 0.72],
                        [470, 126, 0.56],
                        [210, 116, 0.5],
                    ].map(([x, y, s]) => (
                        <Fighter
                            key={x}
                            x={x}
                            y={y}
                            scale={s}
                            color={color}
                            rim={light}
                        />
                    ))}
                </g>
                <Dove x={268} y={290} scale={0.9} />
                <Dove x={516} y={262} scale={0.75} flip />
                <Dove x={420} y={330} scale={0.6} />
                <Flag x={236} y={560} scale={1.4} color={color} />
                <Flag x={560} y={560} scale={1.4} color={color} />
                <Tank x={392} y={578} color={color} rim={light} />
                <Soldier
                    x={392}
                    y={484}
                    scale={0.72}
                    color={color}
                    rim={light}
                    cheer
                />
                {[110, 176, 268, 528, 624, 690].map((x) => (
                    <Soldier
                        key={x}
                        x={x}
                        y={592}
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
                {smoke(390, 480, 1.35)}
                {smoke(690, 470, 1.1)}
                {/* a splintered tree */}
                <path
                    d="M566 580 572 470 556 430 578 452 584 398 592 446 612 420 598 474 602 580Z"
                    fill={INK}
                />
                <Tank
                    x={376}
                    y={578}
                    scale={1.15}
                    color={color}
                    rim={light}
                    wrecked
                />
                <Hedgehog x={196} y={582} />
                <Hedgehog x={684} y={586} />
                {/* a lost helmet */}
                <g transform="translate(520 592) rotate(-14)">
                    <path
                        d="M-26 0C-28-32 26-32 26-2L32 3H-28Z"
                        fill={IRON}
                        stroke={light}
                        strokeWidth="1.8"
                    />
                    <path d="M-26-6C-10-12 10-12 26-8V-3H-26Z" fill={color} />
                </g>
                <path
                    className="scene-rain"
                    d={RAIN}
                    stroke="#b8c6d6"
                    strokeWidth="1.2"
                    opacity="0.4"
                />
            </>
        ),
    }),
};

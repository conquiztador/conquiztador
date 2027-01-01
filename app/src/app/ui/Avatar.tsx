import type { ReactNode } from "react";
import { AvatarId, AVATARS } from "@conquiztador/core";

import "./Avatar.css";

const SKIN = "#f0c8a0";
const TAN = "#d9a273";
const STEEL = "#b9c3d1";
const GOLD = "#f0b93a";

/** Shoulders, neck and a face on a 64×64 grid; hats and beards go on top. */
function Bust({
    coat,
    skin = SKIN,
    behind,
    children,
}: {
    coat: string;
    skin?: string;
    /** Drawn behind the head, e.g. long hair. */
    behind?: ReactNode;
    children: ReactNode;
}) {
    return (
        <>
            {behind}
            <path d="M6 66c0-14 11-20 26-20s26 6 26 20z" fill={coat} />
            <path d="M26 38h12v9c-3 4-9 4-12 0z" fill={skin} />
            <path d="M26 41c4 3 8 3 12 0v3c-4 3-8 3-12 0z" opacity=".15" />
            <ellipse cx="32" cy="31" rx="11.5" ry="13" fill={skin} />
            <g fill="#22262e">
                <circle cx="27.5" cy="31" r="1.6" />
                <circle cx="36.5" cy="31" r="1.6" />
            </g>
            {children}
        </>
    );
}

const Crown = () => (
    <>
        <path d="M19 22L17 8l8 6 7-9 7 9 8-6-2 14z" fill={GOLD} />
        <path d="M19 22h26v-4H18.500z" fill="#c98f1d" />
        <circle cx="32" cy="15" r="2.3" fill="#c9353d" />
    </>
);

const Moustache = ({ color }: { color: string }) => (
    <path
        d="M32 36c-3-2-7-1-9 3 4 1 7 0 9-1 2 1 5 2 9 1-2-4-6-5-9-3z"
        fill={color}
    />
);

/** Background and drawing of every avatar (`AVATARS` in core). */
const PICTURES: Record<AvatarId, { background: string; picture: ReactNode }> = {
    knight: {
        background: "#3f6fb5",
        picture: (
            <>
                <path
                    d="M32 14C34 3 46 0 54 8c-7-1-10 3-12 10z"
                    fill="#dc4450"
                />
                <path d="M6 66c0-14 11-20 26-20s26 6 26 20z" fill="#8e9bad" />
                <path
                    d="M18 30c0-12 6-18 14-18s14 6 14 18v11c0 6-7 10-14 10s-14-4-14-10z"
                    fill={STEEL}
                />
                <path
                    d="M32 12c8 0 14 6 14 18v11c0 6-7 10-14 10z"
                    fill="#98a5b8"
                />
                <path d="M18 27l14 3 14-3v5l-14 3-14-3z" fill="#1f2733" />
                <path
                    d="M32 35v14M25 39v5M39 39v5"
                    stroke="#1f2733"
                    strokeWidth="2"
                    strokeLinecap="round"
                />
            </>
        ),
    },
    king: {
        background: "#8a2f4b",
        picture: (
            <Bust coat="#f4efe3">
                <path
                    d="M20 30c0 16 5 21 12 21s12-5 12-21c-2 5-5 5-12 5s-10 0-12-5z"
                    fill="#8b5a33"
                />
                <path
                    d="M28 40c2 1.5 6 1.5 8 0"
                    stroke="#5f3a1d"
                    strokeWidth="2"
                    fill="none"
                    strokeLinecap="round"
                />
                <path
                    d="M12 58l3 3M24 56l2 4M40 56l-2 4M52 58l-3 3"
                    stroke="#22262e"
                    strokeWidth="2"
                    strokeLinecap="round"
                />
                <Crown />
            </Bust>
        ),
    },
    queen: {
        background: "#6d4fa3",
        picture: (
            <Bust
                coat="#c9353d"
                behind={
                    <path
                        d="M16 54c-3-12-2-36 16-36s19 24 16 36z"
                        fill="#7a3f1d"
                    />
                }
            >
                <path
                    d="M20 32c-1-9 4-14 12-14s13 5 12 14c-3-6-7-8-12-8s-9 2-12 8z"
                    fill="#7a3f1d"
                />
                <path
                    d="M29 38.500c2 1.5 4 1.5 6 0"
                    stroke="#b3323c"
                    strokeWidth="2.2"
                    fill="none"
                    strokeLinecap="round"
                />
                <path
                    d="M22 49c5 6 15 6 20 0"
                    stroke={GOLD}
                    strokeWidth="2.5"
                    fill="none"
                />
                <circle cx="32" cy="54" r="2.5" fill={GOLD} />
                <g transform="translate(9.6 4) scale(.7)">
                    <Crown />
                </g>
            </Bust>
        ),
    },
    hoplite: {
        background: "#2f8f9d",
        picture: (
            <Bust coat="#b4452a" skin={TAN}>
                <path
                    d="M12 30C10 8 24 1 34 2c14 1 20 12 18 26-3-9-8-14-20-14-10 0-17 6-20 16z"
                    fill="#dc4450"
                />
                <path
                    d="M18 32c0-13 6-19 14-19s14 6 14 19v10c0 5-4 8-8 9V34c3 0 6-1 6-4-4-2-8-1-10 1v9h-4v-9c-2-2-6-3-10-1 0 3 3 4 6 4v17c-4-1-8-4-8-9z"
                    fill="#c98b3c"
                />
                <path
                    d="M32 13c8 0 14 6 14 19v10c0 5-4 8-8 9V34c3 0 6-1 6-4-4-2-8-1-10 1v9h-2z"
                    fill="#a86f28"
                />
            </Bust>
        ),
    },
    centurion: {
        background: "#c8742c",
        picture: (
            <Bust coat="#9c2f2a" skin={TAN}>
                <path
                    d="M9 20C10 5 22 2 32 2s22 3 23 18c-6-6-14-8-23-8S15 14 9 20z"
                    fill="#dc4450"
                />
                <path
                    d="M18 29c0-12 6-18 14-18s14 6 14 18l-3-3H21z"
                    fill={STEEL}
                />
                <path d="M16 25h32v4H16z" fill="#8e9bad" />
                <path
                    d="M19 29h5c0 6 1 11 4 15-6 0-9-6-9-15zM45 29h-5c0 6-1 11-4 15 6 0 9-6 9-15z"
                    fill={STEEL}
                />
                <path
                    d="M30 39h4"
                    stroke="#8a5432"
                    strokeWidth="2"
                    strokeLinecap="round"
                />
            </Bust>
        ),
    },
    khan: {
        background: "#3d7a4a",
        picture: (
            <Bust coat="#8a5a2b" skin={TAN}>
                <path d="M23 20L32 3l9 17z" fill="#b4452a" />
                <circle cx="32" cy="4" r="2.5" fill={GOLD} />
                <rect
                    x="16"
                    y="17"
                    width="32"
                    height="10"
                    rx="5"
                    fill="#5a3a20"
                />
                <path
                    d="M19 24v10M45 24v10"
                    stroke="#5a3a20"
                    strokeWidth="4"
                    strokeLinecap="round"
                />
                <path
                    d="M32 36c-4-1-7 0-8 8M32 36c4-1 7 0 8 8"
                    stroke="#22262e"
                    strokeWidth="2.2"
                    fill="none"
                    strokeLinecap="round"
                />
                <path d="M29 42h6l-3 9z" fill="#22262e" />
                <path
                    d="M14 51c10 4 26 4 36 0l2 6c-12 5-28 5-40 0z"
                    fill="#5a3a20"
                />
            </Bust>
        ),
    },
    grenadier: {
        background: "#b9c7d8",
        picture: (
            <Bust coat="#2b4f9e">
                <path
                    d="M15 66l14-20h6L21 66zM49 66L35 46h-6l14 20z"
                    fill="#fff"
                />
                <path
                    d="M18 27C14 8 22 1 32 1s18 7 14 26c-8-3-20-3-28 0z"
                    fill="#26221f"
                />
                <path
                    d="M25 25l1-11 6-4 6 4 1 11c-5-1.5-9-1.5-14 0z"
                    fill={GOLD}
                />
                <path d="M46 20l4-14c3 4 3 10-1 16z" fill="#dc4450" />
                <Moustache color="#5f3a1d" />
            </Bust>
        ),
    },
    admiral: {
        background: "#d8a23a",
        picture: (
            <Bust
                coat="#1f2f57"
                behind={<path d="M19 42V26h26v16z" fill="#e9e6df" />}
            >
                <path
                    d="M7 24C14 6 24 3 32 3s18 3 25 21c-8 1-15-2-25-2S15 25 7 24z"
                    fill="#1f2638"
                />
                <path
                    d="M7 24C14 6 24 3 32 3s18 3 25 21"
                    stroke={GOLD}
                    strokeWidth="2"
                    fill="none"
                />
                <circle cx="32" cy="13" r="4" fill="#dc4450" />
                <circle cx="32" cy="13" r="1.8" fill="#fff" />
                <path d="M26 45l6 9 6-9z" fill="#fff" />
                <path
                    d="M7 58c3-5 7-7 12-8l1 5c-5 1-8 3-10 6zM57 58c-3-5-7-7-12-8l-1 5c5 1 8 3 10 6z"
                    fill={GOLD}
                />
                <path
                    d="M29 39h6"
                    stroke="#a4623c"
                    strokeWidth="2"
                    strokeLinecap="round"
                />
            </Bust>
        ),
    },
    pilot: {
        background: "#6fb1de",
        picture: (
            <Bust coat="#6b4526">
                <path
                    d="M19 42c-4-22 3-31 13-31s17 9 13 31c-3-2-3-8-3-14-5-3-15-3-20 0 0 6 0 12-3 14z"
                    fill="#7d4f29"
                />
                <rect x="18" y="16" width="28" height="4" fill="#3b2513" />
                <g fill="#cfeaf7" stroke="#3b2513" strokeWidth="2.5">
                    <circle cx="26" cy="19" r="5.5" />
                    <circle cx="38" cy="19" r="5.5" />
                </g>
                <path
                    d="M20 46c7 5 17 5 24 0l3 6c-9 6-21 6-30 0z"
                    fill="#fff"
                />
                <path d="M36 53l10 2-3 11h-9z" fill="#e6e9ee" />
                <path
                    d="M28 38.500c2 2 6 2 8 0"
                    stroke="#a4623c"
                    strokeWidth="2"
                    fill="none"
                    strokeLinecap="round"
                />
            </Bust>
        ),
    },
    commando: {
        background: "#c9b25a",
        picture: (
            <Bust coat="#4d5b3a" skin={TAN}>
                <path
                    d="M17 24C15 12 26 7 36 8c11 1 17 7 15 11-2 3-8 2-12 3-7 1-14 1-22 2z"
                    fill="#3f6b3a"
                />
                <path
                    d="M18 23c9-3 19-3 27-2v4c-9-2-18-1-27 1z"
                    fill="#22301f"
                />
                <circle cx="25" cy="17" r="2.8" fill={GOLD} />
                <path
                    d="M21 34l7 2M43 34l-7 2"
                    stroke="#4d5b3a"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                />
                <path
                    d="M29 40h6"
                    stroke="#8a5432"
                    strokeWidth="2"
                    strokeLinecap="round"
                />
                <path
                    d="M14 54l8 4-3 8M50 53l-7 5 4 8"
                    stroke="#36412a"
                    strokeWidth="4"
                    fill="none"
                />
            </Bust>
        ),
    },
    lion: {
        background: "#1a7f4b",
        picture: (
            <>
                <path
                    d="M32 6l7 4 8-1 3 8 7 5-2 8 3 8-6 6-1 8-8 2-6 6-6-3-6 3-6-6-8-2-1-8-6-6 3-8-2-8 7-5 3-8 8 1z"
                    fill="#b5651d"
                />
                <circle cx="20" cy="20" r="5" fill="#e0a03c" />
                <circle cx="44" cy="20" r="5" fill="#e0a03c" />
                <path
                    d="M32 16c10 0 15 7 14 16-1 11-7 18-14 18s-13-7-14-18c-1-9 4-16 14-16z"
                    fill="#f0b94f"
                />
                <circle cx="26" cy="29" r="2" fill="#22262e" />
                <circle cx="38" cy="29" r="2" fill="#22262e" />
                <ellipse cx="32" cy="42" rx="8" ry="6" fill="#fbe7bd" />
                <path d="M28 35h8l-4 5z" fill="#5f3a1d" />
                <path
                    d="M32 40v2.500c-1.5 2.5-4 2.5-5 1M32 42.500c1.5 2.5 4 2.5 5 1"
                    stroke="#5f3a1d"
                    strokeWidth="1.6"
                    fill="none"
                    strokeLinecap="round"
                />
            </>
        ),
    },
    owl: {
        background: "#33415f",
        picture: (
            <>
                <path
                    d="M14 10c6 2 10 3 18 3s12-1 18-3c-1 5 2 10 2 22 0 20-8 34-20 34S12 52 12 32c0-12 3-17 2-22z"
                    fill="#8a5f3c"
                />
                <path
                    d="M32 40c8 0 12 5 12 13 0 7-5 13-12 13s-12-6-12-13c0-8 4-13 12-13z"
                    fill="#e3c9a0"
                />
                <path
                    d="M25 50l3 3 3-3M33 50l3 3 3-3M29 57l3 3 3-3"
                    stroke="#8a5f3c"
                    strokeWidth="1.8"
                    fill="none"
                    strokeLinecap="round"
                />
                <circle cx="23" cy="28" r="9" fill="#f4e6cb" />
                <circle cx="41" cy="28" r="9" fill="#f4e6cb" />
                <circle cx="23" cy="28" r="5.5" fill={GOLD} />
                <circle cx="41" cy="28" r="5.5" fill={GOLD} />
                <circle cx="23" cy="28" r="2.8" fill="#22262e" />
                <circle cx="41" cy="28" r="2.8" fill="#22262e" />
                <path d="M28.5 33h7L32 40z" fill="#d9822b" />
            </>
        ),
    },
};

/**
 * A player's picture: the avatar they chose, else the first letter of their
 * name. Decorative, since the name is always next to it.
 */
export function Avatar({ id, name }: { id: string; name: string }) {
    // Not every id is known: the server may be newer than this page.
    const chosen = (AVATARS as readonly string[]).includes(id)
        ? PICTURES[id as AvatarId]
        : null;
    return (
        <span
            className="avatar"
            style={chosen ? { background: chosen.background } : undefined}
            aria-hidden="true"
        >
            <svg viewBox="0 0 64 64">
                {chosen?.picture ?? (
                    <text
                        x="32"
                        y="43"
                        textAnchor="middle"
                        fontSize="32"
                        fill="currentColor"
                    >
                        {[...name][0]?.toUpperCase()}
                    </text>
                )}
            </svg>
        </span>
    );
}

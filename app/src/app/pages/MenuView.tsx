import { useEffect, useId, useState } from "react";
import { MAPS } from "@conquiztador/core";

import { sfx } from "app/audio/sfx";
import { HISTORIC_ERAS, MapEra } from "app/era";
import { PLAYER_COLORS } from "app/game/ui";
import { useMessages } from "app/i18n";
import { prefersCalm } from "app/ui/motion";
import { createStore, css } from "app/ui/store";
import "./MenuView.css";

export interface MenuViewState {
    visible: boolean;
    /** Payload: the mode to set up. */
    onNewGame: (era: MapEra) => void;
    onMultiplayer: () => void;
}

export const menuStore = createStore<MenuViewState>({
    visible: false,
    onNewGame: () => undefined,
    onMultiplayer: () => undefined,
});

const { graph: BULGARIA, shapes, size } = MAPS.bulgaria;

/** Provinces coloured in the menu picture at first, by player colour. */
const CONQUERED: string[][] = [
    ["vidin", "montana", "vratsa", "pleven"],
    ["haskovo", "kardzhali", "smolyan"],
    ["sofia-city", "sofia-province", "pernik", "kyustendil"],
    ["varna", "dobrich", "shumen", "burgas"],
];
const CONQUEST_MS = 1300;

type Owners = Record<string, number>;

const pick = <T,>(items: T[]) =>
    items[Math.floor(Math.random() * items.length)];

/** One player takes a province from a neighbour. */
function conquerOne(owners: Owners): Owners {
    const player = Math.floor(Math.random() * CONQUERED.length);
    const targets = Object.keys(owners)
        .filter((id) => owners[id] === player)
        .flatMap((id) => BULGARIA.regions[id].neighbors)
        .filter((id) => owners[id] !== player);
    // Nobody disappears: a player's last province is safe.
    const open = targets.filter(
        (id) =>
            owners[id] === undefined ||
            Object.values(owners).filter((o) => o === owners[id]).length > 1
    );
    return open.length ? { ...owners, [pick(open)]: player } : owners;
}

/** Bulgaria, quietly fought over in the background. */
function MapPicture() {
    const [owners, setOwners] = useState<Owners>(() =>
        Object.fromEntries(
            CONQUERED.flatMap((ids, player) => ids.map((id) => [id, player]))
        )
    );
    useEffect(() => {
        if (prefersCalm()) return;
        const timer = setInterval(() => setOwners(conquerOne), CONQUEST_MS);
        return () => clearInterval(timer);
    }, []);
    return (
        <svg
            className="menu-map"
            viewBox={`0 0 ${size.width} ${size.height}`}
            aria-hidden="true"
        >
            {Object.entries(shapes).map(([id, [points]]) => (
                <polygon
                    key={id}
                    points={points.join(" ")}
                    style={{
                        fill:
                            id in owners
                                ? css(PLAYER_COLORS[owners[id]])
                                : undefined,
                        // Provinces rise from west to east.
                        animationDelay: `${points[0]}ms`,
                    }}
                />
            ))}
        </svg>
    );
}

/** A big button with a few words about what it opens. */
function MenuButton({
    title,
    details,
    primary,
    onClick,
}: {
    title: string;
    details: string;
    primary?: boolean;
    onClick: () => void;
}) {
    const id = useId();
    return (
        <button
            className={`button menu-button${primary ? " primary" : ""}`}
            aria-label={title}
            aria-describedby={id}
            onClick={() => {
                sfx.click();
                onClick();
            }}
        >
            <b>{title}</b>
            <span id={id}>{details}</span>
        </button>
    );
}

export function MenuView() {
    const { visible, onNewGame, onMultiplayer } = menuStore.use();
    const { menu: m, modes } = useMessages();
    if (!visible) return null;

    return (
        <main className="menu">
            <MapPicture />
            <div className="menu-content">
                <h1>{m.title}</h1>
                <p>{m.tagline}</p>
                {(["modern", ...HISTORIC_ERAS] as const).map((era) => (
                    <MenuButton
                        key={era}
                        title={modes.titles[era]}
                        details={modes.short[era]}
                        primary={era === "modern"}
                        onClick={() => onNewGame(era)}
                    />
                ))}
                <MenuButton
                    title={m.multiplayer}
                    details={m.multiplayerDetails}
                    onClick={onMultiplayer}
                />
            </div>
        </main>
    );
}

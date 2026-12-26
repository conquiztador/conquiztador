import { useEffect, useState } from "react";
import {
    BULGARIA,
    BULGARIA_SHAPES,
    BULGARIA_SHAPE_SIZE,
} from "@conquiztador/core";

import { sfx } from "app/audio/sfx";
import { PLAYER_COLORS } from "app/game/ui";
import { useMessages } from "app/i18n";
import { prefersCalm } from "app/ui/motion";
import { createStore, css } from "app/ui/store";
import "./MenuView.css";

export interface MenuViewState {
    visible: boolean;
    onNewGame: () => void;
    onMultiplayer: () => void;
}

export const menuStore = createStore<MenuViewState>({
    visible: false,
    onNewGame: () => undefined,
    onMultiplayer: () => undefined,
});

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
            viewBox={`0 0 ${BULGARIA_SHAPE_SIZE.width} ${BULGARIA_SHAPE_SIZE.height}`}
            aria-hidden="true"
        >
            {Object.entries(BULGARIA_SHAPES).map(([id, points]) => (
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

export function MenuView() {
    const { visible, onNewGame, onMultiplayer } = menuStore.use();
    const m = useMessages().menu;
    if (!visible) return null;

    const click = (action: () => void) => () => {
        sfx.click();
        action();
    };
    return (
        <main className="menu">
            <MapPicture />
            <div className="menu-content">
                <h1>{m.title}</h1>
                <p>{m.tagline}</p>
                <button className="button primary" onClick={click(onNewGame)}>
                    {m.newGame}
                </button>
                <button className="button" onClick={click(onMultiplayer)}>
                    {m.multiplayer}
                </button>
            </div>
        </main>
    );
}

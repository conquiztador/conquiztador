import { BULGARIA_SHAPES, BULGARIA_SHAPE_SIZE } from "@conquiztador/core";

import { sfx } from "app/audio/sfx";
import { PLAYER_COLORS } from "app/game/ui";
import { useMessages } from "app/i18n";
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

/** Provinces coloured in the menu picture, by player colour. */
const CONQUERED: string[][] = [
    ["vidin", "montana", "vratsa", "pleven"],
    ["haskovo", "kardzhali", "smolyan"],
    ["sofia-city", "sofia-province", "pernik", "kyustendil"],
    ["varna", "dobrich", "shumen", "burgas"],
];

function MapPicture() {
    const colorOf = (id: string) => {
        const i = CONQUERED.findIndex((ids) => ids.includes(id));
        return i < 0 ? undefined : css(PLAYER_COLORS[i]);
    };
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
                    style={{ fill: colorOf(id) }}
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

import { useId } from "react";

import { sfx } from "app/audio/sfx";
import { HISTORIC_ERAS, MapEra } from "app/era";
import { useMessages } from "app/i18n";
import { MapPicture } from "app/ui/MapPicture";
import { createStore } from "app/ui/store";
import "./MenuView.css";

export interface MenuViewState {
    visible: boolean;
    /** Payload: the mode to set up. */
    onNewGame: (era: MapEra) => void;
    onMultiplayer: () => void;
    onPage: (page: "settings" | "leaderboard") => void;
    /** Back to the landing page. */
    onAbout: () => void;
}

export const menuStore = createStore<MenuViewState>({
    visible: false,
    onNewGame: () => undefined,
    onMultiplayer: () => undefined,
    onPage: () => undefined,
    onAbout: () => undefined,
});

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
    const {
        visible,
        onNewGame,
        onMultiplayer,
        onPage,
        onAbout,
    } = menuStore.use();
    const { menu: m, modes, leaderboard, profile } = useMessages();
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
                <div className="menu-links">
                    <button
                        className="link"
                        onClick={() => onPage("leaderboard")}
                    >
                        {leaderboard.title}
                    </button>
                    <button className="link" onClick={() => onPage("settings")}>
                        {profile.title}
                    </button>
                    <button className="link" onClick={onAbout}>
                        {m.about}
                    </button>
                </div>
            </div>
        </main>
    );
}

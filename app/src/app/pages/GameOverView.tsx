import { CSSProperties, useState } from "react";
import { MatchSnapshot, PlayerId, territoriesOf } from "@conquiztador/core";

import { sfx } from "app/audio/sfx";
import { playerColors } from "app/game/ui";
import { formatNumber, playerName, useMessages } from "app/i18n";
import { Icon } from "app/ui/Icon";
import { prefersCalm, useCountUp } from "app/ui/motion";
import { Scene } from "app/ui/Scene";
import { createStore, css } from "app/ui/store";
import "./GameOverView.css";

export interface GameOverViewState {
    visible: boolean;
    state: MatchSnapshot | null;
    you: PlayerId;
    /** Points you got for this match. */
    earned: number;
    /** Single-player: "again" means a new match, not the room. */
    solo: boolean;
    onMenu: () => void;
    onAgain: () => void;
}

export const gameOverStore = createStore<GameOverViewState>({
    visible: false,
    state: null,
    you: "",
    earned: 0,
    solo: true,
    onMenu: () => undefined,
    onAgain: () => undefined,
});

const CONFETTI = 60;

function Confetti() {
    // Random once per celebration, not on every render.
    const [pieces] = useState(() => {
        const palette = playerColors();
        return Array.from({ length: CONFETTI }, (_, i) => ({
            left: `${Math.random() * 100}%`,
            background: css(palette[i % palette.length]),
            animationDelay: `${Math.random() * 1.2}s`,
            animationDuration: `${2.2 + Math.random() * 1.8}s`,
            "--drift": `${Math.random() * 160 - 80}px`,
            "--spin": `${Math.random() * 1080 - 540}deg`,
        }));
    });
    return (
        <div className="confetti" aria-hidden="true">
            {pieces.map((style, i) => (
                <i key={i} style={style as CSSProperties} />
            ))}
        </div>
    );
}

function Points({ earned }: { earned: number }) {
    const m = useMessages().gameOver;
    return (
        <p className="game-over-points">
            {m.pointsEarned(formatNumber(useCountUp(earned, 1200)))}
        </p>
    );
}

/** Final standings and the points you earned. */
export function GameOverView() {
    const {
        visible,
        state,
        you,
        earned,
        solo,
        onMenu,
        onAgain,
    } = gameOverStore.use();
    const m = useMessages().gameOver;
    if (!visible) return null;

    const won = (id: PlayerId) => state.winners.includes(id);
    const winners = state.players.filter((p) => won(p.id));
    const title =
        winners.length > 1
            ? m.draw
            : won(you)
            ? m.victory
            : m.wins(winners[0] ? playerName(winners[0]) : m.nobody);
    const ranked = state.players
        .map((p, seat) => ({
            ...p,
            color: css(playerColors()[seat]),
            count: territoriesOf(state.territories, p.id).length,
        }))
        .sort((a, b) => b.count - a.count);

    const click = (action: () => void) => () => {
        sfx.click();
        action();
    };
    return (
        <main className="screen staged-screen">
            <Scene
                kind={won(you) ? "victory" : "defeat"}
                color={ranked.find((p) => p.id === you)?.color}
            />
            {won(you) && !prefersCalm() && <Confetti />}
            <div className="card game-over">
                <h1>{title}</h1>
                <Points earned={earned} />
                <ol className="game-over-list">
                    {ranked.map((p, i) => (
                        <li
                            key={p.id}
                            className={won(p.id) ? "winner" : ""}
                            style={{ animationDelay: `${150 + i * 110}ms` }}
                        >
                            <span
                                className="dot"
                                style={{ background: p.color }}
                            />
                            <span className="game-over-name">
                                {playerName(p)}
                            </span>
                            {won(p.id) && <Icon name="crown" />}
                            <span className="muted">
                                {p.eliminated
                                    ? m.eliminated
                                    : m.regions(p.count)}
                            </span>
                        </li>
                    ))}
                </ol>
                <div className="actions">
                    <button className="button" onClick={click(onMenu)}>
                        {m.mainMenu}
                    </button>
                    <button className="button primary" onClick={click(onAgain)}>
                        {solo ? m.playAgain : m.backToRoom}
                    </button>
                </div>
            </div>
        </main>
    );
}

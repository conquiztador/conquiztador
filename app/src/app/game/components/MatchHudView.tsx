import { useEffect, useState } from "react";

import { Messages, playerName, useMessages } from "app/i18n";
import { Avatar } from "app/ui/Avatar";
import { Icon } from "app/ui/Icon";
import { css } from "app/ui/store";

import { CAPITAL_HP, POWER_UP_KINDS } from "@conquiztador/core";

import { totalCharges } from "../powerUpRules";
import { bannerStore, HudPlayer, matchHud } from "./MatchHud";
import { HudPowerUps } from "./PowerUpBar";
import "./MatchHud.css";

/** Round, status message, standings and Quit, in real (unscaled) pixels. */
export function MatchHudView() {
    const {
        visible,
        round,
        rounds,
        message,
        deadline,
        players,
        layout,
        onQuit,
    } = matchHud.use();
    const m = useMessages();
    if (!visible) return null;

    const roundLabel = m.hud.round(Math.max(1, round), rounds);
    const quit = (
        <button className="hud-quit" onClick={onQuit}>
            {m.hud.quit}
        </button>
    );
    // The side column is too narrow to share its top row with the corner
    // controls, so there Quit moves to the bottom of the panel.
    const header = (
        <div className="hud-header">
            <span className="hud-round">{roundLabel}</span>
            {layout.kind === "top" && quit}
        </div>
    );
    const list = (
        <ul className="hud-players">
            {players.map((p) => (
                <Player key={p.id} player={p} />
            ))}
        </ul>
    );

    if (layout.kind === "side") {
        return (
            <aside className="hud hud-side" style={{ width: layout.width }}>
                {header}
                <Message text={message} deadline={deadline} />
                <HudPowerUps />
                {list}
                <div className="hud-footer">{quit}</div>
            </aside>
        );
    }
    return (
        <>
            <header
                className="hud hud-top"
                style={{ height: layout.barHeight }}
            >
                {header}
                <Message text={message} deadline={deadline} />
            </header>
            <section
                className="hud hud-bottom"
                style={{ top: layout.playersTop }}
            >
                <HudPowerUps />
                {list}
            </section>
        </>
    );
}

/** "Round 3", sweeping across the screen between rounds. */
export function RoundBanner() {
    const round = bannerStore.use();
    const { visible, rounds } = matchHud.use();
    const m = useMessages();
    if (round === null || !visible) return null;
    return (
        <div className="round-banner" aria-hidden="true">
            <span>{m.hud.round(round, rounds)}</span>
        </div>
    );
}

/** Status line, with the seconds left while it's your move. */
function Message({
    text,
    deadline,
}: {
    text: (m: Messages) => string;
    deadline: number | null;
}) {
    const m = useMessages();
    const [now, setNow] = useState(() => performance.now());
    useEffect(() => {
        if (deadline === null) return;
        const id = setInterval(() => setNow(performance.now()), 250);
        return () => clearInterval(id);
    }, [deadline]);
    const left =
        deadline === null
            ? null
            : Math.max(0, Math.ceil((deadline - now) / 1000));
    return (
        <div className={`hud-message${left !== null ? " yours" : ""}`}>
            <span className="hud-message-text">{text(m)}</span>
            {left !== null && (
                <span className={`hud-timer${left <= 5 ? " urgent" : ""}`}>
                    {m.status.secondsLeft(left)}
                </span>
            )}
        </div>
    );
}

function Player({ player: p }: { player: HudPlayer }) {
    const m = useMessages();
    return (
        <li
            className={`hud-player${p.active ? " active" : ""}${
                p.eliminated ? " eliminated" : ""
            }`}
        >
            <span className="dot" style={{ background: css(p.color) }} />
            <span className="hud-name">
                {p.avatar && (
                    <>
                        <Avatar id={p.avatar} name={p.name} />{" "}
                    </>
                )}
                {playerName(p)}
                {p.isBot && <Icon name="bot" />}
            </span>
            <span className="hud-stats">
                {p.eliminated ? (
                    <span>{m.hud.out}</span>
                ) : (
                    <>
                        <span title={m.hud.regions}>
                            <Icon name="region" />
                            <span key={p.regions} className="bump">
                                {p.regions}
                            </span>
                        </span>
                        {p.charges && (
                            <span
                                className="hud-charges"
                                title={`${
                                    m.hud.powerUps
                                }: ${POWER_UP_KINDS.map((k) =>
                                    m.powerUps.charges(
                                        m.powerUps.names[k],
                                        p.charges[k]
                                    )
                                ).join(", ")}`}
                            >
                                <Icon name="bolt" />
                                {totalCharges(p.charges)}
                            </span>
                        )}
                        <span
                            className="hud-hp"
                            role="img"
                            title={`${m.hud.shields}: ${p.capitalHp}`}
                            aria-label={`${m.hud.shields}: ${p.capitalHp}`}
                        >
                            {Array.from({ length: CAPITAL_HP }, (_, i) => (
                                <span
                                    key={i}
                                    className={i < p.capitalHp ? "" : "lost"}
                                >
                                    <Icon
                                        name="shield"
                                        filled={i < p.capitalHp}
                                    />
                                </span>
                            ))}
                        </span>
                    </>
                )}
            </span>
        </li>
    );
}

import { useEffect, useState } from "react";

import { formatNumber, useMessages } from "app/i18n";
import { gameClient } from "app/multiplayer/GameClient";
import {
    Board,
    BOARDS,
    fetchLeaderboard,
    Leaderboard,
    LoggedOutError,
    Period,
    PERIODS,
} from "app/services/AccountService";
import { Choice, Setting } from "app/settings/MatchSettingsFields";
import { Avatar } from "app/ui/Avatar";
import "./Account.css";

/** The best players of a period, by wins, points, capitals or answers. */
export function LeaderboardScreen() {
    const m = useMessages();
    const [board, setBoard] = useState<Board>("wins");
    const [period, setPeriod] = useState<Period>("week");
    const [attempt, setAttempt] = useState(0);
    /** null while loading. */
    const [result, setResult] = useState<Leaderboard | "failed" | null>(null);

    useEffect(() => {
        // Answers can arrive out of order when the choice changes quickly.
        let current = true;
        setResult(null);
        fetchLeaderboard(board, period).then(
            (leaderboard) => current && setResult(leaderboard),
            (e) => {
                if (!current) return;
                if (e instanceof LoggedOutError) gameClient.loginExpired();
                else {
                    console.error(e);
                    setResult("failed");
                }
            }
        );
        return () => {
            current = false;
        };
    }, [board, period, attempt]);

    return (
        <>
            <h2>{m.leaderboard.title}</h2>
            <div className="settings">
                <Setting label={m.leaderboard.board}>
                    <Choice<Board>
                        names
                        options={BOARDS.map((value) => ({
                            value,
                            label: m.leaderboard.boards[value],
                        }))}
                        value={board}
                        onChange={setBoard}
                    />
                </Setting>
                <Setting label={m.leaderboard.period}>
                    <Choice<Period>
                        names
                        options={PERIODS.map((value) => ({
                            value,
                            label: m.leaderboard.periods[value],
                        }))}
                        value={period}
                        onChange={setPeriod}
                    />
                </Setting>
            </div>
            <span className="hint">{m.leaderboard.onlyHumans}</span>
            <div className="standings" aria-live="polite">
                {result === null ? (
                    <p className="muted">{m.leaderboard.loading}</p>
                ) : result === "failed" ? (
                    <>
                        <p role="alert">{m.account.serverUnreachable}</p>
                        <button
                            className="button"
                            onClick={() => setAttempt((n) => n + 1)}
                        >
                            {m.leaderboard.retry}
                        </button>
                    </>
                ) : (
                    <Standings {...result} />
                )}
            </div>
        </>
    );
}

function Standings({ players, you }: Leaderboard) {
    const m = useMessages();
    if (!players.length) return <p className="muted">{m.leaderboard.none}</p>;
    const row = (place: number, score: number) => ({
        place: <span className="standing-place">{place}</span>,
        score: <b className="standing-score">{formatNumber(score)}</b>,
    });
    const listed = players.some((p) => p.you);
    return (
        <ol>
            {players.map((p, i) => {
                const { place, score } = row(p.place, p.score);
                return (
                    <li key={i} className={p.you ? "you" : ""}>
                        {place}
                        <Avatar id={p.avatar} name={p.display_name} />
                        <span className="standing-name">
                            {p.display_name}
                            {p.you && (
                                <span className="muted"> ({m.rooms.you})</span>
                            )}
                        </span>
                        {score}
                    </li>
                );
            })}
            {you && !listed && (
                <li className="you apart">
                    {row(you.place, you.score).place}
                    <span className="standing-name">{m.players.you}</span>
                    {row(you.place, you.score).score}
                </li>
            )}
        </ol>
    );
}

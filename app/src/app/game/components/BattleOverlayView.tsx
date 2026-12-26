import { useEffect, useState } from "react";

import { POINT_VALUES, Side } from "@conquiztador/core";
import { formatNumber, Messages, playerName, useMessages } from "app/i18n";
import { Icon } from "app/ui/Icon";
import { Scene } from "app/ui/Scene";
import { css } from "app/ui/store";

import {
    answerLimitMs,
    BattleInfo,
    BattleStep,
    battleStore,
    Combatant,
} from "./BattleOverlay";
import { BattlePowerUps } from "./PowerUpBar";
import "./BattleOverlay.css";

const SIDES: Side[] = ["attacker", "defender"];
const fmt = (n: number, options?: Intl.NumberFormatOptions) =>
    formatNumber(n, options);

/** A combatant's display name in the current language. */
const nameOf = (c: Combatant, m: Messages) =>
    c.id === null ? m.players.neutral : playerName({ id: c.id, name: c.name });

export function BattleOverlayView() {
    const { info, step, seq, onAnswer } = battleStore.use();
    if (!info) return null;

    const scene =
        step?.kind === "announce"
            ? step.scene
            : step?.kind === "header" && info.chainIndex === 1
            ? "versus"
            : null;
    return (
        <div className="battle-dim">
            <div
                className={`battle-box${scene ? " staged" : ""}`}
                key={info.targetId}
            >
                {scene && (
                    <Scene
                        key={scene}
                        kind={scene}
                        color={css(
                            scene === "defended"
                                ? info.defender.color
                                : info.attacker.color
                        )}
                        rival={css(info.defender.color)}
                    />
                )}
                <Header info={info} />
                <div className="battle-body" key={seq}>
                    <Step info={info} step={step} onAnswer={onAnswer} />
                </div>
            </div>
        </div>
    );
}

function Step(props: {
    info: BattleInfo;
    step: BattleStep;
    onAnswer: ((v: number) => void) | null;
}) {
    return <StepInner {...props} m={useMessages()} />;
}

function StepInner({
    info,
    step,
    onAnswer,
    m,
}: {
    info: BattleInfo;
    step: BattleStep;
    onAnswer: ((v: number) => void) | null;
    m: Messages;
}) {
    switch (step.kind) {
        case "header":
            return info.chainIndex === 1 ? <Clash info={info} /> : null;
        case "announce":
            return <div className="battle-announce">{step.text(m)}</div>;
        case "mcq":
            return <Mcq info={info} step={step} onAnswer={onAnswer} />;
        case "numeric":
            return <Numeric info={info} step={step} onAnswer={onAnswer} />;
        case "numericReveal":
            return <NumericReveal info={info} step={step} />;
    }
}

/** The two sides run into each other as the battle opens. */
function Clash({ info }: { info: BattleInfo }) {
    return (
        <div className="clash" aria-hidden="true">
            <Chip who={info.attacker} />
            <Icon name="swords" />
            <Chip who={info.defender} />
        </div>
    );
}

/** Points you just earned, floating up. */
function Earned({ points }: { points: number }) {
    return (
        <span className="earned" aria-hidden="true">
            +{points}
        </span>
    );
}

function Header({ info }: { info: BattleInfo }) {
    const m = useMessages();
    const {
        attacker,
        defender,
        targetId,
        isCapital,
        capitalHp,
        chainIndex,
        walled,
    } = info;
    let sub = m.battle.battleFor(m.regions[targetId]);
    if (isCapital)
        sub += `  ·  ${m.battle.capitalSiege(chainIndex, capitalHp)}`;
    if (walled) sub += `  ·  ${m.battle.walled}`;
    return (
        <header className="battle-header">
            <div className="battle-versus">
                <div className="battle-side">
                    <Chip who={attacker} />
                    <span>{nameOf(attacker, m)}</span>
                </div>
                <Icon name="swords" />
                <div className="battle-side">
                    <Chip who={defender} />
                    <span>{nameOf(defender, m)}</span>
                </div>
            </div>
            <div className={`battle-sub${isCapital ? " siege" : ""}`}>
                {sub}
            </div>
        </header>
    );
}

function Question({
    text,
    category,
    phase,
}: {
    text: string;
    category?: string;
    phase: string;
}) {
    return (
        <>
            <div className="battle-meta">
                {phase}
                {category ? `  ·  ${category}` : ""}
            </div>
            <div className="battle-question">{text}</div>
        </>
    );
}

type Of<K extends BattleStep["kind"]> = Extract<BattleStep, { kind: K }>;

function Mcq({
    info,
    step,
    onAnswer,
}: {
    info: BattleInfo;
    step: Of<"mcq">;
    onAnswer: ((v: number) => void) | null;
}) {
    const m = useMessages();
    const { question, picked, reveal, aids } = step;
    const pickable = (i: number) => !aids.removed?.includes(i);

    useEffect(() => {
        if (!onAnswer) return;
        const onKey = (e: KeyboardEvent) => {
            const n = Number(e.key);
            if (n >= 1 && n <= question.options.length && pickable(n - 1))
                onAnswer(n - 1);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onAnswer, question.options.length, aids.removed]);

    const chosenBy = (i: number) =>
        reveal ? SIDES.filter((s) => reveal.answers[s]?.optionIndex === i) : [];
    const youChose = (i: number) => chosenBy(i).some((s) => info[s].isHuman);

    return (
        <>
            {reveal ? (
                <div className="timer-track" />
            ) : (
                <TimerBar step={step} />
            )}
            <Question
                text={question.text}
                category={question.category}
                phase={m.battle.phaseMcq}
            />
            <div className="mcq-grid">
                {question.options.map((option, i) => {
                    let look = "";
                    if (reveal) {
                        if (i === reveal.correctIndex) look = " correct";
                        else if (chosenBy(i).length) look = " wrong";
                        else look = " dim";
                    } else if (picked === i) look = " picked";
                    else if (!onAnswer) look = " dim";
                    return (
                        <button
                            key={i}
                            className={`mcq-option${look}${
                                pickable(i) ? "" : " removed"
                            }`}
                            disabled={!onAnswer || !pickable(i)}
                            onClick={() => onAnswer?.(i)}
                        >
                            <span className="chips">
                                {chosenBy(i).map((s) => (
                                    <Chip key={s} who={info[s]} />
                                ))}
                            </span>
                            {youChose(i) && i === reveal.correctIndex && (
                                <Earned points={POINT_VALUES.correct_answer} />
                            )}
                            <span className="mcq-key">{i + 1}.</span> {option}
                        </button>
                    );
                })}
            </div>
            {!reveal && !step.spectating && (
                <BattlePowerUps
                    question="mcq"
                    answering={onAnswer !== null}
                    aids={aids}
                />
            )}
            {!reveal && <TimerStatus info={info} step={step} />}
            {reveal && (
                <div className="battle-status result">
                    {SIDES.map((s) => {
                        const idx = reveal.answers[s]?.optionIndex;
                        const result =
                            idx === null || idx === undefined
                                ? m.battle.noAnswer
                                : idx === reveal.correctIndex
                                ? m.battle.correct
                                : m.battle.wrong;
                        return `${nameOf(info[s], m)}: ${result}`;
                    }).join("    ·    ")}
                </div>
            )}
        </>
    );
}

const PAD_KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "OK"];
const MAX_DIGITS = 9;

/**
 * Tie-breaker answer entry. Uses an on-screen number pad and a plain display
 * (not an <input>) so phones never open the system keyboard over the
 * question. Physical keyboards still work: digits, Backspace and Enter.
 */
function Numeric({
    info,
    step,
    onAnswer,
}: {
    info: BattleInfo;
    step: Of<"numeric">;
    onAnswer: ((v: number) => void) | null;
}) {
    const m = useMessages();
    const [value, setValue] = useState("");

    const press = (key: string) => {
        if (!onAnswer) return;
        if (key === "OK" || key === "Enter") {
            if (value !== "") onAnswer(Number(value));
        } else if (key === "⌫" || key === "Backspace") {
            setValue((v) => v.slice(0, -1));
        } else if (/^[0-9]$/.test(key)) {
            setValue((v) =>
                v.length >= MAX_DIGITS ? v : v === "0" ? key : v + key
            );
        }
    };

    // Re-subscribe when value changes so Enter submits the latest value.
    useEffect(() => {
        if (!onAnswer) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            press(e.key);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    });

    const display = value ? fmt(Number(value)) : step.spectating ? "…" : "";

    return (
        <>
            <TimerBar step={step} />
            <Question
                text={step.question.text}
                category={step.question.category}
                phase={m.battle.phaseNumeric}
            />
            <div className="numeric-entry">
                <div className="numeric-side">
                    <div
                        className={`numeric-display${value ? "" : " empty"}${
                            step.submitted ? " submitted" : ""
                        }`}
                        aria-live="polite"
                    >
                        {display || m.battle.yourAnswer}
                    </div>
                    {step.submitted && (
                        <div className="numeric-locked">
                            {m.battle.lockedIn}
                        </div>
                    )}
                    {step.aids.range && (
                        <div className="range-hint">
                            {m.powerUps.between(
                                fmt(step.aids.range.min),
                                fmt(step.aids.range.max)
                            )}
                        </div>
                    )}
                    {!step.spectating && (
                        <BattlePowerUps
                            question="numeric"
                            answering={onAnswer !== null}
                            aids={step.aids}
                        />
                    )}
                </div>
                <div className="numeric-pad">
                    {PAD_KEYS.map((k) => (
                        <button
                            key={k}
                            className={`numeric-key${
                                k === "OK" ? " numeric-submit" : ""
                            }`}
                            disabled={!onAnswer || (k === "OK" && !value)}
                            onClick={() => press(k)}
                            aria-label={
                                k === "⌫"
                                    ? m.battle.delete
                                    : k === "OK"
                                    ? m.battle.submit
                                    : k
                            }
                        >
                            {k === "⌫" ? <Icon name="backspace" /> : k}
                        </button>
                    ))}
                </div>
            </div>
            <TimerStatus info={info} step={step} />
        </>
    );
}

function NumericReveal({
    info,
    step,
}: {
    info: BattleInfo;
    step: Of<"numericReveal">;
}) {
    const m = useMessages();
    const { correctValue, answers, winner } = step;
    return (
        <>
            <div className="numeric-correct">
                {m.battle.correctAnswer(fmt(correctValue))}
            </div>
            {SIDES.map((side) => {
                const who = info[side];
                const a = answers[side];
                const has = a && typeof a.value === "number";
                return (
                    <div
                        key={side}
                        className={`numeric-row${
                            side === winner ? " winner" : ""
                        }`}
                    >
                        <Chip who={who} />
                        <div className="numeric-row-text">
                            <div>{nameOf(who, m)}</div>
                            <div className="muted">
                                {has
                                    ? m.battle.answerDetail(
                                          fmt(a.value),
                                          fmt(Math.abs(a.value - correctValue)),
                                          fmt(a.responseTimeMs / 1000, {
                                              minimumFractionDigits: 1,
                                              maximumFractionDigits: 1,
                                          })
                                      )
                                    : m.battle.noAnswer}
                            </div>
                        </div>
                        {side === winner && (
                            <div className="numeric-win">
                                {m.battle.wins}
                                {who.isHuman && (
                                    <Earned
                                        points={POINT_VALUES.tiebreaker_win}
                                    />
                                )}
                            </div>
                        )}
                    </div>
                );
            })}
        </>
    );
}

type Running = Of<"mcq"> | Of<"numeric">;

/** Countdown bar, re-rendered every frame. */
function TimerBar({ step }: { step: Running }) {
    const limit = answerLimitMs(step);
    const left = Math.max(0, 1 - useElapsed(step.startedAt) / limit);
    return (
        <div className="timer-track">
            <div
                className={`timer-bar${left > 0.33 ? "" : " urgent"}`}
                style={{ width: `${left * 100}%` }}
            />
        </div>
    );
}

/** Seconds left and what the opponent is doing. */
function TimerStatus({ info, step }: { info: BattleInfo; step: Running }) {
    const m = useMessages();
    const elapsed = useElapsed(step.startedAt);
    const secs = Math.ceil((answerLimitMs(step) - elapsed) / 1000);
    const opponentDone =
        step.opponentResponseMs !== null && elapsed >= step.opponentResponseMs;
    return (
        <div
            className={`battle-status${
                !step.spectating && secs <= 5 ? " hurry" : ""
            }`}
        >
            {step.spectating
                ? m.battle.bothAnswering(
                      nameOf(info.attacker, m),
                      nameOf(info.defender, m)
                  )
                : m.battle.timeLeft(Math.max(0, secs), opponentDone)}
        </div>
    );
}

function useElapsed(since: number): number {
    const [now, setNow] = useState(() => performance.now());
    useEffect(() => {
        let id = requestAnimationFrame(function tick(t) {
            setNow(t);
            id = requestAnimationFrame(tick);
        });
        return () => cancelAnimationFrame(id);
    }, []);
    return now - since;
}

function Chip({ who }: { who: Combatant }) {
    const m = useMessages();
    return (
        <span className="chip" style={{ background: css(who.color) }}>
            {nameOf(who, m)[0].toUpperCase()}
        </span>
    );
}

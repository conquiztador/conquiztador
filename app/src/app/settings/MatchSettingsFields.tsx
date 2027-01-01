import { ReactNode, useEffect, useState } from "react";
import {
    MapEra,
    MapId,
    MAPS,
    mapsOf,
    POWER_UP_KINDS,
    POWER_UP_MODES,
    PowerUpMode,
    PowerUpSettings,
    QUESTION_CATEGORIES,
    QuestionCategory,
    ROOM_ROUNDS,
    ROUNDS_MAX,
    ROUNDS_MIN,
} from "@conquiztador/core";

import { HISTORIC_ERAS } from "app/era";
import { useMessages } from "app/i18n";
import { Icon } from "app/ui/Icon";
import {
    isPresetRounds,
    parseRounds,
    powerUpProblem,
    toggleKind,
    withMode,
} from "./matchSettings";
import "./MatchSettings.css";

/**
 * Settings rows shared by the single-player lobby and room settings. Each
 * goes inside a `.settings` stack. Without
 * `onChange` they're read-only (room members who aren't the host).
 */

/** A labelled settings row. */
export function Setting({
    label,
    children,
}: {
    label: string;
    children: ReactNode;
}) {
    return (
        <div className="setting" role="group" aria-label={label}>
            <span className="setting-label" aria-hidden="true">
                {label}
            </span>
            {children}
        </div>
    );
}

export function Choice<T extends string | number>({
    options,
    value,
    names,
    onChange,
}: {
    options: { value: T; label: string }[];
    value: T;
    /** The labels are long names: two in a row on phones. */
    names?: boolean;
    /** Omit for read-only. */
    onChange?: (value: T) => void;
}) {
    return (
        <div className={names ? "choice names" : "choice"}>
            {options.map((o) => (
                <button
                    type="button"
                    key={String(o.value)}
                    className={o.value === value ? "selected" : ""}
                    aria-pressed={o.value === value}
                    disabled={!onChange}
                    onClick={() => onChange?.(o.value)}
                >
                    {o.label}
                </button>
            ))}
        </div>
    );
}

/** Which map of an era to play, with a few words about it. */
export function MapField({
    era,
    map,
    onChange,
}: {
    era: MapEra;
    map: MapId;
    onChange?: (map: MapId) => void;
}) {
    const m = useMessages();
    const regions = Object.keys(MAPS[map].graph.regions).length;
    return (
        <Setting label={m.modes.map}>
            <Choice<MapId>
                names
                options={mapsOf(era).map((id) => ({
                    value: id,
                    label: m.modes.maps[id],
                }))}
                value={map}
                onChange={onChange}
            />
            <span className="hint">{m.modes.mapDetails[map](regions)}</span>
        </Setting>
    );
}

/** Which questions are asked. */
export function CategoryField({
    category,
    onChange,
}: {
    category: QuestionCategory;
    onChange?: (category: QuestionCategory) => void;
}) {
    const m = useMessages();
    return (
        <Setting label={m.settings.category}>
            <Choice<QuestionCategory>
                names
                options={QUESTION_CATEGORIES.map((c) => ({
                    value: c,
                    label: m.settings.categories[c],
                }))}
                value={category}
                onChange={onChange}
            />
        </Setting>
    );
}

/** Whether unowned regions fight back. */
export function NeutralForcesField({
    neutralForces,
    onChange,
}: {
    neutralForces: boolean;
    onChange?: (neutralForces: boolean) => void;
}) {
    const m = useMessages();
    return (
        <Setting label={m.settings.neutralForces}>
            <Choice<"on" | "off">
                options={[
                    { value: "on", label: m.settings.on },
                    { value: "off", label: m.settings.off },
                ]}
                value={neutralForces ? "on" : "off"}
                onChange={onChange && ((v) => onChange(v === "on"))}
            />
            <span className="hint">
                {neutralForces ? m.settings.neutralsOn : m.settings.neutralsOff}
            </span>
        </Setting>
    );
}

/** Classic or a historic era, with what that means, then the map. */
export function ModeFields({
    map,
    onChange,
}: {
    map: MapId;
    onChange?: (map: MapId) => void;
}) {
    const m = useMessages();
    const { era } = MAPS[map];
    return (
        <>
            <Setting label={m.modes.mode}>
                <Choice<MapEra>
                    names
                    options={(["modern", ...HISTORIC_ERAS] as const).map(
                        (e) => ({
                            value: e,
                            label: m.modes.names[e],
                        })
                    )}
                    value={era}
                    onChange={
                        onChange &&
                        ((next) => next !== era && onChange(mapsOf(next)[0]))
                    }
                />
                <span className="hint">{m.modes.details[era]}</span>
            </Setting>
            {mapsOf(era).length > 1 && (
                <MapField era={era} map={map} onChange={onChange} />
            )}
        </>
    );
}

/** Rounds: the presets, or any whole number in range. */
export function RoundsField({
    rounds,
    onChange,
    onValidChange,
}: {
    rounds: number;
    onChange?: (rounds: number) => void;
    /** Told whether the typed number is usable (to block submitting). */
    onValidChange?: (valid: boolean) => void;
}) {
    const m = useMessages();
    const presetLabels = [m.lobby.short, m.lobby.standard, m.lobby.long];
    const [text, setText] = useState(String(rounds));
    // Follow changes from outside (presets, the host's edits) unless the
    // field already says the same number.
    useEffect(() => {
        setText((t) => (parseRounds(t) === rounds ? t : String(rounds)));
    }, [rounds]);
    const valid = parseRounds(text) !== null;
    useEffect(() => onValidChange?.(valid), [valid, onValidChange]);

    const choose = (n: number) => {
        setText(String(n));
        onChange?.(n);
    };
    return (
        <div className="rounds">
            <Choice<number>
                options={ROOM_ROUNDS.map((n, i) => ({
                    value: n,
                    label: presetLabels[i](n),
                }))}
                value={valid && isPresetRounds(rounds) ? rounds : -1}
                onChange={onChange && choose}
            />
            <label
                className={`rounds-custom${
                    valid && !isPresetRounds(rounds) ? " selected" : ""
                }`}
            >
                <span>{m.settings.custom}</span>
                <input
                    type="number"
                    inputMode="numeric"
                    min={ROUNDS_MIN}
                    max={ROUNDS_MAX}
                    step={1}
                    value={text}
                    disabled={!onChange}
                    aria-invalid={!valid}
                    onChange={(e) => {
                        setText(e.target.value);
                        const n = parseRounds(e.target.value);
                        if (n !== null && n !== rounds) onChange?.(n);
                    }}
                    onBlur={() => !valid && setText(String(rounds))}
                />
            </label>
            {!valid && (
                <span className="field-error">
                    {m.settings.roundsRange(ROUNDS_MIN, ROUNDS_MAX)}
                </span>
            )}
        </div>
    );
}

/**
 * Power-up supply mode (with a hint) and the kinds in play, folded away
 * behind a one-line summary.
 */
export function PowerUpFields({
    settings,
    onChange,
}: {
    settings: PowerUpSettings;
    onChange?: (settings: PowerUpSettings) => void;
}) {
    const m = useMessages();
    const off = settings.mode === "none";
    const problem = powerUpProblem(settings);
    return (
        <details className="fold">
            <summary>
                <span>{m.settings.powerUps}</span>
                <span className="muted">{m.powerUps.modes[settings.mode]}</span>
                <Icon name="chevron" />
            </summary>
            <div className="fold-body">
                <select
                    aria-label={m.settings.powerUps}
                    value={settings.mode}
                    disabled={!onChange}
                    onChange={(e) =>
                        onChange?.(
                            withMode(settings, e.target.value as PowerUpMode)
                        )
                    }
                >
                    {POWER_UP_MODES.map((mode) => (
                        <option key={mode} value={mode}>
                            {m.powerUps.modes[mode]}
                        </option>
                    ))}
                </select>
                <span className="hint">
                    {m.powerUps.modeHints[settings.mode]}
                </span>
                {!off && (
                    <div
                        className="kinds"
                        role="group"
                        aria-label={m.settings.powerUpKinds}
                    >
                        {POWER_UP_KINDS.map((kind) => (
                            <label key={kind} className="kind">
                                <Icon name={kind} />
                                <span className="kind-text">
                                    <b>{m.powerUps.names[kind]}</b>
                                    <span className="hint">
                                        {m.powerUps.descriptions[kind]}
                                    </span>
                                </span>
                                <input
                                    type="checkbox"
                                    checked={settings.kinds.includes(kind)}
                                    // At least one kind stays in play.
                                    disabled={
                                        !onChange ||
                                        (settings.kinds.length === 1 &&
                                            settings.kinds[0] === kind)
                                    }
                                    onChange={() =>
                                        onChange?.(toggleKind(settings, kind))
                                    }
                                />
                            </label>
                        ))}
                        {problem && (
                            <span className="field-error">
                                {m.settings.needKind}
                            </span>
                        )}
                    </div>
                )}
            </div>
        </details>
    );
}

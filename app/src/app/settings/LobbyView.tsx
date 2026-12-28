import { FormEvent, useState } from "react";
import { Difficulty, MapEra } from "@conquiztador/core";

import { useMessages } from "app/i18n";
import { createStore } from "app/ui/store";
import { LobbySettings, powerUpProblem, sanitizeLobby } from "./matchSettings";
import {
    CategoryField,
    Choice,
    MapField,
    NeutralForcesField,
    PowerUpFields,
    RoundsField,
    Setting,
} from "./MatchSettingsFields";

const STORAGE_KEY = "conquiztador.lobby";

/** Last used lobby settings (tolerates old or broken stored values). */
export function loadLobbySettings(): LobbySettings {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return sanitizeLobby(raw ? JSON.parse(raw) : null);
    } catch {
        return sanitizeLobby(null);
    }
}

function saveLobbySettings(settings: LobbySettings) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
        // Not remembered this time.
    }
}

export interface LobbyViewState {
    visible: boolean;
    /** The mode being set up. */
    era: MapEra;
    onStart: (settings: LobbySettings) => void;
    onBack: () => void;
}

export const lobbyStore = createStore<LobbyViewState>({
    visible: false,
    era: "modern",
    onStart: () => undefined,
    onBack: () => undefined,
});

/** Single-player match setup: opponents, difficulty, length, power-ups. */
export function LobbyView() {
    const { visible, era } = lobbyStore.use();
    if (!visible) return null;
    return <LobbyForm era={era} />;
}

function LobbyForm({ era }: { era: MapEra }) {
    const m = useMessages();
    const [settings, setSettings] = useState(loadLobbySettings);
    const [roundsValid, setRoundsValid] = useState(true);
    const update = (patch: Partial<LobbySettings>) => {
        const next = { ...settings, ...patch };
        setSettings(next);
        saveLobbySettings(next);
    };
    const canStart = roundsValid && powerUpProblem(settings.powerUps) === null;

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (!canStart) return;
        saveLobbySettings(settings);
        lobbyStore.get().onStart(settings);
    };

    return (
        <div className="screen">
            <form className="card" onSubmit={submit}>
                <h2>
                    {era === "modern" ? m.lobby.title : m.modes.titles[era]}
                </h2>
                {era !== "modern" && (
                    <p className="lobby-intro">{m.modes.details[era]}</p>
                )}
                <div className="settings">
                    {era !== "modern" && (
                        <MapField
                            era={era}
                            map={settings.maps[era]}
                            onChange={(map) =>
                                update({
                                    maps: { ...settings.maps, [era]: map },
                                })
                            }
                        />
                    )}
                    <CategoryField
                        category={settings.category}
                        onChange={(category) => update({ category })}
                    />
                    <Setting label={m.lobby.opponents}>
                        <Choice<number>
                            options={[1, 2, 3, 4].map((n) => ({
                                value: n,
                                label: `${n}`,
                            }))}
                            value={settings.opponents}
                            onChange={(opponents) => update({ opponents })}
                        />
                    </Setting>
                    <Setting label={m.lobby.difficulty}>
                        <Choice<Difficulty>
                            options={[
                                { value: Difficulty.Easy, label: m.lobby.easy },
                                {
                                    value: Difficulty.Medium,
                                    label: m.lobby.medium,
                                },
                                { value: Difficulty.Hard, label: m.lobby.hard },
                            ]}
                            value={settings.difficulty}
                            onChange={(difficulty) => update({ difficulty })}
                        />
                    </Setting>
                    <Setting label={m.lobby.rounds}>
                        <RoundsField
                            rounds={settings.rounds}
                            onChange={(rounds) => update({ rounds })}
                            onValidChange={setRoundsValid}
                        />
                    </Setting>
                    <Setting label={m.lobby.startingCapital}>
                        <Choice<LobbySettings["placement"]>
                            options={[
                                { value: "draft", label: m.lobby.choose },
                                { value: "random", label: m.lobby.random },
                            ]}
                            value={settings.placement}
                            onChange={(placement) => update({ placement })}
                        />
                    </Setting>
                    <NeutralForcesField
                        neutralForces={settings.neutralForces}
                        onChange={(neutralForces) => update({ neutralForces })}
                    />
                    <PowerUpFields
                        settings={settings.powerUps}
                        onChange={(powerUps) => update({ powerUps })}
                    />
                </div>
                <div className="actions">
                    <button
                        type="button"
                        className="button"
                        onClick={() => lobbyStore.get().onBack()}
                    >
                        {m.lobby.back}
                    </button>
                    <button
                        type="submit"
                        className="button primary"
                        disabled={!canStart}
                    >
                        {m.lobby.start}
                    </button>
                </div>
            </form>
        </div>
    );
}

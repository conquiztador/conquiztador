import Application from "../Application";
import { ButtonEvent, GameEvent } from "../Events";
import { Page } from "shared/Page";
import { language } from "app/i18n";
import { DEFAULT_MAP, MapEra } from "@conquiztador/core";
import { setEra } from "app/era";
import { gameClient } from "app/multiplayer/GameClient";
import { lobbyStore } from "app/settings/LobbyView";
import { LobbySettings } from "app/settings/matchSettings";

/**
 * Single-player match setup. The form itself is React (`LobbyView`, for the
 * number field and checkboxes); this page shows and hides it.
 */
export class LobbyPage extends Page {
    constructor(app: Application) {
        super(app);

        lobbyStore.set({
            visible: false,
            era: "modern",
            onStart: (settings) => this.start(settings),
            onBack: () => {
                this.show(false);
                this.app.stage.emit(ButtonEvent.exitButtonClicked);
            },
        });
        this.app.stage.on(ButtonEvent.newGameButtonClicked, (era: MapEra) => {
            setEra(era);
            lobbyStore.set((s) => ({ ...s, era }));
            this.show(true);
        });
        this.app.stage.on(GameEvent.startMatch, () => this.show(false));
    }

    private show(visible: boolean) {
        lobbyStore.set((s) => ({ ...s, visible }));
    }

    /**
     * Starts a single-player match on the game server (which also saves the
     * points). The server picks the questions in the current language.
     */
    private start(s: LobbySettings) {
        const { era } = lobbyStore.get();
        this.show(false);
        gameClient.startSolo({
            map: era === "modern" ? DEFAULT_MAP : s.maps[era],
            rounds: s.rounds,
            placement: s.placement,
            language: language(),
            powerUps: s.powerUps,
            category: s.category,
            neutralForces: s.neutralForces,
            bots: Array.from({ length: s.opponents }, () => s.difficulty),
        });
    }
}

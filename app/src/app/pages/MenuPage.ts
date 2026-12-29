import Application from "../Application";
import { ButtonEvent } from "../Events";
import { Page } from "shared/Page";
import { gameClient } from "app/multiplayer/GameClient";
import { setEra } from "app/era";
import { readEmailLink } from "app/services/AuthService";
import { menuStore } from "./MenuView";

/** The main menu; the screen itself is React (`MenuView`). */
export class MenuPage extends Page {
    constructor(app: Application) {
        super(app);

        menuStore.set({
            visible: true,
            onNewGame: (era) => {
                this.show(false);
                this.app.stage.emit(ButtonEvent.newGameButtonClicked, era);
            },
            onMultiplayer: () => {
                this.show(false);
                gameClient.open();
            },
        });
        gameClient.onExit = () => this.show(true);
        this.app.stage.on(ButtonEvent.exitButtonClicked, () => this.show(true));
        this.openEmailLink();
        // A link pasted into an open tab only changes the hash.
        window.addEventListener("hashchange", () => {
            if (readEmailLink(location.hash)) location.reload();
        });
    }

    private openEmailLink() {
        const link = readEmailLink(location.hash);
        if (!link) return;
        // Used once: a reload shouldn't try it again.
        history.replaceState(null, "", location.pathname + location.search);
        this.show(false);
        void gameClient.openLink(link);
    }

    private show(visible: boolean) {
        if (visible) setEra("modern");
        menuStore.set((s) => ({ ...s, visible }));
    }
}

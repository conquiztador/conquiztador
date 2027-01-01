import Application from "../Application";
import { ButtonEvent, GameEvent } from "../Events";
import { Page } from "shared/Page";
import { gameClient } from "app/multiplayer/GameClient";
import { setEra } from "app/era";
import { readEmailLink } from "app/services/AuthService";
import { landingStore } from "./LandingView";
import { menuStore } from "./MenuView";

/**
 * The landing page and the main menu; the screens themselves are React
 * (`LandingView`, `MenuView`). "Back" leads to whichever was used last; after
 * a match that's the menu.
 */
export class MenuPage extends Page {
    private home: "landing" | "menu" = "landing";

    constructor(app: Application) {
        super(app);

        menuStore.set({
            visible: false,
            onNewGame: (era) => {
                this.show(false);
                this.app.stage.emit(ButtonEvent.newGameButtonClicked, era);
            },
            onMultiplayer: () => {
                this.show(false);
                gameClient.open();
            },
            onPage: (page) => {
                this.show(false);
                gameClient.openPage(page);
            },
            onAbout: () => this.goHome("landing"),
        });
        landingStore.set({
            visible: true,
            onNewGame: (era) => {
                this.show(false);
                gameClient.withLogin(() =>
                    this.app.stage.emit(ButtonEvent.newGameButtonClicked, era)
                );
            },
            onMultiplayer: () => {
                this.show(false);
                gameClient.open();
            },
            onPage: (page) => {
                this.show(false);
                gameClient.openPage(page);
            },
        });
        this.app.stage.on(GameEvent.startMatch, () => {
            this.home = "menu";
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

    private goHome(home: "landing" | "menu") {
        this.home = home;
        this.show(true);
    }

    private show(visible: boolean) {
        if (visible) setEra("modern");
        const { home } = this;
        menuStore.set((s) => ({ ...s, visible: visible && home === "menu" }));
        landingStore.set((s) => ({
            ...s,
            visible: visible && home === "landing",
        }));
    }
}

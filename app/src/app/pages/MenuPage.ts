import Application from "../Application";
import { ButtonEvent } from "../Events";
import { Page } from "shared/Page";
import { gameClient } from "app/multiplayer/GameClient";
import { menuStore } from "./MenuView";

/** The main menu; the screen itself is React (`MenuView`). */
export class MenuPage extends Page {
    constructor(app: Application) {
        super(app);

        menuStore.set({
            visible: true,
            onNewGame: () => {
                this.show(false);
                this.app.stage.emit(ButtonEvent.newGameButtonClicked);
            },
            onMultiplayer: () => {
                this.show(false);
                gameClient.open();
            },
        });
        gameClient.onExit = () => this.show(true);
        this.app.stage.on(ButtonEvent.exitButtonClicked, () => this.show(true));
    }

    private show(visible: boolean) {
        menuStore.set((s) => ({ ...s, visible }));
    }
}

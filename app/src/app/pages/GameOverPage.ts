import Application from "../Application";
import { ButtonEvent, GameEvent } from "../Events";
import { Page } from "shared/Page";
import {
    MatchSnapshot,
    PlayerId,
    PointsTally,
    pointsTotal,
} from "@conquiztador/core";
import { sfx } from "app/audio/sfx";
import { era } from "app/era";
import { gameClient, multiplayerStore } from "app/multiplayer/GameClient";
import { gameOverStore } from "./GameOverView";

/** Final standings after a match; the screen is React (`GameOverView`). */
export class GameOverPage extends Page {
    constructor(app: Application) {
        super(app);

        gameOverStore.set((s) => ({
            ...s,
            onMenu: () => {
                this.hide();
                gameClient.afterMatch("menu"); // shows the main menu
            },
            onAgain: () => {
                this.hide();
                gameClient.afterMatch("again");
                if (gameOverStore.get().solo)
                    this.app.stage.emit(
                        ButtonEvent.newGameButtonClicked,
                        era()
                    );
            },
        }));
        this.app.stage.on(
            GameEvent.matchFinished,
            (
                s: MatchSnapshot,
                points: Record<PlayerId, PointsTally>,
                you: PlayerId
            ) => this.show(s, points, you)
        );
    }

    private show(
        state: MatchSnapshot,
        points: Record<PlayerId, PointsTally>,
        you: PlayerId
    ) {
        if (state.winners.includes(you)) sfx.victory();
        else sfx.gameLost();
        gameOverStore.set((s) => ({
            ...s,
            visible: true,
            state,
            you,
            earned: points[you] ? pointsTotal(points[you]) : 0,
            solo: multiplayerStore.get().mode === "solo",
        }));
    }

    private hide() {
        gameOverStore.set((s) => ({ ...s, visible: false }));
    }
}

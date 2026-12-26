import * as PIXI from "pixi.js";

import Application, { AppEvent } from "../Application";

export class Page extends PIXI.Container {
    constructor(protected app: Application) {
        super();

        this.app.stage.addChild(this);
        this.app.stage.on(AppEvent.layout, () => this.layout());
    }

    /**
     * Positions the page's content for the current window size. Subclasses
     * call it once they're built; it re-runs whenever the window is resized.
     */
    protected layout(): void {
        // Nothing to place by default.
    }
}

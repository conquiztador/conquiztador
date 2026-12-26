import * as PIXI from "pixi.js";

import { onEraChange } from "app/era";
import { colors } from "app/game/ui";

export const AppEvent = {
    /** Emitted on the stage after every resize. */
    layout: "layout",
} as const;

/** The canvas (the match map) with the React UI in a layer above it. */
export default class Application extends PIXI.Application {
    /** DOM layer above the canvas, in real CSS pixels. */
    public readonly screenRoot: HTMLDivElement = document.createElement("div");

    /**
     * Initializes the renderer and attaches the canvas to the page.
     * Must be awaited before any other service uses the application.
     */
    async setup(): Promise<void> {
        await this.init({
            width: window.innerWidth,
            height: window.innerHeight,
            background: colors().background,
            antialias: true,
            resizeTo: window,
            // Render at the device's pixel density so text is sharp on phones.
            resolution: window.devicePixelRatio || 1,
            autoDensity: true,
        });

        this.canvas.style.display = "block";
        document.body.appendChild(this.canvas);

        this.screenRoot.id = "screen-root";
        document.body.appendChild(this.screenRoot);

        onEraChange(() => {
            this.renderer.background.color = colors().background;
        });
        window.addEventListener("resize", () =>
            this.stage.emit(AppEvent.layout)
        );
    }
}

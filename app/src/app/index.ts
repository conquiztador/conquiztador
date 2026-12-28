import * as PIXI from "pixi.js";

import "@fontsource-variable/onest/index.css";
import "@fontsource/alegreya/500.css";
import "@fontsource/alegreya/700.css";
import "@fontsource/forum/400.css";
import "@fontsource/old-standard-tt/400.css";
import "@fontsource/old-standard-tt/700.css";
import "@fontsource/oswald/500.css";
import "@fontsource/philosopher/400.css";
import "@fontsource/philosopher/700.css";
import "@fontsource/ruslan-display/400.css";
import "@fontsource/uncial-antiqua/400.css";
import "./styles/main.css";
import Application from "./Application";
import { FONT } from "./game/ui";
import { mountUi } from "./ui/mountUi";
import { MenuPage } from "./pages/MenuPage";
import { LobbyPage } from "./pages/LobbyPage";
import { ConquestPage } from "./pages/ConquestPage";
import { GameOverPage } from "./pages/GameOverPage";
// Last, so it wins over the components' own styles.
import "./styles/eras.css";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
(window as any).PIXI = PIXI;

async function main() {
    // The canvas doesn't redraw when a font arrives later, so ask for the
    // map labels' font (both alphabets) up front. Without it, a fallback.
    void document.fonts.load(`600 12px ${FONT}`, "Vidin Видин");

    const app = new Application();
    await app.setup();
    mountUi(app.screenRoot);

    new MenuPage(app);
    new LobbyPage(app);
    new ConquestPage(app);
    new GameOverPage(app);
}

main();

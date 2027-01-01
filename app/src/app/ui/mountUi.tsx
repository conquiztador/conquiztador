import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { BattleOverlayView } from "app/game/components/BattleOverlayView";
import { MatchHudView, RoundBanner } from "app/game/components/MatchHudView";
import { PowerUpToast } from "app/game/components/PowerUpBar";
import { MatchChat } from "app/multiplayer/Chat";
import { MultiplayerView } from "app/multiplayer/MultiplayerView";
import { GameOverView } from "app/pages/GameOverView";
import { LandingView } from "app/pages/LandingView";
import { MenuView } from "app/pages/MenuView";
import { LobbyView } from "app/settings/LobbyView";
import { CornerControls } from "./CornerControls";

/** Renders the React UI into the layer above the canvas. */
export function mountUi(root: HTMLElement): void {
    createRoot(root).render(
        <StrictMode>
            <MatchHudView />
            <RoundBanner />
            <BattleOverlayView />
            <PowerUpToast />
            <MatchChat />
            <LandingView />
            <MenuView />
            <LobbyView />
            <GameOverView />
            <MultiplayerView />
            <CornerControls />
        </StrictMode>
    );
}

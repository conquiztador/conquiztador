import { useSyncExternalStore } from "react";
import type { MapEra } from "@conquiztador/core";

export type { MapEra };
/** The eras with their own look, wording and maps. */
export type HistoricEra = Exclude<MapEra, "modern">;
export const HISTORIC_ERAS: HistoricEra[] = [
    "ancient",
    "medieval",
    "napoleonic",
    "worldWar1",
    "worldWar2",
];

/**
 * The style the game is shown in, set by the map being played: wording
 * (i18n), canvas colours (game/ui), CSS (`[data-era]` in styles/eras.css) and
 * scenes (ui/scenes).
 */
let current: MapEra = "modern";
const loaded = new Set<MapEra>();
const listeners = new Set<(era: MapEra) => void>();

/** Fonts of an era's canvas texts; the rest load as the page needs them. */
const CANVAS_FONTS: Record<MapEra, string> = {
    modern: '600 12px "Onest Variable"',
    medieval: '700 12px "Alegreya"',
    ancient: '700 12px "Philosopher"',
    napoleonic: '700 12px "Alegreya"',
    worldWar1: '700 12px "Old Standard TT"',
    worldWar2: '600 12px "Onest Variable"',
};

export function era(): MapEra {
    return current;
}

export function setEra(next: MapEra): void {
    if (next === current) return;
    current = next;
    if (typeof document !== "undefined")
        document.documentElement.dataset.era = next;
    listeners.forEach((fn) => fn(next));
    loadFont(next);
}

/** Runs `fn` when the era changes, and again once its font has loaded. */
export function onEraChange(fn: (era: MapEra) => void): () => void {
    listeners.add(fn);
    return () => listeners.delete(fn);
}

export function useEra(): MapEra {
    return useSyncExternalStore(onEraChange, era);
}

/** Canvas text doesn't wait for web fonts, so load them and redraw. */
function loadFont(of: MapEra) {
    if (loaded.has(of) || typeof document === "undefined") return;
    if (!document.fonts?.load) return;
    loaded.add(of);
    document.fonts
        .load(CANVAS_FONTS[of], "Vidin Видин")
        .then(() => listeners.forEach((fn) => fn(current)))
        // A fallback font it is; try again next time.
        .catch(() => loaded.delete(of));
}

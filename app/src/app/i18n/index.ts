import { useSyncExternalStore } from "react";

import { era, HistoricEra, MapEra, onEraChange } from "app/era";
import { bg } from "./bg";
import { en, Messages, Who } from "./en";

export type { Messages, Who };
export type Language = "en" | "bg";
export const LANGUAGES: Language[] = ["en", "bg"];

/** `m` with an era's wording in place of the plain one. */
function inEra(m: Messages, of: HistoricEra): Messages {
    const { players, status, battle, hud, gameOver } = m.eras[of];
    return {
        ...m,
        players: { ...m.players, ...players },
        status: { ...m.status, ...status },
        battle: { ...m.battle, ...battle },
        hud: { ...m.hud, ...hud },
        gameOver: { ...m.gameOver, ...gameOver },
    };
}

const DICTIONARIES: Record<MapEra, Record<Language, Messages>> = {
    modern: { en, bg },
    medieval: { en: inEra(en, "medieval"), bg: inEra(bg, "medieval") },
    ancient: { en: inEra(en, "ancient"), bg: inEra(bg, "ancient") },
    napoleonic: {
        en: inEra(en, "napoleonic"),
        bg: inEra(bg, "napoleonic"),
    },
    worldWar1: { en: inEra(en, "worldWar1"), bg: inEra(bg, "worldWar1") },
    worldWar2: { en: inEra(en, "worldWar2"), bg: inEra(bg, "worldWar2") },
};
const LOCALES: Record<Language, string> = { en: "en-US", bg: "bg-BG" };
const STORAGE_KEY = "conquiztador.language";
/** Player id of whoever uses this browser ("you" in sentences). */
let localId = "you";

let current: Language = initialLanguage();
const listeners = new Set<(language: Language) => void>();
applyToDocument();

/** Saved choice, else the browser's preferred language, else English. */
function initialLanguage(): Language {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved && (LANGUAGES as string[]).includes(saved))
            return saved as Language;
    } catch {
        // Storage unavailable: fall through to detection.
    }
    const preferred =
        typeof navigator !== "undefined" ? navigator.languages ?? [] : [];
    return preferred.some((l) => l.toLowerCase().startsWith("bg"))
        ? "bg"
        : "en";
}

function applyToDocument() {
    if (typeof document === "undefined") return;
    document.documentElement.lang = current;
    document.title = DICTIONARIES.modern[current].menu.title;
}

export function language(): Language {
    return current;
}

/** Messages in the current language and era. Read at render time, not cached. */
export function t(): Messages {
    return DICTIONARIES[era()][current];
}

export function setLanguage(next: Language): void {
    if (next === current) return;
    current = next;
    try {
        localStorage.setItem(STORAGE_KEY, next);
    } catch {
        // Keep the in-memory choice only.
    }
    applyToDocument();
    listeners.forEach((fn) => fn(next));
}

export function nextLanguage(): Language {
    return LANGUAGES[(LANGUAGES.indexOf(current) + 1) % LANGUAGES.length];
}

export function onLanguageChange(fn: (language: Language) => void): () => void {
    listeners.add(fn);
    return () => listeners.delete(fn);
}

/** React: messages for the current language and era; re-renders on changes. */
export function useMessages(): Messages {
    const lang = useSyncExternalStore(onLanguageChange, language);
    const now = useSyncExternalStore(onEraChange, era);
    return DICTIONARIES[now][lang];
}

/** Locale-aware number, e.g. 384400 → "384,400" (en) / "384 400" (bg). */
export function formatNumber(n: number, options?: Intl.NumberFormatOptions) {
    return n.toLocaleString(LOCALES[current], options);
}

/** Display name for a player: "You"/"Ти" for the human, localized bots. */
export function playerName(player: { id: string; name: string }): string {
    const m = t().players;
    if (player.id === localId) return m.you;
    return m.bots[player.name] ?? player.name;
}

export function who(player: { id: string; name: string }): Who {
    return { name: playerName(player), you: player.id === localId };
}

/** Set when a match starts: the server knows this player by their account id. */
export function setLocalPlayerId(id: string): void {
    localId = id;
}

export function localPlayerId(): string {
    return localId;
}

export function regionName(id: string): string {
    return t().regions[id] ?? id;
}

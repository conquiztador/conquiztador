import { ReactNode, useEffect, useRef, useState } from "react";
import type { MapEra, MapId } from "@conquiztador/core";

import { sfx } from "app/audio/sfx";
import { HISTORIC_ERAS } from "app/era";
import { language, useMessages } from "app/i18n";
import { Icon } from "app/ui/Icon";
import { MapPicture } from "app/ui/MapPicture";
import { prefersCalm } from "app/ui/motion";
import { Scene } from "app/ui/Scene";
import { createStore } from "app/ui/store";
import "./LandingView.css";

export interface LandingViewState {
    visible: boolean;
    /** Payload: the mode to set up. */
    onNewGame: (era: MapEra) => void;
    onMultiplayer: () => void;
    onPage: (page: "settings" | "leaderboard") => void;
}

export const landingStore = createStore<LandingViewState>({
    visible: false,
    onNewGame: () => undefined,
    onMultiplayer: () => undefined,
    onPage: () => undefined,
});

const ERAS: MapEra[] = ["modern", ...HISTORIC_ERAS];
/** The map each mode's screenshot shows. */
const SHOWN_MAP: Record<MapEra, MapId> = {
    modern: "bulgaria",
    medieval: "europe",
    ancient: "mediterranean",
    napoleonic: "europe1812",
    worldWar1: "europe1914",
    worldWar2: "europe1939",
};
const SHIELDS = 3;
const SIEGE_STEP_MS = 1600;

/** Real matches, taken by `scripts/landing_screenshots.mts` in each language. */
function Screenshot({ name, alt }: { name: string; alt: string }) {
    return (
        <img
            className="landing-shot"
            src={`/landing/${name}-${language()}.webp`}
            alt={alt}
            width={1280}
            height={800}
            loading="lazy"
        />
    );
}

/** Whether the element has been scrolled into view (and stays true). */
function useSeen<T extends Element>() {
    const ref = useRef<T>(null);
    const [seen, setSeen] = useState(
        () => prefersCalm() || typeof IntersectionObserver !== "function"
    );
    useEffect(() => {
        if (seen || !ref.current) return;
        const observer = new IntersectionObserver(
            ([entry]) => entry.isIntersecting && setSeen(true),
            { rootMargin: "0px 0px -15% 0px" }
        );
        observer.observe(ref.current);
        return () => observer.disconnect();
    }, [seen]);
    return { ref, seen };
}

function Reveal({
    className,
    children,
}: {
    className: string;
    children: ReactNode;
}) {
    const { ref, seen } = useSeen<HTMLDivElement>();
    return (
        <div ref={ref} className={`${className} reveal${seen ? " seen" : ""}`}>
            {children}
        </div>
    );
}

/** A capital under siege: its shields break one by one, over and over. */
function Siege() {
    const m = useMessages().landing;
    const { ref, seen } = useSeen<HTMLElement>();
    const [hits, setHits] = useState(0);
    useEffect(() => {
        if (!seen || prefersCalm()) return;
        const timer = setInterval(
            () => setHits((n) => (n + 1) % (SHIELDS + 2)),
            SIEGE_STEP_MS
        );
        return () => clearInterval(timer);
    }, [seen]);
    const taken = hits >= SHIELDS;
    return (
        <section ref={ref} className="landing-siege">
            {/* A new key replays the entrance: each hit is its own blast. */}
            {seen && (
                <Scene
                    key={taken ? "taken" : hits}
                    kind={taken ? "capital" : hits ? "strike" : "versus"}
                    color="#2f6fe0"
                    rival="#dc4450"
                    era="modern"
                />
            )}
            <div className="landing-siege-text">
                <div className="landing-shields" aria-hidden="true">
                    {Array.from({ length: SHIELDS }, (_, i) => (
                        <span
                            key={i}
                            className={i >= SHIELDS - hits ? "broken" : ""}
                        >
                            <Icon name="shield" filled />
                        </span>
                    ))}
                </div>
                <h2>{m.siegeTitle}</h2>
                <p>{m.siegeText}</p>
            </div>
        </section>
    );
}

/** What the game is, for visitors; every way in starts from here. */
export function LandingView() {
    const { visible, onNewGame, onMultiplayer, onPage } = landingStore.use();
    const { landing: m, menu, modes, leaderboard, profile } = useMessages();
    const how = useRef<HTMLElement>(null);
    if (!visible) return null;

    const press = (action: () => void) => () => {
        sfx.click();
        action();
    };
    const newGame = (
        <button
            className="button primary landing-cta"
            onClick={press(() => onNewGame("modern"))}
        >
            {m.newGame}
        </button>
    );

    return (
        <main className="landing">
            <header className="landing-bar">{menu.title}</header>

            <section className="landing-hero">
                <div className="landing-hero-text">
                    <h1>{menu.tagline}</h1>
                    <p>{m.intro}</p>
                    <div className="landing-ways">
                        {newGame}
                        <button
                            className="button landing-cta"
                            onClick={() =>
                                how.current?.scrollIntoView({
                                    behavior: prefersCalm() ? "auto" : "smooth",
                                })
                            }
                        >
                            {m.seeHow}
                        </button>
                    </div>
                    <div className="landing-links">
                        <button
                            className="link"
                            onClick={press(() => onPage("leaderboard"))}
                        >
                            {leaderboard.title}
                        </button>
                        <button
                            className="link"
                            onClick={press(() => onPage("settings"))}
                        >
                            {profile.title}
                        </button>
                    </div>
                </div>
                <MapPicture />
            </section>

            <section ref={how} className="landing-section">
                <h2>{m.howTitle}</h2>
                <ol className="landing-steps">
                    {(["target", "question", "tieBreaker"] as const).map(
                        (step) => (
                            <li key={step}>
                                <Reveal className="landing-step">
                                    <div>
                                        <h3>{m[step].title}</h3>
                                        <p>{m[step].text}</p>
                                    </div>
                                    <Screenshot name={step} alt={m[step].alt} />
                                </Reveal>
                            </li>
                        )
                    )}
                </ol>
            </section>

            <Siege />

            <section className="landing-section">
                <h2>{m.modesTitle}</h2>
                <p>{m.modesText}</p>
                <div className="landing-modes">
                    {ERAS.map((era) => (
                        <Reveal key={era} className="landing-mode">
                            <button
                                aria-label={modes.names[era]}
                                onClick={press(() => onNewGame(era))}
                            >
                                <Screenshot
                                    name={era === "modern" ? "target" : era}
                                    alt={m.modeAlt(modes.maps[SHOWN_MAP[era]])}
                                />
                                <b>{modes.names[era]}</b>
                                <span>{modes.short[era]}</span>
                            </button>
                        </Reveal>
                    ))}
                </div>
            </section>

            <section className="landing-section landing-friends">
                <div>
                    <h2>{m.friendsTitle}</h2>
                    <p>{m.friendsText}</p>
                </div>
                <button
                    className="button landing-cta"
                    onClick={press(onMultiplayer)}
                >
                    {menu.multiplayer}
                </button>
            </section>

            <section className="landing-final">
                <h2>{m.finalTitle}</h2>
                <p>{m.finalText}</p>
                {newGame}
            </section>
        </main>
    );
}

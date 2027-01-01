/**
 * Takes the landing page's screenshots from real matches, in both languages,
 * into public/landing. Run from `app` after the match screens change:
 *
 *     npx tsx scripts/landing_screenshots.mts [names, e.g. target medieval-bg]
 *
 * Starts its own game server (with a fake Django and the built-in questions)
 * and Vite. Every map is first divided between the players, which takes a moment.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type Page } from "@playwright/test";
import { createServer } from "vite";
import type { QuestionDeck, QuestionLanguage } from "@conquiztador/core";

import type { DjangoClient } from "../../server/src/django.js";
import { startGameServer } from "../../server/src/server.js";

const GAME_PORT = 8092;
const WEB_PORT = 5182;
const MATCH_LIMIT_MS = 120_000;
const path = (relative: string) =>
    fileURLToPath(new URL(relative, import.meta.url));
const OUT = path("../public/landing/");

/** `file` is the screenshot's name in `LandingView`. */
const MATCHES = [
    { file: "target", era: "modern", map: "bulgaria" },
    { file: "question", era: "modern", map: "bulgaria" },
    // Against one bot every battle is ours, so a tie-breaker comes soon.
    { file: "tieBreaker", era: "modern", map: "bulgaria", opponents: 1 },
    { file: "ancient", era: "ancient", map: "mediterranean" },
    { file: "medieval", era: "medieval", map: "europe" },
    { file: "napoleonic", era: "napoleonic", map: "europe1812" },
    { file: "worldWar1", era: "worldWar1", map: "europe1914" },
    { file: "worldWar2", era: "worldWar2", map: "europe1939" },
];
type Match = typeof MATCHES[number];

interface Line {
    id: string;
    en: string;
    bg: string;
    en_options?: string[];
    bg_options?: string[];
    answer?: number;
}

function deck(language: QuestionLanguage): QuestionDeck {
    const names = { en: "Geography", bg: "География" };
    const lines = readFileSync(
        path(
            "../../backend/conquiztador/contrib/questions/fixtures/questions/geography.jsonl"
        ),
        "utf8"
    )
        .trim()
        .split("\n")
        .map((line) => JSON.parse(line) as Line);
    return {
        mcq: lines
            .filter((q) => q.en_options)
            .map((q) => ({
                id: q.id,
                text: q[language],
                category: names[language],
                options: q[`${language}_options` as const],
                correctIndex: 0,
            })),
        numeric: lines
            .filter((q) => q.answer !== undefined)
            .map((q) => ({
                id: q.id,
                text: q[language],
                correctValue: q.answer,
            })),
    };
}
const DECKS = { en: deck("en"), bg: deck("bg") };

const django: DjangoClient = {
    // Every browser is its own player, so the matches can run side by side.
    async me(token) {
        return { uuid: token, displayName: "Player", points: 0, avatar: "" };
    },
    async deck(language) {
        return DECKS[language];
    },
    async award({ players }) {
        return Object.fromEntries(players.map((p) => [p.user, 0]));
    },
};

async function shoot(page: Page, name: string) {
    // Let entrances finish.
    await page.waitForTimeout(900);
    const png = (await page.screenshot()).toString("base64");
    const webp = await page.evaluate(async (data) => {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.width;
        canvas.height = image.height;
        canvas.getContext("2d").drawImage(image, 0, 0);
        return canvas.toDataURL("image/webp", 0.82).split(",")[1];
    }, png);
    writeFileSync(`${OUT}${name}.webp`, Buffer.from(webp, "base64"));
    console.log(`${name}.webp`);
}

async function play(browser: Browser, match: Match, lang: QuestionLanguage) {
    const context = await browser.newContext({
        viewport: { width: 1280, height: 800 },
        deviceScaleFactor: 1.5,
    });
    await context.addInitScript(
        ([token, language, lobby]) => {
            // Without a graphics card, drawing every frame leaves no time
            // for the game itself. Animations run by the clock anyway.
            window.requestAnimationFrame = (fn) =>
                window.setTimeout(() => fn(performance.now()), 150);
            window.cancelAnimationFrame = (id) => window.clearTimeout(id);
            // Regions are canvas shapes, so moves are sent past the page.
            const Socket = window.WebSocket;
            window.WebSocket = class extends Socket {
                constructor(url: string, protocols?: string[]) {
                    super(url, protocols);
                    if (url.endsWith("/ws"))
                        Object.assign(window, { gameSocket: this });
                }
            };
            localStorage.setItem("conquiztador.token", token);
            localStorage.setItem("conquiztador.language", language);
            localStorage.setItem("conquiztador.lobby", lobby);
            // Screenshots show the match, not the buttons around it.
            document.addEventListener("DOMContentLoaded", () => {
                const style = document.createElement("style");
                style.textContent = ".corner-controls { display: none }";
                document.head.append(style);
            });
        },
        [
            `${match.file}-${lang}`,
            lang,
            JSON.stringify({
                opponents: match.opponents ?? 3,
                difficulty: "HARD",
                rounds: 15,
                placement: "random",
                neutralForces: false,
                maps: { [match.era]: match.map },
            }),
        ]
    );
    const page = await context.newPage();
    /** Regions the server waits for the player to choose from. */
    let choice: { prompt: string; options: string[] } | null = null;
    page.on("websocket", (socket) =>
        socket.on("framereceived", ({ payload }) => {
            const { event } = JSON.parse(`${payload}`);
            if (event?.kind === "prompt") choice = event;
        })
    );
    const choose = async () => {
        const regionId = choice.options[0];
        choice = null;
        await page.evaluate((message) => {
            const { gameSocket } = (window as unknown) as {
                gameSocket: WebSocket;
            };
            gameSocket.send(message);
        }, JSON.stringify({ type: "selectRegion", regionId }));
    };
    await page.goto(`http://127.0.0.1:${WEB_PORT}`);
    const eras = [...new Set(MATCHES.map((m) => m.era))];
    await page.locator(".landing-mode button").nth(eras.indexOf(match.era)).click();
    await page.locator("button[type=submit]").click();

    const option = page.locator(".mcq-option:enabled");
    const pad = page.locator(".numeric-key:enabled").first();
    const question = page.locator(".battle-question");
    const yourMove = page.locator(".hud-message.yours");
    const deadline = Date.now() + MATCH_LIMIT_MS;
    for (;;) {
        if (Date.now() > deadline) {
            await page.screenshot({ path: `${tmpdir()}/landing-stuck.png` });
            throw new Error(
                `${match.file}-${lang}: no chance to take it (see ${tmpdir()}/landing-stuck.png)`
            );
        }
        if (await option.first().isVisible()) {
            if (match.file === "question") break;
            const text = (await question.textContent()).trim();
            const right = DECKS[lang].mcq.find((q) => q.text === text);
            // Always right, so that a tie-breaker follows sooner or later.
            await option
                .filter({ hasText: right.options[right.correctIndex] })
                .first()
                // Pixi renders all the time, which starves real clicks.
                .dispatchEvent("click", undefined, { timeout: 2000 })
                // The question ended meanwhile; there will be another.
                .catch(() => undefined);
            await option.first().waitFor({ state: "hidden" });
        } else if (await pad.isVisible()) {
            const text = (await question.textContent()).trim();
            const right = DECKS[lang].numeric.find((q) => q.text === text);
            await page.keyboard.type(`${right.correctValue}`);
            if (match.file === "tieBreaker") break;
            await page.keyboard.press("Enter");
            await pad.waitFor({ state: "hidden" });
        }
        // Wait until the page has caught up and says it's our move.
        else if (
            choice?.prompt === "target" &&
            match.file !== "question" &&
            match.file !== "tieBreaker"
        ) {
            if (await yourMove.isVisible()) break;
        } else if (choice) await choose();
        await page.waitForTimeout(100);
    }
    await shoot(page, `${match.file}-${lang}`);
    await context.close();
}

const only = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
process.env.GAME_SERVER_URL = `ws://127.0.0.1:${GAME_PORT}`;
const game = await startGameServer({
    port: GAME_PORT,
    django,
    authTimeoutMs: 10_000,
    // Hurried along; the client skips animations to keep up.
    lobby: {
        matchTiming: {
            capitalRevealMs: 300,
            claimMs: 100,
            botThinkMs: 100,
            botAttackMs: 300,
            battleIntroMs: 1000,
            chainAnnounceMs: 300,
            spectateMs: 300,
            mcqRevealMs: 800,
            tieBreakerMs: 500,
            numericRevealMs: 800,
            resultMs: 800,
            roundEndMs: 300,
        },
    },
});
const web = await createServer({
    root: path("../"),
    server: { port: WEB_PORT, host: "127.0.0.1", open: false },
});
await web.listen();
const browser = await chromium.launch();
try {
    const queue = (["en", "bg"] as const).flatMap((lang) =>
        MATCHES.filter(
            ({ file }) =>
                !only.length ||
                only.includes(file) ||
                only.includes(`${file}-${lang}`)
        ).map((match) => ({ match, lang }))
    );
    // A few at a time: the maps are drawn without a graphics card.
    const worker = async () => {
        for (let next = queue.shift(); next; next = queue.shift())
            await play(browser, next.match, next.lang);
    };
    await Promise.all(Array.from({ length: 3 }, worker));
} finally {
    await browser.close();
    await web.close();
    await game.close();
}
process.exit(0);

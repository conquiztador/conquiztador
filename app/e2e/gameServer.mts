/**
 * The real game server for the browser tests, with a fake Django: one
 * account (token "e2e-token"), a small question deck, and points that are
 * accepted without being stored.
 */
import { QuestionDeck } from "@conquiztador/core";

import type { DjangoClient } from "../../server/src/django.js";
import { startGameServer } from "../../server/src/server.js";

const TOKEN = "e2e-token";
const USER = { uuid: "u-e2e", displayName: "tester", points: 0, avatar: "" };

const DECK: QuestionDeck = {
    mcq: Array.from({ length: 10 }, (_, i) => ({
        id: `m${i}`,
        text: `What is the capital of Bulgaria? (${i + 1})`,
        category: "Geography",
        options: ["Sofia", "Plovdiv", "Varna", "Burgas"],
        correctIndex: 0,
    })),
    numeric: Array.from({ length: 5 }, (_, i) => ({
        id: `n${i}`,
        text: `How many provinces does Bulgaria have? (${i + 1})`,
        correctValue: 28,
    })),
};

const django: DjangoClient = {
    async me(token) {
        return token === TOKEN ? USER : null;
    },
    async deck() {
        return DECK;
    },
    async award({ players }) {
        return Object.fromEntries(players.map((p) => [p.user, 100]));
    },
};

const server = await startGameServer({
    port: 8091,
    django,
    authTimeoutMs: 10_000,
    lobby: {
        // The browser can't click map regions by name, so the server picks
        // for the player quickly; everything else keeps its real pacing,
        // which the client's animations rely on.
        matchTiming: { choiceMs: 1500 },
    },
});
console.log(`e2e game server listening on :${server.port}`);

for (const signal of ["SIGINT", "SIGTERM"] as const) {
    process.on(signal, () => void server.close().then(() => process.exit(0)));
}

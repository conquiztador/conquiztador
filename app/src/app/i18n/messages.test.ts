import { describe, expect, it } from "@jest/globals";

import { bg } from "./bg";
import { en } from "./en";

type Sentence = (...args: unknown[]) => string;

/** Every function in a dictionary, with its key path. */
function functions(value: unknown, prefix = ""): [string, Sentence][] {
    if (typeof value === "function") return [[prefix, value as Sentence]];
    if (!value || typeof value !== "object") return [];
    return Object.entries(value).flatMap(([k, v]) =>
        functions(v, prefix ? `${prefix}.${k}` : k)
    );
}

/**
 * Stands in for any parameter: reads as "7" in text, and as a Who
 * (`name`/`you`) where a sentence is about someone.
 */
const anything = (you: boolean) => ({
    name: "Krum",
    you,
    toString: () => "7",
});

describe.each([
    ["en", en],
    ["bg", bg],
])("%s message functions", (_, messages) => {
    it.each(functions(messages))("%s builds a sentence", (_, fn) => {
        for (const you of [true, false]) {
            const args = Array.from({ length: fn.length }, () => anything(you));
            const text = fn(...args);
            expect(typeof text).toBe("string");
            expect(text).not.toBe("");
            expect(text).not.toMatch(/undefined|\[object|NaN/);
        }
    });
});

describe("plurals", () => {
    it("en counts regions and shields", () => {
        expect(en.gameOver.regions(1)).toBe("1 region");
        expect(en.gameOver.regions(0)).toBe("0 regions");
        expect(en.status.capitalHit(1)).toBe("Capital hit! 1 shield left");
        expect(en.battle.capitalSiege(2, 3)).toBe(
            "Capital siege — battle 2, 3 shields left"
        );
    });

    it("bg counts rounds, regions and shields", () => {
        expect(bg.rooms.rounds(1)).toBe("1 рунд");
        expect(bg.rooms.rounds(5)).toBe("5 рунда");
        expect(bg.gameOver.regions(1)).toBe("1 област");
        expect(bg.gameOver.regions(4)).toBe("4 области");
        expect(bg.battle.capitalSiege(2, 1)).toBe(
            "Обсада на столица — битка 2, остава 1 щит"
        );
        expect(bg.battle.capitalSiege(2, 2)).toBe(
            "Обсада на столица — битка 2, остават 2 щита"
        );
    });
});

describe("sentences about someone", () => {
    const you = { name: "You", you: true };
    const krum = { name: "Krum", you: false };

    it("en addresses the player directly", () => {
        expect(en.status.capitalCaptured(you)).toBe(
            "Capital captured!\nYou are eliminated"
        );
        expect(en.status.capitalCaptured(krum)).toBe(
            "Capital captured!\nKrum is eliminated"
        );
        expect(en.status.holds(you, "Varna")).toBe("You hold Varna!");
        expect(en.status.attacks(krum, "Varna")).toBe("Krum attacks Varna!");
    });

    it("bg conjugates for the player vs. others", () => {
        expect(bg.status.holds(you, "Варна")).toBe("Удържаш Варна!");
        expect(bg.status.holds(krum, "Варна")).toBe("Krum удържа Варна!");
        expect(bg.status.attacks(you, "Варна")).toBe("Нападаш Варна!");
    });

    it("says whether the opponent has answered", () => {
        expect(en.battle.timeLeft(5, true)).toContain("has answered");
        expect(en.battle.timeLeft(5, false)).toContain("is thinking");
    });
});

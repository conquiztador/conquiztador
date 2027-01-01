import { describe, expect, it } from "@jest/globals";

import { DEFAULT_CONFIG, GameEngine } from "../GameEngine";
import { createSeededRng } from "../rng";
import { findAsymmetricEdges } from "../territory";
import { Difficulty, GamePhase } from "../types";
import { MAP_IDS, MAPS, mapsOf } from "./index";

describe("map catalogue", () => {
    it("has historic maps next to the modern one", () => {
        expect(mapsOf("modern")).toEqual(["bulgaria", "bulgariaSmall", "world", "europeToday", "unitedStates"]);
        expect(mapsOf("medieval")).toEqual(["balkans", "europe", "britishIsles", "iberia", "holyLand"]);
        expect(mapsOf("ancient")).toEqual(["mediterranean", "greece", "nearEast", "punicWars", "gaul"]);
        expect(mapsOf("napoleonic")).toEqual(["europe1812", "centralEurope", "italy1796", "peninsularWar"]);
        expect(mapsOf("worldWar1")).toEqual(["europe1914", "westernFront", "balkanFront", "ottomanFronts"]);
        expect(mapsOf("worldWar2")).toEqual(["europe1939", "easternFront", "northAfrica", "pacific"]);
    });
});

describe.each(MAP_IDS)("%s", (id) => {
    const map = MAPS[id];
    const { regions } = map.graph;
    const ids = Object.keys(regions);

    it("has symmetric borders and no region bordering itself", () => {
        expect(findAsymmetricEdges(map.graph)).toEqual([]);
        for (const r of ids) expect(regions[r].neighbors).not.toContain(r);
    });

    it("can be crossed from any region to any other", () => {
        const seen = new Set([ids[0]]);
        for (const r of seen) regions[r].neighbors.forEach((n) => seen.add(n));
        expect(seen.size).toBe(ids.length);
    });

    it("draws every region inside the map", () => {
        expect(Object.keys(map.shapes).sort()).toEqual([...ids].sort());
        // Bulgaria's size is rounded, so allow for half a pixel.
        const outside = (points: number[]) =>
            points.filter((v, i) => v < 0 || v > (i % 2 ? map.size.height : map.size.width) + 0.5);
        for (const r of ids) {
            expect(map.shapes[r].length).toBeGreaterThan(0);
            for (const outline of map.shapes[r]) {
                expect(outline.length % 2).toBe(0);
                expect(outline.length).toBeGreaterThanOrEqual(6);
                expect(outside(outline)).toEqual([]);
            }
            expect(outside(map.labels[r] ?? [])).toEqual([]);
        }
    });

    it("plays full five-player games", () => {
        for (let seed = 1; seed <= 5; seed++) {
            let n = 0;
            const engine = new GameEngine(
                {
                    ...DEFAULT_CONFIG,
                    rounds: 7,
                    players: Array.from({ length: 5 }, (_, i) => ({
                        id: `b${i}`,
                        name: `b${i}`,
                        kind: "human" as const,
                    })),
                },
                map.graph,
                {
                    nextMcq: () => ({ id: `${n++}`, text: "?", options: ["a", "b", "c", "d"], correctIndex: 0 }),
                    nextNumeric: () => ({ id: `${n++}`, text: "?", correctValue: 10 }),
                },
                createSeededRng(seed)
            );
            engine.start();
            for (let i = 0; i < 5; i++) engine.replaceWithBot(`b${i}`, Difficulty.Medium);
            for (let steps = 0; engine.phase !== GamePhase.GameOver; steps++) {
                if (steps > 5000) throw new Error("the game never ends");
                if (engine.phase === GamePhase.TurnSelectTarget) {
                    const p = engine.activePlayer.id;
                    engine.selectTarget(p, engine.attackableTargets(p)[0]);
                } else engine.continue();
            }
            expect(engine.getState().winners.length).toBeGreaterThan(0);
        }
    });
});

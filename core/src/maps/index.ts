import type { MapGraph } from "../types";
import { BULGARIA } from "./bulgaria";
import { BULGARIA_SHAPES, BULGARIA_SHAPE_SIZE } from "./bulgariaShapes";
import { BULGARIA_SMALL } from "./bulgariaSmall";
import { GREECE } from "./ancient/greece";
import { MEDITERRANEAN } from "./ancient/mediterranean";
import { NEAR_EAST } from "./ancient/nearEast";
import { PUNIC_WARS } from "./ancient/punicWars";
import { BALKANS } from "./medieval/balkans";
import { BRITISH_ISLES } from "./medieval/britishIsles";
import { EUROPE } from "./medieval/europe";
import { IBERIA } from "./medieval/iberia";
import { BALKAN_FRONT } from "./worldWar1/balkanFront";
import { EUROPE1914 } from "./worldWar1/europe1914";
import { OTTOMAN_FRONTS } from "./worldWar1/ottomanFronts";
import { WESTERN_FRONT } from "./worldWar1/westernFront";
import type { GameMap, MapEra, MapSource } from "./types";

export type { GameMap, MapEra, MapSource } from "./types";

/** Every playable map (agents.md §2.9). */
export const MAP_IDS = [
    "bulgaria",
    "bulgariaSmall",
    "balkans",
    "europe",
    "britishIsles",
    "iberia",
    "mediterranean",
    "greece",
    "nearEast",
    "punicWars",
    "europe1914",
    "westernFront",
    "balkanFront",
    "ottomanFronts",
] as const;
export type MapId = (typeof MAP_IDS)[number];
export const DEFAULT_MAP: MapId = "bulgaria";

function fromSource(era: MapEra, id: MapId, { neighbors, ...drawing }: MapSource): GameMap {
    const graph: MapGraph = {
        id,
        regions: Object.fromEntries(
            Object.entries(neighbors).map(([r, n]) => [r, { id: r, name: r, neighbors: n }])
        ),
    };
    return { id, era, graph, ...drawing };
}

export const MAPS: Record<MapId, GameMap> = {
    bulgaria: {
        id: "bulgaria",
        era: "modern",
        graph: BULGARIA,
        size: BULGARIA_SHAPE_SIZE,
        shapes: Object.fromEntries(Object.entries(BULGARIA_SHAPES).map(([id, outline]) => [id, [outline]])),
        labels: {},
        crossings: [],
    },
    bulgariaSmall: fromSource("modern", "bulgariaSmall", BULGARIA_SMALL),
    balkans: fromSource("medieval", "balkans", BALKANS),
    europe: fromSource("medieval", "europe", EUROPE),
    britishIsles: fromSource("medieval", "britishIsles", BRITISH_ISLES),
    iberia: fromSource("medieval", "iberia", IBERIA),
    mediterranean: fromSource("ancient", "mediterranean", MEDITERRANEAN),
    greece: fromSource("ancient", "greece", GREECE),
    nearEast: fromSource("ancient", "nearEast", NEAR_EAST),
    punicWars: fromSource("ancient", "punicWars", PUNIC_WARS),
    europe1914: fromSource("worldWar1", "europe1914", EUROPE1914),
    westernFront: fromSource("worldWar1", "westernFront", WESTERN_FRONT),
    balkanFront: fromSource("worldWar1", "balkanFront", BALKAN_FRONT),
    ottomanFronts: fromSource("worldWar1", "ottomanFronts", OTTOMAN_FRONTS),
};

/** Maps of one era, in menu order. */
export function mapsOf(era: MapEra): MapId[] {
    return MAP_IDS.filter((id) => MAPS[id].era === era);
}

import type { MapGraph } from "../types";
import { BULGARIA } from "./bulgaria";
import { BULGARIA_SHAPES, BULGARIA_SHAPE_SIZE } from "./bulgariaShapes";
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

function historic(era: MapEra, id: MapId, { neighbors, ...drawing }: MapSource): GameMap {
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
    balkans: historic("medieval", "balkans", BALKANS),
    europe: historic("medieval", "europe", EUROPE),
    britishIsles: historic("medieval", "britishIsles", BRITISH_ISLES),
    iberia: historic("medieval", "iberia", IBERIA),
    mediterranean: historic("ancient", "mediterranean", MEDITERRANEAN),
    greece: historic("ancient", "greece", GREECE),
    nearEast: historic("ancient", "nearEast", NEAR_EAST),
    punicWars: historic("ancient", "punicWars", PUNIC_WARS),
    europe1914: historic("worldWar1", "europe1914", EUROPE1914),
    westernFront: historic("worldWar1", "westernFront", WESTERN_FRONT),
    balkanFront: historic("worldWar1", "balkanFront", BALKAN_FRONT),
    ottomanFronts: historic("worldWar1", "ottomanFronts", OTTOMAN_FRONTS),
};

/** Maps of one era, in menu order. */
export function mapsOf(era: MapEra): MapId[] {
    return MAP_IDS.filter((id) => MAPS[id].era === era);
}

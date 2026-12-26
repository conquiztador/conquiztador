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
};

/** Maps of one era, in menu order. */
export function mapsOf(era: MapEra): MapId[] {
    return MAP_IDS.filter((id) => MAPS[id].era === era);
}

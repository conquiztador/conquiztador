import type { MapGraph } from "../types";
import { BULGARIA } from "./bulgaria";
import { BULGARIA_SHAPES, BULGARIA_SHAPE_SIZE } from "./bulgariaShapes";
import { BULGARIA_SMALL } from "./bulgariaSmall";
import { GAUL } from "./ancient/gaul";
import { GREECE } from "./ancient/greece";
import { MEDITERRANEAN } from "./ancient/mediterranean";
import { NEAR_EAST } from "./ancient/nearEast";
import { PUNIC_WARS } from "./ancient/punicWars";
import { BALKANS } from "./medieval/balkans";
import { BRITISH_ISLES } from "./medieval/britishIsles";
import { EUROPE } from "./medieval/europe";
import { HOLY_LAND } from "./medieval/holyLand";
import { IBERIA } from "./medieval/iberia";
import { EUROPE_TODAY } from "./modern/europeToday";
import { UNITED_STATES } from "./modern/unitedStates";
import { WORLD } from "./modern/world";
import { CENTRAL_EUROPE } from "./napoleonic/centralEurope";
import { EUROPE1812 } from "./napoleonic/europe1812";
import { ITALY1796 } from "./napoleonic/italy1796";
import { PENINSULAR_WAR } from "./napoleonic/peninsularWar";
import { BALKAN_FRONT } from "./worldWar1/balkanFront";
import { EUROPE1914 } from "./worldWar1/europe1914";
import { OTTOMAN_FRONTS } from "./worldWar1/ottomanFronts";
import { WESTERN_FRONT } from "./worldWar1/westernFront";
import { EASTERN_FRONT } from "./worldWar2/easternFront";
import { EUROPE1939 } from "./worldWar2/europe1939";
import { NORTH_AFRICA } from "./worldWar2/northAfrica";
import { PACIFIC } from "./worldWar2/pacific";
import type { GameMap, MapEra, MapSource } from "./types";

export type { GameMap, MapEra, MapSource } from "./types";

/** Every playable map (agents.md §2.9). */
export const MAP_IDS = [
    "bulgaria",
    "bulgariaSmall",
    "world",
    "europeToday",
    "unitedStates",
    "balkans",
    "europe",
    "britishIsles",
    "iberia",
    "holyLand",
    "mediterranean",
    "greece",
    "nearEast",
    "punicWars",
    "gaul",
    "europe1812",
    "centralEurope",
    "italy1796",
    "peninsularWar",
    "europe1914",
    "westernFront",
    "balkanFront",
    "ottomanFronts",
    "europe1939",
    "easternFront",
    "northAfrica",
    "pacific",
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
    world: fromSource("modern", "world", WORLD),
    europeToday: fromSource("modern", "europeToday", EUROPE_TODAY),
    unitedStates: fromSource("modern", "unitedStates", UNITED_STATES),
    balkans: fromSource("medieval", "balkans", BALKANS),
    europe: fromSource("medieval", "europe", EUROPE),
    britishIsles: fromSource("medieval", "britishIsles", BRITISH_ISLES),
    iberia: fromSource("medieval", "iberia", IBERIA),
    holyLand: fromSource("medieval", "holyLand", HOLY_LAND),
    mediterranean: fromSource("ancient", "mediterranean", MEDITERRANEAN),
    greece: fromSource("ancient", "greece", GREECE),
    nearEast: fromSource("ancient", "nearEast", NEAR_EAST),
    punicWars: fromSource("ancient", "punicWars", PUNIC_WARS),
    gaul: fromSource("ancient", "gaul", GAUL),
    europe1812: fromSource("napoleonic", "europe1812", EUROPE1812),
    centralEurope: fromSource("napoleonic", "centralEurope", CENTRAL_EUROPE),
    italy1796: fromSource("napoleonic", "italy1796", ITALY1796),
    peninsularWar: fromSource("napoleonic", "peninsularWar", PENINSULAR_WAR),
    europe1914: fromSource("worldWar1", "europe1914", EUROPE1914),
    westernFront: fromSource("worldWar1", "westernFront", WESTERN_FRONT),
    balkanFront: fromSource("worldWar1", "balkanFront", BALKAN_FRONT),
    ottomanFronts: fromSource("worldWar1", "ottomanFronts", OTTOMAN_FRONTS),
    europe1939: fromSource("worldWar2", "europe1939", EUROPE1939),
    easternFront: fromSource("worldWar2", "easternFront", EASTERN_FRONT),
    northAfrica: fromSource("worldWar2", "northAfrica", NORTH_AFRICA),
    pacific: fromSource("worldWar2", "pacific", PACIFIC),
};

/** Maps of one era, in menu order. */
export function mapsOf(era: MapEra): MapId[] {
    return MAP_IDS.filter((id) => MAPS[id].era === era);
}

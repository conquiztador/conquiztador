import type { MapGraph, RegionId } from "../types";

/** What a map looks like and which style of game it belongs to. */
export type MapEra = "modern" | "medieval" | "ancient" | "napoleonic" | "worldWar1" | "worldWar2";

/** A generated map: borders between regions plus how to draw them. */
export interface MapSource {
    /** Size of the drawing, in shape-space pixels. */
    size: { width: number; height: number };
    /** Regions one can attack from each region, by land or by sea. */
    neighbors: Record<RegionId, RegionId[]>;
    /** Outlines per region, mainland first, each flat [x0, y0, x1, y1, ...]. */
    shapes: Record<RegionId, number[][]>;
    /** Where a region's name and badge go; its centroid when missing. */
    labels: Partial<Record<RegionId, number[]>>;
    /** Sea routes between regions, drawn as lines: [x0, y0, x1, y1]. */
    crossings: number[][];
    /** The regions have no names to show on the map. */
    unnamed?: boolean;
}

export interface GameMap extends Omit<MapSource, "neighbors"> {
    id: string;
    era: MapEra;
    graph: MapGraph;
}

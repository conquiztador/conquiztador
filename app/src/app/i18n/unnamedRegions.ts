import { MapId, MAPS } from "@conquiztador/core";

/** For maps without region names: what messages call any of their regions. */
export function unnamedRegions(map: MapId, word: string) {
    return Object.fromEntries(
        Object.keys(MAPS[map].graph.regions).map((id) => [id, word])
    );
}

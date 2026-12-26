import * as PIXI from "pixi.js";

import { BULGARIA, GameState, PlayerId, RegionId } from "@conquiztador/core";
import { BULGARIA_SHAPES, BULGARIA_SHAPE_SIZE } from "@conquiztador/core";

import { regionName } from "app/i18n";

import { prefersCalm } from "app/ui/motion";
import { COLORS, easeOut, easeOutBack, label, tween } from "../ui";

export const MapEvent = {
    regionSelected: "regionSelected",
} as const;

interface RegionView {
    id: RegionId;
    shape: PIXI.Graphics;
    points: number[];
    centroid: PIXI.Point;
    name: PIXI.Text;
    badge: PIXI.Container;
}

type MapState = Pick<GameState, "territories" | "players">;

function centroid(points: number[]): PIXI.Point {
    let area = 0;
    let cx = 0;
    let cy = 0;
    for (let i = 0; i < points.length; i += 2) {
        const x0 = points[i];
        const y0 = points[i + 1];
        const x1 = points[(i + 2) % points.length];
        const y1 = points[(i + 3) % points.length];
        const cross = x0 * y1 - x1 * y0;
        area += cross;
        cx += (x0 + x1) * cross;
        cy += (y0 + y1) * cross;
    }
    area /= 2;
    return new PIXI.Point(cx / (6 * area), cy / (6 * area));
}

function lighten(color: number, amount: number): number {
    const r = (color >> 16) & 0xff;
    const g = (color >> 8) & 0xff;
    const b = color & 0xff;
    const f = (c: number) => Math.round(c + (255 - c) * amount);
    return (f(r) << 16) | (f(g) << 8) | f(b);
}

const FLOOD_MS = 700;
/** The last of several regions starts flooding this much later at most. */
const SPREAD_MS = 350;
const ATTACK_SECONDS = 0.45;
const BORDER = { width: 1.5, color: COLORS.border };

/** Small nudges so labels don't overlap in the crowded areas. */
const LABEL_OFFSETS: Record<RegionId, [number, number]> = {
    "sofia-city": [0, 0],
    "sofia-province": [-5, -55],
    "veliko-tarnovo": [-16, -10],
    targovishte: [2, 18],
    haskovo: [14, -8],
    pernik: [-4, 4],
};

/**
 * Renders the territory map. Emits `MapEvent.regionSelected` with the
 * region id when a selectable region is clicked.
 */
export class MapView extends PIXI.Container {
    private regions = new Map<RegionId, RegionView>();
    private selectable = new Set<RegionId>();
    private hovered: RegionId | null = null;
    private focus: RegionId | null = null;
    private state: MapState | null = null;
    private colors: Record<PlayerId, number> = {};
    private pulse = 0;
    private highlightLayer = new PIXI.Graphics();
    private effectLayer = new PIXI.Container();
    private sparkLayer = new PIXI.Container();
    private attack: {
        from: PIXI.Point;
        to: PIXI.Point;
        color: number;
        startedAt: number;
    } | null = null;
    private labelScale = 1;

    constructor(private ticker: PIXI.Ticker, public readonly mapScale = 1) {
        super();
        const shapeLayer = new PIXI.Container();
        const labelLayer = new PIXI.Container();
        this.addChild(
            shapeLayer,
            this.effectLayer,
            this.highlightLayer,
            labelLayer,
            this.sparkLayer
        );
        // Effects never get in the way of choosing a region.
        this.sparkLayer.eventMode = "none";

        for (const [id, raw] of Object.entries(BULGARIA_SHAPES)) {
            const points = raw.map((v) => v * mapScale);
            const shape = new PIXI.Graphics();
            shape.eventMode = "static";
            shape.hitArea = new PIXI.Polygon(points);
            shape.on("pointerover", () => this.setHovered(id));
            shape.on("pointerout", () => this.setHovered(null));
            shape.on("pointertap", () => {
                if (this.selectable.has(id)) {
                    this.emit(MapEvent.regionSelected, id);
                }
            });
            shapeLayer.addChild(shape);

            const c = centroid(points);
            const [ox, oy] = LABEL_OFFSETS[id] ?? [0, 0];
            c.set(c.x + ox, c.y + oy);

            const name = label("", 11, COLORS.text, {
                stroke: { color: 0xffffff, width: 3, join: "round" },
            });
            name.anchor.set(0.5, 0);
            name.position.set(c.x, c.y + 8);

            const badge = new PIXI.Container();
            badge.position.copyFrom(c);
            labelLayer.addChild(name, badge);

            this.regions.set(id, {
                id,
                shape,
                points,
                centroid: c,
                name,
                badge,
            });
        }

        this.ticker.add(this.animate, this);
    }

    get mapWidth() {
        return BULGARIA_SHAPE_SIZE.width * this.mapScale;
    }

    get mapHeight() {
        return BULGARIA_SHAPE_SIZE.height * this.mapScale;
    }

    regionCenter(id: RegionId): PIXI.Point {
        return this.regions.get(id).centroid.clone();
    }

    /** Who owns a region on screen (the state may already be ahead). */
    ownerOf(id: RegionId): PlayerId | null {
        return this.state.territories[id].ownerId;
    }

    setPlayerColors(colors: Record<PlayerId, number>) {
        this.colors = colors;
    }

    /** Re-renders ownership, capitals and walls from game state. */
    render(state: MapState) {
        this.state = state;
        for (const view of this.regions.values()) {
            this.drawRegion(view);
            this.drawBadge(view);
            view.name.text = regionName(view.id);
        }
    }

    setSelectable(ids: RegionId[]) {
        this.selectable = new Set(ids);
        for (const view of this.regions.values()) {
            view.shape.cursor = this.selectable.has(view.id)
                ? "pointer"
                : "default";
        }
        this.redrawAll();
    }

    /**
     * Animates regions changing hands: the new colour floods outward from
     * each region's centre with a shockwave ring and sparks, spreading from
     * the first region to the others. Then `apply` swaps in the real state
     * (in the same frame, so nothing flickers) and the badges pop in.
     */
    async conquer(ids: RegionId[], color: number, apply: () => void) {
        const origin = this.regions.get(ids[0]).centroid;
        const floods = ids.map((id) => {
            const view = this.regions.get(id);
            const { x, y } = view.centroid;
            let radius = 0;
            for (let i = 0; i < view.points.length; i += 2)
                radius = Math.max(
                    radius,
                    Math.hypot(view.points[i] - x, view.points[i + 1] - y)
                );
            const fill = new PIXI.Graphics()
                .poly(view.points)
                .fill({ color })
                .stroke(BORDER);
            const mask = new PIXI.Graphics();
            const ring = new PIXI.Graphics();
            fill.mask = mask;
            this.effectLayer.addChild(fill, mask, ring);
            return {
                id,
                x,
                y,
                radius: radius + 4,
                fill,
                mask,
                ring,
                delay: Math.min(
                    SPREAD_MS,
                    Math.hypot(x - origin.x, y - origin.y)
                ),
                sparked: false,
            };
        });
        const total = FLOOD_MS + Math.max(...floods.map((f) => f.delay));

        await tween(this.ticker, total, (progress) => {
            if (this.destroyed) return;
            for (const f of floods) {
                const t = (progress * total - f.delay) / FLOOD_MS;
                if (t < 0 || t > 1.1) continue;
                if (!f.sparked) this.burst(f.id, color);
                f.sparked = true;
                const eased = 1 - (1 - Math.min(1, t)) ** 3;
                f.mask
                    .clear()
                    .circle(f.x, f.y, f.radius * eased)
                    .fill(0xffffff);
                f.ring
                    .clear()
                    .circle(f.x, f.y, f.radius * (0.3 + 1.1 * eased))
                    .stroke({
                        width: 4,
                        color: lighten(color, 0.5),
                        alpha: Math.max(0, 1 - t),
                    });
            }
        });
        if (this.destroyed) return;

        apply();
        for (const f of floods) {
            f.fill.destroy();
            f.mask.destroy();
            f.ring.destroy();
        }
        await Promise.all(ids.map((id) => this.popBadge(id)));
    }

    /** The defender keeps the region: a shield ring closes around it. */
    async defend(id: RegionId, color: number) {
        const { x, y } = this.regions.get(id).centroid;
        void this.popBadge(id);
        await this.effect(450, (g, t) => {
            const eased = 1 - (1 - t) ** 3;
            g.circle(x, y, 90 - 50 * eased).stroke({
                width: 3 + 4 * eased,
                color,
                alpha: Math.sin(Math.PI * t),
            });
        });
    }

    /** A capital loses a shield, or a wall breaks: sparks and a jolt. */
    async hit(id: RegionId) {
        this.burst(id, COLORS.wrong);
        void this.popBadge(id);
        if (prefersCalm()) return;
        await tween(this.ticker, 400, (t) => {
            if (this.destroyed) return;
            const force = 7 * (1 - t) ** 2;
            this.pivot.set(
                Math.sin(t * 40) * force,
                Math.cos(t * 33) * force * 0.6
            );
        });
        if (!this.destroyed) this.pivot.set(0);
    }

    /** A few words rising from a region, e.g. the points it earned you. */
    float(id: RegionId, text: string) {
        const { x, y } = this.regions.get(id).centroid;
        const words = label(text, 20, COLORS.gold, {
            stroke: { color: 0xffffff, width: 5, join: "round" },
            fontWeight: "800",
        });
        words.anchor.set(0.5);
        this.addChild(words);
        void tween(this.ticker, 1100, (t) => {
            if (this.destroyed) return;
            words.position.set(x, y - (14 + 30 * easeOut(t)) * this.labelScale);
            words.scale.set(easeOutBack(Math.min(1, t * 4)) * this.labelScale);
            words.alpha = Math.min(1, (1 - t) * 3);
        }).then(() => !this.destroyed && words.destroy());
    }

    /** Draws an attack from the attacker's nearest region to the target. */
    showAttack(target: RegionId, attacker: PlayerId) {
        const to = this.regions.get(target).centroid;
        const from = BULGARIA.regions[target].neighbors
            .filter((id) => this.state.territories[id].ownerId === attacker)
            .map((id) => this.regions.get(id).centroid)
            .sort(
                (a, b) =>
                    Math.hypot(a.x - to.x, a.y - to.y) -
                    Math.hypot(b.x - to.x, b.y - to.y)
            )[0];
        this.attack = from
            ? { from, to, color: this.colors[attacker], startedAt: this.pulse }
            : null;
    }

    private async popBadge(id: RegionId) {
        const { badge } = this.regions.get(id);
        await tween(this.ticker, 350, (t) => {
            if (this.destroyed) return;
            badge.scale.set(easeOutBack(t) * this.labelScale);
        });
    }

    private burst(id: RegionId, color: number) {
        if (prefersCalm()) return;
        const { x, y } = this.regions.get(id).centroid;
        const sparks = Array.from({ length: 16 }, (_, i) => ({
            angle: ((i + Math.random()) / 16) * Math.PI * 2,
            reach: 35 + Math.random() * 45,
            size: 2 + Math.random() * 3.5,
            color: i % 3 ? color : COLORS.highlight,
        }));
        void this.effect(750, (g, t) => {
            for (const s of sparks) {
                const d = s.reach * easeOut(t);
                g.circle(
                    x + Math.cos(s.angle) * d,
                    y + Math.sin(s.angle) * d + 30 * t * t,
                    s.size * (1 - t)
                ).fill(s.color);
            }
        });
    }

    /** Runs a short drawing above the regions; `draw` gets t from 0 to 1. */
    private async effect(
        ms: number,
        draw: (g: PIXI.Graphics, t: number) => void
    ) {
        const g = new PIXI.Graphics();
        this.sparkLayer.addChild(g);
        await tween(this.ticker, ms, (t) => {
            if (!this.destroyed) draw(g.clear(), t);
        });
        if (!this.destroyed) g.destroy();
    }

    /**
     * Scales region names and badges (around their anchor points) so they
     * stay legible when the map itself is drawn small.
     */
    setLabelScale(scale: number) {
        this.labelScale = scale;
        for (const view of this.regions.values()) {
            view.name.scale.set(scale);
            view.badge.scale.set(scale);
            view.name.position.set(
                view.centroid.x,
                view.centroid.y + 8 * scale
            );
        }
    }

    setFocus(id: RegionId | null) {
        this.focus = id;
        if (!id) this.attack = null;
    }

    private setHovered(id: RegionId | null) {
        const previous = this.hovered;
        this.hovered = id;
        for (const r of [previous, id]) {
            if (r && this.regions.has(r)) this.drawRegion(this.regions.get(r));
        }
    }

    private redrawAll() {
        if (!this.state) return;
        for (const view of this.regions.values()) this.drawRegion(view);
    }

    private ownerColor(id: RegionId): number {
        const owner = this.state?.territories[id].ownerId;
        return owner ? this.colors[owner] ?? COLORS.land : COLORS.land;
    }

    private drawRegion(view: RegionView) {
        if (!this.state) return;
        let color = this.ownerColor(view.id);
        const isSelectable = this.selectable.has(view.id);
        if (isSelectable && !this.state.territories[view.id].ownerId)
            color = COLORS.highlight;
        if (isSelectable && this.hovered === view.id)
            color = lighten(color, 0.25);

        view.shape
            .clear()
            .poly(view.points)
            .fill({
                color,
                alpha: this.selectable.size && !isSelectable ? 0.5 : 1,
            })
            .stroke(BORDER);
    }

    private drawBadge(view: RegionView) {
        view.badge.removeChildren().forEach((c) => c.destroy());
        const t = this.state.territories[view.id];

        if (t.isCapital) {
            const castle = new PIXI.Graphics()
                // simple castle silhouette
                .rect(-9, -6, 18, 10)
                .rect(-9, -10, 4, 4)
                .rect(-2, -10, 4, 4)
                .rect(5, -10, 4, 4)
                .stroke({ width: 3, color: COLORS.border })
                .fill(COLORS.text);
            castle.position.set(0, -6);
            view.badge.addChild(castle);

            // HP pips
            for (let i = 0; i < 3; i++) {
                const pip = new PIXI.Graphics()
                    .circle(0, 0, 3.5)
                    .fill(i < t.hp ? COLORS.text : COLORS.border)
                    .stroke({ width: 1.5, color: COLORS.border })
                    .stroke({ width: 0.75, color: COLORS.text });
                pip.position.set(-9 + i * 9, 3);
                view.badge.addChild(pip);
            }
        }

        if (t.walled) {
            // a course of bricks, above the castle if there is one
            const wall = new PIXI.Graphics()
                .roundRect(-12, 0, 24, 10, 2)
                .stroke({ width: 3, color: COLORS.border })
                .fill(COLORS.text)
                .moveTo(-12, 5)
                .lineTo(12, 5)
                .moveTo(-4, 0)
                .lineTo(-4, 5)
                .moveTo(4, 0)
                .lineTo(4, 5)
                .moveTo(0, 5)
                .lineTo(0, 10)
                .stroke({ width: 1.25, color: COLORS.border });
            wall.position.set(0, t.isCapital ? -30 : -6);
            view.badge.addChild(wall);
        }
    }

    private animate(ticker: PIXI.Ticker) {
        this.pulse += ticker.deltaMS / 1000;
        const g = this.highlightLayer.clear();
        const alpha = 0.55 + 0.45 * Math.sin(this.pulse * 5);

        for (const id of this.selectable) {
            g.poly(this.regions.get(id).points).stroke({
                width: 3,
                color: COLORS.text,
                alpha,
            });
        }
        if (this.focus) {
            g.poly(this.regions.get(this.focus).points).stroke({
                width: 4,
                color: COLORS.text,
                alpha: 0.6 + 0.4 * Math.sin(this.pulse * 8),
            });
        }
        if (this.attack) this.drawAttack(g);
    }

    /** A curved line growing to the target, with dashes marching along it. */
    private drawAttack(g: PIXI.Graphics) {
        const { from, to, color, startedAt } = this.attack;
        const calm = prefersCalm();
        const age = this.pulse - startedAt;
        const reach = calm ? 1 : easeOut(Math.min(1, age / ATTACK_SECONDS));
        const bend = 0.22;
        const mid = {
            x: (from.x + to.x) / 2 + (to.y - from.y) * bend,
            y: (from.y + to.y) / 2 - (to.x - from.x) * bend,
        };
        const at = (t: number) => ({
            x: (1 - t) ** 2 * from.x + 2 * t * (1 - t) * mid.x + t * t * to.x,
            y: (1 - t) ** 2 * from.y + 2 * t * (1 - t) * mid.y + t * t * to.y,
        });
        const line = (a: number, b: number) => {
            const start = at(a);
            g.moveTo(start.x, start.y);
            for (let i = 1; i <= 8; i++) {
                const p = at(a + ((b - a) * i) / 8);
                g.lineTo(p.x, p.y);
            }
            return g;
        };
        line(0, reach).stroke({
            width: 9,
            color: COLORS.border,
            cap: "round",
        });
        line(0, reach).stroke({ width: 5, color, cap: "round" });
        const phase = calm ? 0 : (age * 0.8) % 0.2;
        for (let d = phase; d < reach - 0.08; d += 0.2)
            line(d, d + 0.08).stroke({
                width: 2,
                color: COLORS.border,
                cap: "round",
            });
        const tip = at(reach);
        g.circle(tip.x, tip.y, 8)
            .fill(color)
            .stroke({ width: 2.5, color: COLORS.border });
    }

    destroy(options?: PIXI.DestroyOptions) {
        this.ticker.remove(this.animate, this);
        super.destroy(options);
    }
}

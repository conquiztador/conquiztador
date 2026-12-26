import { useEffect, useState } from "react";

/** The player asked their system for less motion: skip showy effects. */
export function prefersCalm(): boolean {
    return (
        typeof matchMedia !== "function" ||
        matchMedia("(prefers-reduced-motion: reduce)").matches
    );
}

/** Counts up from 0 to `target` when it first appears. */
export function useCountUp(target: number, ms = 900): number {
    const [value, setValue] = useState(() => (prefersCalm() ? target : 0));
    useEffect(() => {
        if (prefersCalm()) {
            setValue(target);
            return;
        }
        const start = performance.now();
        let id = requestAnimationFrame(function tick(now) {
            const t = Math.min(1, Math.max(0, now - start) / ms);
            setValue(Math.round(target * (1 - (1 - t) ** 3)));
            if (t < 1) id = requestAnimationFrame(tick);
        });
        return () => cancelAnimationFrame(id);
    }, [target, ms]);
    return value;
}

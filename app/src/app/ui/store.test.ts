import { describe, expect, it } from "@jest/globals";

import { createStore, css } from "./store";

describe("createStore", () => {
    it("replaces the state with a value or an updater", () => {
        const store = createStore({ count: 1 });

        store.set({ count: 5 });
        expect(store.get()).toEqual({ count: 5 });

        store.set((prev) => ({ count: prev.count + 1 }));
        expect(store.get()).toEqual({ count: 6 });
    });
});

describe("css", () => {
    it("formats Pixi colours as CSS hex, keeping leading zeros", () => {
        expect(css(0x2f80ed)).toBe("#2f80ed");
        expect(css(0x0000ff)).toBe("#0000ff");
        expect(css(0)).toBe("#000000");
    });
});

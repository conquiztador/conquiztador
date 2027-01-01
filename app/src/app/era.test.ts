/** @jest-environment jsdom */
import { afterEach, describe, expect, it, jest } from "@jest/globals";

import { colors, playerColors } from "app/game/ui";
import { setLanguage, t } from "app/i18n";
import { onEraChange, setEra } from "./era";

afterEach(() => {
    setEra("modern");
    setLanguage("en");
});

describe("historic eras", () => {
    it("changes the wording in both languages, and back", () => {
        expect(t().gameOver.victory).toBe("Victory!");
        setEra("medieval");
        expect(t().gameOver.victory).toBe("Hail the conqueror!");
        const you = { name: "You", you: true };
        expect(t().status.conquers(you, "Wessex")).toBe(
            "Wessex has fallen!\nYour banner flies over it"
        );
        setLanguage("bg");
        expect(t().gameOver.victory).toBe("Слава на победителя!");
        setEra("modern");
        expect(t().gameOver.victory).toBe("Победа!");
    });

    it("keeps messages without a medieval version", () => {
        const { bots } = t().players;
        setEra("medieval");
        expect(t().players.bots).toBe(bots);
        expect(t().players.neutral).toBe("Local lord");
        expect(t().battle.submit).toBe("Submit");
        expect(t().gameOver.mainMenu).toBe("Main menu");
    });

    it("switches colours and marks the page for CSS", () => {
        const modern = colors();
        const seats = playerColors().length;
        setEra("medieval");
        expect(document.documentElement.dataset.era).toBe("medieval");
        expect(colors()).not.toEqual(modern);
        expect(playerColors()).toHaveLength(seats);
    });

    it("has an ancient look and wording of its own", () => {
        setEra("medieval");
        const medieval = colors();
        setEra("ancient");
        expect(document.documentElement.dataset.era).toBe("ancient");
        expect(colors()).not.toEqual(medieval);
        expect(t().gameOver.victory).toBe("Triumph!");
        expect(t().hud.round(2, 5)).toBe("Year 2/5");
        setLanguage("bg");
        expect(t().hud.round(2, 5)).toBe("Година 2/5");
    });

    it("has a World War I look and wording of its own", () => {
        setEra("ancient");
        const ancient = colors();
        setEra("worldWar1");
        expect(document.documentElement.dataset.era).toBe("worldWar1");
        expect(colors()).not.toEqual(ancient);
        expect(t().hud.round(2, 5)).toBe("Offensive 2/5");
        setLanguage("bg");
        expect(t().hud.round(2, 5)).toBe("Настъпление 2/5");
    });

    it("has a Napoleonic look and wording of its own", () => {
        setEra("medieval");
        const medieval = colors();
        setEra("napoleonic");
        expect(document.documentElement.dataset.era).toBe("napoleonic");
        expect(colors()).not.toEqual(medieval);
        expect(t().hud.round(2, 5)).toBe("War 2/5");
        setLanguage("bg");
        expect(t().hud.round(2, 5)).toBe("Война 2/5");
    });

    it("has a World War II look and wording of its own", () => {
        setEra("worldWar1");
        const worldWar1 = colors();
        setEra("worldWar2");
        expect(document.documentElement.dataset.era).toBe("worldWar2");
        expect(colors()).not.toEqual(worldWar1);
        expect(t().hud.round(2, 5)).toBe("Operation 2/5");
        setLanguage("bg");
        expect(t().hud.round(2, 5)).toBe("Операция 2/5");
    });

    it("tells listeners only about real changes", () => {
        const listener = jest.fn();
        const stop = onEraChange(listener);
        setEra("modern");
        setEra("medieval");
        stop();
        setEra("modern");
        expect(listener.mock.calls).toEqual([["medieval"]]);
    });
});

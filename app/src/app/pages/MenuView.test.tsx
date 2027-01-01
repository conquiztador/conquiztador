/** @jest-environment jsdom */
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";
import {
    act,
    cleanup,
    fireEvent,
    render,
    screen,
} from "@testing-library/react";

import { setLanguage } from "app/i18n";
import { menuStore, MenuView } from "./MenuView";

const INITIAL = menuStore.get();

beforeEach(() => setLanguage("en"));

afterEach(() => {
    cleanup();
    menuStore.set(INITIAL);
});

describe("MenuView", () => {
    it("renders nothing until shown", () => {
        const { container } = render(<MenuView />);

        expect(container.innerHTML).toBe("");
    });

    it("starts a new game or opens multiplayer", () => {
        const onNewGame = jest.fn();
        const onMultiplayer = jest.fn();
        menuStore.set({
            ...INITIAL,
            visible: true,
            onNewGame,
            onMultiplayer,
        });
        render(<MenuView />);

        fireEvent.click(screen.getByRole("button", { name: "New game" }));
        expect(onNewGame.mock.calls).toEqual([["modern"]]);
        expect(onMultiplayer).not.toHaveBeenCalled();

        fireEvent.click(screen.getByRole("button", { name: "Multiplayer" }));
        expect(onMultiplayer).toHaveBeenCalledTimes(1);
    });

    it("leads to the leaderboards and the settings", () => {
        const onPage = jest.fn();
        menuStore.set({ ...INITIAL, visible: true, onPage });
        render(<MenuView />);

        fireEvent.click(screen.getByRole("button", { name: "Leaderboards" }));
        fireEvent.click(screen.getByRole("button", { name: "Settings" }));
        expect(onPage.mock.calls).toEqual([["leaderboard"], ["settings"]]);
    });

    it("offers the historic modes, saying what they are", () => {
        const onNewGame = jest.fn();
        menuStore.set({ ...INITIAL, visible: true, onNewGame });
        render(<MenuView />);

        const button = screen.getByRole("button", { name: "Medieval mode" });
        expect(button.textContent).toMatch(/the Balkans, Europe/);
        fireEvent.click(button);
        fireEvent.click(screen.getByRole("button", { name: "Ancient mode" }));
        for (const name of [
            "Napoleonic mode",
            "World War I mode",
            "World War II mode",
        ])
            fireEvent.click(screen.getByRole("button", { name }));
        expect(onNewGame.mock.calls).toEqual([
            ["medieval"],
            ["ancient"],
            ["napoleonic"],
            ["worldWar1"],
            ["worldWar2"],
        ]);
    });

    it("follows the language", () => {
        menuStore.set({ ...INITIAL, visible: true });
        render(<MenuView />);

        act(() => setLanguage("bg"));

        expect(screen.getByRole("button", { name: "Нова игра" })).toBeTruthy();
    });
});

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
import { landingStore, LandingView } from "./LandingView";

const INITIAL = landingStore.get();

beforeEach(() => setLanguage("en"));

afterEach(() => {
    cleanup();
    landingStore.set(INITIAL);
});

describe("LandingView", () => {
    it("renders nothing until shown", () => {
        const { container } = render(<LandingView />);

        expect(container.innerHTML).toBe("");
    });

    it("starts a new game, in any mode, or opens multiplayer", () => {
        const onNewGame = jest.fn();
        const onMultiplayer = jest.fn();
        const onPage = jest.fn();
        landingStore.set({ visible: true, onNewGame, onMultiplayer, onPage });
        render(<LandingView />);

        screen
            .getAllByRole("button", { name: "New game" })
            .forEach((button) => fireEvent.click(button));
        fireEvent.click(screen.getByRole("button", { name: "Medieval" }));
        expect(onNewGame.mock.calls).toEqual([
            ["modern"],
            ["modern"],
            ["medieval"],
        ]);

        fireEvent.click(screen.getByRole("button", { name: "Multiplayer" }));
        expect(onMultiplayer).toHaveBeenCalledTimes(1);

        fireEvent.click(screen.getByRole("button", { name: "Leaderboards" }));
        fireEvent.click(screen.getByRole("button", { name: "Settings" }));
        expect(onPage.mock.calls).toEqual([["leaderboard"], ["settings"]]);
    });

    it("shows text and screenshots in the player's language", () => {
        landingStore.set({ ...INITIAL, visible: true });
        const { container } = render(<LandingView />);
        const first = () => container.querySelector("img")?.getAttribute("src");
        expect(first()).toBe("/landing/target-en.webp");

        act(() => setLanguage("bg"));

        expect(first()).toBe("/landing/target-bg.webp");
        expect(
            screen.getAllByRole("button", { name: "Нова игра" })
        ).toHaveLength(2);
    });
});

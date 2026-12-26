/** @jest-environment jsdom */
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { MatchSnapshot } from "@conquiztador/core";

import { setLanguage, setLocalPlayerId } from "app/i18n";
import { gameOverStore, GameOverView, GameOverViewState } from "./GameOverView";

const INITIAL = gameOverStore.get();

function snapshot(winners: string[]): MatchSnapshot {
    const owned = (ownerId: string | null, i: number) => [
        `r${i}`,
        { regionId: `r${i}`, ownerId, hp: 1, isCapital: false, walled: false },
    ];
    return ({
        winners,
        players: [
            { id: "u-me", name: "ivan", kind: "human", eliminated: false },
            { id: "bot-2", name: "Krum", kind: "bot", eliminated: false },
            { id: "u-3", name: "maria", kind: "human", eliminated: true },
        ],
        territories: Object.fromEntries(
            ["u-me", "bot-2", "bot-2", null].map(owned)
        ),
    } as unknown) as MatchSnapshot;
}

function show(winners: string[], state: Partial<GameOverViewState> = {}) {
    gameOverStore.set({
        ...INITIAL,
        visible: true,
        you: "u-me",
        state: snapshot(winners),
        ...state,
    });
    render(<GameOverView />);
}

const title = () => screen.getByRole("heading").textContent;

beforeEach(() => {
    setLanguage("en");
    setLocalPlayerId("u-me");
});

afterEach(() => {
    cleanup();
    gameOverStore.set(INITIAL);
});

describe("GameOverView", () => {
    it("renders nothing until shown", () => {
        const { container } = render(<GameOverView />);

        expect(container.innerHTML).toBe("");
    });

    it("ranks the players by regions and shows your points", () => {
        show(["bot-2"], { earned: 1250 });

        expect(title()).toBe("Krum wins");
        expect(
            screen.getAllByRole("listitem").map((r) => r.textContent)
        ).toEqual(["Krum2 regions", "You1 region", "mariaeliminated"]);
        expect(screen.getByText("+1,250 points")).toBeTruthy();
    });

    it("celebrates your win", () => {
        show(["u-me"]);

        expect(title()).toBe("Victory!");
    });

    it("calls several winners a draw", () => {
        show(["u-me", "bot-2"]);

        expect(title()).toBe("It's a draw!");
    });

    it("offers a new match, or the room after multiplayer", () => {
        const onAgain = jest.fn();
        const onMenu = jest.fn();
        show(["u-me"], { onAgain, onMenu });
        fireEvent.click(screen.getByRole("button", { name: "Play again" }));
        fireEvent.click(screen.getByRole("button", { name: "Main menu" }));
        expect(onAgain).toHaveBeenCalledTimes(1);
        expect(onMenu).toHaveBeenCalledTimes(1);

        cleanup();
        show(["u-me"], { solo: false });
        expect(
            screen.getByRole("button", { name: "Back to the room" })
        ).toBeTruthy();
    });
});

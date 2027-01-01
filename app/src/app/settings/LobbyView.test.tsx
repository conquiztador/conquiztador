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
import { Difficulty, MapEra } from "@conquiztador/core";

import { setLanguage } from "app/i18n";
import { loadLobbySettings, lobbyStore, LobbyView } from "./LobbyView";
import { DEFAULT_LOBBY } from "./matchSettings";

const STORAGE_KEY = "conquiztador.lobby";

let onStart: jest.Mock;
let onBack: jest.Mock;

function open(era: MapEra = "modern") {
    render(<LobbyView />);
    act(() => lobbyStore.set({ visible: true, era, onStart, onBack }));
}

const button = (name: string) => screen.getByRole("button", { name });
const start = () => button("Start") as HTMLButtonElement;
const roundsInput = () => screen.getByRole("spinbutton") as HTMLInputElement;

beforeEach(() => {
    localStorage.clear();
    setLanguage("en");
    onStart = jest.fn();
    onBack = jest.fn();
});

afterEach(() => {
    cleanup();
    lobbyStore.set({
        visible: false,
        era: "modern",
        onStart: jest.fn(),
        onBack: jest.fn(),
    });
});

describe("LobbyView", () => {
    it("renders nothing until shown", () => {
        const { container } = render(<LobbyView />);

        expect(container.innerHTML).toBe("");
    });

    it("starts with the defaults", () => {
        open();

        fireEvent.click(start());

        expect(onStart).toHaveBeenCalledWith(DEFAULT_LOBBY);
    });

    it("starts with the chosen settings and remembers them", () => {
        open();

        fireEvent.click(button("4"));
        fireEvent.click(button("Hard"));
        fireEvent.click(button("Long · 7"));
        fireEvent.click(button("Random"));
        fireEvent.change(screen.getByRole("combobox"), {
            target: { value: "reward" },
        });
        fireEvent.click(start());

        const chosen = {
            opponents: 4,
            difficulty: Difficulty.Hard,
            rounds: 7,
            placement: "random",
            powerUps: { ...DEFAULT_LOBBY.powerUps, mode: "reward" },
            category: DEFAULT_LOBBY.category,
            neutralForces: DEFAULT_LOBBY.neutralForces,
            maps: DEFAULT_LOBBY.maps,
        };
        expect(onStart).toHaveBeenCalledWith(chosen);
        expect(loadLobbySettings()).toEqual(chosen);
    });

    it("reopens with the remembered settings", () => {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({ ...DEFAULT_LOBBY, opponents: 3, rounds: 11 })
        );
        open();

        expect(button("3").className).toBe("selected");
        expect(roundsInput().value).toBe("11");
    });

    it("accepts a custom round count", () => {
        open();

        fireEvent.change(roundsInput(), { target: { value: "12" } });
        fireEvent.click(start());

        expect(onStart.mock.calls[0][0]).toMatchObject({ rounds: 12 });
    });

    it("blocks starting with an invalid round count", () => {
        open();

        fireEvent.change(roundsInput(), { target: { value: "99" } });

        expect(start().disabled).toBe(true);
        expect(roundsInput().getAttribute("aria-invalid")).toBe("true");
        expect(
            screen.getByText("Enter a whole number from 1 to 15.")
        ).toBeTruthy();

        fireEvent.submit(start().closest("form"));
        expect(onStart).not.toHaveBeenCalled();

        fireEvent.blur(roundsInput());
        expect(roundsInput().value).toBe(String(DEFAULT_LOBBY.rounds));
        expect(start().disabled).toBe(false);
    });

    it("keeps at least one power-up kind in play", () => {
        open();
        const boxes = () =>
            screen.getAllByRole("checkbox") as HTMLInputElement[];

        for (const box of boxes().slice(1)) fireEvent.click(box);

        expect(boxes().filter((b) => b.checked)).toHaveLength(1);
        expect(boxes()[0].disabled).toBe(true);
    });

    it("hides the power-up kinds when power-ups are off", () => {
        open();

        fireEvent.change(screen.getByRole("combobox"), {
            target: { value: "none" },
        });

        expect(screen.queryAllByRole("checkbox")).toHaveLength(0);
        expect(screen.getByText("No power-ups in this match.")).toBeTruthy();
    });

    it("explains medieval mode and lets you pick its map", () => {
        open("medieval");

        expect(
            screen.getByRole("heading", { name: "Medieval mode" })
        ).toBeTruthy();
        expect(screen.getByText(/Historic realms, thrones/)).toBeTruthy();
        fireEvent.click(button("British Isles"));
        expect(screen.getByText(/^33 Saxon, Welsh/)).toBeTruthy();
        fireEvent.click(start());

        expect(onStart.mock.calls[0][0]).toMatchObject({
            maps: {
                ancient: "mediterranean",
                medieval: "britishIsles",
                napoleonic: "europe1812",
                worldWar1: "europe1914",
                worldWar2: "europe1939",
            },
        });
    });

    it("offers the small map in the classic mode", () => {
        open();

        fireEvent.click(button("Small Bulgaria"));
        fireEvent.click(button("Start"));

        expect(onStart).toHaveBeenCalledWith(
            expect.objectContaining({
                maps: { ...DEFAULT_LOBBY.maps, modern: "bulgariaSmall" },
            })
        );
    });

    it("goes back", () => {
        open();

        fireEvent.click(button("Back"));

        expect(onBack).toHaveBeenCalled();
        expect(onStart).not.toHaveBeenCalled();
    });
});

describe("loadLobbySettings", () => {
    it("falls back to the defaults for broken storage", () => {
        localStorage.setItem(STORAGE_KEY, "{not json");

        expect(loadLobbySettings()).toEqual(DEFAULT_LOBBY);
    });
});

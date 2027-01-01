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
    within,
} from "@testing-library/react";
import type { PowerUpInventory } from "@conquiztador/core";

import { setLanguage, setLocalPlayerId } from "app/i18n";
import { HudPlayer, matchHud, MatchHudState } from "./MatchHud";
import { MatchHudView } from "./MatchHudView";
import { PowerUpToast } from "./PowerUpBar";
import {
    clearToast,
    powerUpStore,
    PowerUpViewState,
    showToast,
} from "./PowerUps";

const ONE_EACH: PowerUpInventory = {
    fiftyFifty: 1,
    rangeFinder: 1,
    fortify: 1,
    extraTime: 1,
    scout: 1,
};

const HUD_INITIAL = matchHud.get();
const POWER_UPS_INITIAL = powerUpStore.get();

function player(overrides: Partial<HudPlayer> = {}): HudPlayer {
    return {
        id: "u-me",
        name: "ivan",
        color: 0x2f80ed,
        isBot: false,
        avatar: "",
        regions: 4,
        capitalHp: 3,
        eliminated: false,
        active: true,
        charges: null,
        ...overrides,
    };
}

function showHud(state: Partial<MatchHudState> = {}) {
    render(<MatchHudView />);
    act(() =>
        matchHud.set({
            ...HUD_INITIAL,
            visible: true,
            round: 2,
            rounds: 5,
            message: (m) => m.status.yourTurn,
            players: [player()],
            ...state,
        })
    );
}

function powerUps(state: Partial<PowerUpViewState>) {
    act(() => powerUpStore.set({ ...POWER_UPS_INITIAL, ...state }));
}

const button = (name: string | RegExp) =>
    screen.getByRole("button", { name }) as HTMLButtonElement;

beforeEach(() => {
    setLanguage("en");
    setLocalPlayerId("u-me");
});

afterEach(() => {
    cleanup();
    matchHud.set(HUD_INITIAL);
    powerUpStore.set(POWER_UPS_INITIAL);
    clearToast();
});

describe("MatchHudView", () => {
    it("renders nothing while hidden", () => {
        const { container } = render(<MatchHudView />);

        expect(container.innerHTML).toBe("");
    });

    it("shows the avatars players chose", () => {
        showHud({
            players: [
                player({ avatar: "owl" }),
                player({ id: "b", name: "b" }),
            ],
        });

        const avatars = screen
            .getAllByRole("listitem")
            .map((li) => li.querySelectorAll(".avatar").length);
        expect(avatars).toEqual([1, 0]);
    });

    it("shows the round, the status and the standings", () => {
        showHud({
            players: [
                player(),
                player({
                    id: "bot-2",
                    name: "Krum",
                    isBot: true,
                    active: false,
                    regions: 2,
                    capitalHp: 1,
                }),
                player({ id: "u-3", name: "maria", eliminated: true }),
            ],
        });

        expect(screen.getByText("Round 2/5")).toBeTruthy();
        expect(
            screen.getByText("Your turn — choose a region to attack")
        ).toBeTruthy();
        const rows = screen.getAllByRole("listitem");
        expect(rows.map((r) => r.className)).toEqual([
            "hud-player active",
            "hud-player",
            "hud-player active eliminated",
        ]);
        expect(rows[0].textContent).toBe("You4");
        expect(
            within(rows[0]).getByLabelText("Capital shields: 3")
        ).toBeTruthy();
        expect(rows[1].textContent).toBe("Krum2");
        expect(
            within(rows[1]).getByLabelText("Capital shields: 1")
        ).toBeTruthy();
        expect(rows[2].textContent).toBe("mariaout");
    });

    it("counts each player's power-up charges", () => {
        showHud({ players: [player({ charges: ONE_EACH })] });

        const charges = screen.getByTitle(/^Power-ups:/);
        expect(charges.textContent).toBe("5");
        expect(charges.title).toContain("Scout: 1");
    });

    it("shows round 1 before the first round starts", () => {
        showHud({ round: 0 });

        expect(screen.getByText("Round 1/5")).toBeTruthy();
    });

    it("quits from the side panel or the top bar", () => {
        const onQuit = jest.fn();
        showHud({ onQuit });
        fireEvent.click(button("Quit"));

        act(() =>
            matchHud.set((s) => ({
                ...s,
                layout: { kind: "top", barHeight: 80, playersTop: 400 },
            }))
        );
        expect(document.querySelector(".hud-top")).toBeTruthy();
        expect(
            (document.querySelector(".hud-bottom") as HTMLElement).style.top
        ).toBe("400px");
        fireEvent.click(button("Quit"));

        expect(onQuit).toHaveBeenCalledTimes(2);
    });

    it("counts down to the deadline, urgently at the end", () => {
        jest.useFakeTimers();
        try {
            showHud({ deadline: performance.now() + 7000 });
            expect(screen.getByText("7s").className).toBe("hud-timer");

            act(() => jest.advanceTimersByTime(2500));
            expect(screen.getByText("5s").className).toBe("hud-timer urgent");

            act(() => jest.advanceTimersByTime(10_000));
            expect(screen.getByText("0s")).toBeTruthy();
        } finally {
            jest.useRealTimers();
        }
    });
});

describe("HUD power-up bar", () => {
    it("is hidden when power-ups are off or you have none", () => {
        showHud();
        powerUps({ enabled: ["scout"], charges: null });
        expect(screen.queryByLabelText("Power-ups")).toBeNull();

        powerUps({ enabled: [], charges: ONE_EACH });
        expect(screen.queryByLabelText("Power-ups")).toBeNull();
    });

    it("offers Fortify and Scout on your turn only", () => {
        const onUse = jest.fn();
        showHud();
        powerUps({
            enabled: ["fortify", "scout", "fiftyFifty"],
            charges: ONE_EACH,
            onUse,
        });
        expect(button("Scout (1)").disabled).toBe(true);

        powerUps({
            enabled: ["fortify", "scout", "fiftyFifty"],
            charges: ONE_EACH,
            target: { fortifiable: 2, scouted: false },
            onUse,
        });
        expect(button("Fortify (1)").disabled).toBe(false);
        // Question aids are used in the battle, not from the HUD.
        expect(button("50/50 (1)").disabled).toBe(true);

        fireEvent.click(button("Scout (1)"));
        expect(onUse).toHaveBeenCalledWith("scout");
    });

    it("turns Fortify into Cancel while choosing a region", () => {
        const onUse = jest.fn();
        showHud();
        powerUps({
            enabled: ["fortify", "scout"],
            charges: ONE_EACH,
            target: { fortifiable: 2, scouted: false },
            fortifying: true,
            onUse,
        });

        expect(button("Scout (1)").disabled).toBe(true);
        fireEvent.click(button("Cancel (1)"));
        expect(onUse).toHaveBeenCalledWith("fortify");
    });

    it("blocks uses while one waits for the server, and empty kinds", () => {
        showHud();
        powerUps({
            enabled: ["fortify", "scout"],
            charges: { ...ONE_EACH, fortify: 0 },
            target: { fortifiable: 2, scouted: false },
            pending: "scout",
        });

        expect(button("Scout (1)").disabled).toBe(true);
        expect(button("Fortify (0)").className).toContain("empty");
    });

    it("shows what Scout revealed", () => {
        showHud();
        powerUps({
            enabled: ["scout"],
            charges: ONE_EACH,
            scouted: { category: "History" },
        });
        expect(screen.getByText(/Next question: History/)).toBeTruthy();

        powerUps({
            enabled: ["scout"],
            charges: ONE_EACH,
            scouted: { category: null },
        });
        expect(screen.getByText(/Next question: no category/)).toBeTruthy();
    });
});

describe("PowerUpToast", () => {
    it("shows news for a while", () => {
        jest.useFakeTimers();
        try {
            render(<PowerUpToast />);
            expect(screen.queryByRole("status")).toBeNull();

            act(() =>
                showToast((m) =>
                    m.powerUps.used({ name: "Krum", you: false }, "50/50")
                )
            );
            expect(screen.getByRole("status").textContent).toBe(
                "Krum used 50/50"
            );

            act(() => jest.advanceTimersByTime(2600));
            expect(screen.queryByRole("status")).toBeNull();
        } finally {
            jest.useRealTimers();
        }
    });

    it("a newer toast isn't cut short by the older one's timer", () => {
        jest.useFakeTimers();
        try {
            render(<PowerUpToast />);
            act(() => showToast(() => "first"));
            act(() => jest.advanceTimersByTime(2000));
            act(() => showToast(() => "second"));

            act(() => jest.advanceTimersByTime(1000));
            expect(screen.getByRole("status").textContent).toBe("second");
        } finally {
            jest.useRealTimers();
        }
    });
});

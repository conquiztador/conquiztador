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
import type { PowerUpInventory } from "@conquiztador/core";

import { setLanguage, setLocalPlayerId } from "app/i18n";
import {
    BattleInfo,
    BattleOverlay,
    battleStore,
    Combatant,
} from "./BattleOverlay";
import { BattleOverlayView } from "./BattleOverlayView";
import { powerUpStore } from "./PowerUps";

const LIMIT = 10_000;
const MCQ = {
    text: "Capital of Bulgaria?",
    category: "Geography",
    options: ["Plovdiv", "Sofia", "Varna", "Burgas"],
};
const NUMERIC = { text: "How many provinces?" };
const ONE_EACH: PowerUpInventory = {
    fiftyFifty: 1,
    rangeFinder: 1,
    fortify: 1,
    extraTime: 1,
    scout: 1,
};

const ME = { id: "u-me", name: "ivan", color: 0x2f80ed, isHuman: true };
const NEUTRAL: Combatant = {
    id: null,
    name: "",
    color: 0x8a8f98,
    isHuman: false,
};
const KRUM = { id: "bot-2", name: "Krum", color: 0xeb5757, isHuman: false };

function info(overrides: Partial<BattleInfo> = {}): BattleInfo {
    return {
        attacker: ME,
        defender: NEUTRAL,
        targetId: "plovdiv",
        isCapital: false,
        capitalHp: 1,
        chainIndex: 1,
        walled: false,
        ...overrides,
    };
}

const BATTLE_INITIAL = battleStore.get();
const POWER_UPS_INITIAL = powerUpStore.get();
let overlay: BattleOverlay;

/** Lets `ms` of (fake) time pass, flushing React updates. */
async function pass(ms: number) {
    await act(async () => {
        jest.advanceTimersByTime(ms);
    });
}

/** Calls the overlay the way the match screen does, inside act(). */
function run<T>(call: () => T): T {
    let result: T;
    act(() => {
        result = call();
    });
    return result;
}

async function opened(battle: BattleInfo = info()) {
    render(<BattleOverlayView />);
    const opening = run(() => overlay.open(battle));
    await pass(1600);
    await opening;
}

const button = (name: string | RegExp) =>
    screen.getByRole("button", { name }) as HTMLButtonElement;

beforeEach(() => {
    jest.useFakeTimers();
    setLanguage("en");
    setLocalPlayerId("u-me");
    overlay = new BattleOverlay();
});

afterEach(() => {
    cleanup();
    overlay.close();
    jest.useRealTimers();
    battleStore.set(BATTLE_INITIAL);
    powerUpStore.set(POWER_UPS_INITIAL);
});

describe("header", () => {
    it("names the sides and the region", async () => {
        await opened();

        expect(screen.getByText("You")).toBeTruthy();
        expect(screen.getByText("Neutral")).toBeTruthy();
        expect(screen.getByText("Battle for Plovdiv")).toBeTruthy();
    });

    it("marks capital sieges and walls", async () => {
        await opened(
            info({
                defender: KRUM,
                isCapital: true,
                capitalHp: 2,
                chainIndex: 2,
                walled: true,
            })
        );

        expect(screen.getByText("Krum")).toBeTruthy();
        expect(
            screen.getByText(
                /^Battle for Plovdiv\s+·\s+Capital siege — battle 2, 2 shields left\s+·\s+Walled$/
            )
        ).toBeTruthy();
    });

    it("disappears when closed", async () => {
        await opened();

        act(() => overlay.close());

        expect(screen.queryByText("Battle for Plovdiv")).toBeNull();
    });
});

describe("announcements", () => {
    it("shows the text for a while", async () => {
        await opened();

        const announcing = run(() =>
            overlay.announce((m) => m.status.tieBreaker)
        );
        await pass(0);
        expect(screen.getByText(/Tie-breaker/)).toBeTruthy();
        await pass(1600);
        await announcing;
    });
});

describe("multiple choice", () => {
    it("takes your answer by click, with its response time", async () => {
        await opened();
        const answer = run(() => overlay.askMcq(MCQ, "attacker", null, LIMIT));
        await pass(1500);

        expect(screen.getByText("Capital of Bulgaria?")).toBeTruthy();
        expect(
            screen.getByText(/^Phase 1 · Multiple choice\s+·\s+Geography$/)
        ).toBeTruthy();
        fireEvent.click(button("2. Sofia"));

        await expect(answer).resolves.toEqual({
            optionIndex: 1,
            responseTimeMs: 1500,
        });
        expect(button("1. Plovdiv").disabled).toBe(true);
    });

    it("takes your answer by number key", async () => {
        await opened();
        const answer = run(() => overlay.askMcq(MCQ, "attacker", null, LIMIT));
        await pass(0);

        fireEvent.keyDown(window, { key: "9" });
        fireEvent.keyDown(window, { key: "3" });

        await expect(answer).resolves.toMatchObject({ optionIndex: 2 });
    });

    it("gives up when time runs out", async () => {
        await opened();
        const answer = run(() => overlay.askMcq(MCQ, "attacker", null, LIMIT));
        await pass(LIMIT - 3500);
        expect(screen.getByText(/^4s left/)).toBeTruthy();

        await pass(3500);

        await expect(answer).resolves.toBeNull();
        expect(button("2. Sofia").disabled).toBe(true);
    });

    it("says when the opponent has answered", async () => {
        await opened(info({ defender: KRUM }));
        run(() => overlay.askMcq(MCQ, "attacker", null, LIMIT));
        await pass(0);
        expect(screen.getByText(/Opponent is thinking/)).toBeTruthy();

        act(() => overlay.opponentAnswered());
        await pass(20);

        expect(screen.getByText(/Opponent has answered/)).toBeTruthy();
    });

    it("lets spectators watch without answering", async () => {
        await opened(info({ attacker: KRUM }));
        const answer = run(() => overlay.askMcq(MCQ, null, 3000, LIMIT));
        await pass(0);

        expect(
            screen.getByText("Krum and Neutral are answering…")
        ).toBeTruthy();
        expect(button("1. Plovdiv").disabled).toBe(true);
        await pass(LIMIT);
        await expect(answer).resolves.toBeNull();
    });

    it("reveals both answers", async () => {
        await opened();
        run(() => overlay.askMcq(MCQ, "attacker", null, LIMIT));
        await pass(0);
        fireEvent.click(button("1. Plovdiv"));

        const revealing = run(() =>
            overlay.revealMcq(1, {
                attacker: { optionIndex: 0, responseTimeMs: 900 },
            })
        );
        await pass(0);

        expect(
            screen.getByText(/^You: Wrong\s+·\s+Neutral: No answer$/)
        ).toBeTruthy();
        // Your chip marks the option you picked.
        expect(button(/Plovdiv/).textContent).toBe("Y1. Plovdiv");
        await pass(3500);
        await revealing;
    });

    describe("power-ups", () => {
        beforeEach(() => {
            powerUpStore.set({
                ...POWER_UPS_INITIAL,
                enabled: ["fiftyFifty", "extraTime", "rangeFinder"],
                charges: ONE_EACH,
                onUse: jest.fn(),
            });
        });

        it("offers 50/50 and Extra Time while you answer", async () => {
            await opened();
            run(() => overlay.askMcq(MCQ, "attacker", null, LIMIT));
            await pass(0);

            fireEvent.click(button("50/50 (1)"));
            expect(powerUpStore.get().onUse).toHaveBeenCalledWith("fiftyFifty");
            expect(
                screen.queryByRole("button", { name: /Range Finder/ })
            ).toBeNull();
        });

        it("50/50 takes away two options, which can't be picked", async () => {
            await opened();
            const answer = run(() =>
                overlay.askMcq(MCQ, "attacker", null, LIMIT)
            );
            await pass(0);

            act(() =>
                overlay.applyEffect({ kind: "fiftyFifty", removed: [3, 0] })
            );

            expect(button("1. Plovdiv").disabled).toBe(true);
            expect(button("4. Burgas").className).toContain("removed");
            expect(button("50/50 (1)").disabled).toBe(true);
            fireEvent.keyDown(window, { key: "1" });
            fireEvent.keyDown(window, { key: "3" });
            await expect(answer).resolves.toMatchObject({ optionIndex: 2 });
        });

        it("Extra Time extends your time", async () => {
            await opened();
            const answer = run(() =>
                overlay.askMcq(MCQ, "attacker", null, LIMIT)
            );
            await pass(1000);

            act(() =>
                overlay.applyEffect({ kind: "extraTime", bonusMs: 5000 })
            );
            await pass(LIMIT);
            fireEvent.click(button("2. Sofia"));

            await expect(answer).resolves.toEqual({
                optionIndex: 1,
                responseTimeMs: LIMIT + 1000,
            });
        });

        it("are hidden while spectating", async () => {
            await opened(info({ attacker: KRUM }));
            run(() => overlay.askMcq(MCQ, null, null, LIMIT));
            await pass(0);

            expect(screen.queryByRole("button", { name: /50\/50/ })).toBeNull();
        });
    });
});

describe("tie-breaker", () => {
    async function asked() {
        await opened(info({ defender: KRUM }));
        const answer = run(() =>
            overlay.askNumeric(NUMERIC, "attacker", null, LIMIT)
        );
        await pass(0);
        // Wrapped: returning the promise itself would make callers await it.
        return { answer };
    }

    it("takes a number from the pad", async () => {
        const { answer } = await asked();
        const submit = () =>
            document.querySelector(".numeric-submit") as HTMLButtonElement;
        expect(submit().disabled).toBe(true);

        for (const key of ["0", "2", "7", "Delete", "8"])
            fireEvent.click(button(key));
        expect(screen.getByText("28")).toBeTruthy();
        fireEvent.click(submit());

        await expect(answer).resolves.toMatchObject({ value: 28 });
        expect(screen.getByText("Locked in")).toBeTruthy();
    });

    it("takes a number from the keyboard", async () => {
        const { answer } = await asked();

        for (const key of ["1", "x", "2", "Backspace", "3", "4", "5", "6"])
            fireEvent.keyDown(window, { key });
        fireEvent.keyDown(window, { key: "Enter", ctrlKey: true });
        expect(screen.getByText("13,456")).toBeTruthy();
        fireEvent.keyDown(window, { key: "Enter" });

        await expect(answer).resolves.toMatchObject({ value: 13456 });
    });

    it("ignores Enter with nothing typed and caps the length", async () => {
        const { answer } = await asked();
        fireEvent.keyDown(window, { key: "Enter" });

        for (let i = 0; i < 12; i++) fireEvent.keyDown(window, { key: "9" });
        fireEvent.keyDown(window, { key: "Enter" });

        await expect(answer).resolves.toMatchObject({ value: 999_999_999 });
    });

    it("shows the Range Finder bracket", async () => {
        powerUpStore.set({
            ...POWER_UPS_INITIAL,
            enabled: ["rangeFinder"],
            charges: ONE_EACH,
        });
        await asked();
        expect(button("Range Finder (1)").disabled).toBe(false);

        act(() =>
            overlay.applyEffect({ kind: "rangeFinder", min: 20, max: 1500 })
        );

        expect(
            screen.getByText("The answer is between 20 and 1,500")
        ).toBeTruthy();
        expect(button("Range Finder (1)").disabled).toBe(true);
    });

    it("spectators see who is answering", async () => {
        await opened(info({ attacker: KRUM }));
        run(() => overlay.askNumeric(NUMERIC, null, null, LIMIT));
        await pass(0);

        expect(screen.getByText("…")).toBeTruthy();
        expect(button("1").disabled).toBe(true);
    });

    it("reveals the answers and the winner", async () => {
        await asked();

        const revealing = run(() =>
            overlay.revealNumeric(
                28,
                {
                    attacker: { value: 30, responseTimeMs: 4200 },
                    defender: { value: null, responseTimeMs: LIMIT + 1 },
                },
                "attacker"
            )
        );
        await pass(0);

        expect(screen.getByText("Correct answer: 28")).toBeTruthy();
        expect(
            screen.getByText(/^Answer 30\s+·\s+off by 2\s+·\s+4\.2s$/)
        ).toBeTruthy();
        expect(screen.getByText("No answer")).toBeTruthy();
        expect(screen.getByText("WINS")).toBeTruthy();
        await pass(4500);
        await revealing;
    });
});

describe("effects outside a question", () => {
    it("are ignored", async () => {
        await opened();
        const before = battleStore.get();

        overlay.applyEffect({ kind: "extraTime", bonusMs: 5000 });
        overlay.opponentAnswered();

        expect(battleStore.get()).toBe(before);
    });
});

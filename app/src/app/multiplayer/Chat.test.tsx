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
import type { RoomView, SeatView } from "@conquiztador/core";

import { BattleInfo, battleStore } from "app/game/components/BattleOverlay";
import { matchHud } from "app/game/components/MatchHud";
import { setLanguage } from "app/i18n";
import { ChatPanel, MatchChat } from "./Chat";
import { addChatMessage, chatRefused, chatStore } from "./chatStore";
import { gameClient, multiplayerStore } from "./GameClient";

const ME = { uuid: "u-me", displayName: "ann", avatar: "" };
const BOB = { uuid: "u-bob", displayName: "bob", avatar: "king" };
const INITIAL = {
    chat: chatStore.get(),
    hud: matchHud.get(),
    battle: battleStore.get(),
    multiplayer: multiplayerStore.get(),
};

let sendChat: jest.SpiedFunction<typeof gameClient.sendChat>;
beforeEach(() => {
    setLanguage("en");
    sendChat = jest
        .spyOn(gameClient, "sendChat")
        .mockImplementation(() => undefined);
});
afterEach(() => {
    cleanup();
    chatStore.set(INITIAL.chat);
    matchHud.set(INITIAL.hud);
    battleStore.set(INITIAL.battle);
    multiplayerStore.set(INITIAL.multiplayer);
    jest.restoreAllMocks();
});

let id = 0;
const bobSays = (text: string) =>
    act(() => addChatMessage({ id: ++id, from: BOB, text }, false));
const field = () =>
    screen.getByLabelText("Write a message") as HTMLInputElement;

describe("ChatPanel", () => {
    it("shows messages and sends what you write", () => {
        render(<ChatPanel />);
        expect(screen.getByText("No messages yet.")).toBeTruthy();

        bobSays("hi");
        expect(screen.getByRole("listitem").textContent).toBe("bob hi");

        const send = screen.getByRole("button", { name: "Send" });
        expect((send as HTMLButtonElement).disabled).toBe(true);
        fireEvent.change(field(), { target: { value: "  hello " } });
        fireEvent.click(send);
        expect(sendChat.mock.calls).toEqual([["hello"]]);
    });

    it("says when you write too fast", () => {
        render(<ChatPanel />);

        act(() => chatRefused());

        expect(screen.getByRole("alert").textContent).toMatch(/too fast/);
    });
});

describe("MatchChat", () => {
    const seat = (player: typeof ME): SeatView => ({ kind: "open", player });
    const fight = (isHuman: boolean) =>
        (({
            attacker: { id: "a", isHuman },
            defender: { id: "b", isHuman: false },
        } as unknown) as BattleInfo);

    function play(seats: SeatView[] = [seat(ME), seat(BOB)]) {
        multiplayerStore.set({
            ...INITIAL.multiplayer,
            screen: "match",
            user: { ...ME, points: 0 },
            room: { seats } as RoomView,
        });
        matchHud.set({ ...INITIAL.hud, visible: true });
        render(<MatchChat />);
    }
    const open = () =>
        fireEvent.click(screen.getByRole("button", { name: /^Chat/ }));
    const isOpen = () => screen.queryByLabelText("Write a message") !== null;
    const available = () =>
        isOpen() || screen.queryByRole("button", { name: /^Chat/ }) !== null;

    it("counts new messages until it's opened", () => {
        play();
        bobSays("hi");
        bobSays("anyone?");

        expect(screen.getByRole("status").textContent).toBe("bob anyone?");
        fireEvent.click(
            screen.getByRole("button", { name: "Chat, 2 new messages" })
        );

        expect(screen.getAllByRole("listitem")).toHaveLength(2);
        expect(document.activeElement).toBe(field());

        fireEvent.keyDown(field(), { key: "Escape" });
        expect(screen.getByRole("button", { name: "Chat" })).toBeTruthy();
    });

    it("isn't there without anyone to talk to", () => {
        play([seat(ME), { kind: "bot", name: "Krum" } as SeatView]);

        expect(available()).toBe(false);
    });

    it("makes way for your own battle until you've answered", () => {
        play();
        open();
        fireEvent.change(field(), { target: { value: "wait" } });

        act(() => battleStore.set((s) => ({ ...s, info: fight(true) })));
        expect(available()).toBe(false);

        const step = {
            kind: "announce" as const,
            text: () => "",
            scene: "radar" as const,
        };
        act(() =>
            battleStore.set((s) => ({ ...s, step, onAnswer: jest.fn() }))
        );
        expect(available()).toBe(false);

        act(() => battleStore.set((s) => ({ ...s, onAnswer: null })));
        expect(isOpen()).toBe(false);
        open();
        expect(field().value).toBe("wait");
    });

    it("stays open while others fight", () => {
        play();
        open();

        act(() => battleStore.set((s) => ({ ...s, info: fight(false) })));

        expect(isOpen()).toBe(true);
    });

    it("uncovers the map on a phone when it's your turn", () => {
        play();
        open();
        act(() => matchHud.set((s) => ({ ...s, deadline: 1 })));
        expect(isOpen()).toBe(true);

        const layout = { kind: "top", barHeight: 96, playersTop: 400 } as const;
        act(() => matchHud.set((s) => ({ ...s, layout })));
        expect(isOpen()).toBe(false);
    });
});

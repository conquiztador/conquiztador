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
    cleanup,
    fireEvent,
    render,
    screen,
    waitFor,
} from "@testing-library/react";

import { setLanguage } from "app/i18n";
import { gameClient, multiplayerStore } from "app/multiplayer/GameClient";
import * as accounts from "app/services/AccountService";
import { LeaderboardScreen } from "./LeaderboardScreen";
import { SettingsScreen } from "./SettingsScreen";

jest.mock("app/services/AccountService", () => ({
    ...(jest.requireActual("app/services/AccountService") as object),
    fetchAccount: jest.fn(),
    chooseAvatar: jest.fn(),
    changePassword: jest.fn(),
    deleteAccount: jest.fn(),
    fetchLeaderboard: jest.fn(),
}));
const api = accounts as jest.Mocked<typeof accounts>;

const ACCOUNT = {
    uuid: "u1",
    email: "ann@example.com",
    displayName: "ann",
    points: 30,
    avatar: "",
};
const INITIAL = multiplayerStore.get();
const button = (name: string | RegExp) =>
    screen.getByRole("button", { name }) as HTMLButtonElement;
const type = (label: string, value: string, index = 0) =>
    fireEvent.change(screen.getAllByLabelText(label)[index], {
        target: { value },
    });

beforeEach(() => {
    setLanguage("en");
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    api.fetchAccount.mockResolvedValue(ACCOUNT);
});
afterEach(() => {
    cleanup();
    multiplayerStore.set(INITIAL);
    jest.restoreAllMocks();
    jest.resetAllMocks();
});

describe("SettingsScreen", () => {
    async function open() {
        render(<SettingsScreen />);
        await screen.findByText("ann@example.com");
    }

    it("chooses an avatar", async () => {
        api.chooseAvatar.mockResolvedValue({ ...ACCOUNT, avatar: "knight" });
        await open();

        fireEvent.click(button("Knight"));

        await waitFor(() =>
            expect(button("Knight").getAttribute("aria-pressed")).toBe("true")
        );
        expect(api.chooseAvatar.mock.calls).toEqual([["knight"]]);
        expect(multiplayerStore.get().user?.avatar).toBe("knight");
    });

    it("changes the password", async () => {
        api.changePassword.mockResolvedValue();
        await open();
        type("Current password", "before");
        type("New password", "after-4000");
        type("Repeat password", "after-400");

        fireEvent.click(button("Change password"));
        expect(screen.getByRole("alert").textContent).toMatch(/don't match/);
        expect(api.changePassword).not.toHaveBeenCalled();

        type("Repeat password", "after-4000");
        fireEvent.click(button("Change password"));
        expect((await screen.findByRole("status")).textContent).toMatch(
            /Password changed/
        );
        expect(api.changePassword.mock.calls).toEqual([
            ["before", "after-4000"],
        ]);
    });

    it("deletes the account only with the right password", async () => {
        const deleted = jest
            .spyOn(gameClient, "accountDeleted")
            .mockImplementation(() => undefined);
        api.deleteAccount
            .mockRejectedValueOnce(new accounts.WrongPasswordError())
            .mockResolvedValueOnce();
        await open();
        fireEvent.click(screen.getByText("Delete account"));
        type("Current password", "guess", 1);

        fireEvent.click(button("Delete my account"));
        expect((await screen.findByRole("alert")).textContent).toBe(
            "That isn't your current password."
        );
        expect(deleted).not.toHaveBeenCalled();

        fireEvent.click(button("Delete my account"));
        await waitFor(() => expect(deleted).toHaveBeenCalledTimes(1));
    });

    it("asks to log in again when the login expired", async () => {
        const expired = jest
            .spyOn(gameClient, "loginExpired")
            .mockImplementation(() => undefined);
        api.fetchAccount.mockRejectedValue(new accounts.LoggedOutError());

        render(<SettingsScreen />);

        await waitFor(() => expect(expired).toHaveBeenCalledTimes(1));
    });
});

describe("LeaderboardScreen", () => {
    const row = (place: number, name: string, score: number, you = false) => ({
        place,
        score,
        display_name: name,
        avatar: "",
        you,
    });
    const rows = () =>
        screen.getAllByRole("listitem").map((li) => li.textContent);

    it("lists the best players, and you below them", async () => {
        api.fetchLeaderboard.mockResolvedValue({
            players: [row(1, "bob", 12), row(2, "eve", 7)],
            you: { place: 73, score: 1 },
        });

        render(<LeaderboardScreen />);

        await screen.findByText("bob");
        expect(rows()).toEqual(["1Bbob12", "2Eeve7", "73You1"]);
        expect(api.fetchLeaderboard.mock.calls).toEqual([["wins", "week"]]);
    });

    it("marks you when you're listed, without repeating it", async () => {
        api.fetchLeaderboard.mockResolvedValue({
            players: [row(1, "ann", 1200, true)],
            you: { place: 1, score: 1200 },
        });

        render(<LeaderboardScreen />);

        await screen.findByText("ann");
        expect(rows()).toEqual(["1Aann (you)1,200"]);
    });

    it("switches the ranking and the period", async () => {
        api.fetchLeaderboard.mockResolvedValue({ players: [], you: null });
        render(<LeaderboardScreen />);
        await screen.findByText(/Nobody is on this leaderboard/);

        fireEvent.click(button("Capitals captured"));
        fireEvent.click(button("Today"));

        await screen.findByText(/Nobody is on this leaderboard/);
        expect(api.fetchLeaderboard.mock.calls.slice(1)).toEqual([
            ["capitals", "week"],
            ["capitals", "today"],
        ]);
    });

    it("ignores an answer that arrives after another choice", async () => {
        let late: (board: accounts.Leaderboard) => void = () => undefined;
        api.fetchLeaderboard
            .mockReturnValueOnce(new Promise((resolve) => (late = resolve)))
            .mockResolvedValueOnce({ players: [row(1, "bob", 5)], you: null });
        render(<LeaderboardScreen />);

        fireEvent.click(button("Today"));
        await screen.findByText("bob");
        late({ players: [row(1, "eve", 9)], you: null });
        await Promise.resolve();

        expect(screen.queryByText("eve")).toBeNull();
    });

    it("can try again after a failure", async () => {
        api.fetchLeaderboard
            .mockRejectedValueOnce(new Error("down"))
            .mockResolvedValueOnce({ players: [row(1, "bob", 5)], you: null });
        render(<LeaderboardScreen />);
        await screen.findByRole("alert");

        fireEvent.click(button("Try again"));

        await screen.findByText("bob");
    });
});

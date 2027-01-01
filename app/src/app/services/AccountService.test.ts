import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import axios from "axios";

import { environment } from "src/environments/environment";
import { installMemoryStorage } from "app/testing/memoryStorage";

import {
    changePassword,
    chooseAvatar,
    deleteAccount,
    fetchLeaderboard,
    LoggedOutError,
    WrongPasswordError,
} from "./AccountService";
import {
    savedToken,
    saveToken,
    TooManyLoginsError,
    WeakPasswordError,
} from "./AuthService";

jest.mock("axios");

const request = axios.request as jest.MockedFunction<typeof axios.request>;
const isAxiosError = (axios.isAxiosError as unknown) as jest.Mock;

const ME = {
    uuid: "u1",
    email: "ann@example.com",
    username: null as string | null,
    display_name: "ann",
    points: 30,
    avatar: "owl",
};

beforeEach(() => {
    jest.resetAllMocks();
    isAxiosError.mockImplementation(
        (e) => (e as { isAxiosError?: boolean })?.isAxiosError === true
    );
    installMemoryStorage();
    saveToken("old");
});

describe("AccountService", () => {
    it("chooses an avatar with the saved login", async () => {
        request.mockResolvedValueOnce({ data: ME });

        await expect(chooseAvatar("owl")).resolves.toEqual({
            uuid: "u1",
            email: "ann@example.com",
            displayName: "ann",
            points: 30,
            avatar: "owl",
        });
        expect(request).toHaveBeenCalledWith({
            method: "patch",
            url: `${environment.apiUrl}/users/me/`,
            headers: { Authorization: "Token old" },
            data: { avatar: "owl" },
        });
    });

    it("stays logged in after changing the password", async () => {
        request.mockResolvedValueOnce({ data: { token: "new" } });

        await changePassword("before", "after");

        expect(request.mock.calls[0][0].data).toEqual({
            current_password: "before",
            new_password: "after",
        });
        expect(savedToken()).toBe("new");
    });

    it.each([
        [401, {}, LoggedOutError],
        [429, {}, TooManyLoginsError],
        [400, { current_password: ["Invalid"] }, WrongPasswordError],
        [400, { new_password: ["Too short"] }, WeakPasswordError],
    ])("explains a %i with %j", async (status, data, error) => {
        request.mockRejectedValue({
            isAxiosError: true,
            response: { status, data },
        });

        await expect(deleteAccount("pw")).rejects.toBeInstanceOf(error);
    });

    it("passes other failures through", async () => {
        const error = new Error("network down");
        request.mockRejectedValueOnce(error);

        await expect(deleteAccount("pw")).rejects.toBe(error);
    });

    it("asks for a leaderboard", async () => {
        const board = { players: [] as unknown[], you: null as unknown };
        request.mockResolvedValueOnce({ data: board });

        await expect(fetchLeaderboard("wins", "today")).resolves.toEqual(board);
        expect(request.mock.calls[0][0].params).toEqual({
            board: "wins",
            period: "today",
        });
    });
});

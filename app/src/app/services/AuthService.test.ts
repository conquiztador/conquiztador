import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import axios from "axios";

import { environment } from "src/environments/environment";
import {
    installBrokenStorage,
    installMemoryStorage,
} from "app/testing/memoryStorage";

import {
    login,
    LoginFailedError,
    logout,
    register,
    RegisterFailedError,
    savedToken,
} from "./AuthService";

jest.mock("axios");

const post = axios.post as jest.MockedFunction<typeof axios.post>;
const isAxiosError = (axios.isAxiosError as unknown) as jest.Mock;

/** What axios rejects with for an HTTP error response. */
function httpError(status: number, data: unknown = {}) {
    return { isAxiosError: true, response: { status, data } };
}

beforeEach(() => {
    jest.resetAllMocks();
    isAxiosError.mockImplementation(
        (e) => (e as { isAxiosError?: boolean })?.isAxiosError === true
    );
    installMemoryStorage();
});

describe("login", () => {
    it("exchanges credentials for a token and remembers it", async () => {
        post.mockResolvedValueOnce({ data: { token: "abc" } });

        await expect(login("a@example.com", "pw")).resolves.toBe("abc");

        expect(post).toHaveBeenCalledWith(`${environment.apiUrl}/token/`, {
            email: "a@example.com",
            password: "pw",
        });
        expect(savedToken()).toBe("abc");
    });

    it("reports wrong credentials as LoginFailedError", async () => {
        post.mockRejectedValueOnce(httpError(400));

        await expect(login("a@example.com", "bad")).rejects.toBeInstanceOf(
            LoginFailedError
        );
        expect(savedToken()).toBeNull();
    });

    it("passes other failures through", async () => {
        const error = httpError(500);
        post.mockRejectedValueOnce(error);

        await expect(login("a@example.com", "pw")).rejects.toBe(error);
    });

    it("rejects a response without a token", async () => {
        post.mockResolvedValueOnce({ data: {} });

        await expect(login("a@example.com", "pw")).rejects.toThrow();
        expect(savedToken()).toBeNull();
    });
});

describe("register", () => {
    it("creates the account, then logs in", async () => {
        post.mockResolvedValueOnce({ data: {} });
        post.mockResolvedValueOnce({ data: { token: "new" } });

        await expect(register("a@example.com", "pw", "  ivan ")).resolves.toBe(
            "new"
        );

        expect(post).toHaveBeenNthCalledWith(
            1,
            `${environment.apiUrl}/users/`,
            { email: "a@example.com", password: "pw", username: "ivan" }
        );
        expect(savedToken()).toBe("new");
    });

    it("sends a blank player name as null", async () => {
        post.mockResolvedValueOnce({ data: {} });
        post.mockResolvedValueOnce({ data: { token: "new" } });

        await register("a@example.com", "pw", "   ");

        expect(post.mock.calls[0][1]).toMatchObject({ username: null });
    });

    it("names the fields the server rejected, in form order", async () => {
        post.mockRejectedValueOnce(
            httpError(400, { password: ["Too short"], username: ["Taken"] })
        );

        const error = await register("a@example.com", "pw", "ivan").catch(
            (e) => e
        );

        expect(error).toBeInstanceOf(RegisterFailedError);
        expect(error.problems).toEqual(["username", "password"]);
    });

    it("blames the email when the server names no known field", async () => {
        post.mockRejectedValueOnce(
            httpError(400, { non_field_errors: ["Nope"] })
        );

        const error = await register("a@example.com", "pw", "").catch((e) => e);

        expect(error.problems).toEqual(["email"]);
    });

    it("blames the email when the 400 has no body", async () => {
        post.mockRejectedValueOnce(httpError(400, null));

        const error = await register("a@example.com", "pw", "").catch((e) => e);

        expect(error.problems).toEqual(["email"]);
    });

    it("passes other failures through without logging in", async () => {
        const error = new Error("network down");
        post.mockRejectedValueOnce(error);

        await expect(register("a@example.com", "pw", "")).rejects.toBe(error);
        expect(post).toHaveBeenCalledTimes(1);
    });
});

describe("token storage", () => {
    it("logout forgets the token", async () => {
        post.mockResolvedValueOnce({ data: { token: "abc" } });
        await login("a@example.com", "pw");

        logout();

        expect(savedToken()).toBeNull();
    });

    it("works, unpersisted, when storage is unavailable", async () => {
        installBrokenStorage();
        post.mockResolvedValueOnce({ data: { token: "abc" } });

        await expect(login("a@example.com", "pw")).resolves.toBe("abc");
        expect(savedToken()).toBeNull();
        expect(() => logout()).not.toThrow();
    });
});

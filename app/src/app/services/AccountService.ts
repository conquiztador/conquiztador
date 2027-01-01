import axios, { AxiosResponse } from "axios";
import { z } from "zod";
import type { PublicUser } from "@conquiztador/core";

import { environment } from "src/environments/environment";
import {
    savedToken,
    saveToken,
    TooManyLoginsError,
    WeakPasswordError,
} from "./AuthService";

/** The logged-in player's account, and the leaderboards. */

export const BOARDS = ["wins", "points", "capitals", "answers"] as const;
export type Board = typeof BOARDS[number];
export const PERIODS = ["today", "week", "month", "year"] as const;
export type Period = typeof PERIODS[number];

/** The saved login no longer works. */
export class LoggedOutError extends Error {}
export class WrongPasswordError extends Error {}

const MeResponse = z.object({
    uuid: z.string(),
    email: z.string(),
    display_name: z.string(),
    points: z.number(),
    avatar: z.string(),
});

const LeaderboardResponse = z.object({
    players: z.array(
        z.object({
            place: z.number(),
            score: z.number(),
            display_name: z.string(),
            avatar: z.string(),
            you: z.boolean(),
        })
    ),
    /** Your own place, also when it's too low to be listed. */
    you: z.object({ place: z.number(), score: z.number() }).nullable(),
});
export type Leaderboard = z.infer<typeof LeaderboardResponse>;

export interface Account extends PublicUser {
    email: string;
}

async function request(
    method: "get" | "patch" | "put" | "delete",
    path: string,
    options: { data?: object; params?: object } = {}
): Promise<AxiosResponse<unknown>> {
    try {
        return await axios.request({
            method,
            url: `${environment.apiUrl}${path}`,
            headers: { Authorization: `Token ${savedToken()}` },
            ...options,
        });
    } catch (e) {
        if (axios.isAxiosError(e)) {
            const { status, data } = e.response ?? {};
            if (status === 401) throw new LoggedOutError();
            if (status === 429) throw new TooManyLoginsError();
            const problems = data as Record<string, unknown> | undefined;
            if (status === 400 && problems?.current_password)
                throw new WrongPasswordError();
            if (status === 400 && problems?.new_password)
                throw new WeakPasswordError();
        }
        throw e;
    }
}

function toAccount(data: unknown): Account {
    const { display_name, ...rest } = MeResponse.parse(data);
    return { ...rest, displayName: display_name };
}

export async function fetchAccount(): Promise<Account> {
    return toAccount((await request("get", "/users/me/")).data);
}

/** One of `AVATARS`, or "" for none. */
export async function chooseAvatar(avatar: string): Promise<Account> {
    const data = { avatar };
    return toAccount((await request("patch", "/users/me/", { data })).data);
}

/** Ends every login but this one. */
export async function changePassword(
    currentPassword: string,
    newPassword: string
): Promise<void> {
    const response = await request("put", "/users/me/password/", {
        data: {
            current_password: currentPassword,
            new_password: newPassword,
        },
    });
    saveToken(z.object({ token: z.string() }).parse(response.data).token);
}

export async function deleteAccount(currentPassword: string): Promise<void> {
    await request("delete", "/users/me/", {
        data: { current_password: currentPassword },
    });
}

export async function fetchLeaderboard(
    board: Board,
    period: Period
): Promise<Leaderboard> {
    const params = { board, period };
    const response = await request("get", "/leaderboard/", { params });
    return LeaderboardResponse.parse(response.data);
}

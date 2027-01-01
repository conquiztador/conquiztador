import axios from "axios";
import { z } from "zod";

import { environment } from "src/environments/environment";
import { language } from "app/i18n";

const TOKEN_KEY = "conquiztador.token";

const TokenResponse = z.object({ token: z.string() });

/** Field-level problems the register form can show. */
export type RegisterProblem = "email" | "username" | "password";

export class LoginFailedError extends Error {}
export class TooManyLoginsError extends Error {}
export class EmailUnconfirmedError extends Error {}
export class InvalidLinkError extends Error {}
export class WeakPasswordError extends Error {}
export class RegisterFailedError extends Error {
    constructor(readonly problems: RegisterProblem[]) {
        super("Registration failed");
    }
}

export function savedToken(): string | null {
    try {
        return localStorage.getItem(TOKEN_KEY);
    } catch {
        return null;
    }
}

export function saveToken(token: string | null) {
    try {
        if (token) localStorage.setItem(TOKEN_KEY, token);
        else localStorage.removeItem(TOKEN_KEY);
    } catch {
        // Not persisted: the player logs in again next visit.
    }
}

/** Exchanges email + password for a REST token and remembers it. */
export async function login(email: string, password: string): Promise<string> {
    try {
        const response = await axios.post(`${environment.apiUrl}/token/`, {
            email,
            password,
            language: language(),
        });
        const { token } = TokenResponse.parse(response.data);
        saveToken(token);
        return token;
    } catch (e) {
        if (axios.isAxiosError(e) && e.response?.status === 400)
            throw e.response.data?.email_unconfirmed
                ? new EmailUnconfirmedError()
                : new LoginFailedError();
        if (axios.isAxiosError(e) && e.response?.status === 429)
            throw new TooManyLoginsError();
        throw e;
    }
}

/** Creates an account; it works once the emailed link is opened. */
export async function register(
    email: string,
    password: string,
    username: string
): Promise<void> {
    try {
        await axios.post(`${environment.apiUrl}/users/`, {
            email,
            password,
            username: username.trim() || null,
            language: language(),
        });
    } catch (e) {
        if (axios.isAxiosError(e) && e.response?.status === 400) {
            const fields = Object.keys(e.response.data ?? {});
            const problems = ([
                "email",
                "username",
                "password",
            ] as const).filter((f) => fields.includes(f));
            throw new RegisterFailedError(
                problems.length ? problems : ["email"]
            );
        }
        throw e;
    }
}

/** What an emailed link carries. */
export interface EmailLink {
    kind: "confirm" | "reset";
    uid: string;
    token: string;
}

/** Reads `#confirm=uid/token` or `#reset=uid/token`. */
export function readEmailLink(hash: string): EmailLink | null {
    const match = /^#(confirm|reset)=([\w-]+)\/([\w-]+)$/.exec(hash);
    if (!match) return null;
    const [, kind, uid, token] = match;
    return { kind: kind as EmailLink["kind"], uid, token };
}

/** Posts an emailed link back; a 400 about the token means it's no good. */
async function postLink(path: string, body: object): Promise<void> {
    try {
        await axios.post(`${environment.apiUrl}${path}`, body);
    } catch (e) {
        if (axios.isAxiosError(e) && e.response?.status === 400) {
            if (e.response.data?.password) throw new WeakPasswordError();
            throw new InvalidLinkError();
        }
        throw e;
    }
}

export async function confirmEmail({ uid, token }: EmailLink): Promise<void> {
    await postLink("/confirm-email/", { uid, token });
}

/** Emails a reset link, if the address has an account. */
export async function requestPasswordReset(email: string): Promise<void> {
    await axios.post(`${environment.apiUrl}/password-reset/`, {
        email,
        language: language(),
    });
}

export async function resetPassword(
    { uid, token }: EmailLink,
    password: string
): Promise<void> {
    await postLink("/password-reset/confirm/", { uid, token, password });
}

export function logout(): void {
    saveToken(null);
}

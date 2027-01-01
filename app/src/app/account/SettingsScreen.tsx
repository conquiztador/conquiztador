import { FormEvent, useEffect, useState } from "react";
import { AVATARS } from "@conquiztador/core";

import { Messages, useMessages } from "app/i18n";
import { gameClient, multiplayerStore } from "app/multiplayer/GameClient";
import {
    changePassword,
    chooseAvatar,
    deleteAccount,
    fetchAccount,
    LoggedOutError,
    WrongPasswordError,
} from "app/services/AccountService";
import {
    TooManyLoginsError,
    WeakPasswordError,
} from "app/services/AuthService";
import { Avatar } from "app/ui/Avatar";
import { Icon } from "app/ui/Icon";
import { useRepeatedPassword } from "./useRepeatedPassword";
import "./Account.css";

type Text = (m: Messages) => string;

function explain(e: unknown): Text {
    if (e instanceof WrongPasswordError) return (m) => m.profile.wrongPassword;
    if (e instanceof WeakPasswordError) return (m) => m.account.passwordProblem;
    if (e instanceof TooManyLoginsError) return (m) => m.account.tooManyLogins;
    return (m) => m.account.serverUnreachable;
}

/** Runs one account request at a time, keeping why the last one failed. */
function useRequest() {
    const [busy, setBusy] = useState(false);
    const [problem, setProblem] = useState<Text | null>(null);
    const m = useMessages();
    return {
        busy,
        problem: problem && (
            <p className="account-problem" role="alert">
                {problem(m)}
            </p>
        ),
        /** Whether it worked. */
        run: async (request: () => Promise<void>): Promise<boolean> => {
            setBusy(true);
            setProblem(null);
            try {
                await request();
                return true;
            } catch (e) {
                if (e instanceof LoggedOutError) gameClient.loginExpired();
                else {
                    console.error(e);
                    setProblem(() => explain(e));
                }
                return false;
            } finally {
                setBusy(false);
            }
        },
    };
}

/** The player's own account: avatar, password, and leaving for good. */
export function SettingsScreen() {
    const m = useMessages();
    const [email, setEmail] = useState("");
    const { run, problem } = useRequest();
    useEffect(() => {
        void run(async () => {
            const account = await fetchAccount();
            gameClient.setUser(account);
            setEmail(account.email);
        });
    }, []);
    return (
        <>
            <div>
                <h2>{m.profile.title}</h2>
                <span className="muted">{email}</span>
            </div>
            {problem}
            <AvatarPicker />
            <PasswordForm />
            <DeleteAccount />
        </>
    );
}

function AvatarPicker() {
    const m = useMessages();
    const { user } = multiplayerStore.use();
    const { run, busy, problem } = useRequest();
    const choose = (avatar: string) =>
        run(async () => {
            gameClient.setUser(await chooseAvatar(avatar));
        });
    return (
        <section className="account-section">
            <h3>{m.profile.avatar}</h3>
            <div className="avatar-picker">
                {["" as const, ...AVATARS].map((id) => {
                    const name = id
                        ? m.profile.avatars[id]
                        : m.profile.noAvatar;
                    return (
                        <button
                            key={id}
                            type="button"
                            aria-label={name}
                            title={name}
                            aria-pressed={user?.avatar === id}
                            disabled={busy || !user}
                            onClick={() => void choose(id)}
                        >
                            <Avatar id={id} name={user?.displayName ?? ""} />
                        </button>
                    );
                })}
            </div>
            {problem}
        </section>
    );
}

function PasswordForm() {
    const m = useMessages();
    const [current, setCurrent] = useState("");
    const [next, setNext] = useState("");
    const [changed, setChanged] = useState(false);
    const repeat = useRepeatedPassword(next);
    const { run, busy, problem } = useRequest();

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setChanged(false);
        if (!repeat.check()) return;
        if (!(await run(() => changePassword(current, next)))) return;
        setCurrent("");
        setNext("");
        repeat.clear();
        setChanged(true);
    };
    return (
        <form className="form account-section" onSubmit={(e) => void submit(e)}>
            <h3>{m.account.changePassword}</h3>
            <label>
                {m.profile.currentPassword}
                <input
                    type="password"
                    autoComplete="current-password"
                    required
                    value={current}
                    onChange={(e) => setCurrent(e.target.value)}
                />
            </label>
            <label>
                {m.account.newPassword}
                <input
                    type="password"
                    autoComplete="new-password"
                    required
                    value={next}
                    onChange={(e) => setNext(e.target.value)}
                />
            </label>
            {repeat.field}
            {problem}
            {changed && (
                <p className="account-done" role="status">
                    {m.profile.passwordChanged}
                </p>
            )}
            <button className="button" type="submit" disabled={busy}>
                {m.account.changePassword}
            </button>
        </form>
    );
}

function DeleteAccount() {
    const m = useMessages();
    const [password, setPassword] = useState("");
    const { run, busy, problem } = useRequest();
    const submit = async (e: FormEvent) => {
        e.preventDefault();
        if (await run(() => deleteAccount(password)))
            gameClient.accountDeleted();
    };
    return (
        <details className="fold">
            <summary>
                <span>{m.profile.deleteAccount}</span>
                <span className="muted" />
                <Icon name="chevron" />
            </summary>
            <form className="form fold-body" onSubmit={(e) => void submit(e)}>
                <p>{m.profile.deleteWarning}</p>
                <label>
                    {m.profile.currentPassword}
                    <input
                        type="password"
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                </label>
                {problem}
                <button className="button danger" type="submit" disabled={busy}>
                    {m.profile.deleteForever}
                </button>
            </form>
        </details>
    );
}

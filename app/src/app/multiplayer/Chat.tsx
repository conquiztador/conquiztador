import { CSSProperties, FormEvent, useEffect, useRef, useState } from "react";
import { CHAT_MAX_LENGTH } from "@conquiztador/core";

import { battleStore } from "app/game/components/BattleOverlay";
import { matchHud } from "app/game/components/MatchHud";
import { useMessages } from "app/i18n";
import { Avatar } from "app/ui/Avatar";
import { Icon } from "app/ui/Icon";
import { chatStore, setChatDraft, setChatReading } from "./chatStore";
import { gameClient, multiplayerStore } from "./GameClient";
import "./Chat.css";

/** How long a new message is shown next to the closed chat. */
const PREVIEW_MS = 5000;

/** The room's messages and a field to write one. */
export function ChatPanel({ autoFocus = false }: { autoFocus?: boolean }) {
    const m = useMessages().chat;
    const { messages, draft, tooFast } = chatStore.use();
    const list = useRef<HTMLUListElement>(null);

    useEffect(() => {
        setChatReading(true);
        return () => setChatReading(false);
    }, []);
    useEffect(() => {
        if (list.current) list.current.scrollTop = list.current.scrollHeight;
    }, [messages]);

    const submit = (e: FormEvent) => {
        e.preventDefault();
        const text = draft.trim();
        if (text) gameClient.sendChat(text);
    };
    return (
        <section className="chat" aria-label={m.title}>
            <ul className="chat-messages" role="log" ref={list}>
                {messages.length === 0 && <li className="muted">{m.empty}</li>}
                {messages.map(({ id, from, text }) => (
                    <li key={id}>
                        <Avatar id={from.avatar} name={from.displayName} />
                        <span>
                            <b>{from.displayName}</b> {text}
                        </span>
                    </li>
                ))}
            </ul>
            {tooFast && (
                <p className="chat-problem" role="alert">
                    {m.tooFast}
                </p>
            )}
            <form className="chat-form" onSubmit={submit}>
                <input
                    aria-label={m.placeholder}
                    placeholder={m.placeholder}
                    autoComplete="off"
                    enterKeyHint="send"
                    maxLength={CHAT_MAX_LENGTH}
                    autoFocus={autoFocus}
                    value={draft}
                    onChange={(e) => setChatDraft(e.target.value)}
                />
                <button
                    className="button primary"
                    type="submit"
                    aria-label={m.send}
                    disabled={!draft.trim()}
                >
                    <Icon name="send" />
                </button>
            </form>
        </section>
    );
}

/**
 * The chat during a match: a button over the HUD that opens it. It gives way
 * to your own battles: gone from their start until you've answered, so that
 * it never covers a timed question or catches keys meant for it.
 */
export function MatchChat() {
    const m = useMessages().chat;
    const { screen, room, user } = multiplayerStore.use();
    const { visible, layout, deadline } = matchHud.use();
    const { info, step, onAnswer } = battleStore.use();
    const { messages, unread } = chatStore.use();
    const [open, setOpen] = useState(false);

    const yourBattle =
        info !== null && (info.attacker.isHuman || info.defender.isHuman);
    const busy = yourBattle && (step.kind === "header" || onAnswer !== null);
    // On tall screens the open chat covers the map you have to choose on.
    const mustChoose = deadline !== null && layout.kind === "top";
    const company =
        messages.length > 0 ||
        room?.seats.some(
            (s) => s.kind === "open" && s.player && s.player.uuid !== user?.uuid
        );
    const available = screen === "match" && visible && !!company;

    useEffect(() => {
        if (busy || mustChoose || !available) setOpen(false);
    }, [busy, mustChoose, available]);

    if (!available || busy) return null;
    const last = messages[messages.length - 1];
    return (
        <div
            className={`match-chat ${layout.kind}${info ? " battle" : ""}`}
            style={
                {
                    "--hud": layout.kind === "side" ? `${layout.width}px` : "",
                } as CSSProperties
            }
            onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        >
            {open ? (
                <div className="match-chat-panel">
                    <header>
                        <b>{m.title}</b>
                        <button
                            className="corner-button"
                            aria-label={m.close}
                            onClick={() => setOpen(false)}
                        >
                            <Icon name="close" />
                        </button>
                    </header>
                    <ChatPanel autoFocus />
                </div>
            ) : (
                <>
                    {unread > 0 && last && (
                        <Preview
                            key={last.id}
                            name={last.from.displayName}
                            text={last.text}
                        />
                    )}
                    <button
                        className="match-chat-button"
                        aria-label={m.open(unread)}
                        onClick={() => setOpen(true)}
                    >
                        <Icon name="chat" />
                        {unread > 0 && (
                            <span className="match-chat-unread">{unread}</span>
                        )}
                    </button>
                </>
            )}
        </div>
    );
}

/** The newest message, for a few seconds. */
function Preview({ name, text }: { name: string; text: string }) {
    const [gone, setGone] = useState(false);
    useEffect(() => {
        const timer = setTimeout(() => setGone(true), PREVIEW_MS);
        return () => clearTimeout(timer);
    }, []);
    if (gone) return null;
    return (
        <p className="match-chat-preview" role="status">
            <b>{name}</b> {text}
        </p>
    );
}

import type { ChatMessage } from "@conquiztador/core";

import { createStore } from "app/ui/store";

/** The chat of the room you're in (agents.md §2.10). */
export interface ChatState {
    roomId: string | null;
    /** Oldest first. */
    messages: ChatMessage[];
    /** Messages from others since the chat was last on screen. */
    unread: number;
    /** The chat is on screen. */
    reading: boolean;
    /** What you're writing; kept while the chat is closed. */
    draft: string;
    /** The server refused your last message: too many at once. */
    tooFast: boolean;
}

const INITIAL: ChatState = {
    roomId: null,
    messages: [],
    unread: 0,
    reading: false,
    draft: "",
    tooFast: false,
};

export const chatStore = createStore<ChatState>(INITIAL);

/** Your last message, given back if the server refuses it. */
let lastSent = "";

/** Starts an empty chat unless it's the room we were in already. */
export function enterRoomChat(roomId: string): void {
    chatStore.set((s) =>
        s.roomId === roomId ? s : { ...INITIAL, reading: s.reading, roomId }
    );
}

export function showChatHistory(messages: ChatMessage[]): void {
    chatStore.set((s) => ({ ...s, messages }));
}

export function addChatMessage(message: ChatMessage, mine: boolean): void {
    chatStore.set((s) => ({
        ...s,
        messages: [...s.messages, message],
        unread: mine || s.reading ? s.unread : s.unread + 1,
        tooFast: mine ? false : s.tooFast,
    }));
}

export function setChatReading(reading: boolean): void {
    chatStore.set((s) => ({
        ...s,
        reading,
        unread: reading ? 0 : s.unread,
    }));
}

export function setChatDraft(draft: string): void {
    chatStore.set((s) => ({ ...s, draft }));
}

export function chatSent(text: string): void {
    lastSent = text;
    chatStore.set((s) => ({ ...s, draft: "", tooFast: false }));
}

export function chatRefused(): void {
    chatStore.set((s) => ({
        ...s,
        draft: s.draft || lastSent,
        tooFast: true,
    }));
}

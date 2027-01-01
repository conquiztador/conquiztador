import { ALL_POWER_UPS, Difficulty, PROTOCOL_VERSION, PublicUser, RoomView, ServerMessage } from "@conquiztador/core";
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import WebSocket from "ws";

import { CloseCode } from "./connection.js";
import type { DjangoClient } from "./django.js";
import { GameServer, startGameServer } from "./server.js";

const ALICE: PublicUser = { uuid: "u-alice", displayName: "alice", points: 0, avatar: "" };
const BOB: PublicUser = { uuid: "u-bob", displayName: "bob", points: 0, avatar: "" };

/** Fake Django: "good-token" is Alice, "bob-token" Bob, "broken-token" an outage; anything else is invalid. */
const django: DjangoClient = {
    async me(token) {
        if (token === "broken-token") throw new Error("Django down");
        return token === "good-token" ? ALICE : token === "bob-token" ? BOB : null;
    },
    async deck() {
        throw new Error("not used");
    },
    async award() {
        return {};
    },
};

/** A test client that queues incoming messages and the close event. */
class Client {
    socket: WebSocket;
    private inbox: ServerMessage[] = [];
    private waiters: ((m: ServerMessage) => void)[] = [];
    closed: Promise<number>;

    constructor(port: number, options: WebSocket.ClientOptions = {}) {
        this.socket = new WebSocket(`ws://127.0.0.1:${port}/ws`, options);
        this.socket.on("message", (data) => {
            const m = JSON.parse(data.toString()) as ServerMessage;
            const w = this.waiters.shift();
            if (w) w(m);
            else this.inbox.push(m);
        });
        this.closed = new Promise((resolve) => this.socket.on("close", (code) => resolve(code)));
    }

    open() {
        return new Promise<void>((resolve) => this.socket.once("open", () => resolve()));
    }

    send(message: unknown) {
        this.socket.send(typeof message === "string" ? message : JSON.stringify(message));
    }

    next(): Promise<ServerMessage> {
        const m = this.inbox.shift();
        return m ? Promise.resolve(m) : new Promise((resolve) => this.waiters.push(resolve));
    }

    /** Skips room updates until one matches. */
    async roomWhere(matches: (room: RoomView) => boolean): Promise<RoomView> {
        for (;;) {
            const { room } = await this.nextOf("room");
            if (matches(room)) return room;
        }
    }

    /** Skips messages until one of `type` arrives. */
    async nextOf<T extends ServerMessage["type"]>(type: T): Promise<Extract<ServerMessage, { type: T }>> {
        for (;;) {
            const m = await this.next();
            if (m.type === type) return m as Extract<ServerMessage, { type: T }>;
        }
    }
}

describe("connection auth", () => {
    let server: GameServer;
    before(async () => {
        server = await startGameServer({ port: 0, django, authTimeoutMs: 300 });
    });
    after(() => server.close());

    async function connect() {
        const client = new Client(server.port);
        await client.open();
        return client;
    }

    it("welcomes a valid token and then answers pings", async () => {
        const c = await connect();
        c.send({ type: "auth", token: "good-token", protocol: PROTOCOL_VERSION });
        assert.deepEqual(await c.next(), { type: "welcome", user: ALICE, inRoom: false });
        c.send({ type: "ping" });
        assert.deepEqual(await c.next(), { type: "pong" });
        c.socket.close();
    });

    it("rejects an invalid token and closes", async () => {
        const c = await connect();
        c.send({ type: "auth", token: "nope", protocol: PROTOCOL_VERSION });
        const m = await c.next();
        assert.equal(m.type, "error");
        assert.equal(m.type === "error" && m.code, "auth_failed");
        assert.equal(await c.closed, CloseCode.authFailed);
    });

    it("ignores everything but auth before authenticating", async () => {
        const c = await connect();
        c.send({ type: "ping" });
        const m = await c.next();
        assert.equal(m.type === "error" && m.code, "unauthenticated");
        c.socket.close();
    });

    it("reports malformed messages without closing", async () => {
        const c = await connect();
        c.send("{not json");
        assert.equal(((await c.next()) as { code: string }).code, "bad_message");
        c.send({ type: "launch-missiles" });
        assert.equal(((await c.next()) as { code: string }).code, "bad_message");
        c.send({ type: "auth", token: "good-token", protocol: PROTOCOL_VERSION });
        assert.equal((await c.next()).type, "welcome");
        c.socket.close();
    });

    it("routes match input and chat, refusing them outside a room", async () => {
        const c = await connect();
        c.send({ type: "auth", token: "good-token", protocol: PROTOCOL_VERSION });
        assert.equal((await c.next()).type, "welcome");
        for (const message of [
            { type: "usePowerUp", kind: "fiftyFifty" },
            { type: "usePowerUp", kind: "fortify", regionId: "sofia" },
            { type: "selectRegion", regionId: "sofia" },
            { type: "sendChat", text: "hi" },
        ]) {
            c.send(message);
            assert.equal(((await c.next()) as { code: string }).code, "not_in_room");
        }
        c.send({ type: "usePowerUp", kind: "teleport" });
        assert.equal(((await c.next()) as { code: string }).code, "bad_message");
        c.socket.close();
    });

    it("closes on protocol mismatch", async () => {
        const c = await connect();
        c.send({ type: "auth", token: "good-token", protocol: 999 });
        assert.equal(((await c.next()) as { code: string }).code, "protocol_mismatch");
        assert.equal(await c.closed, CloseCode.protocolMismatch);
    });

    it("closes connections that never authenticate", async () => {
        const c = await connect();
        assert.equal(((await c.next()) as { code: string }).code, "auth_timeout");
        assert.equal(await c.closed, CloseCode.authTimeout);
    });

    it("drops closed connections from the registry", async () => {
        const c = await connect();
        c.socket.close();
        await c.closed;
        await new Promise((r) => setTimeout(r, 50));
        assert.equal(server.connections.size, 0);
    });
});

describe("heartbeat", () => {
    it("drops clients that stop answering and keeps the others", async () => {
        const server = await startGameServer({ port: 0, django, authTimeoutMs: 5000, heartbeatMs: 40 });
        const silent = new Client(server.port, { autoPong: false });
        const healthy = new Client(server.port);
        await Promise.all([silent.open(), healthy.open()]);

        assert.equal(await silent.closed, 1006);
        await new Promise((r) => setTimeout(r, 100));
        assert.equal(healthy.socket.readyState, WebSocket.OPEN);
        await server.close();
    });
});

describe("connection routing", () => {
    let server: GameServer;
    before(async () => {
        server = await startGameServer({ port: 0, django, authTimeoutMs: 1000, lobby: { countdownMs: 10_000 } });
    });
    after(() => server.close());

    async function login(token: string) {
        const client = new Client(server.port);
        await client.open();
        client.send({ type: "auth", token, protocol: PROTOCOL_VERSION });
        assert.equal((await client.next()).type, "welcome");
        return client;
    }

    const settings = { map: "bulgaria", rounds: 3, placement: "random", seats: 2, language: "en", category: "any", neutralForces: true, powerUps: ALL_POWER_UPS };

    it("runs a room from creation to countdown and back", async () => {
        const alice = await login("good-token");
        const bob = await login("bob-token");

        bob.send({ type: "watchRooms" });
        assert.deepEqual(await bob.next(), { type: "rooms", rooms: [] });

        alice.send({ type: "createRoom", name: "Alice's", settings });
        const created = (await alice.nextOf("room")).room;
        assert.equal(created.name, "Alice's");
        assert.equal((await bob.nextOf("rooms")).rooms.length, 1);

        bob.send({ type: "unwatchRooms" });
        bob.send({ type: "joinRoom", roomId: created.id });
        assert.equal((await bob.nextOf("room")).room.seats[1].kind, "open");

        alice.send({ type: "updateSettings", settings: { rounds: 7 } });
        await alice.roomWhere((r) => r.settings.rounds === 7);

        alice.send({ type: "lockRoom" });
        await alice.roomWhere((r) => r.status === "countdown");
        alice.send({ type: "unlockRoom" });
        await alice.roomWhere((r) => r.status === "waiting");

        alice.send({ type: "setSeat", index: 1, seat: { kind: "bot", difficulty: Difficulty.Hard } });
        assert.deepEqual(await bob.nextOf("roomLeft"), { type: "roomLeft", roomId: created.id, reason: "removed" });

        alice.send({ type: "leaveRoom" });
        assert.equal((await alice.nextOf("roomLeft")).reason, "left");

        alice.socket.close();
        bob.socket.close();
    });

    it("reports room errors with their code", async () => {
        const alice = await login("good-token");

        alice.send({ type: "joinRoom", roomId: "nope" });
        assert.equal((await alice.nextOf("error")).code, "room_not_found");
        alice.send({ type: "leaveRoom" });
        assert.equal((await alice.nextOf("error")).code, "not_in_room");

        alice.socket.close();
    });

    it("starts single-player matches", async () => {
        const alice = await login("good-token");
        const logged = console.error;
        console.error = () => undefined;
        try {
            // The fake Django can't serve a deck: the start fails cleanly.
            alice.send({ type: "startSolo", settings: { map: "bulgaria", rounds: 1, placement: "random", language: "en", category: "any", neutralForces: true, powerUps: ALL_POWER_UPS, bots: [Difficulty.Easy] } });
            assert.equal((await alice.nextOf("error")).code, "internal");
        } finally {
            console.error = logged;
        }
        alice.socket.close();
    });

    it("refuses a second auth", async () => {
        const alice = await login("good-token");

        alice.send({ type: "auth", token: "good-token", protocol: PROTOCOL_VERSION });

        assert.equal((await alice.nextOf("error")).code, "bad_message");
        alice.socket.close();
    });

    it("refuses binary messages", async () => {
        const alice = await login("good-token");

        alice.socket.send(Buffer.from([1, 2, 3]), { binary: true });

        assert.equal((await alice.nextOf("error")).code, "bad_message");
        alice.socket.close();
    });

    it("closes the older connection when a user connects again", async () => {
        const first = await login("good-token");
        const second = await login("good-token");

        assert.equal((await first.nextOf("error")).code, "replaced");
        assert.equal(await first.closed, CloseCode.replaced);

        second.send({ type: "ping" });
        assert.equal((await second.next()).type, "pong");
        second.socket.close();
    });

    it("closes when the accounts service is down", async () => {
        const c = new Client(server.port);
        await c.open();
        const logged = console.error;
        console.error = () => undefined;
        try {
            c.send({ type: "auth", token: "broken-token", protocol: PROTOCOL_VERSION });
            assert.equal(((await c.next()) as { code: string }).code, "internal");
            assert.equal(await c.closed, CloseCode.unavailable);
        } finally {
            console.error = logged;
        }
    });
});

describe("http", () => {
    let server: GameServer;
    before(async () => {
        server = await startGameServer({ port: 0, django, authTimeoutMs: 1000 });
    });
    after(() => server.close());

    it("answers the health check", async () => {
        const response = await fetch(`http://127.0.0.1:${server.port}/health`);
        assert.equal(response.status, 200);
        assert.deepEqual(await response.json(), { ok: true });
    });

    it("404s anything else", async () => {
        const response = await fetch(`http://127.0.0.1:${server.port}/`);
        assert.equal(response.status, 404);
    });
});

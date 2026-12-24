import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";

import {
    installBrokenStorage,
    installMemoryStorage,
} from "app/testing/memoryStorage";

import { sfx } from "./sfx";

type Sfx = typeof import("./sfx");

/** Just enough Web Audio to count the sounds that start. */
class FakeAudioContext {
    static last: FakeAudioContext;
    state = "suspended";
    currentTime = 0;
    sampleRate = 100;
    destination = {};
    started = 0;
    resume = jest.fn(async () => undefined);
    master: ReturnType<FakeAudioContext["node"]>;

    constructor() {
        FakeAudioContext.last = this;
    }

    private node() {
        const param = () => ({
            value: 0,
            setValueAtTime: jest.fn(),
            exponentialRampToValueAtTime: jest.fn(),
        });
        const node = {
            type: "",
            buffer: null as unknown,
            gain: param(),
            frequency: param(),
            connect: (next: unknown) => next,
            start: () => this.started++,
            stop: jest.fn(),
        };
        return node;
    }

    createGain() {
        const gain = this.node();
        this.master ??= gain;
        return gain;
    }
    createOscillator() {
        return this.node();
    }
    createBufferSource() {
        return this.node();
    }
    createBiquadFilter() {
        return this.node();
    }
    createBuffer(_: number, length: number) {
        const data = new Float32Array(length);
        return { getChannelData: () => data };
    }
}

async function load(): Promise<Sfx> {
    let loaded: Sfx;
    await jest.isolateModulesAsync(async () => {
        loaded = await import("./sfx");
    });
    return loaded;
}

let storage: Map<string, string>;

beforeEach(() => {
    storage = installMemoryStorage();
    FakeAudioContext.last = undefined;
    Object.defineProperty(globalThis, "AudioContext", {
        value: FakeAudioContext,
        configurable: true,
        writable: true,
    });
});

afterEach(() => {
    delete (globalThis as Record<string, unknown>).AudioContext;
    delete (globalThis as Record<string, unknown>).window;
});

describe("mute", () => {
    it("starts unmuted, or as saved", async () => {
        expect((await load()).isMuted()).toBe(false);
        storage.set("conquiztador.muted", "1");
        expect((await load()).isMuted()).toBe(true);
    });

    it("saves the setting and tells listeners", async () => {
        const sfx = await load();
        const heard: boolean[] = [];
        const stop = sfx.onMuteChange((m) => heard.push(m));

        sfx.setMuted(true);
        expect(storage.get("conquiztador.muted")).toBe("1");
        sfx.setMuted(false);
        expect(storage.get("conquiztador.muted")).toBe("0");
        stop();
        sfx.setMuted(true);

        expect(heard).toEqual([true, false]);
    });

    it("works in memory when storage is unavailable", async () => {
        installBrokenStorage();
        const sfx = await load();

        expect(sfx.isMuted()).toBe(false);
        sfx.setMuted(true);
        expect(sfx.isMuted()).toBe(true);
    });

    it("silences the master volume of a running context", async () => {
        const sfx = await load();
        sfx.sfx.click();
        const master = FakeAudioContext.last.master;
        expect(master.gain.value).toBe(0.35);

        sfx.setMuted(true);
        expect(master.gain.value).toBe(0);
        sfx.setMuted(false);
        expect(master.gain.value).toBe(0.35);
    });
});

describe("effects", () => {
    it.each(Object.keys(sfx))("%s plays something", async (name) => {
        const loaded = await load();

        loaded.sfx[name as keyof typeof sfx]();

        expect(FakeAudioContext.last.started).toBeGreaterThan(0);
        expect(FakeAudioContext.last.resume).toHaveBeenCalled();
    });

    it("plays nothing while muted", async () => {
        storage.set("conquiztador.muted", "1");
        const { sfx } = await load();

        sfx.conquer();

        expect(FakeAudioContext.last.started).toBe(0);
    });

    it("stays silent without Web Audio", async () => {
        delete (globalThis as Record<string, unknown>).AudioContext;
        const { sfx } = await load();

        expect(() => sfx.victory()).not.toThrow();
    });

    it("unlocks audio on the first user gesture", async () => {
        const listeners: Record<string, () => void> = {};
        Object.defineProperty(globalThis, "window", {
            value: {
                addEventListener: (type: string, fn: () => void) =>
                    (listeners[type] = fn),
                removeEventListener: (type: string) => delete listeners[type],
            },
            configurable: true,
            writable: true,
        });
        await load();
        FakeAudioContext.last = undefined;

        listeners.pointerdown();

        expect(FakeAudioContext.last).toBeDefined();
        expect(Object.keys(listeners)).toEqual([]);
    });
});

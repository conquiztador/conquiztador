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

type I18n = typeof import("./index");

const realNavigator = Object.getOwnPropertyDescriptor(globalThis, "navigator");

function setGlobal(name: string, value: unknown) {
    Object.defineProperty(globalThis, name, {
        value,
        configurable: true,
        writable: true,
    });
}

/** A fresh copy of the module, as on page load. */
async function load(): Promise<I18n> {
    let loaded: I18n;
    await jest.isolateModulesAsync(async () => {
        loaded = await import("./index");
    });
    return loaded;
}

let storage: Map<string, string>;

beforeEach(() => {
    storage = installMemoryStorage();
    setGlobal("navigator", { languages: ["en-US"] });
});

afterEach(() => {
    if (realNavigator)
        Object.defineProperty(globalThis, "navigator", realNavigator);
    else delete (globalThis as Record<string, unknown>).navigator;
    delete (globalThis as Record<string, unknown>).document;
});

describe("initial language", () => {
    it("uses the saved choice", async () => {
        storage.set("conquiztador.language", "bg");
        expect((await load()).language()).toBe("bg");
    });

    it("ignores an unknown saved value and follows the browser", async () => {
        storage.set("conquiztador.language", "fr");
        setGlobal("navigator", { languages: ["fr-FR", "bg-BG"] });
        expect((await load()).language()).toBe("bg");
    });

    it("defaults to English", async () => {
        setGlobal("navigator", { languages: ["de-DE"] });
        expect((await load()).language()).toBe("en");
    });

    it("copes without storage or browser languages", async () => {
        installBrokenStorage();
        setGlobal("navigator", {});
        expect((await load()).language()).toBe("en");
    });

    it("labels the page in its language", async () => {
        storage.set("conquiztador.language", "bg");
        const document = { documentElement: { lang: "" }, title: "" };
        setGlobal("document", document);

        const i18n = await load();

        expect(document.documentElement.lang).toBe("bg");
        expect(document.title).toBe(i18n.t().menu.title);
    });
});

describe("switching language", () => {
    it("saves the choice, swaps the messages and tells listeners", async () => {
        const i18n = await load();
        const heard: string[] = [];
        const stop = i18n.onLanguageChange((l) => heard.push(l));

        i18n.setLanguage("bg");

        expect(i18n.language()).toBe("bg");
        expect(i18n.t().account.login).toBe("Вход");
        expect(storage.get("conquiztador.language")).toBe("bg");
        expect(heard).toEqual(["bg"]);

        stop();
        i18n.setLanguage("en");
        expect(heard).toEqual(["bg"]);
    });

    it("does nothing when the language is already current", async () => {
        const i18n = await load();
        const listener = jest.fn();
        i18n.onLanguageChange(listener);

        i18n.setLanguage("en");

        expect(listener).not.toHaveBeenCalled();
        expect(storage.has("conquiztador.language")).toBe(false);
    });

    it("still switches when storage is unavailable", async () => {
        const i18n = await load();
        installBrokenStorage();

        i18n.setLanguage("bg");

        expect(i18n.language()).toBe("bg");
    });

    it("cycles through the languages", async () => {
        const i18n = await load();
        expect(i18n.nextLanguage()).toBe("bg");
        i18n.setLanguage("bg");
        expect(i18n.nextLanguage()).toBe("en");
    });
});

describe("names and numbers", () => {
    it("calls the local player 'you' and localizes bot names", async () => {
        const i18n = await load();
        i18n.setLocalPlayerId("u-1");
        i18n.setLanguage("bg");

        expect(i18n.localPlayerId()).toBe("u-1");
        expect(i18n.playerName({ id: "u-1", name: "ivan" })).toBe("Ти");
        expect(i18n.playerName({ id: "bot-2", name: "Krum" })).toBe("Крум");
        expect(i18n.playerName({ id: "u-2", name: "maria" })).toBe("maria");
        expect(i18n.who({ id: "u-1", name: "ivan" })).toEqual({
            name: "Ти",
            you: true,
        });
        expect(i18n.who({ id: "u-2", name: "maria" })).toEqual({
            name: "maria",
            you: false,
        });
    });

    it("names regions, falling back to the id", async () => {
        const i18n = await load();
        expect(i18n.regionName("plovdiv")).toBe("Plovdiv");
        i18n.setLanguage("bg");
        expect(i18n.regionName("plovdiv")).toBe("Пловдив");
        expect(i18n.regionName("atlantis")).toBe("atlantis");
    });

    it("formats numbers for the current locale", async () => {
        const i18n = await load();
        expect(i18n.formatNumber(384400)).toBe("384,400");
        i18n.setLanguage("bg");
        expect(i18n.formatNumber(384400).replace(/\s/g, " ")).toBe("384 400");
    });
});

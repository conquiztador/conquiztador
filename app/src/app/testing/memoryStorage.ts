/** An in-memory `localStorage` for tests (Jest runs in Node). */
export function installMemoryStorage(): Map<string, string> {
    const items = new Map<string, string>();
    const storage = {
        getItem: (key: string) => items.get(key) ?? null,
        setItem: (key: string, value: string) => items.set(key, String(value)),
        removeItem: (key: string) => items.delete(key),
        clear: () => items.clear(),
    };
    Object.defineProperty(globalThis, "localStorage", {
        value: storage,
        configurable: true,
        writable: true,
    });
    return items;
}

/** A `localStorage` whose every call throws, like Safari's private mode. */
export function installBrokenStorage(): void {
    const fail = () => {
        throw new Error("SecurityError");
    };
    Object.defineProperty(globalThis, "localStorage", {
        value: { getItem: fail, setItem: fail, removeItem: fail },
        configurable: true,
        writable: true,
    });
}

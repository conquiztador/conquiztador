/** @jest-environment jsdom */
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";
import {
    act,
    cleanup,
    fireEvent,
    render,
    screen,
} from "@testing-library/react";

import { isMuted, setMuted } from "app/audio/sfx";
import { setLanguage } from "app/i18n";
import { CornerControls } from "./CornerControls";

function setFullscreen(enabled: boolean, element: Element | null = null) {
    Object.defineProperty(document, "fullscreenEnabled", {
        value: enabled,
        configurable: true,
    });
    Object.defineProperty(document, "fullscreenElement", {
        value: element,
        configurable: true,
    });
}

beforeEach(() => {
    setLanguage("en");
    setMuted(false);
    setFullscreen(true);
});

afterEach(cleanup);

describe("language button", () => {
    it("shows the current language and switches to the next", () => {
        render(<CornerControls />);

        fireEvent.click(screen.getByText("EN"));

        expect(screen.getByText("BG")).toBeTruthy();
        expect(screen.getByLabelText("Изключи звука")).toBeTruthy();
    });
});

describe("mute button", () => {
    it("toggles on click and with the M key", () => {
        render(<CornerControls />);

        fireEvent.click(screen.getByLabelText("Mute"));
        expect(isMuted()).toBe(true);
        expect(screen.getByLabelText("Unmute")).toBeTruthy();

        fireEvent.keyDown(window, { key: "M" });
        expect(isMuted()).toBe(false);
    });

    it("ignores M typed into a text field", () => {
        render(
            <>
                <input aria-label="name" />
                <CornerControls />
            </>
        );

        fireEvent.keyDown(screen.getByLabelText("name"), { key: "m" });

        expect(isMuted()).toBe(false);
    });

    it("follows mute changes made elsewhere", () => {
        render(<CornerControls />);

        act(() => setMuted(true));

        expect(screen.getByLabelText("Unmute")).toBeTruthy();
    });
});

describe("fullscreen button", () => {
    it("is hidden where the browser doesn't allow fullscreen", () => {
        setFullscreen(false);
        render(<CornerControls />);

        expect(screen.queryByLabelText("Fullscreen")).toBeNull();
    });

    it("enters fullscreen on click and with the F key", () => {
        const request = jest.fn(() => Promise.resolve());
        document.documentElement.requestFullscreen = request;
        render(<CornerControls />);

        fireEvent.click(screen.getByLabelText("Fullscreen"));
        fireEvent.keyDown(window, { key: "f" });
        fireEvent.keyDown(window, { key: "f", ctrlKey: true });

        expect(request).toHaveBeenCalledTimes(2);
    });

    it("exits fullscreen when already in it", () => {
        setFullscreen(true, document.documentElement);
        const exit = jest.fn(() => Promise.resolve());
        document.exitFullscreen = exit;
        render(<CornerControls />);

        fireEvent.click(screen.getByLabelText("Exit fullscreen"));

        expect(exit).toHaveBeenCalled();
    });

    it("tolerates the browser refusing fullscreen", async () => {
        const request = jest.fn(() => Promise.reject(new Error("not allowed")));
        document.documentElement.requestFullscreen = request;
        render(<CornerControls />);

        fireEvent.click(screen.getByLabelText("Fullscreen"));
        await Promise.resolve();

        expect(request).toHaveBeenCalled();
        expect(screen.getByLabelText("Fullscreen")).toBeTruthy();
    });

    it("updates when fullscreen changes", () => {
        render(<CornerControls />);

        act(() => {
            setFullscreen(true, document.documentElement);
            document.dispatchEvent(new Event("fullscreenchange"));
        });

        expect(screen.getByLabelText("Exit fullscreen")).toBeTruthy();
    });
});

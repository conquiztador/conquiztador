import { expect, Page, test } from "@playwright/test";

/** Canvas positions of the Pixi buttons at the 1280×768 viewport. */
const MENU_NEW_GAME = { x: 640, y: 384 };
const GAME_OVER_MAIN_MENU = { x: 490, y: 660 };

/**
 * Answers every question put to the player until the match ends; returns
 * how many answers were given. Clicks with the mouse: Pixi renders every
 * frame, which starves Playwright's actionability checks.
 */
async function playUntilGameOver(page: Page): Promise<number> {
    let answers = 0;
    const hud = page.locator(".hud");
    const option = page.locator(".mcq-option:enabled").first();
    const pad = page.locator(".numeric-key:enabled").first();
    while (!(await page.getByText("Game over").isVisible())) {
        const box = (await option.isVisible())
            ? await option.boundingBox()
            : null;
        if (box) {
            await page.mouse.click(
                box.x + box.width / 2,
                box.y + box.height / 2
            );
            answers++;
            await expect(option).toBeHidden();
        } else if (await pad.isVisible()) {
            await page.keyboard.type("28");
            await page.keyboard.press("Enter");
            answers++;
            await expect(pad).toBeHidden();
        } else {
            await expect(hud).toBeVisible();
            await page.waitForTimeout(100);
        }
    }
    return answers;
}

test("plays a single-player match from the menu to the game over screen", async ({
    page,
}) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
    });
    // Django's login; the token is the one the test game server accepts.
    await page.route("**/api/token/", (route) =>
        route.fulfill({ json: { token: "e2e-token" } })
    );

    await page.goto("/");
    await page.locator("canvas").waitFor();
    await page.waitForTimeout(500); // Pixi's first frames

    // The menu is drawn on the canvas.
    await page.mouse.click(MENU_NEW_GAME.x, MENU_NEW_GAME.y);
    await expect(
        page.getByRole("heading", { name: "New conquest" })
    ).toBeVisible();

    await page.getByRole("button", { name: "1", exact: true }).click();
    await page.getByRole("spinbutton").fill("1");
    await page.getByRole("button", { name: "Random" }).click();
    await page.getByRole("button", { name: "Start" }).click();

    // Single-player runs on the game server, so the player logs in first.
    await page.getByLabel("Email").fill("tester@example.com");
    await page.getByLabel("Password").fill("secret");
    await page.getByRole("button", { name: "Log in" }).click();

    // The match screen: map on the canvas, HUD and battles in the DOM.
    await expect(page.getByText("Round 1/1")).toBeVisible({ timeout: 15_000 });
    await expect(page.locator(".hud-player")).toHaveCount(2);
    await expect(page.locator(".battle-box")).toBeVisible({ timeout: 30_000 });

    expect(await playUntilGameOver(page)).toBeGreaterThan(0);

    // The game over page (canvas) replaces the match.
    await expect(page.locator(".hud")).toBeHidden({ timeout: 10_000 });
    await page.waitForTimeout(500);
    await page.mouse.click(GAME_OVER_MAIN_MENU.x, GAME_OVER_MAIN_MENU.y);

    // Back on the menu: New game opens the lobby again.
    await page.waitForTimeout(500);
    await page.mouse.click(MENU_NEW_GAME.x, MENU_NEW_GAME.y);
    await expect(
        page.getByRole("heading", { name: "New conquest" })
    ).toBeVisible();

    expect(errors).toEqual([]);
});

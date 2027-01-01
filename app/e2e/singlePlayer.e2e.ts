import { expect, Page, test } from "@playwright/test";

/**
 * Answers every question put to the player until the match ends; returns
 * how many answers were given. Clicks with the mouse: Pixi renders every
 * frame, which starves Playwright's actionability checks.
 */
async function playUntilGameOver(
    page: Page,
    gameOver = "Game over"
): Promise<number> {
    let answers = 0;
    const hud = page.locator(".hud");
    const option = page.locator(".mcq-option:enabled").first();
    const pad = page.locator(".numeric-key:enabled").first();
    while (!(await page.getByText(gameOver).isVisible())) {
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

/** Opens the game with a fake Django login; returns the page's errors. */
async function openGame(page: Page): Promise<string[]> {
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
    return errors;
}

/** Visitors are asked to log in before setting up a game. */
async function logIn(page: Page) {
    await page.getByLabel("Email").fill("tester@example.com");
    await page.getByLabel("Password").fill("secret");
    await page.getByRole("button", { name: "Log in" }).click();
}

/** One opponent, one round, random capitals. */
async function startShortMatch(page: Page) {
    await page.getByRole("button", { name: "1", exact: true }).click();
    await page.getByRole("spinbutton").fill("1");
    await page.getByRole("button", { name: "Random" }).click();
    await page.getByRole("button", { name: "Start" }).click();
}

test("plays a single-player match from the landing page to the game over screen", async ({
    page,
}) => {
    const errors = await openGame(page);
    await page.getByRole("button", { name: "New game" }).first().click();
    await logIn(page);
    await expect(
        page.getByRole("heading", { name: "New conquest" })
    ).toBeVisible();
    await startShortMatch(page);

    // The match screen: map on the canvas, HUD and battles in the DOM.
    await expect(page.getByText("Round 1/1")).toBeVisible({ timeout: 15_000 });
    await expect(page.locator(".hud-player")).toHaveCount(2);
    await expect(page.locator(".battle-box")).toBeVisible({ timeout: 30_000 });

    expect(await playUntilGameOver(page)).toBeGreaterThan(0);

    // The game over page replaces the match.
    await expect(page.locator(".hud")).toBeHidden({ timeout: 10_000 });
    await expect(page.locator(".game-over-list li")).toHaveCount(2);
    await page.getByRole("button", { name: "Main menu" }).click();

    // Back on the menu: New game opens the lobby again.
    await page.getByRole("button", { name: "New game" }).click();
    await expect(
        page.getByRole("heading", { name: "New conquest" })
    ).toBeVisible();

    expect(errors).toEqual([]);
});

const HISTORIC_MODES = [
    {
        era: "medieval",
        card: "Medieval",
        mode: "Medieval mode",
        map: "British Isles",
        about: /Saxon, Welsh, Gaelic/,
        round: "Campaign 1/1",
        over: "The war is over",
    },
    {
        era: "ancient",
        card: "Ancient",
        mode: "Ancient mode",
        map: "Greek world",
        about: /city-states, islands and kingdoms/,
        round: "Year 1/1",
        over: "Peace at last",
    },
    {
        era: "napoleonic",
        card: "Napoleonic",
        mode: "Napoleonic mode",
        map: "Italy 1796",
        about: /Bonaparte's first campaigns/,
        round: "War 1/1",
        over: "Peace is signed",
    },
    {
        era: "worldWar1",
        card: "World War I",
        mode: "World War I mode",
        map: "Western Front",
        about: /sectors around the trench line/,
        round: "Offensive 1/1",
        over: "The guns fall silent",
    },
    {
        era: "worldWar2",
        card: "World War II",
        mode: "World War II mode",
        map: "Eastern Front",
        about: /from Leningrad and Moscow to Stalingrad/,
        round: "Operation 1/1",
        over: "Cease-fire",
    },
];
for (const { era, card, mode, map, about, round, over } of HISTORIC_MODES)
    test(`plays a match on a historic map, in ${era} style`, async ({
        page,
    }) => {
        const errors = await openGame(page);
        const root = page.locator("html");

        await page.getByRole("button", { name: card, exact: true }).click();
        await logIn(page);
        await expect(page.getByRole("heading", { name: mode })).toBeVisible();
        await expect(root).toHaveAttribute("data-era", era);
        await page.getByRole("button", { name: map }).click();
        await expect(page.getByText(about)).toBeVisible();
        await startShortMatch(page);

        await expect(page.getByText(round)).toBeVisible({
            timeout: 15_000,
        });
        await expect(page.locator(".battle-box")).toBeVisible({
            timeout: 30_000,
        });
        expect(await playUntilGameOver(page, over)).toBeGreaterThan(0);

        await expect(page.locator(".game-over-list li")).toHaveCount(2, {
            timeout: 10_000,
        });
        await page.getByRole("button", { name: "Main menu" }).click();

        // The menu is back in the classic style.
        await expect(root).toHaveAttribute("data-era", "modern");
        expect(errors).toEqual([]);
    });

test("goes back to the landing page, and straight to setup once logged in", async ({
    page,
}) => {
    await openGame(page);
    const newGame = page.getByRole("button", { name: "New game" }).first();
    const landing = page.getByRole("heading", { name: "How a turn works" });

    await newGame.click();
    await page.getByRole("button", { name: "Back", exact: true }).click();
    await expect(landing).toBeVisible();

    await newGame.click();
    await logIn(page);
    await page.getByRole("button", { name: "Back", exact: true }).click();
    await expect(landing).toBeVisible();

    await newGame.click();
    await expect(
        page.getByRole("heading", { name: "New conquest" })
    ).toBeVisible();
});

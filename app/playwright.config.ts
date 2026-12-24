import { defineConfig, devices } from "@playwright/test";

/**
 * Browser tests: the real app (Vite) against the real game server with a
 * fake Django (e2e/gameServer.mts), on ports apart from the dev servers.
 */
export default defineConfig({
    testDir: "e2e",
    testMatch: "*.e2e.ts",
    timeout: 120_000,
    // One game server and one test user: matches must not overlap.
    workers: 1,
    forbidOnly: !!process.env.CI,
    reporter: process.env.CI ? "list" : "line",
    use: {
        baseURL: "http://127.0.0.1:5181",
        trace: "off",
        // At 1280×768 the landscape stage isn't scaled, so canvas buttons
        // sit at their design coordinates.
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 768 },
    },
    webServer: [
        {
            command: "npx tsx e2e/gameServer.mts",
            port: 8091,
            reuseExistingServer: false,
        },
        {
            command: "npx vite --port 5181 --host 127.0.0.1 --open false",
            url: "http://127.0.0.1:5181",
            env: { GAME_SERVER_URL: "ws://127.0.0.1:8091" },
            reuseExistingServer: false,
        },
    ],
});

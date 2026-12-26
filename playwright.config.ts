import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  // The tests skip the drawing (see helpers.ts), so several can share the processor.
  workers: process.env.CI ? 4 : 2,
  fullyParallel: true,
  timeout: 60_000,
  use: {
    ...devices['Pixel 7'],
    baseURL: 'http://localhost:4173',
    deviceScaleFactor: 1,
    launchOptions: {
      // Lets a locally installed Chromium stand in for the downloaded one.
      executablePath: process.env.CHROMIUM_PATH || undefined,
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
    },
  },
  webServer: {
    // Test what gets deployed: the production build.
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
  },
});

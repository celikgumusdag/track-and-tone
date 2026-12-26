import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  // Drawing 3D without a graphics card takes all the processor there is.
  workers: 1,
  timeout: 120_000,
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

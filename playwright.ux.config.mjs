import { defineConfig, devices } from '@playwright/test'

const executablePath = process.env.PLAYWRIGHT_EXECUTABLE_PATH
const root = process.env.UX_ARTIFACTS_DIR || 'artifacts/ux'
export default defineConfig({
  testDir: './tests/ux',
  testMatch: '**/*.spec.mjs',
  fullyParallel: true,
  workers: 1,
  timeout: 150_000,
  expect: { timeout: 8_000 },
  forbidOnly: !!process.env.CI,
  outputDir: `${root}/resultados`,
  reporter: [
    ['list'],
    ['json', { outputFile: `${root}/resultados.json` }],
    ['html', { outputFolder: `${root}/html`, open: 'never' }],
  ],
  use: {
    ...devices['Desktop Chrome'], serviceWorkers: 'block',
    reducedMotion: 'reduce', screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    ...(executablePath ? { launchOptions: { executablePath } } : {}),
  },
})

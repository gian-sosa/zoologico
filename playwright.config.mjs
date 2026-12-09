import { defineConfig, devices } from '@playwright/test'

const chromium = process.env.PLAYWRIGHT_EXECUTABLE_PATH
const defaultProjects = [
  { name:'chromium-escritorio',use:{ ...devices['Desktop Chrome'] } },
  { name:'chromium-movil',use:{ ...devices['Pixel 7'] } },
]
const extra = process.env.E2E_BROWSER_MATRIX === '1'
  ? [
      { name:'firefox-complementario', use:{ ...devices['Desktop Firefox'] } },
      { name:'webkit-complementario', use:{ ...devices['Desktop Safari'] } },
    ]
  : []
export default defineConfig({
  testDir:'./tests/e2e',
  testMatch:'**/*.spec.mjs',
  outputDir:'artifacts/e2e/test-results',
  timeout:45_000,
  expect:{ timeout:9_000 },
  fullyParallel:true,
  workers:2,
  retries:0,
  forbidOnly:!!process.env.CI,
  reporter:[
    ['list'],
    ['html',{ outputFolder:'artifacts/e2e/html',open:'never' }],
    ['json',{ outputFile:'artifacts/e2e/results.json' }],
    ['junit',{ outputFile:'artifacts/e2e/junit.xml' }],
  ],
  use:{ trace:'retain-on-failure',screenshot:'only-on-failure',serviceWorkers:'block',reducedMotion:'reduce' },
  projects:[...defaultProjects.map(p=>({
    ...p,use:{ ...p.use,...(chromium ? { launchOptions:{ executablePath:chromium } } : {}) },
  })),...extra],
})

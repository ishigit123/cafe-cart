import { defineConfig, devices } from '@playwright/test'

const PORT = Number(process.env.E2E_PORT ?? 5190)
const baseURL = `http://localhost:${PORT}`
const FIXTURES_PORT = Number(process.env.E2E_FIXTURES_PORT ?? 5191)
const fixturesURL = `http://localhost:${FIXTURES_PORT}`

const viewport = (width: number, height: number, mobile = false) => ({
  ...devices['Desktop Chrome'],
  viewport: { width, height },
  ...(mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}),
})

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  // animation-heavy tests on 8 projects in parallel; leave room on slower machines
  timeout: 45_000,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL,
    channel: process.env.PLAYWRIGHT_CHANNEL,
    trace: 'retain-on-failure',
    // Never let a test leave the local site (e.g. open wa.me).
    serviceWorkers: 'block',
  },
  projects: [
    { name: 'unit', testDir: './tests/unit' },
    { name: 'e2e-360', testDir: './tests/e2e', use: viewport(360, 800, true) },
    { name: 'e2e-390', testDir: './tests/e2e', use: viewport(390, 844, true) },
    { name: 'e2e-768', testDir: './tests/e2e', use: viewport(768, 1024) },
    { name: 'e2e-1024', testDir: './tests/e2e', use: viewport(1024, 768) },
    { name: 'e2e-1440', testDir: './tests/e2e', use: viewport(1440, 900) },
    { name: 'e2e-1920', testDir: './tests/e2e', use: viewport(1920, 1080) },
    {
      name: 'e2e-reduced-motion',
      testDir: './tests/e2e',
      use: { ...viewport(390, 844, true), contextOptions: { reducedMotion: 'reduce' } },
    },
    // Alternative catalogues (src/clients/test-fixtures), served from a second build.
    { name: 'fixtures-390', testDir: './tests/fixtures', use: { ...viewport(390, 844, true), baseURL: fixturesURL } },
    { name: 'fixtures-1440', testDir: './tests/fixtures', use: { ...viewport(1440, 900), baseURL: fixturesURL } },
  ],
  webServer: {
    // Tests run against the production build (vite preview), which also avoids
    // Vite 8's single-dev-server lock while `npm run dev` is open.
    // scripts/testing/test-servers.mjs also builds and serves the fixture bakery on FIXTURES_PORT.
    command: 'npm run build && node scripts/testing/test-servers.mjs',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
})

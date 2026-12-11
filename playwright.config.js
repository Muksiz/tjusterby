import { defineConfig } from '@playwright/test'

const perf = process.env.PERF === '1'
const port = perf ? 4188 : 5178
const baseURL = `http://127.0.0.1:${port}`

export default defineConfig({
  testDir: './tests/browser',
  testMatch: perf ? '**/performance.pw.js' : '**/game.pw.js',
  workers: 1,
  timeout: 120000,
  expect: { timeout: 20000 },
  use: { baseURL, viewport: { width: 960, height: 600 }, screenshot: 'only-on-failure' },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium', launchOptions: { args: ['--enable-unsafe-swiftshader'] } } },
    { name: 'firefox', use: { browserName: 'firefox' } },
  ],
  webServer: {
    command: `bun run ${perf ? 'preview' : 'dev'} --host 127.0.0.1 --port ${port} --strictPort`,
    url: baseURL,
  },
})

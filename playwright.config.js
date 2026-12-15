import { cpus } from 'node:os'
import { defineConfig } from '@playwright/test'

const perf = process.env.PERF === '1'
const port = perf ? 4188 : 5178
const baseURL = `http://127.0.0.1:${port}`
// (the benchmark: the machine's own GPU and WebGPU, and no frame rate cap in either browser, so a fast GPU still shows
// what a change gains instead of 60 fps)
const CHROME_GPU = ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=vulkan', '--enable-features=Vulkan', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--disable-gpu-vsync', '--disable-frame-rate-limit']
const FIREFOX_UNCAPPED = { 'layout.frame_rate': 0, 'docshell.event_starvation_delay_hint': 1 }

export default defineConfig({
  testDir: './tests/browser',
  testMatch: perf ? '**/performance.pw.js' : '**/game.pw.js',
  // (the regression tests side by side: each has its own page and storage, and most of their time is SwiftShader drawing
  // the map on the CPU, so a worker for every four cores, at most four; the benchmark alone, so it measures one game)
  fullyParallel: !perf,
  workers: perf ? 1 : Math.max(1, Math.min(4, Math.floor(cpus().length / 4))),
  timeout: 120000,
  expect: { timeout: 20000 },
  // (the benchmark at a common desktop size, as many pixels as a player's window has)
  use: { baseURL, viewport: perf ? { width: 1600, height: 900 } : { width: 960, height: 600 }, screenshot: 'only-on-failure' },
  projects: [
    // (the regression tests keep SwiftShader, which runs anywhere; Chromium falls back to it where there is no GPU)
    { name: 'chromium', use: { browserName: 'chromium', launchOptions: { args: perf ? CHROME_GPU : ['--enable-unsafe-swiftshader'] } } },
    { name: 'firefox', use: { browserName: 'firefox', launchOptions: perf ? { firefoxUserPrefs: FIREFOX_UNCAPPED } : {} } },
  ],
  webServer: {
    command: `bun run ${perf ? 'preview' : 'dev'} --host 127.0.0.1 --port ${port} --strictPort`,
    url: baseURL,
  },
})

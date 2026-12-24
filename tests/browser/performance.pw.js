import { test, expect } from '@playwright/test'

// Report performance without machine-dependent pass thresholds. `?bench` exposes window.__world in the production
// build, so each view also reports the main thread's time a frame (cpuMs), draw calls and triangles. BENCH_QUERY adds to
// every URL, to compare a switch: BENCH_QUERY='&nobudget' bun run benchmark (each row says what it ran with)
const EXTRA = process.env.BENCH_QUERY || ''
const VIEWS = [
  // where the game starts, over Tjusterby
  { name: 'home' },
  // close over Borgå's town centre, the most houses, cars and trim on screen
  { name: 'town', lat: 60.3935, lon: 25.664, dist: 220, phi: .95, theta: .4 },
  // far and low over the whole board, the most terrain and forest chunks out to the horizon
  { name: 'wide', lat: 60.36, lon: 25.62, dist: 2600, phi: 1.3, theta: .8 },
  // close over the widest farmland north of Tjusterby: standing grain all round (BENCH_QUERY='&noplants' without)
  { name: 'fields', lat: 60.4125, lon: 25.4828, dist: 90, phi: 1.05, theta: .4 },
]

// (Chromium is measured on both backends: WebGPU where it has one, and WebGL 2 with ?webgl, as Firefox and Safari
// mostly draw)
for (const quality of ['high', 'low']) for (const webgl of [false, true]) {
  test(`production startup and frame times on ${quality}${webgl ? ' with ?webgl' : ''}`, async ({ page, browserName, baseURL }) => {
    test.skip(webgl && browserName !== 'chromium', 'only Chromium has both backends to compare')
    test.setTimeout(240000)
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('request', r => {
      if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== baseURL) errors.push(r.url())
    })
    await page.addInitScript(q => { localStorage['tjusterby-3d-prefs'] = JSON.stringify({ quality: q }) }, quality)
    await page.goto((webgl ? '/map.html?bench&webgl' : '/map.html?bench') + EXTRA)
    await expect(page.locator('#loader')).toBeHidden({ timeout: 90000 })
    const start = await page.evaluate(() => ({
      backend: window.__world.backend,
      readyMs: Math.round(performance.now()),
      bytes: performance.getEntriesByType('resource').reduce((n, r) => n + r.encodedBodySize, 0),
    }))
    const rows = []
    for (const v of VIEWS) {
      const m = await page.evaluate(async v => {
        const w = window.__world
        const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
        if (v.lat) w.flyToLatLon(v.lat, v.lon, v.dist, v.phi, v.theta)
        // (the flight, then the chunks round the new view built)
        await sleep(v.lat ? 6000 : 4000)
        for (let i = 0; i < 20 && w.info.waiting; i++) await sleep(500)
        const intervals = [], cpu = []
        const t0 = performance.now()
        let last = t0, sec = t0
        while (last - t0 < 8000) {
          const now = await new Promise(resolve => requestAnimationFrame(() => resolve(performance.now())))
          intervals.push(now - last)
          last = now
          if (now - sec > 1000) { sec = now; cpu.push(w.cpuMs) }
        }
        const sorted = [...intervals].sort((a, b) => a - b)
        const info = w.info
        return {
          fps: +(1000 * intervals.length / (last - t0)).toFixed(1),
          p95Ms: Math.round(sorted[Math.floor(sorted.length * .95)]),
          cpuMs: +(cpu.reduce((a, b) => a + b, 0) / Math.max(1, cpu.length)).toFixed(2),
          calls: info.calls, tris: info.tris,
        }
      }, v)
      rows.push({ view: v.name, ...m })
    }
    console.log(JSON.stringify({ browser: browserName, quality, query: EXTRA, ...start, views: rows }))
    expect(errors).toEqual([])
  })
}

// Debug mode's stress test (?dev, Inställningar → Felsökningsläge, 3×): every fleet the map holds, three times the
// background cars. The traffic's own cost shows in cpuMs.
test('production frame times with 3× debug traffic', async ({ page, browserName }) => {
  test.setTimeout(240000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(() => { localStorage['tjusterby-3d-prefs'] = JSON.stringify({ quality: 'high', debug: true, debugStress: 3 }) })
  await page.goto('/map.html?bench&dev' + EXTRA)
  await expect(page.locator('#loader')).toBeHidden({ timeout: 90000 })
  const rows = []
  for (const v of VIEWS.slice(0, 2)) {
    rows.push({ view: v.name, ...await page.evaluate(async v => {
      const w = window.__world
      const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
      if (v.lat) w.flyToLatLon(v.lat, v.lon, v.dist, v.phi, v.theta)
      // (the fleets spread out on the roads first)
      await sleep(v.lat ? 8000 : 12000)
      const t0 = performance.now(), cpu = [], intervals = []
      let last = t0, sec = t0
      while (last - t0 < 10000) {
        const now = await new Promise(resolve => requestAnimationFrame(() => resolve(performance.now())))
        intervals.push(now - last)
        last = now
        if (now - sec > 1000) { sec = now; cpu.push(w.cpuMs) }
      }
      intervals.sort((a, b) => a - b)
      return {
        fps: +(1000 * intervals.length / (last - t0)).toFixed(1),
        p95Ms: Math.round(intervals[Math.floor(intervals.length * .95)]),
        cpuMs: +(cpu.reduce((a, b) => a + b, 0) / Math.max(1, cpu.length)).toFixed(2),
        calls: w.info.calls, tris: w.info.tris,
      }
    }, v) })
  }
  console.log(JSON.stringify({ browser: browserName, quality: 'high', traffic: '3x', query: EXTRA, backend: await page.evaluate(() => window.__world.backend), views: rows }))
  expect(errors).toEqual([])
})

import { test, expect } from '@playwright/test'

// Report performance without machine-dependent pass thresholds.
for (const quality of ['high', 'low']) {
  test(`production startup and idle frame times on ${quality}`, async ({ page, browserName, baseURL }) => {
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('request', r => {
      if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== baseURL) errors.push(r.url())
    })
    await page.addInitScript(q => { localStorage['tjusterby-3d-prefs'] = JSON.stringify({ quality: q }) }, quality)
    await page.goto('/')
    await expect(page.locator('#loader')).toBeHidden({ timeout: 90000 })
    const metrics = await page.evaluate(async () => {
      const readyMs = Math.round(performance.now())
      const bytes = performance.getEntriesByType('resource').reduce((n, r) => n + r.encodedBodySize, 0)
      await new Promise(resolve => setTimeout(resolve, 5000))
      const intervals = []
      const start = performance.now()
      let last = start
      while (last - start < 10000) {
        const now = await new Promise(resolve => requestAnimationFrame(() => resolve(performance.now())))
        intervals.push(now - last)
        last = now
      }
      intervals.sort((a, b) => a - b)
      return { readyMs, bytes, fps: +(1000 * intervals.length / (last - start)).toFixed(1), p95Ms: Math.round(intervals[Math.floor(intervals.length * .95)]) }
    })
    console.log(browserName, quality, metrics)
    expect(errors).toEqual([])
  })
}

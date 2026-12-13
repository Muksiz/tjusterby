import { test, expect } from '@playwright/test'

const saveKey = 'tjusterby-idle'
const saved = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), saveKey)
async function start(page, state = {}) {
  await page.addInitScript(({ state, key }) => {
    localStorage[key] ??= JSON.stringify(state)
    localStorage['tjusterby-3d-prefs'] ??= JSON.stringify({ quality: 'low' })
  }, { state, key: saveKey })
  await page.goto('/')
}
const ready = page => expect(page.locator('#loader')).toBeHidden({ timeout: 90000 })

let failures
test.beforeEach(({ page, baseURL }) => {
  failures = []
  page.on('pageerror', e => failures.push(e.message))
  page.on('request', r => {
    if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== baseURL) failures.push(r.url())
  })
})
test.afterEach(() => expect(failures).toEqual([]))

test('the spinning needle stays pinned to the centre of the dial', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const gate = Promise.withResolvers()
  await page.route('**/map/main/meta.json', async route => {
    await gate.promise
    await route.continue()
  })
  try {
    await start(page)
    const offsets = await page.locator('.compass').evaluate(compass => {
      const needle = compass.querySelector('.needle')
      const pin = needle.querySelector('circle')
      // hold the rings and the dial flat, so only the needle turns
      for (const part of compass.querySelectorAll('.gimbal, .dial')) part.style.animation = part.style.transform = 'none'
      const [spin] = needle.getAnimations()
      spin.pause()
      const face = compass.getBoundingClientRect()
      return [0, .25, .5, .75].map(turn => {
        spin.currentTime = turn * spin.effect.getTiming().duration
        const rect = pin.getBoundingClientRect()
        return Math.hypot(rect.x + rect.width / 2 - face.x - face.width / 2,
          rect.y + rect.height / 2 - face.y - face.height / 2)
      })
    })
    expect(Math.max(...offsets)).toBeLessThan(1)
  } finally {
    gate.resolve()
  }
})

test('a map outage preserves both road plans and the panel can fund a tractor', async ({ page }) => {
  const roads = { main: [{ op: 'bulldoze', at: [530, 270] }], lovisa: [{ op: 'bulldoze', at: [440, 120] }] }
  await page.route('**/map/main/meta.json', route => route.fulfill({ status: 503, body: 'Unavailable' }))
  await start(page, { roads })
  await expect(page.locator('#loader.err')).toBeVisible()
  expect((await saved(page)).roads).toEqual(roads)
  for (let i = 0; i < 20; i++) await page.locator('#sellHay').click()
  await page.locator('[data-b=traktor]').click({ timeout: 5000 })
  expect((await saved(page)).own.traktor).toBe(1)
  await page.unroute('**/map/main/meta.json')
  await page.locator('#retryMap').click()
  await ready(page)
  await expect(page.locator('#o-traktor')).toContainText('1 st')
  expect((await saved(page)).roads).toEqual(roads)
})

test('Lovisa loads on demand, recovers from a failed trip and supports repeated reduced-motion trips', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const requests = []
  page.on('request', r => { if (/lovisa/i.test(r.url())) requests.push(r.url()) })
  await start(page, { route: 'ostbanan', done: { p_lovisa: true, p_ostbanan: true, p_station: true } })
  await ready(page)
  expect(requests).toEqual([])
  await page.route('**/map/lovisa/meta.json', r => r.fulfill({ status: 503 }), { times: 1 })
  const travel = page.locator('#golovisa')
  await travel.click()
  await expect(page.locator('#travelError')).toBeVisible()
  await expect(page.locator('.mapfade.on')).toHaveCount(0)
  for (const board of ['lovisa', 'main', 'lovisa', 'main']) {
    await travel.click()
    await expect.poll(() => page.evaluate(() => window.__world.where)).toBe(board)
    await expect(page.locator('.mapfade.on')).toHaveCount(0)
  }
})

test('sell a bale on the map, buy and follow a tractor, move the camera and change theme', async ({ page }) => {
  await start(page, { money: 19, earned: 19 })
  await ready(page)
  const bale = await page.evaluate(() => {
    const world = window.__world
    const count = world.debug.scene.getObjectByName('bales').count
    for (let i = 0; i < count; i++) {
      const p = world.debugBale(i)
      const { x, y } = world.screen(p.x, p.y, p.z)
      if (document.elementFromPoint(x, y)?.tagName === 'CANVAS' && world.debug.pick(x, y)?.kind === 'bale') return { x, y }
    }
    throw new Error('No visible bale on the starting map')
  })
  await page.mouse.click(bale.x, bale.y)
  await expect(page.locator('#money')).toContainText('20')
  await page.locator('[data-b=traktor]').click()
  await expect(page.locator('#follow')).toBeVisible()
  // the right button turns the view round what is followed, the left one lets go of it
  const drag = async button => {
    const { x, y } = await page.evaluate(() => { const r = document.querySelector('#mapbox canvas:not(#loadbg)').getBoundingClientRect(); return { x: r.left + r.width * .6, y: r.top + r.height * .5 } })
    await page.mouse.move(x, y)
    await page.mouse.down({ button })
    await page.mouse.move(x + 60, y, { steps: 5 })
    await page.mouse.up({ button })
  }
  await drag('right')
  await expect(page.locator('#fstop')).toBeVisible()
  await drag('left')
  await expect(page.locator('#fstop')).toBeHidden()
  const target = () => page.evaluate(() => window.__world.debug.controls.target.toArray())
  const before = await target()
  await page.keyboard.down('w')
  await expect.poll(target).not.toEqual(before)
  await page.keyboard.up('w')
  await page.locator('#vset').click()
  await page.evaluate(() => {
    const world = window.__world
    world.setWeather('clear')
    world.setTime('day')
    world.setTimeOfDay(.34)
  })
  const scenery = () => page.evaluate(() => {
    const { scene, tabletop } = window.__world.debug
    const table = scene.children.find(o => o.geometry?.type === 'CircleGeometry' && o.receiveShadow)
    return [scene.background.getHex(), scene.fog.color.getHex(), table.material.color.getHex(), table.visible, tabletop.props.visible]
  })
  for (const theme of ['light', 'oled', 'green']) {
    await page.locator('label:has(input[name=theme][value=' + theme + '])').click()
    expect(await page.locator('html').getAttribute('data-theme')).toBe(theme === 'green' ? null : theme)
    await expect.poll(scenery).toEqual([0x9dcbee, 0x9dcbee, 0x173d2f, true, true])
  }
  expect((await saved(page)).own.traktor).toBe(1)
})

test('restarting cancels a pending prison edition', async ({ page }) => {
  // Stop the renderer and control the delayed ending without waiting for the animation.
  await page.route('**/map/main/meta.json', route => route.abort())
  await page.addInitScript(() => {
    const schedule = window.setTimeout
    window.setTimeout = (fn, delay, ...args) => {
      if (delay === 600 && !window.pendingEnding) {
        window.pendingEnding = fn
        return 0
      }
      return schedule(fn, delay, ...args)
    }
  })
  await start(page, { money: 100, earned: 100, exposed: 1, susp: 96 })
  await expect(page.locator('#loader.err')).toBeVisible()
  await page.locator('#kuvert').click()
  await expect.poll(async () => (await saved(page)).jailed).toBe(true)
  await page.locator('#vset').click()
  await page.locator('#restart').click()
  await page.locator('#restart').click()
  await page.evaluate(() => window.pendingEnding())
  await expect(page.locator('#ov')).toBeHidden()
  expect((await saved(page)).jailed).toBe(false)
})

for (const [heading, state] of [
  ['wh', { won: true, route: 'ostbanan' }],
  ['lh', { lost: true, gemOn: true, route: 'googol', stage: 6 }],
  ['ah', { jailed: true, albert: true, route: 'ostbanan' }],
  ['jh', { jailed: true, exposed: 2 }],
]) {
  test(`restore ending #${heading} and start over`, async ({ page }) => {
    await page.route('**/map/main/meta.json', route => route.abort())
    await start(page, state)
    await expect(page.locator('#loader.err')).toBeVisible()
    await expect(page.locator(`#${heading}`)).toBeVisible()
    await page.locator('#again').click()
    await expect(page.locator('#ov')).toBeHidden()
    expect(await saved(page)).toMatchObject({ route: null, jailed: false, won: false, lost: false })
  })
}

// The graphics settings must each change what is drawn, not only the button: Låg/Hög the resolution, the shadows and the
// detail at once, the engine the backend the map runs on after the reload it asks for. (At a device pixel ratio of 2, so
// Hög's resolution differs from Låg's; ?nobudget so the frame budget doesn't lower it on a slow machine.)
test.describe('graphics settings', () => {
  test.use({ deviceScaleFactor: 2 })
  const look = page => page.evaluate(async () => {
    await new Promise(r => setTimeout(r, 1500))
    const w = window.__world, r = w.debug.renderer
    return { ratio: r.getPixelRatio(), shadows: r.shadowMap.enabled, tris: w.info.tris, backend: w.backend, samples: r.samples }
  })
  const pick = (page, name, value) => page.locator(`#settings label:has(input[name=${name}][value=${value}])`).click()

  test('Låg and Hög change the resolution, the shadows and the detail drawn', async ({ page }) => {
    await page.addInitScript(() => { localStorage['tjusterby-3d-prefs'] ??= JSON.stringify({ quality: 'high' }) })
    await page.goto('/?nobudget')
    await ready(page)
    const high = await look(page)
    await page.locator('#vset').click()
    await pick(page, 'quality', 'low')
    const low = await look(page)
    expect(high.ratio).toBe(2)
    expect(low.ratio).toBe(1)
    expect([high.shadows, low.shadows]).toEqual([true, false])
    expect(low.tris).toBeLessThan(high.tris * .8)
    // and back
    await pick(page, 'quality', 'high')
    const again = await look(page)
    expect([again.ratio, again.shadows]).toEqual([2, true])
    expect(again.tris).toBeGreaterThan(low.tris)
  })

  test('MSAA follows the quality at load: off on Låg, on on Hög after the reload it asks for', async ({ page }) => {
    await page.addInitScript(() => { localStorage['tjusterby-3d-prefs'] ??= JSON.stringify({ quality: 'low' }) })
    await page.goto('/?nobudget')
    await ready(page)
    expect((await look(page)).samples).toBe(0)
    await page.locator('#vset').click()
    await expect(page.locator('#reload')).toBeHidden()
    await pick(page, 'quality', 'high')
    await expect(page.locator('#qnote')).toContainText('kantutjämning')
    await expect(page.locator('#reload')).toBeVisible()
    await page.locator('#reload').click()
    await ready(page)
    expect((await look(page)).samples).toBe(4)
  })

  test('the engine setting changes the backend after the reload it asks for', async ({ page }) => {
    await page.addInitScript(() => { localStorage['tjusterby-3d-prefs'] ??= JSON.stringify({ quality: 'low', renderer: 'webgpu' }) })
    await page.goto('/?nobudget')
    await ready(page)
    // (WebGPU where the browser has an adapter for it; without one the map falls back to WebGL 2 and says so)
    const gpu = await page.evaluate(async () => Boolean(await navigator.gpu?.requestAdapter?.().catch(() => null)))
    expect((await look(page)).backend).toBe(gpu ? 'webgpu' : 'webgl2')
    await page.locator('#vset').click()
    await pick(page, 'renderer', 'webgl')
    await expect(page.locator('#greload')).toBeVisible()
    await page.locator('#greload').click()
    await ready(page)
    expect((await look(page)).backend).toBe('webgl2')
    expect(await page.evaluate(() => window.__world.debug.renderer.backend.isWebGLBackend === true)).toBe(true)
    if (!gpu) return
    await page.locator('#vset').click()
    await pick(page, 'renderer', 'webgpu')
    await page.locator('#greload').click()
    await ready(page)
    expect((await look(page)).backend).toBe('webgpu')
  })
})

test('time, season and weather flyouts fit on a phone and restore independent choices', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await start(page)
  await ready(page)
  const choices = [['vday', 'time', 'evening'], ['vwinter', 'season', 'spring'], ['vweather', 'weather', 'rain']]
  for (const [id, key, mode] of choices) {
    await page.locator('#' + id).hover()
    const option = page.locator('[data-' + key + '="' + mode + '"]')
    await option.click()
    await expect(option).toHaveAttribute('aria-pressed', 'true')
    expect(await option.evaluate(b => [...b.parentElement.children].every(c => c.scrollWidth <= c.clientWidth))).toBe(true)
  }
  await page.reload()
  await ready(page)
  for (const [, key, mode] of choices) {
    await expect(page.locator('[data-' + key + '="' + mode + '"]')).toHaveAttribute('aria-pressed', 'true')
  }
  await expect.poll(() => page.evaluate(() => window.__world.debug.weather.rain)).toBe(1)
  await page.locator('#vweather').hover()
  await page.locator('[data-weather="auto"]').click()
  await expect.poll(() => page.evaluate(() => window.__world.debug.weather.rain)).toBe(0)
})

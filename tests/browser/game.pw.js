import { test, expect } from '@playwright/test'

const saveKey = 'tjusterby-story-idle'
const saved = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), saveKey)
async function start(page, state = {}) {
  await page.addInitScript(({ state, key }) => {
    localStorage[key] ??= JSON.stringify(state)
    localStorage['tjusterby-3d-prefs'] ??= JSON.stringify({ quality: 'low' })
  }, { state, key: saveKey })
  // (the map by itself, as tools have it: without a query the page leads to the game, index.html)
  await page.goto('/map.html?nobudget')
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

test('Esc pauses and resumes at home, including while reading a note', async ({ page }) => {
  // Exercise the key directly even on browsers that would take Esc to release the mouse.
  await page.addInitScript(() => { delete Element.prototype.requestPointerLock })
  await page.goto('/?dev&nobudget&place=home')
  await expect(page.locator('#veil')).not.toHaveClass(/\bon\b/, { timeout: 90000 })
  const menu = page.locator('#pause'), note = page.locator('#note')
  for (const reading of [false, true]) {
    if (reading) await note.evaluate(el => { el.hidden = false })
    await page.keyboard.press('Escape')
    await expect(menu).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(menu).toBeHidden()
    if (reading) await expect(note).toBeVisible()
  }
})

test('painted scenes are up while the map loads, and gone after', async ({ page }) => {
  const gate = Promise.withResolvers()
  await page.route('**/map/main/meta.json', async route => {
    await gate.promise
    await route.continue()
  })
  try {
    await start(page)
    await expect(page.locator('#loader .entry img').first()).toBeVisible()
  } finally {
    gate.resolve()
  }
  await ready(page)
  await expect(page.locator('#loader .entry')).toHaveCount(0)
})

test('a map outage preserves both road plans and the panel can fund a tractor', async ({ page }) => {
  const roads = { main: [{ op: 'bulldoze', at: [530, 270] }], lovisa: [{ op: 'bulldoze', at: [440, 120] }] }
  await page.route('**/map/main/meta.json', route => route.fulfill({ status: 503, body: 'Unavailable' }))
  await start(page, { roads })
  await expect(page.locator('#loader.err')).toBeVisible()
  expect((await saved(page)).roads).toEqual(roads)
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

test('buy and follow a tractor, and move the camera', async ({ page }) => {
  await start(page, { money: 20, earned: 20, gift: true })
  await ready(page)
  await page.locator('[data-b=traktor]').click()
  // (it comes in hand, and is bought as it is put down on a field: the one nearest the middle of the view)
  await expect(page.locator('#putbar')).toBeVisible()
  expect((await saved(page)).own.traktor).toBe(0)
  const field = await page.evaluate(() => {
    const { camera, L, THREE, placing } = window.__world.debug, r = document.querySelector('#mapbox canvas').getBoundingClientRect()
    const at = ({ f }) => { const v = new THREE.Vector3(f.x, L.height(f.x, f.z), f.z).project(camera); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height } }
    const far = p => Math.hypot(p.x - r.left - r.width * .7, p.y - r.top - r.height / 2)
    return placing().openFields('traktor').map(at).sort((a, b) => far(a) - far(b))[0]
  })
  await page.mouse.click(field.x, field.y)
  await expect(page.locator('#putbar')).toBeHidden()
  expect((await saved(page)).own.traktor).toBe(1)
  // (pressed again where it drives now, it is followed)
  await expect(async () => {
    const at = await page.evaluate(() => {
      const { camera, THREE, vehicles } = window.__world.debug, r = document.querySelector('#mapbox canvas').getBoundingClientRect(), o = vehicles.all.find(v => v.userData.kind === 'traktor')
      const v = new THREE.Vector3(0, 1, 0).applyMatrix4(o.matrixWorld).project(camera)
      return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }
    })
    await page.mouse.click(at.x, at.y)
    await expect(page.locator('#follow')).toBeVisible({ timeout: 1000 })
  }).toPass()
  // the right button turns the view round what is followed, the left one lets go of it
  const drag = async button => {
    const { x, y } = await page.evaluate(() => { const r = document.querySelector('#mapbox canvas').getBoundingClientRect(); return { x: r.left + r.width * .6, y: r.top + r.height * .5 } })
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
  expect((await saved(page)).own.traktor).toBe(1)
})

for (const [heading, state] of [
  ['wh', { won: true, route: 'ostbanan' }],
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
    expect(await saved(page)).toMatchObject({ route: null, jailed: false, won: false })
  })
}

// The graphics settings (chosen in the pause menu, story/pause.js) must each change what is drawn: Låg/Hög the resolution, the
// shadows and the detail at once, the engine the backend the map runs on after a reload. (At a device pixel ratio of 2, so
// Hög's resolution differs from Låg's; ?nobudget so the frame budget doesn't lower it on a slow machine. In a small window,
// as SwiftShader draws every pixel on the CPU.)
test.describe('graphics settings', () => {
  test.use({ deviceScaleFactor: 2, viewport: { width: 640, height: 400 } })
  const look = page => page.evaluate(async () => {
    await new Promise(r => setTimeout(r, 1500))
    const w = window.__world, r = w.debug.renderer
    return { ratio: r.getPixelRatio(), shadows: r.shadowMap.enabled, tris: w.info.tris, backend: w.backend, samples: r.samples }
  })
  const quality = (page, q) => page.evaluate(q => window.__world.setQuality(q), q)
  // chosen, and the page loaded again
  const reload = async (page, choice) => {
    await page.evaluate(c => { localStorage['tjusterby-3d-prefs'] = JSON.stringify({ ...JSON.parse(localStorage['tjusterby-3d-prefs']), ...c }) }, choice)
    await page.reload()
    await ready(page)
  }

  test('Låg and Hög change the resolution, the shadows and the detail drawn', async ({ page }) => {
    await page.addInitScript(() => { localStorage['tjusterby-3d-prefs'] ??= JSON.stringify({ quality: 'high' }) })
    await page.goto('/map.html?nobudget')
    await ready(page)
    const high = await look(page)
    await quality(page, 'low')
    const low = await look(page)
    expect(high.ratio).toBe(2)
    expect(low.ratio).toBe(1)
    expect([high.shadows, low.shadows]).toEqual([true, false])
    expect(low.tris).toBeLessThan(high.tris * .8)
    // and back
    await quality(page, 'high')
    const again = await look(page)
    expect([again.ratio, again.shadows]).toEqual([2, true])
    expect(again.tris).toBeGreaterThan(low.tris)
  })

  test('MSAA follows the quality at load: off on Låg, on on Hög after a reload', async ({ page }) => {
    await page.addInitScript(() => { localStorage['tjusterby-3d-prefs'] ??= JSON.stringify({ quality: 'low' }) })
    await page.goto('/map.html?nobudget')
    await ready(page)
    expect((await look(page)).samples).toBe(0)
    await reload(page, { quality: 'high' })
    expect((await look(page)).samples).toBe(4)
  })

  test('the engine setting changes the backend after a reload', async ({ page }) => {
    await page.addInitScript(() => { localStorage['tjusterby-3d-prefs'] ??= JSON.stringify({ quality: 'low', renderer: 'webgpu' }) })
    await page.goto('/map.html?nobudget')
    await ready(page)
    // (WebGPU where the browser has an adapter for it; without one the map falls back to WebGL 2 and says so)
    const gpu = await page.evaluate(async () => Boolean(await navigator.gpu?.requestAdapter?.().catch(() => null)))
    expect((await look(page)).backend).toBe(gpu ? 'webgpu' : 'webgl2')
    await reload(page, { renderer: 'webgl' })
    expect((await look(page)).backend).toBe('webgl2')
    expect(await page.evaluate(() => window.__world.debug.renderer.backend.isWebGLBackend === true)).toBe(true)
    if (!gpu) return
    await reload(page, { renderer: 'webgpu' })
    expect((await look(page)).backend).toBe('webgpu')
  })
})

// first person (issue #308): walk, drive, walk, and back to the map; the wheel never takes the map down into it. (Movement is checked loosely: SwiftShader draws a few frames a second, and a frame steps at most 0.1 s)
test('step down into first person, walk, drive, walk and go back to the map', async ({ page }) => {
  test.setTimeout(300000)
  await start(page)
  await ready(page)
  const st = () => page.evaluate(() => window.__world.walkState())
  const walking = () => page.evaluate(() => window.__world.walking)
  const box = await page.locator('#mapbox canvas').boundingBox()
  const mid = { x: box.x + box.width * .62, y: box.y + box.height * .55 }
  await page.mouse.move(mid.x, mid.y)
  // the wheel all the way in, and on: still the map
  for (let i = 0; i < 20; i++) await page.mouse.wheel(0, -600)
  expect(await walking()).toBe(null)
  const target0 = await page.evaluate(() => { const w = window.__world, t = w.debug.controls.target.toArray(); w.enterWalk(t[0], t[2]); return t })
  expect(await walking()).toBe('walk')
  await expect(page.locator('#fpbar')).toBeVisible()
  await expect(page.locator('#fpcar')).toHaveText(/Kör/)
  // (the panel is put away, and the map has the whole window)
  await expect(page.locator('#panel')).toBeHidden()
  await expect(page.locator('#showp')).toBeHidden()
  await expect.poll(async () => (await st()).blending, { timeout: 20000 }).toBe(false)
  const eyes = () => page.evaluate(() => { const w = window.__world, c = w.debug.camera.position; return { x: c.x, y: c.y, z: c.z, ground: w.L.height(c.x, c.z) } })
  const e0 = await eyes()
  expect(e0.y - e0.ground).toBeGreaterThan(.5)
  expect(e0.y - e0.ground).toBeLessThan(3)
  // (down where the map was looking, near enough)
  expect(Math.hypot(e0.x - target0[0], e0.z - target0[2])).toBeLessThan(150)
  expect((await st()).solids).toBeGreaterThan(1000)
  // the mouse looks round (a click takes the pointer lock where the browser gives one, else dragging looks round)
  const yaw0 = (await st()).me.yaw
  await page.mouse.move(mid.x, mid.y)
  await page.mouse.down()
  await page.mouse.move(mid.x + 120, mid.y, { steps: 6 })
  await page.mouse.up()
  // (the mouse stays captured where the browser gives the lock, world/mouselock.js; freed here as the first Esc frees it,
  // so the car's button can be clicked, and a while later Esc reaches the page again)
  const locked = () => page.evaluate(() => !!document.pointerLockElement)
  const free = async () => { await page.evaluate(() => document.exitPointerLock?.()); await expect.poll(locked).toBe(false); await page.waitForTimeout(400) }
  await free()
  expect(await walking()).toBe('walk')
  expect((await st()).me.yaw).not.toBeCloseTo(yaw0, 2)
  // W walks
  const w0 = (await st()).me
  await page.keyboard.down('w')
  await expect.poll(async () => { const m = (await st()).me; return Math.hypot(m.x - w0.x, m.z - w0.z) > .5 || m.blocked }, { timeout: 20000 }).toBe(true)
  await page.keyboard.up('w')
  // the button: into a car, driven on W and steered on A
  await page.locator('#fpcar').click()
  await expect.poll(walking).toBe('drive')
  await expect(page.locator('#fpcar')).toHaveText(/Kliv ur/)
  await expect(page.locator('#panel')).toBeHidden()
  expect((await st()).car.shown).toBe(true)
  // (the speed and the gear are on the dashboard; as words only when the car is seen from outside)
  const hud = page.locator('#speed')
  await expect(hud).toBeHidden()
  await page.keyboard.press('c')
  await expect(hud).toBeVisible()
  await expect(hud).toContainText('DSC på')
  await page.keyboard.press('v')
  await expect(hud).toContainText('DSC av')
  await page.keyboard.press('v')
  await expect(hud).toContainText('DSC på')
  await page.keyboard.press('c')
  await expect(hud).toBeHidden()
  const c0 = (await st()).car
  await page.keyboard.down('w')
  await page.keyboard.down('a')
  await expect.poll(async () => { const c = (await st()).car; return (Math.hypot(c.x - c0.x, c.z - c0.z) > .5 || c.blocked) && Math.abs(c.h - c0.h) > .01 }, { timeout: 20000 }).toBe(true)
  await page.keyboard.up('a')
  await page.keyboard.up('w')
  // S brakes, then reverses
  await page.keyboard.down('s')
  await expect.poll(async () => (await st()).car.v, { timeout: 20000 }).toBeLessThan(0)
  await page.keyboard.up('s')
  // one gets in to the driver's view; C to the follow camera behind the car, above the ground
  expect((await st()).cockpit).toBe(true)
  await expect.poll(() => page.evaluate(() => window.__world.debug.camera.near)).toBeLessThan(.1)
  await page.keyboard.press('c')
  await expect.poll(async () => (await st()).cockpit).toBe(false)
  await page.waitForTimeout(300)
  const cam = await page.evaluate(() => { const w = window.__world, c = w.debug.camera.position, s = w.walkState().car; return { d: Math.hypot(c.x - s.x, c.z - s.z), up: c.y - w.L.height(c.x, c.z) } })
  expect(cam.d).toBeLessThan(12)
  expect(cam.up).toBeGreaterThan(.3)
  await page.keyboard.press('c')
  await expect.poll(async () => (await st()).cockpit).toBe(true)
  // F gets out again, by the car, which stays parked
  await page.keyboard.press('f')
  await expect.poll(walking).toBe('walk')
  const out = await st()
  expect(Math.hypot(out.me.x - out.car.x, out.me.z - out.car.z)).toBeLessThan(5)
  expect(out.car.shown).toBe(true)
  expect(out.cockpit).toBe(false)
  // Esc: back on the map, the controls back, the car put away, the panel back
  await free()
  await page.keyboard.press('Escape')
  await expect.poll(walking).toBe(null)
  await expect(page.locator('#fpbar')).toBeHidden()
  await expect(page.locator('#panel')).toBeVisible()
  await expect.poll(() => page.evaluate(() => window.__world.debug.controls.enabled), { timeout: 20000 }).toBe(true)
  expect((await st()).car.shown).toBe(false)
})

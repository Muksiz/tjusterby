// The loading screens' artwork (src/entry.js), made from the game itself: a picture of each scene taken with
// scripts/look.js, painted over (surfaces smoothed, thin ink along the edges, a glow round what shines, a colour grade) and written to
// public/entry/<scene>.webp.
//
// The pictures are taken at 2560 x 1440 and painted at 1920 x 1080 (as the game's films are).
//
//   bun scripts/entryart.js [scene...]           take the pictures and paint them (all of them: some minutes)
//   bun scripts/entryart.js [scene...] --paint   only paint, from the pictures taken before (shots/entry/)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import { chromium } from '@playwright/test'
import { SCENES } from './lib/entryscenes.js'

const ROOT = join(import.meta.dir, '..'), RAW = join(ROOT, 'shots/entry'), OUT = join(ROOT, 'public/entry')

// (in the page, so nothing from outside it) png: the picture, as base64; w: how wide it is painted (16:9); ink: how strong
// its lines are; flat: how much of the surfaces' grain is smoothed away (0..1); clear: how much each thing is set off from what
// is round it; glow: how much what shines spreads; sat, con: more or less colour and contrast; gamma: under 1 lifts the dark
// parts, over 1 tames the bright ones; dark, light: the colours its shadows and its lights lean towards, by mix; crop: closer in
// on a part of it, [middle x, y (0..1), how many times]
async function paint({ png, w, quality = .88, ink = 1, flat = .5, clear = .35, glow = .6, sat = 1.2, con = 1.12, dark = [30, 14, 60], light = [255, 196, 140], mix = .16, gamma = .88, crop = [.5, .5, 1] }) {
  const h = Math.round(w * 9 / 16), px = w / 1600, N = w * h
  const im = new Image(); im.src = 'data:image/png;base64,' + png; await im.decode()
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }), c = canvas(w, h), g = c.getContext('2d', { willReadFrequently: true })
  g.imageSmoothingQuality = 'high'
  const k = Math.max(w / im.width, h / im.height) * crop[2], at = (c, of, size) => Math.min(0, Math.max(size - of * k, size / 2 - c * of * k))
  g.drawImage(im, at(crop[0], im.width, w), at(crop[1], im.height, h), im.width * k, im.height * k)
  const img = g.getImageData(0, 0, w, h), d = img.data
  const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v
  const mapOf = f => { const out = new Float32Array(N); for (let i = 0; i < N; i++) out[i] = f(i); return out }
  // the mean of the square of 2r + 1 round each point: along the rows, then down the columns
  const tmp = new Float32Array(N), col = new Float64Array(w)
  const mean = (a, r) => {
    const out = new Float32Array(N)
    for (let y = 0; y < h; y++) { const o = y * w; let s = 0, n = 0; for (let x = 0; x < r; x++) { s += a[o + x]; n++ } for (let x = 0; x < w; x++) { if (x + r < w) { s += a[o + x + r]; n++ } if (x > r) { s -= a[o + x - r - 1]; n-- } tmp[o + x] = s / n } }
    col.fill(0); let n = 0
    for (let y = 0; y < r; y++) { const o = y * w; for (let x = 0; x < w; x++) col[x] += tmp[o + x]; n++ }
    for (let y = 0; y < h; y++) { const o = y * w, add = y + r < h ? o + r * w : -1, sub = y > r ? o - (r + 1) * w : -1; if (add >= 0) n++; if (sub >= 0) n--; for (let x = 0; x < w; x++) { if (add >= 0) col[x] += tmp[add + x]; if (sub >= 0) col[x] -= tmp[sub + x]; out[o + x] = col[x] / n } }
    return out
  }
  // surfaces smoothed and edges kept (a guided filter, He et al.: each colour led by the light): eps: what counts as grain
  const rgb = [0, 1, 2].map(j => mapOf(i => d[i * 4 + j] / 255)), lightOf = q => mapOf(i => .3 * q[0][i] + .59 * q[1][i] + .11 * q[2][i])
  let calm = rgb
  for (const [r, eps] of [[4, .0008], [8, .0005]]) {
    const R = Math.round(r * px / 2), I = lightOf(calm), mI = mean(I, R), vI = mean(mapOf(i => I[i] * I[i]), R)
    for (let i = 0; i < N; i++) vI[i] -= mI[i] * mI[i]
    calm = calm.map(p => {
      const mp = mean(p, R), a = mean(mapOf(i => I[i] * p[i]), R), b = new Float32Array(N)
      for (let i = 0; i < N; i++) { a[i] = (a[i] - mI[i] * mp[i]) / (vI[i] + eps); b[i] = mp[i] - a[i] * mI[i] }
      const ma = mean(a, R), mb = mean(b, R)
      return mapOf(i => ma[i] * I[i] + mb[i])
    })
  }
  // ink: thin lines on the dark side of an edge, and where two colours meet
  const L = lightOf(calm), near = mean(L, Math.max(1, Math.round(px / 2))), wide = mean(mean(L, Math.round(2 * px)), Math.round(2 * px)), line = new Float32Array(N)
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x
    let e = 0
    for (const q of calm) { const gx = q[i + 1] - q[i - 1] + (q[i + 1 - w] - q[i - 1 - w] + q[i + 1 + w] - q[i - 1 + w]) / 2, gy = q[i + w] - q[i - w] + (q[i + w - 1] - q[i - w - 1] + q[i + w + 1] - q[i - w + 1]) / 2; e = Math.max(e, gx * gx + gy * gy) }
    line[i] = Math.max(clamp((wide[i] - near[i] - .045) / .1) * .8, clamp((Math.sqrt(e) - .14) / .5) * .75)
  }
  // the light round each point, near by and farther off: what it is set off from
  const L0 = lightOf(rgb), beside = mean(L0, 1), round = mean(mean(L0, Math.round(14 * px)), Math.round(14 * px))
  // glow: what shines, spread wide
  const shine = calm.map(q => mean(mean(mapOf(i => q[i] * clamp((L[i] - .58) / .3)), Math.round(16 * px)), Math.round(16 * px)))
  let seed = 1
  for (let i = 0; i < N; i++) {
    let r = calm[0][i] + (rgb[0][i] - calm[0][i]) * (1 - flat), G = calm[1][i] + (rgb[1][i] - calm[1][i]) * (1 - flat), b = calm[2][i] + (rgb[2][i] - calm[2][i]) * (1 - flat)
    // (finer lines crisper, bigger shapes clearer; the dark ones never pressed to black)
    const off = (L0[i] - beside[i]) * .7 + Math.max(-.05, Math.min(.12, (L0[i] - round[i]) * clear))
    r += off * (r + .15); G += off * (G + .15); b += off * (b + .15)
    r = clamp(r) ** gamma; G = clamp(G) ** gamma; b = clamp(b) ** gamma
    const l = .3 * r + .59 * G + .11 * b
    // the light drawn a little together in steps, each with a soft edge
    const n = 8, t = l * n, f = t - Math.floor(t), step = (Math.floor(t) + f * f * (3 - 2 * f)) / n
    const to = clamp((l * .7 + step * .3 - .5) * con + .5), m = l > .004 ? to / l : 1
    r = to + (r * m - to) * sat; G = to + (G * m - to) * sat; b = to + (b * m - to) * sat
    const lit = to * to * (3 - 2 * to), x = i % w / w - .5, y = (i / w | 0) / h - .5
    const v = (1 - .28 * Math.min(1, Math.hypot(x * 1.25, y * 1.2)) ** 2.4) * (1 - line[i] * ink * clamp(.35 + l * 1.6))
    // (a breath of grain, or the sky's slow changes of colour come out in bands)
    seed = seed * 16807 % 2147483647
    const grain = (seed / 2147483647 - .5) * .008
    for (let j = 0; j < 3; j++) {
      const q = (j ? j > 1 ? b : G : r) * (1 - mix) + (dark[j] + (light[j] - dark[j]) * lit) / 255 * mix
      d[i * 4 + j] = 255 * clamp((1 - (1 - clamp(q)) * (1 - clamp(shine[j][i] * glow))) * v + grain) + .5
    }
    d[i * 4 + 3] = 255
  }
  g.putImageData(img, 0, 0)
  return c.toDataURL('image/webp', quality).split(',')[1]
}

// (in the page, W the world) a car parked in its lane of the road nearest [x, z], the one from the last picture taken away:
// [x, z, its compass heading]
async function park(W, { kind, near: [X, Z], dir }, night) {
  const [{ playerCar }, { supraCar }, { headlights }, { CAR_SIZE }] = await Promise.all(['assets/vehicles/m5.js', 'assets/vehicles/supra.js', 'assets/vehicles/lights.js', 'world/vehicles.js'].map(f => import(`/src/${f}`)))
  const scene = W.debug.scene
  if (window.__entryCar) scene.remove(window.__entryCar)
  let b = null
  for (const r of W.L.roads) for (let i = 1; i < r.line.length; i++) {
    const [ax, az] = r.line[i - 1], [bx, bz] = r.line[i], l = Math.hypot(bx - ax, bz - az) || 1, t = Math.max(0, Math.min(1, ((X - ax) * (bx - ax) + (Z - az) * (bz - az)) / l / l))
    const x = ax + (bx - ax) * t, z = az + (bz - az) * t, d = Math.hypot(x - X, z - Z)
    if (!b || d < b.d) b = { d, x, z, ux: (bx - ax) / l * dir, uz: (bz - az) / l * dir, w: r.w, id: r.id }
  }
  const x = b.x - b.uz * b.w * .24, z = b.z + b.ux * b.w * .24, car = window.__entryCar = kind === 'supra' ? supraCar() : playerCar()
  car.scale.setScalar(CAR_SIZE); car.position.set(x, W.L.net.surfaceY(b.id, x, z), z); car.rotation.y = Math.atan2(-b.uz, b.ux)
  headlights(car, night); scene.add(car)
  return [x, z, (Math.atan2(b.ux, -b.uz) * 180 / Math.PI + 360) % 360]
}
// (in the page) the market with only its stands, in place of the one with people, or back to that one: on the same paving. The
// shadows meanwhile start right at what casts them, which only a still picture can afford
async function emptyMarket(W, on) {
  if (!on && !window.__entryMarket) return
  const { THREE, scene } = W.debug, full = scene.getObjectByName('Borgå torg')
  const sun = scene.children.find(o => o.isDirectionalLight && o.shadow.mapSize.x > 2000)
  if (window.__entryMarket) { window.__entryMarket.removeFromParent(); window.__entryMarket = null; full.visible = true; sun.shadow.normalBias = window.__entryBias }
  if (!on) return
  const [{ marketSquare, LIFT }, { MARKET, marketGround }] = await Promise.all(['assets/buildings/market.js', 'world/props.js'].map(f => import(`/src/${f}`)))
  let paving
  full.updateMatrixWorld(true); full.traverse(o => { if (o.geometry?.attributes.zone) paving = o })
  const beside = marketGround(W.L.height), ray = new THREE.Raycaster(), from = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0)
  const ground = (x, z) => { ray.set(full.localToWorld(from.set(x, 50, z)), down); const hit = ray.intersectObject(paving)[0]; return hit ? full.worldToLocal(hit.point).y - LIFT : beside(x, z) }
  const bare = window.__entryMarket = marketSquare(MARKET.w, MARKET.d, ground, { season: full.season, people: false })
  bare.update(0, W.night, full.season === 'winter' ? 1 : 0)   // (the map lights only its own market's lamps)
  bare.position.copy(full.position); bare.rotation.copy(full.rotation); full.visible = false; full.parent.add(bare)
  window.__entryBias = sun.shadow.normalBias; sun.shadow.normalBias = .05
}
const look = (...a) => { const r = Bun.spawnSync(['bun', join(ROOT, 'scripts/look.js'), ...a], { cwd: ROOT, stderr: 'inherit' }); if (r.exitCode) process.exit(1); return r.stdout.toString() }
// a scene's picture taken; with a car, the world first set as asked, so that the car stands in it
function shoot(n) {
  const { look: how, car, empty } = SCENES[n], to = ['--size', '2560x1440', '--out', RAW, '--name', n]
  if (!car) {
    look('eval', 'if (window.__entryCar) { window.__entryCar.removeFromParent(); window.__entryCar = null }')
    if (!empty) return look(...how, ...to)
    // (the board, the season and the hour first, then its market, and the real one back before the next scene leaves the board)
    look(...how, '--size', '320x180', '--out', RAW, '--name', n)
    look('eval', `await (${emptyMarket})(W, true)`)
    const said = look(...how, ...to)
    look('eval', `await (${emptyMarket})(W, false)`)
    return said
  }
  look(car.near.join(), ...how, ...to)
  const [x, z, heading] = JSON.parse(look('eval', `const r = await (${park})(W, ${JSON.stringify(car)}, ${how.includes('night') ? 1 : 0}); return JSON.stringify(r)`).match(/\[.*\]/s)[0])
  return look(`${x.toFixed(2)},${z.toFixed(2)}`, ...how, '--heading', String(Math.round(heading + car.from) % 360), ...to)
}

const args = process.argv.slice(2), flags = args.filter(a => a.startsWith('--')), only = args.filter(a => !a.startsWith('--'))
const unknown = only.filter(n => !SCENES[n])
if (unknown.length) { console.error(`entryart: no scene called ${unknown.join(', ')} (there are ${Object.keys(SCENES).join(', ')})`); process.exit(1) }
const names = only.length ? only : Object.keys(SCENES)
mkdirSync(OUT, { recursive: true }); mkdirSync(RAW, { recursive: true })

if (!flags.includes('--paint')) for (const n of names) console.log(shoot(n))
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || (existsSync(chromium.executablePath()) ? undefined : '/opt/pw-browsers/chromium') }), page = await browser.newPage()
for (const n of names) {
  const file = join(RAW, `${n}.png`)
  if (!existsSync(file)) { console.error(`entryart: no picture of ${n} yet (run without --paint)`); process.exitCode = 1; continue }
  const out = Buffer.from(await page.evaluate(paint, { png: readFileSync(file).toString('base64'), w: 1920, ...SCENES[n].paint }), 'base64')
  writeFileSync(join(OUT, `${n}.webp`), out)
  console.log(`${n}.webp  ${Math.round(out.length / 1024)} kB`)
}
await browser.close()

// The loading screens' artwork (src/entry.js), made from the game itself: a picture of each scene taken with
// scripts/look.js, painted over (flat patches of colour, ink along the edges, a colour grade) and written to
// public/entry/<scene>.webp.
//
//   bun scripts/entryart.js [scene...]           take the pictures and paint them (all of them: some minutes)
//   bun scripts/entryart.js [scene...] --paint   only paint, from the pictures taken before (shots/entry/)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import { chromium } from '@playwright/test'
import { SCENES } from './lib/entryscenes.js'

const ROOT = join(import.meta.dir, '..'), RAW = join(ROOT, 'shots/entry'), OUT = join(ROOT, 'public/entry')

// (in the page, so nothing from outside it) png: the picture, as base64; ink: how strong its lines are; sat, con: more or
// less colour and contrast; gamma: under 1 lifts the dark parts; dark, light: the colours its shadows and its lights lean towards, by mix; crop: closer in on a part of it, [middle x, y (0..1), how many times]
async function paint({ png, w, h, ink = 1, sat = 1.2, con = 1.12, dark = [30, 14, 60], light = [255, 196, 140], mix = .16, gamma = 1, crop = [.5, .5, 1], quality = .8 }) {
  const im = new Image(); im.src = 'data:image/png;base64,' + png; await im.decode()
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d', { willReadFrequently: true })
  g.imageSmoothingQuality = 'high'
  const k = Math.max(w / im.width, h / im.height) * crop[2], at = (c, of, size) => Math.min(0, Math.max(size - of * k, size / 2 - c * of * k))
  g.drawImage(im, at(crop[0], im.width, w), at(crop[1], im.height, h), im.width * k, im.height * k)
  const img = g.getImageData(0, 0, w, h), d = img.data, N = w * h, W1 = w + 1
  const lum = new Float32Array(N)
  for (let i = 0; i < N; i++) lum[i] = .3 * d[i * 4] + .59 * d[i * 4 + 1] + .11 * d[i * 4 + 2]
  // Kuwahara: each point takes the mean colour of the calmest of the four squares it is a corner of
  const sum = f => { const S = new Float64Array(W1 * (h + 1)); for (let y = 0; y < h; y++) { let r = 0; for (let x = 0; x < w; x++) { r += f(y * w + x); S[(y + 1) * W1 + x + 1] = S[y * W1 + x + 1] + r } } return S }
  const R = 3, S = [0, 1, 2].map(j => sum(i => d[i * 4 + j])), L1 = sum(i => lum[i]), L2 = sum(i => lum[i] ** 2)
  const box = (T, x0, y0, x1, y1) => T[y1 * W1 + x1] - T[y0 * W1 + x1] - T[y1 * W1 + x0] + T[y0 * W1 + x0]
  const flat = new Float32Array(N * 3)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let best = 1e18, b = null, area = 1
    for (let q = 0; q < 4; q++) {
      const x0 = Math.max(0, q & 1 ? x : x - R), x1 = Math.min(w, q & 1 ? x + R + 1 : x + 1), y0 = Math.max(0, q & 2 ? y : y - R), y1 = Math.min(h, q & 2 ? y + R + 1 : y + 1)
      const a = (x1 - x0) * (y1 - y0), m = box(L1, x0, y0, x1, y1) / a, v = box(L2, x0, y0, x1, y1) / a - m * m
      if (v < best) { best = v; b = [x0, y0, x1, y1]; area = a }
    }
    for (let j = 0; j < 3; j++) flat[(y * w + x) * 3 + j] = box(S[j], ...b) / area
  }
  // ink: the lines where the picture is darker than what is around it, or changes fast
  const blur = r => { const out = new Float32Array(N); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1), y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1); out[y * w + x] = box(L1, x0, y0, x1, y1) / ((x1 - x0) * (y1 - y0)) } return out }
  const near = blur(1), wide = blur(4)
  const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v
  for (let i = 0; i < N; i++) {
    let [r, G, b] = [0, 1, 2].map(j => (flat[i * 3 + j] / 255) ** gamma)
    const l = .3 * r + .59 * G + .11 * b
    // the light in steps, each with a short soft edge
    const n = 9, t = l * n, f = t - Math.floor(t), step = (Math.floor(t) + clamp((f - .5) * 3.2 + .5)) / n
    const to = clamp((l * .45 + step * .55 - .5) * con + .5), m = l > .004 ? to / l : 1
    r = to + (r * m - to) * sat; G = to + (G * m - to) * sat; b = to + (b * m - to) * sat
    const lit = to * to * (3 - 2 * to), tone = [0, 1, 2].map(j => (dark[j] + (light[j] - dark[j]) * lit) / 255)
    const edge = clamp((wide[i] - near[i] - 5) / 26) * .8 * ink * clamp(.35 + l * 1.6)
    const y = i / w | 0, x = i % w, v = 1 - .3 * Math.min(1, Math.hypot((x / w - .5) * 1.25, (y / h - .5) * 1.2)) ** 2.4
    ;[r, G, b].forEach((q, j) => { d[i * 4 + j] = 255 * clamp((q * (1 - mix) + tone[j] * mix) * (1 - edge) * v) })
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
const look = (...a) => { const r = Bun.spawnSync(['bun', join(ROOT, 'scripts/look.js'), ...a], { cwd: ROOT, stderr: 'inherit' }); if (r.exitCode) process.exit(1); return r.stdout.toString() }
// a scene's picture taken; with a car, the world first set as asked, so that the car stands in it
function shoot(n) {
  const { look: how, car } = SCENES[n], to = ['--size', '1600x900', '--out', RAW, '--name', n]
  if (!car) {
    look('eval', 'if (window.__entryCar) { window.__entryCar.removeFromParent(); window.__entryCar = null }')
    return look(...how, ...to)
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
  const out = Buffer.from(await page.evaluate(paint, { png: readFileSync(file).toString('base64'), w: 1600, h: 900, ...SCENES[n].paint }), 'base64')
  writeFileSync(join(OUT, `${n}.webp`), out)
  console.log(`${n}.webp  ${Math.round(out.length / 1024)} kB`)
}
await browser.close()

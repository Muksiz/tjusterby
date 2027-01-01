// Old Borgå's cobbles (src/world/cobbles.js) and the sky that shining things mirror (src/world/skymirror.js), with no GPU.
import '../scripts/lib/canvas-stub.js'
import { describe, test, expect } from 'bun:test'
import * as THREE from 'three/webgpu'
import { COLS, ROWS, cobbles } from '../src/world/cobbles.js'
import { KIND, KINDS, ribbons } from '../src/world/lanes.js'
import { mirrored } from '../src/world/skymirror.js'
import { buildSky } from '../src/world/sky.js'

describe('the cobbles', () => {
  const { n, tone, relief } = cobbles(256), H = (x, y) => tone[((y + n) % n * n + (x + n) % n) * 4 + 3]
  test('stones stand over sunken joints, a stone in each place', () => {
    const all = Array.from({ length: n * n }, (_, i) => tone[i * 4 + 3]).sort((a, b) => a - b)
    expect(all[all.length * .03 | 0]).toBeLessThan(90)
    expect(all[all.length >> 1]).toBeGreaterThan(170)
    for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++) {
      // (every other row lies half a stone to the side)
      expect(H(Math.floor((col + .5 + (row % 2) * .5) / COLS * n), Math.floor((row + .5) / ROWS * n))).toBeGreaterThan(165)
    }
  })
  test('the picture repeats without a seam, in its heights and its relief', () => {
    const step = (a, b) => { let s = 0; for (let i = 0; i < n; i++) s += Math.abs(a(i) - b(i)); return s / n }
    const across = k => step(i => H(k, i), i => H(k + 1, i)), along = k => step(i => H(i, k), i => H(i, k + 1))
    const most = f => Math.max(...Array.from({ length: n - 1 }, (_, k) => f(k)))
    expect(across(n - 1)).toBeLessThanOrEqual(most(across))
    expect(along(n - 1)).toBeLessThanOrEqual(most(along) * 1.1)
    // (the slopes add up to nothing, all the way round)
    let x = 0, y = 0
    for (let i = 0; i < n * n; i++) { x += relief[i * 4] - 127.5; y += relief[i * 4 + 1] - 127.5 }
    expect(Math.abs(x / n / n)).toBeLessThan(2); expect(Math.abs(y / n / n)).toBeLessThan(2)
  })
  test('the same stones every time', () => expect(cobbles(32).tone).toEqual(cobbles(32).tone))
})

test('a lane tells how wide it is at each corner, so that its stones keep their size', () => {
  const w = KINDS[KIND.grus].w, { pos, wide } = ribbons([{ kind: KIND.grus, w, pts: [[0, 0], [0, 40]] }], () => 0)
  expect(wide).toHaveLength(pos.length / 3)
  const xs = [...pos].filter((_, i) => i % 3 === 0)
  for (const v of wide) expect(v).toBeCloseTo(Math.max(...xs) - Math.min(...xs), 4)
})

describe('what shines mirrors the sky over it', () => {
  const hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight(), at = new THREE.Vector3()
  const sky = buildSky(new THREE.Scene(), null, { hemi, sun, bg: new THREE.Color() }), clear = { cloud: 0, rain: 0, mist: 0, snow: 0 }
  const see = (tod, weather = {}) => {
    sky.apply(tod, { at, eye: new THREE.Vector3(0, 2, 0), weather: { ...clear, ...weather } })
    const c = k => mirrored[k].value.clone()
    return { horizon: c('horizon'), upper: c('upper'), ground: c('ground'), sun: mirrored.sun.value.clone(), cloud: mirrored.cloud.value }
  }
  const light = c => c.r + c.g + c.b
  test('bright by day, red in the evening, dark at night, with the sun where it stands', () => {
    const day = see(.35), evening = see(.64), night = see(.86)
    expect(light(day.horizon)).toBeGreaterThan(light(night.horizon) * 4)
    expect(light(day.ground)).toBeGreaterThan(light(night.ground) * 4)
    expect(day.upper.b).toBeGreaterThan(day.upper.r)
    expect(evening.horizon.r / evening.horizon.b).toBeGreaterThan(day.horizon.r / day.horizon.b)
    expect(day.sun.length()).toBeCloseTo(1, 5)
    expect(day.sun.x).not.toBeCloseTo(evening.sun.x, 1)
  })
  test('the clouds draw over it', () => {
    expect(see(.35).cloud).toBe(0)
    expect(see(.35, { cloud: 1, rain: 1 }).cloud).toBe(1)
  })
})

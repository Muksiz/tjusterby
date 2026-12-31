// What the simhall shows from where (world/bath/bathsight.js): the rooms behind windows as well as doors, the one mirror in
// the water, which must not jump as one looks round; and that what one walks and swims past is turned the right way.
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { POOLS, ROOMS, SPIRAL } from '../src/world/bath/bathplan.js'
import { createBather, stepBather } from './bathwalker.js'
import { LEVELS, areaIn, createMirrorChoice, createRects, fillRect, roomsMirrored, roomsSeen, wetAt } from '../src/world/bath/bathsight.js'
import { createBathEnv } from '../src/world/bath/bathsolids.js'

const cam = new THREE.PerspectiveCamera(70, 1.8, .07, 400), view = new THREE.Matrix4(), rects = createRects()
const aim = (x, y, z, yaw, pitch = 0) => { cam.position.set(x, y, z); cam.rotation.set(pitch, yaw, 0, 'YXZ'); cam.updateMatrixWorld(); return view.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements }
const look = (...at) => { const m = aim(...at); return roomsSeen(cam.position, m, new Set(), rects) }
const middle = (id, up = 1.62) => { const [a, b, c, d] = ROOMS[id].box; return [(a + b) / 2, ROOMS[id].y + up, (c + d) / 2] }

describe('the rooms on show', () => {
  // (from the long canal the great hall was an empty shell, until a door to it came into view)
  test('a room is seen through the windows between, whichever way its doors lie', () => {
    const at = middle('kanal')
    for (let a = 150; a <= 210; a += 5) expect({ a, hall: look(...at, a * Math.PI / 180).has('hall') }).toEqual({ a, hall: true })
    expect(look(...at, 0).has('hall')).toBe(false)
    expect(look(...middle('hall'), 0).has('kanal')).toBe(true)
  })
  test('no window shows what another building stands in front of', () => {
    for (let a = 0; a < 360; a += 15) expect(look(...middle('kanal'), a * Math.PI / 180).has('djungel')).toBe(false)
  })
  test('each has its own part of the picture', () => {
    const seen = look(...middle('kanal'), Math.PI)
    expect([...rects.kanal]).toEqual([-1, 1, -1, 1])
    for (const id of seen) { const [x0, x1, y0, y1] = rects[id]; expect(x0 >= -1 && x1 <= 1 && y0 >= -1 && y1 <= 1 && x0 < x1 && y0 < y1).toBe(true) }
  })
})

describe("the water's mirror", () => {
  test('how much of the view a surface fills, also when it goes behind the eye', () => {
    const all = fillRect(new Float32Array(4)), b = { x0: -500, x1: 500, z0: -500, z1: 500 }
    // looking straight down at an endless floor; level, it is what lies under the horizon; and nothing overhead
    expect(areaIn(b, 0, aim(0, 2, 0, 0, -Math.PI / 2), all)).toBeCloseTo(1, 5)
    expect(areaIn(b, 0, aim(0, 2, 0, 0), all)).toBeCloseTo(.5, 1)
    expect(areaIn(b, 0, aim(0, 2, 0, 0, Math.PI / 2), all)).toBe(0)
    expect(areaIn(b, 0, aim(0, 2, 0, 0, -Math.PI / 2), fillRect(new Float32Array(4), 0, 1, -1, 1))).toBeCloseTo(.5, 5)
  })
  // (it went to whatever pool lay near, in any room, a dozen times in one turn of the head: every reflection blinked)
  test('it stays at one height as one turns round in the hall', () => {
    const dt = 1 / 60
    for (const at of [[48, 1.62, -20], middle('hall'), middle('kanal'), middle('spiral')]) {
      const c = createMirrorChoice(), used = new Set()
      for (let i = 0; i <= 360; i++) { const seen = look(...at, i * Math.PI / 180, -.35); c.step(i ? dt : Infinity, cam.position, view.elements, seen, rects, 'hall'); if (c.on) used.add(c.level) }
      expect({ at, used: used.size }).toEqual({ at, used: 1 })
    }
  })
  test('where it has to move it fades out and in, and never blinks', () => {
    // from the race pool's side to the edge of the lantern's pool, one storey up, and back
    const dt = 1 / 60, c = createMirrorChoice(), used = [], spots = [['hall', [0, 1.62, -30, 0]], ['lykta', [60.5, ROOMS.lykta.y + 1.62, -31, Math.PI / 2]], ['hall', [0, 1.62, -30, 0]]]
    for (const [here, at] of spots) for (let i = 0; i < 60; i++) {
      const was = { ...c }, seen = look(...at, -.6)
      c.step(used.length ? dt : Infinity, cam.position, view.elements, seen, rects, here)
      if (used.length && c.level === was.level && c.on && was.on) expect(Math.abs(c.k - was.k)).toBeLessThan(dt * 4 + 1e-9)
      if (used.length && c.level !== was.level) expect(c.k).toBeLessThan(dt * 4 + 1e-9)
      if (used.at(-1) !== c.level) used.push(c.level)
    }
    expect(c.k).toBe(1)
    expect(used.length).toBe(3)
  })
  test('it shows the room the water lies in, though the eye that draws it is under the floor', () => {
    const [x, y, z] = middle('hall'), seen = look(x, y, z, 0, -.4), level = POOLS.find(p => p.room === 'hall' && p.y === 0).level, part = createRects()
    for (const id of seen) part[id].set(rects[id])
    const m = aim(x, 2 * level - y, z, 0, .4)
    expect(LEVELS).toContain(level); expect(wetAt('hall', level)).toBe(true)
    expect(roomsMirrored(cam.position, m, level, seen, part).has('hall')).toBe(true)
  })
})

describe('what one walks past', () => {
  const S = { size: 32 }
  let rooms = null
  const model = async () => {
    if (rooms) return rooms
    const { createBathSurfaces } = await import('../src/assets/bath/surfaces.js'), { buildModel } = await import('../src/assets/bath/model.js')
    for (rooms of buildModel(createBathSurfaces(S), {})) { /* a room a turn */ }
    return rooms
  }
  // the highest surface under a point that is turned upwards
  const upper = (mesh, x, z, top) => {
    const P = mesh.geometry.attributes.position.array, I = mesh.geometry.index.array; let best = -Infinity
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, area = (P[b + 2] - P[a + 2]) * (P[c] - P[a]) - (P[b] - P[a]) * (P[c + 2] - P[a + 2])
      if (area <= 1e-9) continue
      const u = ((z - P[a + 2]) * (P[c] - P[a]) - (x - P[a]) * (P[c + 2] - P[a + 2])) / area, v = ((P[b + 2] - P[a + 2]) * (x - P[a]) - (P[b] - P[a]) * (z - P[a + 2])) / area
      if (u < 0 || v < 0 || u + v > 1) continue
      const y = P[a + 1] + (P[b + 1] - P[a + 1]) * u + (P[c + 1] - P[a + 1]) * v
      if (y < top && y > best) best = y
    }
    return best
  }
  const highest = (id, x, z, top) => { let y = -Infinity; for (const k of ['floor', 'wall', 'basin', 'thing']) if (rooms[id].meshes[k]) y = Math.max(y, upper(rooms[id].meshes[k], x, z, top)); return y }
  // (they were turned down, and so not drawn)
  test("the spiral stair's treads are seen from above", async () => {
    await model()
    const s = SPIRAL, rise = (s.y1 - s.y0) / s.n
    for (const i of [6, 14, 22, 30]) {
      const a = s.a0 + s.turn * (i + .5) / s.n, r = (s.r0 + s.r1) / 2, y = s.y0 + rise * (i + 1)
      expect(Math.abs(highest('spiral', s.x + Math.cos(a) * r, s.z + Math.sin(a) * r, y + .5) - y)).toBeLessThan(rise)
    }
  }, 60000)
  test("the pools' curbs are seen from above", async () => {
    await model()
    for (const id of ['tavling', 'manet']) {
      const p = POOLS.find(q => q.id === id), b = p.bounds, x = b.x0 - .08, z = (b.z0 + b.z1) / 2
      expect({ id, curb: highest(p.room, x, z, p.y + .5) > p.y - .05 }).toEqual({ id, curb: true })
    }
  }, 60000)
  // (the wall leans out over the floor, and one's eye went through it into nothing)
  test('nobody gets their head into the slanting wall', () => {
    const env = createBathEnv()
    for (const x of [-85, -78.7, -72, -65.7, -55]) {
      const me = createBather({ x, y: 0, z: 11, yaw: Math.PI, pitch: 0 })
      for (let t = 0; t < 3; t += 1 / 60) stepBather(me, { f: 1 }, 1 / 60, env)
      expect(me.z).toBeGreaterThan(12)
      expect(me.z).toBeLessThan(15 - .8 * (me.y + 1.62) - .05)
    }
  })
})

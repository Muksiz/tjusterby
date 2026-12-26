// Borgå simhall inside (issue #427): the plan (world/bath/bathplan.js) can be walked and swum all through, every room is
// modelled whole (assets/bath/), its baked light fits it, and the place keeps the first-person contract (fpplaces.js).
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import * as THREE from 'three/webgpu'
import { ITEMS, POOLS, PORTALS, SPIRAL, depthIn, ROOMS, ROOM_IDS, SPAWN, SPOTS, UP, WATER, createBather, floorAt, inPool, poolAt, roomAt, stepBather, waterAt, wayOut } from '../src/world/bath/bathplan.js'
import { roomsSeen } from '../src/world/bath/bathsight.js'
import { createBathEnv } from '../src/world/bath/bathsolids.js'
import { LAMPS, LIGHT_COUNT, LIGHT_ROOMS, PACKED, brightAt, eyeAdapt, eyeLight, unpackLight } from '../src/world/bath/bathlight.js'
import { bathDoor, bathEntryAt, bathExitPose } from '../src/world/bathentry.js'
import { HANG, HIGH, SHEET, WIDE } from '../src/assets/bath/signlist.js'
import { daylight } from '../src/world/sky.js'

const env = createBathEnv()
const go = (me, input, secs, dt = 1 / 30) => { const seen = []; for (let t = 0; t < secs; t += dt) { const e = stepBather(me, input, dt, env); if (e) seen.push(e) } return seen }

describe('the way in on the map', () => {
  test('it is there from the start, with nothing to buy first', () => {
    const [x, z] = bathDoor()
    expect(bathEntryAt(x, z)).toMatchObject({ near: true, enter: true })
  })
  test('one comes out in front of the doors, not in again', () => {
    const p = bathExitPose()
    expect(bathEntryAt(p.x, p.z).enter).toBe(false)
    const [x, z] = bathDoor(), away = Math.hypot(p.x - x, p.z - z)
    // facing away from the building
    expect(Math.hypot(p.x - Math.sin(p.yaw) - x, p.z - Math.cos(p.yaw) - z)).not.toBeCloseTo(away, 1)
  })
})

describe('the plan', () => {
  test('every door joins two rooms, and every room can be reached', () => {
    // (the lantern room is up the spiral stair)
    const met = new Set(['aula']), left = [...PORTALS, { a: 'spiral', b: 'lykta' }]
    for (let more = true; more;) { more = false; for (const p of left) if (met.has(p.a) !== met.has(p.b)) { met.add(p.a); met.add(p.b); more = true } }
    expect(ROOM_IDS.filter(id => !met.has(id))).toEqual([])
  })
  // the walker itself sent out in eight directions from every place it comes to: walls, stairs, rails, water and all
  test('a walker gets to every room, into every pool and to every spot, and never out of the building', () => {
    const q = [[SPAWN.x, SPAWN.y, SPAWN.z]], key = (x, y, z) => `${Math.round(x)},${Math.round(z)},${Math.round(y * .8)}`, seen = new Set([key(...q[0])]), rooms = new Set(), pools = new Set(), near = new Set()
    const add = (x, y, z) => { const k = key(x, y, z); if (!seen.has(k)) { seen.add(k); q.push([x, y, z]) } }
    let out = 0
    while (q.length) {
      const [x, y, z] = q.pop(), r = roomAt(x, z, y + .6), p = waterAt(x, z, y)
      if (!Number.isFinite(y) || y < -4.5) { out++; continue }
      // (in a doorway, in the thickness of the wall, one is in no room)
      if (!r && !PORTALS.some(({ box: [a, b, c, d] }) => x > a - .3 && x < b + .3 && z > c - .3 && z < d + .3)) { out++; continue }
      if (r) rooms.add(r.id); if (p) pools.add(p.id)
      for (const s of SPOTS) if (Math.hypot(x - s.x, z - s.z) < s.r + .6 && Math.abs(y - (s.y ?? ROOMS[s.room].y)) < 2.7) near.add(s.id)
      for (let i = 0; i < 8; i++) {
        const me = { ...createBather({ x, y, z }), yaw: i * Math.PI / 4 }
        if (go(me, { f: 1 }, .4).includes('exit')) continue
        go(me, {}, .5, .05); add(me.x, me.y, me.z)
        const o = wayOut(me); if (o) add(o.x, o.y, o.z)
      }
    }
    expect(out).toBe(0)
    expect(ROOM_IDS.filter(id => !rooms.has(id))).toEqual([])
    expect(POOLS.filter(p => !pools.has(p.id)).map(p => p.id)).toEqual([])
    expect(SPOTS.filter(s => !near.has(s.id)).map(s => s.id)).toEqual([])
  }, 120000)
  test('men and women have rooms of their own: lockers, showers, a sauna and a steam sauna', () => {
    for (const w of ['d', 'h']) for (const k of ['Omk', 'Dusch', 'Bastu', 'Anga']) expect(ROOMS[w + k]).toBeDefined()
    for (const p of PORTALS) if (/^d[A-Z]/.test(p.a) || /^d[A-Z]/.test(p.b)) expect(/^h[A-Z]/.test(p.a) || /^h[A-Z]/.test(p.b)).toBe(false)
  })
  test('the furniture stands in its rooms, and not in the water', () => {
    const wet = new Set(['island', 'umbrella', 'lane', 'lanes', 'duck', 'geyser'])
    const odd = ITEMS.filter(i => { const [a, b, c, d] = ROOMS[i.room].box; return i.x < a - .3 || i.x > b + .3 || i.z < c - .3 || i.z > d + .3 })
    expect(odd.map(i => i.kind)).toEqual([])
    expect(ITEMS.filter(i => /^(lounger|table|chair|sofa|bench)$/.test(i.kind) && !wet.has(i.kind) && poolAt(i.x, i.z, i.room, i.y ?? ROOMS[i.room].y) && !i.y).map(i => `${i.kind} ${i.room}`)).toEqual([])
  })
  test('from the aula one sees down into the hall; under the water, not through the walls', () => {
    const cam = new THREE.PerspectiveCamera(70, 1.8, .07, 400)
    const look = (x, y, z, yaw) => { cam.position.set(x, y, z); cam.rotation.set(0, yaw, 0, 'YXZ'); cam.updateMatrixWorld(); return roomsSeen(cam.position, new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements) }
    const seen = look(17, UP + 1.6, 4, 0)
    expect(seen.has('hall')).toBe(true)
    // (the rain forest's glass roof does show, over the roofs through the hall's high windows; the dusk pool has no window)
    expect(seen.has('skymning')).toBe(false)
    expect(look(17, UP + 1.6, 20, Math.PI).has('hall')).toBe(false)
  })
})

describe('in the water', () => {
  const race = POOLS.find(p => p.id === 'tavling') ?? POOLS.find(p => p.room === 'hall')
  const mid = [(race.bounds.x0 + race.bounds.x1) / 2, (race.bounds.z0 + race.bounds.z1) / 2]
  test('one floats, dives with C and comes up again by oneself, and at once with space', () => {
    expect(inPool(race, ...mid)).toBe(true)
    const me = createBather({ x: mid[0], z: mid[1], y: floorAt(...mid, 0), yaw: 0 })
    go(me, {}, 2)
    expect(me.swim).toBe(true); expect(me.under).toBe(false)
    const at = me.y
    go(me, { crouch: true }, 2)
    expect(me.under).toBe(true); expect(me.y).toBeLessThan(at - .5)
    go(me, { jump: true }, 3)
    expect(me.under).toBe(false)
    expect(Math.abs(me.y - at)).toBeLessThan(.4)
  })
  test('a jump on the deck comes down where it began', () => {
    const me = createBather(); const y = me.y
    let top = y; stepBather(me, { jump: true }, 1 / 60, env)
    for (let i = 0; i < 90; i++) { stepBather(me, {}, 1 / 60, env); top = Math.max(top, me.y + (me.lift ?? 0)) }
    expect(top).toBeGreaterThan(y + .3)
    expect(me.y + (me.lift ?? 0)).toBeCloseTo(y, 2)
  })
  test('the pools lie on different heights', () => { expect(new Set(POOLS.map(p => (p.y ?? 0) + WATER)).size).toBeGreaterThan(3) })
})

describe('the light', () => {
  const light = unpackLight(new Uint8Array(inflateSync(readFileSync('public/bath/light.bin'))))
  test('the bake fits the rooms (else: bun scripts/bathlight.js)', () => {
    expect(inflateSync(readFileSync('public/bath/light.bin')).length).toBe(PACKED)
    expect(LIGHT_COUNT).toBeGreaterThan(0)
    for (const id of ROOM_IDS) expect(LIGHT_ROOMS[id].at).toBeDefined()
  })
  // (nothing creepy: by day, or with the lamps lit, no room lies in the dark)
  test('no room is dark, neither by day nor by its lamps', () => {
    for (const id of ROOM_IDS) {
      const [a, b, c, d] = ROOMS[id].box, v = [0, 0], sum = [0, 0]
      let n = 0
      for (let i = 1; i < 6; i++) for (let j = 1; j < 6; j++) { brightAt(light, id, a + (b - a) * i / 6, ROOMS[id].y + 1.6, c + (d - c) * j / 6, v); sum[0] += v[0]; sum[1] += v[1]; n++ }
      expect({ id, lit: (sum[0] * 4 + sum[1] * 2.6) / n > .12 }).toEqual({ id, lit: true })
      expect({ id, lamps: LAMPS.some(l => l.room === id) }).toEqual({ id, lamps: true })
    }
  })
})

describe('from room to room', () => {
  const light = unpackLight(new Uint8Array(inflateSync(readFileSync('public/bath/light.bin'))))
  // (one was dazzled at every door: the eye got used to a room only once it was in it)
  test('nobody is dazzled in a doorway, by day or by night, walking or running', () => {
    const bad = [], dt = 1 / 60
    for (const [day, lamps] of [[3, .35], [.05, 1]]) for (const p of PORTALS) if (!p.see) for (const [speed, most] of [[3.6, .4], [7, .65]]) for (const way of [1, -1]) {
      let exposure = null, here = way > 0 ? p.low : p.high, glare = 0, step = 0
      for (let t = -1.6; t < 1.6; t += dt) {
        const s = (p.lo + p.hi) / 2 + way * speed * t, x = p.at === 'x' ? s : p.c, z = p.at === 'x' ? p.c : s, y = p.y + 1.62
        here = roomAt(x, z, y - 1)?.id ?? here
        if ((here !== p.a && here !== p.b) || Math.hypot(x - SPIRAL.x, z - SPIRAL.z) < 2) continue // (nobody walks through the stair's core)
        const shine = eyeLight(light, x, y, z, day, lamps, here), was = exposure
        exposure = eyeAdapt(exposure ?? 1, shine, exposure === null ? Infinity : dt)
        if (was) step = Math.max(step, Math.abs(Math.log2(exposure / was)))
        glare = Math.max(glare, Math.log2(exposure / eyeAdapt(1, shine, Infinity)))
      }
      if (!(glare < most) || !(step < 2.01 * dt)) bad.push(`${p.a}-${p.b} ${glare.toFixed(2)} ${step.toFixed(3)}`)
    }
    expect(bad).toEqual([])
  })
})

describe('the model', () => {
  // (the roof of the spiral stair's room lay across the stairwell, and over the pool of the room on top of it)
  test('nothing of the outside is seen inside: not in a room, in its pools or down the stairwell', async () => {
    const { createBathSurfaces } = await import('../src/assets/bath/surfaces.js'), { buildOutside } = await import('../src/assets/bath/outside.js')
    const bad = new Set(), e = .06, S = createBathSurfaces({ size: 32 }), out = buildOutside(S, { low: true })
    const air = ROOM_IDS.map(id => { const r = ROOMS[id]; return { id, y: r.y, b: r.box, top: id === 'grotta' ? 2.9 : id === 'lutande' ? 3 : r.y + r.h - e, low: r.y - 3 } })
    const floor = (r, x, z) => { const p = poolAt(x, z, r.id, r.y); return p ? r.y - depthIn(p, x, z) : r.id === 'lykta' && Math.hypot(x - SPIRAL.x, z - SPIRAL.z) < SPIRAL.hole ? ROOMS.spiral.h : r.y }
    out.group.traverse(o => {
      if (!o.geometry || o.name === 'outside-card') return
      const P = o.geometry.attributes.position.array, I = o.geometry.index.array, v = [0, 0, 0]
      for (let t = 0; t < I.length; t += 3) {
        const [i, j, k] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], lo = q => Math.min(P[i + q], P[j + q], P[k + q]), hi = q => Math.max(P[i + q], P[j + q], P[k + q])
        for (const r of air) {
          if (hi(0) < r.b[0] + e || lo(0) > r.b[1] - e || hi(2) < r.b[2] + e || lo(2) > r.b[3] - e || hi(1) < r.low || lo(1) > r.top) continue
          // (as close as half a metre: a roof is a few great triangles)
          const n = Math.min(80, Math.ceil(Math.max(hi(0) - lo(0), hi(1) - lo(1), hi(2) - lo(2)) * 2) + 1)
          for (let a = 0; a <= n; a++) for (let b = 0; a + b <= n; b++) {
            for (let q = 0; q < 3; q++) v[q] = P[i + q] + (P[j + q] - P[i + q]) * a / n + (P[k + q] - P[i + q]) * b / n
            if (v[0] > r.b[0] + e && v[0] < r.b[1] - e && v[2] > r.b[2] + e && v[2] < r.b[3] - e && v[1] < r.top && v[1] > floor(r, v[0], v[2]) + e) bad.add(`${o.name} in ${r.id}`)
          }
        }
      }
    })
    expect([...bad]).toEqual([])
  }, 120000)
  test("the lake's litter and rock lie even, and repeat without a seam", async () => {
    const { wildMaps } = await import('../src/assets/bath/wilds.js'), n = 128, maps = wildMaps(n)
    expect(maps.length).toBe(n * n * 8)
    for (const layer of [0, 1]) {
      const at = (x, y, c) => maps[(layer * n * n + y * n + x) * 4 + c]
      for (const c of [1, 2]) { let sum = 0; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) sum += at(x, y, c); expect(Math.abs(sum / n / n - 127.5)).toBeLessThan(4) }
      const step = (a, b) => { let s = 0; for (let y = 0; y < n; y++) s += Math.abs(at(a, y, 0) - at(b, y, 0)); return s / n }
      let usual = 0; for (let x = 8; x < 120; x += 8) usual += step(x, x + 1) / 14
      expect(step(n - 1, 0)).toBeLessThan(usual * 1.8)
    }
  })
  // (the saunas lie back to back: one's outer wall stood out through the other's inner one)
  test('no room is seen through the wall of the one next door', async () => {
    const { skinOut } = await import('../src/assets/bath/outside.js')
    expect(skinOut('dBastu', 'w') + skinOut('hBastu', 'e')).toBeLessThanOrEqual(ROOMS.dBastu.box[0] - ROOMS.hBastu.box[1] + 1e-9)
    expect(skinOut('hall', 'n')).toBeGreaterThan(.2)
    for (const id of ROOM_IDS) for (const s of 'nsew') expect(skinOut(id, s)).toBeGreaterThan(0)
  })
  test('every room is built whole: no thing without a model, no broken number, no sign off its sheet', async () => {
    const { createBathSurfaces } = await import('../src/assets/bath/surfaces.js'), { buildModel } = await import('../src/assets/bath/model.js')
    const { buildEffects } = await import('../src/assets/bath/effects.js'), { buildSpray } = await import('../src/assets/bath/spray.js'), { signSheet } = await import('../src/assets/bath/signs.js')
    signSheet()
    for (const h of HANG) expect({ sign: h.sign, has: !!SHEET[h.sign] }).toEqual({ sign: h.sign, has: true })
    for (const s of Object.values(SHEET)) expect(s.x + s.w <= WIDE && s.y + s.h <= HIGH).toBe(true)
    const S = createBathSurfaces({ size: 32 })
    let rooms, tris = 0
    const bad = [], check = o => { for (const [k, a] of Object.entries(o.geometry?.attributes ?? {})) for (const v of a.array) if (!Number.isFinite(v)) { bad.push(`${o.name} ${k}`); break } }
    for (rooms of buildModel(S, {})) { /* a room a turn */ }
    for (const id of ROOM_IDS) { expect({ id, missing: rooms[id].extra.missing }).toEqual({ id, missing: undefined }); rooms[id].group.traverse(o => { check(o); tris += (o.geometry?.attributes.position.count ?? 0) / 3 }) }
    buildEffects(S).group.traverse(check); buildSpray(S).group.traverse(check)
    expect(bad).toEqual([])
    expect(tris).toBeLessThan(3e6)
    // the player's own locker opens, and shuts
    const { locker, update } = rooms.dOmk.extra
    locker.toggle(); for (let i = 0; i < 90; i++) update(0, 1 / 30)
    expect(locker.open).toBe(1)
    locker.toggle(); for (let i = 0; i < 90; i++) update(0, 1 / 30)
    expect(locker.open).toBe(0)
  }, 120000)
})

describe('the simhall as a place (bathworld.js)', () => {
  globalThis.requestAnimationFrame ??= fn => setTimeout(fn, 0)
  test('it is entered in the aula, tells of its spots, is heard, and is let go of', async () => {
    const { buildBathWorld } = await import('../src/world/bath/bathworld.js')
    const states = [], sounds = []
    const w = await buildBathWorld({ el: new EventTarget(), keys: { held: new Set(), fast: false }, quality: 'low', onState: s => states.push(s), onSound: n => sounds.push(n) })
    const cam = new THREE.PerspectiveCamera(70, 1.8, .07, 400), day = daylight(.5)
    const cond = { tod: .5, night: day.night, twilight: day.twilight, sun: day.dir, winterK: 0, weather: { mode: 'clear', cloud: 0 }, snowFall: 0, autumn: 0, spring: 0 }
    const run = n => { for (let i = 0; i < n; i++) w.update(i / 30, 1 / 30, cam, cond) }
    run(3)
    expect(w.state().room).toBe('aula')
    expect(states.at(-1).hint).toBeUndefined()
    const s = SPOTS.find(q => q.kind === 'locker')
    w.look(s.x, s.z, 0, 0, UP); run(3)
    expect(states.at(-1).prompt).toBe(s.label)
    w.interact(); expect(sounds).toContain('locker')
    expect({ ...w.hear(cam.position, {}) }.pool).toBeLessThan(.2)
    // sitting down says so; getting up is by E, and nothing says it
    const sofa = SPOTS.find(q => q.id === 'soffa')
    w.look(sofa.x, sofa.z, 0, 0, UP); run(3); expect(states.at(-1).prompt).toBe('Sätt dig')
    w.interact(); run(3); expect(states.at(-1)).toMatchObject({ sitting: 'soffa', prompt: null })
    w.interact(); expect(w.sitting).toBe(null)
    // the saunas' water: from inside them only
    for (const q of SPOTS.filter(s => s.kind === 'loyly')) { const [x0, x1, z0, z1] = ROOMS[q.room].box; expect(Math.min(q.x - x0, x1 - q.x, q.z - z0, z1 - q.z)).toBeGreaterThan(q.r) }
    // over the race pool: heard, and one falls in with a splash of rings
    const p = POOLS.find(q => q.room === 'hall'), x = (p.bounds.x0 + p.bounds.x1) / 2, z = (p.bounds.z0 + p.bounds.z1) / 2
    w.look(x, z, 0, 0, 0); run(5)
    const h = w.hear(cam.position, { night: .4, winter: 1 })
    expect(h.pool).toBe(1); expect(h.night).toBe(.4); expect(h.inside).toBe(1)
    // the map's camera sees only what it saw
    w.leave(cam); expect(cam.layers.mask).toBe(1)
    w.dispose()
    expect(w.scene.children.length).toBe(0)
  }, 120000)
})

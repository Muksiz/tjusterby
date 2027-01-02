// What is written in the refinery from the inside (oilkit.js sign, assets/oil/panels.js faces) and the area map on its walls
// (oilboard.js): that a tank's number lies on its shell, that no two signs lie in each other or float, and that the map is the
// site's. And that the cooling tower's stacks keep to themselves.
import '../scripts/lib/canvas-stub.js'
import { beforeAll, describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { faces } from '../src/assets/oil/panels.js'
import { siteBoard } from '../src/world/oil/oilboard.js'
import { S, X, Z, buildPlan, storyGround } from '../src/world/oil/oilplan.js'
import { cultGround } from '../src/world/oil/oilcult.js'
import { lift } from '../src/world/oil/oilground.js'
import { areaOf } from '../src/world/oil/oilmap.js'
import { reach } from '../src/world/oil/oilreach.js'
import { halfBeam } from '../src/world/oil/oilship.js'
import { createEnv } from '../src/world/oil/oilwalk.js'
import { COOLERS, TANKS } from '../src/world/refineryplan.js'

let plan
beforeAll(() => { plan = buildPlan({ story: true }) })
const corners = s => { const p = faces([{ ...s, uv: [0, 0, 1, 1] }]).attributes.position; return Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)]) }

describe('painted on what is round', () => {
  test("a tank's number follows its shell", () => {
    const list = plan.site.signs.filter(s => /^T-\d+$/.test(s.text)), side = Math.PI / 96
    expect(list.length).toBeGreaterThan(8)
    for (const s of list) {
      const t = TANKS.map(t => ({ x: X(t.x), z: Z(t.z), r: t.r * S })).find(t => Math.abs(t.x - s.x) < .01 && Math.abs(t.z + t.r - s.z) < .1), c = corners(s)
      expect(t).toBeDefined()
      // (the shell is 96 flat pieces: how far out it is in the direction of a point, and half way between two of them)
      const off = (x, z) => { const a = Math.atan2(z - t.z, x - t.x), m = (Math.floor(a / side / 2) + .5) * side * 2; return Math.hypot(x - t.x, z - t.z) * Math.cos(a - m) - t.r * Math.cos(side) }
      const row = c.filter((_, i) => i % 2 === 0), pts = row.flatMap((p, i) => i ? [p, [(p[0] + row[i - 1][0]) / 2, 0, (p[2] + row[i - 1][2]) / 2]] : [p])
      for (const [x, , z] of pts) { expect(off(x, z)).toBeGreaterThan(.026); expect(off(x, z)).toBeLessThan(.06) }
    }
  })
  test("Eagle S's name follows her bow", () => {
    const [a, ...more] = plan.ship.signs.filter(s => s.text === 'EAGLE S')
    expect(more).toHaveLength(1)
    for (const s of [a, ...more]) for (const [x, y, z] of corners(s)) { const d = Math.abs(z) - halfBeam(x, y); expect(d).toBeGreaterThan(.05); expect(d).toBeLessThan(.15) }
  })
  test('a flat sign is a flat sheet, and one on both sides two', () => {
    const s = { x: 1, y: 2, z: 3, w: 4, h: 2, a: 0 }
    expect(corners(s)).toEqual([[-1, 1, 3], [-1, 3, 3], [3, 1, 3], [3, 3, 3]])
    expect(corners({ ...s, double: true })).toHaveLength(8)
  })
})

test('no two signs lie in each other', () => {
  const bad = [], list = plan.site.signs.filter(s => !s.lean)
  list.forEach((s, i) => { for (const o of list.slice(i + 1)) {
    const c = Math.cos(s.a), n = Math.sin(s.a), dx = o.x - s.x, dz = o.z - s.z
    if (Math.cos(s.a - o.a) > .999 && Math.abs(dx * n + dz * c) < .008 && Math.abs(dx * c - dz * n) < (s.w + o.w) / 2 - .005 && Math.abs(o.y - s.y) < (s.h + o.h) / 2 - .005) bad.push([s.text, o.text])
  } })
  expect(bad).toEqual([])
})

test('no sign, notice board or clock floats: each is on a wall or a window, or hangs from or stands on something', () => {
  const G = 4, grid = new Map(), id = (x, z) => `${Math.floor(x / G)},${Math.floor(z / G)}`, free = [], tri = new THREE.Triangle(), p = new THREE.Vector3(), q = new THREE.Vector3()
  const all = [...plan.site.signs, ...plan.site.screens.filter(s => !s.lean)].map(s => {
    // (points all over it, half a metre apart at the most)
    const c = Math.cos(s.a), n = Math.sin(s.a), k = Math.max(6, Math.ceil(s.w * 2)), pts = []
    for (let i = 0; i <= k; i++) for (const j of [-.5, 0, .5]) { const u = (i / k - .5) * s.w; pts.push([s.x + c * u, s.y + j * s.h, s.z - n * u]) }
    const cells = new Set(pts.flatMap(([x, , z]) => [-1, 1].flatMap(a => [-1, 1].map(b => id(x + a, z + b)))))
    for (const key of cells) grid.set(key, [])
    return { s, c, n, pts, cells }
  })
  const add = v => {
    const xs = v.map(o => o[0]), zs = v.map(o => o[2])
    for (let x = Math.floor(Math.min(...xs) / G); x <= Math.floor(Math.max(...xs) / G); x++) for (let z = Math.floor(Math.min(...zs) / G); z <= Math.floor(Math.max(...zs) / G); z++) grid.get(`${x},${z}`)?.push(v)
  }
  for (const c of plan.site.chunks.values()) for (const b of [c.main, c.fine, c.grate]) for (let i = 0; i < b.m; i += 3) add([0, 1, 2].map(k => { const o = b.idx[i + k] * 3; return [b.pos[o], b.pos[o + 1], b.pos[o + 2]] }))
  for (const [a, b, c, d] of plan.site.panes) { add([a, b, c]); add([a, c, d]) }
  // (warehouse 5's drums are drawn by themselves, assets/oil/drums.js: the side of each pallet towards its aisle)
  for (const { x, y, z, side } of plan.site.drums) { const w = z + side * .595; add([[x - .6, y, w], [x + .6, y, w], [x + .6, y + 1, w]]); add([[x - .6, y, w], [x + .6, y + 1, w], [x - .6, y + 1, w]]) }
  for (const { s, c, n, pts, cells } of all) {
    // its own frame holds nothing up
    const own = v => v.every(([x, y, z]) => Math.abs((x - s.x) * c - (z - s.z) * n) < s.w / 2 + .07 && Math.abs(y - s.y) < s.h / 2 + .07 && Math.abs((x - s.x) * n + (z - s.z) * c) < .08)
    const held = [...cells].some(key => grid.get(key).some(v => {
      if (v.every(o => o[1] > s.y + s.h / 2 + .3) || v.every(o => o[1] < s.y - s.h / 2 - .3) || own(v)) return false
      tri.a.set(...v[0]); tri.b.set(...v[1]); tri.c.set(...v[2])
      return pts.some(o => tri.closestPointToPoint(p.set(...o), q).distanceTo(p) < .3)
    }))
    if (!held) free.push([s.text ?? s.kind, s.x.toFixed(1), s.y.toFixed(1), s.z.toFixed(1)])
  }
  expect(all.length).toBeGreaterThan(200)
  expect(free).toEqual([])
}, 60000)

describe('the cooling tower', () => {
  test('its four stacks stand clear of each other, with room to walk all round them inside the railing', () => {
    const [{ x, z, w, d }] = COOLERS, cx = X(x), cz = Z(z), W = w * S / 2, D = d * S / 2
    // (how far out each stack reaches, from what is drawn over the roof)
    const { pos, n } = plan.site.chunks.get('coolers').main, roof = 14 + lift(cx, cz), feet = [0, 1, 2, 3].map(k => cx - W + (k + .5) * W / 2)
    const wide = feet.map(() => 0)
    for (let i = 0; i < n; i++) if (pos[i * 3 + 1] > roof + 1.3) { const px = pos[i * 3], pz = pos[i * 3 + 2]; if (Math.abs(px - cx) > W - .2 || Math.abs(pz - cz) > D - .2) continue; const k = Math.min(3, Math.floor((px - cx + W) / (W / 2))); wide[k] = Math.max(wide[k], Math.hypot(px - feet[k], pz - cz)) }
    for (const r of wide) { expect(r).toBeGreaterThan(3); expect(r).toBeLessThan(W / 4 - .6) }
    // and on foot, all the way round and in between
    const { at } = reach(createEnv(plan.site, cultGround), { from: [cx - W + .7, roof, cz - D + .8], area: [cx - W - 1, cz - D - 1, cx + W + 1, cz + D + 1] })
    for (const px of [cx - W + .7, cx, cx + W - .7]) for (const pz of [cz - D + .8, cz, cz + D - .8]) expect([px, pz, at(px, pz, roof)]).toEqual([px, pz, true])
  })
})

describe('the area map on the walls', () => {
  const W = 914, H = 538, wide = (t, px) => t.length * px * .6
  test('one in each house, with where it hangs on it', () => {
    const boards = plan.site.screens.filter(s => s.kind.startsWith('sitemap')), kinds = { sitemap0: 'office', sitemap1: 'control', sitemap2: 'shed5' }
    expect([...new Set(boards.map(s => s.kind))].sort()).toEqual(Object.keys(kinds))
    for (const s of boards) {
      const b = siteBoard(W, H, s, wide), xs = areaOf(kinds[s.kind]).shapes[0].p.map(p => p[0]), zs = areaOf(kinds[s.kind]).shapes[0].p.map(p => p[1])
      expect(s.x >= Math.min(...xs) && s.x <= Math.max(...xs) && s.z >= Math.min(...zs) && s.z <= Math.max(...zs)).toBe(true)
      expect(b.dot[0] > 0 && b.dot[0] < W && b.dot[1] > H * .1 && b.here.y < H).toBe(true)
    }
  })
  test('every tank stands clear of the others, and what is kept quiet is not on it', () => {
    const b = siteBoard(W, H, { x: -188, z: 123 }, wide), tanks = b.shapes.filter(q => q.s === 'thing' && q.c)
    expect(tanks.length).toBeGreaterThanOrEqual(TANKS.length)
    tanks.forEach((a, i) => { for (const o of tanks.slice(i + 1)) expect(Math.hypot(a.c[0] - o.c[0], a.c[1] - o.c[1])).toBeGreaterThan(a.c[2] + o.c[2]) })
    expect(b.shapes.some(q => q.s === 'hidden')).toBe(false)
    const names = b.names.map(n => n.lines.join(' '))
    expect(names).toContain('Lastningen'); expect(names).toContain('Kajen'); expect(new Set(names).size).toBe(names.length)
    expect(names).not.toContain('Finns inte på ritningen')
  })
  test('Lager 5 is on it only where it stands', () => {
    const has = () => siteBoard(W, H, { x: -188, z: 123 }, wide).names.some(n => n.id === 'store')
    expect(has()).toBe(true); storyGround(false); expect(has()).toBe(false); storyGround(true)
  })
})

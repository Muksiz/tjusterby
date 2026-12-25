// What is written in the refinery from the inside (oilkit.js sign, assets/oil/panels.js faces) and the area map on its walls
// (oilboard.js): that a tank's number lies on its shell, that no two signs lie in each other, and that the map is the site's.
import '../scripts/lib/canvas-stub.js'
import { beforeAll, describe, expect, test } from 'bun:test'
import { faces } from '../src/assets/oil/panels.js'
import { HERE, siteBoard } from '../src/world/oil/oilboard.js'
import { S, X, Z, buildPlan, storyGround } from '../src/world/oil/oilplan.js'
import { areaOf } from '../src/world/oil/oilmap.js'
import { halfBeam } from '../src/world/oil/oilship.js'
import { TANKS } from '../src/world/refineryplan.js'

let plan
beforeAll(() => { plan = buildPlan({ story: true }) })
const corners = s => { const p = faces([{ ...s, uv: [0, 0, 1, 1] }]).attributes.position; return Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)]) }

describe('painted on what is round', () => {
  test("a tank's number follows its shell", () => {
    const list = plan.site.signs.filter(s => /^T-\d+$/.test(s.text)), side = Math.PI / 48
    expect(list.length).toBeGreaterThan(8)
    for (const s of list) {
      const t = TANKS.map(t => ({ x: X(t.x), z: Z(t.z), r: t.r * S })).find(t => Math.abs(t.x - s.x) < .01 && Math.abs(t.z + t.r - s.z) < .1), c = corners(s)
      expect(t).toBeDefined()
      // (the shell is 48 flat pieces: how far out it is in the direction of a point, and half way between two of them)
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
test('the days without an accident are none, inside and out', () => {
  expect(plan.site.signs.some(s => s.text === 'DAGAR UTAN OLYCKA: 0')).toBe(true)
  const at = plan.site.signs.find(s => s.text === 'DAGAR UTAN OLYCKA'), near = plan.site.signs.filter(s => Math.hypot(s.x - at.x, s.z - at.z) < .2).map(s => s.text)
  expect(near).toContain('0')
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
    expect(HERE).toBe('DU ÄR HÄR')
  })
  test('every tank stands clear of the others, and what is kept quiet is not on it', () => {
    const b = siteBoard(W, H, { x: -188, z: 123 }, wide), tanks = b.shapes.filter(q => q.s === 'thing' && q.c)
    expect(tanks.length).toBeGreaterThanOrEqual(TANKS.length)
    tanks.forEach((a, i) => { for (const o of tanks.slice(i + 1)) expect(Math.hypot(a.c[0] - o.c[0], a.c[1] - o.c[1])).toBeGreaterThan(a.c[2] + o.c[2]) })
    expect(b.shapes.some(q => q.s === 'hidden')).toBe(false)
    const names = b.names.map(n => n.lines.join(' '))
    expect(names).toContain('Nästes lastning'); expect(names).toContain('Kajen'); expect(new Set(names).size).toBe(names.length)
    for (const n of ['Cistern 35', 'Finns inte på ritningen']) expect(names).not.toContain(n)
  })
  test('Lager 5 is on it only where it stands', () => {
    const has = () => siteBoard(W, H, { x: -188, z: 123 }, wide).names.some(n => n.id === 'store')
    expect(has()).toBe(true); storyGround(false); expect(has()).toBe(false); storyGround(true)
  })
})

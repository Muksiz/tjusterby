// Snigel's station open to the player (land.js snigelSolids, sites.js snigel, firstperson.js meshFootprints): the
// forecourt driven through and the shop walked into, with only its posts, pumps, sign legs and walls in the way. In the
// station's own frame, but for the one that stands it turned on the map.
import '../scripts/lib/canvas-stub.js'
import { describe, test, expect } from 'bun:test'
import { solidGrid, WALKER, CAR } from '../src/world/walk.js'
import { meshFootprints } from '../src/world/firstperson.js'
import { snigel } from '../src/world/sites.js'
import { SNIGEL_PUMPS, SNIGEL_SHOP, SNIGEL_YARD, SNIGEL_TANK, snigelSolids } from '../src/world/land.js'

const G = solidGrid(snigelSolids()), { c: [sx, sz], size: [w] } = SNIGEL_YARD.shop
// (is the way along these points free for a body of radius r?)
const free = (pts, r, grid = G) => pts.slice(1).every(([x, z], i) => {
  const [px, pz] = pts[i], n = Math.ceil(Math.hypot(x - px, z - pz) / .1)
  return Array.from({ length: n + 1 }, (_, k) => grid.hit(px + (x - px) * k / n, pz + (z - pz) * k / n, r)).every(h => !h)
})
const door = sz + (SNIGEL_SHOP.door[0] + SNIGEL_SHOP.door[1]) / 2, front = sx + w / 2
const walk = [[SNIGEL_PUMPS.X, 3], [-14, 3], [front + 1, door], [front - .8, door], [front - .8, sz + 1.8], [sx - .8, sz + 1.8], [sx - .8, sz - 4]]

describe('Snigel, driven and walked into', () => {
  test('a car goes through every lane past the pumps, under the canopy', () => {
    for (const z of SNIGEL_PUMPS.LANES) expect(free([[14, z], [-13, z]], CAR.r)).toBe(true)
    // (and round the shop, as the tankers do)
    const { c: [cx, cz], r } = SNIGEL_TANK.round
    expect(free(Array.from({ length: 33 }, (_, i) => [cx + Math.cos(i / 16 * Math.PI) * r, cz + Math.sin(i / 16 * Math.PI) * r]), CAR.r)).toBe(true)
  })
  test('one walks in at the shop\'s door and round its shelves', () => expect(free(walk, WALKER.r)).toBe(true))
  test('the pumps, the posts, the walls and the counter are in the way', () => {
    for (const z of SNIGEL_PUMPS.ISLANDS) expect(G.hit(SNIGEL_PUMPS.X + 1.7, z, WALKER.r)).toBeTruthy()
    expect(free([[SNIGEL_PUMPS.X + 6.5, -2], [SNIGEL_PUMPS.X + 6.5, 2]], CAR.r)).toBe(false)
    expect(free([[front + 1, sz], [front - 1, sz]], WALKER.r)).toBe(false)
    expect(free([[front - .8, door], [sx, door]], WALKER.r)).toBe(false)
    // (a car doesn't fit in at the door)
    expect(free([[front + 3, door], [front - 1, door]], CAR.r)).toBe(false)
  })
  test.each([1, .82])('the same as it stands on the map, turned, at %p of its size, and not as the box round it all', k => {
    const o = snigel({ height: () => 5, roadD: () => 99 }), a = -2.157, at = (x, z) => [500 + (x * Math.cos(a) + z * Math.sin(a)) * k, 90 + (z * Math.cos(a) - x * Math.sin(a)) * k]
    o.position.set(500, 5, 90); o.rotation.y = a; o.scale.setScalar(k)
    const grid = solidGrid(meshFootprints([o], () => 5))
    expect(free(walk.map(p => at(...p)), WALKER.r, grid)).toBe(true)
    expect(grid.hit(...at(SNIGEL_PUMPS.X, SNIGEL_PUMPS.ISLANDS[0]), .1)).toBeTruthy()
    // (what is in the way is as wide as it is drawn: just off a pump island's end is free)
    expect(grid.hit(...at(SNIGEL_PUMPS.X + 3.2 + .1, SNIGEL_PUMPS.ISLANDS[0]), .05)).toBeFalsy()
  })
})

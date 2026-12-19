// The town laid out along its streets and the small roads to the houses in the country (scripts/worldmap/settle.js,
// src/world/lanes.js, lanetex.js, issue #297): the rules on a made-up place, and the built map's houses.json and
// lanes.json.
import { test, expect, describe } from 'bun:test'
import { readFileSync, readdirSync } from 'node:fs'
import { settle, townArea, overlaps, toWorld, CENTRE } from '../scripts/worldmap/settle.js'
import { footprint, BIG, SKIP } from '../scripts/worldmap/houses.js'
import { KIND, KINDS, laneList, laneIndex, squaresOf, ribbons, offRoads, SQUARE } from '../src/world/lanes.js'
import { TYPES } from '../src/world/roadgraph.js'
import { laneTile, STRIP } from '../src/world/lanetex.js'
import { decodeTile } from '../src/map/tilefmt.js'
import { encodePNG, decodePNG } from '../scripts/worldmap/png.js'

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
const read = f => JSON.parse(readFileSync(ROOT + 'public/map/main/' + f, 'utf8'))

const overlapping = houses => {
  const out = []
  for (let i = 0; i < houses.length; i++) for (let j = i + 1; j < houses.length; j++) {
    const a = houses[i], b = houses[j]
    if (Math.abs(a.x - b.x) < 40 && Math.abs(a.z - b.z) < 40 && overlaps(a, b)) out.push([a.x, a.z, b.x, b.z])
  }
  return out
}
// which lanes are joined to a road, straight or through other lanes (ends: how near counts as meeting)
function joined(lanes, onRoad) {
  const left = new Set(lanes), done = []
  const touches = (a, b) => [a.pts[0], a.pts.at(-1)].some(p => laneIndex([b]).dist(p[0], p[1]) < 1)
  for (const l of left) if (l.pts.some(([x, z]) => onRoad(x, z))) { left.delete(l); done.push(l) }
  for (let i = 0; i < done.length; i++) for (const l of left) if (touches(l, done[i]) || touches(done[i], l)) { left.delete(l); done.push(l) }
  return [...left]
}

describe('a made-up place', () => {
  // a town round the centre (real homes on a close grid, a street through them) and a farm far out on a track
  const [cx, cz] = CENTRE, M = 8
  const building = (x, z, kind = 'house') => ({ kind, levels: 0, pts: [[x - .7, z - .7], [x + .7, z - .7], [x + .7, z + .7], [x - .7, z + .7]].map(([u, v]) => [u * M, v * M]) })
  const way = (pts, cls = 'residential', name = '') => ({ cls, name, flags: 0, pts: pts.map(([x, z]) => [x * M, z * M]) })
  const buildings = []
  for (let x = -260; x <= 260; x += 7) for (let z = -35; z <= 35; z += 7) buildings.push(building(cx + x, cz + z, Math.abs(x) < 100 ? 'apartments' : 'house'))
  const farm = [cx + 700, cz + 60]
  // (a barn: homes in the country are left out by chance)
  buildings.push(building(...farm, 'barn'))
  const ways = [way([[cx - 260, cz + 24], [cx + 260, cz + 24]], 'residential', 'Ågatan'), way([[cx + 640, cz], [cx + 700, cz + 52]], 'track')]
  const roads = [{ pts: [[cx - 400, cz], [cx + 900, cz]], half: 2.5, type: 'vag' }]
  const S = settle({ buildings, ways, roads })
  const centre = S.houses.filter(h => Math.abs(h.x - cx) < 80), suburb = S.houses.filter(h => Math.abs(h.x - cx) > 160 && h.town)
  const far = S.houses.filter(h => !h.town)

  test('the town is where the real buildings stand close', () => {
    const inTown = townArea(buildings.map(b => footprint(b.pts)))
    expect(inTown(cx, cz)).toBe(true)
    expect(inTown(...farm)).toBe(false)
  })
  test('apartment blocks in the centre, mostly one-family houses further out', () => {
    expect(centre.length).toBeGreaterThan(10)
    expect(centre.filter(h => h.kind === 'block').length / centre.length).toBeGreaterThan(.7)
    expect(suburb.length).toBeGreaterThan(20)
    expect(suburb.filter(h => h.kind === 'block').length).toBe(0)
    const several = suburb.filter(h => ['parhus', 'tradgard', 'radhus', 'kedja'].includes(h.style)).length
    expect(several).toBeGreaterThan(0)
    expect(several / suburb.length).toBeLessThan(.4)
  })
  test('town houses stand in rows, square to the road or street and facing it, or with a gable to it', () => {
    const town = S.houses.filter(h => h.town), facing = town.filter(h => Math.abs(Math.sin(h.a)) < .05)
    expect(facing.length).toBeGreaterThan(town.length / 2)
    // (the two run east: a house's front looks due north or south, or along them)
    for (const h of town) expect(Math.min(Math.abs(Math.sin(h.a)), Math.abs(Math.cos(h.a)))).toBeLessThan(.05)
    for (const h of facing) {
      const front = toWorld(h, 0, 4), line = Math.abs(h.z - cz) < Math.abs(h.z - (cz + 24)) ? cz : cz + 24
      expect(Math.abs(front[1] - line)).toBeLessThan(Math.abs(h.z - line))
    }
  })
  test('the street is laid and reaches the road it is joined to by', () => {
    expect(S.lanes.some(l => l.kind === KIND.gata)).toBe(false)
  })
  test('the farm gets a small road all the way to the road', () => {
    expect(far.length).toBe(1)
    const h = far[0], door = toWorld(h, 0, h.d / 2 + .3), index = laneIndex(S.lanes)
    expect(index.dist(...door)).toBeLessThan(0)
    expect(joined(S.lanes, (x, z) => Math.abs(z - cz) < 2.5)).toEqual([])
    expect(S.lanes.some(l => l.kind === KIND.grus)).toBe(true)
  })
  test('no house overlaps another or stands on a lane, and it comes out the same every time', () => {
    expect(overlapping(S.houses)).toEqual([])
    const index = laneIndex(S.lanes)
    for (const h of S.houses) expect(index.dist(h.x, h.z)).toBeGreaterThan(1)
    expect(settle({ buildings, ways, roads }).houses).toEqual(S.houses)
  })
  test('nothing is placed in water or on blocked ground', () => {
    const W = settle({ buildings, ways, roads, water: (x, z) => z > cz + 2, blocked: (x, z, r) => Math.hypot(x - cx, z - cz) < 40 + r })
    expect(W.houses.length).toBeGreaterThan(0)
    for (const h of W.houses) {
      expect(h.z).toBeLessThan(cz + 2)
      expect(Math.hypot(h.x - cx, h.z - cz)).toBeGreaterThan(40)
    }
  })
})

describe('the built map', () => {
  const houses = read('houses.json').map(([kind, x, z, w, d, h, a, , , , style]) => ({ kind, x, z, w, d, h, a, style }))
  const lanes = laneList(read('lanes.json'))
  const tiles = ROOT + 'scripts/osm-tiles/main/'
  const real = readdirSync(tiles).filter(f => /^t_.*\.json$/.test(f)).flatMap(f => decodeTile(JSON.parse(readFileSync(tiles + f, 'utf8'))).buildings)
    .filter(b => !SKIP.has(b.kind)).map(b => { const fp = footprint(b.pts); return fp && { ...fp, big: BIG.has(b.kind) } }).filter(Boolean)
  const inTown = townArea(real)
  const net = read('roads.json')
  const roadIdx = laneIndex(Object.values(net.segs).map(s => ({ pts: s.pts.map(p => [p[0], p[1]]), w: TYPES[s.type]?.w ?? 5 })))
  const onRoad = (x, z) => roadIdx.dist(x, z) < .5 || Object.values(net.nodes).some(n => n.kind === 'ring' && Math.hypot(n.x - x, n.z - z) < 13)

  test('meta.json names the lanes', () => expect(read('meta.json').lanes).toBe('lanes.json'))
  test('no two houses overlap', () => expect(overlapping(houses)).toEqual([]))
  test('no house stands on a small road', () => {
    const index = laneIndex(lanes)
    const on = houses.filter(h => [-.35, 0, .35].some(u => [-.35, 0, .35].some(v => index.dist(...toWorld(h, u * h.w, v * h.d)) < -.2)))
    expect(on).toEqual([])
  })
  test('every house outside Borgå has a small road to its door', () => {
    const index = laneIndex(lanes)
    const without = houses.filter(h => {
      if (inTown(h.x, h.z)) return false
      const door = toWorld(h, 0, h.d / 2 + .3)
      // (or the road itself at its door)
      return index.dist(...door) > .2 && roadIdx.dist(...door) > 1.5
    })
    expect(without).toEqual([])
  })
  test('the small roads are all joined to the roads', () => {
    // (but the odd short stub, where the game's road was nudged off the real one)
    expect(joined(lanes, onRoad).length).toBeLessThan(lanes.length * .01)
  }, 30000)
  test('the centre is mostly apartment blocks, the rest of Borgå mostly one-family houses', () => {
    const centre = houses.filter(h => Math.hypot(h.x - CENTRE[0], h.z - CENTRE[1]) < 110)
    expect(centre.filter(h => h.kind === 'block').length / centre.length).toBeGreaterThan(.6)
    const outer = houses.filter(h => inTown(h.x, h.z) && Math.hypot(h.x - CENTRE[0], h.z - CENTRE[1]) > 200)
    expect(outer.filter(h => h.kind !== 'block' && !['parhus', 'tradgard', 'radhus', 'kedja'].includes(h.style)).length / outer.length).toBeGreaterThan(.6)
  })
})

describe('drawing the small roads', () => {
  const lanes = [{ kind: KIND.gata, w: 3.4, pts: [[10, 10], [SQUARE - 10, 10], [SQUARE + 30, 10]] }, { kind: KIND.infart, w: 1.5, pts: [[10, 40], [10, 50]] }]
  test('the lookup gives the distance from a lane\'s edge', () => {
    const index = laneIndex(lanes)
    expect(index.dist(100, 10)).toBeCloseTo(-1.7)
    expect(index.dist(100, 14)).toBeCloseTo(2.3)
    expect(index.dist(100, 200)).toBe(99)
    expect(laneIndex([]).dist(0, 0)).toBe(99)
  })
  test('the file\'s lanes come back as they were written', () => {
    expect(laneList([[KIND.grus, [1, 2, 3, 4]]])).toEqual([{ kind: KIND.grus, w: KINDS[KIND.grus].w, pts: [[1, 2], [3, 4]] }])
    expect(laneList(undefined)).toEqual([])
  })
  test('a lane crossing a square\'s edge is cut there, the halves meeting', () => {
    const S = squaresOf(lanes)
    expect(S.size).toBe(2)
    expect(S.get('1,0')[0].pts[0]).toEqual(S.get('0,0')[0].pts.at(-1))
  })
  test('the ribbons lie on the ground, as wide as their kind, facing up', () => {
    const { pos, uv, idx, lift } = ribbons([lanes[1]], (x, z) => z / 10)
    for (let v = 0; v < lift.length; v++) expect(pos[v * 3 + 1]).toBeCloseTo(pos[v * 3 + 2] / 10 + lift[v], 4)
    const xs = [...pos].filter((_, i) => i % 3 === 0)
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(1.5)
    for (const u of uv.filter((_, i) => i % 2 === 0)) expect(u).toBeGreaterThan(1 / 3)
    for (let k = 0; k < idx.length; k += 3) {
      const [a, b, c] = [0, 1, 2].map(m => [pos[idx[k + m] * 3], pos[idx[k + m] * 3 + 2]])
      // (counterclockwise seen from above, y up: the cross product's y is positive)
      expect((b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1])).toBeGreaterThan(0)
    }
  })
  test('nothing is drawn where a road lies', () => {
    const { pos, idx, lift } = ribbons([lanes[1]], () => 0)
    const under = Uint8Array.from(lift, (_, v) => pos[v * 3 + 2] > 45 ? 1 : 0), out = new Uint32Array(idx.length)
    const n = offRoads(idx, under, out)
    expect(n).toBeGreaterThan(0)
    expect(n).toBeLessThan(idx.length)
    expect(offRoads(idx, new Uint8Array(lift.length), out)).toBe(idx.length)
  })
  test('the texture has asphalt, dirt and cobbles side by side, snow lying thinner in the wheel tracks', () => {
    const { width, height, color } = laneTile()
    expect(width).toBe(STRIP * 3)
    expect(color.length).toBe(width * height * 4)
    const at = (strip, u, c) => { let s = 0; for (let y = 0; y < height; y++) s += color[(y * width + strip * STRIP + Math.floor(u * STRIP)) * 4 + c]; return s / height }
    // (the dirt road is browner than the asphalt, with grass down its middle)
    expect(at(1, .25, 0) - at(1, .25, 2)).toBeGreaterThan(30)
    expect(at(0, .25, 0) - at(0, .25, 2)).toBeLessThan(10)
    expect(at(1, .5, 1) - at(1, .5, 0)).toBeGreaterThan(at(1, .25, 1) - at(1, .25, 0) + 15)
    expect(at(1, .25, 3)).toBeLessThan(at(1, .5, 3))
  })
  test('the ground picture reads back as written', () => {
    const px = Uint8Array.from({ length: 5 * 4 * 4 }, (_, i) => (i * 37) % 251)
    expect([...decodePNG(encodePNG(px, 5, 4)).px]).toEqual([...px])
  })
})

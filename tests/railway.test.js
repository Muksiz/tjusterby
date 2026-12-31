// Östbanan on the main map (src/world/railway.js), on made-up ground: its height, tunnels, bed and stations. And on the map itself:
// nothing in the way where it is in the open
import { afterAll, describe, expect, test } from 'bun:test'
import { PLATFORM, STATION_LOT, STATIONS, placeStations, railway } from '../src/world/railway.js'
import { mainMap, restoreMap } from '../scripts/lib/mainmap.js'

afterAll(restoreMap)
// (low hills, a river across them in the middle)
const river = x => Math.abs(x - 1600) < 20, ground = (x, z) => river(x) ? -4 : 2.6 + Math.sin(x / 60) + .6 * Math.sin(z / 45)
const R = railway({ ground, wetAt: river }), at = i => R.line[i], n = R.line.length
const open = i => !R.wall[i] && !R.tunnel.inside(R.s[i]), height = R.height(ground)

describe('the line', () => {
  test('climbs no steeper than trains here do, and lies level at its stations', () => {
    for (let i = 1; i < n; i++) expect(Math.abs(R.y[i] - R.y[i - 1]) / (R.s[i] - R.s[i - 1])).toBeLessThan(.16)
    for (const q of R.stations) for (let i = 0; i < n; i++) if (Math.abs(R.s[i] - R.s[q.i]) < PLATFORM) expect(R.y[i]).toBeCloseTo(STATIONS[q.id].y, 1)
  })
  test('runs in its bed where it is open, just over the ground, and nowhere over a drop', () => {
    let seen = 0
    for (let i = 0; i < n; i++) if (open(i)) { seen++; const d = R.y[i] - height(...at(i)); expect(d).toBeGreaterThan(.2); expect(d).toBeLessThan(1) }
    expect(seen).toBeGreaterThan(300)
  })
  test('a train is under the ground, and the river\'s bed, all the way through a tunnel', () => {
    for (const { i1, i2 } of R.tunnels) for (let i = i1 + 2; i < i2 - 2; i++) expect(height(...at(i)) - R.y[i]).toBeGreaterThan(4.4)
  })
  test('the ground away from it is as it was, and houses may stand over its tunnels', () => {
    for (const [x, z] of [[0, 0], [1000, 1200], [2500, 600]]) { expect(height(x, z)).toBe(ground(x, z)); expect(R.railD(x, z)).toBe(99) }
    const { i1, i2 } = R.tunnels[0]
    expect(R.railD(...at((i1 + i2) >> 1))).toBe(99); expect(R.tunnel.inside(R.s[(i1 + i2) >> 1])).toBe(true)
  })
})

test('a station\'s car park is level all over, at its platforms\' ground', () => {
  const [x0, x1, z0, z1] = STATION_LOT.slab, game = {}
  placeStations(game)
  for (const q of R.stations) {
    const p = at(q.i), l = Math.hypot(q.lotAt[0] - p[0], q.lotAt[1] - p[1]), Y = height(...q.lotAt)
    expect(l).toBeGreaterThan(20); expect(Y).toBeCloseTo(height(...p), 1)
    // (as far out as its shorter half reaches, whichever way it is turned)
    for (let a = 0; a < 6.3; a += .5) expect(height(q.lotAt[0] + Math.cos(a) * Math.min(x1 - x0, z1 - z0) / 2, q.lotAt[1] + Math.sin(a) * Math.min(x1 - x0, z1 - z0) / 2)).toBeCloseTo(Y, 1)
    // (its place on the map is on the house's side, the car park's)
    expect(Math.hypot(game[q.id][0] - q.lotAt[0], game[q.id][1] - q.lotAt[1])).toBeLessThan(Math.hypot(p[0] - q.lotAt[0], p[1] - q.lotAt[1]))
  }
})

test('on the map no road, small road or water lies on the open line', () => {
  const { L } = mainMap(), hit = []
  for (const p of L.railLine) if (L.railD(...p) < 1 && (L.roadD(...p) < 5 || L.laneD(...p) < 5)) hit.push(p.map(Math.round).join())
  expect(hit).toEqual([])
})

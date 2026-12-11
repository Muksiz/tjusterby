// The sea on the map (issue #146): the distance to the shore from the map's own water, the harbour at
// Sköldvik laid on its coast, the fishing spot, and the tanker's voyage on another map's harbour (src/world/sea.js,
// world/voyage.js makeVoyage's plan).
import { test, expect, describe } from 'bun:test'
import { seaSdf, harbour, fishSpot, PIER } from '../src/world/sea.js'
import { makeVoyage, hullPoint, HULL, BERTH, ROUTE } from '../src/world/voyage.js'

// a coast: land north of z = 100, the sea south of it, and an island round (300, 300)
const rect = { x0: 0, z0: 0, x1: 600, z1: 600 }
const isWater = (x, z) => z > 100 && Math.hypot(x - 300, z - 300) > 30
const sdf = seaSdf(isWater, rect, 2)

describe('how far from the shore', () => {
  test('negative in the water, positive on land, about the distance', () => {
    expect(sdf(200, 160)).toBeLessThan(0)
    expect(Math.abs(sdf(200, 160) + 60)).toBeLessThan(3)
    expect(sdf(200, 40)).toBeGreaterThan(0)
    expect(Math.abs(sdf(200, 40) - 60)).toBeLessThan(3)
    expect(Math.abs(sdf(200, 100))).toBeLessThan(3)
    // (the island)
    expect(sdf(300, 300)).toBeGreaterThan(20)
    expect(Math.abs(sdf(300, 345) + 15)).toBeLessThan(3)
  })
  test('the water runs on to the edge of the board', () => {
    expect(sdf(200, 599)).toBeLessThan(-60)
    expect(sdf(200, 700)).toBeLessThan(-60)
  })
})

describe('the harbour', () => {
  const route = [[200, 300], [180, 450], [200, 700]]
  const H = harbour(sdf, [200, 60], route)
  test('a jetty out from the shore nearest the board pier', () => {
    expect(H).not.toBe(null)
    // (out to sea: south, +z; its middle half its length out)
    expect(Math.abs(H.pier.x - 200)).toBeLessThan(3)
    expect(Math.abs(H.pier.z - (100 + PIER / 2))).toBeLessThan(3)
    expect(Math.cos(H.pier.a)).toBeCloseTo(0, 1)
    expect(-Math.sin(H.pier.a)).toBeCloseTo(1, 1)
  })
  test('the tanker alongside it, bow to the shore, all of it in the water', () => {
    const b = H.berth
    expect(-Math.sin(b.a)).toBeCloseTo(-1, 1)
    for (const [u, w] of [[HULL.FORE, 0], [-HULL.AFT, 0], [0, HULL.BEAM / 2], [0, -HULL.BEAM / 2]]) expect(sdf(...hullPoint(b, u, w))).toBeLessThan(0)
    // (clear of the jetty: its side 2 out from its middle)
    const off = Math.abs(b.x - H.pier.x)
    expect(off).toBeGreaterThan(2 + HULL.BEAM / 2)
  })
  test('its way out: straight astern, then the board route', () => {
    expect(H.route[0]).toEqual([H.berth.x, H.berth.z])
    expect(H.route[1][1] - H.route[0][1]).toBeCloseTo(18, 0)
    expect(H.route[2][1] - H.route[0][1]).toBeCloseTo(36, 0)
    expect(H.turn).toBe(2)
    expect(H.route.slice(3)).toEqual(route)
  })
  test('none with no shore near', () => {
    expect(harbour(() => -500, [200, 60], route)).toBe(null)
  })
  test('an east-facing coast with a fjord heading south bridges the bend smoothly with no heading snap at the berth', () => {
    // land west of x = 100 and east of x = 360: a north-south fjord between them
    const fjord = seaSdf((x, z) => x > 100 && x < 360 && z > 20, { x0: 0, z0: 0, x1: 450, z1: 700 }, 2)
    const port = harbour(fjord, [80, 120], [[200, 460], [200, 760]])
    expect(port).not.toBe(null)
    expect(port.turn).toBe(2)
    expect(port.route.length).toBeGreaterThan(5)
    const V = makeVoyage(57, { berth: port.berth, route: port.route, turn: port.turn })
    const ang = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))
    const leave = V.pose(V.visit(0).dock + .1), dock = V.pose(V.visit(1).t0 - .1)
    expect(ang(leave.a, port.berth.a)).toBeLessThan(.01)
    expect(ang(dock.a, port.berth.a)).toBeLessThan(.01)
  })
})

test('the fishing spot: in the water, about as far from the shore as asked', () => {
  const p = fishSpot(sdf, [400, 90])
  expect(Math.abs(sdf(...p) + 24)).toBeLessThan(5)
  expect(Math.hypot(p[0] - 400, p[1] - 90)).toBeLessThan(60)
})

describe("the tanker's voyage in another harbour", () => {
  test('docked at that berth, and off by the same times on a bigger map', () => {
    const board = makeVoyage(57)
    const k = 3, berth = { x: BERTH.x * k, z: BERTH.z * k, a: BERTH.a }
    const V = makeVoyage(57, { berth, route: ROUTE.map(([x, z]) => [x * k, z * k]), turn: 3, k })
    expect(V.pose(10)).toMatchObject({ phase: 'docked', x: berth.x, z: berth.z, a: berth.a })
    expect(V.len).toBeCloseTo(board.len * k, 0)
    for (const key of ['back', 'out', 'in']) expect(V.times[key]).toBeCloseTo(board.times[key], 3)
  })
})

// The projects' landmarks and events on the map (issue #145): the airport's plot (src/world/airport.js),
// and Hammars' flood on a ground drawn in chunks (world/flood.js).
import { test, expect, describe } from 'bun:test'
import * as THREE from 'three'
import { PLOT, plotD, onPlot, levelPlot, plotPoly } from '../src/world/airport.js'
import { AIR } from '../src/world/data.js'
import { fromRunway } from '../src/world/land.js'
import { buildFlood, rowingLoop, BOAT_DEEP } from '../src/world/flood.js'

describe('the airport plot', () => {
  test('inside and outside it', () => {
    expect(plotD(AIR.x, AIR.y)).toBe(0)
    expect(onPlot(...fromRunway(AIR.len / 2 + PLOT.du - 1, PLOT.v1 - 1))).toBe(true)
    expect(plotD(...fromRunway(0, PLOT.v1 + 10))).toBeCloseTo(10)
    expect(onPlot(...fromRunway(AIR.len / 2 + PLOT.du + 5, 0), 6)).toBe(true)
    expect(onPlot(...fromRunway(AIR.len / 2 + PLOT.du + 5, 0))).toBe(false)
    // (its outline: the plot's corners)
    expect(plotPoly().every(p => plotD(...p) < 1e-6)).toBe(true)
  })
  test('level on the plot, easing back to the ground round it', () => {
    const ground = (x, z) => 3 + Math.sin(x / 9) * 2 + z * .01
    const { height, airH } = levelPlot(ground)
    expect(airH).toBeGreaterThan(1)
    for (const [u, v] of [[0, 0], [-90, 80], [100, -20]]) expect(height(...fromRunway(u, v))).toBeCloseTo(airH, 6)
    const far = fromRunway(0, PLOT.v1 + PLOT.blend + 3)
    expect(height(...far)).toBe(ground(...far))
    const mid = fromRunway(0, PLOT.v1 + PLOT.blend / 2), g = ground(...mid), h = height(...mid)
    expect(Math.min(g, airH) - 1e-9).toBeLessThanOrEqual(h)
    expect(h).toBeLessThanOrEqual(Math.max(g, airH) + 1e-9)
  })
  test('never under the sea', () => {
    expect(levelPlot(() => -4).airH).toBeGreaterThan(0)
  })
})

describe("Hammars' flood on a ground in chunks", () => {
  const canvas = { getContext: () => ({ getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {} }) }
  const make = () => {
    const boxes = []
    const L = { roads: [], roadD: () => 99, railD: () => 99, height: () => 2, map: {} }
    const f = buildFlood(L, new THREE.Scene(), {
      groundCanvas: canvas, groundTex: {}, texScale: 1, board: { x0: 0, z0: 0 }, emit: { puff() {} },
      at: [500, 500], R: 150, inside: (x, z) => 150 - Math.hypot(x - 500, z - 500), chunks: { refresh: (...b) => boxes.push(b) },
    })
    return { f, boxes }
  }
  test('the ground as it is until the sea comes', () => {
    const { f } = make()
    expect(f.groundY(500, 500, 2)).toBe(2)
  })
  test('under the sea in the middle, as it is far off, and the chunks there made again', () => {
    const { f, boxes } = make()
    f.set(true, true)
    expect(f.done).toBe(true)
    expect(f.groundY(500, 500, 2)).toBeLessThan(0)
    expect(f.groundY(900, 500, 2)).toBe(2)
    // (high ground too: all of it inside the line)
    expect(f.groundY(500, 500, 9)).toBeLessThan(0)
    expect(f.wet(500, 500)).toBe(true)
    expect(f.wet(900, 900)).toBe(false)
    expect(boxes.length).toBeGreaterThan(0)
    const [x0, z0, x1, z1] = boxes.at(-1)
    expect(x0 <= 350 && z0 <= 350 && x1 >= 650 && z1 >= 650).toBe(true)
  })
  test('a sight there sinks and is gone; of a mesh over more of the map only what stands there does', () => {
    const { f } = make(), house = new THREE.Object3D(); house.position.set(480, 2, 500); f.add(house)
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([500, 2, 500, 900, 2, 500, 900, 2, 510], 3))
    const lots = new THREE.Group(); lots.add(new THREE.Mesh(g)); f.melt(lots, x => x < 700)
    f.set(true, true)
    const P = g.attributes.position
    expect(house.visible).toBe(false); expect(P.getY(0)).toBeLessThan(-8); expect(P.getY(1)).toBe(2)
    f.set(false, true)
    expect(house.visible).toBe(true); expect(house.position.y).toBe(2); expect(P.getY(0)).toBe(2)
  })
  test('the rowboat keeps to deep water', () => {
    const { f } = make()
    f.set(true, true)
    const o = f.boatLoop()
    expect(o).toBeTruthy()
    for (let i = 0; i < 72; i++) {
      const a = i / 72 * Math.PI * 2, x = o.x + Math.sin(a) * o.rx, z = o.z + Math.cos(a) * o.rz
      expect(f.groundY(x, z, 2)).toBeLessThan(-BOAT_DEEP)
    }
  })
})

describe("the rowboat's loop (flood.js rowingLoop)", () => {
  // (sea 3 deep, with an island: y(x, z) the ground's height)
  const sea = isles => (x, z) => isles.some(([ix, iz, r]) => Math.hypot(x - ix, z - iz) < r) ? 1 : -3
  test('round the middle in open water, at its widest', () => {
    const o = rowingLoop(sea([]), 0, 0, 58)
    expect(o).toEqual({ x: 0, z: 0, rx: 14, rz: 10 })
  })
  test('moved or made smaller round an island in the way, never over land', () => {
    const y = sea([[0, 10, 6], [12, 0, 5]]), o = rowingLoop(y, 0, 0, 58)
    expect(o).toBeTruthy()
    for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2; expect(y(o.x + Math.sin(a) * o.rx, o.z + Math.cos(a) * o.rz)).toBeLessThan(0) }
  })
  test('none where it is all land', () => {
    expect(rowingLoop(() => 2, 0, 0, 58)).toBe(false)
  })
})

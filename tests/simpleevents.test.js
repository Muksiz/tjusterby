// The projects' landmarks and events on the simplified map (issue #145): the airport's plot (src/simple/airport.js),
// Hammars' flood on a ground drawn in chunks (world/flood.js), and GEM-1's front where the map puts its places
// (world/gem.js).
import { test, expect, describe, afterEach } from 'bun:test'
import * as THREE from 'three'
import { PLOT, plotD, onPlot, levelPlot, clearPlot, plotPoly } from '../src/simple/airport.js'
import { AIR } from '../src/data.js'
import { fromRunway, OLD_AT, DC_SPOTS } from '../src/world/land.js'
import { buildFlood } from '../src/world/flood.js'
import { buildGem, stageView, inGem } from '../src/world/gem.js'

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
    for (const [u, v] of [[0, 0], [-90, -80], [100, 20]]) expect(height(...fromRunway(u, v))).toBeCloseTo(airH, 6)
    const far = fromRunway(0, PLOT.v1 + PLOT.blend + 3)
    expect(height(...far)).toBe(ground(...far))
    const mid = fromRunway(0, PLOT.v1 + PLOT.blend / 2), g = ground(...mid), h = height(...mid)
    expect(Math.min(g, airH) - 1e-9).toBeLessThanOrEqual(h)
    expect(h).toBeLessThanOrEqual(Math.max(g, airH) + 1e-9)
  })
  test('never under the sea', () => {
    expect(levelPlot(() => -4).airH).toBeGreaterThan(0)
  })
  test('the streets across it taken off, the rest kept', () => {
    const N = {
      nodes: { a: {}, b: {}, c: {}, d: {} },
      segs: {
        s1: { id: 's1', a: 'a', b: 'b', pts: [fromRunway(-40, 0), fromRunway(40, 0)] },
        s2: { id: 's2', a: 'b', b: 'c', pts: [fromRunway(40, 0), fromRunway(40, 200)] },
        s3: { id: 's3', a: 'c', b: 'd', pts: [fromRunway(40, 200), fromRunway(-40, 200)] },
      },
    }
    expect(clearPlot(N).sort()).toEqual(['s1', 's2'])
    expect(Object.keys(N.segs)).toEqual(['s3'])
    expect(Object.keys(N.nodes).sort()).toEqual(['c', 'd'])
  })
})

describe("Hammars' flood on a ground in chunks", () => {
  const canvas = { getContext: () => ({ getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {} }) }
  const make = () => {
    const boxes = []
    const L = { roads: [], roadD: () => 99, railD: () => 99, height: () => 2, map: {} }
    const f = buildFlood(L, new THREE.Scene(), {
      groundCanvas: canvas, groundTex: {}, texScale: 1, board: { x0: 0, z0: 0 }, emit: { puff() {} },
      at: [500, 500], R: 150, H: 6, sunk: null, chunks: { refresh: (...b) => boxes.push(b) },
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
    // (land higher than the sea rises stays)
    expect(f.groundY(500, 500, 9)).toBe(9)
    expect(f.wet(500, 500)).toBe(true)
    expect(f.wet(900, 900)).toBe(false)
    expect(boxes.length).toBeGreaterThan(0)
    const [x0, z0, x1, z1] = boxes.at(-1)
    expect(x0 <= 350 && z0 <= 350 && x1 >= 650 && z1 >= 650).toBe(true)
  })
  test('an island left round the mast', () => {
    const { f } = make()
    const mast = new THREE.Object3D(); mast.position.set(480, 2, 500)
    f.island(mast, 0)
    f.set(true, true)
    expect(f.groundY(480, 500, 2)).toBeGreaterThan(0)
    expect(f.groundY(480, 500, 2)).toBeLessThan(1)
    expect(f.groundY(520, 520, 2)).toBeLessThan(0)
    expect(mast.position.y).toBeLessThan(1)
  })
})

describe("GEM-1's front on another map", () => {
  const was = OLD_AT.f, dc = DC_SPOTS[0].slice()
  afterEach(() => { OLD_AT.f = was; DC_SPOTS[0] = dc })
  const L = { height: () => 1 }
  test("the board's views on the board", () => {
    buildGem(L, new THREE.Scene(), { puff() {}, burst() {} })
    expect(stageView(4)).toEqual([520, 400, 1450])
    expect(stageView(9)).toBe(undefined)
  })
  test('on a map three times bigger: its views, and the front from where the data centres stand', () => {
    OLD_AT.f = (x, z) => [x * 3 + 10, z * 3]
    DC_SPOTS[0] = [2000, 1500, 0]
    const g = buildGem(L, new THREE.Scene(), { puff() {}, burst() {} }, { k: 3 })
    expect(stageView(4)).toEqual([1570, 1200, 4350])
    g.set(0, true)
    // (stage 0: 95 round the data centres on the board, 285 here; the front wobbles by up to 21)
    expect(inGem(2000, 1500 + 250)).toBe(true)
    expect(inGem(2000, 1500 + 320)).toBe(false)
    g.set(null, true)
    expect(inGem(2000, 1500)).toBe(false)
  })
})

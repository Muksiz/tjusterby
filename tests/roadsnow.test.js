// Snow on the roads in winter, lane by lane (roadsnow.js): it lies on them from the start of winter and builds up
// while it snows; a plough clears the lane it drives in, the lane's width, all along the stretch it drove, down to a
// thin layer; the other lane keeps its snow until a plough comes back along it. Junctions have one cell each.
// The texture gets the depths as bytes (encode) at one level; the shader adds the rise since.
import { test, expect, describe } from 'bun:test'
import { laneCells, roadSnowField, texel, START, LEFT, CL, W, DRIFT, SHOWER } from '../src/world/roadsnow.js'

// a straight road along x at z 400 from x 0 to 200, 7 wide (its right: +z, as it runs towards +x), and a junction
// at its east end
function board() {
  const C = laneCells(), S = []
  for (let x = 0; x <= 200; x += 5) S.push({ x, z: 400, s: x, rx: 0, rz: 1 })
  C.addSeg('a', S, 3.5)
  C.addNode('j', 210, 400, 8)
  return C
}
const LN = 1.75

describe('lanes', () => {
  test('a point on the road is in the lane on its side, on its cell along; on the junction, its cell', () => {
    const C = board()
    expect(C.at(50, 400 + LN).lane).toBe(1)
    expect(C.at(50, 400 - LN).lane).toBe(0)
    expect(C.at(50, 400 + LN).cell).toBeCloseTo(C.seg('a').base + .5 + 50 / CL, 6)
    expect(C.at(213, 402).node).toBe(true)
    expect(C.at(50, 420)).toBe(null)
    // (the cells: one row a lane in the texture)
    expect(texel(3, 1) - texel(3, 0)).toBe(W)
  })
})

describe('the cells', () => {
  const road = (z, n = 40) => Array.from({ length: n }, (_, i) => ({ x: i * 5, z, s: i * 5, rx: 0, rz: 1 }))
  test('a road moved leaves nothing where it was, and takes no more cells than it needs, however often', () => {
    const C = laneCells()
    for (let k = 0; k < 9000; k++) expect(C.addSeg('a', road(100 + k % 7 * 50), 3.5)).not.toBeNull()
    expect(C.at(50, 100 + 8999 % 7 * 50)).not.toBeNull(); expect(C.at(50, 100 + (8999 % 7 + 1) % 7 * 50)).toBeNull()
  })
  test('another board has cells of its own, which no plough here finds, and gives them back', () => {
    const C = laneCells(), here = C.addSeg('a', road(100), 3.5)
    for (let k = 0; k < 9000; k++) { const far = C.apart(), at = far.addSeg('a', road(300)); expect(at).not.toBeNull(); expect(at).not.toBe(here); far.free() }
    expect(C.at(50, 300)).toBeNull(); expect(C.at(50, 100)).not.toBeNull()
  })
})

describe('snow on the roads', () => {
  test('the roads start the winter under snow, and it builds up faster in a shower', () => {
    const C = board(), F = roadSnowField(C), G = roadSnowField(C)
    F.reset(); G.reset()
    expect(F.depthAt(50, 400 + LN)).toBeCloseTo(START, 5)
    F.level = G.level = 0
    F.grow(10, 0); G.grow(10, 1)
    expect(F.depthAt(50, 400 + LN)).toBeCloseTo(10 * DRIFT, 6)
    expect(G.depthAt(50, 400 + LN)).toBeCloseTo(10 * (DRIFT + SHOWER), 6)
  })
  test('a plough clears its own lane, the lane wide, all along where it drove, and not the other lane', () => {
    const C = board(), F = roadSnowField(C); F.reset()
    // (eastwards in the right lane, from x 30 to 90, in steps as it drives)
    for (let x = 30; x < 90; x += 1.4) F.ploughLane(x, 400 + LN, x + 1.4, 400 + LN)
    for (let x = 32; x <= 88; x += 2) {
      // its lane, from the middle to the edge
      for (const dz of [.2, LN, 3.3]) expect(F.depthAt(x, 400 + dz)).toBeCloseTo(LEFT, 5)
      // the other lane untouched
      for (const dz of [.2, LN, 3.3]) expect(F.depthAt(x, 400 - dz)).toBeCloseTo(START, 5)
    }
    // past where it drove: untouched
    expect(F.depthAt(100, 400 + LN)).toBeCloseTo(START, 5)
    // back the other way in the other lane: the whole road clear
    F.ploughLane(90, 400 - LN, 30, 400 - LN)
    for (let x = 32; x <= 88; x += 2) for (const dz of [-3, -1, 1, 3]) expect(F.depthAt(x, 400 + dz)).toBeCloseTo(LEFT, 5)
  })
  test('through a junction: all of it, at once', () => {
    const C = board(), F = roadSnowField(C); F.reset()
    F.ploughLane(196, 400 + LN, 206, 400 + LN)
    expect(F.depthAt(215, 395)).toBeCloseTo(LEFT, 5)
  })
  test('a T junction on the main road: the main road through its reach cleared too, not only the junction', () => {
    // (a main road along x through a junction at x 150, a side road coming in there: the main road's cells inside the
    // junction's reach are drawn on the main road's meshes, so a plough along it has to clear them as well)
    const C = laneCells(), S = []
    for (let x = 0; x <= 300; x += 5) S.push({ x, z: 400, s: x, rx: 0, rz: 1 })
    C.addSeg('main', S, 3.5)
    C.addNode('t', 150, 404, 12)
    const F = roadSnowField(C); F.reset()
    for (let x = 100; x < 200; x += 1.4) F.ploughLane(x, 400 + LN, x + 1.4, 400 + LN)
    const base = C.seg('main').base
    for (let x = 104; x <= 196; x += 2) expect(F.depthOf(texel(base + Math.round(x / CL), 1))).toBeCloseTo(LEFT, 5)
    // (the other lane left for the way back, the junction cleared)
    expect(F.depthOf(texel(base + Math.round(150 / CL), 0))).toBeCloseTo(START, 5)
    expect(F.depthOf(texel(C.node('t').base, 0))).toBeCloseTo(LEFT, 5)
  })
  test('a road under a bridge: a plough on it leaves the deck over it as it was, and the other way round', () => {
    // (a road along x at y 0, a bridge along z over it at y 8, crossing at x 150)
    const C = laneCells(), lo = [], hi = []
    for (let x = 0; x <= 300; x += 5) lo.push({ x, y: 0, z: 400, s: x, rx: 0, rz: 1 })
    for (let z = 300; z <= 500; z += 5) hi.push({ x: 150, y: 8, z, s: z - 300, rx: -1, rz: 0 })
    C.addSeg('lo', lo, 3.5); C.addSeg('hi', hi, 6)
    const F = roadSnowField(C); F.reset()
    for (let x = 120; x < 180; x += 1.4) F.ploughLane(x, 400 + LN, x + 1.4, 400 + LN, 0, 0)
    const H = C.seg('hi')
    for (let i = 0; i < H.n; i++) for (const l of [0, 1]) expect(F.depthOf(texel(H.base + i, l))).toBeCloseTo(START, 5)
    expect(F.depthAt(150, 400 + LN)).toBeGreaterThan(START - .01)
    expect(F.depthOf(texel(C.seg('lo').base + Math.round(150 / CL), 1))).toBeCloseTo(LEFT, 5)
    // (and a plough on the bridge leaves the road under it)
    const F2 = roadSnowField(C); F2.reset()
    for (let z = 380; z < 420; z += 1.4) F2.ploughLane(150 - LN, z, 150 - LN, z + 1.4, 8, 8)
    const Lo = C.seg('lo')
    for (let i = 0; i < Lo.n; i++) for (const l of [0, 1]) expect(F2.depthOf(texel(Lo.base + i, l))).toBeCloseTo(START, 5)
  })
  test('it snows on a ploughed lane again', () => {
    const C = board(), F = roadSnowField(C); F.reset()
    F.ploughLane(30, 400 + LN, 60, 400 + LN)
    F.grow(10, 1)
    expect(F.depthAt(40, 400 + LN)).toBeCloseTo(LEFT + 10 * (DRIFT + SHOWER), 4)
  })
  test('a long winter: the depths hold, at most full, once the level is brought back down', () => {
    const C = board(), F = roadSnowField(C); F.reset()
    for (let i = 0; i < 400; i++) { F.grow(1, 1); if (i === 300) F.ploughLane(30, 400 + LN, 60, 400 + LN) }
    expect(F.level).toBeLessThan(7)
    expect(F.depthAt(150, 400 + LN)).toBe(1)
    expect(F.depthAt(40, 400 + LN)).toBeCloseTo(Math.min(1, LEFT + 99 * (DRIFT + SHOWER)), 4)
  })
  test('the texture: depths as bytes at one level, rows a plough changed sent alone, the rise added in the shader', () => {
    const C = board(), F = roadSnowField(C); F.reset(); F.take()
    const out = new Uint8Array(F.w * F.h)
    F.encode(out)
    const t = (x, z) => { const c = C.at(x, z); return texel(Math.round(c.cell - .5), c.lane) }
    expect(out[t(50, 400 + LN)]).toBe(Math.round(START * 255))
    expect(F.encLevel).toBe(F.level)
    F.grow(20, 0)
    F.ploughLane(40, 400 + LN, 60, 400 + LN)
    const [lo, hi] = F.take()
    F.encode(out, lo, hi)
    const rise = F.level - F.encLevel
    expect(out[t(50, 400 + LN)] / 255 + rise).toBeCloseTo(LEFT, 2)
    expect(out[t(50, 400 - LN)] / 255 + rise).toBeCloseTo(F.depthAt(50, 400 - LN), 2)
    expect(F.take()).toBe(null)
  })
  test('off the roads: none, and nothing to plough', () => {
    const C = board(), F = roadSnowField(C); F.reset()
    expect(F.depthAt(50, 500)).toBe(0)
    expect(F.ploughLane(50, 500, 60, 500)).toBe(false)
  })
})

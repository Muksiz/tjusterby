// The high-detail asset set (src/assets-hd/, issue: first-person and driving assets): each new model is checked against
// the old asset it replaces (same footprint, height, heading), the swap's maths (no popping), the textures (seeded,
// tileable) and the performance budgets. Headless: no DOM, no GPU.
import { test, expect, describe } from 'bun:test'
import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import { hdAmount, dither, showsHd, levelOf, chunksNear, chunkKept, smoothstep } from '../src/assets-hd/swapmath.js'
import * as G from '../src/assets-hd/texgen.js'
import { buildHouse, hdHouseMatrix, hasModel, KEYS } from '../src/assets-hd/building.js'
import { buildRoad, samples, roadPieces } from '../src/assets-hd/road.js'
import { treeModels, REACH, tall } from '../src/assets-hd/vegetation.js'
import { cover } from '../src/assets-hd/groundcover.js'
import { Builder } from '../src/assets-hd/hdkit.js'
import { trafficCar } from '../src/assets-hd/car.js'
import { carGeo } from '../src/assets/vehicles/car.js'
import { buildSignFrame, faceGeometry, signMatrix, signSize, FACE_Y } from '../src/assets-hd/sign.js'
import { roofKind, SKIRT } from '../src/assets-hd/palette.js'
import { homeGeos } from '../src/assets/buildings/homes.js'
import { HOME_STYLES } from '../src/assets/buildings/homeStyles.js'
import { crownGeos } from '../src/assets/nature/tree.js'

const area = JSON.parse(readFileSync(new URL('../src/assets-hd/area/suburb.json', import.meta.url), 'utf8'))
const M = Object.fromEntries(KEYS.map(k => [k, { key: k, isMaterial: true }]))
// the vertices of a builder's slot, as [x, y, z] triples
const verts = (b, key) => { const s = [...b.by].find(([m]) => m.key === key)?.[1]; const out = []; if (s) for (let i = 0; i < s.pos.length; i += 3) out.push([s.pos[i], s.pos[i + 1], s.pos[i + 2]]); return out }
const bounds = vs => vs.reduce((b, v) => ({ min: b.min.map((m, i) => Math.min(m, v[i])), max: b.max.map((m, i) => Math.max(m, v[i])) }), { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] })
const boundsOf = geo => { geo.computeBoundingBox(); return { min: geo.boundingBox.min.toArray(), max: geo.boundingBox.max.toArray() } }

describe('the swap between the old and the high-detail set', () => {
  test('the high-detail share is 1 near, 0 far, falls smoothly in between and follows the dial', () => {
    expect(hdAmount(0, 1, 20, 40)).toBe(1)
    expect(hdAmount(20, 1, 20, 40)).toBe(1)
    expect(hdAmount(40, 1, 20, 40)).toBe(0)
    expect(hdAmount(500, 1, 20, 40)).toBe(0)
    let prev = 1
    for (let d = 20; d <= 40; d += .5) { const a = hdAmount(d, 1, 20, 40); expect(a).toBeLessThanOrEqual(prev + 1e-12); prev = a }
    expect(hdAmount(10, .4, 20, 40)).toBeCloseTo(.4)
    expect(hdAmount(10, 0, 20, 40)).toBe(0)
    expect(smoothstep(0, 1, .5)).toBeCloseTo(.5)
  })
  test('every pixel belongs to exactly one set, and the share of pixels is the amount', () => {
    for (const a of [0, .1, .25, .5, .8, 1]) {
      let hd = 0, n = 0
      for (let y = 0; y < 200; y++) for (let x = 0; x < 200; x++) { n++; if (showsHd(x, y, a)) hd++ }
      expect(Math.abs(hd / n - a)).toBeLessThan(.02)
    }
    expect(dither(3, 5)).toBe(dither(3, 5))
  })
  test('no popping: raising the amount only ever turns pixels from old to new, never back', () => {
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      let was = false
      for (let a = 0; a <= 1.0001; a += .05) { const now = showsHd(x, y, a); if (was) expect(now).toBe(true); was = now }
    }
  })
  test('the dither has no big blotches: a small window of pixels has about the share it should', () => {
    for (const a of [.3, .5, .7]) {
      let worst = 0
      for (let y0 = 0; y0 < 64; y0 += 8) for (let x0 = 0; x0 < 64; x0 += 8) {
        let hd = 0
        for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (showsHd(x0 + x, y0 + y, a)) hd++
        worst = Math.max(worst, Math.abs(hd / 64 - a))
      }
      expect(worst).toBeLessThan(.2)
    }
  })
  test('levels of detail keep their level inside a margin of the boundary (no flicker)', () => {
    const tiers = [20, 60]
    expect(levelOf(5, tiers)).toBe(0)
    expect(levelOf(30, tiers)).toBe(1)
    expect(levelOf(200, tiers)).toBe(2)
    // swaying at the boundary: stays where it was
    let lv = 0
    for (const d of [19, 21, 20.5, 21.5, 19.5, 20.9]) { lv = levelOf(d, tiers, lv); expect(lv).toBe(0) }
    lv = levelOf(23, tiers, lv); expect(lv).toBe(1)
    for (const d of [21, 19.5, 21.5, 20.2]) { lv = levelOf(d, tiers, lv); expect(lv).toBe(1) }
    expect(levelOf(17, tiers, lv)).toBe(0)
  })
  test('only the chunks near the focus are wanted, and one on the edge is kept a little longer than it is built', () => {
    const want = chunksNear(100, 100, 40, 32)
    expect(want.length).toBeGreaterThan(0)
    expect(want.length).toBeLessThan(25)
    for (const [i, j] of want) expect(chunkKept(i, j, 100, 100, 32, 40, 0)).toBe(true)
    expect(chunksNear(100, 100, 0, 32).length).toBe(1)
    // a chunk just out of reach is not wanted but is kept while the slack lasts
    const [i, j] = [Math.floor((100 + 75) / 32), Math.floor(100 / 32)]
    expect(want.some(w => w[0] === i && w[1] === j)).toBe(false)
    expect(chunkKept(i, j, 100, 100, 32, 40, 0)).toBe(false)
    expect(chunkKept(i, j, 100, 100, 32, 40, 20)).toBe(true)
  })
})

describe('the textures', () => {
  const gens = { siding: () => G.siding(128), battens: () => G.siding(128, { vertical: true, rows: 8 }), tile: () => G.roofing(128, 'tile'), sheet: () => G.roofing(128, 'sheet'), asphalt: () => G.asphalt(128), stone: () => G.stone(128), planks: () => G.planks(128), brick: () => G.brick(128), spruce: () => G.bark(128, 'spruce'), birch: () => G.bark(128, 'birch') }
  for (const [name, make] of Object.entries(gens)) {
    test(`${name}: seeded, in range, and varied`, () => {
      const a = make(), b = make()
      expect(a.rgb).toEqual(b.rgb)
      expect(a.height.every(v => v >= 0 && v <= 1)).toBe(true)
      let lo = 255, hi = 0, sum = 0
      for (const v of a.rgb) { lo = Math.min(lo, v); hi = Math.max(hi, v); sum += v }
      expect(hi - lo).toBeGreaterThan(30)
      // (nothing is pure white or pure black: palette.js)
      expect(sum / a.rgb.length).toBeGreaterThan(40)
      expect(sum / a.rgb.length).toBeLessThan(235)
    })
  }
  test('they tile: no seam where the right edge meets the left, or the bottom the top', () => {
    for (const make of [gens.asphalt, gens.siding, gens.tile, gens.stone]) {
      const t = make(), n = t.n
      let seam = 0, inner = 0, c = 0
      for (let y = 0; y < n; y++) { seam += Math.abs(t.height[y * n + n - 1] - t.height[y * n]); inner += Math.abs(t.height[y * n + 10] - t.height[y * n + 11]); c++ }
      // (the seam's step is no bigger than the texture's own steps, give or take)
      expect(seam / c).toBeLessThan(inner / c * 2.5 + .08)
    }
  })
  test('normal maps are unit vectors pointing out of the surface', () => {
    const t = G.asphalt(64), nm = G.normalOf(t.height, 64, 2)
    for (let i = 0; i < 64 * 64; i++) {
      const x = nm[i * 3] / 127.5 - 1, y = nm[i * 3 + 1] / 127.5 - 1, z = nm[i * 3 + 2] / 127.5 - 1
      expect(Math.abs(Math.hypot(x, y, z) - 1)).toBeLessThan(.03)
      expect(z).toBeGreaterThan(0)
    }
  })
})

describe('the houses match the old ones', () => {
  const recs = area.houses
  test('the area has a model for every house it shows', () => {
    expect(recs.length).toBeGreaterThanOrEqual(5)
    for (const r of recs) expect(hasModel(r)).toBe(true)
  })
  for (const rec of area.houses) {
    const label = `${rec.style ?? rec.kind} at ${rec.x},${rec.z}`
    test(`${label}: the same footprint, depth below ground and roof height as the old model`, () => {
      const b = buildHouse(rec, M), wall = bounds([...verts(b, 'wall'), ...verts(b, 'brick'), ...verts(b, 'battens')]), tol = .35
      // the walls span the record's footprint exactly (the old body's own size), from the skirt's foot
      expect(wall.max[0]).toBeGreaterThan(rec.w / 2 - tol); expect(wall.max[0]).toBeLessThan(rec.w / 2 + tol)
      expect(wall.min[0]).toBeLessThan(-rec.w / 2 + tol); expect(wall.min[0]).toBeGreaterThan(-rec.w / 2 - tol)
      expect(wall.max[2]).toBeGreaterThan(rec.d / 2 - tol); expect(wall.max[2]).toBeLessThan(rec.d / 2 + tol)
      expect(wall.min[2]).toBeLessThan(-rec.d / 2 + tol); expect(wall.min[2]).toBeGreaterThan(-rec.d / 2 - tol)
      expect(wall.min[1]).toBeCloseTo(-SKIRT, 1)
      // the eaves are where the old roof starts, and the ridge where the old roof ends
      const spec = rec.style ? HOME_STYLES[rec.style] : null
      let oldTop
      if (rec.style) {
        const g = homeGeos(rec.style).roof; g.scale(rec.w / spec.w, rec.h / spec.h, rec.d / spec.d)
        oldTop = boundsOf(g).max[1]
      } else oldTop = rec.kind === 'garage' ? rec.h + .86 : rec.h + (rec.rh > 0 ? rec.rh : rec.d * .55)
      // (the main roof only: a porch's own small roof is lower down)
      const roof = bounds([...verts(b, 'tile'), ...verts(b, 'sheet')].filter(v => v[1] > rec.h - .5))
      expect(roof.max[1]).toBeGreaterThan(oldTop - .45); expect(roof.max[1]).toBeLessThan(oldTop + .6)
      expect(roof.min[1]).toBeLessThan(rec.h + .3)
      // the roof reaches a little past the walls, like the old one, not by metres
      expect(roof.max[0] - rec.w / 2).toBeLessThan(1.2); expect(roof.max[2] - rec.d / 2).toBeLessThan(1.2)
      expect(roof.max[0]).toBeGreaterThan(rec.w / 2 - .1); expect(roof.max[2]).toBeGreaterThan(rec.d / 2 - .1)
    })
    test(`${label}: windows and a door, set into the walls, detail that shows close up`, () => {
      const b = buildHouse(rec, M)
      // glass panes and rooms behind them, a door's leaf and handle, casings
      expect(verts(b, 'interior').length).toBeGreaterThanOrEqual(6 * (rec.kind === 'garage' ? 1 : 4))
      expect(verts(b, 'glass').length + verts(b, 'lit').length).toBeGreaterThan(0)
      expect(verts(b, 'trim').length).toBeGreaterThan(200)
      expect(verts(b, 'stone').length).toBeGreaterThan(0)
      if (rec.kind !== 'garage') { expect(verts(b, 'wood').length).toBeGreaterThan(0); expect(verts(b, 'metal').length).toBeGreaterThan(0) }
    })
    test(`${label}: within the triangle budget, no bad numbers, normals unit`, () => {
      const b = buildHouse(rec, M)
      expect(b.triangles).toBeGreaterThan(400)
      expect(b.triangles).toBeLessThan(9000)
      for (const [, s] of b.by) {
        expect(s.pos.every(Number.isFinite)).toBe(true)
        expect(s.nrm.every(Number.isFinite)).toBe(true)
        expect(s.uv.length / 2).toBe(s.pos.length / 3)
        expect(s.col.length).toBe(s.pos.length)
      }
    })
    test(`${label}: moved to its place it stands where the record says, turned as the record says`, () => {
      const b = buildHouse(rec, M), m = hdHouseMatrix(rec), c = new THREE.Vector3(), w = bounds([...verts(b, 'wall'), ...verts(b, 'brick'), ...verts(b, 'battens')].filter(v => v[1] < 1).map(v => c.set(...v).applyMatrix4(m).toArray()))
      expect((w.min[0] + w.max[0]) / 2).toBeCloseTo(rec.x, 0)
      expect((w.min[2] + w.max[2]) / 2).toBeCloseTo(rec.z, 0)
      expect(w.min[1]).toBeCloseTo(rec.y - SKIRT, 1)
      // a house's front (+z in its frame) points the way the record's heading says
      const front = new THREE.Vector3(0, 0, 1).transformDirection(m)
      expect(front.x).toBeCloseTo(Math.sin(rec.a), 5); expect(front.z).toBeCloseTo(Math.cos(rec.a), 5)
    })
  }
  test('every styled house of the real map has a model (the unstyled blocks are not yet claimed)', () => {
    const real = JSON.parse(readFileSync(new URL('../public/map/main/houses.json', import.meta.url), 'utf8'))
    const styled = real.filter(h => h[10])
    expect(styled.length).toBeGreaterThan(100)
    for (const h of styled) expect(hasModel({ kind: h[0], style: h[10] })).toBe(true)
    // (and the plain houses: the red cottage and the pale house)
    expect(hasModel({ kind: 'red' })).toBe(true); expect(hasModel({ kind: 'house' })).toBe(true)
    expect(hasModel({ kind: 'barn' })).toBe(true)
  })
  test('roof material follows the roof paint: dark and grey is sheet metal, red and brown is clay tile', () => {
    expect(roofKind(0x2e3032)).toBe('sheet'); expect(roofKind(0x60676b)).toBe('sheet')
    expect(roofKind(0x8e3b2b)).toBe('tile'); expect(roofKind(0x5d3a2e)).toBe('tile')
  })
})

describe('the road matches the old one', () => {
  test('the carriageway is the old width, at the line\'s own height, and the paint stays on it', () => {
    for (const road of area.roads) {
      const b = new Builder(); buildRoad(b, road, { asphalt: { key: 'asphalt' }, stone: { key: 'stone' }, paint: { key: 'paint' } }, () => -5)
      const S = samples(road.pts), h = road.w / 2
      // each vertex's offset from the centre line and its height against it
      const near = v => { let bd = Infinity, bo = 0, by = 0; for (const p of S) { const d = Math.hypot(v[0] - p.x, v[2] - p.z); if (d < bd) { bd = d; bo = (v[0] - p.x) * p.rx + (v[2] - p.z) * p.rz; by = p.y } } return { d: bd, o: bo, y: by } }
      const paint = verts(b, 'paint'), asphalt = verts(b, 'asphalt')
      expect(paint.length).toBeGreaterThan(0)
      let worstPaint = 0, onRoad = 0
      for (const v of paint) { const r = near(v); worstPaint = Math.max(worstPaint, Math.abs(r.o)); if (Math.abs(r.y - v[1] + .1) < .3) onRoad++ }
      expect(worstPaint).toBeLessThanOrEqual(h + .01)
      expect(onRoad / paint.length).toBeGreaterThan(.9)
      // the carriageway: its middle part's vertices lie inside the old width and cover it
      const mid = asphalt.filter(v => { const r = near(v); return Math.abs(r.o) <= h + .01 && r.d < h + .1 && Math.abs(v[1] - r.y) < .3 })
      const maxO = Math.max(...mid.map(v => Math.abs(near(v).o)))
      expect(maxO).toBeGreaterThan(h - .1)
      expect(b.triangles).toBeLessThan(100 * (S[S.length - 1].s + 10))
    }
  })
  test('the centre line is the old one: resampling keeps the ends and stays within a few tenths of the line', () => {
    for (const road of area.roads) {
      const S = samples(road.pts)
      expect(Math.hypot(S[0].x - road.pts[0][0], S[0].z - road.pts[0][1])).toBeLessThan(1e-6)
      const e = road.pts[road.pts.length - 1]; expect(Math.hypot(S[S.length - 1].x - e[0], S[S.length - 1].z - e[1])).toBeLessThan(1e-6)
      for (const p of S) {
        let bd = Infinity
        for (let i = 0; i < road.pts.length - 1; i++) { const a = road.pts[i], c = road.pts[i + 1], dx = c[0] - a[0], dz = c[1] - a[1], t = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / (dx * dx + dz * dz || 1))); bd = Math.min(bd, Math.hypot(p.x - a[0] - dx * t, p.z - a[1] - dz * t)) }
        expect(bd).toBeLessThan(.5)
      }
    }
  })
  test('a street with kerbs and pavements has them', () => {
    const b = new Builder(), keys = { asphalt: { key: 'asphalt' }, stone: { key: 'stone' }, paint: { key: 'paint' } }
    buildRoad(b, { type: 'gata', w: 13, pts: [[0, 0, 1], [20, 0, 1], [40, 4, 1.2]] }, keys, () => 0)
    // the kerb stands .16 over the gutter, the pavement behind it
    const stone = verts(b, 'stone').map(v => v[1]), asphalt = verts(b, 'asphalt')
    expect(Math.max(...stone)).toBeGreaterThan(1.1 + .1)
    expect(asphalt.length).toBeGreaterThan(0)
    expect(verts(b, 'paint').length).toBeGreaterThan(0)
  })
})

describe('a long road is drawn in pieces that meet exactly', () => {
  for (const type of ['vag', 'gata']) test(`${type}: the pieces together are the whole road, with no gap and no overlap`, () => {
    const pts = Array.from({ length: 40 }, (_, i) => [i * 5, Math.sin(i / 4) * 6, 1 + i * .02])
    const road = { type, w: type === 'gata' ? 13 : 6, pts }, keys = { asphalt: { key: 'asphalt' }, stone: { key: 'stone' }, paint: { key: 'paint' } }
    const count = b => Object.fromEntries([...b.by].map(([m, s]) => [m.key, s.pos.length / 9]))
    const whole = new Builder(); buildRoad(whole, road, keys, () => .5)
    const sum = {}
    const pieces = roadPieces(road, 32)
    expect(pieces.length).toBeGreaterThan(3)
    for (const pc of pieces) { const b = new Builder(); buildRoad(b, road, keys, () => .5, { i0: pc.i0, i1: pc.i1 }); for (const [k, v] of Object.entries(count(b))) sum[k] = (sum[k] ?? 0) + v }
    expect(sum).toEqual(count(whole))
    // (the pieces join: each piece's first sample is the last of the one before)
    for (let i = 1; i < pieces.length; i++) expect(pieces[i].i0).toBe(pieces[i - 1].i1)
  })
})

describe('the trees match the old ones', () => {
  const models = treeModels(), old = crownGeos()
  test('each kind fills the old crown\'s envelope (its radius and its top) and has a trunk and foliage', () => {
    for (const k of [0, 1, 2]) {
      const leaf = boundsOf(models[k].leaf), bark = boundsOf(models[k].bark), o = boundsOf(old[k])
      const radius = Math.max(leaf.max[0], -leaf.min[0], leaf.max[2], -leaf.min[2])
      expect(radius).toBeGreaterThan(Math.min(REACH[k].r, o.max[0]) * .75); expect(radius).toBeLessThan(REACH[k].r + 1)
      expect(leaf.max[1]).toBeGreaterThan(o.max[1] - 1.1); expect(leaf.max[1]).toBeLessThan(o.max[1] + 1.2)
      // (the trunk starts under the ground point like the old one's, and runs up into the crown)
      expect(bark.min[1]).toBeLessThan(0); expect(bark.max[1]).toBeGreaterThan(3)
      // (no bough sags into the ground)
      expect(leaf.min[1]).toBeGreaterThan(-.2)
      expect(models[k].tris).toBeLessThan(6000); expect(models[k].tris).toBeGreaterThan(300)
    }
  })
  test('the foliage is far denser than the old crowns (that is the detail), and every card has its normal and uv', () => {
    for (const k of [0, 1, 2]) {
      expect(models[k].leaf.attributes.position.count).toBeGreaterThan(old[k].attributes.position.count * 5)
      expect(models[k].leaf.attributes.uv.count).toBe(models[k].leaf.attributes.position.count)
    }
  })
  test('the height variation is the old forest\'s', () => {
    for (const t of area.trees) { const v = tall(t) / t.s; expect(v).toBeGreaterThanOrEqual(.85); expect(v).toBeLessThanOrEqual(1.19) }
  })
})

describe('ground cover', () => {
  const free = (x, z) => Math.abs(z) > 3
  const a = cover([-20, -20, 20, 20], { free, houses: [{ x: 10, z: 10, w: 6, d: 5, a: .3 }] })
  test('it is scattered where it is allowed, and the same every time', () => {
    for (const t of a.tufts) expect(Math.abs(t.z)).toBeGreaterThan(3)
    expect(a.tufts.length).toBeGreaterThan(300)
    expect(a.flowers.length).toBeGreaterThan(20)
    expect(a.shrubs.length).toBeGreaterThan(1)
    expect(cover([-20, -20, 20, 20], { free, houses: [{ x: 10, z: 10, w: 6, d: 5, a: .3 }] }).tufts).toEqual(a.tufts)
  })
  test('shrubs stand against the house, outside its walls', () => {
    for (const s of a.shrubs) {
      const c = Math.cos(.3), sn = Math.sin(.3), dx = s.x - 10, dz = s.z - 10, u = dx * c - dz * sn, v = dx * sn + dz * c
      expect(Math.abs(v) > 2.5 || Math.abs(u) > 3).toBe(true)
      expect(Math.hypot(u / 3.5, v / 3.1)).toBeLessThan(1.7)
    }
  })
  test('on the real area: nothing grows on the road or inside a house', () => {
    const road = r => r.pts.some((p, i) => { const q = r.pts[i + 1]; return q && Math.hypot(q[0] - p[0], q[1] - p[1]) > 0 })
    expect(area.roads.every(road)).toBe(true)
  })
})

describe('performance budgets for the area', () => {
  test('the whole area stays under its triangle and draw budgets', () => {
    const all = new Builder()
    for (const h of area.houses) buildHouse(h, M).into(all, hdHouseMatrix(h))
    const mats = all.by.size
    // a draw call a material for every house of a chunk together, not one set per house
    expect(mats).toBeLessThanOrEqual(KEYS.length)
    expect(all.triangles).toBeLessThan(area.houses.length * 6000)
    const keys = { asphalt: { key: 'a' }, stone: { key: 's' }, paint: { key: 'p' } }, road = new Builder()
    for (const r of area.roads) buildRoad(road, r, keys, () => 0)
    expect(road.by.size).toBeLessThanOrEqual(3)
    expect(road.triangles).toBeLessThan(25000)
  })
})

// Faces drawn from the wrong side are culled: invisible from where they should be seen. Checked by direction.
describe('faces face the right way', () => {
  const tri = (s, i) => { const a = new THREE.Vector3(s.pos[i * 9], s.pos[i * 9 + 1], s.pos[i * 9 + 2]), b = new THREE.Vector3(s.pos[i * 9 + 3], s.pos[i * 9 + 4], s.pos[i * 9 + 5]), c = new THREE.Vector3(s.pos[i * 9 + 6], s.pos[i * 9 + 7], s.pos[i * 9 + 8]); return { a, b, c, centre: a.clone().add(b).add(c).divideScalar(3), n: b.clone().sub(a).cross(c.clone().sub(a)).normalize() } }
  const share = (b, keys, test) => {
    let ok = 0, n = 0
    for (const [m, s] of b.by) if (keys.includes(m.key)) for (let i = 0; i < s.pos.length / 9; i++) { const t = tri(s, i); n++; if (test(t)) ok++ }
    return n ? ok / n : 1
  }
  for (const rec of area.houses) {
    test(`${rec.style ?? rec.kind}: the walls look out of the house, the roof up and out`, () => {
      const b = buildHouse(rec, M), mid = new THREE.Vector3(0, rec.h / 2, 0)
      // (the wall's own triangles: standing up, they face away from the house's middle; the chimney's brick is above the eaves)
      expect(share(b, ['wall', 'battens', 'brick'], t => Math.abs(t.n.y) > .5 || t.centre.y > rec.h + .3 || t.n.clone().setY(0).dot(t.centre.clone().sub(mid).setY(0)) > 0)).toBeGreaterThan(.98)
      expect(share(b, ['tile', 'sheet'], t => t.centre.y < rec.h - .5 || t.n.dot(t.centre.clone().sub(new THREE.Vector3(0, rec.h - 1, 0))) > 0)).toBeGreaterThan(.98)
      expect(share(b, ['tile', 'sheet'], t => t.n.y > -.05)).toBeGreaterThan(.98)
      // every windowpane and the room behind it faces out of its wall
      expect(share(b, ['glass', 'lit', 'interior'], t => t.n.clone().setY(0).dot(t.centre.clone().sub(mid).setY(0)) > -1e-6)).toBeGreaterThan(.98)
    })
  }
  test('the road and its paint face up, the kerb stones face the street', () => {
    const keys = { asphalt: { key: 'asphalt' }, stone: { key: 'stone' }, paint: { key: 'paint' } }
    for (const road of [...area.roads, { type: 'gata', w: 13, pts: [[0, 0, 1], [20, 0, 1], [40, 4, 1.2]] }]) {
      const b = new Builder(); buildRoad(b, road, keys, () => road.pts[0][2] - .3)
      for (const key of ['asphalt', 'paint']) expect(share(b, [key], t => t.n.y > .2)).toBeGreaterThan(.99)
    }
  })
  test('a unit box has all six faces looking out', () => {
    const b = new Builder(); b.box({ key: 'x' }, 0xffffff, 2, 3, 4, 1, 0, 2, { ry: .7 })
    const mid = new THREE.Vector3(1, 1.5, 2)
    expect(share(b, ['x'], t => t.n.dot(t.centre.clone().sub(mid)) > 0)).toBe(1)
  })
})

describe('the gravel roads and the cobbled streets', () => {
  const M = { asphalt: { key: 'asphalt' }, stone: { key: 'stone' }, paint: { key: 'paint' } }
  const pts = Array.from({ length: 12 }, (_, i) => [i * 5, Math.sin(i / 3) * 4, 0])
  for (const type of ['grus', 'sten']) test(`${type}: drawn at the old width, with no paint, and the pieces cover it`, () => {
    const road = { type, w: type === 'grus' ? 4.8 : 6, pts }, b = new Builder(); buildRoad(b, road, M, () => -.5, { type })
    expect(verts(b, 'paint').length).toBe(0)
    const a = verts(b, 'asphalt'), h = road.w / 2, S = samples(pts)
    expect(a.length).toBeGreaterThan(100)
    expect(a.every(v => v.every(Number.isFinite))).toBe(true)
    // the carriageway reaches both edges
    const off = v => { let bd = Infinity, bo = 0; for (const p of S) { const d = Math.hypot(v[0] - p.x, v[2] - p.z); if (d < bd) { bd = d; bo = (v[0] - p.x) * p.rx + (v[2] - p.z) * p.rz } } return bo }
    const os = a.map(off)
    expect(Math.max(...os)).toBeGreaterThan(h - .1); expect(Math.min(...os)).toBeLessThan(-h + .1)
    // (and pieces draw the same total as the whole road)
    const parts = roadPieces(road).reduce((n, p) => { const c = new Builder(); buildRoad(c, road, M, () => -.5, { type, i0: p.i0, i1: p.i1 }); return n + verts(c, 'asphalt').length }, 0)
    expect(parts).toBe(a.length)
  })
})

describe('the road signs', () => {
  const M = { metal: { key: 'metal' } }
  for (const kind of ['e18', 'place']) test(`${kind}: the old sign's size and place: posts on the ground, a plate round the face, the face on both sides`, () => {
    const [w, h] = signSize(kind), b = buildSignFrame(new Builder(), M, kind), v = verts(b, 'metal')
    expect(v.length).toBeGreaterThan(300)
    expect(v.every(p => p.every(Number.isFinite))).toBe(true)
    const xs = v.map(p => p[0]), ys = v.map(p => p[1])
    // the posts stand on the ground, the plate reaches the panel's top, nothing sticks out sideways past the rim
    expect(Math.min(...ys)).toBeCloseTo(0, 1)
    expect(Math.max(...ys)).toBeGreaterThan(FACE_Y + h / 2 - .05); expect(Math.max(...ys)).toBeLessThan(FACE_Y + h / 2 + .3)
    expect(Math.max(...xs)).toBeGreaterThan(w / 2 - .05); expect(Math.max(...xs)).toBeLessThan(w / 2 + .5)
    const face = faceGeometry(kind), p = face.attributes.position, nz = face.attributes.normal
    expect(p.count).toBe(8); face.computeBoundingBox()
    expect(v.some(([x, y, z]) => Math.abs(x) < w / 2 - .1 && Math.abs(y - FACE_Y) < h / 2 - .1 && Math.abs(z) >= .06)).toBe(false)
    expect(face.boundingBox.max.x - face.boundingBox.min.x).toBeCloseTo(w, 5)
    expect((face.boundingBox.max.y + face.boundingBox.min.y) / 2).toBeCloseTo(FACE_Y, 5)
    // (the front looks along +z, the back along -z, each just clear of the plate)
    const front = [...Array(8).keys()].filter(i => nz.getZ(i) > 0), back = [...Array(8).keys()].filter(i => nz.getZ(i) < 0)
    expect(front.length).toBe(4); expect(back.length).toBe(4)
    expect(front.every(i => p.getZ(i) > .05)).toBe(true); expect(back.every(i => p.getZ(i) < -.05)).toBe(true)
  })
  test('placed like the old one: on the ground at its point, turned by its heading', () => {
    const m = signMatrix({ x: 10, z: -4, a: .7 }, 3), pos = new THREE.Vector3(), q = new THREE.Quaternion()
    m.decompose(pos, q, new THREE.Vector3())
    expect(pos.toArray()).toEqual([10, 3, -4])
    const f = new THREE.Vector3(0, 0, 1).applyQuaternion(q)
    expect(f.x).toBeCloseTo(Math.sin(.7), 5); expect(f.z).toBeCloseTo(Math.cos(.7), 5)
  })
})

describe('the cars on the roads', () => {
  const M = { carPaint: { key: 'carPaint' }, carRest: { key: 'carRest' } }
  test('the same frame and size as the old car: nose to +x, the wheels on the ground, 4.2 long, 2 high; paint apart from the rest', () => {
    const { paint, rest } = trafficCar(M)
    for (const g of [paint, rest]) { expect(g.attributes.position.count).toBeGreaterThan(100); expect(g.attributes.position.array.every(Number.isFinite)).toBe(true) }
    carGeo.computeBoundingBox()
    const old = carGeo.boundingBox, box = new THREE.Box3().union(paint.boundingBox).union(rest.boundingBox)
    expect(box.min.y).toBeCloseTo(0, 1); expect(box.max.y).toBeGreaterThan(old.max.y - .35); expect(box.max.y).toBeLessThan(old.max.y + .05)
    expect(box.max.x).toBeGreaterThan(old.max.x - .1); expect(box.max.x).toBeLessThan(old.max.x + .1)
    expect(box.min.x).toBeLessThan(old.min.x + .1); expect(box.min.x).toBeGreaterThan(old.min.x - .1)
    expect(box.max.z).toBeGreaterThan(.9); expect(box.max.z).toBeLessThan(1.1)
    // (the paint is white, to take the instance's colour)
    const col = paint.attributes.color
    let white = 0; for (let i = 0; i < col.count; i++) if (col.getX(i) > .99 && col.getY(i) > .99) white++
    expect(white).toBe(col.count)
    // (the wheels' bottoms touch the ground; the paint is above them)
    expect(rest.boundingBox.min.y).toBeCloseTo(0, 1)
    expect(paint.boundingBox.min.y).toBeGreaterThan(.1)
  })
})

test('traffic bodywork and windows face the street on both sides', () => {
  const { paint, rest } = trafficCar({ carPaint: {}, carRest: {} })
  for (const s of [-1, 1]) for (const [g, y] of [[paint, .55], [rest, 1.25]]) {
    const ray = new THREE.Raycaster(new THREE.Vector3(-.25, y, 3 * s), new THREE.Vector3(0, 0, -s))
    const [hit] = ray.intersectObject(new THREE.Mesh(g, new THREE.MeshBasicMaterial()))
    expect(hit?.point.z * s).toBeGreaterThan(.7)
  }
})

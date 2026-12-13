// Headless tests for Sköldvik oil refinery on the map (issue #178: src/world/refinery.js + places.js):
// checks placement on the real main data (100% industrial ground, clear of shore, roads and houses), footprint
// levelling, entrance sign alignment, houseGrid clearances, and buildRefinery's day/night/shutdown lifecycle.
import './canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import * as THREE from 'three'
import { MAPS } from '../src/world/scale.js'
import { makeGrid, unpackHeights } from '../src/world/ground.js'
import { KIND } from '../src/world/paint.js'
import { groundOf } from '../src/world/roadland.js'
import { houseList } from '../src/world/board.js'
import { houseGrid } from '../src/world/forest.js'
import { seaSdf } from '../src/world/sea.js'
import { streets } from '../src/world/roadgraph.js'
import { planRefinery, levelRefinery, signAngle, REF_PAD, REF_BLEND } from '../src/world/refinery.js'
import { buildPlaces, buildRefinery } from '../src/world/places.js'
import { SIGN_W } from '../src/assets/buildings/refinery.js'
import { rackRuns, CONTROL, WORKERS } from '../src/world/refineryplan.js'
import { NESTE_STAFF, NESTE_LOT } from '../src/world/sites.js'

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
const DIR = ROOT + 'public/map/main/'

// Minimal RGBA PNG decoder (handles filters 0..4 written by scripts/worldmap/png.js)
function decodePng(buf) {
  let off = 8, w = 0, h = 0
  const idat = []
  while (off < buf.length) {
    const len = buf.readUInt32BE(off), type = buf.toString('ascii', off + 4, off + 8)
    const data = buf.subarray(off + 8, off + 8 + len)
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4) }
    else if (type === 'IDAT') idat.push(data)
    else if (type === 'IEND') break
    off += 12 + len
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * 4, px = new Uint8Array(w * h * 4)
  const paeth = (a, b, c) => { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); return pa <= pb && pa <= pc ? a : pb <= pc ? b : c }
  for (let j = 0; j < h; j++) {
    const f = raw[j * (stride + 1)], ro = j * (stride + 1) + 1, po = j * stride
    for (let i = 0; i < stride; i++) {
      const a = i >= 4 ? px[po + i - 4] : 0, b = j ? px[po - stride + i] : 0, c = j && i >= 4 ? px[po - stride + i - 4] : 0
      const p = f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : paeth(a, b, c)
      px[po + i] = (raw[ro + i] + p) & 255
    }
  }
  return { w, h, px }
}

// Sample points around a footprint's perimeter (and centre)
function edgePts(f) {
  const out = []
  if (f.rect) {
    const [x0, z0, x1, z1] = f.rect
    out.push([(x0 + x1) / 2, (z0 + z1) / 2])
    for (let k = 0; k < 24; k++) {
      const t = (k % 6) / 6, s = (k / 6) | 0
      out.push(s === 0 ? [x0 + t * (x1 - x0), z0] : s === 1 ? [x1, z0 + t * (z1 - z0)] : s === 2 ? [x1 - t * (x1 - x0), z1] : [x0, z1 - t * (z1 - z0)])
    }
  } else {
    out.push([f.x, f.z])
    for (let k = 0; k < 24; k++) out.push([f.x + Math.cos(k / 24 * Math.PI * 2) * f.r, f.z + Math.sin(k / 24 * Math.PI * 2) * f.r])
  }
  return out
}

// Real main board data loaded once for all placement checks
const meta = JSON.parse(readFileSync(DIR + 'meta.json', 'utf8'))
const N = JSON.parse(readFileSync(DIR + meta.roads, 'utf8'))
const places = JSON.parse(readFileSync(DIR + meta.places, 'utf8'))
const houses = houseList(JSON.parse(readFileSync(DIR + meta.houses, 'utf8')))
const hbuf = meta.height.deflated ? inflateSync(readFileSync(DIR + meta.height.file)) : readFileSync(DIR + meta.height.file)
const H = meta.height
const ground0 = makeGrid(H, unpackHeights(new Int16Array(hbuf.buffer, hbuf.byteOffset, hbuf.byteLength / 2), H.w, H.d, false), .01).at
const G = meta.ground
const png = decodePng(readFileSync(DIR + G.file))
const kindAt = (x, z) => {
  const i = Math.max(0, Math.min(G.w - 1, Math.floor(x - G.x0)))
  const j = Math.max(0, Math.min(G.h - 1, Math.floor(z - G.z0)))
  return png.px[(j * G.w + i) * 4]
}
const water = (x, z) => kindAt(x, z) === KIND.sea || kindAt(x, z) === KIND.inland
const sdf = seaSdf(water, MAPS.main)
const roadList = streets(N)

const plan = planRefinery()
const lev = levelRefinery(ground0, plan)
const L = groundOf(roadList, { natural: lev.height, wet: () => 0 })
const refSign = places.game.refSign
const refSignA = signAngle(refSign, roadList)

describe('Sköldvik refinery on main', () => {
  test('every footprint, rack and staff car park sits on industrial ground, clear of shore, roads and houses', () => {
    for (const f of plan.footprints()) {
      for (const [x, z] of edgePts(f)) {
        expect(kindAt(x, z)).toBe(KIND.ind)
        expect(water(x, z)).toBe(false)
        expect(sdf(x, z)).toBeGreaterThan(15)
        expect(L.roadD(x, z)).toBeGreaterThan(4)
      }
    }
    for (const r of plan.racks) {
      for (const run of rackRuns(r.path)) {
        for (let t = 0; t <= 1; t += .1) {
          const x = run.from[0] + (run.to[0] - run.from[0]) * t
          const z = run.from[1] + (run.to[1] - run.from[1]) * t
          expect(kindAt(x, z)).toBe(KIND.ind)
          expect(sdf(x, z)).toBeGreaterThan(15)
          expect(L.roadD(x, z)).toBeGreaterThan(4)
        }
      }
    }
    const collidingHouses = houses.filter(o => plan.onRefinery(o.x, o.z, 4 + Math.max(o.w, o.d) / 2))
    expect(collidingHouses).toHaveLength(0)
  })

  test('control room sits beside the shifted Neste staff car park with its door facing it', () => {
    expect(NESTE_STAFF).toEqual([236, 513])
    const [cx, cz] = plan.staff
    // Control room is 15 units east of the staff lot, door facing west (-x)
    expect(plan.control.x - cx).toBe(CONTROL.x - NESTE_STAFF[0])
    expect(plan.control.z - cz).toBe(CONTROL.z - NESTE_STAFF[1])
    const fx = Math.sin(plan.control.a), fz = Math.cos(plan.control.a)
    expect(fx * (cx - plan.control.x) + fz * (cz - plan.control.z)).toBeGreaterThan(0)
    // Staff lot corners match NESTE_LOT offsets
    expect(plan.staffRect).toEqual([cx + NESTE_LOT[0], cz + NESTE_LOT[2], cx + NESTE_LOT[1], cz + NESTE_LOT[3]])
  })

  test('levelRefinery flattens all footprints and racks while leaving roads and shore untouched', () => {
    expect(lev.refH).toBeGreaterThanOrEqual(1.5)
    for (const f of plan.footprints()) {
      for (const [x, z] of edgePts(f)) {
        expect(Math.abs(lev.height(x, z) - lev.refH)).toBeLessThan(1e-6)
        expect(Math.abs(L.height(x, z) - lev.refH)).toBeLessThan(1e-6)
      }
    }
    for (const r of plan.racks) {
      for (const [x, z] of r.path) expect(Math.abs(lev.height(x, z) - lev.refH)).toBeLessThan(1e-6)
    }
    // Far outside REF_PAD + REF_BLEND (Hamnvägen, Nestevägen, harbour shore), natural height is untouched
    for (const [x, z] of [[648, 1461], [850, 1540], [1005, 1545], [500, 500]]) {
      expect(lev.height(x, z)).toBe(ground0(x, z))
    }
    // Smooth blend between REF_PAD and REF_PAD + REF_BLEND stays between refH and ground0
    const [x0, , , z1] = plan.box
    const mx = x0 - (REF_PAD + REF_BLEND / 2), mz = z1 - 15
    const hNat = ground0(mx, mz), hLev = lev.height(mx, mz)
    expect(hLev).toBeGreaterThanOrEqual(Math.min(hNat, lev.refH) - 1e-6)
    expect(hLev).toBeLessThanOrEqual(Math.max(hNat, lev.refH) + 1e-6)
  })

  test('all 16 refinery workers are shifted intact and ground workers stand on the flat pad', () => {
    const spots = plan.workers(L.height)
    expect(spots).toHaveLength(WORKERS.length)
    for (const s of spots) {
      expect(s.x).toBeGreaterThan(MAPS.main.x0)
      expect(s.x).toBeLessThan(MAPS.main.x1)
      expect(s.z).toBeGreaterThan(MAPS.main.z0)
      expect(s.z).toBeLessThan(MAPS.main.z1)
      expect(s.y).toBeGreaterThanOrEqual(lev.refH - 1e-6)
      if (s.on === 'ground') expect(Math.abs(s.y - lev.refH)).toBeLessThan(1e-6)
    }
  })

  test('entrance sign stands clear of Nestevägen with its posts behind it, invariant to road direction', () => {
    const ux = Math.cos(refSignA), uz = -Math.sin(refSignA)
    for (let u = -SIGN_W / 2; u <= SIGN_W / 2; u += 1) {
      const x = refSign[0] + u * ux, z = refSign[1] + u * uz
      expect(water(x, z)).toBe(false)
      expect(L.roadD(x, z)).toBeGreaterThan(4)
    }
    const px = refSign[0] + Math.sin(refSignA) * -.35, pz = refSign[1] + Math.cos(refSignA) * -.35
    expect(L.roadD(px, pz)).toBeGreaterThan(L.roadD(refSign[0], refSign[1]))
    // Reversing a straight N-S road's polyline still yields the same facing direction (front towards road)
    const a1 = signAngle([10, 0], [{ line: [[0, -20], [0, 20]] }])
    const a2 = signAngle([10, 0], [{ line: [[0, 20], [0, -20]] }])
    expect(Math.sin(a1)).toBeCloseTo(Math.sin(a2), 6)
    expect(Math.cos(a1)).toBeCloseTo(Math.cos(a2), 6)
    // Sign front (+z local = (sin a, cos a)) points towards x = 0 (-x direction)
    expect(Math.sin(a1)).toBeLessThan(0)
  })

  test('clearances block trees/roads inside every refinery feature and sign without encroaching on Nestevägen', () => {
    const hg = houseGrid(plan.clearances(refSign, refSignA))
    for (const t of plan.tanks) expect(hg.free(t.x, t.z, 0)).toBe(false)
    for (const s of plan.spheres) expect(hg.free(s.x, s.z, 0)).toBe(false)
    expect(hg.free(plan.process[0], plan.process[1], 0)).toBe(false)
    expect(hg.free(plan.control.x, plan.control.z, 0)).toBe(false)
    expect(hg.free(plan.staff[0], plan.staff[1], 0)).toBe(false)
    expect(hg.free(plan.flare[0], plan.flare[1], 0)).toBe(false)
    for (const [x, z] of plan.stacks) expect(hg.free(x, z, 0)).toBe(false)
    for (const r of plan.racks) {
      const mid = [(r.path[0][0] + r.path[1][0]) / 2, (r.path[0][1] + r.path[1][1]) / 2]
      expect(hg.free(mid[0], mid[1], 0)).toBe(false)
    }
    // Sign ends blocked, but Nestevägen itself remains free
    const ux = Math.cos(refSignA), uz = -Math.sin(refSignA)
    for (const u of [-8, 0, 8]) expect(hg.free(refSign[0] + u * ux, refSign[1] + u * uz, 0)).toBe(false)
    expect(hg.free(647.5, 1461.6, 0)).toBe(true)
    expect(hg.free(500, 500, 0)).toBe(true)
  })
})

describe('buildPlaces and buildRefinery', () => {
  test('buildPlaces includes Borgå torg alongside the cathedral and Kungsporten without the placeholder refinery', () => {
    const scene = new THREE.Scene()
    const g = buildPlaces(scene, places, L.height)
    expect(g.name).toBe('places')
    expect(g.children).toHaveLength(3)
    expect(g.getObjectByName('Borgå torg')).toBe(g.marketObj)
    g.updateMatrixWorld()
    const above = g.marketObj.position.clone().add(new THREE.Vector3(0, 20, 0))
    const ray = new THREE.Raycaster(above, new THREE.Vector3(0, -1, 0))
    expect(ray.intersectObject(g.marketObj).length).toBeGreaterThan(0)
  })

  test('buildRefinery builds all structures, emitters, and updates day / night / GEM-1 shutdown / reduced motion', () => {
    const scene = new THREE.Scene()
    const emitters = []
    const emit = { add: cfg => { const e = { on: true, ...cfg }; emitters.push(e); return e } }
    const ref = buildRefinery(scene, plan, L.height, emit, { sign: { at: refSign, a: refSignA } })
    expect(ref.group.name).toBe('refinery')
    expect(scene.children).toContain(ref.group)
    // Emitters: flareSmoke, sparks, main stack smoke, heater stack smoke
    expect(emitters).toHaveLength(4)
    expect(ref.smokes).toHaveLength(2)
    expect(ref.glow.isPointLight).toBe(true)

    // Day: workers out, flare flame hidden, glow 0, flare smokes, no sparks, stacks smoke
    ref.update(10, 0, false, false)
    expect(ref.crew.visible).toBe(true)
    expect(ref.fire.group.visible).toBe(false)
    expect(ref.glow.intensity).toBe(0)
    expect(ref.flareSmoke.on).toBe(true)
    expect(ref.sparks.on).toBe(false)
    expect(ref.smokes.every(s => s.on)).toBe(true)

    // Night: workers home, flare flame lit, glow positive, sparks flying, stacks still smoke
    ref.update(10, 1, false, false)
    expect(ref.crew.visible).toBe(false)
    expect(ref.fire.group.visible).toBe(true)
    expect(ref.glow.intensity).toBeGreaterThan(0)
    expect(ref.flareSmoke.on).toBe(true)
    expect(ref.sparks.on).toBe(true)
    expect(ref.sparks.rate).toBeGreaterThan(0)
    expect(ref.smokes.every(s => s.on)).toBe(true)

    // Reduced motion at night: flame visible but frozen across timestamps
    ref.update(5, 1, false, true)
    const g1 = ref.glow.intensity
    ref.update(50, 1, false, true)
    expect(ref.fire.group.visible).toBe(true)
    expect(ref.glow.intensity).toBe(g1)

    // GEM-1 shutdown (stage >= 3): workers home, flame off, glow 0, all smoke & sparks off
    ref.update(20, 1, true, false)
    expect(ref.crew.visible).toBe(false)
    expect(ref.fire.group.visible).toBe(false)
    expect(ref.glow.intensity).toBe(0)
    expect(ref.flareSmoke.on).toBe(false)
    expect(ref.sparks.on).toBe(false)
    expect(ref.smokes.every(s => !s.on)).toBe(true)
  })
})

// Snäckviken's snow globe (issue #222): where it stands on the real map, what keeps off it, and that everything inside
// stays under the glass and clear of each other, the falling snow too.
import '../scripts/lib/canvas-stub.js'
import { describe, test, expect, beforeAll, afterAll } from 'bun:test'
import * as THREE from 'three/webgpu'
import { mainMap, mainSea, restoreMap, S } from '../scripts/lib/mainmap.js'
import {
  GLOBE, GLOBE_AT, FLOOR_R, FLAKE_R, POND, MOOSE, HUNTERS, XMAS, LAAVU, FIRE, TRACKS,
  glassR, edgeR, groundIn, plantGlobe, globeKeepOut, flakeSeeds, flakeColumn, along, emberLight,
} from '../src/world/globeplan.js'
import { HUMAN_H } from '../src/assets/people/person.js'
import { buildSnowGlobe } from '../src/world/snowglobe.js'
import { loft } from '../src/assets/nature/moose.js'
import { mooseSign, mooseOutline, SIGN_TOP } from '../src/assets/buildings/mooseSign.js'
import { snowify, buildWinter } from '../src/world/winter.js'
import { standardMat } from '../src/world/material.js'
import { houseGrid, plantChunk, ALPHA_FOREST } from '../src/world/forest.js'
import { CHUNK } from '../src/world/lod.js'
import { buildBoats } from '../src/world/nature.js'
import { oldAt } from '../src/world/land.js'
import { houseList } from '../src/world/board.js'
import { readFileSync } from 'node:fs'

const asSites = (x, z) => globeKeepOut(x, z).map(([x, z, r]) => ({ x, z, w: r * 1.42, d: r * 1.42 }))

describe('on the map', () => {
  let M, at
  beforeAll(() => { M = mainMap(); at = oldAt(...GLOBE_AT) })
  afterAll(restoreMap)

  test('it stands in the bay, off the road and the houses, its foot reaching the bottom', () => {
    let land = 0, n = 0
    for (let a = 0; a < 6.28; a += .1) for (let r = 0; r <= GLOBE.BASE; r += 2) {
      const x = at[0] + Math.cos(a) * r, z = at[1] + Math.sin(a) * r, h = M.natural(x, z)
      expect(M.L.roadD(x, z)).toBeGreaterThan(4)
      // (the shore never reaches the plaque, nor the sea bed under the foot)
      expect(h).toBeLessThan(3)
      expect(h).toBeGreaterThan(-GLOBE.DEEP)
      land += h > 0; n++
    }
    expect(land / n).toBeLessThan(.08)
    const houses = houseList(JSON.parse(readFileSync(`public/map/main/${M.meta.houses}`, 'utf8')))
    for (const h of houses) expect(Math.hypot(h.x - at[0], h.z - at[1]) - Math.hypot(h.w, h.d) / 2).toBeGreaterThan(GLOBE.BASE)
  })
  test('no tree is planted on it', () => {
    const houses = houseGrid(asSites(...at)), rect = S
    const ci = Math.floor(at[0] / CHUNK), cj = Math.floor(at[1] / CHUNK)
    let trees = 0
    for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) for (const t of plantChunk(i, j, { kindAt: () => ALPHA_FOREST, roadD: () => 99, water: () => false, houses, rect })) {
      trees++
      expect(Math.hypot(t.x - at[0], t.z - at[1])).toBeGreaterThan(GLOBE.BASE)
    }
    expect(trees).toBeGreaterThan(100)
  })
  test('no boat sails through it', () => {
    const { L } = mainSea(M), sites = houseGrid(asSites(...at)), scene = new THREE.Scene()
    const boats = buildBoats({ sdf: L.sdf, nearSite: (x, z, pad) => !sites.free(x, z, pad) }, scene, { z0: oldAt(0, 200)[1], n: 16 })
    expect(boats.objects.length).toBeGreaterThan(5)
    for (let t = 0; t < 260; t += 2) {
      boats(t)
      for (const b of boats.objects) expect(Math.hypot(b.position.x - at[0], b.position.z - at[1])).toBeGreaterThan(GLOBE.BASE)
    }
  })
})

describe('the plan', () => {
  test('the keep-out circles cover the foot, each small enough for the grid that looks them up', () => {
    const C = globeKeepOut(0, 0)
    for (const [, , r] of C) expect(r).toBeLessThanOrEqual(12)
    for (let a = 0; a < 6.28; a += .05) for (let d = 0; d <= GLOBE.BASE + 1; d += 1) expect(C.some(([x, z, r]) => Math.hypot(Math.cos(a) * d - x, Math.sin(a) * d - z) <= r)).toBe(true)
  })
  test('the ground reaches the glass all the way round, and the pond is flat', () => {
    for (let a = 0; a < 6.28; a += .1) {
      const r = edgeR(a), y = GLOBE.FLOOR + groundIn(Math.cos(a) * r, Math.sin(a) * r)
      expect(Math.hypot(r, y - GLOBE.CY)).toBeCloseTo(GLOBE.R, 2)
      expect(r).toBeGreaterThanOrEqual(FLOOR_R)
    }
    expect(groundIn(POND.x, POND.z)).toBeCloseTo(groundIn(POND.x + POND.rx * .7, POND.z), 5)
    expect(groundIn(0, -12)).toBeGreaterThan(3)
  })
  test('a forest of all three kinds, the same every time, under the glass and off the figures', () => {
    const T = plantGlobe()
    expect(T).toEqual(plantGlobe())
    expect(T.length).toBeGreaterThan(22)
    expect(new Set(T.map(t => t.kind)).size).toBe(3)
    for (const t of T) {
      const d = Math.hypot(t.x, t.z), top = GLOBE.FLOOR + groundIn(t.x, t.z) + t.h * 1.06
      expect(d).toBeLessThan(glassR(top))
      for (const o of [...HUNTERS, MOOSE, FIRE]) expect(Math.hypot(o.x - t.x, o.z - t.z)).toBeGreaterThan(t.r + .5)
      // (none stands between the camera's side and the moose)
      expect(t.z > 1.5 && Math.abs(t.x) < 9.5).toBe(false)
      // (no taller than the map's own trees: tree.js crowns about 8.5 high, forest.js at most 1.3 times that)
      expect(t.h).toBeLessThan(8.5 * 1.31)
    }
  })
  test('the hunters look away from the moose, whose tracks they follow right round to its tail', () => {
    for (const h of HUNTERS) {
      const to = [MOOSE.x - h.x, MOOSE.z - h.z], l = Math.hypot(...to)
      expect((Math.sin(h.a) * to[0] + Math.cos(h.a) * to[1]) / l).toBeLessThan(-.5)
    }
    const first = TRACKS[0], last = TRACKS.at(-1)
    expect(Math.min(...HUNTERS.map(h => Math.hypot(first[0] - h.x, first[1] - h.z)))).toBeLessThan(3)
    expect(last[0]).toBeLessThan(MOOSE.x - 1)
    for (const p of along(TRACKS, 1)) {
      expect(Math.hypot(p.x, p.z)).toBeLessThan(FLOOR_R - .5)
      expect(Math.hypot((p.x - POND.x) / POND.rx, (p.z - POND.z) / POND.rz)).toBeGreaterThan(1)
    }
    for (const o of [XMAS, LAAVU]) expect(Math.hypot(o.x - MOOSE.x, o.z - MOOSE.z)).toBeGreaterThan(6)
  })
  test('the flakes fill the glass evenly and never leave it, all the way down', () => {
    const n = 1100, s = flakeSeeds(n)
    expect(s.length).toBe(n * 3)
    let low = 0
    for (let i = 0; i < n; i++) {
      const [x, k, z] = s.slice(i * 3, i * 3 + 3), d = Math.hypot(x, z), [lo, hi] = flakeColumn(d)
      expect(k).toBeGreaterThanOrEqual(0); expect(k).toBeLessThanOrEqual(1)
      expect(lo).toBeGreaterThanOrEqual(GLOBE.FLOOR)
      for (const y of [lo, (lo + hi) / 2, hi]) expect(Math.hypot(d, y - GLOBE.CY)).toBeLessThanOrEqual(FLAKE_R + 1e-3)
      low += lo + k * (hi - lo) < GLOBE.CY
    }
    expect(low / n).toBeGreaterThan(.3); expect(low / n).toBeLessThan(.5)
  })
})

describe('the embers', () => {
  test('their light stays calm: never far from its middle strength or the fire, and never jumping', () => {
    let was = emberLight(0), lo = 9, hi = 0
    for (let t = 1 / 60; t < 120; t += 1 / 60) {
      const e = emberLight(t)
      expect(Math.abs(e.k - was.k)).toBeLessThan(.01)
      expect(Math.hypot(e.dx, e.dz)).toBeLessThan(.35)
      lo = Math.min(lo, e.k); hi = Math.max(hi, e.k); was = e
    }
    // (but it does dance)
    expect(lo).toBeGreaterThan(.75); expect(hi).toBeLessThan(1.25); expect(hi - lo).toBeGreaterThan(.2)
  })
})

describe('the moose sign', () => {
  test('a whole plate of the real sign\'s size on its post, the moose inside the yellow field, walking left', () => {
    const b = new THREE.Box3()
    for (const g of mooseSign()) { g.computeBoundingBox(); b.union(g.boundingBox) }
    expect(b.max.x - b.min.x).toBeCloseTo(.85, 1)
    expect(b.max.y).toBeGreaterThan(SIGN_TOP - .01); expect(b.max.y).toBeLessThan(SIGN_TOP + .05)
    const M = mooseOutline()
    expect(M.length).toBeGreaterThan(100)
    // (the field: 221 down, its sides at 60 degrees from its top)
    for (const [x, y] of M) { expect(y).toBeLessThan(221); expect(Math.abs(x - 425.4)).toBeLessThan((y + 333.4) / Math.sqrt(3)) }
    // the antlers, its highest part, are in its front half: the left
    const top = M.reduce((a, p) => p[1] < a[1] ? p : a)
    const xs = M.map(p => p[0])
    expect(top[0]).toBeLessThan((Math.min(...xs) + Math.max(...xs)) / 2)
  })
})

describe('the model', () => {
  const build = opts => buildSnowGlobe(new THREE.Scene(), [100, 200], opts)

  test('its snow, glass and fire aren\'t drawn where the map isn\'t open yet: they would shine in the black', () => {
    const globe = build(), glass = globe.group.getObjectByName('glass')
    globe.update(.1, { dark: true }); expect(glass.visible).toBe(false)
    globe.update(.1); expect(glass.visible).toBe(true)
  })
  test('everything but the foot is inside the glass', () => {
    const { group } = build(), v = new THREE.Vector3(), c = new THREE.Vector3(100, GLOBE.CY, 200)
    group.updateMatrixWorld(true)
    const inside = [], glass = group.getObjectByName('glass')
    group.traverse(o => { if (o.isMesh && o.material.userData.noSnow && o.geometry.attributes.color && !glass.children.includes(o)) inside.push(o) })
    let n = 0
    for (const m of inside) {
      const P = m.geometry.attributes.position
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld)
        // (the garland's lights, in the same mesh as the Christmas tree's, sit outside on the neck)
        if (v.y < GLOBE.FLOOR + .8 && Math.hypot(v.x - 100, v.z - 200) > 16) continue
        // (a tree's foot and the laavu's reach down under the snow)
        if (v.y > GLOBE.FLOOR) { expect(v.distanceTo(c)).toBeLessThan(GLOBE.R); n++ }
      }
    }
    expect(n).toBeGreaterThan(10000)
  }, 20000)
  test('the hunters are as tall as everyone on the map, the moose towers over them, and all stand on the snow', () => {
    const { moose, hunters } = build().group.userData
    const box = o => new THREE.Box3().setFromObject(o)
    const M = box(moose), [A, B] = hunters.map(box)
    for (const h of hunters) { h.rotation.set(0, 0, 0); h.updateMatrixWorld(true); const b = box(h); expect(b.max.y - b.min.y).toBeGreaterThan(HUMAN_H * .97); expect(b.max.y - b.min.y).toBeLessThan(HUMAN_H * 1.13) }
    for (const h of [A, B]) { expect(M.max.y - M.min.y).toBeGreaterThan((h.max.y - h.min.y) * 1.2); expect(M.intersectsBox(h)).toBe(false) }
    for (const b of [M, A, B]) { expect(b.min.y).toBeGreaterThan(GLOBE.FLOOR - .1); expect(b.min.y).toBeLessThan(GLOBE.FLOOR + 1) }
    expect(hunters.length).toBe(2)
  })
  test('only the snow and the embers move: nothing else is posed anew, and all of it hangs still with reduced motion', () => {
    for (const reduce of [false, true]) {
      const g = build({ reduce }), pose = () => { const l = []; g.group.updateMatrixWorld(true); g.group.traverse(o => l.push(...o.matrixWorld.elements)); return l }
      g.update(1, {})
      const was = pose(), t = g.time
      g.update(3, {})
      expect(pose()).toEqual(was)
      expect(g.time > t).toBe(!reduce)
      expect(g.group.getObjectByName('sparks').visible).toBe(!reduce)
    }
  })
  test('low quality has fewer flakes, live', () => {
    const g = build({ quality: 'low' }), s = g.group.getObjectByName('glass').children.find(o => o.isSprite && o.material.isPointsNodeMaterial), low = s.count
    g.setQuality('high')
    expect(s.count).toBeGreaterThan(low)
  })
  test('the season stops at the glass: snow outside lands on the foot only', () => {
    const { group } = build()
    group.traverse(o => { if (o.material) snowify(o.material) })
    const snowy = new Set(); group.traverse(o => { if (o.material?.userData.snow) snowy.add(o.material) })
    expect(snowy.size).toBe(3) // the wood, the brass and the garland
  })
  test('in summer winter.js draws nothing', () => {
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera()
    const w = buildWinter(scene, { water: new THREE.Mesh(new THREE.PlaneGeometry(), standardMat()), boats: [], quality: 'high', reduce: false })
    w.update(.1, cam, 100, 500, 0)
    expect(scene.children.filter(o => o.visible).length).toBe(0)
  })
})

describe('pointing at it', () => {
  // as the world picks (index.js pick): a ray from the camera through the pointer, at the globe and all in it
  const pickAt = (ndcX, ndcY) => {
    const scene = new THREE.Scene(), globe = buildSnowGlobe(scene, [0, 0])
    const camera = new THREE.PerspectiveCamera(36, 16 / 9, .5, 20000)
    camera.position.set(0, 300, 400); camera.lookAt(0, 0, 0); camera.updateMatrixWorld()
    scene.updateMatrixWorld()
    const ray = new THREE.Raycaster()
    ray.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera)
    return ray.intersectObjects([globe.group], true)
  }

  test('the pointer on the globe finds it, anywhere else on the screen it does not', () => {
    expect(pickAt(0, 0).length).toBeGreaterThan(0)
    for (const [x, y] of [[.5, 0], [-.6, .4], [.2, -.7], [0, .6]]) expect(pickAt(x, y)).toEqual([])
  })
})

test('the moose is not inside out: the sides of its body face out', () => {
  const p = loft([[-1, 0, .5, .4], [0, 0, .6, .5], [1, 0, .4, .3]]).attributes.position, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3()
  for (let k = 0; k < p.count; k += 3) {
    a.fromBufferAttribute(p, k); b.fromBufferAttribute(p, k + 1); c.fromBufferAttribute(p, k + 2)
    const middle = a.clone().add(b).add(c)
    expect(b.sub(a).cross(c.sub(a)).dot(middle)).toBeGreaterThan(0)
  }
})

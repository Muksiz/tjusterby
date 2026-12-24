// The starting home's rooms, garden and baked light (issue #425)
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import * as THREE from 'three/webgpu'
import { HOME_FIRES, HOME_LAMPS, LIGHT_BYTES, LIGHT_COUNT, LIGHT_GRID, LIGHT_SIZE, packLight, probeAt, toGrid, unpackLight } from '../src/world/home/homelight.js'
import { chunks, join, leaf, piece, roofOver, slab, underRoof, within } from '../src/assets/home/pieces.js'
import { createSurfaces } from '../src/assets/home/surfaces.js'
import { buildHomeArchitecture } from '../src/assets/home/architecture.js'
import { buildHomeInterior } from '../src/assets/home/interior.js'
import { buildHomeBackyard, lawnAt } from '../src/assets/home/backyard.js'
import { HOME_LAYOUT } from '../src/world/home/homeplan.js'

const S = createSurfaces({ size: 16 })
const places = { arch: buildHomeArchitecture(S), interior: buildHomeInterior(S), yard: buildHomeBackyard(S) }
const v = new THREE.Vector3()
function corners(root, visit) {
  root.updateMatrixWorld(true)
  root.traverse(o => {
    const P = o.isMesh && !o.geometry.isInstancedBufferGeometry && o.geometry.attributes.position
    if (P) for (let i = 0; i < P.count; i++) visit(v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld), o)
  })
}

describe('the light baked into the home', () => {
  test('packing the probes and unpacking them gives back every byte', () => {
    const raw = Uint8Array.from({ length: LIGHT_COUNT * LIGHT_BYTES }, (_, i) => i * 7919 >>> 3 & 255), { sky, lamps, fire } = unpackLight(packLight(raw))
    for (const i of [0, 1, 777, LIGHT_COUNT - 1]) {
      for (let c = 0; c < 4; c++) { expect(sky[i * 4 + c]).toBe(raw[i * LIGHT_BYTES + c]); expect(lamps[i * 4 + c]).toBe(raw[i * LIGHT_BYTES + 4 + c]) }
      expect(fire[i]).toBe(raw[i * LIGHT_BYTES + 8])
    }
    expect(() => unpackLight(new Uint8Array(12))).toThrow()
  })
  test('a probe stands where the shader looks for it', () => {
    for (const k of ['x', 'y', 'z']) for (let i = 0; i < LIGHT_SIZE['xyz'.indexOf(k)]; i++) expect(toGrid(LIGHT_GRID[k], probeAt(LIGHT_GRID[k], i))).toBeCloseTo(i + .5, 5)
  })
  test('the file fits its grid: daylight in the garden and under the skylights, lamplight and fire where they burn', () => {
    const { sky, lamps, fire } = unpackLight(new Uint8Array(inflateSync(readFileSync(new URL('../public/home/light.bin', import.meta.url)))))
    const at = (x, y, z) => { const [i, j, k] = [[x, 'x'], [y, 'y'], [z, 'z']].map(([p, a]) => Math.min(LIGHT_SIZE['xyz'.indexOf(a)] - 1, Math.floor(toGrid(LIGHT_GRID[a], p)))), n = (k * LIGHT_SIZE[1] + j) * LIGHT_SIZE[0] + i; return { sky: sky[n * 4 + 3], lamps: lamps[n * 4 + 3], fire: fire[n] } }
    const lawn = at(-8, 1, 0), table = at(-2.8, 1.3, 1.5), bath = at(-2.6, 1.2, -2.6), sauna = at(-2.8, 1.5, -4.4)
    expect(lawn.sky).toBeGreaterThan(table.sky)
    expect(table.sky).toBeGreaterThan(bath.sky)
    expect(table.lamps).toBeGreaterThan(lawn.lamps)
    expect(sauna.fire).toBeGreaterThan(table.fire + 80)
  })
  test('every lamp and fire stands in the open, inside the grid', () => {
    for (const [x, y, z] of [...HOME_LAMPS, ...HOME_FIRES]) {
      for (const [p, a] of [[x, 'x'], [y, 'y'], [z, 'z']]) { expect(p).toBeGreaterThan(LIGHT_GRID[a][0][0]); expect(p).toBeLessThan(LIGHT_GRID[a].at(-1)[1]) }
      if (Math.abs(x) < HOME_LAYOUT.house.x1 && Math.abs(z) < HOME_LAYOUT.house.z1) expect(y).toBeLessThan(roofOver(x))
    }
  })
})

describe('the modelling kit', () => {
  test('sharing corners and cutting a mesh into chunks keeps every triangle where it was', () => {
    const geo = join([[-10, 2], [2, 2], [6, -6]].map(([x, z]) => piece(slab(1, 2, 1), 0xffffff, { x, z }, 'wood'))), parts = chunks(geo, 4)
    expect(parts.length).toBe(3)
    expect(parts.reduce((n, g) => n + g.index.count, 0)).toBe(geo.attributes.position.count)
    const sum = (list, pos) => { let s = 0; for (let i = 0; i < list; i++) { const [x, y, z] = pos(i); s += x * 3 + y * 5 + z * 7 } return s }
    const P = geo.attributes.position, before = sum(P.count, i => [P.getX(i), P.getY(i), P.getZ(i)])
    const after = parts.reduce((s, g) => { const Q = g.attributes.position, [a, , c] = g.userData.at; return s + sum(g.index.count, i => { const j = g.index.getX(i); return [Q.getX(j) + a, Q.getY(j), Q.getZ(j) + c] }) }, 0)
    expect(after).toBeCloseTo(before, 2)
    expect(parts.reduce((n, g) => n + g.attributes.position.count, 0)).toBeLessThan(P.count)
  })
  test('chunks too far off are left out, near ones kept', () => {
    const at = x => ({ position: { x, z: 0 }, geometry: { boundingSphere: { radius: 1 } }, visible: true }), group = { userData: { far: 10 }, children: [at(2), at(30)] }
    within(group, { x: 0, z: 0 })
    expect(group.children.map(m => m.visible)).toEqual([true, false])
  })
  test('a post through the roof ends in it', () => {
    const cut = underRoof(slab(.2, 12, .2).translate(-2, 0, 0)).attributes.position
    let top = 0
    for (let i = 0; i < cut.count; i++) { expect(cut.getY(i)).toBeLessThan(roofOver(cut.getX(i))); top = Math.max(top, cut.getY(i)) }
    expect(top).toBeGreaterThan(roofOver(-2) - .6)
  })
  test('no leaf of any shape has a corner or a normal that is not a number', () => {
    for (const shape of ['oval', 'lance', 'heart', 'fiddle', 'blade']) for (const cuts of [0, 7]) {
      const { position, normal } = leaf(shape, .3, .2, { cuts }).attributes
      for (const a of [position, normal]) expect(a.array.every(Number.isFinite)).toBe(true)
    }
  })
})

describe('the rooms and the garden', () => {
  test('every mesh is made of finite corners', () => {
    let bad = 0
    for (const p of Object.values(places)) corners(p.group, ({ x, y, z }) => { if (!Number.isFinite(x + y + z)) bad++ })
    expect(bad).toBe(0)
  })
  test('nothing in the rooms shows through the roof', () => {
    const out = new Set(), look = (p, o) => { if (p.y > roofOver(p.x) + .01) out.add(o.name || o.parent.name) }
    corners(places.interior.group, look)
    corners(places.arch.group.getObjectByName('home-rooms'), look)
    // the windows' frames and panes: none of them past the roof's upper side
    for (const n of ['home-shell', 'home-glass']) { const o = places.arch.group.getObjectByName(n); corners(o, (p, m) => { if (Math.abs(p.x) < 2.6 && p.y > 3 && p.y < 5 && Math.abs(Math.abs(p.z) - 5.7) < .25 && p.y > roofOver(p.x) + .01) out.add(m.name) }) }
    expect([...out]).toEqual([])
  })
  test("round the bathroom's door no two faces lie in one plane, and the floor reaches the wall", () => {
    const rooms = places.arch.group.getObjectByName('home-rooms'), { bathroom, house } = HOME_LAYOUT, ray = new THREE.Raycaster()
    places.arch.group.updateMatrixWorld(true)
    // how far off what is seen from a point that way is, nearest first
    const seen = (from, way) => { ray.set(new THREE.Vector3(...from), new THREE.Vector3(...way)); return ray.intersectObject(rooms, true).map(h => h.distance) }
    const wall = bathroom.x1 - .07, bad = []
    // up at the frame's top piece, all over its underside: nothing in it at the same height
    for (let z = -2.68; z < -1.8; z += .083) for (const dx of [-.043, -.01, .037]) {
      const [a, b = Infinity] = seen([wall + dx, house.floorY + 1.5, z], [0, 1, 0])
      if (Math.abs(a - .6) > .012 || b - a < .005) bad.push(`top ${z.toFixed(2)}: ${a}, ${b}`)
    }
    // at the wall by the corner, from the living room: flat all the way out, nothing of the wall across it or its tiles
    const flat = new Set()
    for (let x = -1.6; x < -1.38; x += .0113) flat.add(seen([x, house.floorY + 1.4, -1], [0, 0, -1])[0].toFixed(3))
    if (flat.size > 1) bad.push(`corner ${[...flat]}`)
    // down along the wall's foot: boards, not the dark under them
    for (let z = -2.9; z > -5.4; z -= .21) for (const x of [-1.33, -1.3, -1.27]) {
      const d = seen([x, house.floorY + .3, z], [0, -1, 0])[0] ?? Infinity
      if (d > .31) bad.push(`floor ${x},${z.toFixed(2)}: ${d}`)
    }
    expect(bad).toEqual([])
  })
  test('grass grows on the lawn, not on the paths, in the beds or under the houses', () => {
    expect(lawnAt(-8, 0)).toBe(1)
    const { beds, garage, greenhouse } = HOME_LAYOUT
    for (const [x, z] of [[0, 0], [0, -7], [-1.9, -10.8], [beds[0].x, beds[0].z], [(garage.x0 + garage.x1) / 2, 2], [greenhouse.x0 + 1, greenhouse.z0 + 1], [9, 9], [HOME_LAYOUT.spa.tub.x, HOME_LAYOUT.spa.tub.z], [.05, -13.1]]) expect(lawnAt(x, z)).toBe(0)
  })
  test('the leaves and the crops go with the winter, blossom comes in spring and litter in autumn', () => {
    const { group, update } = places.yard, seen = climate => { update(1, { night: 0, winter: 0, autumn: 0, spring: 0, rain: 0, snow: 0, wet: 0, lamps: 0, ...climate }); return Object.fromEntries(['leaves', 'crops', 'blossom', 'litter', 'fruit'].map(k => [k, group.getObjectByName('yard-' + k).visible])) }
    expect(seen({})).toEqual({ leaves: true, crops: true, blossom: false, litter: false, fruit: true })
    expect(seen({ spring: 1 })).toMatchObject({ blossom: true, fruit: false })
    expect(seen({ autumn: 1 })).toMatchObject({ litter: true, leaves: true })
    expect(seen({ winter: 1 })).toMatchObject({ leaves: false, crops: false, litter: false })
  })
})

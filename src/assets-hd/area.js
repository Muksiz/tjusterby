// One small area of the real map, drawn twice: with the old assets (the game's own code: its houses, trees and road
// textures) and with the high-detail set. The area is a snapshot (scripts/hd-area.js → area/<name>.json): the houses,
// roads and trees of the real map and its ground, so both sets stand where the map says. This file is the glue the
// compare page uses; the game will use the same builders (building.js, road.js, vegetation.js, groundcover.js) per chunk.
import * as THREE from 'three/webgpu'
import { standardMat } from '../world/material.js'
import { meadow } from '../world/paint.js'
import { buildHouses } from '../world/scenery.js'
import { crownGeos, crownMat, trunkGeo, BARK, TRUNK_H, TRUNK_R } from '../assets/nature/tree.js'
import { samplesOf, roadTexture, ribbon, painter, dashes } from '../world/roadmesh.js'
import { hdMaterials } from './materials.js'
import { Builder } from './hdkit.js'
import { buildHouse, hdHouseMatrix, hasModel, KEYS } from './building.js'
import { buildRoad } from './road.js'
import { treeModels, tall, leafTint, bothSides } from './vegetation.js'
import { cover } from './groundcover.js'
import { clumpGeometry } from '../world/plants.js'
import { takePart } from './swap.js'
import { buildSignFrame, faceGeometry, signMatrix } from './sign.js'

export async function loadArea(url) {
  const data = await (await fetch(url)).json()
  const { x0, z0, n } = data.grid, g = data.ground
  // the ground as a smooth surface over the snapshot's grid (a point a unit): bilinear
  data.height = (x, z) => {
    const fx = Math.min(n - 1.001, Math.max(0, x - x0)), fz = Math.min(n - 1.001, Math.max(0, z - z0)), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j
    const a = g[j * n + i], b = g[j * n + i + 1], c = g[(j + 1) * n + i], d = g[(j + 1) * n + i + 1]
    return a + (b - a) * u + (c - a + (a - b - c + d) * u) * v
  }
  // how far (x, z) is from the nearest road's edge; and whether a house stands there
  data.roadD = (x, z) => {
    let best = Infinity
    for (const r of data.roads) for (let i = 0; i < r.pts.length - 1; i++) {
      const a = r.pts[i], b = r.pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2))
      best = Math.min(best, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) - r.w / 2)
    }
    return best
  }
  data.inHouse = (x, z, r = 0) => data.houses.some(h => {
    const c = Math.cos(h.a), s = Math.sin(h.a), dx = x - h.x, dz = z - h.z, u = dx * c - dz * s, v = dx * s + dz * c
    return Math.abs(u) < h.w / 2 + r && Math.abs(v) < h.d / 2 + r
  })
  return data
}

// ---------- the ground both sets stand on (the old terrain stays: the high-detail set changes assets, not the land) ----------
// paint.js returns sRGB byte triples, including for the grass instances in game.
export function meadowColor(x, z, out) {
  const [r, g, b] = meadow(x, z)
  return out.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace)
}

export function buildGround(data) {
  const { x0, z0, n } = data.grid, pos = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3), c = new THREE.Color(), idx = []
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, x = x0 + i, z = z0 + j
    pos.set([x, data.ground[k], z], k * 3)
    meadowColor(x, z, c); col.set([c.r, c.g, c.b], k * 3)
    if (i < n - 1 && j < n - 1) idx.push(k, k + n, k + 1, k + 1, k + n, k + n + 1)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx)
  g.computeVertexNormals(); g.computeBoundingSphere()
  const m = new THREE.Mesh(g, standardMat({ vertexColors: true, roughness: 1 }))
  m.receiveShadow = true; m.name = 'ground'
  return m
}

// ---------- the old set: the game's own builders ----------
export function buildOld(data) {
  const group = new THREE.Group(); group.name = 'old'
  const recs = data.houses.map(h => ({ ...h, kind: h.kind === 'garage' ? 'garage' : h.kind }))
  const houses = recs.filter(h => h.kind !== 'garage'), garages = recs.filter(h => h.kind === 'garage')
  const hg = buildHouses(group, houses, (x, z) => data.height(x, z), garages)
  // the old trees as the forest draws them (treechunks.js): a crown scaled by (s, tall, s) from 0.2 under the ground point, a trunk
  const geos = crownGeos(), byKind = [[], [], []]
  for (const t of data.trees) byKind[t.kind].push(t)
  const o = new THREE.Object3D(), tint = new THREE.Color()
  const crowns = byKind.map((list, k) => {
    const im = new THREE.InstancedMesh(geos[k], crownMat(), Math.max(1, list.length)); im.count = list.length
    list.forEach((t, i) => {
      o.position.set(t.x, t.y - .2, t.z); o.rotation.set(0, t.a, 0); o.scale.set(t.s, tall(t), t.s); o.updateMatrix(); im.setMatrixAt(i, o.matrix)
      im.setColorAt(i, tint.setHex(leafTint(k, hash(t))))
    })
    im.castShadow = im.receiveShadow = true; im.name = 'old crowns'
    return im
  })
  const trunks = new THREE.InstancedMesh(trunkGeo(), standardMat({ roughness: 1, vertexColors: true }), Math.max(1, data.trees.length)); trunks.count = data.trees.length
  data.trees.forEach((t, i) => {
    o.position.set(t.x, t.y - .3, t.z); o.rotation.set(0, t.a, 0); o.scale.set(TRUNK_R[t.kind] * t.s, TRUNK_H[t.kind] * tall(t) + .3, TRUNK_R[t.kind] * t.s); o.updateMatrix(); trunks.setMatrixAt(i, o.matrix)
    trunks.setColorAt(i, tint.setHex(BARK[t.kind]))
  })
  trunks.castShadow = trunks.receiveShadow = true
  group.add(...crowns, trunks)
  // the roads as roadmesh.js draws a country road: a ribbon of its asphalt picture at the line's own height, the white
  // edge lines and the yellow dashes over it, a skirt down each edge
  const asphalt = standardMat({ map: roadTexture('road'), roughness: .88, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  const white = standardMat({ color: 0xefefe6, roughness: .75, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })
  const yellow = standardMat({ color: 0xe9c444, roughness: .75, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })
  const lip = standardMat({ color: 0x585a5c, roughness: .95, side: THREE.DoubleSide })
  for (const road of data.roads) {
    const h = road.w / 2
    const line = road.pts.map(p => { const q = [p[0], p[1]]; q.y = p[2]; return q })
    const S = samplesOf(line, data.height), rows = S.map(p => [[p.x - p.rx * h, p.y, p.z - p.rz * h], [p.x + p.rx * h, p.y, p.z + p.rz * h]])
    const m = new THREE.Mesh(ribbon(S, rows, 24), asphalt); m.receiveShadow = true; m.name = 'old road'; group.add(m)
    const len = S[S.length - 1].s, w = painter(white), y = painter(yellow)
    for (const sg of [-1, 1]) w.along(S, rows, sg, .3, .16, [[0, len]])
    y.along(S, rows, 0, 0, .16, dashes(0, len, 2.25, 2.25))
    for (const p of [w.mesh(), y.mesh()]) if (p) group.add(p)
    for (const side of [0, 1]) {
      const lp = [], ix = []
      rows.forEach((row, i) => { const [x, yy, z] = row[side]; lp.push(x, yy - .02, z, x, Math.min(yy - .45, data.height(x, z) - .4), z); if (i) { const a = (i - 1) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) } })
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); g.setIndex(ix); g.computeVertexNormals()
      group.add(new THREE.Mesh(g, lip))
    }
  }
  group.userData.houses = hg
  return group
}
// (the old crowns' dark conifer greens are lit flat and read as green; on needle cards, which are textured and lit as a
// volume, the same paint comes out near black, so the conifers' tint is lifted to the brightness the old crowns show)
const NEEDLE_LIFT = [3.2, 2.2, 1]
const hash = t => Math.abs(Math.floor(t.x * 31 + t.z * 17)) % 7

// (the geometries the new set shares between its builds: made once)
const GEO = { clump: [], flower: null, shrub: null, face: {} }
const sharedFace = kind => GEO.face[kind === 'e18' ? 'e18' : 'place'] ??= faceGeometry(kind)

// ---------- the new set ----------
export function buildNew(data, opts) {
  const steps = buildNewSteps(data, opts)
  for (;;) { const r = steps.next(); if (r.done) return r.value }
}
// buildNew a part at a time: a generator that yields between its parts (the houses, the roads, the signs, the trees,
// the ground cover's planning and each kind of it) and returns the group, so the game builds a cell over frames
// (manager.js): built whole, a cell took up to 10 ms of one frame
export function* buildNewSteps(data, { density = .55, seed = 9 } = {}) {
  const M = hdMaterials(), group = new THREE.Group(); group.name = 'hd'
  const stats = { houses: 0, skipped: 0 }
  // houses: each built in its own frame and moved to its place, all into one builder (a mesh a material)
  const all = new Builder(), key = Object.fromEntries(KEYS.map(k => [k, M[k]]))
  for (const h of data.houses) {
    if (!hasModel(h)) { stats.skipped++; continue }
    buildHouse(h, key).into(all, hdHouseMatrix({ ...h }))
    stats.houses++
    yield
  }
  const houseGroup = all.group('hd houses'); group.add(houseGroup)
  yield
  // roads
  const rb = new Builder()
  for (const r of data.roads) { buildRoad(rb, r, M, data.height, { i0: r.i0, i1: r.i1 }); yield }
  const roadGroup = rb.group('hd road', { shadow: false }); group.add(roadGroup)
  yield
  // road signs: the metal parts all in one builder, a face (own texture, from data.face) for each
  if (data.signs?.length) {
    const sb = new Builder(), sg = new THREE.Group(); sg.name = 'hd signs'
    for (const sn of data.signs) {
      const y = data.height(sn.x, sn.z), m = signMatrix(sn, y)
      buildSignFrame(new Builder(), M, sn.kind).into(sb, m)
      const mat = data.face?.(sn)
      if (mat) { const f = new THREE.Mesh(sharedFace(sn.kind), mat); f.matrixAutoUpdate = false; f.matrix.copy(m); f.userData.shared = true; f.castShadow = false; sg.add(f) }
    }
    sg.add(sb.group('hd sign frames')); group.add(sg)
    yield
  }
  // trees: an instanced mesh a kind and part
  const models = treeModels()
  const leafMat = M.leaf, barkMat = M.bark
  const o = new THREE.Object3D(), tint = new THREE.Color()
  const byKind = [[], [], []]
  for (const t of data.trees) byKind[t.kind].push(t)
  const treeGroup = new THREE.Group(); treeGroup.name = 'hd trees'
  byKind.forEach((list, k) => {
    if (!list.length) return
    const leaf = new THREE.InstancedMesh(models[k].leaf, leafMat, list.length), bark = new THREE.InstancedMesh(models[k].bark, barkMat[k], list.length)
    list.forEach((t, i) => {
      o.position.set(t.x, t.y - .2, t.z); o.rotation.set(0, t.a, 0); o.scale.set(t.s, tall(t), t.s); o.updateMatrix()
      leaf.setMatrixAt(i, o.matrix); bark.setMatrixAt(i, o.matrix)
      leaf.setColorAt(i, tint.setHex(leafTint(k, hash(t))).multiplyScalar(NEEDLE_LIFT[k])); bark.setColorAt(i, tint.setHex(0xffffff))
    })
    // (the leaf cards cast shadows but do not receive them: cards in a dense crown would shade each other black)
    leaf.castShadow = bark.castShadow = bark.receiveShadow = true
    leaf.userData.shared = bark.userData.shared = true
    treeGroup.add(leaf, bark)
  })
  group.add(treeGroup)
  yield
  // ground cover
  const covered = cover(data.box, {
    seed, density, houses: data.houses,
    free: (x, z, r) => (!data.canPlant || data.canPlant(x, z)) && data.roadD(x, z) > r + .5 && !data.inHouse(x, z, r + .3) && !data.trees.some(t => Math.hypot(t.x - x, t.z - z) < .5 + r * .5),
  })
  yield
  const cov = new THREE.Group(); cov.name = 'hd cover'
  const grassMat = M.grass
  for (const kind of [0, 1]) {
    const list = covered.tufts.filter(t => t.kind === kind)
    if (!list.length) continue
    const geo = (GEO.clump[kind] ??= clumpGeometry(kind ? { blades: 9, height: .85, width: .09, spread: .32, lean: .5, seed: 3, ear: .12 } : { blades: 11, height: .5, width: .075, spread: .28, lean: .45, seed: 1 }))
    const im = new THREE.InstancedMesh(geo, grassMat, list.length)
    list.forEach((t, i) => {
      o.position.set(t.x, data.height(t.x, t.z) - .02, t.z); o.rotation.set(0, t.a, 0); o.scale.setScalar(t.s); o.updateMatrix(); im.setMatrixAt(i, o.matrix)
      const g = meadowColor(t.x, t.z, tint); g.multiplyScalar(t.shade * 1.25); im.setColorAt(i, g)
    })
    im.receiveShadow = true; im.userData.shared = true; cov.add(im)
    yield
  }
  if (covered.flowers.length) {
    const geo = (GEO.flower ??= flowerGeometry()), im = new THREE.InstancedMesh(geo, M.flower, covered.flowers.length)
    im.userData.shared = true
    covered.flowers.forEach((f, i) => { o.position.set(f.x, data.height(f.x, f.z), f.z); o.rotation.set(0, f.a, 0); o.scale.setScalar(f.s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, tint.setHex(f.color)) })
    cov.add(im)
  }
  if (covered.shrubs.length) {
    const im = new THREE.InstancedMesh(GEO.shrub ??= bothSides(shrubGeometry()), leafMat, covered.shrubs.length)
    im.userData.shared = true
    covered.shrubs.forEach((s, i) => { o.position.set(s.x, data.height(s.x, s.z) - .1, s.z); o.rotation.set(0, s.a, 0); o.scale.setScalar(s.s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, tint.setHex(s.color)) })
    im.castShadow = im.receiveShadow = true; cov.add(im)
  }
  group.add(cov)
  stats.cover = { tufts: covered.tufts.length, flowers: covered.flowers.length, shrubs: covered.shrubs.length }
  // every material of the set takes part in the swap
  group.traverse(m => { if (m.isMesh) for (const mat of [].concat(m.material)) if (!mat.fx?.swap) takePart(mat, 'hd') })
  group.userData.stats = stats
  group.userData.drawables = { houses: houseGroup, road: roadGroup, trees: treeGroup, cover: cov }
  return group
}

// a wild flower: a stem, five petals round a centre (a small fan of triangles, vertex-coloured: the instance colour is the petal's)
function flowerGeometry() {
  const pos = [], col = [], P = [1, 1, 1], C = [.95, .8, .2], G = [.25, .45, .2], at = (x, y, z, c) => { pos.push(x, y, z); col.push(...c) }
  const h = .42
  at(-.012, 0, 0, G); at(.012, 0, 0, G); at(0, h, 0, G)
  for (let i = 0; i < 5; i++) {
    const a0 = i / 5 * 6.283, a1 = (i + 1) / 5 * 6.283, am = (a0 + a1) / 2, R = .13
    at(0, h, 0, C); at(Math.cos(a0) * R * .6, h + .02, Math.sin(a0) * R * .6, P); at(Math.cos(am) * R, h + .045, Math.sin(am) * R, P)
    at(0, h, 0, C); at(Math.cos(am) * R, h + .045, Math.sin(am) * R, P); at(Math.cos(a1) * R * .6, h + .02, Math.sin(a1) * R * .6, P)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals()
  const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0)
  return g
}
// a garden shrub: a dome of leaf-spray cards round a short stem, ~0.9 high and 1.1 across
function shrubGeometry() {
  const b = new Builder(), key = 'leaf', r = (i => () => (i = (i * 16807) % 2147483647) / 2147483647)(7)
  for (let i = 0; i < 46; i++) {
    const a = r() * 6.283, el = .15 + r() * 1.1, len = .45 + r() * .35, s = .6 + r() * .3
    const d = [Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)], at = [d[0] * .15, .12, d[2] * .15]
    const side = [-d[2], 0, d[0]]
    const P = (t, w) => [at[0] + d[0] * len * t + side[0] * s * w * .5, at[1] + d[1] * len * t + side[1] * w * .5 * s, at[2] + d[2] * len * t + side[2] * s * w * .5]
    const c = 0xffffff, u0 = 2 / 3, u1 = 1
    b.quad(key, P(0, -1), P(0, 1), P(1, 1), P(1, -1), c, { uv: [[u0, 0], [u1, 0], [u1, 1], [u0, 1]] })
  }
  const g = b.geometries().get(key), N = g.attributes.normal, Pp = g.attributes.position
  for (let i = 0; i < N.count; i++) { const x = Pp.getX(i), y = Pp.getY(i) - .1, z = Pp.getZ(i), l = Math.hypot(x, y, z) || 1; N.setXYZ(i, x / l, y / l * .6 + .4, z / l) }
  return g
}

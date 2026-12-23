// The ground the cabin stands on: moss, grass, trodden earth, gravel and granite down to the sea, the grass that grows on
// it, the water, and the woods round about and across the bay. Lit by the cabin's own surfaces (surfaces.js).
import { Fn, attribute, float, instanceIndex, mix, positionGeometry, positionLocal, positionWorld, sin, smoothstep, texture, vec2, vec3, vec4, normalMap } from 'three/tsl'
import * as THREE from 'three/webgpu'
import { DECK, HOUSE, PORCH, SAUNA, WATER, YARD, groundAt, pathAt, shoreAt } from '../../world/cabinplan.js'
import { rng } from '../../world/geo.js'
import { standardMat } from '../../world/material.js'
import { clumpGeometry } from '../../world/plants.js'
import { dressWater } from '../../world/water.js'
import { Foliage, orb, pipe, rod } from '../home/pieces.js'
import { Builder } from './kit.js'
import { CSURF } from './surfaces.js'

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const lump = (x, z) => Math.sin(x * .71 + z * .43) * .5 + Math.sin(x * .33 - z * .87 + 2) * .5
// is (x, z) under a building, or where no grass can grow?
const boxed = [[HOUSE.x0 - .5, HOUSE.x1 + .5, HOUSE.z0 - .4, HOUSE.z1 + .4], [-6.7, -1, -8.3, -5], [DECK.x0, DECK.x1, DECK.z0 - 1, DECK.z1], [PORCH.x0, PORCH.x1, PORCH.z0, PORCH.z1 + 1], [SAUNA.x0 - 1.8, SAUNA.x1 + .3, SAUNA.z0 - .3, SAUNA.z1 + .3],
  ...['vedbod', 'dass', 'bathus', 'vaxthus'].map(k => { const p = YARD[k]; return [p.x - p.w / 2 - .2, p.x + p.w / 2 + .2, p.z - p.d / 2 - .2, p.z + p.d / 2 + .2] }), ...YARD.land.map(([x, z]) => [x - 1.15, x + 1.15, z - .65, z + .65])]
export const covered = (x, z, e = 0) => boxed.some(([a, b, c, d]) => x > a - e && x < b + e && z > c - e && z < d + e)
// how much bare granite shows, how much lawn there is (the rest is the wood's floor)
export function rockAt(x, z) { const d = z - shoreAt(x); return Math.max(1 - sm(3, 8.5, d + lump(x * 1.7, z * 1.7) * 2.6), sm(.5, .75, lump(x * .6 + 3, z * .6)) * sm(-7, -12, z) * .9) }
export const lawnAt = (x, z) => (1 - sm(15, 21, Math.hypot(x, (z - 1) * 1.05) + lump(x, z) * 2)) * (1 - rockAt(x, z))

export function buildGround(S, low) {
  const group = new THREE.Group(); group.name = 'ground'
  // close together where one walks
  const X = [], Z = [], run = (out, a, b, s) => { for (let v = a; v < b - 1e-6; v += s) out.push(v) }, f = low ? .6 : .36
  run(X, -120, -60, 12); run(X, -60, -25, 3); run(X, -25, 25, f); run(X, 25, 60, 3); run(X, 60, 121, 12)
  run(Z, -60, -34, 2); run(Z, -34, 25, f); run(Z, 25, 60, 3); run(Z, 60, 121, 12)
  const nx = X.length, nz = Z.length, pos = new Float32Array(nx * nz * 3), mixes = new Float32Array(nx * nz * 4), idx = []
  for (let j = 0, i = 0; j < nz; j++) for (let k = 0; k < nx; k++, i++) {
    const x = X[k], z = Z[j], gravel = pathAt(x, z, true), path = pathAt(x, z)
    let y = groundAt(x, z) - path * .035 - gravel * .03 + lump(x * 5, z * 5) * .012
    if (covered(x, z, -.5)) y -= .12
    pos.set([x, y, z], i * 3); mixes.set([lawnAt(x, z) * (1 - path * .9), Math.max(gravel, Math.hypot(x - YARD.bil.x, z - YARD.bil.z) < 3.6 ? .9 : 0), rockAt(x, z), path], i * 4)
    if (k && j) idx.push(i - nx - 1, i - 1, i, i - nx - 1, i, i - nx)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('mixes', new THREE.BufferAttribute(mixes, 4)); g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from({ length: nx * nz * 2 }, (_, i) => i % 2 ? -pos[(i >> 1) * 3 + 2] : pos[(i >> 1) * 3]), 2)); g.setIndex(idx); g.computeVertexNormals()
  const m = S.plain({ roughness: 1 }), p = positionWorld.xz, w = attribute('mixes', 'vec4')
  const layer = (name, k = 1) => { const c = CSURF[name], q = p.div(vec2(...c.size)).mul(k); return [texture(S.tone, q).depth(c.i), texture(S.raised, q).depth(c.i)] }
  const [duff, duffN] = layer('duff'), [grav, gravN] = layer('gravel'), [rock, rockN] = layer('granite', .6), big = texture(S.tone, p.div(23)).depth(CSURF.granite.i).r, mid = texture(S.tone, p.div(5.3)).depth(CSURF.duff.i).r
  const edge = duff.a.sub(.5).add(mid.sub(.4)), wR = smoothstep(.32, .62, w.z.add(edge.mul(.5))), wG = smoothstep(.3, .6, w.y.add(edge.mul(.5))), wP = smoothstep(.2, .7, w.w.add(edge.mul(.4)))
  const moss = mix(vec3(.13, .1, .055), vec3(.13, .15, .04), smoothstep(.36, .62, big.add(mid.mul(.3)))), lawn = mix(vec3(.12, .14, .04), vec3(.19, .17, .06), smoothstep(.4, .6, mid))
  const wet = smoothstep(WATER + .5, WATER + .1, positionWorld.y)
  let col = mix(moss, lawn, w.x).mul(duff.rgb.mul(2.2))
  col = mix(col, vec3(.17, .125, .08).mul(duff.rgb.mul(1.9)), wP.mul(.85)); col = mix(col, vec3(.34, .29, .225).mul(grav.rgb.mul(2)), wG); col = mix(col, vec3(.34, .31, .275).mul(rock.rgb.mul(1.9)).mul(big.mul(.7).add(.6)), wR)
  m.colorNode = vec4(col.mul(wet.mul(-.5).add(1)), 1)
  m.surfaceRough = mix(float(.97), float(.35), wet); m.roughnessNode = m.surfaceRough
  m.normalNode = normalMap(mix(mix(duffN, gravN, wG), rockN, wR), vec2(1.0))
  S.light(m, true)
  const land = new THREE.Mesh(g, m); land.name = 'land'; land.receiveShadow = true
  group.add(land)
  return group
}

// the grass: tufts in tiles, those further off than they are worth left out (update)
export function buildGrass(S, low, reduce, time) {
  const group = new THREE.Group(), r = rng(311), T = 7, tiles = new Map(); group.name = 'grass'
  const geos = [clumpGeometry({ blades: 9, height: .17, width: .013, spread: .13, lean: .5 }), clumpGeometry({ blades: 11, height: .42, width: .015, spread: .12, lean: .34, ear: .05, seed: 3 })]
  const step = low ? .34 : .185
  for (let x = -23; x < 23; x += step) for (let z = -26; z < 23; z += step) {
    const px = x + r() * step, pz = z + r() * step, k = lawnAt(px, pz), path = Math.max(pathAt(px, pz), pathAt(px, pz, true)), wild = sm(.35, .9, lump(px * .8, pz * .8) * .5 + .5) * sm(6, 12, Math.hypot(px, pz)) + sm(.12, .3, path) * sm(.6, .3, path) * .3
    const by = boxed.some(([a, b, c, d]) => { const e = Math.max(a - px, px - b, c - pz, pz - d); return e > 0 && e < .28 })
    if (covered(px, pz) || path > .3 + r() * .3 || r() > (k > .05 ? .3 + k * .75 : .1) || Math.hypot(px - YARD.bil.x, pz - YARD.bil.z) < 2.6 || Math.hypot(px - YARD.eldstad.x, pz - YARD.eldstad.z) < 1.5 || groundAt(px, pz) < WATER + .5) continue
    const tall = by && r() < .5 || r() < wild * .3, key = Math.floor(px / T) + ',' + Math.floor(pz / T) + ',' + +tall
    if (!tiles.has(key)) tiles.set(key, [])
    tiles.get(key).push([px, groundAt(px, pz) - .012, pz, r() * 6.28, r.range(.65, 1.25), r()])
  }
  const m = S.plain({ side: THREE.DoubleSide })
  // (three multiplies the instance's own colour in)
  m.vertexColors = true; m.surfaceRough = float(.9); m.roughnessNode = m.surfaceRough
  if (!reduce) m.positionNode = Fn(() => { const h = positionGeometry.y, s = sin(time.mul(1.5).add(positionLocal.x.mul(.6)).add(float(instanceIndex).mul(.7))).mul(h).mul(.13); return positionLocal.add(vec3(s, 0, s.mul(.5))) })()
  S.light(m, true)
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), P = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color(), up = new THREE.Vector3(0, 1, 0), green = new THREE.Color(0x71803a), straw = new THREE.Color(0xb39a58)
  for (const [key, list] of tiles) {
    const tall = +key.split(',')[2], mesh = new THREE.InstancedMesh(geos[tall], m, list.length)
    list.forEach(([x, y, z, a, k, u], i) => { mesh.setMatrixAt(i, M.compose(P.set(x, y, z), q.setFromAxisAngle(up, a), s.set(k, k * (tall ? 1 : .8 + u * .5), k))); mesh.setColorAt(i, c.copy(green).lerp(straw, tall ? .35 + u * .6 : u * u * .8).multiplyScalar(.75 + u * .4)) })
    mesh.receiveShadow = true; mesh.computeBoundingSphere(); mesh.name = 'grass'; group.add(mesh)
  }
  return group
}

// ---------- trees ----------
// Each kind made a few ways, from the trunk's bark to the leaves; stood out as instances
const needles = (F, r, p, dir, n, len, colors) => { for (let i = 0; i < n; i++) { const a = r() * 6.28, up = r.range(-.2, .9), h = Math.sqrt(1 - up * up * .7); let dx = Math.cos(a) * h * .8 + dir[0] * .7, dy = up * .7 + dir[1] * .5, dz = Math.sin(a) * h * .8 + dir[2] * .7; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l; const c = colors[Math.floor(r() * colors.length)]; F.add(...p, dx, dy, dz, len * r.range(.7, 1.2), len * .16, c, r.range(.7, 1.15), dx * .5, .75, dz * .5) } }
function pineTree(B, seed, fine) {
  const r = rng(seed), F = new Foliage(), H = r.range(9.5, 13), bend = r.range(-.5, .5), T = t => [Math.sin(t * 2.2) * bend, H * t, Math.sin(t * 1.7 + 1) * bend * .6 - .3 * bend]
  for (const [a, b, k] of [[0, .45, .15], [.44, .72, .115], [.71, .9, .07], [.89, 1, .035]]) B.add(pipe([a, (a * 2 + b) / 3, (a + b * 2) / 3, b].map(T), k, 8, fine ? 9 : 6), 0x8a6a50, {}, 'bark', { scale: 1.2, tint: [0xb0714a, H * .35, H * .6] })
  // (its top grown over)
  for (let i = 0; i < (fine ? 16 : 9); i++) needles(F, r, T(.86 + i / 100), [Math.cos(i * 2.4) * .7, .7, Math.sin(i * 2.4) * .7], fine ? 16 : 10, fine ? .34 : .5, [0x3f5c3a, 0x4a6b42, 0x5a7544])
  B.add(rod(T(0).map((v, i) => i === 1 ? -.4 : v), T(.08), .21, 9, .155), 0x6f5a48, {}, 'bark')
  const n = 17
  for (let i = 0; i < n; i++) {
    const t = i < 3 ? .3 + i * .07 : .52 + (i - 3) / (n - 3) * .47, a = i * 2.4 + r(), l = (i < 3 ? .8 : 2.5 * Math.sqrt(1.12 - t)) * r.range(.75, 1.15), p = T(t), e = [p[0] + Math.cos(a) * l, p[1] + l * r.range(.05, .4), p[2] + Math.sin(a) * l]
    B.add(pipe([p, [p[0] + Math.cos(a) * l * .5, p[1] + l * .06, p[2] + Math.sin(a) * l * .5], e], .032 * (1.3 - t * .7), 5, 4), 0xa8683f, {}, 'bark')
    if (i < 3) continue
    const m = fine ? 18 : 6
    for (let k = 0; k < m; k++) { const u = r.range(.45, 1.05), s = r.range(-.5, .5) * l * .7; needles(F, r, [p[0] + (e[0] - p[0]) * u - Math.sin(a) * s, p[1] + (e[1] - p[1]) * u + r.range(-.1, .3), p[2] + (e[2] - p[2]) * u + Math.cos(a) * s], [Math.cos(a), .4, Math.sin(a)], fine ? 11 : 8, fine ? .37 : .72, [0x3f5c3a, 0x4a6b42, 0x35523a, 0x5a7544]) }
  }
  B.parts([F.geometry()], 'leaf')
}
function spruceTree(B, seed, fine) {
  const r = rng(seed), F = new Foliage(), H = r.range(8, 13), R = H * r.range(.17, .22)
  B.add(rod([0, -.4, 0], [0, H * .97, 0], .15, 8, .02), 0x6b5747, {}, 'bark')
  const rows = fine ? 22 : 11
  for (let i = 0; i < rows; i++) { const t = i / rows, y = .7 + (H - .9) * t, l = R * (1 - t) ** .85 + .12, m = Math.max(5, Math.round((fine ? 8 : 6) * (1 - t * .5))); for (let k = 0; k < m; k++) { const a = k / m * 6.28 + i * 1.1 + r() * .4, L = l * r.range(.8, 1.1), q = fine ? 5 : 3; for (let j = 1; j <= q; j++) { const u = j / q; needles(F, r, [Math.cos(a) * L * u, y - L * .42 * u * u + L * .08 * u, Math.sin(a) * L * u], [Math.cos(a) * .9, -.35, Math.sin(a) * .9], fine ? 5 : 4, (fine ? .4 : .72) * (1.1 - t * .5), [0x2c4a33, 0x35563a, 0x284230, 0x3e5f3c]) } } }
  B.parts([F.geometry()], 'leaf')
}
function birchTree(B, seed, fine) {
  const r = rng(seed), F = new Foliage(), H = r.range(8, 11), bend = r.range(-.7, .7), T = t => [Math.sin(t * 1.9) * bend, H * t, Math.sin(t * 2.4) * bend * .5]
  for (const [a, b, k] of [[0, .5, .105], [.49, .78, .07], [.77, 1, .034]]) B.add(pipe([a, (a * 2 + b) / 3, (a + b * 2) / 3, b].map(T), k, 9, fine ? 10 : 6), 0xe6e2d6, {}, 'birch', { tint: [0xb5aa98, H * .6, H] }); B.add(rod([0, -.4, 0], T(.05), .15, 9, .1), 0x4a443c, {}, 'bark')
  const n = 20
  for (let i = 0; i < n; i++) {
    const t = .3 + i / n * .68, a = i * 2.4 + r() * .6, l = 2.3 * Math.sin(Math.PI * (.22 + t * .72)) * r.range(.7, 1.1), p = T(t), dip = r.range(.2, .7), at = u => [p[0] + Math.cos(a) * l * u, p[1] + l * (.75 * u - dip * u * u * 1.1), p[2] + Math.sin(a) * l * u]
    B.add(pipe([0, .35, .7, 1].map(at), .018 * (1.3 - t * .6), 6, 4), 0x5a4c40, {}, 'bark')
    const m = fine ? 96 : 24
    for (let k = 0; k < m; k++) { const u = r.range(.25, 1.06), c = at(u), o = .42, a2 = r() * 6.28, dy = r.range(-.9, .1), h = Math.sqrt(1 - dy * dy); F.add(c[0] + r.range(-o, o), c[1] + r.range(-.75, .25), c[2] + r.range(-o, o), Math.cos(a2) * h, dy, Math.sin(a2) * h, (fine ? .122 : .27) * r.range(.7, 1.2), fine ? .09 : .2, [0xd9a32c, 0xe2b63e, 0xc7862a, 0xb9a238, 0xe8c65a][Math.floor(r() * 5)], r.range(.75, 1.15), Math.cos(a) * .35, .8, Math.sin(a) * .35) }
  }
  B.parts([F.geometry()], 'leaf')
}
function bush(B, seed) { const r = rng(seed), F = new Foliage(); for (let i = 0; i < 9; i++) { const a = i * 2.4, l = r.range(.35, .8), e = [Math.cos(a) * l * .6, l, Math.sin(a) * l * .6]; B.add(rod([0, 0, 0], e, .007, 4), 0x5a4636, {}, 'bark'); for (let k = 0; k < 16; k++) { const u = r.range(.3, 1.05), b = r() * 6.28; F.add(e[0] * u, e[1] * u, e[2] * u, Math.cos(b) * .85, .4, Math.sin(b) * .85, .07, .036, [0xa8452a, 0x7a7a34, 0xc06a2c, 0x5f7038][Math.floor(r() * 4)], r.range(.7, 1.1), 0, 1, 0) } } B.parts([F.geometry()], 'leaf') }

const MAKE = [pineTree, spruceTree, birchTree]
// one far off: its shape in a couple of hundred triangles
function farTree(B, seed, _fine, kind) {
  const r = rng(seed), F = new Foliage(), H = r.range(9, 12.5), C = [[0x3f5c3a, 0x4a6b42, 0x35523a], [0x2c4a33, 0x35563a, 0x284230], [0xd9a32c, 0xc7862a, 0xb9a238]][kind]
  B.add(new THREE.CylinderGeometry(.04, .15, H * .98, 4, 1, true).translate(0, H * .48, 0), [0xa06a48, 0x6b5747, 0xe0dccf][kind], {}, 'plain', { rough: .9 })
  for (let i = 0; i < 130; i++) { const u = (i + .5) / 130, a = i * 2.4, R = kind === 1 ? (1 - u) * H * .19 + .1 : Math.sin(Math.PI * (.12 + u * .8)) * (kind ? 2 : 1.9), y = kind === 1 ? .7 + u * (H - .7) : H * (kind ? .28 + u * .74 : .52 + u * .5), k = Math.sqrt(r()) * .75; F.add(Math.cos(a) * R * k, y, Math.sin(a) * R * k, Math.cos(a) * .9, kind === 1 ? -.35 : .25, Math.sin(a) * .9, r.range(.8, 1.3), kind === 1 ? .5 : .62, C[i % 3], r.range(.7, 1.15), Math.cos(a) * .6, .7, Math.sin(a) * .6) }
  B.parts([F.geometry()], 'leaf')
}
// where the trees stand: { x, z, kind, near }
export function treesAt() {
  const r = rng(901), out = [], keep = boxed.map(([a, b, c, d]) => [a - 1.4, b + 1.4, c - 1.4, d + 1.4])
  const clear = (x, z, e) => keep.every(([a, b, c, d]) => x < a - e || x > b + e || z < c - e || z > d + e) && pathAt(x, z) === 0 && pathAt(x, z, true) === 0 && groundAt(x, z) > WATER + .7
  for (let i = 0; i < 5200 && out.length < 460; i++) {
    const far = out.length > 105, x = r.range(-1, 1) * (far ? 74 : 31), z = far ? r.range(-34, 78) : r.range(-26, 33), d = Math.hypot(x * .95, z - 1)
    if (d < 15.5 || z < -9 && Math.abs(x) < 8 && z > -30 || !clear(x, z, .8) || Object.values(YARD).some(p => p.x !== undefined && Math.hypot(x - p.x, z - p.z) < 3.2) || x < -9 && d < 19 && z > -6 && z < 9 || Math.hypot(x - 13.5, z - 7) < 7.5) continue
    if (out.some(t => Math.hypot(t.x - x, t.z - z) < (far ? 2.6 : 2.1))) continue
    const shore = z - shoreAt(x), kind = shore < 11 ? 0 : r() < .3 ? 2 : r() < .5 ? 1 : 0
    out.push({ x, z, kind, far: Math.hypot(x, z) < 25 ? 0 : Math.hypot(x, z) < 42 ? 1 : 2, s: r.range(.75, 1.12) * (shore < 8 ? .72 : 1), a: r() * 6.28 })
  }
  // some that were left to stand near the house, and the two that hold up the hammock
  for (const [x, z, kind] of [[-10.8, -7.4, 0], [10.6, -6.4, 0], [13.9, -8.3, 0], [-9.6, 2.6, 2], [9.8, 9.9, 2], [-4.6, 17.5, 2], [11.8, -13.2, 0], [-3.6, -20.2, 0], [6.6, -24.4, 0]]) out.push({ x, z, kind, far: 0, s: .9, a: x })
  return out
}
// solids: S's material for wood; leaves: two-sided
export function buildTrees(mats, low) {
  const group = new THREE.Group(), all = treesAt(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), P = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0); group.name = 'trees'
  const stand = (make, seed, fine, list, cast) => {
    if (!list.length) return
    const B = new Builder(); B.in('tree', () => make(B, seed, fine))
    for (const { list: kind, geo } of B.finish()) {
      const m = new THREE.InstancedMesh(geo, kind === 'leaf' ? mats.leaf : mats.solid, list.length)
      list.forEach((t, i) => m.setMatrixAt(i, M.compose(P.set(t.x, groundAt(t.x, t.z) - .05, t.z), q.setFromAxisAngle(up, t.a), s.setScalar(t.s))))
      m.castShadow = cast; m.receiveShadow = true; m.computeBoundingSphere(); m.name = 'trees'; group.add(m)
    }
  }
  // by where they stand round the house, a sixth each: what is behind one's back is then not drawn
  const SLICES = 6, slice = t => Math.floor((Math.atan2(t.z, t.x) / 6.2832 + .5) * SLICES) % SLICES
  for (const kind of [0, 1, 2]) for (const far of [0, 1, 2]) for (let v = 0; v < SLICES; v++) stand(far === 2 ? (...a) => farTree(...a, kind) : MAKE[kind], 17 + kind * 31 + v % 3 * 7, !far && !low, all.filter(t => t.kind === kind && t.far === far && slice(t) === v), !far)
  const r = rng(55), shrubs = []; for (let i = 0; i < 260; i++) { const x = r.range(-23, 23), z = r.range(-24, 23); if (!covered(x, z, .5) && lawnAt(x, z) < .35 && pathAt(x, z) < .05 && pathAt(x, z, true) < .05 && groundAt(x, z) > WATER + .6) shrubs.push({ x, z, s: r.range(.45, .95), a: r() * 6 }) }
  for (let v = 0; v < 2; v++) stand(bush, 71 + v, true, shrubs.filter((_, i) => i % 2 === v), false)
  return group
}

// the sea, and the islands across it
export function buildSea(mats) {
  const group = new THREE.Group(), rect = { x0: -190, x1: 190, z0: -330, z1: -14 }; group.name = 'sea'
  const m = standardMat({ color: 0x9fb6bd, transparent: true, depthWrite: false }), depthAt = (x, z) => Math.max(0, WATER - (z < -60 || Math.abs(x) > 115 ? -12 : groundAt(x, z)))
  const water = dressWater(m, rect, depthAt, { step: 1 })
  // (the board's ripples are for a bird's eye: closer together here, standing by it)
  water.ripples.repeat.set(rect.x1 / 7, (rect.z1 - rect.z0) / 14); m.normalScale.set(.22, .22); m.opacity = .93
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(rect.x1 - rect.x0, rect.z1 - rect.z0).rotateX(-Math.PI / 2).translate(0, WATER, (rect.z0 + rect.z1) / 2), m); sheet.name = 'water'; sheet.receiveShadow = true; sheet.renderOrder = 1
  group.add(sheet)
  // islands: a back of granite each, pines and spruces on it
  const r = rng(43), rocks = [], woods = [[], []], B = new Builder(), IS = [[-46, -92, 20, 3], [18, -118, 34, 5], [70, -100, 22, 4], [-96, -150, 48, 7], [52, -178, 60, 9], [-20, -215, 90, 10], [128, -190, 60, 9], [-17, -66, 5, 1.1], [31, -70, 7, 1.4], [-150, -130, 40, 7]]
  B.in('sea', () => { for (const [x, z, w, h] of IS) { for (let k = 0; k < 4; k++) { const g = orb(1, 3), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const a = P.getX(i), b = P.getY(i), c = P.getZ(i), q = 1 + Math.sin(a * 4 + k + x) * .09 + Math.sin(c * 5 + b * 3) * .07; P.setXYZ(i, a * q, b * q, c * q) } g.computeVertexNormals(); B.add(g, 0x9a948a, { x: x + r.range(-.4, .4) * w, y: WATER - h * .15, z: z + r.range(-.2, .2) * w, sx: w * r.range(.4, .65), sy: h * r.range(.5, .8), sz: w * r.range(.2, .35) }, 'granite', { scale: 4 }) } if (w > 8) for (let k = 0; k < w * 1.5; k++) woods[k % 2].push({ x: x + r.range(-.72, .72) * w, z: z + r.range(-.2, .2) * w, y: WATER + h * .28, s: r.range(.45, .85), a: r() * 6 }) } })
  for (const { geo } of B.finish()) rocks.push(new THREE.Mesh(geo, mats.solid))
  group.add(...rocks)
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), P = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0)
  woods.forEach((list, k) => { const T = new Builder(); T.in('t', () => farTree(T, 5 + k, false, k)); for (const { list: kind, geo } of T.finish()) { const im = new THREE.InstancedMesh(geo, kind === 'leaf' ? mats.leaf : mats.solid, list.length); list.forEach((t, i) => im.setMatrixAt(i, M.compose(P.set(t.x, t.y, t.z), q.setFromAxisAngle(up, t.a), s.setScalar(t.s)))); im.computeBoundingSphere(); group.add(im) } })
  return { group, update(t) { water.update(t * 3) }, dispose() { water.depth.tex.dispose(); water.ripples.dispose() } }
}

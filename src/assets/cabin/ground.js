// The ground the cabin stands on: moss, grass, trodden earth, gravel and granite down to the sea and on under it, and all
// the land round about out to the horizon (world/cabinvista.js), with the grass that grows in the yard. Lit by the cabin's
// own surfaces (surfaces.js). The sea and the woods are vista.js's.
import { Fn, attribute, cameraPosition, float, instanceIndex, mix, positionGeometry, positionLocal, positionWorld, sin, smoothstep, texture, transformNormalToView, vec2, vec3, vec4, normalMap } from 'three/tsl'
import * as THREE from 'three/webgpu'
import { WATER, YARD, groundAt, pathAt } from '../../world/cabinplan.js'
import { BOXED, REACH, canopy, covered, lawnAt, outOf, rockAt } from '../../world/cabinvista.js'
import { rng } from '../../world/geo.js'
import { clumpGeometry } from '../../world/plants.js'
import { CSURF } from './surfaces.js'

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const lump = (x, z) => Math.sin(x * .71 + z * .43) * .5 + Math.sin(x * .33 - z * .87 + 2) * .5
// The grid the land and the sea are drawn on: close together where one walks, wider and wider out to the horizon. In
// slices (a generator): { xs, zs, ys, nx, nz, vista }
export function* landGrid(vista, low) {
  const run = (out, a, b, s) => { for (let v = a; v < b - 1e-6; v += s) out.push(v) }, f = low ? .6 : .38, grow = low ? 1.1 : 1.07
  const tail = (from, step) => { const out = []; for (let s = step, v = from; v < REACH; s *= grow) out.push(v += s); return out }
  const xs = [], zs = []
  run(xs, -110, -46, low ? 4 : 3); run(xs, -46, -25, low ? 2 : 1.4); run(xs, -25, 25, f); run(xs, 25, 46, low ? 2 : 1.4); run(xs, 46, 111, low ? 4 : 3)
  run(zs, -250, -110, low ? 6 : 4); run(zs, -110, -34, low ? 3.5 : 2.2); run(zs, -34, 25, f); run(zs, 25, 46, 1.6); run(zs, 46, 111, low ? 4 : 3)
  const x1 = xs.at(-1), z1 = zs.at(-1)
  xs.unshift(...tail(110, 3.4).map(v => -v).reverse()); xs.push(...tail(x1, 3.4)); zs.unshift(...tail(250, 4.6).map(v => -v).reverse()); zs.push(...tail(z1, 3.4))
  const nx = xs.length, nz = zs.length, ys = new Float32Array(nx * nz)
  for (let j = 0; j < nz; j++) { for (let k = 0; k < nx; k++) ys[j * nx + k] = vista.y(xs[k], zs[j]); if (j % 8 === 7) yield }
  return { xs, zs, ys, nx, nz, vista }
}

export function* groundSteps(S, land) {
  const group = new THREE.Group(); group.name = 'ground'
  const { xs, zs, ys, nx, nz, vista } = land, pos = new Float32Array(nx * nz * 3), mixes = new Float32Array(nx * nz * 4), wood = new Float32Array(nx * nz * 2), idx = []
  for (let j = 0, i = 0; j < nz; j++) {
    for (let k = 0; k < nx; k++, i++) {
      const x = xs[k], z = zs[j], out = outOf(x, z), h = ys[i]
      let y = h
      if (out <= 0) {
        const gravel = pathAt(x, z, true), path = pathAt(x, z), lawn = lawnAt(x, z), rock = rockAt(x, z)
        y += lump(x * 5, z * 5) * .012 - path * .035 - gravel * .03
        if (covered(x, z, -.5)) y -= .12
        mixes.set([lawn * (1 - path * .9), Math.max(gravel, Math.hypot(x - YARD.bil.x, z - YARD.bil.z) < 3.6 ? .9 : 0), rock, path], i * 4)
        wood[i * 2] = (1 - lawn) * (1 - rock) * (1 - path) * (1 - gravel) * sm(15, 25, Math.hypot(x, z - 1))
      } else if (h > WATER - 1) {
        const w = vista.wooded(x, z), top = canopy(vista, x, z), rock = 1 - sm(.7, vista.onSkerry(x, z) ? 3.4 : 1.7, h - WATER + lump(x * .3, z * .3) * .4)
        const gravel = out < 60 && z > 0 ? pathAt(x, z, true) : 0
        y += top; mixes.set([w ? 0 : .8 * (1 - rock), gravel, top ? 0 : rock, 0], i * 4); wood[i * 2] = w ? (1 - rock) * (1 - gravel) : 0; wood[i * 2 + 1] = Math.min(1, top / 4)
      } else mixes[i * 4 + 2] = 1
      pos.set([x, y, z], i * 3)
      // (nothing is drawn where the sea is too deep to see its bed: but off the beach, where one looks down over its edge)
      if (k && j) { const q = [i - nx - 1, i - 1, i, i - nx]; if (Math.abs(x) < 70 && z > -80 || q.some(v => ys[v] > WATER - 4)) idx.push(q[0], q[1], q[2], q[0], q[2], q[3]) }
    }
    if (j % 8 === 7) yield
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('mixes', new THREE.BufferAttribute(mixes, 4)); g.setAttribute('wood', new THREE.BufferAttribute(wood, 2)); g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from({ length: nx * nz * 2 }, (_, i) => i % 2 ? -pos[(i >> 1) * 3 + 2] : pos[(i >> 1) * 3]), 2)); g.setIndex(idx); g.computeVertexNormals()
  const m = S.plain({ roughness: 1 }), p = positionWorld.xz, w = attribute('mixes', 'vec4'), under = attribute('wood', 'vec2')
  const layer = (name, k = 1) => { const c = CSURF[name], q = p.div(vec2(...c.size)).mul(k); return [texture(S.tone, q).depth(c.i), texture(S.raised, q).depth(c.i)] }
  const [duff, duffN] = layer('duff'), [grav, gravN] = layer('gravel'), [rock, rockN] = layer('granite', .6), big = texture(S.tone, p.div(23)).depth(CSURF.granite.i).r, mid = texture(S.tone, p.div(5.3)).depth(CSURF.duff.i).r
  const edge = duff.a.sub(.5).add(mid.sub(.4)), wR = smoothstep(.32, .62, w.z.add(edge.mul(.5))), wG = smoothstep(.3, .6, w.y.add(edge.mul(.5))), wP = smoothstep(.2, .7, w.w.add(edge.mul(.4)))
  const moss = mix(vec3(.13, .1, .055), vec3(.13, .15, .04), smoothstep(.36, .62, big.add(mid.mul(.3)))), lawn = mix(vec3(.12, .14, .04), vec3(.19, .17, .06), smoothstep(.4, .6, mid))
  const wet = smoothstep(WATER + .5, WATER + .1, positionWorld.y)
  let col = mix(moss, lawn, w.x).mul(duff.rgb.mul(2.2))
  col = mix(col, vec3(.17, .125, .08).mul(duff.rgb.mul(1.9)), wP.mul(.85)); col = mix(col, vec3(.34, .29, .225).mul(grav.rgb.mul(2)), wG); col = mix(col, vec3(.34, .31, .275).mul(rock.rgb.mul(1.9)).mul(big.mul(.7).add(.6)), wR)
  // under the trees: brown needles between the moss, in their shade; far off the woods' tops themselves, a birch here and there
  const floor = mix(vec3(.085, .055, .03), vec3(.075, .1, .022), smoothstep(.4, .6, big.mul(.6).add(mid.mul(.4)))).mul(duff.rgb.mul(2)), away = positionWorld.distance(cameraPosition)
  col = mix(col, mix(floor, floor.mul(.62), smoothstep(26, 34, positionWorld.xz.length())), under.x.mul(wR.oneMinus()).mul(.9))
  const tops = texture(S.tone, p.div(61)).depth(CSURF.duff.i).r.mul(.6).add(texture(S.tone, p.div(17)).depth(CSURF.duff.i).r.mul(.4)), crowns = mix(vec3(.02, .032, .017), vec3(.13, .085, .02), smoothstep(.44, .56, tops)).mul(tops.mul(1.4).add(.3))
  col = mix(col, crowns, under.y); col = mix(col, col.mul(.8), smoothstep(200, 600, away))
  // (the sea's bed: brown weed on stones, darker the deeper)
  col = mix(col, vec3(.05, .055, .03).mul(rock.rgb.mul(1.6)), smoothstep(WATER, WATER - .7, positionWorld.y))
  m.colorNode = vec4(col.mul(wet.mul(-.5).add(1)), 1)
  m.surfaceRough = mix(float(.97), float(.35), wet); m.roughnessNode = m.surfaceRough
  m.normalNode = normalMap(mix(mix(duffN, gravN, wG), rockN, wR), vec2(1.0))
  S.light(m, true)
  const sheet = new THREE.Mesh(g, m); sheet.name = 'land'; sheet.receiveShadow = true
  group.add(sheet)
  return group
}

// the grass: tufts in tiles, those further off than they are worth left out (update)
export function buildGrass(S, low, reduce, time) {
  const group = new THREE.Group(), r = rng(311), T = 7, tiles = new Map(); group.name = 'grass'
  const geos = [clumpGeometry({ blades: 9, height: .17, width: .013, spread: .13, lean: .5 }), clumpGeometry({ blades: 11, height: .42, width: .015, spread: .12, lean: .34, ear: .05, seed: 3 })]
  const step = low ? .34 : .185
  for (let x = -23; x < 23; x += step) for (let z = -26; z < 23; z += step) {
    const px = x + r() * step, pz = z + r() * step, k = lawnAt(px, pz), path = Math.max(pathAt(px, pz), pathAt(px, pz, true)), wild = sm(.35, .9, lump(px * .8, pz * .8) * .5 + .5) * sm(6, 12, Math.hypot(px, pz)) + sm(.12, .3, path) * sm(.6, .3, path) * .3
    const by = BOXED.some(([a, b, c, d]) => { const e = Math.max(a - px, px - b, c - pz, pz - d); return e > 0 && e < .28 })
    if (covered(px, pz) || path > .3 + r() * .3 || r() > (k > .05 ? .3 + k * .75 : .1) || Math.hypot(px - YARD.bil.x, pz - YARD.bil.z) < 2.6 || Math.hypot(px - YARD.eldstad.x, pz - YARD.eldstad.z) < 1.5 || groundAt(px, pz) < WATER + .5) continue
    const tall = by && r() < .5 || r() < wild * .3, key = Math.floor(px / T) + ',' + Math.floor(pz / T) + ',' + +tall
    if (!tiles.has(key)) tiles.set(key, [])
    tiles.get(key).push([px, groundAt(px, pz) - .012, pz, r() * 6.28, r.range(.65, 1.25), r()])
  }
  const m = S.plain({ side: THREE.DoubleSide })
  // (three multiplies the instance's own colour in)
  m.vertexColors = true; m.surfaceRough = float(.9); m.roughnessNode = m.surfaceRough
  // (lit as the lawn it stands on: a blade seen from behind is not black)
  m.normalNode = transformNormalToView(vec3(0, 1, 0))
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

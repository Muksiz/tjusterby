// What is seen from the cabin (world/cabin/cabinvista.js has where it all is): the woods close by and across the water, the sea,
// the houses on the shores and Sköldvik's refinery on the horizon. The trees, houses and lamps are the refinery level's own
// (assets/oil/), under the cabin's daylight instead of its night.
import { Fn, attribute, cameraPosition, exp, float, max, mix, normalize, positionWorld, pow, renderGroup, sin, smoothstep, texture, uniform, varying, vec2, vec3, vec4 } from 'three/tsl'
import * as THREE from 'three/webgpu'
import { WATER } from '../../world/cabin/cabinplan.js'
import { farTrees, houses, lee as leeOf, skyline, woods } from '../../world/cabin/cabinvista.js'
import { rng } from '../../world/geo.js'
import { noisePicture } from '../oil/air.js'
import { buildFires, buildGlows } from '../oil/glows.js'
import { farHouses, farWoods } from '../oil/land.js'
import { buildPlants } from '../oil/plants.js'

// The daylight those pieces ask for (as oil/air.js createAir: material, shade, veil, leafLight, hazeV). above, below: the
// sky's light and the ground's (home/surfaces.js uniforms); clear(p): how much comes through the air from p, 0..1
export function createDaylight({ above, below, haze, time, clear }) {
  const U = v => uniform(v).setGroup(renderGroup), noise = noisePicture()
  const u = { time, winter: U(0), px: U(.002), lamps: U(1), fire: [U(1), U(.8)], sun: U(new THREE.Color(0, 0, 0)), sunAt: U(new THREE.Vector3(0, 1, 0)), zenith: U(new THREE.Color(.3, .4, .6)) }
  const PI1 = 1 / Math.PI, sky = n => mix(below, above, n.y.mul(.5).add(.5))
  const air = dir => haze.add(u.sun.mul(pow(max(dir.dot(u.sunAt), 0), 12)).mul(.035))
  const lightOn = ({ n, wrap = .15, thin = 0, sun = float(1) }) => sky(n).add(u.sun.mul(max(n.dot(u.sunAt).add(wrap).div(1 + wrap), thin)).mul(sun)).mul(PI1)
  return {
    u, noise, lit: u.lamps, crown: vec3(.2, .13, .025), air,
    material(side = THREE.FrontSide) { const m = new THREE.MeshBasicNodeMaterial({ side }); m.fog = false; return m },
    veil: (col, p) => mix(air(normalize(p.sub(cameraPosition))), col, clear(p)),
    shade({ p, n, albedo, gloss = float(0), wrap = .15, thin = 0 }) {
      const H = normalize(normalize(cameraPosition.sub(p)).add(u.sunAt))
      return albedo.mul(lightOn({ n, wrap, thin })).add(u.sun.mul(pow(max(n.dot(H), 0), 40)).mul(gloss).mul(.12))
    },
    // (leaves let some of a low sun through from behind)
    leafLight: ({ n, sun }) => lightOn({ n, wrap: .6, thin: .3, sun }).mul(sun.mul(.35).add(.65)).mul(1.5),
    hazeV: p => vec4(air(normalize(p.sub(cameraPosition))), clear(p)),
    dispose() { noise.dispose() },
  }
}

// The sea over the ground's own grid (ground.js landGrid), so it knows how deep it is everywhere: clear over the stones at
// the shore, still water with a breeze across it farther out, the sun's road, and the far woods mirrored under their shores
// (level: how high it stands; mirrored(x, z): how near under a wooded shore, 0..1)
export function buildSea(air, land, { level = WATER, mirrored = leeOf(land.vista) } = {}) {
  const { xs, zs, ys, nx, nz } = land, deep = new Float32Array(nx * nz), lee = new Float32Array(nx * nz), pos = new Float32Array(nx * nz * 3), idx = []
  for (let j = 0, i = 0; j < nz; j++) for (let k = 0; k < nx; k++, i++) {
    const x = xs[k], z = zs[j]; pos.set([x, level, z], i * 3); deep[i] = Math.min(12, Math.max(-1, level - ys[i]))
    if (deep[i] > 0) lee[i] = mirrored(x, z)
    if (k && j) { const q = [i - nx - 1, i - 1, i, i - nx]; if (q.some(v => ys[v] < level + .05)) idx.push(q[0], q[1], q[2], q[0], q[2], q[3]) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('sea', new THREE.BufferAttribute(Float32Array.from({ length: nx * nz * 2 }, (_, i) => (i % 2 ? lee : deep)[i >> 1]), 2)); g.setIndex(idx)
  const { u, noise } = air, m = air.material(); m.transparent = true; m.depthWrite = false
  m.colorNode = Fn(() => {
    const p = positionWorld, t = u.time, v = p.sub(cameraPosition), l = v.length(), V = v.div(l).negate(), s = varying(attribute('sea', 'vec2')), d = s.x
    // (three sizes of ripple, the small ones only near by; a breeze lies in patches)
    const big = texture(noise, p.xz.mul(.0061).add(vec2(t.mul(.0011), t.mul(-.0007)))), breeze = smoothstep(.36, .64, big.x)
    const a = texture(noise, p.xz.mul(vec2(.034, .052)).add(vec2(t.mul(.006), t.mul(.011)))), b = texture(noise, p.xz.mul(vec2(.13, .21)).sub(vec2(t.mul(.017), t.mul(-.023)))), c = texture(noise, p.xz.mul(vec2(.51, .78)).add(vec2(t.mul(.05), t.mul(.037))))
    const near = exp(l.mul(-1 / 34)), mid = exp(l.mul(-1 / 190)), rough = breeze.mul(.75).add(.25)
    const lean = a.xy.sub(.5).mul(.3).mul(mid.mul(.75).add(.25)).add(b.yx.sub(.5).mul(.34).mul(mid)).add(c.xy.sub(.5).mul(.3).mul(near)).mul(rough)
    const n = normalize(vec3(lean.x, 1, lean.y)), nv = max(n.dot(V), .02), F = pow(float(1).sub(nv), 5).mul(.98).add(.02)
    const R0 = V.negate().reflect(n), R = normalize(vec3(R0.x, R0.y.abs().add(.015), R0.z))
    // what it mirrors: the haze low down, the blue higher up, and the woods on the shore behind it
    const sky = mix(air.air(R), u.zenith, smoothstep(.02, .55, R.y)), woods1 = vec3(.03, .035, .02).mul(air.shade({ p, n: vec3(0, .4, .9), albedo: vec3(1) })).mul(2)
    const wood = smoothstep(.05, .7, s.y.add(b.x.sub(.5).mul(.7))).mul(.72), mirror = mix(sky.mul(.86), mix(woods1, air.air(R), .28), wood)
    const sharp = mix(float(260), float(70), smoothstep(20, 400, l)), glint = u.sun.mul(pow(max(R.dot(u.sunAt), 0), sharp)).mul(mix(float(3.4), float(1.3), smoothstep(20, 400, l))).mul(wood.oneMinus())
    const E = air.shade({ p, n: vec3(0, 1, 0), albedo: vec3(1) }), body = mix(vec3(.085, .1, .055), vec3(.012, .03, .034), smoothstep(.2, 3.2, d)).mul(E)
    // (the edge laps: a thin wet line that comes and goes)
    const lap = sin(t.mul(.9).add(a.x.mul(14))).mul(.035).add(.07), foam = smoothstep(lap.add(.035), lap, d).mul(smoothstep(.0, .025, d)).mul(smoothstep(.42, .6, c.x)).mul(.2)
    const ice = smoothstep(.3, .55, u.winter.sub(big.w.mul(.4))), col = mix(body.mul(F.oneMinus()).add(mirror.mul(F)).add(glint).add(E.mul(foam)), E.mul(vec3(.62, .68, .74)).mul(b.x.mul(.3).add(.75)), ice)
    // (as much of the bed is hidden as the look at it runs through water: along the surface soon all of it)
    const cover = max(max(exp(max(d, 0).mul(-1.1).div(nv)).oneMinus(), F), foam).mul(smoothstep(0, .07, d))
    return vec4(air.veil(col, p), mix(cover, smoothstep(0, .05, d), ice))
  })()
  const mesh = new THREE.Mesh(g, m); mesh.name = 'water'; mesh.renderOrder = 1; mesh.frustumCulled = false
  return mesh
}

// Sköldvik across the strait: one mesh of drums, boxes and balls
function buildSkyline(air, parts) {
  const pos = [], nrm = [], col = [], idx = [], c = new THREE.Color(), M = new THREE.Matrix4(), v = new THREE.Vector3()
  const shapes = { drum: new THREE.CylinderGeometry(1, 1, 1, 10).translate(0, .5, 0), box: new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), ball: new THREE.SphereGeometry(1, 12, 8) }
  for (const q of parts) {
    const g = shapes[q.kind], P = g.attributes.position, N = g.attributes.normal, o = pos.length / 3
    if (q.kind === 'box') M.makeRotationY(q.a).scale(v.set(q.w, q.h, q.d)); else M.makeScale(q.r, q.kind === 'ball' ? q.r : q.h, q.r)
    M.setPosition(q.x, q.y, q.z); c.set(q.c)
    const turn = q.a ?? 0, cs = Math.cos(turn), sn = Math.sin(turn)
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i); nrm.push(v.x * cs + v.z * sn, v.y, v.z * cs - v.x * sn); col.push(c.r, c.g, c.b) }
    for (let i = 0; i < g.index.count; i++) idx.push(o + g.index.getX(i))
  }
  for (const g of Object.values(shapes)) g.dispose()
  const g = new THREE.BufferGeometry()
  for (const [k, a] of [['position', pos], ['normal', nrm], ['tint', col]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3))
  g.setIndex(idx)
  const m = air.material()
  m.colorNode = Fn(() => { const p = positionWorld, n = normalize(varying(attribute('normal', 'vec3'))), grime = texture(air.noise, vec2(p.x.add(p.z).mul(.02), p.y.mul(.011))).x; return vec4(air.veil(air.shade({ p, n, albedo: varying(attribute('tint', 'vec3')).mul(grime.mul(.8).add(.35)) }), p), 1) })()
  const mesh = new THREE.Mesh(g, m); mesh.name = 'skyline'
  return mesh
}

// Everything that grows and stands out there. update(eye, state) once a frame
export function buildVista(air, vista, { low = false } = {}) {
  const group = new THREE.Group(), r = rng(919), lights = []; group.name = 'vista'
  const plants = buildPlants(air, woods(vista, { low }), { low, autumn: true, shadows: true }); plants.group.name = 'woods'
  farWoods(air, farTrees(vista, { low }), vista.y, r, group); farHouses(air, houses(vista), lights, r, group)
  const far = skyline(vista)
  if (far.parts.length) group.add(buildSkyline(air, far.parts), buildFires(air, [], far.flares))
  // (the flames are lamps too, from so far off)
  for (const f of far.flares) lights.push({ x: f.x, y: f.y + 9, z: f.z, c: [1, .5, .18], s: 9, k: 2.2 })
  if (lights.length || far.lights.length) group.add(buildGlows(air, [], [...lights, ...far.lights], WATER))
  group.add(plants.group)
  return { group, plants, update: (eye, winter) => plants.update(eye, winter), dispose() { plants.dispose() } }
}

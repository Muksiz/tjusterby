// What the home's things are made of (issue #425). One material covers nearly everything: each vertex says which
// surface it is (wood, weave, plaster, tile…), how rough and how metallic, and a texture array holds each surface's
// tone and relief, painted here in code. So a room of a hundred things is still one draw call, on Låg too.
// The light that reaches a surface other than straight from the sun comes from probes baked offline (homelight.js).
import * as THREE from 'three/webgpu'
import {
  attribute, cameraWorldMatrix, float, Fn, getParallaxCorrectNormal, If, isolate, mix, normalMap, normalView, normalWorld, normalWorldGeometry, pmremTexture, positionViewDirection,
  positionWorld, renderGroup, roughness, smoothstep, texture, texture3D, uniform, uv, varying, vec2, vec3, vec4,
} from 'three/tsl'
import { WorldStandardMaterial } from '../../world/material.js'
import { LIGHT_GRID, LIGHT_SIZE, LIGHT_TOP, unpackLight } from '../../world/home/homelight.js'

// ---------- the surfaces ----------
// size: metres a picture covers, along and across; depth: its relief in metres; rough and metal: unless a piece says.
// grain: runs along the piece's longest side (else it lies as the room does, so tiles line up from piece to piece)
export const SURF = {
  plain: { i: 0, size: [1, 1], depth: .0006, rough: .6 },
  wood: { i: 1, size: [1.7, .42], depth: .0011, rough: .5, grain: true, vary: .1 },
  rough: { i: 2, size: [1.9, .4], depth: .0034, rough: .82, grain: true, vary: .15 },
  weave: { i: 3, size: [.2, .2], depth: .0016, rough: .93 },
  wool: { i: 4, size: [.34, .34], depth: .0075, rough: .97 },
  plaster: { i: 5, size: [1.6, 1.6], depth: .0028, rough: .9 },
  tile: { i: 6, size: [.6, .6], depth: .003, rough: .2 },
  stone: { i: 7, size: [1.3, 1.3], depth: .008, rough: .84 },
  brick: { i: 8, size: [.52, .52], depth: .011, rough: .9 },
  brushed: { i: 9, size: [.5, .25], depth: .00016, rough: .3, metal: .65, grain: true },
  leaf: { i: 10, size: [1, 1], depth: .02, rough: .5 },
  bark: { i: 11, size: [.9, .7], depth: .03, rough: .95, grain: true },
  wicker: { i: 12, size: [.22, .22], depth: .009, rough: .8 },
  soil: { i: 13, size: [.5, .5], depth: .03, rough: 1 },
  slate: { i: 14, size: [.9, .9], depth: .004, rough: .42 },
  sheet: { i: 15, size: [2.2, 2.2], depth: .003, rough: .42, metal: .12 },
}

// A lattice of random numbers that repeats, read smoothly between its points
const TABLE = new Float32Array(65536)
{ let s = 20425; for (let i = 0; i < TABLE.length; i++) { s = Math.imul(s, 1664525) + 1013904223 >>> 0; TABLE[i] = s / 4294967296 } }
export const at = (x, y, seed) => TABLE[(x * 157 + y * 8513 + seed * 3571) & 65535]
export function noise(u, v, nx, ny, seed) {
  const x = u * nx, y = v * ny, x0 = Math.floor(x), y0 = Math.floor(y)
  let a = x - x0, b = y - y0
  a *= a * (3 - 2 * a); b *= b * (3 - 2 * b)
  const xa = ((x0 % nx) + nx) % nx, ya = ((y0 % ny) + ny) % ny, xb = (xa + 1) % nx, yb = (ya + 1) % ny
  const p = at(xa, ya, seed), q = at(xa, yb, seed)
  return (p + (at(xb, ya, seed) - p) * a) * (1 - b) + (q + (at(xb, yb, seed) - q) * a) * b
}
export const cloud = (u, v, n, seed) => noise(u, v, n, n, seed) * .55 + noise(u, v, n * 2, n * 2, seed + 1) * .3 + noise(u, v, n * 5, n * 5, seed + 2) * .15
export const fr = x => x - Math.floor(x)
export const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
// how far (0..1) from the nearest of a sprinkling of points, and which
export function cellsAt(u, v, n, seed, out) {
  const x = u * n, y = v * n, x0 = Math.floor(x), y0 = Math.floor(y)
  let best = 9, second = 9, id = 0
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
    const cx = ((x0 + i) % n + n) % n, cy = ((y0 + j) % n + n) % n
    const d = Math.hypot(x0 + i + at(cx, cy, seed) - x, y0 + j + at(cx, cy, seed + 7) - y)
    if (d < best) { second = best; best = d; id = at(cx, cy, seed + 13) } else if (d < second) second = d
  }
  out.d = best; out.edge = second - best; out.id = id
}
const cell = { d: 0, edge: 0, id: 0 }

// Each surface: (u, v, o) sets o.h, its height 0..1; o.t, its tone round 1; o.w, warmer (+) or cooler; o.r, rougher
export const PAINT = [
  (u, v, o) => { const n = cloud(u, v, 24, 3); o.h = n; o.t = .985 + n * .03 },
  // planed pine and oak: arched growth rings, long streaks, short pores
  (u, v, o) => {
    const drift = (noise(u, v, 2, 2, 11) - .5) * .2 + (noise(u, v, 3, 3, 12) - .5) * .07
    const ring = fr((v + drift) * 13), line = step(0, .72, ring) * (1 - step(.82, 1, ring))
    const streak = noise(u, v, 4, 90, 13), pore = step(.8, .97, noise(u, v, 26, 170, 14)) * (.35 + line)
    o.h = .55 + streak * .3 - pore * .55 + line * .1
    o.t = 1.07 - line * .12 - streak * .1 - pore * .25; o.w = line * .5 + pore * .4; o.r = .06 - line * .08 + pore * .2
  },
  // sawn and weathered boards: saw marks, checks along the grain, knots
  (u, v, o) => {
    cellsAt(u, v, 3, 21, cell)
    const knot = cell.id > .55 ? 1 - step(.03, .2, cell.d) : 0
    const grain = noise(u + knot * .02, v + knot * .05, 6, 70, 22), saw = noise(u, v, 110, 6, 23)
    const check = step(.8, .93, noise(u, v, 5, 46, 24)) * step(.4, .6, noise(u, v, 7, 5, 25))
    o.h = .6 + grain * .25 + saw * .1 - check * .7 - knot * .15
    o.t = 1.04 + (grain - .5) * .32 + (cloud(u, v, 3, 26) - .5) * .3 - check * .45 - knot * .35; o.w = knot * .5 - .1; o.r = check * .1
  },
  // linen: two threads over and under
  (u, v, o) => {
    const n = 48, a = Math.sin(u * n * Math.PI), b = Math.sin(v * n * Math.PI), over = Math.sign(a * b)
    const x = Math.abs(over > 0 ? a : b), slub = noise(u, v, 6, 48, 31) * .5 + noise(u, v, 48, 6, 32) * .5
    o.h = .25 + x * .6 + (slub - .5) * .3; o.t = .84 + x * .2 + (slub - .5) * .2
  },
  // wool: looped tufts
  (u, v, o) => {
    cellsAt(u, v, 22, 41, cell)
    const loop = 1 - step(0, .72, cell.d), fibre = noise(u, v, 90, 90, 42)
    o.h = loop * .8 + fibre * .2; o.t = .8 + loop * .24 + (cell.id - .5) * .09 + fibre * .06
  },
  // rolled plaster
  (u, v, o) => {
    const big = cloud(u, v, 5, 51), fine = noise(u, v, 90, 90, 52) * .6 + noise(u, v, 170, 170, 53) * .4
    o.h = big * .5 + fine * .5; o.t = .972 + (big - .5) * .05 + fine * .05
  },
  // glazed tiles, 15 × 7.5 cm in a running bond
  (u, v, o) => {
    const row = Math.floor(v * 8), x = fr(u * 4 + (row % 2) * .5), y = fr(v * 8)
    const e = Math.min(Math.min(x, 1 - x) * 2, Math.min(y, 1 - y)), face = step(.018, .07, e)
    const id = at(Math.floor(u * 4 + (row % 2) * .5) % 4, row, 61)
    o.h = face * .85 + noise(u, v, 9, 9, 62) * .15; o.t = .72 + face * (.25 + id * .06); o.r = (1 - face) * .6 + id * .04
  },
  // concrete and field stone: stains, fine pits, hairlines
  (u, v, o) => {
    const stain = cloud(u, v, 4, 71), pit = step(.76, .9, noise(u, v, 60, 60, 72))
    cellsAt(u + stain * .06, v, 4, 73, cell)
    const crack = (1 - step(.0, .03, cell.edge)) * step(.45, .6, noise(u, v, 5, 5, 74))
    o.h = .5 + stain * .35 + noise(u, v, 100, 100, 75) * .12 - pit * .3 - crack * .4
    o.t = .84 + stain * .3 + noise(u, v, 80, 80, 76) * .07 - pit * .14 - crack * .2; o.r = pit * .1 - stain * .08
  },
  // bricks in mortar
  (u, v, o) => {
    const row = Math.floor(v * 8), x = fr(u * 2 + (row % 2) * .5), y = fr(v * 8), wob = noise(u, v, 40, 40, 81) * .03
    const e = Math.min(Math.min(x, 1 - x) * 3.6, Math.min(y, 1 - y)) + wob, face = step(.07, .17, e)
    const id = at(Math.floor(u * 2 + (row % 2) * .5) % 2, row, 82), fine = noise(u, v, 70, 70, 83)
    o.h = face * .75 + fine * .25; o.t = face ? .78 + id * .34 + fine * .13 : 1.25; o.w = face * (id - .4) * .5 - (1 - face) * .7
  },
  // brushed metal
  (u, v, o) => { const s = noise(u, v, 3, 220, 91) * .6 + noise(u, v, 7, 90, 92) * .4; o.h = s; o.t = .95 + s * .1; o.r = (s - .5) * .24 },
  // a leaf: u from the stem to the tip, v across, the midrib at .5 and veins sweeping forward
  (u, v, o) => {
    const d = Math.abs(v - .5) * 2, rib = 1 - step(.0, .06, d), s = fr(u * 9 - d * 1.5), vein = (1 - step(0, .16, Math.min(s, 1 - s))) * (1 - d * .5)
    o.h = .5 + (1 - vein) * .22 * step(0, .2, d) + rib * .3; o.t = .93 + cloud(u, v, 6, 101) * .16 + vein * .12 + rib * .3; o.w = vein * .1 + rib * .2; o.r = -.05 + vein * .1
  },
  // bark: plates between furrows
  (u, v, o) => {
    const w = (noise(u, v, 4, 6, 111) - .5) * .25, f = noise(u, v + w, 6, 22, 112) * .65 + noise(u, v, 22, 44, 113) * .35, p = step(.3, .6, f)
    o.h = p * .8 + noise(u, v, 60, 60, 114) * .2; o.t = .62 + p * .4 + (noise(u, v, 9, 9, 115) - .5) * .25; o.w = -p * .1
  },
  // woven cane and seagrass
  (u, v, o) => {
    const n = 8, row = Math.floor(v * n), x = u * n + (row % 2), strand = Math.abs(Math.sin(fr(v * n) * Math.PI)), hump = Math.abs(Math.sin(x * Math.PI / 2))
    const f = noise(u, v, 20, 80, 121)
    o.h = strand * (.35 + hump * .6); o.t = .55 + strand * (.25 + hump * .3) + (f - .5) * .16; o.w = (1 - strand) * .3
  },
  // earth: crumbs
  (u, v, o) => {
    cellsAt(u, v, 15, 131, cell)
    const c = 1 - step(0, .75, cell.d)
    o.h = c * .6 * (.4 + cell.id) + cloud(u, v, 9, 132) * .4; o.t = .62 + c * .32 + (cell.id - .5) * .4; o.w = .1
  },
  // slate floor tiles, 45 cm, honed
  (u, v, o) => {
    const x = fr(u * 2), y = fr(v * 2), e = Math.min(Math.min(x, 1 - x), Math.min(y, 1 - y)), face = step(.004, .014, e)
    const id = at(Math.floor(u * 2), Math.floor(v * 2), 141), cleft = noise(u, v, 5, 30, 142 + Math.floor(id * 3)) * .6 + cloud(u, v, 10, 143) * .4
    o.h = face * (.6 + cleft * .4); o.t = face ? .8 + id * .24 + (cleft - .5) * .3 : 1.45; o.w = face ? (id - .5) * .3 : 0; o.r = face ? (cleft - .5) * .25 : .5
  },
  // rolled sheet metal under paint: faint oil-canning and streaks of old rain
  (u, v, o) => {
    const wave = cloud(u, v, 4, 151), run = noise(u, v, 60, 3, 152)
    o.h = wave * .85 + noise(u, v, 120, 120, 153) * .15; o.t = .93 + (wave - .5) * .12 + (run - .5) * .14; o.r = (wave - .5) * .16 + run * .1
  },
]

// tone and roughness in one array, relief as normals in the other. A generator: each surface painted in its own turn
// (surf, painters: another place's own, cabin/surfaces.js)
export function* paintSurfaces(size, surf = SURF, painters = PAINT) {
  const LAYERS = painters.length, tone = new Uint8Array(size * size * 4 * LAYERS), relief = new Uint8Array(size * size * 4 * LAYERS)
  const h = new Float32Array(size * size), specs = Object.values(surf), o = {}
  const byte = x => Math.max(0, Math.min(255, Math.round(x)))
  for (let l = 0; l < LAYERS; l++) {
    const paint = painters[l], base = l * size * size * 4, [su, sv] = specs[l].size, { depth } = specs[l]
    for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) {
      o.h = .5; o.t = 1; o.w = o.r = 0
      paint((x + .5) / size, (y + .5) / size, o)
      h[i] = o.h
      const k = base + i * 4
      tone[k] = byte(o.t * (1 + o.w * .16) * 127.5); tone[k + 1] = byte(o.t * 127.5)
      tone[k + 2] = byte(o.t * (1 - o.w * .22) * 127.5); tone[k + 3] = byte((o.r + .5) * 255)
    }
    const ku = depth * size / su / 2, kv = depth * size / sv / 2, m = size - 1
    for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) {
      const nx = (h[y * size + (x - 1 & m)] - h[y * size + (x + 1 & m)]) * ku
      const ny = (h[(y - 1 & m) * size + x] - h[(y + 1 & m) * size + x]) * kv
      const n = 127.5 / Math.hypot(nx, ny, 1), k = base + i * 4
      relief[k] = byte(nx * n + 127.5); relief[k + 1] = byte(ny * n + 127.5); relief[k + 2] = byte(n + 127.5); relief[k + 3] = 255
    }
    yield
  }
  return { tone, relief }
}
function layers(data, size, anisotropy) {
  const t = new THREE.DataArrayTexture(data, size, size, data.length / (size * size * 4))
  t.format = THREE.RGBAFormat
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.magFilter = THREE.LinearFilter
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.anisotropy = anisotropy
  t.needsUpdate = true
  return t
}
function volume(data, format, size) {
  const t = new THREE.Data3DTexture(data, ...size)
  t.format = format
  t.minFilter = t.magFilter = THREE.LinearFilter
  t.unpackAlignment = 1
  t.needsUpdate = true
  return t
}

// ---------- the material ----------
const { IrradianceNode, LightingNode } = THREE

// where the rooms' picture is taken from, and the box it stands for
export const ROOM = { at: [.2, 2.9, .6], size: [9.4, 5.6, 11.4] }

// Mirrored light alone: what the walls give each other is in the probes, so the picture of the room round about is only
// for its shine, dimmed where the probes say little light comes from.
class Shine extends LightingNode {
  static get type() { return 'HomeShine' }
  constructor({ env, open, room, box }) { super(); this.env = env; this.open = open; this.room = room; this.box = box }
  setup(builder) {
    const r = positionViewDirection.negate().reflect(normalView)
    const dir = roughness.pow(4).mix(r, normalView).normalize().transformDirection(cameraWorldMatrix)
    // (indoors the picture is of a room this size round the point it was taken from: near walls slide as they should)
    const at = this.room ? getParallaxCorrectNormal(dir, this.box.size, this.box.at) : dir
    const seen = this.env.context({ getUV: () => at, getTextureLevel: () => roughness })
    // (what is as rough as cloth or plaster mirrors nothing one could make out: most of every picture is spared the look-up)
    If(roughness.lessThan(.7), () => { builder.context.radiance.addAssign(isolate(seen).mul(this.open(dir)).mul(smoothstep(.7, .5, roughness))) })
  }
}

export class HomeMaterial extends WorldStandardMaterial {
  static get type() { return 'HomeMaterial' }
  setupLightMap(builder) { return this.home ? new IrradianceNode(this.home.irradiance) : super.setupLightMap(builder) }
  setupEnvironment(builder) { return this.home?.env ? new Shine(this.home) : super.setupEnvironment(builder) }
  copy(source) { super.copy(source); this.home = source.home; return this }
}

const U = v => uniform(v).setGroup(renderGroup)
// Everything the home's materials share: the painted surfaces, the probes and the strength of each kind of light.
// light: the unpacked probes (homelight.js unpackLight), or null: evenly lit, as the tests and the bake itself have it.
// Another place than the home (cabin/surfaces.js) gives its own: grid: its probes' LIGHT_GRID and their numbers; box: the room
// mirrored, { at, size } as nodes; warmed(where): the node that says how strong the fires' light is there; packed: its
// meshes keep `finish` in bytes; atlas: a picture of all that is printed, that the pieces' `art` coordinates point into
export function createSurfaces({ size = 512, anisotropy = 4, light = null, painted = null, grid: GRID = LIGHT_GRID, gridSize = LIGHT_SIZE, box = { at: vec3(...ROOM.at), size: vec3(...ROOM.size) }, warmed = null, packed = false, atlas = null } = {}) {
  let art = painted
  if (!art) { const g = paintSurfaces(size); let s; do s = g.next(); while (!s.done); art = s.value }
  const tone = layers(art.tone, size, anisotropy), relief = layers(art.relief, size, anisotropy)
  const sky = light && volume(light.sky, THREE.RGBAFormat, gridSize), lamps = light && volume(light.lamps, THREE.RGBAFormat, gridSize), fire = light && volume(light.fire, THREE.RedFormat, gridSize)
  const own = [tone, relief, sky, lamps, fire, atlas].filter(Boolean)

  // the light of each kind: the sky from above and what the ground throws back, the lamps, the fires
  const skyAbove = U(new THREE.Color(1, 1, 1)), skyBelow = U(new THREE.Color(.6, .55, .45)), lampLight = U(new THREE.Color(0, 0, 0)), fireLight = U(new THREE.Color(0, 0, 0))
  const shine = U(1)
  // how much of its fire the wood stove has (0: out, summer), which is all the fire outside the sauna and its bathroom
  const hearth = U(1)

  const axis = (p, stretches) => {
    const n = stretches.reduce((s, c) => s + c[2], 0)
    return stretches.map(([a, b, c]) => p.sub(a).div(b - a).clamp(0, 1).mul(c / n)).reduce((a, b) => a.add(b))
  }
  // (a hand's length off the surface: the probe behind the wall is not to be asked)
  const where = varying(positionWorld.add(normalWorldGeometry.mul(.16)))
  const grid = vec3(axis(where.x, GRID.x), axis(where.y, GRID.y), axis(where.z, GRID.z))
  const probe = { sky: light ? texture3D(sky, grid).toVar() : vec4(.5, .5, .5, 1), lamps: light ? texture3D(lamps, grid).toVar() : vec4(.5, .5, .5, 0), fire: light ? texture3D(fire, grid).r : float(0) }
  // (stored as a square root; raised a little less than back again, for the light sun and sky throw about that the bake leaves out)
  const FALL = 1.55
  // what a probe says falls on a surface facing n: its amount, more on the side the light comes from
  const falls = (p, n, top) => p.a.pow(FALL).mul(top).mul(p.xyz.mul(2).sub(1).dot(n).mul(1.7).add(1).max(.06))
  const irradiance = Fn(() => {
    const n = normalWorld
    const day = falls(probe.sky, n, LIGHT_TOP.sky), up = n.y.mul(.5).add(.5)
    return mix(skyBelow, skyAbove, up).mul(day).add(lampLight.mul(falls(probe.lamps, n, LIGHT_TOP.lamps))).add(fireLight.mul(warmed ? warmed(where) : where.x.lessThan(-1.4).and(where.z.lessThan(-1.6)).select(1, hearth)).mul(probe.fire.pow(FALL).mul(LIGHT_TOP.fire)))
  })()
  const open = dir => falls(probe.sky, dir, LIGHT_TOP.sky).mul(1.6).add(.25).min(1).mul(shine)

  const which = packed ? attribute('finish', 'vec4').mul(vec4(255, 1, 1, 2.55)) : attribute('finish', 'vec4')
  // Interpolation can leave even a constant ID just below its integer. Truncating 4.999999 selects wool instead of plaster.
  const layer = which.x.round()
  const at = texture(tone, uv()).depth(layer)
  const both = []
  const surface = {
    uniforms: { skyAbove, skyBelow, lampLight, fireLight, shine, hearth },
    // env: the picture mirrored in what shines (setEnv): one node, so every material follows it
    env: null, garden: null, lights: null, probe, falls,
    // (the painted layers themselves, for a material that mixes several: the cabin's ground)
    tone, raised: relief,
    setEnv(room, garden = room) {
      if (this.env) { this.env.value = room; this.garden.value = garden } else { this.env = pmremTexture(room); this.garden = pmremTexture(garden) }
    },
    // The material of a merged mesh made of pieces (piece below). opts: any MeshStandardMaterial parameter;
    // leafy: two-sided; relief: false for none;
    // outside: mirrors the garden, not the rooms
    mat({ leafy = false, relief: raised = true, outside = false, ...opts } = {}) {
      const m = new HomeMaterial({ vertexColors: true, ...opts })
      m.colorNode = vec4(atlas ? at.rgb.mul(2).mul(texture(atlas, attribute('art', 'vec2')).rgb) : at.rgb.mul(2), 1)
      m.surfaceRough = which.y.add(at.a.sub(.5)).clamp(.05, 1)
      m.roughnessNode = m.surfaceRough
      m.metalnessNode = which.z
      if (raised) m.normalNode = normalMap(texture(relief, uv()).depth(layer), vec2(which.w))
      if (leafy) m.side = THREE.DoubleSide
      return this.light(m, outside)
    },
    // the two-sided material most small things share, in the rooms or in the garden: one shader to compile for them all
    both(outside = false) { return both[+outside] ??= this.mat({ leafy: true, outside }) },
    // let any of the scene's own standard materials (a picture, a screen, the lawn) take the home's light
    light(m, outside = false) {
      m.home = { irradiance, open, env: outside ? this.garden : this.env, room: !outside, box }
      m.lightsNode = this.lights
      return m
    },
    // a plain standard material (glass, a picture) without the painted surfaces: hand it to light() for the home's light
    plain: opts => new HomeMaterial(opts),
    // something that shines by itself: lamps, flames
    glow: (color, opts = {}) => new WorldStandardMaterial({ vertexColors: true, roughness: .4, emissive: color, emissiveIntensity: 1, ...opts }),
    dispose() { for (const t of own) t.dispose() },
  }
  return surface
}

// The probes, baked by scripts/homelight.js. Without them the home is evenly lit
export async function loadLight(url, count) {
  try {
    const r = await fetch(url)
    if (!r.ok) throw new Error(`${r.status}`)
    const raw = await new Response(r.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()
    return unpackLight(new Uint8Array(raw), count)
  } catch (err) { console.error('home light', err); return null }
}

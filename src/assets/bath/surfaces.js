// What the simhall is made of (issue #427). Two shaders cover nearly all of it: tiles, drawn by arithmetic so their
// joints stay sharp close by and melt together far off, and the home's painted surfaces (home/surfaces.js) for the rest.
// Each vertex says which it is and where in the baked light (bathlight.js) it stands. On top: the net of light the sun
// throws through the water, the water's colour over what lies in it, and the shine of wet floors.
import * as THREE from 'three/webgpu'
import {
  attribute, cameraPosition, cameraViewMatrix, cameraWorldMatrix, cubeTexture, dFdx, dFdy, exp, float, floor, Fn, fract, If, max, min, mix, normalMap, normalView, normalWorld, output, positionViewDirection,
  positionLocal, positionWorld, renderGroup, roughness, screenUV, select, sin, smoothstep, texture, texture3D, uniform, uv, varying, vec2, vec3, vec4,
} from 'three/tsl'
import { WorldStandardMaterial } from '../../world/material.js'
import { paintSurfaces, SURF } from '../home/surfaces.js'
import { LIGHT_SIZE, LIGHT_TOP } from '../../world/bath/bathlight.js'
import { WATER } from '../../world/bath/bathplan.js'
import { causticMap, waveMap } from './waves.js'
import { signSheet } from './signs.js'
import { wildMaps } from './wilds.js'
import { greensTexture } from './greens.js'

const { IrradianceNode, LightingNode } = THREE
const U = v => uniform(v).setGroup(renderGroup)
// layers: 0 what every camera sees, 2 what only the eye and the rooms' pictures see (floors, pools: the mirrored camera
// under the water would look at them from below), 3 the water itself, for the eye alone
// (out of doors: the sky's share of the light, so much less than the sun's that shadows show through the glass)
export const OUT = .27
export const FLOORS = 2, WATERS = 3
export const TILE = { grid: 16, bond: 17, hex: 18, penny: 19, scale: 20 }

function layers(data, size, anisotropy) {
  const t = new THREE.DataArrayTexture(data, size, size, data.length / size / size / 4)
  Object.assign(t, { format: THREE.RGBAFormat, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy, needsUpdate: true })
  return t
}
function volume(data, format) {
  const t = new THREE.Data3DTexture(data, ...LIGHT_SIZE)
  Object.assign(t, { format, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1, needsUpdate: true })
  return t
}
function flat(data, size, format, anisotropy = 4) {
  const t = new THREE.DataTexture(data, size, size, format)
  Object.assign(t, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, unpackAlignment: 1, anisotropy, needsUpdate: true })
  return t
}

// Mirrored light: the picture of the room the eye is in, for what stands in it; elsewhere what the probes say of that way
class Shine extends LightingNode {
  static get type() { return 'BathShine' }
  constructor(S) { super(); this.S = S }
  setup(builder) {
    const r = positionViewDirection.negate().reflect(normalView)
    const dir = roughness.pow(4).mix(r, normalView).normalize().transformDirection(cameraWorldMatrix)
    builder.context.radiance.addAssign(this.S.mirrored(dir, roughness).mul(this.S.uniforms.shine))
  }
}
export class BathMaterial extends WorldStandardMaterial {
  static get type() { return 'BathMaterial' }
  setupLightMap(builder) { return this.bath ? new IrradianceNode(this.bath.irradiance) : super.setupLightMap(builder) }
  setupEnvironment(builder) { return this.bath?.shiny ? new Shine(this.bath) : super.setupEnvironment(builder) }
  copy(source) { super.copy(source); this.bath = source.bath; return this }
}

const hash = p => fract(sin(p.x.mul(127.1).add(p.y.mul(311.7))).mul(43758.5453))
// Tiles by arithmetic. p: metres along the surface; kind (TILE), size: how they are laid and how big (metres). Joints are
// as wide as they are or as the pixel is, whichever is more, and fade to their share of the wall far off. Returns how much
// of a joint is here, the tile's own number 0..1, and which way its face looks
const tiles = Fn(([p, kind, size]) => {
  const d1 = dFdx(p).abs(), d2 = dFdy(p).abs(), fw = max(max(d1.x, d2.x), max(d1.y, d2.y)).toVar()
  const cell = vec2(0).toVar(), away = vec2(0).toVar(), d = float(0).toVar(), g = size.mul(.012).add(.0011).toVar(), gaps = float(3.6).toVar()
  If(kind.lessThan(17.5), () => {
    const bond = kind.greaterThan(16.5), wide = select(bond, size.mul(2), size), row = floor(p.y.div(size))
    const x = p.x.div(wide).add(select(bond, fract(row.mul(.5)), 0)), f = vec2(fract(x), fract(p.y.div(size))), e = min(f, f.oneMinus()).mul(vec2(wide, size))
    cell.assign(vec2(floor(x), row)); d.assign(min(e.x, e.y))
    away.assign(select(e.x.lessThan(e.y), vec2(f.x.sub(.5).sign(), 0), vec2(0, f.y.sub(.5).sign())))
  }).ElseIf(kind.lessThan(19.5), () => {
    // hexagons, and round pennies in the same places
    const q = p.div(size), r = vec2(1, 1.7320508), h = r.mul(.5), u = q.sub(r.mul(floor(q.div(r)))).sub(h), w = q.sub(h), v = w.sub(r.mul(floor(w.div(r)))).sub(h)
    const n = select(u.dot(u).lessThan(v.dot(v)), u, v).toVar(), m = n.abs(), penny = kind.greaterThan(18.5)
    cell.assign(floor(q.sub(n).mul(2).add(.5)))
    d.assign(float(.5).sub(select(penny, n.length().mul(1.06), max(m.x.mul(.5).add(m.y.mul(.8660254)), m.x))).mul(size))
    away.assign(n.div(n.length().max(.001)))
    gaps.assign(select(penny, 14, 3.6))
  }).Else(() => {
    // fish scales: rows of half rounds, each over the one above it
    const q = p.div(size), row = floor(q.y.mul(2)), at = r => { const x = q.x.sub(fract(r.mul(.5))); return vec2(fract(x).sub(.5), q.y.sub(r.mul(.5))) }
    const low = at(row.add(1)), high = at(row), first = low.length().lessThan(.5), n = select(first, low, high).toVar(), r = select(first, row.add(1), row)
    cell.assign(vec2(floor(q.x.sub(fract(r.mul(.5)))), r))
    d.assign(min(float(.5).sub(n.length()), select(first, float(1), low.length().sub(.5))).mul(size))
    away.assign(n.div(n.length().max(.001)))
    gaps.assign(4.5)
  })
  const far = smoothstep(.22, .75, fw.div(size)), line = mix(smoothstep(g.sub(fw.mul(.7)), g.add(fw.mul(.7)).add(.0004), d).oneMinus(), g.mul(gaps).div(size).min(1), far)
  const h = hash(cell), h2 = hash(cell.add(17.3))
  // (each a hair off true, its glaze run thinner at the edges: that is what makes a tiled wall glitter)
  const lip = away.mul(smoothstep(g, g.add(fw).add(min(size.mul(.1), .006)), d).oneMinus()).mul(.34)
  return vec4(line, h, vec2(h.sub(.5), h2.sub(.5)).mul(.03).add(lip).mul(far.oneMinus()))
})

export function createBathSurfaces({ size = 512, anisotropy = 4, light = null, painted = null, quality = 'high' } = {}) {
  let art = painted
  if (!art) { const g = paintSurfaces(size); let s; do s = g.next(); while (!s.done); art = s.value }
  const tone = layers(art.tone, size, anisotropy), relief = layers(art.relief, size, anisotropy)
  const waveTex = flat(waveMap(256), 256, THREE.RGBAFormat), netTex = flat(causticMap(256), 256, THREE.RedFormat)
  const sky = light && volume(light.sky, THREE.RGBAFormat), lampTex = light && volume(light.lamps, THREE.RGBAFormat), ways = light && volume(light.ways, THREE.RGBAFormat), glimTex = light && volume(light.glim, THREE.RedFormat)
  const own = [tone, relief, waveTex, netTex, sky, lampTex, ways, glimTex].filter(Boolean)
  const uniforms = {
    // the open sky's light (skylight: its colour and strength), the lamps', how much of them burn by day
    skyLight: U(new THREE.Color(1, 1, 1)), lampLight: U(new THREE.Color(1, 1, 1)), lamps: U(.3), shine: U(1), pictured: U(0), mirror: U(0), mirrorY: U(0), snow: U(0), eyeLevel: U(0), glow: U(0), haze: U(new THREE.Vector4(.7, .8, .74, 0)), skyBelow: U(new THREE.Color(.4, .4, .3)),
    sunLight: U(new THREE.Color(0, 0, 0)), sunWay: U(new THREE.Vector3(0, 1, 0)), sunK: U(0), time: U(0), wave: U(1),
    // the eye under water: 1, and the colour round it
    under: U(0), murk: U(new THREE.Vector4(.1, .6, .7, .15)),
  }
  const { time } = uniforms

  // ---------- the light ----------
  const where = attribute('probe', 'vec4'), here = varying(where.xyz), always = varying(where.w)
  const a = light ? texture3D(sky, here).toVar() : vec4(.62, .62, .62, .5), b = light ? texture3D(lampTex, here).toVar() : vec4(.5, .5, .5, .5), c = light ? texture3D(ways, here).toVar() : vec4(.5, .7, .5, .5)
  const lampWay = vec3(a.a, b.a, c.a).mul(2).sub(1), burn = max(uniforms.lamps, always)
  // (the eye takes a room's own tint for white, half way: a white wall in a green hall stays a white wall)
  const paler = c => mix(c, vec3(c.dot(vec3(.3, .55, .15))), .5)
  const day = paler(a.rgb.mul(a.rgb)).mul(LIGHT_TOP.sky).mul(uniforms.skyLight), lit = paler(b.rgb.mul(b.rgb)).mul(LIGHT_TOP.lamps).mul(uniforms.lampLight).mul(burn)
  const falls = n => day.mul(c.xyz.mul(2).sub(1).dot(n).mul(1.5).add(1).max(.24)).add(lit.mul(lampWay.dot(n).mul(1.5).add(1).max(.24)))
  // the net of light: two of them sliding over each other, lit only where both are
  const net = (p, k = .23) => min(texture(netTex, p.mul(k).add(vec2(time.mul(.021), time.mul(.013)))).r, texture(netTex, p.mul(k * .83).add(vec2(time.mul(-.017), time.mul(.019)).add(.37))).r).mul(5.6)
  // (how far under the water it lies in; what lies in none: far over)
  const raw = varying(attribute('color', 'vec4')), deep = raw.a.mul(30).sub(10).sub(positionWorld.y)
  // (under the water, as the sun slants through it)
  const netAt = net(positionWorld.xz.add(uniforms.sunWay.xz.div(uniforms.sunWay.y.max(.25)).mul(deep)))
  const wetNet = mix(float(1), netAt, smoothstep(0, .35, deep).mul(.85)).toVar()
  const irradiance = (() => {
    const n = normalWorld, base = falls(n)
    // (over the water: what it throws back up, wandering over walls and ceilings)
    const glim = light ? texture3D(glimTex, here).r : float(.3)
    const over = net(positionWorld.xz.add(vec2(positionWorld.y.mul(.8), positionWorld.y.mul(-.55))), .17).sub(.55).mul(glim).mul(n.y.mul(-.35).add(.65)).mul(uniforms.glow.mul(.7).add(1.1)).toVar()
    // (as the lamps in the water take over from the day it comes from below, and is the water's own colour)
    const dance = mix(vec3(1), vec3(.55, 1.1, 1.18), uniforms.glow.mul(glim).mul(.6)).mul(over.add(1).max(.55))
    return base.mul(select(deep.greaterThan(0), wetNet.sub(1).mul(.55).add(1).toVec3(), dance))
  })()

  // ---------- what each vertex says ----------
  const fin = varying(attribute('finish', 'vec4').mul(255)), kind = floor(fin.x.add(.5)), colour = raw.rgb
  const S = {
    uniforms, falls, net, irradiance, waveTex, netTex, own, quality, lights: null, room: null, shiny: true,
    roomBox: { at: U(new THREE.Vector3()), mid: U(new THREE.Vector3()), half: U(new THREE.Vector3(1, 1, 1)) },
    mirrorTex: null, pictures: [],
    // the sun's own colour, as it reaches things under water
    sunNode: uniforms.sunLight.mul(select(deep.greaterThan(0), wetNet, 1)),
    setRoom(t) { S.room = t; for (const p of S.pictures) p.value = t },
    setMirror(t) { S.mirrorTex = t },
    // tiled: the shells' and the pools' material. floor: takes the mirrored picture; basin: lies in the water
    tiled({ floor: ground = false, basin = false, ...opts } = {}) {
      const m = new BathMaterial(opts), g = tiles(uv(), kind, fin.w.mul(.01)).toVar(), line = g.x, vary = fin.z.div(255)
      const grout = mix(colour, vec3(.74, .73, .7), .3).mul(mix(.8, .66, smoothstep(.2, .7, colour.g)))
      // the glaze: pooled a little here and there within the tile, and runny: the light bends over it
      const run = texture(waveTex, uv().mul(3.1).add(g.y.mul(7.3))).toVar()
      let col = mix(colour.mul(g.y.sub(.5).mul(vary).mul(1.5).add(1)).mul(run.r.sub(.5).mul(vary).mul(.5).add(1)), grout, line), rough = mix(fin.y.div(255), float(.75), line)
      let tilt = g.zw.add(run.rg.sub(.5).mul(.05).mul(line.oneMinus()))
      if (ground) {
        // wet where feet have been: a film that fills the joints, darkens and mirrors
        const film = smoothstep(.46, .6, texture(waveTex, positionWorld.xz.mul(.043)).r.mul(.6).add(texture(waveTex, positionWorld.xz.mul(.19)).g.mul(.4))).toVar()
        col = col.mul(film.mul(-.13).add(1)); rough = mix(rough, float(.05), film.mul(.85)); tilt = tilt.mul(film.mul(-.75).add(1))
        m.film = film
      }
      m.colorNode = vec4(col, 1)
      m.roughnessNode = rough
      m.normalNode = normalMap(vec3(tilt.mul(.5).add(.5), 1), vec2(1))
      m.metalnessNode = float(0)
      return S.dress(m, { ground, basin })
    },
    // the painted surfaces: furniture, plaster, wood. leafy: two-sided
    painted({ leafy = false, basin = false, floor: ground = false, ...opts } = {}) {
      const m = new BathMaterial(opts), seen = texture(tone, uv()).depth(kind)
      m.colorNode = vec4(colour.mul(seen.rgb.mul(2)), 1)
      m.roughnessNode = fin.y.div(255).add(seen.a.sub(.5)).clamp(.05, 1)
      m.metalnessNode = fin.z.div(255)
      m.normalNode = normalMap(texture(relief, uv()).depth(kind), vec2(fin.w.mul(.01)))
      if (leafy) m.side = THREE.DoubleSide
      return S.dress(m, { basin, ground })
    },
    // the same by the jungle lake, where soil is a litter of leaves with moss in it, and stone is rock (wilds.js), laid from
    // three sides so that nothing stretches over a boulder
    wild() {
      const m = new BathMaterial(), side = quality === 'low' ? 256 : 512, maps = S.wilds ??= layers(wildMaps(side), side, anisotropy), seen = texture(tone, uv()).depth(kind)
      if (!own.includes(maps)) own.push(maps)
      const p = positionWorld, n = varying(attribute('normal', 'vec3')).normalize(), is = k => kind.sub(k).abs().lessThan(.5).select(float(1), float(0)), rock = is(SURF.stone.i).toVar(), soil = is(SURF.soil.i).toVar(), pick = (a, b, c) => mix(mix(a, b, soil), c, rock)
      const wide = texture(waveTex, p.xz.mul(.031)).r.mul(.6).add(texture(waveTex, p.xz.mul(.13).add(.4)).g.mul(.4)).toVar(), fine = texture(waveTex, p.xz.mul(.9).add(p.y.mul(.7))).r
      // the litter, twice over at an angle, so that its square never shows
      const q = p.xz, turn = vec2(q.x.mul(.8).sub(q.y.mul(.6)), q.x.mul(.6).add(q.y.mul(.8)))
      const l1 = texture(maps, q.div(1.5)).depth(0), l2 = texture(maps, turn.div(1.9).add(.31)).depth(0), other = smoothstep(.46, .54, texture(waveTex, q.mul(.21)).g.add(l1.r.sub(l2.r).mul(.25))).toVar(), l = mix(l1, l2, other).toVar()
      const s2 = l2.gb.sub(.5), slope = mix(l1.gb.sub(.5), vec2(s2.x.mul(.8).add(s2.y.mul(.6)), s2.y.mul(.8).sub(s2.x.mul(.6))), other).mul(2)
      const mossy = smoothstep(.45, .62, wide.add(fine.sub(.5).mul(.22)).add(l.r.mul(.1))).toVar()
      const leafy2 = mix(mix(vec3(.12, .058, .024), vec3(.32, .175, .062), smoothstep(.1, .5, l.a)), vec3(.1, .15, .028), smoothstep(.62, .8, l.a))
      const ground = mix(mix(vec3(.05, .034, .02), leafy2, smoothstep(.02, .08, l.a)).mul(l.r.mul(2.1)), vec3(.055, .115, .018).mul(l.r.mul(1.1).add(fine.mul(.9)).add(.3)), mossy.mul(.78))
      // the rock
      const w = n.abs().pow(vec3(4)).toVar(), k = w.div(w.x.add(w.y).add(w.z)).toVar(), R = 2.3
      const rx = texture(maps, p.zy.div(R)).depth(1), ry = texture(maps, p.xz.div(R)).depth(1), rz = texture(maps, p.xy.div(R)).depth(1), rr = rx.mul(k.x).add(ry.mul(k.y)).add(rz.mul(k.z)).toVar()
      const lean = vec3(0, rx.b, rx.g).sub(vec3(0, .5, .5)).mul(k.x).add(vec3(ry.g, 0, ry.b).sub(vec3(.5, 0, .5)).mul(k.y)).add(vec3(rz.g, rz.b, 0).sub(vec3(.5, .5, 0)).mul(k.z)).mul(2.4)
      const damp = smoothstep(.34, .02, p.y.add(rr.r.mul(.16))), green = smoothstep(.5, .78, n.y.mul(.62).add(wide.mul(.34)).add(rr.r.oneMinus().mul(.3))).mul(damp.oneMinus()).toVar()
      const bare = mix(colour.mul(mix(vec3(1.06, .98, .86), vec3(.86, .96, 1), wide)).mul(rr.r.mul(1.75).add(.06)), vec3(.4, .43, .33), rr.a.mul(.5)).mul(damp.mul(-.5).add(1))
      const stone = mix(bare, vec3(.06, .12, .02).mul(l.r.mul(.8).add(fine).add(.35)), green.mul(.88))
      m.colorNode = vec4(pick(colour.mul(seen.rgb.mul(2)), ground, stone), 1)
      m.roughnessNode = pick(fin.y.div(255).add(seen.a.sub(.5)).clamp(.05, 1), float(.93), mix(float(.84), float(.3), damp))
      m.metalnessNode = fin.z.div(255)
      const own3 = v => cameraViewMatrix.mul(vec4(v.normalize(), 0)).xyz.normalize()
      m.normalNode = pick(normalMap(texture(relief, uv()).depth(kind), vec2(fin.w.mul(.01))), own3(n.add(vec3(slope.x, 0, slope.y).mul(mossy.mul(-.5).add(1)))), own3(n.add(lean.mul(green.mul(-.6).add(1))))).normalize()
      return S.dress(m)
    },
    // the hall's light for any of the materials, and what water does to it
    dress(m, { basin = false, ground = false } = {}) {
      m.bath = S; m.lightsNode = S.lights
      if (basin) m.outputNode = S.sunk(output)
      else if (ground && S.mirrorTex) m.outputNode = S.wet(output, m.film)
      return m
    },
    // under the water, seen from over it: the farther through it, the more of its own colour
    sunk(o) {
      const mk = varying(attribute('murk', 'vec4')), eye = cameraPosition.y.sub(raw.a.mul(30).sub(10)), below = deep.max(0)
      const way = positionWorld.sub(cameraPosition).length().mul(below.div(eye.add(below).max(.02))).mul(select(eye.greaterThan(0), 1, 0))
      const k = way.mul(mk.a).toVar(), T = exp(k.negate().mul(vec3(1.25).sub(mk.rgb)).mul(2.2)), glow = irradiance.mul(uniforms.glow.mul(.95).add(.36))
      return vec4(o.rgb.mul(T).add(mk.rgb.mul(mk.rgb).mul(glow).mul(exp(k.mul(-1.6)).oneMinus())), o.a)
    },
    // a wet floor's mirror: the water's own picture, blurred and shaken by the tiles
    wet(o, film = float(0)) {
      const cos = positionViewDirection.dot(normalView).max(0), F = cos.oneMinus().pow(4).mul(.5).add(.045)
      const n = cameraViewMatrix.transpose().mul(vec4(normalView, 0)).xyz
      const at = vec2(screenUV.x.add(n.x.mul(.12)), screenUV.y.oneMinus().add(n.z.mul(.12)))
      const seen = texture(S.mirrorTex, at).level(1.6).rgb
      const k = F.mul(uniforms.mirror).mul(smoothstep(.55, .1, fin.y.div(255)).mul(film.mul(.75).add(.25))).mul(smoothstep(.09, .03, positionWorld.y.sub(uniforms.mirrorY).add(WATER).abs()))
      return vec4(o.rgb.mul(k.oneMinus()).add(seen.mul(k)), o.a)
    },
    // plants, cut out of the painted sheet (greens.js): two-sided, lit the way they say, a little of the light through them
    foliage({ outside = false } = {}) {
      const m = new BathMaterial({ side: THREE.DoubleSide }), t = S.greens(), seen = texture(t, uv()), sway = fin.z.div(255), lit = outside ? mix(uniforms.skyBelow, uniforms.skyLight, normalWorld.y.mul(.5).add(.5)).mul(OUT) : irradiance
      const look = seen.rgb.mul(colour).toVar()
      m.colorNode = vec4(outside ? mix(look, vec3(.86, .91, .98), uniforms.snow.mul(.7)) : look, 1)
      m.maskNode = seen.a.greaterThan(.42)
      // (out there all normals point up and all eyes look level: a shine would turn whole trees white)
      m.roughnessNode = float(outside ? 1 : .52); m.metalnessNode = float(0); if (outside) m.envMapIntensity = 0
      m.positionNode = S.breeze(sway)
      m.normalNode = cameraViewMatrix.mul(vec4(varying(attribute('normal', 'vec3')), 0)).xyz.normalize()
      m.emissiveNode = look.mul(vec3(1.15, 1.2, .7)).mul(lit).mul(fin.w.mul(.01)).mul(.2)
      if (outside) { m.bath = { irradiance: lit, shiny: false }; m.lightsNode = S.lights; return m }
      return S.dress(m)
    },
    greens: () => S.sheet ??= (own.push(S.sheet = greensTexture(quality === 'low' ? 256 : 512, anisotropy)), S.sheet),
    breeze(sway) { const p = positionLocal, w = time.mul(1.15).add(p.x.mul(.73)).add(p.z.mul(.61)); return p.add(vec3(sin(w).add(sin(w.mul(2.3).add(p.y)).mul(.4)), sin(w.mul(1.7)).mul(.25), sin(w.mul(.8).add(1.7))).mul(sway.mul(.045))) },
    // (what throws their shadows)
    foliageCaster() { const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }); m.maskNode = texture(S.greens(), uv()).a.greaterThan(.42); m.positionNode = S.breeze(fin.z.div(255)); return m },
    // panes: a hint of green, and what they mirror
    glass() {
      const m = new BathMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide })
      m.forceSinglePass = true
      m.colorNode = vec4(.72, .86, .84, 1); m.roughnessNode = float(.04); m.metalnessNode = float(0)
      const cos = positionViewDirection.dot(normalView).abs()
      m.opacityNode = cos.oneMinus().pow(4).mul(.42).add(.07)
      return S.dress(m)
    },
    // printed things: the sheet of signs (signs.js), lit by the room, or their own light where finish says so
    sign() {
      const m = new BathMaterial(), t = signSheet(), seen = texture(t, uv())
      own.push(t)
      m.colorNode = vec4(seen.rgb, 1); m.roughnessNode = float(.45); m.emissiveNode = seen.rgb.mul(fin.y.div(255)).mul(1.6)
      return S.dress(m)
    },
    // out of doors: lit by the whole sky, not by probes
    outdoor(opts = {}) {
      const m = new BathMaterial(opts), seen = texture(tone, uv()).depth(kind), up = normalWorld.y.mul(.5).add(.5)
      m.colorNode = vec4(mix(colour.mul(seen.rgb.mul(2)), vec3(.86, .91, .98), uniforms.snow.mul(smoothstep(.25, .7, normalWorld.y)).mul(.94)), 1); m.roughnessNode = float(.9); m.metalnessNode = float(0)
      m.bath = { irradiance: mix(uniforms.skyBelow, uniforms.skyLight, up).mul(OUT), shiny: false }
      m.lightsNode = S.lights
      return m
    },
    // lamps and signs: their own light. tint: which uniform dims them by day (null: none)
    glow({ map = null, steady = false, ...opts } = {}) {
      const m = new THREE.MeshBasicNodeMaterial(opts), k = steady ? float(1) : max(uniforms.lamps, always).mul(.85).add(.15)
      m.colorNode = vec4(colour.mul(fin.y.div(255).mul(6)).mul(k).mul(map ? texture(map, uv()).rgb : 1), 1)
      return m
    },
    mirrored: (way, rough) => Fn(() => {
      const dir = way.toVar(), soft = falls(dir).mul(.55).toVar()
      if (!S.room) return soft
      const { at, half, mid } = S.roomBox, p = positionWorld.sub(mid), room = half.sub(p.abs())
      const inside = uniforms.pictured.mul(smoothstep(-.12, 0, min(room.x, min(room.y, room.z))))
      // (the picture is of a room this big round the point it was taken from: near walls slide as they should)
      const safe = select(dir.abs().lessThan(1e-4), vec3(1e-4), dir), far = max(half.sub(p).div(safe), half.negate().sub(p).div(safe)), t = min(far.x, min(far.y, far.z)).max(0)
      If(inside.greaterThan(.001).and(float(rough).lessThan(.62)), () => {
        const shot = cubeTexture(S.room, positionWorld.add(dir.mul(t)).sub(at), float(rough).mul(7).min(6)), seen = shot.rgb
        S.pictures.push(shot)
        // (how sharp it is: with a plain number worked out here, as Firefox's WebGPU refuses a shader with a smoothstep() of numbers only)
        const k = typeof rough === 'number' ? Math.max(0, Math.min(1, (.62 - rough) / .2)) : null
        soft.assign(mix(soft, seen, inside.mul(k === null ? smoothstep(.62, .42, rough) : k * k * (3 - 2 * k))))
      })
      return soft
    })(),
    dispose() { for (const t of own) t.dispose() },
  }
  return S
}
export { SURF }

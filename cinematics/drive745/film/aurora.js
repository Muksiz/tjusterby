// The intro film's northern lights. The game's own (world/nightfx.js) are painted on the sky and cheap enough to run every
// frame; these are for the rendered film: curtains that really hang over the land, folded sheets of light with their rays
// standing in them, seen from below. So the folds draw together towards the horizon, a sheet seen along its edge is
// brighter than one seen from the front (one looks through more of it), and the rays lean apart overhead.
//   Each curtain is a line over the ground (foldedLine, worked out here every frame) with light standing on it, drawn
// as a band of triangles: a few of them beside each other for a soft edge, and a few far apart for the glow round it.
// Distances are in the sky's own unit: the nearest curtain is about one away.
import * as THREE from 'three/webgpu'
import { uniform, attribute, textureLoad, ivec2, int, float, vec2, vec3, varying, mix, smoothstep, max, exp, sqrt, abs, dot, normalize, mx_noise_float } from 'three/tsl'

const TAU = Math.PI * 2
// how many points a line has, how long it is, and how many steps its light has upwards
export const POINTS = 1536, LENGTH = 7.2
const STEPS = 18
// the bands beside each other: how far from the line, how much of the light; the last ones are the glow round it
const BANDS = [[-.022, .11], [-.012, .24], [0, .3], [.012, .24], [.022, .11]]
const GLOW = [[-.17, .16], [-.08, .3], [.01, .34], [.1, .3], [.19, .16]]
// The curtains: at: the middle of the line (x to the right, z away from the camera), turn: which way it goes there, base:
// how high its lower edge hangs, light: how bright, tall: how far up it reaches, bends: [how far round, bends a unit, pace,
// phase] added up to the way the line goes
export const CURTAINS = [
  { at: [.04, 1.18], turn: .01, base: .112, light: 1.1, tall: 1.05, bends: [[1.25, .5, .05, 2.31], [1, 1.25, -.11, 3.7], [.45, 2.9, .23, 4.2], [.18, 6.1, -.42, 4.2]] },
  { at: [.5, 2.1], turn: -.2, base: .115, light: .62, tall: .85, bends: [[.7, .36, -.04, .3], [.75, .9, .1, 3.9], [.42, 2.3, -.2, 5.1], [.15, 5.3, .4, 2]] },
  { at: [-.9, 3.3], turn: .1, base: .12, light: .4, tall: .8, bends: [[.6, .3, .03, 4.4], [.6, .8, -.08, 1.2], [.3, 2.1, .17, .6]] },
]

// Fills out (4 floats a point: x, z, and the way straight out from the line) with curtain c's line at time t. Points stand
// evenly along it, as it is laid from its middle outwards by the way it goes: it can fold back over itself
export function foldedLine(c, t, out, from = 0) {
  const step = LENGTH / (POINTS - 1), mid = POINTS >> 1
  const way = s => { let a = c.turn; for (const [far, often, pace, phase] of c.bends) a += far * Math.sin(often * s * TAU / 2 + pace * t + phase); return a }
  const lay = dir => {
    let x = c.at[0], z = c.at[1]
    for (let i = mid; i >= 0 && i < POINTS; i += dir) {
      const s = (i - mid) * step, a = way(s), b = way(s + dir * step / 2), o = from + i * 4
      out[o] = x; out[o + 1] = z; out[o + 2] = -Math.sin(a); out[o + 3] = Math.cos(a)
      x += Math.cos(b) * step * dir; z += Math.sin(b) * step * dir
    }
  }
  lay(1); lay(-1)
  return out
}

// face: the way they are seen ([x, z], a unit vector: the way the film looks). Returns { mesh, set(amount, clock, moonAt) }; the
// mesh goes in the sky's dome (a unit sphere round the camera)
export function buildAurora(face) {
  const lines = new Float32Array(POINTS * CURTAINS.length * 4), map = new THREE.DataTexture(lines, POINTS, CURTAINS.length, THREE.RGBAFormat, THREE.FloatType)
  const bands = [...BANDS.map(b => [...b, 0]), ...GLOW.map(b => [...b, 1])], verts = [], index = []
  for (const [k] of CURTAINS.entries()) for (const [off, part, glow] of bands) {
    // (every other point for a corner, and a few for the glow, which is all blur)
    const first = verts.length / 4, every = glow ? 12 : 2, across = POINTS / every
    // (upwards the steps are close at the sharp lower edge and far apart above)
    for (let i = 0; i < across; i++) for (let j = 0; j <= STEPS; j++) verts.push(i * every, (j / STEPS) ** 2, k, off)
    for (let i = 0; i < across - 1; i++) for (let j = 0; j < STEPS; j++) {
      const a = first + i * (STEPS + 1) + j, b = a + STEPS + 1
      index.push(a, b, a + 1, b, b + 1, a + 1)
    }
    bands.shares ??= []; bands.shares.push(...Array(across * (STEPS + 1)).fill([part, glow]).flat())
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts.length / 4 * 3), 3))
  geo.setAttribute('aAt', new THREE.BufferAttribute(new Float32Array(verts), 4))
  geo.setAttribute('aShare', new THREE.BufferAttribute(new Float32Array(bands.shares), 2))
  geo.setIndex(new THREE.BufferAttribute(new Uint32Array(index), 1))

  const amount = uniform(0), time = uniform(0), moon = uniform(new THREE.Vector3(0, 1, 0))
  const pick = name => { const list = CURTAINS.map(c => c[name]); return k => k.equal(0).select(float(list[0]), k.equal(1).select(float(list[1]), float(list[2]))) }
  const aAt = attribute('aAt', 'vec4'), share = attribute('aShare', 'vec2')
  const line = textureLoad(map, ivec2(int(aAt.x), int(aAt.z)))
  const TOP = .62, h = aAt.y.mul(TOP)
  const ground = line.xy.add(line.zw.mul(aAt.w))
  // (from the curtains' own x and z to the world's: z away along face)
  const right = [-face[1], face[0]], turned = p => vec3(p.x.mul(right[0]).add(p.z.mul(face[0])), p.y, p.x.mul(right[1]).add(p.z.mul(face[1])))
  // (the rays stand along the earth's magnetic field, which leans)
  const own = vec3(ground.x.add(h.mul(.17)), pick('base')(aAt.z).add(h), ground.y.sub(h.mul(.26))), vOwn = varying(own)

  const s = varying(aAt.x.mul(LENGTH / (POINTS - 1))), up = varying(h), out = varying(line.zw), k = varying(aAt.z), vShare = varying(share)
  const seed = k.mul(37.7), n = (often, pace, off = 0) => mx_noise_float(vec2(s.mul(often).add(seed).add(off), time.mul(pace).add(seed.mul(.31)).add(off)))
  // where along it the curtain burns, and where it is all but out
  const patch = smoothstep(-.42, .4, n(.75, .05).add(n(2.1, .09, 5).mul(.45)))
  // the rays: bundles of them, the rays, and the finest threads, each coming and going faster than the last
  const bundle = n(4.5, .16, 11).mul(.5).add(.5), ray = n(17, .34, 23).mul(.5).add(.5), thread = n(58, .62, 41).mul(.5).add(.5), hair = n(150, .9, 59).mul(.5).add(.5)
  const near = exp(up.mul(-7))
  const rays = bundle.mul(.75).add(.2).mul(smoothstep(.25, .8, ray).mul(1.1).add(.1)).mul(mix(float(1), smoothstep(.15, .8, thread).mul(1.25).add(.35), near.mul(.75).add(.15))).mul(mix(float(1), hair.mul(.9).add(.55), near.mul(.6)))
  const soft = bundle.mul(.8).add(.25)
  // the lower edge, uneven a little, sharp in the light and washed out in the glow
  const x = up.sub(n(3.2, .12, 71).mul(.006)).sub(n(21, .3, 83).mul(.0028)).sub(.012)
  const glow = vShare.y, edge = mix(smoothstep(-.004, .012, x), smoothstep(-.012, .07, x), glow)
  // how far up each ray reaches: the bright bundles the furthest
  const tall = bundle.mul(ray).mul(1.25).add(.32).mul(pick('tall')(k))
  const above = max(x, 0)
  const body = exp(above.div(tall.mul(.075)).negate()).mul(.8).add(exp(above.div(tall.mul(.24)).negate()).mul(.24))
  // oxygen's green, paler where it burns hardest; nitrogen's pink in a thin hem under the brightest rays; and far up,
  // where the green has thinned out, oxygen's slow red going over to violet in the moonlight
  const strength = rays.mul(patch)
  const green = mix(vec3(.08, .92, .3), vec3(.36, 1, .5), smoothstep(.35, 1.1, strength.mul(body)))
  const hem = exp(above.div(.0085).negate()).mul(smoothstep(.3, .9, strength)).mul(glow.oneMinus())
  const high = smoothstep(.1, .26, above).mul(exp(above.sub(.2).max(0).div(tall.mul(.16)).negate()))
  const colour = green.mul(body).add(vec3(.95, .16, .5).mul(hem).mul(.75)).add(mix(vec3(.6, .03, .16), vec3(.26, .06, .5), smoothstep(.16, .38, above)).mul(high).mul(.26))
  // a sheet seen along its edge is looked through for longer (the glow has no such edge)
  const sight = normalize(vOwn.xz), facing = abs(dot(sight, normalize(out))), through = mix(float(1).div(sqrt(facing.mul(facing).add(.045))).mul(.62), smoothstep(.05, .6, facing), glow)
  // its ends fade, and all of it does in the thick air by the horizon
  const ends = smoothstep(0, .9, s).mul(smoothstep(LENGTH - .9, LENGTH, s).oneMinus())
  const sky = vOwn.y.div(sqrt(dot(vOwn, vOwn))), air = smoothstep(.012, .075, sky)
  // (the moon outshines them where it stands)
  const byMoon = smoothstep(.9985, .982, dot(normalize(turned(vOwn)), moon)).mul(.97).add(.03)
  const light = colour.mul(byMoon).mul(mix(rays, soft.mul(.2), glow)).mul(patch).mul(edge).mul(through).mul(vShare.x).mul(pick('light')(k)).mul(ends).mul(air).mul(smoothstep(TOP, TOP * .7, up))

  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
  mat.userData.noSnow = true
  // (well inside the dome: as far off as it, the depth buffer can't tell them apart)
  mat.positionNode = normalize(turned(own)).mul(.8)
  mat.colorNode = light.mul(amount).mul(1.9)
  const mesh = new THREE.Mesh(geo, mat)
  mesh.name = 'filmAurora'
  mesh.frustumCulled = false
  mesh.renderOrder = 101
  return {
    mesh,
    // moonAt: the direction to the moon (a Vector3)
    set(a, clock, moonAt) {
      moon.value.copy(moonAt); amount.value = a; time.value = clock
      mesh.visible = a > .005
      for (const [i, c] of CURTAINS.entries()) foldedLine(c, clock, lines, i * POINTS * 4)
      map.needsUpdate = true
    },
  }
}

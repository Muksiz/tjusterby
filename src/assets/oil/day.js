// The refinery's day (world/oil/oilworld.js day:), in place of the night in air.js: the sky's colour that all far things fade
// into, the sun and the sky's light on what stands there, and the sun's shadows. The sun stands still, so the shadows are one
// picture of the depths it sees, drawn once when the place is built. The sky with its clouds is the map's own (world/sky.js).
import * as THREE from 'three/webgpu'
import { Discard, Fn, If, attribute, exp, float, max, mix, positionGeometry, pow, screenCoordinate, smoothstep, step, texture, uniform, varying, vec2, vec3, vec4 } from 'three/tsl'
import { daylight } from '../../world/sky.js'
import { DAY_T } from '../../world/daytime.js'
import { many } from './geometry.js'

// (as the map and the player's garden have it: sky.js C_DAY, atmosphere.js)
export const DAY_SKY = { horizon: 0x9dcbee, zenith: 0x2a70bd, rise: 3.6 }
export const SUN_AT = new THREE.Vector3(...daylight(DAY_T).dir).normalize()
// how much of what is far off is still seen through the clear air: 1/e of it at so many metres
export const DAY_CLEAR = 5200

// box: { x0, x1, y0, y1, z0, z1 }, what casts and catches shadows. u: air.js's uniforms
export function createDay(u, { box, low = false }) {
  const hue = h => { const c = new THREE.Color(h); return vec3(c.r, c.g, c.b) }, SUN = vec3(SUN_AT.x, SUN_AT.y, SUN_AT.z)
  // direct: how much of the sun gets through the clouds; open: how much light comes from the sky
  u.direct = uniform(1); u.open = uniform(1); u.zenith = uniform(new THREE.Color(DAY_SKY.zenith))
  const low1 = hue(DAY_SKY.horizon), high = hue(DAY_SKY.zenith), grey = vec3(.42, .47, .53)
  const haze = Fn(([dir]) => {
    const y = max(dir.y, 0), c = mix(low1, high, exp(y.mul(-DAY_SKY.rise)).oneMinus()).toVar()
    c.addAssign(vec3(.32, .27, .17).mul(pow(max(dir.dot(SUN), 0), 9)).mul(u.direct))
    return mix(grey, c, u.direct.mul(.75).add(.25)).mul(u.open)
  })

  // ----- the shadows -----
  // the sun's own view: right and up across its rays, and how deep along them, all as 0..1 over what holds the box
  const right = new THREE.Vector3(0, 1, 0).cross(SUN_AT).normalize(), up = SUN_AT.clone().cross(right), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]
  for (const x of [box.x0, box.x1]) for (const y of [box.y0, box.y1]) for (const z of [box.z0, box.z1]) [right, up, SUN_AT].forEach((a, i) => { const d = a.x * x + a.y * y + a.z * z; lo[i] = Math.min(lo[i], d); hi[i] = Math.max(hi[i], d) })
  const N = low ? 2048 : 4096, texel = Math.max(hi[0] - lo[0], hi[1] - lo[1]) / N
  const depth = new THREE.DepthTexture(N, N); depth.minFilter = depth.magFilter = THREE.LinearFilter
  const rt = new THREE.RenderTarget(N, N, { format: THREE.RedFormat, depthTexture: depth, generateMipmaps: false })
  const drawn = uniform(0)
  let reversed = false
  const along = (a, p, i) => p.dot(vec3(a.x, a.y, a.z)).sub(lo[i]).div(hi[i] - lo[i])
  // how much of the sun reaches p (0..1), a surface facing n: only for what is worked out in a pixel
  const sunAt = Fn(([p, n]) => {
    // (looked up a little off the surface, so it doesn't shade itself)
    const q = p.add(n.mul(texel * 1.3)).add(SUN.mul(.06)), x = along(right, q, 0), y = along(up, q, 1), z = along(SUN_AT, q, 2)
    const inside = step(.002, x).mul(step(x, .998)).mul(step(.002, y)).mul(step(y, .998)).mul(step(z, .999)).mul(drawn), at = vec2(x, y.oneMinus()), e = 1 / N
    const deep = reversed ? z : z.oneMinus(), tap = (a, b) => texture(depth, at.add(vec2(a * e, b * e))).compare(deep)
    const lit = low ? tap(-.5, -.5).add(tap(.5, .5)).mul(.5) : tap(-1, -.35).add(tap(.35, -1)).add(tap(1, .35)).add(tap(-.35, 1)).mul(.25)
    return mix(float(1), lit, inside)
  })
  // casters: [{ geometry, matrix, kind: 'solid' | 'grate', or a material of its own }]
  function drawShadows(renderer, casters) {
    const scene = new THREE.Scene(), mats = { solid: new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }), grate: new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }) }
    mats.solid.colorNode = vec4(1)
    // (a grating lets half of the light through: every other point of the picture)
    mats.grate.colorNode = Fn(() => { const c = screenCoordinate.xy.floor(); If(c.x.add(c.y).mod(2).lessThan(.5), () => { Discard() }); return vec4(1) })()
    for (const c of casters) { const m = new THREE.Mesh(c.geometry, mats[c.kind] ?? c.material); m.matrixAutoUpdate = false; m.matrix.copy(c.matrix); m.matrixWorldNeedsUpdate = true; m.frustumCulled = false; scene.add(m) }
    const cam = new THREE.OrthographicCamera(lo[0], hi[0], hi[1], lo[1], 0, hi[2] - lo[2])
    cam.matrixAutoUpdate = false; cam.matrix.makeBasis(right, up, SUN_AT).multiply(new THREE.Matrix4().makeTranslation(0, 0, hi[2])); cam.matrixWorldNeedsUpdate = true
    const was = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(was)
    drawn.value = 1; mats.solid.dispose(); mats.grate.dispose(); for (const c of casters) c.material?.dispose()
  }

  // ----- the light -----
  // (added up, not mix(): where n is a number Firefox's WebGPU can't work that out: air.js shade)
  const skyOn = n => vec3(.3, .3475, .4125).add(vec3(.1, .1525, .2475).mul(n.y)).mul(u.open), SUNLIGHT = vec3(1.95, 1.75, 1.42)
  return {
    haze, skyOn, sunAt, SUN, SUNLIGHT, drawShadows,
    sunOn: (n, wrap, thin) => SUNLIGHT.mul(u.direct).mul(max(n.dot(SUN).add(wrap).div(1 + wrap), thin)),
    // what shines by itself by day: rooms' lamps and what is red hot; not the lamps and windows outdoors
    glowing: (glow, albedo, room) => glow.mul(max(room, smoothstep(.12, .02, albedo.b).mul(step(.2, albedo.r)))),
    // (before any shader is made)
    use(renderer) { reversed = !!renderer?.reversedDepthBuffer; depth.compareFunction = reversed ? THREE.GreaterEqualCompare : THREE.LessEqualCompare },
    dispose() { rt.dispose(); depth.dispose() },
  }
}

// The shadows of what moves, which the one picture can't have: each a box's, laid on the ground under it. set(i, x, y, z,
// h: where it heads, long, wide, tall), long 0: none; then send()
export function buildVehicleShades(air, n) {
  const at = new Float32Array(n * 4), big = new Float32Array(n * 3), A = attribute('iAt', 'vec4'), B = attribute('iBig', 'vec3'), P = positionGeometry
  const m = air.material(); m.transparent = true; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2
  // (how far the shadow falls for each metre up)
  const fx = -SUN_AT.x / SUN_AT.y, fz = -SUN_AT.z / SUN_AT.y, reach = B.x.add(B.y).mul(.5).add(B.z).add(.6).mul(step(.01, B.x)), local = vec3(P.x.mul(reach), .03, P.z.mul(reach))
  m.positionNode = local.add(A.xyz)
  const o = varying(local.xz), p = varying(local.add(A.xyz)), turn = varying(vec2(A.w.cos(), A.w.sin())), size = varying(B)
  m.colorNode = Fn(() => {
    // (the box's outline at a few heights: together its shadow)
    const over = k => { const q = o.sub(vec2(fx, fz).mul(size.z.mul(k))), l = vec2(q.x.mul(turn.x).sub(q.y.mul(turn.y)), q.x.mul(turn.y).add(q.y.mul(turn.x))).abs().sub(size.xy.mul(.5)), soft = .12 + k * .22; return smoothstep(soft, -soft, max(l.x, l.y)) }
    const dark = [0, .2, .4, .6, .8, 1].map(over).reduce((a, b) => max(a, b))
    return vec4(0, 0, 0, dark.mul(.66).mul(air.day.sunAt(p, vec3(0, 1, 0))).mul(air.u.direct))
  })()
  const g = many(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), n, { iAt: [at, 4], iBig: [big, 3] }), mesh = new THREE.Mesh(g, m)
  mesh.name = 'vehicle shades'; mesh.frustumCulled = false; mesh.renderOrder = 1
  return { mesh, set(i, x, y, z, h, long, wide, tall) { at.set([x, y, z, h], i * 4); big.set([long, wide, tall], i * 3) }, send() { g.attributes.iAt.needsUpdate = g.attributes.iBig.needsUpdate = true } }
}

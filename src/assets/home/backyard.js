// The player's garden and garage (issues #416, #420, #425): the fence and the gate, the greenhouse, the raised beds, the
// apple trees, the porch swing, the open garage with its workshop, the lawn's grass and the dog. Built from the home's
// modelling kit (pieces.js); what follows the seasons is kept in meshes of its own.
import * as THREE from 'three/webgpu'
import { attribute, cameraPosition, cameraViewMatrix, float, Fn, mix, normalViewGeometry, positionLocal, positionWorld, renderGroup, sin, smoothstep, texture, uniform, vec2, vec3, vec4, vertexStage } from 'three/tsl'
import { contactShadows, buildShowers, outdoorFinish } from './finish.js'
import { cut, fern, herb, set } from './greenery.js'
import { bevel, cloth, drum, Foliage, join, leaf, orb, piece, pillow, pipe, pot, ring, rod, slab, soft, spread, startPieces, turned, within } from './pieces.js'
import { createSurfaces } from './surfaces.js'
import { vimpel } from '../buildings/vimpel.js'
import { HOME_LAYOUT } from '../../world/homeplan.js'
import { box, cyl, cone, gable } from '../../world/kit.js'
import { rng } from '../../world/geo.js'

const HALF = Math.PI / 2, TAU = Math.PI * 2
const WOOD_DARK = 0x6a4c36, WOOD_WARM = 0xa97a50, WOOD_LIGHT = 0xc79f6c, GREY_WOOD = 0xa08c76
const CHARCOAL = 0x3a4045, ROOF_BROWN = 0x5d3a2e, PLINTH = 0x8b877f, CONCRETE = 0xbdb9b0, SOIL = 0x4a3426
const LEAF_A = 0x55853f, LEAF_B = 0x6f9f4c, LEAF_DARK = 0x3b6a35
const RED = 0xcc332a, GOLD = 0xeeb83b, PINK = 0xe07b8e, SAGE = 0x6d8c72, CREAM = 0xefe7d4, TERRA = 0xc66947, POT = 0xc0704a
const STEEL = 0xb9c1c7, IRON = 0x34383c, ZINC = 0xa9b6b4, BRASS = 0xcfa456

const YARD = { x: 0, z: -2.75, w: 27, d: 29.5 }
const STONES = [
  [0, -9.2], [-.8, -10.1], [-1.9, -10.8], [-3.4, -11.4], [-4.8, -12.2], [-5.8, -13.0],
  [1.2, -9.8], [2.6, -10.6], [4.0, -11.4], [5.1, -12.0], [-1.5, 8.55], [-1.5, 9.2], [-1.5, 9.9], [-1.5, 10.6],
]
const BUSHES = [
  [-11.8, -10.2], [-11.8, -6.2], [-11.8, -2.8], [-11.8, 1.5], [-11.8, 6.2],
  [-4.8, -16.1], [-1.2, -16.1], [2.8, -16.1], [7.2, -16.1], [11.6, -15.6], [11.8, -11.4], [11.8, -4.4],
]

// ---------- the lawn ----------
// Where grass grows (0..1) at (x, z): not under the houses, the paths, the beds, the drive
export function lawnAt(x, z) {
  const { frontDeck, backDeck, garage, greenhouse, beds, trees, fence } = HOME_LAYOUT
  let k = 1
  const keep = d => { k = Math.min(k, Math.max(0, Math.min(1, d / .16))) }
  const rect = (x0, x1, z0, z1) => keep(Math.max(x0 - x, x - x1, z0 - z, z - z1))
  rect(frontDeck.x0 - .1, frontDeck.x1 + .1, backDeck.z0 - .1, frontDeck.z1 + .1)
  rect(-2.95, .15, 7.5, 8.35); rect(-1.85, 1.85, -8.95, -8.1)
  rect(garage.x0 - .62, garage.x1 + .1, garage.z0 - .1, 13)
  rect(greenhouse.x0 - .1, greenhouse.x1 + .1, greenhouse.z0 - .1, greenhouse.z1 + .1)
  for (const b of beds) rect(b.x - b.w / 2 - .05, b.x + b.w / 2 + .05, b.z - b.d / 2 - .05, b.z + b.d / 2 + .05)
  for (const [a, b] of STONES) keep(Math.hypot((x - a) / 1.12, z - b) - .4)
  for (const t of trees) keep(Math.hypot(x - t.x, z - t.z) - .34)
  rect(fence.driveX0 - .2, 14, 7.2, 13)
  return k
}
function buildLawn(S, low, reduce) {
  // the mask, a decimetre a texel: red where grass grows, green how lush it is there
  const w = 270, d = 295, data = new Uint8Array(w * d * 4), r = rng(77)
  const waves = Array.from({ length: 7 }, () => [r.range(.2, 1.3), r.range(-1.1, 1.1), r.range(0, 6)])
  for (let j = 0, i = 0; j < d; j++) for (let k = 0; k < w; k++, i += 4) {
    const x = YARD.x - YARD.w / 2 + (k + .5) * .1, z = YARD.z - YARD.d / 2 + (j + .5) * .1
    let lush = 0
    for (const [a, b, c] of waves) lush += Math.sin(x * a + z * b + c)
    // (none at the very edge, which goes on for ever outside)
    data[i] = k && j && k < w - 1 && j < d - 1 ? lawnAt(x, z) * 255 : 0
    data[i + 1] = Math.max(0, Math.min(255, 128 + lush * 26 + r.range(-9, 9)))
    data[i + 3] = 255
  }
  const mask = new THREE.DataTexture(data, w, d)
  mask.magFilter = mask.minFilter = THREE.LinearFilter
  mask.needsUpdate = true
  const over = p => p.sub(vec2(YARD.x - YARD.w / 2, YARD.z - YARD.d / 2)).div(vec2(YARD.w, YARD.d))
  const tint = uniform(new THREE.Color(0x61903c)).setGroup(renderGroup), dry = uniform(new THREE.Color(0xa8a457)).setGroup(renderGroup)
  const snow = uniform(0).setGroup(renderGroup), time = uniform(0).setGroup(renderGroup)
  // the grass's own colour somewhere: lush to dry, darker down among the stems
  const shade = lush => mix(dry, tint, smoothstep(.2, .62, lush))

  const mat = S.mat({ outside: true })
  const spot = texture(mask, over(positionWorld.xz)), earth = mat.colorNode.rgb
  mat.colorNode = vec4(mix(mix(vec3(.2, .13, .08), shade(spot.g).mul(.72), spot.r).mul(earth.mul(1.05)), vec3(.84, .9, .97), snow), 1)
  const ground = new THREE.Mesh(piece(new THREE.PlaneGeometry(YARD.w, YARD.d).rotateX(-HALF), 0xffffff, { x: YARD.x, y: -.01, z: YARD.z }, 'soil', { relief: .7, scale: 1.3 }), mat)
  ground.receiveShadow = true

  // Tufts of grass near the walker. They stand still in the garden: each tuft belongs to a spot that repeats every `reach`
  // metres, and the shader draws the copy nearest to the eye, small where no grass grows and at the edge of the square.
  const reach = low ? 13 : 17, count = low ? 5200 : 13000, blades = 5, pos = [], bend = []
  for (let b = 0; b < blades; b++) {
    const a = b * 2.4, ox = Math.cos(a) * .045 * Math.sqrt(b), oz = Math.sin(a) * .045 * Math.sqrt(b), h = 1 - (b % 3) * .17, cx = Math.cos(a + .8), cz = Math.sin(a + .8)
    const at = (s, t) => { const lean = t * t * .055, half = .0062 * (1 - t * t); return [ox + cx * lean - cz * half * s, t * h, oz + cz * lean + cx * half * s, t] }
    for (const [p, q, u] of [[[-1, 0], [1, 0], [1, .5]], [[-1, 0], [1, .5], [-1, .5]], [[-1, .5], [1, .5], [0, 1]]]) for (const v of [p, q, u]) { const [x, y, z, t] = at(...v); pos.push(x, y, z); bend.push(t) }
  }
  const geo = new THREE.InstancedBufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => +(i % 3 === 1)), 3))
  geo.setAttribute('along', new THREE.Float32BufferAttribute(bend, 1))
  const tufts = new Float32Array(count * 4), q = rng(15)
  // (on a jittered square, so they don't clump)
  const side = Math.ceil(Math.sqrt(count))
  for (let i = 0; i < count; i++) { tufts[i * 4] = (i % side + q.range(0, 1)) / side; tufts[i * 4 + 1] = (Math.floor(i / side) + q.range(0, 1)) / side; tufts[i * 4 + 2] = q.range(0, 1); tufts[i * 4 + 3] = q.range(0, TAU) }
  geo.setAttribute('tuft', new THREE.InstancedBufferAttribute(tufts, 4))
  geo.instanceCount = count
  const grass = S.light(S.plain({ roughness: .75, side: THREE.DoubleSide }), true)
  const tuft = attribute('tuft', 'vec4'), along = attribute('along', 'float')
  const root = tuft.xy.mul(reach).sub(cameraPosition.xz).mod(reach).sub(reach / 2).add(cameraPosition.xz)
  const here = vertexStage(texture(mask, over(root)).level(0))
  grass.positionNode = Fn(() => {
    const m = texture(mask, over(root)).level(0), away = root.sub(cameraPosition.xz).length()
    const size = m.r.mul(smoothstep(reach / 2, reach / 2 - 2.6, away)).mul(tuft.z.mul(.07).add(.055)).mul(m.g.mul(.9).add(.55)).mul(snow.mul(.75).oneMinus())
    const c = tuft.w.cos(), s = tuft.w.sin(), p = positionLocal, wide = size.mul(13).min(1.15)
    const sway = sin(root.x.mul(1.3).add(root.y.mul(.8)).add(time.mul(1.7))).mul(.018).add(sin(root.x.mul(5).sub(time.mul(3.1))).mul(.006)).mul(along.mul(along)).mul(reduce ? 0 : 1)
    return vec3(p.x.mul(c).sub(p.z.mul(s)).mul(wide).add(root.x).add(sway), p.y.mul(size).sub(.012), p.x.mul(s).add(p.z.mul(c)).mul(wide).add(root.y).add(sway.mul(.4)))
  })()
  // (lit as the ground is, so the lawn doesn't change where the tufts end; young and dry blades among the others)
  grass.colorNode = vec4(mix(shade(here.g).mul(mix(.55, 1.32, along)).mul(vertexStage(tuft.z.mul(.4).add(.8))), vec3(.84, .9, .97), snow.mul(along)), 1)
  grass.normalNode = vec3(0, 1, 0).transformDirection(cameraViewMatrix)
  const blade = new THREE.Mesh(geo, grass)
  blade.frustumCulled = false
  blade.receiveShadow = true
  return { ground, blade, mask, tint, dry, snow, time }
}

// ---------- the fence and the gate ----------
function buildFence(add, leaves, r) {
  const { fence, garage } = HOME_LAYOUT, H = 1.5
  const run = (x0, z0, x1, z1) => {
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx), at = t => [x0 + dx * t, z0 + dz * t], nx = -dz / len, nz = dx / len
    for (const y of [.36, 1.16]) add(bevel(len, .085, .045), GREY_WOOD, { x: (x0 + x1) / 2 + nx * .04, y, z: (z0 + z1) / 2 + nz * .04, ry }, 'rough')
    const np = Math.max(2, Math.round(len / 2.4) + 1)
    for (let i = 0; i < np; i++) {
      const [x, z] = at(i / (np - 1))
      add(turned([[0, 0], [.17, 0], [.16, .1], [.13, .13], [0, .13]], 12), PLINTH, { x, z }, 'stone'); add(bevel(.12, H + .1, .12, .01), WOOD_DARK, { x, y: .08, z, ry }, 'rough')
      add(bevel(.17, .03, .17), WOOD_DARK, { x, y: H + .17, z, ry }, 'rough'); add(new THREE.ConeGeometry(.115, .07, 4).rotateY(Math.PI / 4).translate(0, .035, 0), WOOD_DARK, { x, y: H + .2, z, ry }, 'rough')
    }
    const n = Math.round(len / .155)
    for (let i = 0; i < n; i++) {
      const [x, z] = at((i + .5) / n), h = H - .1 + r.range(-.012, .012), tone = [GREY_WOOD, 0xab947b, 0x94806b, 0xb39a7d][Math.floor(r() * 4)]
      // a picket: pointed at the top
      const s = new THREE.Shape([[-.058, 0], [.058, 0], [.058, h - .07], [0, h], [-.058, h - .07]].map(p => new THREE.Vector2(...p)))
      add(new THREE.ExtrudeGeometry(s, { depth: .022, bevelEnabled: false }).translate(0, 0, -.011), tone, { x: x - nx * .012, y: .09, z: z - nz * .012, ry, rz: r.range(-.008, .008) }, 'rough')
    }
  }
  run(fence.x0, fence.z0, fence.x1, fence.z0); run(fence.x0, fence.z1, fence.x0, fence.z0); run(fence.x1, fence.z0, fence.x1, garage.z0)
  run(fence.gateX0, fence.z1, fence.x0, fence.z1); run(fence.driveX0, fence.z1, fence.gateX1, fence.z1)
  // the gateway: an arch over two posts, braced, a lantern and the house's number under it
  const g0 = fence.gateX0, g1 = fence.gateX1, z = fence.z1, w = g1 - g0
  for (const x of [g0, g1]) for (const s of [-1, 1]) { add(bevel(.1, 2.3, .1, .01), WOOD_DARK, { x, z: z + s * .22 }, 'rough'); for (let k = 0; k < 6; k++) if (s > 0) add(bevel(.03, .03, .4), WOOD_WARM, { x, y: .5 + k * .3, z }, 'rough') }
  for (const s of [-1, 1]) {
    const arch = t => [g0 - .2 + (w + .4) * t, 2.26 + .42 * Math.sin(t * Math.PI), z + s * .22]
    for (let i = 0; i < 9; i++) { const a = arch(i / 9), b = arch((i + 1) / 9), l = Math.hypot(b[0] - a[0], b[1] - a[1]); add(bevel(l + .012, .1, .055), WOOD_DARK, { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 - .05, z: a[2], rz: Math.atan2(b[1] - a[1], b[0] - a[0]) }, 'rough') }
  }
  for (let i = 0; i <= 10; i++) { const t = i / 10; add(bevel(.04, .035, .66), WOOD_WARM, { x: g0 - .2 + (w + .4) * t, y: 2.32 + .42 * Math.sin(t * Math.PI), z }, 'rough') }
  // the gate itself, standing open against the fence
  const gy = .12, gx = g0 - .07, W = w / 2 - .06
  for (const s of [0, 1]) {
    const hx = s ? g1 + .06 : gx, dir = s ? 1 : -1, zz = z - .3, a = dir * .12
    for (const y of [.18, .95]) add(bevel(W, .08, .04), WOOD_LIGHT, { x: hx + dir * W / 2, y: gy + y, z: zz, ry: a }, 'rough')
    add(rod([hx + dir * .05, gy + .22, zz], [hx + dir * (W - .05), gy + .98, zz - .1], .022, 6), WOOD_LIGHT, {}, 'rough')
    for (let i = 0; i < 7; i++) { const t = (i + .5) / 7; add(bevel(.085, 1.02 + .16 * Math.sin(t * Math.PI), .02), WOOD_LIGHT, { x: hx + dir * W * t, y: gy, z: zz - dir * Math.sin(a) * W * (t - .5) + .03, ry: a }, 'rough') }
    for (const y of [.22, .99]) add(bevel(.2, .03, .008), IRON, { x: hx + dir * .1, y: gy + y, z: zz + .045, ry: a }, 'sheet')
  }
  // climbing roses on the arch
  for (const x of [g0, g1]) for (let k = 0; k < 3; k++) add(pipe([0, .2, .45, .7, 1].map(t => [x + Math.sin(t * 9 + k * 2) * .06, t * 2.4, z + Math.cos(t * 7 + k * 2) * .24]), .011, 26, 6), 0x5b4a34, {}, 'bark')
  for (let i = 0; i < 900; i++) {
    const t = r(), top = r() < .4, x = top ? g0 - .2 + (w + .4) * t : (r() < .5 ? g0 : g1) + r.range(-.12, .12), y = top ? 2.36 + .42 * Math.sin(t * Math.PI) + r.range(-.1, .16) : r.range(.15, 2.4), a = r.range(0, TAU), zz = z + r.range(-.33, .33)
    leaves.add(x, y, zz, Math.cos(a) * .85, r.range(-.6, .2), Math.sin(a) * .85, r.range(.1, .15), .085, i % 3 ? LEAF_A : LEAF_DARK, r.range(.75, 1.15), Math.cos(a) * .5, .7, Math.sin(a) * .5)
  }
  // the letter box, green, its flag up
  const mx = g0 - .55, mz = z + .42
  add(bevel(.09, 1.12, .09, .01), WOOD_DARK, { x: mx, z: mz }, 'rough'); add(bevel(.3, .02, .42), WOOD_DARK, { x: mx, y: 1.12, z: mz }, 'rough')
  add(soft(.24, .2, .4, .03), 0x2f5a47, { x: mx, y: 1.14, z: mz }, 'plain', { rough: .35 }); add(new THREE.CylinderGeometry(.12, .12, .4, 22, 1, false, -HALF, Math.PI).rotateX(-HALF), 0x2f5a47, { x: mx, y: 1.3, z: mz }, 'plain', { rough: .35 })
  add(slab(.16, .012, .004), 0x12231c, { x: mx, y: 1.3, z: mz + .202 }); add(bevel(.008, .16, .02), RED, { x: mx + .126, y: 1.28, z: mz + .05 }, 'plain'); add(bevel(.008, .04, .07), RED, { x: mx + .126, y: 1.4, z: mz + .075 }, 'plain')
}

// ---------- the garage ----------
function buildGarage(add, glow, leaves, blooms, r) {
  const g = HOME_LAYOUT.garage, w = g.x1 - g.x0, d = g.z1 - g.z0, cx = (g.x0 + g.x1) / 2, cz = (g.z0 + g.z1) / 2, h = g.h, rise = g.rise, t = .24
  add(slab(w + .2, .2, d + .2), PLINTH, { x: cx, y: -.14, z: cz }, 'stone'); add(slab(w, .07, d + .5), CONCRETE, { x: cx, z: cz + .2 }, 'stone', { rough: .62 })
  for (const z of [1.2, 3.6]) add(slab(w - .5, .002, .012), 0x77736b, { x: cx, y: .0695, z }) // (sawn joints)
  // walls: boards on the outside, plywood on studs inside
  const wall = (x, z, len, ry) => add(slab(len, h, t), CHARCOAL, { x, y: .05, z, ry }, 'plain')
  wall(cx, g.z0 + t / 2, w, 0); wall(g.x0 + t / 2, cz, d, HALF); wall(g.x1 - t / 2, cz, d, HALF)
  const boards = (x0, z0, x1, z1, nx, nz) => { const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / .19); for (let i = 0; i < n; i++) { const k = (i + .5) / n; add(bevel(len / n - .006, h, .022), 0x474e53, { x: x0 + (x1 - x0) * k + nx * .011, y: .05, z: z0 + (z1 - z0) * k + nz * .011, ry: nx ? HALF : 0 }, 'wood', { grain: 'y', rough: .7, relief: 1.4 }) } }
  boards(g.x0, g.z0, g.x1, g.z0, 0, -1); boards(g.x0, g.z0, g.x0, g.z1, -1, 0); boards(g.x1, g.z0, g.x1, g.z1, 1, 0)
  const ply = 0xd0b088
  for (let i = 0; i < 4; i++) add(bevel((w - .5) / 4 - .008, h - .1, .02), ply, { x: g.x0 + .25 + (i + .5) * (w - .5) / 4, y: .08, z: g.z0 + t + .01 }, 'wood', { grain: 'y', rough: .8 })
  for (const s of [0, 1]) for (let i = 0; i < 5; i++) add(bevel(.02, h - .1, (d - .3) / 5 - .008), ply, { x: s ? g.x1 - t - .01 : g.x0 + t + .01, y: .08, z: g.z0 + .27 + (i + .5) * (d - .3) / 5 }, 'wood', { grain: 'y', rough: .8 })
  add(bevel(w, .36, .28, .012), 0x474e53, { x: cx, y: h - .31, z: g.z1 - .14 }, 'wood'); add(bevel(w + .14, .1, .06), 0xf4efe2, { x: cx, y: h - .33, z: g.z1 + .02 }); for (const x of [g.x0 + .06, g.x1 - .06]) add(bevel(.14, h, .06), 0xf4efe2, { x, y: .05, z: g.z1 + .015 })
  // the roof: sheet metal with standing seams, gutters along the eaves
  add(gable(d + .4, w + .65, rise, .15), ROOF_BROWN, { x: cx, y: h, z: cz, ry: HALF }, 'sheet')
  const half = (w + .65) / 2, slope = Math.atan2(rise, half), run = Math.hypot(half, rise)
  for (const s of [-1, 1]) {
    for (let z = g.z0 - .2; z <= g.z1 + .22; z += .43) add(slab(run, .03, .018), 0x6b4536, { x: cx + s * half / 2, y: h + rise / 2 + .15, z, rz: -s * slope }, 'sheet')
    add(new THREE.CylinderGeometry(.06, .06, d + .5, 14, 1, true, s > 0 ? -HALF : -HALF, Math.PI).rotateZ(Math.PI).rotateX(HALF), 0x3d2b25, { x: cx + s * (half + .04), y: h + .05, z: cz }, 'sheet')
    add(pipe([[cx + s * (half + .02), h, g.z0 + .1], [cx + s * (w / 2 + .06), h - .3, g.z0 + .1], [cx + s * (w / 2 + .06), .2, g.z0 + .1], [cx + s * (w / 2 + .2), .08, g.z0 + .1]], .036, 26, 10), 0x3d2b25, {}, 'sheet')
  }
  add(bevel(.2, .07, d + .5, .02), ROOF_BROWN, { x: cx, y: h + rise + .12, z: cz }, 'sheet')
  for (let z = g.z0 + 1; z <= g.z1 - .6; z += 1.6) { add(bevel(w - .5, .14, .07), WOOD_LIGHT, { x: cx, y: h - .14, z }, 'wood'); for (const s of [-1, 1]) add(rod([cx + s * 1.3, h - .02, z], [cx + s * .1, h + rise - .25, z], .035, 6), WOOD_LIGHT, {}, 'wood') }
  add(soft(.16, .05, 1.9, .015), 0xe8e8e4, { x: cx, y: h - .22, z: cz + .3 }); glow.push(piece(new THREE.CapsuleGeometry(.017, 1.72, 4, 10).rotateX(HALF), 0xfff5dc, { x: cx, y: h - .245, z: cz + .3 }))

  // the workbench: planks on trestles, a vice, a drill, jars, a radio, and the tools on their board
  const bz = g.z0 + .68, top = 1.0
  for (let i = 0; i < 5; i++) add(bevel(w - 1.1, .05, .152), [WOOD_LIGHT, 0xbb9462, 0xd0a874][i % 3], { x: cx, y: top - .05, z: bz - .31 + i * .155 }, 'rough')
  add(bevel(w - 1.2, .1, .04), WOOD_WARM, { x: cx, y: top - .16, z: bz + .33 }, 'rough'); add(bevel(w - 1.3, .03, .5), WOOD_WARM, { x: cx, y: .32, z: bz }, 'rough')
  for (const x of [g.x0 + .75, cx - .9, cx + .9, g.x1 - .75]) for (const s of [-1, 1]) add(bevel(.09, .88, .09), WOOD_WARM, { x, y: .07, z: bz + s * .28 }, 'rough')
  add(bevel(2.6, .95, .02), 0xb48d5e, { x: cx, y: 1.28, z: g.z0 + .275 }, 'plain', { rough: .8 })
  for (let i = 0; i < 25; i++) for (let j = 0; j < 9; j++) add(new THREE.CircleGeometry(.006, 5), 0x4a3522, { x: cx - 1.2 + i * .1, y: 1.35 + j * .1, z: g.z0 + .297 })
  const pz = g.z0 + .31
  for (let i = 0; i < 7; i++) { const x = cx - 1.15 + i * .115, l = .15 + i * .022; add(bevel(.016, l, .008), STEEL, { x, y: 2.05 - l, z: pz }, 'brushed'); for (const y of [2.05 - l, 2.05]) add(new THREE.TorusGeometry(.017, .007, 6, 12, y > 2 ? 4.6 : TAU).rotateZ(-.7), STEEL, { x, y, z: pz }, 'brushed') }
  add(rod([cx - .2, 1.62, pz + .01], [cx - .2, 1.94, pz + .01], .013, 8), 0xa06a38, {}, 'wood'); add(bevel(.13, .04, .035), STEEL, { x: cx - .2, y: 1.93, z: pz + .01 }, 'brushed')
  { const s = new THREE.Shape([[0, 0], [.42, .05], [.42, .08], [0, .15]].map(p => new THREE.Vector2(...p))); add(new THREE.ExtrudeGeometry(s, { depth: .003, bevelEnabled: false }), STEEL, { x: cx + .05, y: 1.86, z: pz }, 'brushed'); add(soft(.1, .16, .025, .01), 0xb0602e, { x: cx + .01, y: 1.85, z: pz + .004 }, 'wood') }
  for (let i = 0; i < 6; i++) { const x = cx + .62 + i * .09; add(drum(.013, .016, .1, 10), [RED, GOLD, 0x2e648c][i % 3], { x, y: 1.86, z: pz + .01 }, 'plain', { rough: .3 }); add(rod([x, 1.86, pz + .01], [x, 1.7 - i * .012, pz + .01], .004, 6), STEEL, {}, 'brushed') }
  add(new THREE.TorusGeometry(.12, .014, 8, 26), 0xe2702c, { x: cx + .95, y: 1.5, z: pz + .02 }); add(new THREE.TorusGeometry(.1, .014, 8, 26), 0xe2702c, { x: cx + .95, y: 1.51, z: pz + .045 }); add(bevel(.6, .05, .02), GOLD, { x: cx + .2, y: 1.42, z: pz }, 'plain', { rough: .3 })
  const box0 = cx - 1.45
  for (let i = 0; i < 3; i++) add(soft(.6, .1, .3, .012), 0xc22e24, { x: box0, y: top + i * .103, z: bz - .05 }, 'plain', { rough: .25 }); for (let i = 0; i < 3; i++) add(bevel(.3, .014, .02), STEEL, { x: box0, y: top + .045 + i * .103, z: bz + .108 }, 'brushed'); add(pipe([[box0 - .17, top + .31, bz - .05], [box0 - .15, top + .37, bz - .05], [box0 + .15, top + .37, bz - .05], [box0 + .17, top + .31, bz - .05]], .009, 16, 8), STEEL, {}, 'brushed')
  const vx = cx + 1.5
  add(drum(.07, .085, .04, 18), 0x3b607a, { x: vx, y: top, z: bz + .15 }, 'plain', { rough: .4 }); add(soft(.1, .12, .24, .015), 0x3b607a, { x: vx, y: top + .03, z: bz + .15 }, 'plain', { rough: .4 }); for (const z of [.2, .28]) add(bevel(.17, .09, .03), 0x3b607a, { x: vx, y: top + .11, z: bz + z }, 'plain', { rough: .4 }); add(rod([vx, top + .09, bz + .28], [vx, top + .09, bz + .42], .012, 10), STEEL, {}, 'brushed'); add(rod([vx - .1, top + .09, bz + .4], [vx + .1, top + .09, bz + .4], .006, 8), STEEL, {}, 'brushed')
  for (let i = 0; i < 5; i++) { const x = cx + .3 + i * .1; add(drum(.036, .036, .085, 16), [0x9a7b52, 0x8a9094, 0xb5854a][i % 3], { x, y: top, z: bz - .24 }, 'soil', { relief: .4 }); add(drum(.038, .038, .014, 16), 0xb0a48c, { x, y: top + .085, z: bz - .24 }, 'brushed') }
  add(soft(.3, .17, .1, .02), 0x2e5f66, { x: cx - .55, y: top, z: bz - .2 }, 'plain', { rough: .35 }); add(drum(.055, .055, .008, 24).rotateX(HALF), 0x20262a, { x: cx - .62, y: top + .085, z: bz - .147 }, 'weave'); add(drum(.022, .022, .012, 18).rotateX(HALF), CREAM, { x: cx - .47, y: top + .1, z: bz - .145 }); add(rod([cx - .42, top + .16, bz - .2], [cx - .28, top + .45, bz - .22], .003, 5), STEEL, {}, 'brushed')
  for (let i = 0; i < 9; i++) add(new THREE.TorusGeometry(.018, .004, 4, 8, 4), 0xd9b27c, { x: vx - .4 + r.range(-.25, .25), y: top + .004, z: bz + r.range(-.05, .3), rx: HALF, rz: r.range(0, 6) }, 'wood')

  // shelves on the left: paint, oil, boxes
  const sx = g.x0 + .48, sz = cz + .55
  for (const y of [.12, .62, 1.12, 1.62]) add(bevel(.4, .03, 2.2), WOOD_WARM, { x: sx, y, z: sz }, 'rough'); for (const a of [-1, 1]) for (const b of [-1, 0, 1]) add(bevel(.045, 1.95, .045), WOOD_WARM, { x: sx + a * .18, y: .07, z: sz + b * 1.08 }, 'rough')
  for (let k = 0; k < 4; k++) for (let z = sz - .95; z < sz + .95;) {
    const kind = Math.floor(r() * 4), y = .15 + k * .5, c = [0xd9a438, 0x2e648c, 0xc93a2e, 0x4f7d52, 0xe5e1d6, 0x6b5b8a][Math.floor(r() * 6)]
    if (kind === 0) { add(drum(.085, .085, .19, 22), 0xc9ced1, { x: sx, y, z: z + .09 }, 'brushed'); add(drum(.0865, .0865, .11, 22), c, { x: sx, y: y + .035, z: z + .09 }, 'plain', { rough: .5 }); add(drum(.078, .078, .006, 22), 0xaab0b4, { x: sx, y: y + .188, z: z + .09 }, 'brushed'); z += .2 }
    if (kind === 1) { add(soft(.2, .24, .11, .02), c, { x: sx, y, z: z + .06 }, 'plain', { rough: .35 }); add(drum(.02, .024, .03, 12), 0x202325, { x: sx + .05, y: y + .235, z: z + .06 }); z += .14 }
    if (kind === 2) { const s = r.range(.24, .36); add(bevel(.32, .24, s, .003), 0xb98f60, { x: sx, y, z: z + s / 2 }, 'plaster'); add(slab(.322, .001, .05), 0xd9c193, { x: sx, y: y + .2405, z: z + s / 2 }); z += s + .04 }
    if (kind === 3) { add(turned([[0, 0], [.07, 0], [.085, .15], [.09, .155], [.08, .155], [.066, .01], [0, .01]], 20), ZINC, { x: sx, y, z: z + .1 }, 'brushed', { rough: .45 }); z += .24 }
  }
  // winter tyres in a pile, a snow shovel and skis on the wall, a ladder
  const tx = g.x1 - .72, tz = cz - .35, tread = [[.2, 0], [.27, -.01], [.325, .0], [.35, .03], [.352, .1], [.352, .13], [.35, .2], [.325, .23], [.27, .24], [.2, .23]]
  for (let k = 0; k < 4; k++) {
    const x = tx + r.range(-.02, .02), z = tz + r.range(-.02, .02), y = .085 + k * .243
    add(turned(tread, 36), 0x26282b, { x, y, z }, 'plain', { rough: .85 }); for (let i = 0; i < 44; i++) { const a = i * TAU / 44; add(slab(.012, .17, .024), 0x1d1f21, { x: x + Math.cos(a) * .353, y: y + .03, z: z + Math.sin(a) * .353, ry: -a }) }
    add(turned([[0, .16], [.05, .165], [.07, .15], [.16, .13], [.19, .19], [.205, .2], [.205, .02]], 30), 0xaeb5ba, { x, y, z }, 'brushed')
    if (k === 3) for (let i = 0; i < 5; i++) { const a = i * TAU / 5; add(bevel(.12, .02, .04), 0xc3cacf, { x: x + Math.cos(a) * .12, y: y + .15, z: z + Math.sin(a) * .12, ry: -a }, 'brushed') }
  }
  const wx = g.x1 - t - .04
  for (const [z, c] of [[3.9, 0x2e648c], [4.02, 0x2e648c], [4.2, RED], [4.32, RED]]) { add(bevel(.014, 1.75, .055), c, { x: wx, y: .55, z }, 'plain', { rough: .25 }); add(pipe([[wx, 2.29, z], [wx - .01, 2.38, z], [wx - .06, 2.46, z]], .012, 8, 6), c, { sz: 1 }, 'plain', { rough: .25 }) }
  add(rod([wx, .7, 4.75], [wx, 2.1, 4.75], .016, 10), WOOD_LIGHT, {}, 'wood'); add(cloth(8, 8, (u, v) => [wx - .02 - .09 * Math.sin(u * Math.PI), .25 + v * .46, 4.52 + u * .46], .006), 0x2f7f8f, {}, 'plain', { rough: .5 })
  // the bicycle against the wall
  bicycle(add, g.x1 - .5, cz + 1.0, .07)
  mower(add, g.x0 + 1.25, 4.9, .07)
  // birch logs in the lean-to, end on
  const fx = g.x0 - .3, fz = cz - .5
  for (const s of [-1, 1]) { add(bevel(.5, .08, .08), WOOD_DARK, { x: fx, y: .02, z: fz + s * .8 }, 'rough'); for (const a of [-1, 1]) add(bevel(.06, 1.36 + a * -.06, .06), WOOD_DARK, { x: fx + a * .22, z: fz + s * 1.14 }, 'rough') }
  for (let j = 0; j < 9; j++) for (let i = 0; i < 17; i++) { const q = r.range(.054, .066), z = fz - 1.04 + i * .13 + (j % 2) * .065, y = .16 + j * .114, x = fx + r.range(-.025, .025); if (z > fz + 1.08) continue; add(new THREE.CylinderGeometry(q, q, .42, 9, 1, true).rotateZ(HALF), i * 7 % 5 ? 0xe9e4d8 : 0x8b6c50, { x, y, z }, 'bark'); add(new THREE.CircleGeometry(q, 9).rotateY(-HALF), [0xd8b27c, 0xc99d68, 0xe2c08e][(i + j) % 3], { x: x - .211, y, z }, 'wood') }
  add(slab(.72, .04, 2.5), ROOF_BROWN, { x: fx - .03, y: 1.33, z: fz, rz: .16 }, 'sheet')
  // trellises on the garden side, clematis up them
  for (const side of [-1, 1]) {
    const x = cx + side * 1.42
    for (let i = -4; i <= 4; i++) { add(bevel(.032, 1.96, .02), WOOD_WARM, { x: x + i * .203, y: .24, z: g.z0 - .08 }, 'rough'); add(bevel(1.81, .032, .02), WOOD_WARM, { x, y: 1.22 + i * .22, z: g.z0 - .1 }, 'rough') }
    for (let i = 0; i < 6; i++) add(pipe([0, .3, .6, 1].map(k => [x + (i - 2.5) * .12 + Math.sin(k * 5 + i) * .22, k * 2, g.z0 - .13]), .008, 18, 5), 0x6a5238, {}, 'bark')
    for (let i = 0; i < 640; i++) {
      const y = 2.15 * Math.pow(r(), .8), a = r.range(0, TAU), lx = x + Math.sin(y * 4 + side) * .3 + r.range(-.62, .62)
      leaves.add(lx, y, g.z0 - .15 - r.range(0, .12), Math.cos(a) * .7, r.range(-.8, .1), -.5, r.range(.1, .16), .09, i % 3 ? LEAF_A : LEAF_DARK, r.range(.7, 1.15), Math.cos(a) * .3, .5, -.8)
      if (i % 20 === 0) blossomAt(blooms, lx, y + .05, g.z0 - .3, .075, i % 40 ? 0x8d6bb8 : 0xb78fd0, r, 6, 0, -1)
    }
  }
}
// A flower of `n` petals facing (0, up, out): added to blooms
function blossomAt(blooms, x, y, z, s, color, r, n = 7, up = 1, out = 0) {
  const spin = r.range(0, 6), l = Math.hypot(up, out)
  for (let i = 0; i < n; i++) {
    const a = spin + i * TAU / n, c = Math.cos(a), d = Math.sin(a)
    blooms.add(x, y, z, c * .96, (d * out / l) * .96 + up / l * .28, (d * up / l) * .96 + out / l * .28, s, s * .62, color, r.range(.9, 1.1), c * .3, .35 + up / l * .7, out / l * .8)
  }
  for (let i = 0; i < 3; i++) { const a = i * 2.1; blooms.add(x - Math.cos(a) * s * .12, y + up / l * s * .14, z + out / l * s * .14 - Math.sin(a) * s * .12 * up / l, Math.cos(a), 0, Math.sin(a) * up / l, s * .28, s * .24, GOLD, 1, 0, up / l + .3, out / l) }
}
function bicycle(add, x, z, y0) {
  // side on along z, leaning a little to the wall
  const R = .33, front = z + .54, back = z - .5, hub = y0 + R + .02, crank = [x, hub - .05, z - .06], seat = [x + .055, hub + .5, z - .2], head = [x + .05, hub + .48, z + .37], teal = 0x2f7a68, tube = { rough: .25 }
  const bar = (a, b, q, c = teal, surf = 'plain', o = tube) => add(rod(a, b, q, 10), c, {}, surf, o)
  for (const wz of [front, back]) {
    add(new THREE.TorusGeometry(R, .017, 10, 44).rotateY(HALF), 0x222427, { x: x + .01, y: hub, z: wz }, 'plain', { rough: .85 }); add(new THREE.TorusGeometry(R - .02, .008, 8, 44).rotateY(HALF), STEEL, { x: x + .01, y: hub, z: wz }, 'brushed'); bar([x - .04, hub, wz], [x + .06, hub, wz], .016, STEEL, 'brushed')
    for (let i = 0; i < 28; i++) { const a = i * TAU / 28, b = a + (i % 2 ? .5 : -.5); add(rod([x + .01 + (i % 4 < 2 ? .025 : -.025), hub + Math.sin(b) * .018, wz + Math.cos(b) * .018], [x + .01, hub + Math.sin(a) * (R - .02), wz + Math.cos(a) * (R - .02)], .0011, 3), 0xd5dade, {}, 'brushed') }
    add(pipe([.25, .8, 1.4, 2, 2.6].map(a => [x + .012, hub + Math.sin(a) * (R + .03), wz + Math.cos(a) * (R + .03)]), .012, 20, 6), teal, {}, 'plain', tube)
  }
  bar(crank, seat, .014); bar(crank, [head[0], head[1] - .1, head[2] + .02], .016); bar([seat[0], seat[1] - .06, seat[2] + .01], head, .014); for (const s of [-.035, .035]) { bar([x + s, hub, back], crank, .008); bar([x + s, hub, back], [seat[0], seat[1] - .05, seat[2]], .007); bar([x + s, hub, front], [head[0], head[1] - .12, head[2] + .03], .01) }
  bar([head[0], head[1] - .12, head[2] + .03], [head[0], head[1] + .12, head[2] - .03], .017); bar(seat, [seat[0] + .01, seat[1] + .12, seat[2] - .03], .011, STEEL, 'brushed')
  add(pillow(.15, .26, .06, 8), 0x5a3826, { x: seat[0] + .01, y: seat[1] + .11, z: seat[2] - .04 }, 'plain', { rough: .5 })
  const hy = head[1] + .2, hz = head[2] - .05; bar([head[0], head[1] + .1, head[2] - .03], [head[0], hy, hz], .012, STEEL, 'brushed'); add(pipe([[head[0] - .27, hy + .05, hz - .16], [head[0] - .22, hy + .05, hz - .02], [head[0], hy, hz + .03], [head[0] + .12, hy + .05, hz - .02], [head[0] + .16, hy + .05, hz - .16]], .011, 26, 8), STEEL, {}, 'brushed'); for (const s of [-.27, .16]) add(rod([head[0] + s, hy + .05, hz - .16], [head[0] + s, hy + .048, hz - .28], .016, 10), 0x5a3826)
  add(ring(.09, .006, 30, 6).rotateZ(HALF), STEEL, { x: x - .045, y: crank[1], z: crank[2] }, 'brushed'); bar([x - .06, crank[1], crank[2]], [x - .06, crank[1] - .15, crank[2] + .06], .008, STEEL, 'brushed'); add(soft(.09, .02, .06, .006), 0x222427, { x: x - .1, y: crank[1] - .165, z: crank[2] + .06 }); for (const s of [-1, 1]) bar([x - .045, crank[1] + s * .088, crank[2]], [x - .03, hub + s * .03, back], .0035, 0x55595c, 'brushed')
  add(turned([[0, 0], [.13, 0], [.17, .2], [.16, .2], [.122, .01], [0, .01]], 22), 0xb58d58, { x: head[0] - .02, y: hy - .16, z: hz + .22, sz: .8 }, 'wicker'); add(new THREE.CylinderGeometry(.03, .035, .06, 14).rotateX(HALF), STEEL, { x: head[0], y: head[1] + .02, z: head[2] + .1 }, 'brushed')
}
function mower(add, x, z, y0) {
  add(soft(.48, .16, .62, .06), 0xc23a28, { x, y: y0 + .09, z }, 'plain', { rough: .25 }); add(drum(.12, .14, .16, 20), 0x2a2d30, { x, y: y0 + .24, z: z + .04 }, 'plain', { rough: .4 }); add(drum(.1, .11, .03, 20), 0xd9dde0, { x, y: y0 + .4, z: z + .04 }, 'brushed'); add(soft(.1, .07, .14, .02), 0x2a2d30, { x: x + .12, y: y0 + .25, z: z + .14 })
  for (const a of [-1, 1]) for (const b of [-1, 1]) { add(new THREE.TorusGeometry(.075, .027, 10, 26).rotateY(HALF), 0x222427, { x: x + a * .26, y: y0 + .1, z: z + b * .24 }, 'plain', { rough: .85 }); add(drum(.055, .055, .03, 18).rotateZ(HALF), GOLD, { x: x + a * .26 + .015, y: y0 + .1, z: z + b * .24 }) }
  add(pipe([[x - .2, y0 + .2, z - .26], [x - .2, y0 + .62, z - .72], [x - .18, y0 + .98, z - 1.08], [x, y0 + 1.0, z - 1.1], [x + .18, y0 + .98, z - 1.08], [x + .2, y0 + .62, z - .72], [x + .2, y0 + .2, z - .26]], .013, 60, 8), 0x2a2d30, {}, 'plain', { rough: .35 }); add(pillow(.4, .42, .34, 8, .02), 0x2d3032, { x, y: y0 + .12, z: z - .48, rx: -.5 }, 'weave')
}

// ---------- the greenhouse ----------
function buildGreenhouse(add, glass, crops, leaves, fruit, r) {
  const g = HOME_LAYOUT.greenhouse, w = g.x1 - g.x0, d = g.z1 - g.z0, cx = (g.x0 + g.x1) / 2, cz = (g.z0 + g.z1) / 2, H = 1.95, rise = 1.05, base = .24, C = 0x3e5a4c, paint = { rough: .4 }
  const pane = (geo, xf) => glass.push(piece(geo, 0xd4f0f8, xf, 'plain', { rough: .05 }))
  // a low wall of brick, a floor of the same
  for (const z of [g.z0 + .07, g.z1 - .07]) { add(slab(w + .1, base - .03, .16), 0xb3694f, { x: cx, z }, 'brick'); add(bevel(w + .14, .04, .2), PLINTH, { x: cx, y: base - .035, z }, 'stone') }
  add(slab(.16, base - .03, d), 0xb3694f, { x: g.x0 + .07, z: cz }, 'brick'); add(bevel(.2, .04, d), PLINTH, { x: g.x0 + .07, y: base - .035, z: cz }, 'stone')
  for (const [a, b] of [[g.z0, g.doorZ0], [g.doorZ1, g.z1]]) { add(slab(.16, base - .03, b - a), 0xb3694f, { x: g.x1 - .07, z: (a + b) / 2 }, 'brick'); add(bevel(.2, .04, b - a), PLINTH, { x: g.x1 - .07, y: base - .035, z: (a + b) / 2 }, 'stone') }
  add(slab(w - .16, .035, d - .16), 0xa5614a, { x: cx, z: cz }, 'brick', { relief: .7 })
  // glazing bars, eaves, ridge with its cresting
  const n = 8, post = (x, z, q = .035) => add(bevel(q, H, q), C, { x, y: base, z }, 'plain', paint)
  for (let i = 0; i <= n; i++) for (const z of [g.z0 + .06, g.z1 - .06]) post(g.x0 + .06 + i * (w - .12) / n, z, i % n ? .03 : .075)
  for (const z of [g.z0 + .75, g.doorZ0 - .55, cz, g.z1 - .75]) post(g.x0 + .06, z); for (const z of [g.z0 + .65, g.doorZ0, g.doorZ1, g.z1 - .56]) post(g.x1 - .06, z, z === g.doorZ0 || z === g.doorZ1 ? .07 : .03)
  for (const z of [g.z0 + .06, g.z1 - .06]) { add(bevel(w, .08, .08), C, { x: cx, y: base + H, z }, 'plain', paint); add(bevel(w, .025, .03), C, { x: cx, y: base + 1.05, z }, 'plain', paint) } for (const x of [g.x0 + .06, g.x1 - .06]) add(bevel(.08, .08, d), C, { x, y: base + H, z: cz }, 'plain', paint)
  add(bevel(w + .12, .09, .07), C, { x: cx, y: base + H + rise, z: cz }, 'plain', paint); for (let i = 0; i <= 24; i++) add(cone(.018, .09, 6), C, { x: g.x0 + i * w / 24, y: base + H + rise + .09, z: cz }, 'plain', paint)
  const l = Math.hypot(d / 2, rise), a = Math.atan2(rise, d / 2)
  for (let i = 0; i <= n; i++) for (const s of [-1, 1]) add(bevel(i % n ? .028 : .06, .045, l), C, { x: g.x0 + .06 + i * (w - .12) / n, y: base + H + rise / 2 + .03, z: cz + s * d / 4, rx: s * a }, 'plain', paint)
  for (const x of [g.x0 + .06, g.x1 - .06]) for (const z of [-1, 0, 1]) add(bevel(.03, z ? rise * .52 : rise, .03), C, { x, y: base + H, z: cz + z * d / 4 }, 'plain', paint)
  for (const z of [g.z0 + .06, g.z1 - .06]) pane(slab(w - .12, H, .008), { x: cx, y: base, z }); pane(slab(.008, H, d - .12), { x: g.x0 + .06, y: base, z: cz }); pane(slab(.008, H, g.doorZ0 - g.z0 - .08), { x: g.x1 - .06, y: base, z: (g.z0 + g.doorZ0) / 2 }); pane(slab(.008, H, g.z1 - g.doorZ1 - .08), { x: g.x1 - .06, y: base, z: (g.doorZ1 + g.z1) / 2 })
  pane(gable(w - .08, d - .08, rise, .01), { x: cx, y: base + H, z: cz })
  // the benches: tomatoes in boxes, up their canes
  for (const side of [-1, 1]) {
    const z = side < 0 ? g.z0 + .56 : g.z1 - .56, W = w - .72, bx = cx - .12
    for (let i = 0; i < 6; i++) add(bevel(W, .028, .1), i % 2 ? GREY_WOOD : WOOD_WARM, { x: bx, y: .74, z: z - .29 + i * .117 }, 'rough'); for (const x of [g.x0 + .4, bx, g.x1 - .65]) { for (const s of [-1, 1]) add(bevel(.06, .74, .06), WOOD_DARK, { x, z: z + s * .28 }, 'rough'); add(bevel(.05, .06, .6), WOOD_DARK, { x, y: .24, z }, 'rough') }
    for (const s of [-1, 1]) add(bevel(W - .18, .22, .025), WOOD_LIGHT, { x: bx, y: .77, z: z + s * .27 }, 'rough'); for (const s of [-1, 1]) add(bevel(.025, .22, .52), WOOD_LIGHT, { x: bx + s * (W / 2 - .1), y: .77, z }, 'rough'); add(slab(W - .24, .15, .52), SOIL, { x: bx, y: .79, z }, 'soil')
    for (let i = 0; i < 6; i++) {
      const x = g.x0 + .65 + i * .62, top = 1.02 + r.range(0, .12), stem = t => [x + Math.sin(t * 13 + i) * .025, .93 + t * top, z + Math.cos(t * 13 + i) * .025]
      add(rod([x, .92, z], [x, 2.12, z], .008, 6), 0xc9a86a, {}, 'wood'); crops.push(piece(pipe([0, .25, .5, .75, 1].map(stem), .008, 20, 6), 0x6d8f45, {}, 'leaf'))
      for (let k = 0; k < 13; k++) {
        const q = stem(.1 + k / 13 * .9), b = k * 2.4 + i, len = .2 * (1 - k * .035), drop = r.range(-.35, .1)
        for (let m = 1; m < 6; m++) for (const s of m === 5 ? [0] : [-1, 1]) { const t = m / 5, e = b + s * .95; leaves.add(q[0] + Math.cos(b) * len * t, q[1] + drop * len * t * t, q[2] + Math.sin(b) * len * t, Math.cos(e) * .95, -.25, Math.sin(e) * .95, .085 * (1.1 - Math.abs(t - .6)), .046, (k + m) % 3 ? LEAF_B : LEAF_A, r.range(.8, 1.1), Math.cos(b) * .4, .85, Math.sin(b) * .4) }
      }
      for (let k = 0; k < 4; k++) { const q = stem(.16 + k * .2), b = k * 2.1 + i, x1 = q[0] + Math.cos(b) * .055, z1 = q[2] + Math.sin(b) * .055 - side * .03; for (let m = 0; m < 5; m++) fruit.push(piece(orb(.0215, 1), [RED, RED, 0xe0562c, 0xe8a03a, 0x9db24a][(m + k) % 5], { x: x1 + (m % 2 - .5) * .036, y: q[1] - .02 - m * .024, z: z1 + ((m >> 1) % 2 - .5) * .034 }, 'plain', { rough: .15 })) }
    }
    for (let p = 0; p < 5; p++) { const x = g.x0 + .7 + p * .42; for (let k = 0; k <= p % 3; k++) add(pot(.095 - k * .002, .15), POT, { x, y: .035 + k * .035, z: z + r.range(-.04, .04) }, 'stone') }
    add(pillow(.55, .4, .2, 8), 0x4d6f45, { x: g.x1 - 1.05, y: .035, z, ry: .2 }, 'plain', { rough: .45 })
  }
  // the watering can by the door, a thermometer, a hoe
  const x = g.x1 - .62, z = g.doorZ0 - .28
  add(turned([[0, 0], [.115, 0], [.12, .01], [.105, .22], [.11, .23], [.1, .23], [.1, .02], [0, .02]], 28), ZINC, { x, y: .035, z }, 'brushed', { rough: .4 }); add(rod([x + .09, .08, z], [x + .32, .32, z], .017, 12, .011), ZINC, {}, 'brushed', { rough: .4 }); add(turned([[0, 0], [.012, 0], [.045, .05], [0, .062]], 18), ZINC, { x: x + .31, y: .31, z, rz: -.85 }, 'brushed', { rough: .4 }); add(pipe([[x - .1, .1, z], [x - .2, .2, z], [x - .13, .36, z], [x + .03, .37, z], [x + .09, .26, z]], .008, 22, 8), ZINC, {}, 'brushed', { rough: .4 })
}

// ---------- the beds, the trees, the hedges ----------
function buildPlanting(add, crops, leaves, blooms, fruit, blossom, litter, r) {
  const { beds, trees, fence } = HOME_LAYOUT
  for (const [b, { x, z, w, d }] of beds.entries()) {
    for (let k = 0; k < 2; k++) { const y = k * .185; for (const s of [-1, 1]) { add(bevel(w, .18, .045, .008), k ? WOOD_WARM : 0x9b7048, { x, y, z: z + s * (d / 2 - .022) }, 'rough'); add(bevel(.045, .18, d - .09, .008), k ? 0x9b7048 : WOOD_WARM, { x: x + s * (w / 2 - .022), y, z }, 'rough') } }
    for (const a of [-1, 1]) for (const c of [-1, 1]) add(bevel(.07, .42, .07, .008), WOOD_DARK, { x: x + a * (w / 2 - .07), z: z + c * (d / 2 - .07) }, 'rough')
    add(cloth(22, 10, (u, v) => [x + (u - .5) * (w - .09), .315 + .025 * Math.cos(v * Math.PI * 4) + r.range(0, .008), z + (v - .5) * (d - .09)]), SOIL, {}, 'soil', { relief: .8, scale: .7 })
    add(bevel(.12, .08, .008), CREAM, { x: x - w / 2 + .24, y: .5, z: z + d / 2 - .16, rx: -.12 }, 'wood'); add(rod([x - w / 2 + .24, .3, z + d / 2 - .165], [x - w / 2 + .24, .52, z + d / 2 - .165], .007, 6), WOOD_LIGHT, {}, 'wood')
    for (let i = 0; i < 7; i++) for (const s of [-.26, .26]) {
      const px = x - w / 2 + .28 + i * (w - .56) / 6, pz = z + s, y = .34, seed = r()
      if (b === 0) { // lettuce: ruffled rosettes, green and red
        for (let k = 0; k < 15; k++) set(crops, cut('lettuce', () => leaf('fiddle', .15, .13, { fold: .5, droop: -.7, seg: 6, wave: .13 })), (i + (s > 0)) % 3 ? [0x8fc053, 0x7bb04a, 0xa5cf66][k % 3] : [0x8a4550, 0x9b5a55, 0x7fa050][k % 3], [px, y, pz], k * 2.4 + seed, .2 + k * .08, 1.45 - k * .055)
      } else if (b === 1) { // strawberries
        for (let k = 0; k < 9; k++) { const a = k * 2.4 + seed, q = .05 + r.range(.03, .08), h = y + r.range(.07, .15); crops.push(piece(rod([px, y - .02, pz], [px + Math.cos(a) * q, h, pz + Math.sin(a) * q], .0022, 4), 0x7a9a4a, {}, 'leaf')); for (const e of [-1, 0, 1]) set(crops, cut('berryleaf', () => leaf('oval', .075, .06, { fold: .25, droop: .4, seg: 4, wave: .1 })), k % 2 ? LEAF_A : 0x4c7f3c, [px + Math.cos(a) * q, h, pz + Math.sin(a) * q], a + e * .95, .1, 1) }
        for (let k = 0; k < 4; k++) { const a = k * 1.7 + seed * 5, q = r.range(.11, .16); fruit.push(piece(turned([[0, 0], [.008, .002], [.018, .018], [.017, .03], [.006, .036], [0, .036]], 12), k ? RED : 0xe8b0a0, { x: px + Math.cos(a) * q, y: y + .012, z: pz + Math.sin(a) * q, rz: .5, ry: a }, 'soil', { relief: .4, rough: .3 })) } if (i % 2) blossomAt(blooms, px + .04, y + .17, pz, .024, 0xffffff, r, 5)
      } else for (let k = 0; k < 9; k++) { // carrots: feathery tops, orange shoulders
        const a = k * 2.4 + seed, h = r.range(.2, .32), lean = r.range(.02, .11), tip = t => [px + Math.cos(a) * lean * t * t, y + h * t, pz + Math.sin(a) * lean * t * t]
        crops.push(piece(rod(tip(0), tip(1), .0022, 4), 0x7fae4c, {}, 'leaf')); for (let m = 3; m < 11; m++) for (const e of [-1, 1]) { const p = tip(m / 10); leaves.add(...p, Math.cos(a + e * 1.2) * .8, .5, Math.sin(a + e * 1.2) * .8, .055 * (1.25 - m / 11), .013, 0x7fb04e, r.range(.85, 1.1), 0, 1, 0) }
        if (!k) crops.push(piece(drum(.014, .017, .022, 10), 0xe57a2c, { x: px, y: y - .005, z: pz }, 'plain'))
      }
    }
    if (b) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) blossomAt(blooms, x + s * (w / 2 - .13), .42 + r.range(0, .07), z - .4 + i * .1, .03, i % 2 ? 0xf29a2e : GOLD, r, 10)
  }
  // Berry bushes: a dark heart, and leaves lying outward all round it
  for (const [i, [x, z]] of BUSHES.entries()) {
    const wide = r.range(.62, .78), tall = r.range(.5, .62)
    for (let k = 0; k < 9; k++) { const a = k * 2.4; add(rod([x + Math.cos(a) * .06, 0, z + Math.sin(a) * .06], [x + Math.cos(a) * wide * .7, tall * r.range(1, 1.7), z + Math.sin(a) * wide * .7], .012, 5, .004), 0x5d4632, {}, 'bark') }
    for (let k = 0; k < 1000; k++) {
      const a = r.range(0, TAU), up = r.range(-.75, 1), q = Math.sqrt(1 - up * up), deep = Math.pow(r(), .35), lump = 1 + .16 * Math.sin(a * 5 + i) * Math.sin(up * 6 + i), nx = Math.cos(a) * q, nz = Math.sin(a) * q
      leaves.add(x + nx * wide * deep * lump, .62 + up * tall * deep * lump, z + nz * wide * deep * lump, nx * .8 + r.range(-.4, .4), up * .4 + r.range(-.5, .3), nz * .8 + r.range(-.4, .4), r.range(.11, .165), .095, [LEAF_A, LEAF_DARK, LEAF_B][(k + i) % 3], .42 + deep * .66, nx * .7, up * .5 + .5, nz * .7)
      if (k % 26 === 0) { if (i % 3) for (let m = 0; m < 5; m++) fruit.push(piece(orb(.013, 0), i % 2 ? RED : 0x7a2a3c, { x: x + nx * wide * 1.02 * lump + r.range(-.012, .012), y: .62 + up * tall * lump - m * .02, z: z + nz * wide * 1.02 * lump }, 'plain', { rough: .15 })); else blossomAt(blooms, x + nx * wide * 1.04 * lump, .62 + up * tall * lump, z + nz * wide * 1.04 * lump, .055, k % 52 ? PINK : 0xf6d3da, r, 6, .8, nz || .1) }
    }
  }
  // Apple trees: a leaning trunk that forks and forks again, leaves in clumps on the outer twigs
  for (const [n, { x, z, s }] of trees.entries()) {
    const crown = [], twig = []
    add(pipe([[x + .05, -.05, z], [x - .03, .6 * s, z + .04], [x + .06, 1.2 * s, z], [x, 1.75 * s, z - .03]], .165 * s, 18, 14), 0x7d6450, {}, 'bark'); for (let i = 0; i < 6; i++) { const a = i * 1.05 + n; add(pipe([[x + Math.cos(a) * .1, .32, z + Math.sin(a) * .1], [x + Math.cos(a) * .21, .08, z + Math.sin(a) * .21], [x + Math.cos(a) * .42, -.04, z + Math.sin(a) * .42]], .062, 8, 7), 0x7d6450, {}, 'bark') }
    const grow = (p, a, up, len, q, level) => {
      const e = [p[0] + Math.cos(a) * Math.cos(up) * len, p[1] + Math.sin(up) * len, p[2] + Math.sin(a) * Math.cos(up) * len], m = p.map((v, i) => (v + e[i]) / 2 + (i === 1 ? .06 : r.range(-.07, .07)))
      add(pipe([p, m, e], q, level ? 5 : 9, level > 1 ? 4 : 8), 0x7d6450, {}, 'bark')
      if (level === 2) { crown.push(e); twig.push(m); return }
      for (let i = 0; i < (level ? 3 : 4); i++) grow(i ? e : m, a + (i - 1.2) * .85 + r.range(-.2, .2), up * .5 + r.range(-.12, .55), len * r.range(.62, .82), q * .52, level + 1)
    }
    for (let i = 0; i < 5; i++) grow([x, (1.4 + i * .075) * s, z], i * TAU / 5 + n, r.range(.55, .95), .82 * s, .078 * s, 0)
    const mid = [x, 2.85 * s, z]
    for (const [k, c] of [...crown, ...twig].entries()) for (let i = 0; i < 60; i++) {
      const a = r.range(0, TAU), up = r.range(-1, 1), q = Math.sqrt(1 - up * up), l = Math.cbrt(r()) * .36, p = [c[0] + Math.cos(a) * q * l, c[1] + up * l * .8, c[2] + Math.sin(a) * q * l]
      const nx = p[0] - mid[0], ny = p[1] - mid[1] + .5, nz = p[2] - mid[2], len = Math.hypot(nx, ny, nz) || 1, out = Math.min(1, len / 1.7)
      leaves.add(...p, Math.cos(a) * .8, r.range(-.65, .15), Math.sin(a) * .8, r.range(.12, .17), .092, [LEAF_A, LEAF_B, LEAF_DARK, LEAF_A][(i + k) % 4], .5 + out * .55 + r.range(-.08, .08), nx / len * .8, ny / len * .8 + .2, nz / len * .8)
      if (i % 5 === 0) blossomAt(blossom, p[0], p[1] + .02, p[2], .045, i % 10 ? 0xffeae4 : 0xf6bdc4, r, 5, .7, nz / len || .1)
      if (i === 7 && k % 4 === 0) { fruit.push(piece(turned([[0, .006], [.012, 0], [.031, .012], [.041, .038], [.034, .062], [.014, .072], [0, .063]], 14), k % 8 ? 0xc23a2c : 0xd8a13a, { x: p[0], y: p[1] - .09, z: p[2] }, 'plain', { rough: .3 })); fruit.push(piece(rod([p[0], p[1] - .025, p[2]], [p[0], p[1] + .02, p[2]], .003, 4), 0x5d4632, {}, 'bark')) }
    }
    for (let i = 0; i < 620; i++) { const a = r.range(0, TAU), q = 2.9 * Math.sqrt(r()); litter.add(x + Math.cos(a) * q, .035 + r.range(0, .03), z + Math.sin(a) * q, Math.cos(i), r.range(-.1, .1), Math.sin(i), r.range(.08, .12), .06, [0xbd5721, 0xecad34, 0xc98a2c, 0x9c4a22][i % 4], r.range(.7, 1.1), 0, 1, 0) }
  }
  // daisies, campion and lupins under the back fence, down the sides
  for (let i = 0; i < 330; i++) {
    const back = i < 230, x = back ? r.range(-12.3, 12.3) : -12.55 + r.range(0, .5), z = back ? fence.z0 + .35 + r() ** 1.5 * .95 : r.range(-15, 8.6), h = r.range(.2, .58), a = r.range(0, TAU), top = [x + Math.cos(a) * .05, h, z + Math.sin(a) * .05]
    if (x < -10.2 && z < -15) continue
    crops.push(piece(rod([x, 0, z], top, .0035, 4), LEAF_DARK, {}, 'leaf')); for (let k = 0; k < 5; k++) { const b = k * 2.4 + a; leaves.add(x, h * k / 7, z, Math.cos(b) * .7, .7, Math.sin(b) * .7, .17, .022, k % 2 ? LEAF_A : LEAF_B, 1, 0, 1, .2) }
    if (i % 9 === 0) for (let k = 0; k < 30; k++) { const t = k / 30, b = k * 2.4; blooms.add(x, h + t * .28, z, Math.cos(b) * .85, .4, Math.sin(b) * .85, .042 * (1.1 - t * .7), .03, i % 2 ? 0x7b6cc4 : 0xc77bb4, .8 + t * .3, Math.cos(b) * .6, .5, Math.sin(b) * .6) } else blossomAt(blooms, ...top, i % 3 ? .042 : .034, i % 3 ? 0xfffaf0 : PINK, r, i % 3 ? 11 : 5, .9, .35)
  }
}

// ---------- on the decks ----------
function buildPatio(add, glow, crops, leaves, blooms, plantLeaves, plantParts, r) {
  const y = HOME_LAYOUT.backDeck.y, tx = -3.1, tz = -7.05
  add(soft(.86, .03, .86, .012), WOOD_LIGHT, { x: tx, y: y + .68, z: tz }, 'rough'); for (const a of [-1, 1]) for (const b of [-1, 1]) add(rod([tx + a * .36, y, tz + b * .36], [tx + a * .3, y + .68, tz + b * .3], .02, 10, .026), WOOD_DARK, {}, 'rough'); for (const s of [-1, 1]) add(bevel(.62, .06, .02), WOOD_WARM, { x: tx, y: y + .62, z: tz + s * .3 }, 'rough')
  for (const [dx, dz, c] of [[-.16, .1, CREAM], [.18, -.12, TERRA]]) { add(turned([[0, 0], [.033, 0], [.039, .012], [.041, .09], [.0375, .09], [.035, .01], [0, .01]], 20), c, { x: tx + dx, y: y + .71, z: tz + dz }, 'plain', { rough: .25 }); add(drum(.037, .037, .002, 16), 0x3a2217, { x: tx + dx, y: y + .785, z: tz + dz }, 'plain', { rough: .1 }); add(new THREE.TorusGeometry(.026, .0055, 7, 14, Math.PI).rotateZ(-HALF), c, { x: tx + dx + .038, y: y + .757, z: tz + dz }, 'plain', { rough: .25 }) }
  herb(plantParts, plantLeaves, tx + .02, y + .71, tz + .24, .95, 77, 0x6f9f58)
  add(soft(.24, .012, .3, .003), 0x35566d, { x: tx - .2, y: y + .71, z: tz - .2, ry: .3 }, 'weave')
  // two slatted garden chairs, a cushion each
  for (const [x, face] of [[-3.92, 1], [-2.28, -1]]) {
    for (let i = 0; i < 6; i++) add(bevel(.07, .022, .5), WOOD_WARM, { x: x + face * (-.2 + i * .08), y: y + .42 - i * -.004, z: tz }, 'rough'); for (let i = 0; i < 6; i++) add(bevel(.02, .5, .068), WOOD_WARM, { x: x - face * .27, y: y + .47, z: tz - .2 + i * .08, rz: face * .2 }, 'rough'); add(bevel(.03, .06, .52), WOOD_WARM, { x: x - face * .37, y: y + .94, z: tz, rz: face * .2 }, 'rough')
    for (const s of [-1, 1]) { add(bevel(.045, .43, .045), WOOD_DARK, { x: x - face * .22, y, z: tz + s * .24 }, 'rough'); add(bevel(.045, .64, .045), WOOD_DARK, { x: x + face * .22, y, z: tz + s * .24 }, 'rough'); add(bevel(.54, .03, .07), WOOD_WARM, { x: x - face * .02, y: y + .63, z: tz + s * .25 }, 'rough') }
    add(pillow(.44, .44, .09, 10, .04), face > 0 ? SAGE : TERRA, { x: x + face * .01, y: y + .43, z: tz }, 'weave')
  }
  // the rain barrel under its downpipe, the compost in the corner
  add(turned([[0, 0], [.27, 0], [.315, .28], [.325, .45], [.315, .62], [.28, .88], [.262, .88], [.29, .6], [.24, .8], [0, .8]], 26), 0x8b6848, { x: -5.25, z: -5.4 }, 'rough', { grain: 'y' }); for (const [q, h] of [[.304, .16], [.329, .45], [.304, .72]]) add(ring(q, .009, 36, 6), IRON, { x: -5.25, y: h, z: -5.4 }, 'sheet'); add(drum(.262, .262, .003, 26), 0x4c6a70, { x: -5.25, y: .8, z: -5.4 }, 'plain', { rough: .03, metal: .4 }); add(pipe([[-5.25, .14, -5.71], [-5.25, .14, -5.78], [-5.25, .1, -5.8]], .012, 8, 8), BRASS, {}, 'brushed')
  for (let k = 0; k < 6; k++) for (const s of [-1, 1]) { add(bevel(1.1, .1, .025), GREY_WOOD, { x: -11.9, y: .02 + k * .135, z: -15.8 + s * .53 }, 'rough'); add(bevel(.025, .1, 1.1), GREY_WOOD, { x: -11.9 + s * .53, y: .08 + k * .135, z: -15.8 }, 'rough') } add(new THREE.SphereGeometry(.62, 14, 6, 0, TAU, 0, HALF).scale(.8, .5, .8), 0x5a4330, { x: -11.9, y: .42, z: -15.8 }, 'soil', { relief: 2 })
  // posts and the festoon between them
  for (const x of [-4.5, 4.5]) add(bevel(.08, 2.56, .08, .01), WOOD_DARK, { x, y, z: -8.1 }, 'rough')
  for (const [ax, az, bx, bz] of [[-4.5, -8.1, -9.4, -7.8], [4.5, -8.1, 6.4, -12.6], [-4.5, -8.1, 4.5, -8.1]]) {
    const n = Math.round(Math.hypot(bx - ax, bz - az) / .62), at = t => [ax + (bx - ax) * t, 2.73 - Math.sin(t * Math.PI) * .42, az + (bz - az) * t]
    add(pipe(Array.from({ length: 9 }, (_, i) => at(i / 8)), .006, 40, 5), 0x24272a)
    for (let i = 1; i < n; i++) { const p = at(i / n); add(drum(.016, .019, .05, 10), 0x24272a, { x: p[0], y: p[1] - .05, z: p[2] }); glow.push(piece(turned([[0, 0], [.016, .004], [.032, .028], [.03, .05], [.014, .075], [0, .078]], 12), 0xffe29c, { x: p[0], y: p[1] - .125, z: p[2] })) }
  }
  // geraniums and ferns in pots on both decks
  for (const [i, [x, z]] of [[-3.46, 6.46], [.35, 6.38], [3.76, 6.5], [2, -7.46], [4.1, -6.5], [-4.3, -7.75]].entries()) {
    add(pot(.23, .38), POT, { x, y, z }, 'stone'); add(drum(.2, .2, .01, 18), SOIL, { x, y: y + .325, z }, 'soil')
    if (i % 3 === 2) { fern(plantParts, plantLeaves, x, y + .2, z, 1.5, 50 + i, true); continue }
    for (let k = 0; k < 190; k++) { const a = r.range(0, TAU), q = Math.sqrt(r()), up = Math.sqrt(1 - q * q); leaves.add(x + Math.cos(a) * q * .27, y + .36 + up * .22 * r.range(.6, 1), z + Math.sin(a) * q * .27, Math.cos(a) * .8, r.range(-.5, .2), Math.sin(a) * .8, .085, .08, k % 3 ? LEAF_A : LEAF_B, .6 + up * .5, Math.cos(a) * q * .6, .4 + up * .6, Math.sin(a) * q * .6) }
    for (let k = 0; k < 13; k++) { const a = k * 2.4, q = .06 * Math.sqrt(k), h = y + .64 + r.range(-.02, .09) - q * .4, px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q; crops.push(piece(rod([px, y + .42, pz], [px, h, pz], .003, 4), LEAF_B, {}, 'leaf')); for (let m = 0; m < 6; m++) { const b = m * 1.05; blossomAt(blooms, px + Math.cos(b) * .026, h + (m % 2) * .012, pz + Math.sin(b) * .026, .024, i % 2 ? 0xf4e9ea : 0xdf4f63, r, 5) } }
  }
  // lanterns on the front steps, a broom by the door
  for (const x of [-3.05, .22]) { const z = 7.36; add(bevel(.15, .02, .15), IRON, { x, y, z }, 'sheet'); for (const a of [-1, 1]) for (const b of [-1, 1]) add(bevel(.01, .2, .01), IRON, { x: x + a * .062, y: y + .02, z: z + b * .062 }, 'sheet'); add(new THREE.ConeGeometry(.105, .07, 4).rotateY(Math.PI / 4).translate(0, .035, 0), IRON, { x, y: y + .22, z }, 'sheet'); add(ring(.03, .004, 16, 5).rotateX(HALF), IRON, { x, y: y + .31, z }, 'sheet'); glow.push(piece(drum(.026, .026, .1, 14), 0xffe7bd, { x, y: y + .02, z })) }
}

// The porch swing: { root, pivot }, the pivot swinging under the beam
function buildSwing(S) {
  const sw = HOME_LAYOUT.swing, root = new THREE.Group(), still = [], hung = [], W = 3.1, D = 1.95, top = sw.pivotY, bw = sw.width, L = sw.chainL
  root.position.set(sw.x, 0, sw.z)
  root.rotation.y = sw.ry
  const add = (...a) => { still.push(piece(...a)) }, hang = (...a) => { hung.push(piece(...a)) }
  for (const s of [-1, 1]) {
    for (const z of [-1, 1]) { add(bevel(.12, 2.54, .12, .012), WOOD_WARM, { x: s * W / 2, z: z * (D / 2 - .02), rx: -z * .35 }, 'rough'); add(soft(.26, .08, .26, .02), PLINTH, { x: s * W / 2, y: -.02, z: z * (D / 2) }, 'stone') }
    add(bevel(.08, .1, D - .55), WOOD_WARM, { x: s * W / 2, y: .72, z: 0 }, 'rough'); add(rod([s * W / 2, 1.75, 0], [s * (W / 2 - .55), top, 0], .038, 6), WOOD_WARM, {}, 'rough')
    for (const y of [.77, 2.42]) add(drum(.018, .018, .02, 6).rotateZ(-s * HALF), STEEL, { x: s * (W / 2 + .06), y, z: 0 }, 'brushed')
  }
  add(bevel(W + .5, .15, .15, .014), WOOD_WARM, { y: top }, 'rough')
  // striped canvas over a ridge, sagging between its poles, a scalloped edge
  const span = W + .7, ridge = top + .55, eave = top + .14, half = .98
  for (const z of [-1, 0, 1]) add(rod([-span / 2, z ? eave : ridge - .015, z * half], [span / 2, z ? eave : ridge - .015, z * half], .018, 10), WOOD_LIGHT, {}, 'wood'); for (const s of [-1, 1]) for (const z of [-1, 1]) add(rod([s * W / 2, eave, z * half], [s * W / 2, ridge, 0], .016, 8), WOOD_LIGHT, {}, 'wood'); for (const s of [-1, 1]) add(rod([s * W / 2, top + .1, 0], [s * W / 2, ridge, 0], .018, 8), WOOD_LIGHT, {}, 'wood')
  for (let i = 0; i < 16; i++) for (const z of [-1, 1]) {
    const x0 = -span / 2 + i * span / 16, c = i % 2 ? CREAM : SAGE
    add(cloth(3, 8, (u, v) => { const x = x0 + u * span / 16, sag = Math.sin(v * Math.PI) * .055; return [x, ridge + .012 + (eave - ridge) * v - sag, z * half * v * 1.01] }), c, {}, 'weave')
    add(cloth(5, 3, (u, v) => [x0 + u * span / 16, eave + .012 - v * (.1 + .07 * Math.sin(u * Math.PI)), z * (half * 1.012 + .008 * v)]), c, {}, 'weave')
  }
  // the bench on its chains: links, turned one against the next
  for (const s of [-1, 1]) {
    const x = s * (bw / 2 - .05), chain = (a, b) => { const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), n = Math.round(v.length() / .045), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize()); for (let i = 0; i < n; i++) hang(new THREE.TorusGeometry(.016, .0042, 5, 9).scale(.8, 1.55, 1), STEEL, { x: a[0] + v.x * (i + .5) / n, y: a[1] + v.y * (i + .5) / n, z: a[2] + v.z * (i + .5) / n, q: q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), i % 2 * HALF)) }, 'brushed') }
    chain([x, 0, 0], [x, -(L - .72), 0]); chain([x, -(L - .72), 0], [x, -L + .28, .3]); chain([x, -(L - .72), 0], [x, -L + .34, -.33]); hang(new THREE.TorusGeometry(.028, .006, 6, 16), STEEL, { x, y: -(L - .72) }, 'brushed')
    hang(bevel(.07, .05, .74), WOOD_WARM, { x, y: -L + .25, z: .01 }, 'rough'); for (const z of [-.28, .3]) hang(bevel(.055, .3, .055), WOOD_WARM, { x, y: -L - .04, z }, 'rough')
  }
  for (let i = 0; i < 7; i++) hang(bevel(bw - .04, .025, .08), i % 2 ? WOOD_WARM : 0xb68555, { y: -L - .035, z: -.27 + i * .095 }, 'rough'); for (const x of [-.75, 0, .75]) hang(bevel(.06, .06, .64), WOOD_DARK, { x, y: -L - .09, z: .02 }, 'rough'); for (let i = 0; i < 5; i++) hang(bevel(bw - .12, .075, .022), WOOD_WARM, { y: -L + .1 + i * .1, z: -.32 - i * .024, rx: -.23 }, 'rough'); for (const x of [-.95, 0, .95]) hang(bevel(.045, .62, .03), WOOD_DARK, { x, y: -L, z: -.33, rx: -.23 }, 'rough')
  for (let i = -1; i <= 1; i++) { const w = (bw - .2) / 3; hang(soft(w - .01, .1, .58, .045, 4), TERRA, { x: i * w, y: -L - .01, z: .04 }, 'weave'); hang(soft(w - .01, .42, .1, .045, 4), TERRA, { x: i * w, y: -L + .09, z: -.24, rx: -.23 }, 'weave'); for (const [a, b] of [[-.12, .1], [.12, .1], [0, -.1]]) hang(orb(.013, 1), 0x9d4c30, { x: i * w + a, y: -L + .093, z: .04 + b, sy: .4 }) }
  for (const [x, c, a] of [[-.82, CREAM, .3], [-.42, SAGE, -.15], [.8, CREAM, -.3]]) hang(pillow(.4, .4, .15, 12), c, { x, y: -L + .27, z: -.1, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(HALF - .35, 0, a)) }, 'weave')
  hang(cloth(12, 16, (u, v) => { const q = v * 1.05; return [.28 + (u - .5) * .42 + v * .04, q < .35 ? -L + .52 - q * 1.05 : q < .8 ? -L + .115 : -L + .115 - (q - .8), q < .35 ? -.24 + q * .25 : q < .8 ? -.15 + (q - .35) * 1.08 : .345] }, .01), 0xe3d5b4, {}, 'wool', { relief: 1.5 })
  const mat = S.both(true), pivot = new THREE.Group(), stand = new THREE.Mesh(join(still), mat), bench = new THREE.Mesh(join(hung), mat)
  for (const m of [stand, bench]) m.castShadow = m.receiveShadow = true
  pivot.position.y = top
  pivot.add(bench)
  root.add(stand, pivot)
  return { root, pivot }
}

// Detailed articulated golden-amber Nordic farm dog for the fenced backyard!
export function createHomeDog(S = createSurfaces({ size: 16 })) {
  const root = new THREE.Group()
  root.name = 'home-dog'
  const coat = 0xcf9148, coatDark = 0xab6c2b, cream = 0xefe0c0, nose = 0x1e1915, collar = 0xc73228, tag = 0xe8c456
  const mat = S.both(true)
  // short thick fur, and what isn't
  const fur = (geo, color, xf) => piece(geo, color, xf, 'wool', { relief: .55, scale: .45 })
  const bare = (geo, color, xf, rough = .3, metal = 0) => piece(geo, color, xf, 'plain', { rough, metal })

  // Torso, chest fluff, collar & gold tag
  const torsoMesh = new THREE.Mesh(join([
    fur(orb(.19, 3), coat, { y: .46, z: -.025, sx: .95, sy: .91, sz: 2.03 }),
    fur(orb(.16, 3), coatDark, { y: .405, z: -.206, sz: 1.08 }),
    fur(orb(.128, 3), cream, { y: .356, z: .065, sy: .74, sz: 1.88 }),
    fur(orb(0.18, 3), cream, { y: 0.44, z: 0.24 }), // fluffy chest
    piece(cyl(.167, .179, .045, 24), collar, { y: .49, z: .262 }, 'weave'),
    bare(cyl(0.026, 0.026, 0.008, 18), tag, { y: 0.45, z: 0.432, rx: Math.PI / 2 }, .25, .9),
  ]), mat)
  torsoMesh.castShadow = true; torsoMesh.receiveShadow = true
  root.add(torsoMesh)

  // Quilted teal winter jacket, ochre binding and a reflective safety band.
  const fabric = [], quilt = (geo, color, xf) => piece(geo, color, xf, 'weave')
  for (let i = 0; i < 7; i++) {
    fabric.push(quilt(orb(.207, 3), i === 4 ? 0xf6d777 : i % 2 ? 0x226975 : 0x287a82,
      { y: .47, z: -.29 + i * .079, sy: .93, sz: .44, sx: 1 - .025 * Math.abs(3 - i) }))
  }
  for (const z of [-.32, .21]) fabric.push(quilt(new THREE.TorusGeometry(.181, .021, 6, 20), 0xd89036, { y: .477, z }))
  const jacket = new THREE.Mesh(join(fabric), mat)
  jacket.receiveShadow = true
  jacket.visible = false
  root.add(jacket)

  // Articulated head & snout & expressive ears pivot
  const head = new THREE.Group()
  head.position.set(0, 0.56, 0.33)
  const headMesh = new THREE.Mesh(join([
    fur(orb(.169, 3), coat, { y: .066, z: .091, sy: .94 }),
    fur(orb(.109, 3), cream, { y: -.012, z: .245, sy: .72, sz: 1.1 }),
    bare(orb(.045, 3), nose, { y: .013, z: .35, sy: .72, sz: .69 }),
    fur(orb(.025, 3), cream, { y: .141, z: .231, sy: 2.45, sz: .66 }),
    ...[-1, 1].flatMap(side => [
      bare(orb(.029, 3), nose, { x: side * .082, y: .092, z: .232 }),
      bare(orb(.0075, 1), 0xffffff, { x: side * .081, y: .102, z: .258 }),
      fur(orb(.024, 3), cream, { x: side * .093, y: .14, z: .207, sy: .56, sx: 1.35 }),
      fur(cone(.081, .173, 14), coatDark, { x: side * .103, y: .158, z: .064, rz: -side * .26, rx: .12 }),
      fur(cone(.048, .11, 12), 0xc47b66, { x: side * .11, y: .177, z: .113, rz: -side * .26, rx: .03 }),
      fur(orb(.078, 3), cream, { x: side * .084, y: -.002, z: .155, sy: .82 }),
    ]),
    // Happy pink tongue peeking slightly!
    bare(orb(.032, 2), 0xe67c84, { y: -.082, z: .294, sz: 1.3, sy: .58 }),
  ]), mat)
  headMesh.castShadow = true
  head.add(headMesh)
  const lids = new THREE.Mesh(join([-1, 1].flatMap(side => [
    fur(orb(.037, 3), coat, { x: side * .082, y: .092, z: .233 }),
    bare(orb(.026, 3), nose, { x: side * .082, y: .086, z: .268, sy: .14, sz: .2 }),
  ])), mat)
  lids.visible = false
  head.add(lids)
  root.add(head)

  // Fluffy curved wagging tail pivot
  const tail = new THREE.Group()
  tail.position.set(0, 0.52, -0.31)
  const tailMesh = new THREE.Mesh(join([
    fur(orb(.081, 3), coat, { y: .095, z: -.089, rx: -.7, sy: 1.91 }),
    fur(orb(.087, 3), coat, { y: .213, z: -.144, sy: 1.4 }),
    fur(orb(.07, 3), cream, { y: .308, z: -.095, rx: .88, sy: 1.46 }),
  ]), mat)
  tailMesh.castShadow = true
  tail.add(tailMesh)
  root.add(tail)

  // 4 independently pivoted legs with cream paws
  const legGeo = join([
    fur(cyl(.068, .043, .295, 16), coat, { y: -.29 }),
    fur(orb(.07, 3), coat, { y: -.027, sy: 1.6 }),
    fur(orb(.059, 3), cream, { y: -.296, z: .021, sy: .76, sz: 1.27 }),
  ])
  const legPos = [[-0.11, 0.34, 0.23], [0.11, 0.34, 0.23], [-0.11, 0.34, -0.23], [0.11, 0.34, -0.23]]
  const legs = legPos.map(([lx, ly, lz]) => {
    const m = new THREE.Mesh(legGeo, mat)
    m.position.set(lx, ly, lz)
    m.castShadow = true
    root.add(m)
    return m
  })

  return {
    root, head, tail, legs, jacket,
    pose(st, winter = 0) {
      const { rest, lap } = st
      jacket.visible = winter > .5
      lids.visible = rest > .65
      root.position.set(st.x, st.y - rest * .258, st.z)
      head.position.y = .56 - rest * .119 - lap * .137
      head.position.z = .33 - rest * .047
      torsoMesh.rotation.x = lap * .18
      jacket.rotation.x = torsoMesh.rotation.x
      tail.rotation.x = -rest * 1.68
      root.rotation.y = st.yaw
      head.rotation.x = st.headPitch
      head.rotation.y = st.headYaw + rest * .52
      tail.rotation.z = (1 - rest) * Math.sin(st.tailPhase) * (st.mode === 'run' || st.mode === 'glance' ? 0.58 : 0.36)
      const amp = Math.min(1, st.speed / 2.2) * (st.mode === 'run' ? 0.72 : 0.48)
      const a = Math.sin(st.phase) * amp
      const b = Math.sin(st.phase + (st.mode === 'run' ? 0.6 : Math.PI)) * amp
      legs[0].rotation.x = a - 1.43 * rest
      legs[1].rotation.x = (st.mode === 'run' ? b : -a) - 1.43 * rest
      legs[2].rotation.x = -a - 1.43 * rest
      legs[3].rotation.x = (st.mode === 'run' ? -b : a) - 1.43 * rest
    },
  }
}

// White tapered flagpole with golden brass knob, halyard rope, stone base, and real-time wind-waving vimpel!
function buildVimpelFlagpole(S, x, z, h = 9.5) {
  const root = new THREE.Group()
  root.position.set(x, 0, z)
  // Orient into a breezy SW/W wind so the pennant streams cleanly across the sunlit backyard view
  root.rotation.y = 0.55

  const poleParts = [
    piece(cyl(0.24, 0.3, 0.24, 24), PLINTH, { y: 0 }, 'stone'),
    piece(cyl(0.052, 0.095, h, 22), 0xf2f0ea, { y: 0.12 }, 'plain', { rough: .35 }),
    piece(orb(0.12, 3), 0xdcb65c, { y: h + 0.16 }, 'brushed'),
    // Cleat & halyard rope down the pole
    piece(box(0.04, 0.14, 0.06), 0x8d9398, { x: 0.1, y: 1.45, z: 0 }, 'brushed'),
    piece(cyl(0.008, 0.008, h - 1.5, 5), 0xf0ece0, { x: 0.1, y: 1.45, z: 0 }, 'weave'),
  ]
  const poleMesh = new THREE.Mesh(join(poleParts), S.both(true))
  poleMesh.castShadow = true; poleMesh.receiveShadow = true
  root.add(poleMesh)

  const ribbon = vimpel(h)
  root.add(ribbon.cloth)
  return { root, wave: ribbon.wave, dispose: ribbon.dispose }
}

// Delicate fluttering garden butterflies by day, softly glowing fireflies at dusk/night!
function buildGardenButterflies() {
  const group = new THREE.Group()
  const wingGeo = new THREE.CircleGeometry(.05, 7).scale(1, .74, 1)
  const items = []
  const spots = [[-2.0, -12.4, 0xffe066], [1.8, -14.1, 0xf8f4e8], [-5.2, -10.5, 0xffc66e], [4.5, -10.2, 0xffe478], [-0.4, -14.5, 0xf4eee0]]
  for (let i = 0; i < spots.length; i++) {
    const [cx, cz, col] = spots[i]
    const b = new THREE.Group()
    const mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })
    const left = new THREE.Mesh(wingGeo, mat)
    const right = new THREE.Mesh(wingGeo, mat)
    left.position.x = -0.055; right.position.x = 0.055
    b.add(left, right)
    group.add(b)
    items.push({ b, left, right, mat, cx, cz, phase: i * 1.37, baseCol: col })
  }
  return {
    group,
    update(clock, night, winter) {
      const show = winter < 0.45
      group.visible = show
      if (!show) return
      for (const it of items) {
        const t = clock * 0.75 + it.phase
        const x = it.cx + Math.sin(t * 1.1) * 1.8 + Math.cos(t * 0.45) * 0.7
        const z = it.cz + Math.cos(t * 0.95) * 1.5
        const y = 0.95 + Math.sin(t * 2.4) * 0.32 + (night > 0.4 ? 0.35 : 0)
        it.b.position.set(x, y, z)
        it.b.rotation.y = Math.atan2(Math.cos(t * 1.1) * 1.8, -Math.sin(t * 0.95) * 1.5)
        const flap = Math.sin(clock * (night > 0.4 ? 6 : 18) + it.phase) * 0.85
        it.left.rotation.y = flap
        it.right.rotation.y = -flap
        it.mat.color.setHex(night > 0.45 ? 0xdcff78 : it.baseCol)
      }
    },
    dispose() {
      wingGeo.dispose()
      for (const it of items) it.mat.dispose()
    },
  }
}

// Build the garden, the garage and the dog. low: fewer tufts of grass
export function buildHomeBackyard(S = createSurfaces({ size: 16 }), winterK = 0, reduce = false, low = false) {
  startPieces(9000)
  const { beds, trees, backDeck, garage } = HOME_LAYOUT, r = rng(912508)
  const parts = [], glass = [], glow = [], crops = [], fruit = [], potted = []
  const leaves = new Foliage(), blooms = new Foliage(), blossom = new Foliage(), litter = new Foliage()
  const add = (geo, color, xf, surf, opts) => { parts.push(piece(geo, color, xf, surf, opts)) }
  const lawn = buildLawn(S, low, reduce)

  // the drive, of gravel, and slate stones across the lawn
  add(slab(8.4, .035, 5.4), 0xcbbb9c, { x: 9.4, y: -.012, z: 9.4 }, 'soil', { relief: 1.3, scale: .55 })
  add(slab(6, .03, 1.7), 0xcbbb9c, { x: 2.3, y: -.012, z: 10.9 }, 'soil', { relief: 1.3, scale: .55 })
  for (const [i, [x, z]] of STONES.entries()) {
    const s = new THREE.Shape(Array.from({ length: 9 }, (_, k) => { const a = k * TAU / 9, q = .43 + .06 * Math.sin(k * 5 + i * 3); return new THREE.Vector2(Math.cos(a) * q * 1.13, Math.sin(a) * q) }))
    add(new THREE.ExtrudeGeometry(s, { depth: .035, bevelSize: .015, bevelThickness: .012, bevelSegments: 1 }).rotateX(-HALF), [0x8f9292, 0x9a968d, 0x83898c][i % 3], { x, y: -.005, z }, 'stone')
  }
  buildFence(add, leaves, r)
  buildGarage(add, glow, leaves, blooms, r)
  buildGreenhouse(add, glass, crops, leaves, fruit, r)
  buildPlanting(add, crops, leaves, blooms, fruit, blossom, litter, r)
  buildPatio(add, glow, crops, leaves, blooms, potted, parts, r)

  const group = new THREE.Group()
  group.name = 'home-backyard'
  const put = (geo, mat, name, opts) => { const g = spread(geo, mat, name, opts); group.add(g); return g }
  const mainMat = S.mat({ outside: true, side: THREE.DoubleSide, shadowSide: THREE.FrontSide })
  put(join(parts), mainMat, 'yard-built', { cell: 7 })
  group.add(lawn.ground, lawn.blade, contactShadows([
    ...beds.map(b => [b.x, .012, b.z, b.w * .72, b.d * .95, .5]), ...trees.map(t => [t.x, .012, t.z, 1.1, 1.1, .5]),
    [0, .012, -7.7, 6, 1.6, .5], [6.4, .012, -12.8, 2.2, 1.4, .3], [-3.1, backDeck.y + .006, -7.05, 1.3, .75, .35],
    [garage.x1 - .72, .074, 2.05, .62, .62, .6], [garage.x0 + 1.25, .074, 4.9, .5, .6, .5],
  ]))
  group.add(new THREE.Mesh(join(glass), S.mat({ outside: true, relief: false, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide })))
  const glowMat = S.glow(0xffc86a)
  group.add(new THREE.Mesh(join(glow), glowMat))

  // The leaves turn in the shader: their own green towards the season's, and a breath of wind through them
  const autumnK = uniform(0).setGroup(renderGroup), springK = uniform(0).setGroup(renderGroup), time = uniform(0).setGroup(renderGroup)
  const leafMat = (seasonal, still = false) => {
    // (lit by the way each leaf's clump faces, whichever side is seen: light comes through them)
    const m = S.mat({ leafy: true, relief: false, outside: true, vertexColors: false }), own = attribute('color', 'vec3')
    const turned = seasonal ? mix(mix(own, own.mul(vec3(1.25, 1.3, .8)), springK), mix(vec3(.86, .3, .05), vec3(.92, .58, .1), own.g.mul(3).clamp(0, 1)).mul(own.g.mul(2.4).add(.4)), autumnK) : own
    m.colorNode = vec4(m.colorNode.rgb.mul(turned), 1)
    m.normalNode = normalViewGeometry
    m.roughnessNode = float(.82)
    if (!reduce && !still) m.positionNode = positionLocal.add(vec3(sin(time.mul(1.6).add(positionLocal.x.mul(1.7)).add(positionLocal.y.mul(3))), sin(time.mul(2.3).add(positionLocal.z.mul(4))).mul(.5), sin(time.mul(1.9).add(positionLocal.z.mul(2)))).mul(.011).mul(positionLocal.y.clamp(0, 2)))
    return m
  }
  const plain = leafMat(false)
  const green = put(leaves.geometry(), leafMat(true), 'yard-leaves', { cell: 9 })
  const vegetables = put(join([...crops, ...potted]), S.both(true), 'yard-crops', { cell: 6, far: 15 })
  const few = { cell: 7, cast: false, far: 17 }
  const flowers = put(blooms.geometry(), plain, 'yard-flowers', few), spring = put(blossom.geometry(), plain, 'yard-blossom', few)
  const fallen = put(litter.geometry(), leafMat(false, true), 'yard-litter', few), ripe = put(join(fruit), mainMat, 'yard-fruit', { cell: 5, cast: false, far: 10 })

  const small = [vegetables, flowers, spring, fallen, ripe]
  const swing = buildSwing(S), dog = createHomeDog(S), flagpole = buildVimpelFlagpole(S, HOME_LAYOUT.flagpole.x, HOME_LAYOUT.flagpole.z, HOME_LAYOUT.flagpole.h), butterflies = buildGardenButterflies()
  group.add(swing.root, dog.root, flagpole.root, butterflies.group)
  const finish = outdoorFinish(mainMat), showers = reduce ? null : buildShowers()
  if (showers) group.add(showers.mesh)

  const summer = new THREE.Color(0x61903c), fresh = new THREE.Color(0x6ea23c), late = new THREE.Color(0x9a9147), drySummer = new THREE.Color(0x89984a), dryLate = new THREE.Color(0xb39555)
  function update(clock, climate, eye = null) {
    const { night, winter, autumn, spring: buds, rain, snow, wet, lamps } = climate
    finish(climate)
    showers?.update(clock, climate)
    lawn.tint.value.copy(summer).lerp(fresh, buds).lerp(late, autumn).multiplyScalar(1 - wet * .25)
    lawn.dry.value.copy(drySummer).lerp(fresh, buds).lerp(dryLate, autumn).multiplyScalar(1 - wet * .25)
    lawn.snow.value = winter
    autumnK.value = autumn; springK.value = buds
    if (!reduce) lawn.time.value = time.value = clock
    // (from the middle of the rooms no grass is near enough to tell)
    lawn.blade.visible = winter < .9 && (!eye || Math.abs(eye.x) > 4.8 || Math.abs(eye.z) > 2.5)
    green.visible = vegetables.visible = winter < .6
    ripe.visible = green.visible && buds < .5
    flowers.visible = green.visible && autumn < .7
    spring.visible = green.visible && buds >= .5
    fallen.visible = autumn > .4 && winter < .4
    butterflies.group.visible = !reduce && rain + snow < .15 && winter < .45 && autumn < .5
    if (eye) for (const g of small) if (g.visible) within(g, eye)
    glowMat.emissiveIntensity = .1 + lamps * 2.1
    if (!reduce) flagpole.wave(clock)
    if (butterflies.group.visible) butterflies.update(clock, night, winter)
  }
  lawn.snow.value = winterK

  return {
    group, swing, dog, flagpole, update,
    dispose() { flagpole.dispose(); butterflies.dispose(); lawn.mask.dispose() },
  }
}

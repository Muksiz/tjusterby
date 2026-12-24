// The insects of the garden at home (world/home/gardenlife.js moves them): three small butterflies, a brimstone, a small
// tortoiseshell and a peacock, that are fireflies by night, and a few bees that go from flower to flower.
import * as THREE from 'three/webgpu'
import { BUTTERFLIES, beeAt, beeFlowers, butterflyAt } from '../../world/home/gardenlife.js'
import { join, orb, piece, rod, turned } from './pieces.js'

const HALF = Math.PI / 2, BLACK = 0x1c1712

// A right wing's outlines, the body along z with its head at +z: out from the root along x. In half wingspans
const FORE = [[0, .1], [.3, .5], [.72, .84], [1, .9], [1.02, .7], [.9, .36], [.8, .1], [.4, -.04], [0, -.02]]
const HIND = [[0, .03], [.45, .03], [.82, -.08], [.92, -.36], [.78, -.66], [.54, -.84], [.3, -.78], [.12, -.48], [0, -.12]]
// what is on it: [x, z, radius, colour], each lying over the one before
const KINDS = [
  { wing: 0xf3e05a, edge: 0xe3cc3c, rim: .95, marks: [[.5, .36, .055, 0xe8842c], [.5, -.36, .055, 0xe8842c]] },
  { wing: 0xe0702a, edge: 0x2a211c, rim: .84, marks: [[.36, .42, .1, BLACK], [.6, .58, .09, BLACK], [.8, .7, .055, 0xf6eeda], [.48, .1, .06, BLACK], [.2, .16, .1, 0xf0b13e], [.25, -.2, .17, 0x3a2418], [.8, -.42, .045, 0x4f8fd0], [.66, -.6, .045, 0x4f8fd0], [.48, -.7, .045, 0x4f8fd0]] },
  { wing: 0xa63a22, edge: 0x3a2a22, rim: .88, marks: [[.76, .62, .2, 0xe9c46a], [.77, .62, .15, 0x2f3b66], [.8, .63, .07, 0x9fb6e6], [.34, .44, .08, BLACK], [.64, -.4, .21, 0xd8cdb8], [.65, -.4, .16, 0x1d1d2c], [.66, -.4, .085, 0x5f8fe0]] },
]
const SPAN = .042

function wing({ wing: color, edge, rim, marks }) {
  const parts = [], flat = pts => new THREE.ShapeGeometry(new THREE.Shape(new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, z, 0)), true).getPoints(26).map(p => new THREE.Vector2(p.x, p.y)))).rotateX(HALF)
  // (its pattern on both sides, each layer a hair's breadth over the last)
  const lay = (geo, c, h, k = 1, x = 0, z = 0) => { for (const s of h ? [-1, 1] : [0]) parts.push(piece(geo.clone(), c, { x: x * SPAN, y: s * h * .00028, z: z * SPAN, sx: SPAN * k, sy: SPAN, sz: SPAN * k }, 'plain', { rough: .8 })) }
  for (const [pts, cx, cz] of [[HIND, .1, -.1], [FORE, .1, .1]]) { lay(flat(pts), edge, 0); lay(flat(pts), color, 1, rim, cx * (1 - rim), cz * (1 - rim)) }
  for (const [i, [x, z, r, c]] of marks.entries()) lay(new THREE.CircleGeometry(r, 12).rotateX(HALF), c, 2 + i % 7, 1, x, z)
  return join(parts)
}
// the left one, its triangles turned round too: else it is lit from below
function mirrored(right) {
  const g = right.clone().scale(-1, 1, 1)
  for (const { array: a, itemSize: n } of Object.values(g.attributes)) for (let i = 0; i < a.length; i += 3 * n) for (let k = 0; k < n; k++) { const v = a[i + n + k]; a[i + n + k] = a[i + 2 * n + k]; a[i + 2 * n + k] = v }
  return g
}
function butterflyBody() {
  const L = SPAN * .62, parts = [
    piece(turned([[0, -L], [.0011, -L * .9], [.0016, -L * .4], [.0012, 0], [.0021, L * .22], [.0019, L * .5], [.0011, L * .62], [0, L * .64]], 9).rotateX(HALF), 0x3b2c22, {}, 'plain', { rough: .9 }),
    piece(orb(.0017, 1), BLACK, { z: L * .7 }),
  ]
  for (const s of [-1, 1]) { const tip = [s * .0085, .0065, L * .7 + .0135]; parts.push(piece(rod([s * .0007, .0008, L * .74], tip, .00022, 4), BLACK), piece(orb(.0006, 0), BLACK, { x: tip[0], y: tip[1], z: tip[2] })) }
  return join(parts)
}
// A bumblebee, 2 cm long: a striped, tapering back part, a furred front with a gold collar, a head with its feelers, and
// yellow pollen on its hind legs
function beeBody() {
  const parts = [], GOLD = 0xe9ab2c, band = (z0, r0, z1, r1, c) => parts.push(piece(turned([[r0, z0], [(r0 + r1) / 2 * 1.03, (z0 + z1) / 2], [r1, z1]], 12).rotateX(HALF), c, { y: 0 }, 'plain', { rough: .95 }))
  const back = [[-.0125, .0002], [-.0108, .0024], [-.0088, .0037], [-.0066, .0044], [-.0044, .0045], [-.002, .0036], [-.0004, .0022]]
  for (let i = 0; i + 1 < back.length; i++) band(...back[i], ...back[i + 1], i === 0 ? 0xf3ead6 : i % 2 ? BLACK : GOLD)
  parts.push(piece(orb(.0043, 2), BLACK, { z: .0028, sy: .95 }, 'plain', { rough: 1 }), piece(orb(.0041, 1), GOLD, { y: .0006, z: .0048, sz: .6 }, 'plain', { rough: 1 }), piece(orb(.0025, 1), BLACK, { y: -.0006, z: .0084 }, 'plain', { rough: .6 }))
  for (const s of [-1, 1]) {
    parts.push(piece(orb(.0011, 1), 0x0c0a09, { x: s * .0019, z: .0091 }, 'plain', { rough: .1 }), piece(rod([s * .0008, .001, .0102], [s * .0032, .0024, .0142], .00025, 4), BLACK))
    for (const [z, reach, dz] of [[.0052, .0052, .003], [.0026, .006, 0], [-.0002, .006, -.004]]) parts.push(piece(rod([s * .0024, -.0022, z], [s * reach, -.0062, z + dz], .00042, 4), BLACK))
    parts.push(piece(orb(.0013, 1), 0xf0c02e, { x: s * .0046, y: -.0045, z: -.0028 }, 'plain', { rough: 1 }))
  }
  return join(parts)
}
function beeWings() {
  const parts = []
  for (const s of [-1, 1]) for (const [l, w, a] of [[.0125, .0046, .35], [.0085, .0034, .95]]) parts.push(new THREE.CircleGeometry(1, 12).scale(l / 2, w / 2, 1).translate(l / 2, 0, 0).rotateX(-HALF).rotateY(a).rotateZ(.42).scale(s, 1, 1).translate(s * .0014, .0036, .0026).toNonIndexed())
  return join(parts)
}

// S: createSurfaces(); flowers: where there are any, [x, y, z]. { group, update(clock, night), dispose() }
export function buildInsects(S, flowers) {
  const group = new THREE.Group(), own = []
  group.name = 'home-insects'
  const mat = S.both(true), body = butterflyBody(), dotGeo = new THREE.IcosahedronGeometry(.009, 1), dotMat = new THREE.MeshBasicMaterial({ color: 0xdcff78 }), here = {}
  own.push(body, dotGeo, dotMat)
  const flying = BUTTERFLIES.map((b, i) => {
    const root = new THREE.Group(), day = new THREE.Group(), right = wing(KINDS[i]), left = mirrored(right), wings = [new THREE.Mesh(right, mat), new THREE.Mesh(left, mat)], dot = new THREE.Mesh(dotGeo, dotMat)
    own.push(right, left)
    day.add(new THREE.Mesh(body, mat), ...wings); root.add(day, dot); group.add(root)
    return { b, root, day, dot, wings }
  })
  const homes = beeFlowers(flowers).filter(f => f.length > 1), beeGeo = beeBody(), wingGeo = beeWings(), wingMat = new THREE.MeshBasicMaterial({ color: 0xe8eef2, transparent: true, opacity: .42, side: THREE.DoubleSide, depthWrite: false })
  own.push(beeGeo, wingGeo, wingMat)
  const bees = new THREE.InstancedMesh(beeGeo, mat, Math.max(1, homes.length)), whirr = new THREE.InstancedMesh(wingGeo, wingMat, bees.count)
  for (const m of [bees, whirr]) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(m) }
  bees.name = 'bees'
  const at = new THREE.Object3D()
  at.rotation.order = 'YXZ'
  return {
    group,
    update(clock, night) {
      const dark = night > .45
      for (const { b, root, day, dot, wings } of flying) {
        const p = butterflyAt(b, clock, here)
        root.position.set(p.x, p.y + (dark ? .35 : 0), p.z); root.rotation.y = p.yaw
        day.visible = !dark; dot.visible = dark
        wings[0].rotation.z = p.flap; wings[1].rotation.z = -p.flap
      }
      // (the bees are home by dusk)
      bees.visible = whirr.visible = homes.length > 0 && night < .3
      if (!bees.visible) return
      for (let i = 0; i < homes.length; i++) {
        const p = beeAt(i, homes[i], clock, here)
        at.position.set(p.x, p.y + .007, p.z); at.rotation.set(-.22 * p.fly, p.yaw, 0); at.scale.set(1, 1, 1); at.updateMatrix()
        bees.setMatrixAt(i, at.matrix)
        // (in the air the wings beat too fast to follow; at rest they lie still along the back)
        at.scale.y = 1 + p.fly * Math.sin(clock * 90 + i) * .7; at.updateMatrix()
        whirr.setMatrixAt(i, at.matrix)
      }
      bees.instanceMatrix.needsUpdate = whirr.instanceMatrix.needsUpdate = true
    },
    dispose() { for (const o of own) o.dispose(); bees.dispose(); whirr.dispose() },
  }
}

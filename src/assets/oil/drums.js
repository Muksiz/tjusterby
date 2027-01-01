// The arsenic's drums, four on a pallet: what one looks like (the film Nightfall draws its own with it too,
// cinematics/nightfall/freight.js), and warehouse 5's some 1,500 pallets in the level (world/oil/oilstory.js says where
// they stand). Instanced, in three degrees of detail: all of each drum only close to the eye, and nothing behind it.
import * as THREE from 'three/webgpu'
import { createModel, paint, PAINT as C } from '../../world/oil/oilkit.js'
import { bufGeometry } from './geometry.js'

const ENAMEL = [0x23547a, 0x506447, 0x858782, 0x903e26].map(c => paint(c, .72, { rust: .14 }))
const OAK = paint(0x986c42, .16, { tex: 'plank' }), STRIPE = paint(0xf1ba34, .48, { rust: .11 })
const ALLOY = paint(0x939b9e, .87), LIP = paint(0x44484a, .63, { rust: .25 })
export const TYPES = ENAMEL.length

// a drum with everything: rolled edges, two pressed ribs, a recessed lid with a filler and a vent, and an inventory tag
// under the band, towards the aisle
function whole(s, x, z, p, type, seg) {
  const turn = (points, finish) => s.lathe(x, .14, z, points, finish, { seg })
  turn([[.284, .018], [.284, .855], [.27, .863], [0, .863]], p)
  for (const y of [0, .86]) turn([[.278, y], [.293, y + .003], [.295, y + .021], [.288, y + .029], [.268, y + .029], [.267, y]], ALLOY)
  for (const y of [.26, .565]) {
    turn([[.283, y], [.296, y + .015], [.296, y + .033], [.283, y + .048]], p)
    turn([[.2965, y + .017], [.2965, y + .026]], ALLOY)
  }
  turn([[.285, .65], [.285, .795]], STRIPE)
  for (const y of [.632, .809]) turn([[.285, y], [.285, y + .007]], C.cream)
  turn([[.229, .863], [.221, .869], [.215, .863]], LIP)
  for (const e of [-1, 1]) {
    const a = type + z * 9 + x, u = x + e * .171 * Math.cos(a), v = z + e * .171 * Math.sin(a), r = e < 0 ? .045 : .026
    s.cyl(u, 1.003, v, r, .01, LIP); s.cyl(u, 1.013, v, r * .8, .009, ALLOY, { seg: 6 }); s.box(u, 1.022, v, r, .003, .008, C.soot)
  }
  const side = Math.sign(z)
  s.box(x, .508, z + side * .283, .144, .128, .006, C.cream)
  for (let j = 0; j < 9; j++) s.box(x - .052 + j * .013, .53, z + side * .287, j % 3 ? .005 : .01, .052, .002, C.soot)
  s.box(x, .595, z + side * .287, .116, .018, .002, C.red)
}
// one further off: its colour, band, rims and tag; and one a long way off: its colour and band
function plain(s, x, z, p, seg, rims) {
  const strip = (r, a, b, q) => s.lathe(x, .14, z, [[r, a], [r, b]], q, { seg })
  strip(.286, 0, .65, p); strip(.286, .65, .795, STRIPE); s.lathe(x, .14, z, [[.286, .795], [.286, .875], [0, .865]], p, { seg })
  if (!rims) return
  for (const y of [0, .27, .575, .862]) strip(.294, y, y + .024, ALLOY)
  const e = Math.sign(z); s.box(x, .508, z + e * .289, .144, .128, .006, C.cream)
}
// a pallet of a type. near: which of its drums have everything: all of them, or those to one side (-1 or 1: towards -z or
// +z); null: none. seg: how round
export function pallet(s, type, { near = 0, seg = 36, rims = true } = {}) {
  const far = near === null && !rims
  if (far) s.box(0, 0, 0, 1.24, .14, 1.24, OAK)
  else {
    for (const z of [-.51, 0, .51]) s.box(0, 0, z, 1.24, .099, .14, OAK)
    if (near === null) s.box(0, .099, 0, 1.24, .041, 1.24, OAK); else for (let i = -3; i <= 3; i++) s.box(0, .099, i * .178, 1.24, .041, .16, i % 2 ? OAK : C.worn)
  }
  for (const x of [-.31, .31]) for (const z of [-.31, .31]) {
    const p = ENAMEL[x > 0 && z < 0 && type === 1 ? 3 : type]
    if (near === 0 || near === Math.sign(z)) whole(s, x, z, p, type, seg)
    else plain(s, x, z, p, far ? 7 : 11, rims)
  }
}

// how near the eye a pallet has everything, and how near it has its rims (m, through a lens of 66 degrees: a longer one
// reaches further); and how near the warehouse any are drawn
const NEAR = 6.5, MID = 20, SHOWN = 60
const WHOLE = 0, LEFT = 1, RIGHT = 2, MIDDLE = 3, FAR = 4
const SHAPES = [{ near: 0, seg: 18 }, { near: -1, seg: 18 }, { near: 1, seg: 18 }, { near: null }, { near: null, rims: false }]

// Which of its shapes a pallet is drawn with from the eye, or -1 if it is behind it. q: { x, y, z, side: which way its
// aisle is, end: it stands at the end of its row }, look: where the eye looks, half: half the picture's corner to corner,
// in radians
export function shapeOf(q, eye, look, half, reach = 1) {
  const dx = q.x - eye.x, dy = q.y + .5 - eye.y, dz = q.z - eye.z, d = Math.hypot(dx, dy, dz)
  const on = dx * look.x + dy * look.y + dz * look.z, off = Math.sqrt(Math.max(0, d * d - on * on))
  if (off * Math.cos(half) - on * Math.sin(half) > 1.1) return -1
  if (d > MID * reach) return FAR
  if (d > NEAR * reach) return MIDDLE
  // (from above and at a row's end all four drums are seen; along it only those by the aisle, and from the next aisle none)
  if (q.end || dy < -.2 && eye.y - q.y > 2.2) return WHOLE
  return dz * q.side > .8 ? MIDDLE : q.side < 0 ? LEFT : RIGHT
}

// list: [{ x, y, z, type, side, end }], y over the sea
export function buildDrums(air, list) {
  const group = new THREE.Group(), M = new THREE.Matrix4(), box = new THREE.Box3(), v = new THREE.Vector3()
  for (const q of list) box.expandByPoint(v.set(q.x, q.y, q.z))
  box.expandByScalar(1.2)
  const ball = box.getBoundingSphere(new THREE.Sphere()), most = Array(TYPES).fill(0); for (const q of list) most[q.type]++
  const meshes = SHAPES.map(shape => most.map((n, type) => {
    const mesh = new THREE.InstancedMesh(bufGeometry(createModel(s => pallet(s, type, shape)).main), air.solid, n)
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.boundingSphere = ball; mesh.count = 0; mesh.visible = false; group.add(mesh)
    return mesh
  }))
  const was = { x: Infinity, y: 0, z: 0, half: 0 }, saw = new THREE.Vector3(), look = new THREE.Vector3()
  return {
    group,
    // once a frame: lays them out anew only when the eye has moved, turned or changed lens. off: nothing of it
    // is to be seen now
    update(camera, off = false) {
      const eye = v.setFromMatrixPosition(camera.matrixWorld)
      if (!(group.visible = !off && box.distanceToPoint(eye) < SHOWN)) return
      camera.getWorldDirection(look)
      const t = Math.tan(camera.fov * Math.PI / 360), half = Math.atan(t * Math.hypot(1, camera.aspect)) + .13
      if (Math.hypot(eye.x - was.x, eye.y - was.y, eye.z - was.z) < .4 && look.dot(saw) > .995 && half === was.half) return
      was.x = eye.x; was.y = eye.y; was.z = eye.z; was.half = half; saw.copy(look)
      const reach = Math.max(1, Math.tan(Math.PI * 33 / 180) / t)
      for (const row of meshes) for (const m of row) m.count = 0
      for (const q of list) { const k = shapeOf(q, eye, look, half, reach); if (k < 0) continue; const m = meshes[k][q.type]; m.setMatrixAt(m.count++, M.makeTranslation(q.x, q.y, q.z)) }
      for (const row of meshes) for (const m of row) { m.visible = m.count > 0; if (m.visible) m.instanceMatrix.needsUpdate = true }
    },
    // (the materials are the refinery's)
    dispose() { for (const row of meshes) for (const m of row) { m.geometry.dispose(); m.dispose() } },
  }
}

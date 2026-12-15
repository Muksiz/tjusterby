// A small car in the high-detail set (src/assets-hd/README.md), for the one standing in an open garage. In its own frame:
// nose towards -z, tail towards +z (the old open garage's car stands with its back to the street), wheels on y = 0, 1.55
// wide and 3.3 long as the old one (assets/buildings/homes.js openGarage). Made of a lofted body (a bonnet and boot lower
// than the roof), glazing, wheels with hubs, lamps and a plate. Everything into a Builder with the set's materials.
import * as THREE from 'three/webgpu'

const centreOf = pts => pts.reduce((c, p) => [c[0] + p[0] / pts.length, c[1] + p[1] / pts.length, c[2] + p[2] / pts.length], [0, 0, 0])
const lift = (c, m) => { const k = new THREE.Color(c); k.multiplyScalar(m); return k.getHex() }

// a solid between two rectangles (the lower at y0: x ± w0/2, z from z0 to z1; the upper at y1: x ± w1/2, zt0 to zt1): the
// sides, the top and the bottom, all facing out
function frustum(b, mat, color, { y0, y1, w0, w1, z0, z1, zt0, zt1, top = mat, topColor = color }) {
  const lo = [[-w0 / 2, y0, z1], [w0 / 2, y0, z1], [w0 / 2, y0, z0], [-w0 / 2, y0, z0]], hi = [[-w1 / 2, y1, zt1], [w1 / 2, y1, zt1], [w1 / 2, y1, zt0], [-w1 / 2, y1, zt0]]
  const mid = centreOf([...lo, ...hi])
  const face = (m, c, ...p) => {
    const a = new THREE.Vector3(...p[0]), bb = new THREE.Vector3(...p[1]), cc = new THREE.Vector3(...p[2])
    const n = bb.sub(a).cross(cc.sub(a)), out = new THREE.Vector3(...centreOf(p)).sub(new THREE.Vector3(...mid))
    if (n.dot(out) < 0) p = p.slice().reverse()
    b.quad(m, p[0], p[1], p[2], p[3], c)
  }
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; face(mat, color, lo[i], lo[j], hi[j], hi[i]) }
  face(top, topColor, hi[0], hi[1], hi[2], hi[3]); face(mat, 0x222426, lo[0], lo[1], lo[2], lo[3])
}

// M: the set's materials (metal for paint, glass, trim); colour: the paint; (x, y, z): where the wheels' middle sits
export function parkedCar(b, M, colour, { x = 0, y = 0, z = 0 } = {}) {
  const W = 1.55, L = 3.3, R = .3, paint = colour, dark = lift(colour, .55)
  // the body: a shoulder line at .62, a bonnet that slopes down to the nose, a boot that stops short
  frustum(b, M.metal, paint, { y0: y + .22, y1: y + .62, w0: W, w1: W * .97, z0: z - L / 2, z1: z + L / 2, zt0: z - L / 2 + .06, zt1: z + L / 2 - .04 })
  frustum(b, M.metal, paint, { y0: y + .62, y1: y + .74, w0: W * .97, w1: W * .92, z0: z - L / 2 + .06, z1: z + L / 2 - .04, zt0: z - L / 2 + .3, zt1: z + L / 2 - .12 })
  // the cabin: glass all round under a roof
  const cz0 = z - .55, cz1 = z + 1.15
  frustum(b, M.glass, 0xffffff, { y0: y + .74, y1: y + 1.2, w0: W * .9, w1: W * .78, z0: cz0, z1: cz1, zt0: cz0 + .5, zt1: cz1 - .35, top: M.metal, topColor: paint })
  // the pillars, the grille, the lamps, the plate
  for (const s of [-1, 1]) {
    b.box(M.metal, dark, .06, .46, .08, x + s * W * .43, y + .74, z + cz1 - z - .1, { rx: 0 })
    b.box(M.metal, 0xf2eed8, .26, .12, .06, x + s * .56, y + .46, z - L / 2 + .01)
    b.box(M.metal, 0xb02a22, .28, .14, .05, x + s * .55, y + .5, z + L / 2 - .02)
  }
  b.box(M.metal, 0x2a2c2e, .7, .12, .05, x, y + .38, z - L / 2 + .01)
  b.box(M.metal, 0xe8e6de, .42, .12, .04, x, y + .4, z + L / 2 - .01)
  // bumpers
  b.box(M.trim, dark, W * .98, .14, .12, x, y + .2, z - L / 2 + .03); b.box(M.trim, dark, W * .98, .14, .12, x, y + .2, z + L / 2 - .05)
  // four wheels: a tyre, a hub, and a dark arch over each
  for (const s of [-1, 1]) for (const a of [-1.05, 1.05]) {
    const tyre = new THREE.CylinderGeometry(R, R, .22, 16).rotateZ(Math.PI / 2), hub = new THREE.CylinderGeometry(R * .6, R * .6, .24, 10).rotateZ(Math.PI / 2)
    const m = new THREE.Matrix4().makeTranslation(x + s * (W / 2 - .06), y + R, z + a)
    b.geometry(M.trim, tyre, 0x1c1c1e, m); b.geometry(M.metal, hub, 0xb9bdbf, m.clone().multiply(new THREE.Matrix4().makeTranslation(s * .02, 0, 0)))
  }
  return b
}

// A small car in the high-detail set (src/assets-hd/README.md), for the one standing in an open garage. In its own frame:
// nose towards -z, tail towards +z (the old open garage's car stands with its back to the street), wheels on y = 0, 1.55
// wide and 3.3 long as the old one (assets/buildings/homes.js openGarage). Made of a lofted body (a bonnet and boot lower
// than the roof), glazing, wheels with hubs, lamps and a plate. Everything into a Builder with the set's materials.
import * as THREE from 'three/webgpu'
import { Builder } from './hdkit.js'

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
  frustum(b, M.metal, 0x1b2a33, { y0: y + .74, y1: y + 1.2, w0: W * .9, w1: W * .78, z0: cz0, z1: cz1, zt0: cz0 + .5, zt1: cz1 - .35, top: M.metal, topColor: paint })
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

// ---------- the cars on the roads (the old carGeo's frame: nose towards +x, the wheels on y = 0, 4.2 long, 2 high) ----------
// Two geometries share one frame: `paint` (white: each car's own colour comes from its instance colour) and `rest` (glass, tyres,
// trim, lamps' housings: own colours). They stand where the old car does (world/vehicles.js), sharing its instance matrices.
const GLASS = 0x1b2a33, TYRE = 0x1a1a1c, CHROME = 0xb9bdbf, BLACK = 0x25272a

// a loft through sections [{ x, y0, y1, w }] (bottom, top, full width), along x: sides, top and bottom, end caps; mats for the parts
function loft(b, sections, { side, top, bottom = side, sideColor = 0xffffff, topColor = 0xffffff, bottomColor = BLACK, topOf = null }) {
  const P = (s, u, y) => [s.x, y, u * s.w / 2]
  for (let i = 0; i < sections.length - 1; i++) {
    const a = sections[i], c = sections[i + 1]
    const [tm, tc] = topOf ? topOf(i) : [top, topColor]
    b.quad(tm, P(c, -1, c.y1), P(c, 1, c.y1), P(a, 1, a.y1), P(a, -1, a.y1), tc)
    b.quad(bottom, P(a, -1, a.y0), P(a, 1, a.y0), P(c, 1, c.y0), P(c, -1, c.y0), bottomColor)
    // Sections run from the nose towards -x. Wind each flank outwards.
    b.quad(side, P(c, 1, c.y0), P(a, 1, a.y0), P(a, 1, a.y1), P(c, 1, c.y1), sideColor)
    b.quad(side, P(a, -1, a.y0), P(c, -1, c.y0), P(c, -1, c.y1), P(a, -1, a.y1), sideColor)
  }
  for (const [e, s] of [[sections[0], 1], [sections.at(-1), -1]]) {
    b.quad(side, P(e, s, e.y0), P(e, -s, e.y0), P(e, -s, e.y1), P(e, s, e.y1), sideColor)
  }
}

export function trafficCar(M) {
  const b = new Builder(), paint = b, rest = b, K = { p: M.carPaint, r: M.carRest }
  // the body: nose, bonnet, doors and boot; widest across the doors
  loft(b, [
    { x: 2.1, y0: .32, y1: .58, w: 1.62 }, { x: 1.95, y0: .2, y1: .74, w: 1.84 }, { x: 1.0, y0: .2, y1: .9, w: 1.9 },
    { x: -1.6, y0: .2, y1: .92, w: 1.9 }, { x: -2.1, y0: .28, y1: .82, w: 1.74 },
  ], { side: K.p, top: K.p, bottom: K.r })
  // the cabin: glass round, its roof and pillars in paint; windscreen and rear glass raked
  const cab = [{ x: .85, y: .9, w: 1.74 }, { x: .05, y: 1.7, w: 1.5 }, { x: -1.15, y: 1.7, w: 1.5 }, { x: -1.7, y: .92, w: 1.74 }]
  const sections = cab.map(c => ({ x: c.x, y0: c === cab[0] || c === cab[3] ? c.y : .9, y1: c.y, w: c.w }))
  loft(b, sections, { side: K.r, top: K.p, bottom: K.r, sideColor: GLASS, topOf: i => i === 1 ? [K.p, 0xffffff] : [K.r, GLASS] })
  // roof: a slab over the glass, its edge a hair out (paint), pillars at the windscreen, between the doors and at the back
  paint.box(K.p, 0xffffff, 1.32, .06, 1.54, -.55, 1.7, 0)
  for (const s of [-1, 1]) {
    // Follow the rakes and the narrowing cabin up to the roof.
    for (const [lo, hi, width] of [[.85, .05, .09], [-.55, -.55, .08], [-1.7, -1.15, .12]]) {
      const z = s * (lo === hi ? .75 : .87)
      const points = [[lo - width / 2, .91, z], [lo + width / 2, .91, z], [hi + width / 2, 1.71, s * .76], [hi - width / 2, 1.71, s * .76]]
      if (s < 0) points.reverse()
      paint.quad(K.p, ...points)
    }
    // door seams, handles and mirrors
    rest.box(K.r, BLACK, .02, .62, .02, .1, .28, s * .955); rest.box(K.r, BLACK, .02, .62, .02, -.95, .28, s * .955)
    rest.box(K.r, CHROME, .22, .04, .03, .45, .78, s * .965); rest.box(K.r, CHROME, .22, .04, .03, -.55, .78, s * .965)
    rest.box(K.r, BLACK, .066, .07, .24, .8, 1, s * .92)
    paint.box(K.p, 0xffffff, .18, .13, .13, .8, 1.0, s * 1.02)
    // wheels: a tyre, a hub and a dark arch over each
    for (const x of [1.3, -1.3]) {
      const tyre = new THREE.CylinderGeometry(.42, .42, .3, 16).rotateX(Math.PI / 2), hub = new THREE.CylinderGeometry(.26, .26, .32, 10).rotateX(Math.PI / 2)
      const m = new THREE.Matrix4().makeTranslation(x, .42, s * .82)
      rest.geometry(K.r, tyre, TYRE, m); rest.geometry(K.r, hub, CHROME, m)
      rest.box(K.r, BLACK, .98, .02, .06, x, .84, s * .96, { rz: 0 })
    }
  }
  // the grille, bumpers, a number plate at each end
  rest.box(K.r, BLACK, .05, .22, 1.2, 2.1, .38, 0); rest.box(K.r, BLACK, .26, .12, 1.8, 2.0, .2, 0); rest.box(K.r, BLACK, .26, .12, 1.74, -2.04, .2, 0)
  rest.box(K.r, 0xe8e6de, .03, .13, .46, 2.12, .3, 0); rest.box(K.r, 0xe8e6de, .03, .13, .46, -2.12, .46, 0)
  const g = b.geometries()
  return { paint: g.get(K.p), rest: g.get(K.r) }
}

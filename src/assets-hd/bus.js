// The city bus in the high-detail set (src/assets-hd/README.md): the old bus's frame and size (assets/vehicles/bus10.js: nose
// towards +x, wheels on y = 0, the doors on the right, +z; 11.1 long, 2.6 wide over the body, 3.3 high with its roof unit, axles
// at x = 3.742 and -2.225). The old lamps (headlights, tail lights, indicators, markers, the route displays) stay drawn by
// the old code, standing proud of this body: its front face is at x = 5.25 and its back one at -5.34, which is where they begin,
// and the displays have their housings behind them. A lofted rounded body, a glass band with pillars, two doors, raked
// windscreen, wheels with arches. One Builder; the result is a Map(material → geometry), which manager.js draws as a twin.
import * as THREE from 'three/webgpu'
import { Builder } from './hdkit.js'

export const BUS = { length: 11.1, axles: [3.742, -2.225], halfWidth: 1.3, wheel: .52 }
const SILVER = 0xb8c2c6, GREY = 0x636b70, STEEL = 0x85929a, DARK = 0x0c0d0e, GLASS = 0x1e2325, RED = 0xc41b04, TYRE = 0x17181a, ALU = 0xb9bdbf
const W = BUS.halfWidth, TOP = 3.12, SILL = .32, BELT = 2.0, GLASS_TOP = 2.9

// a rounded-rectangle ring of a section: n points a corner, from the right side's middle upwards (θ grows over the top)
function ring(s, n = 4) {
  const pts = [], { y0, y1, w, r } = s
  const corner = (cz, cy, a0) => { for (let i = 0; i <= n; i++) { const a = a0 + i / n * Math.PI / 2; pts.push([s.x, cy + Math.sin(a) * r, cz + Math.cos(a) * r]) } }
  corner(w - r, y1 - r, 0); corner(-(w - r), y1 - r, Math.PI / 2); corner(-(w - r), y0 + r, Math.PI); corner(w - r, y0 + r, Math.PI * 1.5)
  return pts
}
// a body swept through sections (the first is the front, at the larger x): sides, and the two end caps (flat)
function loft(b, mat, sections, color) {
  const rings = sections.map(s => ring(s))
  for (let k = 0; k < rings.length - 1; k++) {
    const A = rings[k], C = rings[k + 1]
    for (let i = 0; i < A.length; i++) { const j = (i + 1) % A.length; b.quad(mat, A[i], A[j], C[j], C[i], color) }
  }
  const cap = (R, s, front) => {
    const c = [s.x, (s.y0 + s.y1) / 2, 0]
    for (let i = 0; i < R.length; i++) { const j = (i + 1) % R.length; if (front) b.tri(mat, c, R[j], R[i], color); else b.tri(mat, c, R[i], R[j], color) }
  }
  cap(rings[0], sections[0], true); cap(rings.at(-1), sections.at(-1), false)
}

// a flat panel on a side wall (right: +z), from x0 to x1 and y0 to y1, standing `out` off it
function panel(b, mat, side, x0, x1, y0, y1, color, out = .006) {
  const z = side * (W + out)
  if (side > 0) b.quad(mat, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], color)
  else b.quad(mat, [x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z], color)
}

// a wheel: a tyre with a round shoulder and a tread band, a steel rim with a dished face, a hub and nuts; turned about +z
function wheel(b, M, x, side) {
  const R = BUS.wheel, Wd = .4, rim = R * .62
  const prof = []
  for (const [r, y] of [[rim, -Wd / 2], [R * .86, -Wd / 2 - .01], [R * .97, -Wd * .42], [R, -Wd * .3], [R, Wd * .3], [R * .97, Wd * .42], [R * .86, Wd / 2 + .01], [rim, Wd / 2]]) prof.push(new THREE.Vector2(r, y))
  const tyre = new THREE.LatheGeometry(prof, 24).rotateX(Math.PI / 2)
  const place = new THREE.Matrix4().makeTranslation(x, R, side * (W - .18))
  b.geometry(M.carRest, tyre, TYRE, place)
  const face = new THREE.CylinderGeometry(rim * 1.02, rim * 1.02, .06, 20).rotateX(Math.PI / 2)
  b.geometry(M.metal, face, STEEL, place.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, side * .17)))
  const hub = new THREE.CylinderGeometry(rim * .38, rim * .45, .12, 14).rotateX(Math.PI / 2)
  b.geometry(M.metal, hub, ALU, place.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, side * .2)))
  const nut = new THREE.CylinderGeometry(.03, .03, .05, 6).rotateX(Math.PI / 2)
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; b.geometry(M.metal, nut, 0x4a4f52, place.clone().multiply(new THREE.Matrix4().makeTranslation(Math.cos(a) * rim * .66, Math.sin(a) * rim * .66, side * .21))) }
  // the arch: a dark disc on the body's side over the sill's height, with a grey lip
  const cy = R, ar = R + .14, z = side * (W + .008)
  for (const [r0, r1, c] of [[0, ar, DARK], [ar, ar + .05, GREY]]) {
    for (let i = 0; i < 24; i++) {
      const a0 = i / 24 * Math.PI * 2, a1 = (i + 1) / 24 * Math.PI * 2
      const P = (r, a) => [x + Math.cos(a) * r, Math.max(SILL, cy + Math.sin(a) * r), z + side * (r0 ? .004 : 0)]
      if (side > 0) { b.tri(M.carRest, P(r0, a0), P(r1, a0), P(r1, a1), c); if (r0) b.tri(M.carRest, P(r0, a0), P(r1, a1), P(r0, a1), c) }
      else { b.tri(M.carRest, P(r0, a0), P(r1, a1), P(r1, a0), c); if (r0) b.tri(M.carRest, P(r0, a0), P(r0, a1), P(r1, a1), c) }
    }
  }
}

export function hdBus(M) {
  const b = new Builder()
  const P = M.carPaint, R = M.carRest, G = M.glass
  // the body: rounded rectangle sections, front first; it rakes up to the roof at the windscreen
  loft(b, P, [
    { x: 5.25, y0: .5, y1: 2.1, w: W - .1, r: .26 }, { x: 5.18, y0: .4, y1: 2.35, w: W - .02, r: .24 }, { x: 5.06, y0: SILL, y1: 3.0, w: W, r: .2 },
    { x: 4.7, y0: SILL, y1: TOP, w: W, r: .2 }, { x: -4.9, y0: SILL, y1: TOP, w: W, r: .2 }, { x: -5.2, y0: SILL + .12, y1: 3.02, w: W - .06, r: .22 }, { x: -5.34, y0: .5, y1: 2.9, w: W - .1, r: .26 },
  ], SILVER)
  // the sill and the stripe along both sides, the glass band between its pillars
  const pillars = [4.9, 4.3, 2.9, 1.7, 1.1, -.5, -1.4, -2.5, -3.7, -4.9]
  for (const s of [-1, 1]) {
    panel(b, R, s, -5.05, 5.05, SILL, .78, GREY, .008)
    // The map bus has a rising double stripe behind the driver.
    const z = s * (W + .008)
    for (const [x, y, h] of [[3.46, 1.04, .23], [3.04, 1.04, .10]]) {
      const top = x > 3.1 ? 1.72 : 1.55
      const stripe = [[x - .68, top, z], [x, y, z], [x, y + h, z], [x - .68, top + h, z]]
      if (s < 0) stripe.reverse()
      b.quad(R, ...stripe, RED)
      panel(b, R, s, -5.05, x - .68, top, top + h, RED, .008)
    }
    panel(b, R, s, 3.04, 5.05, 1.04, 1.14, RED, .008)
    panel(b, R, s, 3.46, 5.05, 1.14, 1.27, RED, .008)
    for (let i = 0; i < 12; i++) panel(b, R, s, -4.85 + .065 * i, -4.82 + .065 * i, .84, 1.45, GREY)
    panel(b, R, s, -5.05, 5.05, BELT, BELT + .06, GREY, .009)
    // windows: a glass pane between each pair of pillars, but not where a door is (right side only)
    const doors = s > 0 ? [[2.9, 1.7], [-.5, -1.4]] : []
    for (let i = 0; i < pillars.length - 1; i++) {
      const x1 = pillars[i], x0 = pillars[i + 1]
      if (doors.some(([a, c]) => x1 <= a + .01 && x0 >= c - .01)) continue
      if (x1 - x0 < .5) continue
      panel(b, G, s, x0 + .06, x1 - .06, BELT + .08, GLASS_TOP, GLASS, .012)
    }
    for (const x of pillars) panel(b, R, s, x - .06, x + .06, BELT + .06, GLASS_TOP + .1, GREY, .01)
    // the doors: two folding leaves with glass above a black kick plate, a handrail inside, a step
    for (const [x1, x0] of doors) {
      const mid = (x0 + x1) / 2
      panel(b, R, s, x0, x1, SILL + .03, 2.95, 0x23282b, .01)
      for (const [a, c] of [[x0 + .04, mid - .02], [mid + .02, x1 - .04]]) {
        panel(b, G, s, a, c, .7, 2.82, GLASS, .015); panel(b, R, s, a, c, SILL + .08, .7, 0x2d3336, .014)
      }
      b.box(R, 0x2b3033, x1 - x0, .06, .35, mid, .26, s * (W - .05))
      b.box(M.metal, ALU, .04, 1.9, .04, mid, .9, s * (W + .05))
    }
  }
  // the windscreen: a big raked pane in a dark frame, its wipers, the sun visor, the display's housing
  const gz = W - .16, wx = [5.2, 5.06], yy = [2.25, 2.98]
  b.quad(G, [wx[0] - .004, yy[0], gz], [wx[0] - .004, yy[0], -gz], [wx[1] - .004, yy[1], -gz], [wx[1] - .004, yy[1], gz], GLASS)
  b.box(R, 0x23282b, .05, .06, 2 * gz + .1, 5.17, 2.2, 0)
  for (const z of [-.62, .5]) b.box(M.metal, 0x2a2d2f, .02, .02, .7, 5.17, 2.4, z, { rz: -.17 })
  b.box(R, 0x15181a, .1, .5, .8, 5.24, 2.4, .5, { skip: 'X' })           // the route display's housing, under the old display's plane
  b.box(R, 0x15181a, .1, .5, .8, -5.4, 2.4, .5, { skip: 'x' })
  // the rear window, the grey rear panel, the bumpers
  b.quad(G, [-5.346, 2.2, -gz], [-5.346, 2.2, gz], [-5.3, 2.85, gz], [-5.3, 2.85, -gz], GLASS)
  b.box(R, GREY, .24, .2, 2 * W - .1, 5.4, .3, 0); b.box(R, GREY, .22, .2, 2 * W - .1, -5.4, .3, 0)
  // the front face: grille, the badge, the grey fascia round the lamps (which the old model draws)
  b.box(R, 0x1a1d1f, .03, .36, 1.5, 5.26, .55, 0); b.box(R, ALU, .035, .06, .5, 5.27, 1.4, 0)
  b.box(R, 0x23282b, .03, .5, 2.3, 5.255, 1.6, 0, { skip: 'X' })
  // the roof: its unit (air conditioning and hatches), rain rails along both edges
  b.box(R, STEEL, 3.6, .22, 1.7, -1.6, TOP - .02, 0); b.box(R, GREY, 3.7, .04, 1.8, -1.6, TOP + .17, 0)
  b.box(R, STEEL, .9, .08, .8, 1.5, TOP - .01, 0); b.box(R, GREY, .8, .03, .7, 4.0, TOP - .01, 0)
  for (const s of [-1, 1]) b.box(R, GREY, 10.2, .06, .06, 0, TOP - .02, s * (W - .22))
  // the mirrors on arms, the side lamps' bar, the exhaust
  for (const s of [-1, 1]) {
    b.box(M.metal, 0x2a2d2f, .06, .06, .3, 5.02, 2.6, s * (W + .1)); b.box(R, 0x23282b, .1, .55, .06, 4.98, 2.1, s * (W + .26))
    b.box(R, 0x23282b, .5, .08, .06, -3.3, .4, s * (W - .05), { skip: '' })
  }
  b.box(M.metal, 0x3d4144, .1, .1, .5, -4.6, .36, -.6)
  for (const x of BUS.axles) for (const s of [-1, 1]) wheel(b, M, x, s)
  return b.geometries()
}

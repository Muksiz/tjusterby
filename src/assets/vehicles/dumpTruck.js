// Box Schakt's dump truck: drawn in Tinkercad, IFK's and Jokerit's (dumper-ifk.js, dumper-jokerit.js, each with its own
// tipping bed, the club's badge on its sides) and the hydraulic cylinder that tips the bed (dumper-ifk-barrel.js,
// dumper-ifk-rod.js; the two trucks share it: their pivots are in the same places), imported together with
// scripts/model-import.js --bed --cylinder. IFK's cab is painted (the model's magenta, in IFK's blue), Jokerit's is always
// its dark red (IFK's in a colour a truck: DUMPER_PAINT). Hazard lights, the roof beacons, side markers, and winter gear (the plough and the salt spreader,
// imported with it: --attach).
import * as THREE from 'three/webgpu'
import { standardMat } from '../../world/material.js'
import { part, merge, box, cone, MAT, mesh } from '../../world/kit.js'
import { vehicle, splitReverse } from './parts.js'
import { noPick, addBeams, BLINK_OFF, BLINK_ON, MARK_ON, blinkSprite } from './lights.js'
import { splitTris } from './shape.js'
import { shadowBox, makeShadowProxy, boxRay } from './proxy.js'
import * as ifk from './dumper-ifk.js'
import * as jok from './dumper-jokerit.js'
import { rest as ifkBed } from './dumper-ifk-bed.js'
import { rest as jokBed } from './dumper-jokerit-bed.js'
import { rest as barrelGeo } from './dumper-ifk-barrel.js'
import { rest as rodGeo } from './dumper-ifk-rod.js'
import * as plow from './dumper-ifk-plough.js'
import * as salt from './dumper-ifk-salter.js'

// ---------- the bed and its cylinder ----------
// the bed tips about HINGE (its back edge); the cylinder's barrel turns about FRAME_PIVOT on the frame, and its rod slides
// out of it to stay on BED_PIVOT under the bed as that swings up. Geometry is drawn in the truck's frame: the bed and the
// barrel are moved so they turn about their own origins, and the rod into the barrel's frame
const { HINGE, FRAME_PIVOT, BED_PIVOT } = ifk
// how it steers (vehicles.js dragAxles): its front axle and the axis its rear wheels turn about, the rearmost axle on the
// ground (54.3 mm behind the front one in Tinkercad); the one behind that is always lifted
const { AXLES } = ifk
const H = HINGE, F = FRAME_PIVOT, B0 = BED_PIVOT
const at = ([x, y, z], g) => g.clone().translate(-x, -y, -z)
const BED = { ifk: at(H, ifkBed), jok: at(H, jokBed) }
const BARREL = at(F, barrelGeo), ROD = at(F, rodGeo)
const L0 = Math.hypot(B0[0] - F[0], B0[1] - F[1]), AXIS = [(B0[0] - F[0]) / L0, (B0[1] - F[1]) / L0]
// where the bed's pivot is with the bed tipped by a (radians), and the cylinder then: its turn (from the bed down) and how
// far the rod is out (e)
const tipped = a => {
  const dx = B0[0] - H[0], dy = B0[1] - H[1], c = Math.cos(a), s = Math.sin(a)
  const bx = H[0] + dx * c - dy * s - F[0], by = H[1] + dx * s + dy * c - F[1]
  return { turn: Math.atan2(by, bx) - Math.atan2(AXIS[1], AXIS[0]), e: Math.hypot(bx, by) - L0 }
}
// how far the bed tips (TIP_MAX): as far as the rod can come out and still keep OVERLAP inside the barrel (along the
// cylinder: the barrel's far end, the rod's inner end), at most .8 (46°)
const along = g => { const p = g.attributes.position; let lo = Infinity, hi = -Infinity
  for (let i = 0; i < p.count; i++) { const t = p.getX(i) * AXIS[0] + p.getY(i) * AXIS[1]; lo = Math.min(lo, t); hi = Math.max(hi, t) } return [lo, hi] }
const OVERLAP = .1, STROKE = along(BARREL)[1] - along(ROD)[0] - OVERLAP
let TIP_MAX = .8
while (TIP_MAX > .2 && tipped(TIP_MAX).e > STROKE) TIP_MAX -= .01
// the load: a layer of crushed rock filling the bed and a low heap on it, both inside its walls: the layer's top a little under
// the side walls' top (RIM: the highest point along the sides' middle; the bed's own top is the guard over the cab) and
// up to the walls' inner faces; in the bed's frame
const BED_BOX = (ifkBed.computeBoundingBox(), ifkBed.boundingBox)
const RIM = (() => { const p = ifkBed.attributes.position; let y = -Infinity
  for (let i = 0; i < p.count; i++) if (Math.abs(p.getZ(i)) > BED_BOX.max.z - .2 && p.getX(i) > BED_BOX.min.x + 1.5 && p.getX(i) < BED_BOX.max.x - 1.5) y = Math.max(y, p.getY(i))
  return y })()
// (the walls' inner faces where the layer is, half way down it: the bed cut across at that height (each triangle crossing
// it a segment), and where the cuts cross its middle lines, the nearest to the middle each way)
const inside = (geo, y) => {
  const p = geo.attributes.position, cx = (BED_BOX.min.x + BED_BOX.max.x) / 2, o = { back: -Infinity, front: Infinity, side: Infinity }
  const cross = (a, b, k, at) => { const u = (at - a[k]) / (b[k] - a[k]); return u >= 0 && u <= 1 ? [a[0] + (b[0] - a[0]) * u, a[2] + (b[2] - a[2]) * u] : null }
  for (let t = 0; t < p.count; t += 3) {
    const v = [0, 1, 2].map(i => [p.getX(t + i), p.getY(t + i), p.getZ(t + i)])
    const cut = [[0, 1], [1, 2], [2, 0]].map(([i, j]) => (v[i][1] - y) * (v[j][1] - y) < 0 ? cross(v[i], v[j], 1, y) : null).filter(Boolean)
    if (cut.length !== 2) continue
    const [a, b] = cut.map(([x, z]) => [x, 0, z])
    const atZ = (a[2] - 0) * (b[2] - 0) <= 0 && a[2] !== b[2] ? cross(a, b, 2, 0) : null
    if (atZ) { if (atZ[0] < cx) o.back = Math.max(o.back, atZ[0]); else o.front = Math.min(o.front, atZ[0]) }
    const atX = (a[0] - cx) * (b[0] - cx) <= 0 && a[0] !== b[0] ? cross(a, b, 0, cx) : null
    if (atX) o.side = Math.min(o.side, Math.abs(atX[1]))
  }
  return o
}
const IN = inside(ifkBed, RIM - .07 - .14)
const LOAD = { x: (IN.back + IN.front) / 2 - H[0], len: IN.front - IN.back - .04, w: IN.side * 2 - .04, top: RIM - .07 - H[1] }
const loadGeo = merge([
  part(box(LOAD.len, .275, LOAD.w), 0x8f7a5a, { x: LOAD.x, y: LOAD.top - .1375 }),
  part(cone(1.3, .45, 7), 0x9a8566, { x: LOAD.x, y: LOAD.top + .2, sx: LOAD.len / 2.8, sz: LOAD.w / 2.9 }),
])

// ---------- lamps ----------
// the orange lamps, sorted by where they are, left (-z) and right: the turn signals at the corners (the front's outer tenth,
// the back's), which flash for a turn and as hazards; the two on the cab roof are the beacons; the rest, along the sides
// and up on the cab's front, are marker lamps, always lit (they never blink)
const LEN = (ifk.rest.computeBoundingBox(), ifk.rest.boundingBox), END = (LEN.max.x - LEN.min.x) * .1
// (at the ends, only the low ones are turn signals (below .3 of its height): the small oblong lamps higher up on the cab's
// front are marker lamps, always lit with the side markers)
const LOW = LEN.min.y + (LEN.max.y - LEN.min.y) * .3
const amber = blink => splitTris(blink, (x, y, z) => (y > 3 ? 'beacon' : (x > LEN.max.x - END || x < LEN.min.x + END) && y < LOW ? 'ind' : 'mark') + (z < 0 ? 'L' : 'R'))
const AMBER = { ifk: amber(ifk.blink), jok: amber(jok.blink) }
// where the turn signals glow: each corner's lamps' middle (side: -1 left, 1 right); and the beacons, over each
const glowAt = (geo, sd) => { const p = geo.attributes.position, by = {}
  for (let i = 0; i < p.count; i++) { const k = p.getX(i) > 0 ? 'f' : 'r'; (by[k] ??= new THREE.Box3()).expandByPoint(new THREE.Vector3().fromBufferAttribute(p, i)) }
  return Object.values(by).map(b => ({ p: b.getCenter(new THREE.Vector3()), sd })) }
const centre = geo => (geo.computeBoundingBox(), geo.boundingBox.getCenter(new THREE.Vector3()))
const IND_GLOW = [...glowAt(AMBER.ifk.indL, -1), ...glowAt(AMBER.ifk.indR, 1)], BEACON_GLOW = ['beaconL', 'beaconR'].map(k => centre(AMBER.ifk[k]).add(new THREE.Vector3(0, .3, 0)))
const BEACON_OFF = standardMat({ color: 0xff8a1a, roughness: .4 })
BEACON_OFF.userData.noSnow = true
// the headlights proper, which cast the beams: the outermost of the low white lamps (the rest, up on the cab and its roof,
// are spotlights, lit but without beams of their own)
const BEAM = (() => { const p = ifk.front.attributes.position, v = new THREE.Vector3(), low = []
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 1.5 && p.getZ(i) > 0) low.push(v.fromBufferAttribute(p, i).clone())
  const b = new THREE.Box3().setFromPoints(low.filter(q => q.z > Math.max(...low.map(r => r.z)) - .4))
  return { x: b.max.x - .05, z: (b.min.z + b.max.z) / 2, y: (b.min.y + b.max.y) / 2 } })()
// IFK's trucks' cab paint (the model's magenta), one colour a truck (i): IFK's blue, then white, gold, green, grey and
// orange, never Jokerit's red; one material a colour, shared
const IFK_BLUE = 0x2a66b8
const DUMPER_PAINT = [IFK_BLUE, 0xf4f4f2, 0xe4b45c, 0x3a8a4a, 0x6a6e72, 0xd9661f]
const PAINT_MAT = new Map()
const paintMat = c => { if (!PAINT_MAT.has(c)) { const m = MAT.vcShiny.clone(); m.color.set(c); PAINT_MAT.set(c, m) } return PAINT_MAT.get(c) }
const SHADOW = { cab: { ifk: shadowBox(ifk.rest), jok: shadowBox(jok.rest) }, bed: { ifk: shadowBox(BED.ifk), jok: shadowBox(BED.jok) } }

// winter gear (Kullo åkeri's, fetched from the depot): a plough blade on the front, angled to throw the snow to the right,
// and a salt spreader on the back, each on its mount (dumper-ifk-plough.js, dumper-ifk-salter.js: the same on Jokerit's,
// whose frame is the same). Hidden until fitted: userData.gear(plough, salter)
// (the plough's and the spreader's own amber lamps, left and right: they flash in turn with the roof beacons, each with
// the one on the other side, and glow as brightly)
const gearLamps = M => M.blink ? splitTris(M.blink, (x, y, z) => z < 0 ? 'L' : 'R') : {}
const GEAR = { plough: { rest: plow.rest, lamps: gearLamps(plow) }, salter: { rest: salt.rest, lamps: gearLamps(salt) } }
// the loads in winter: snow from a building site's piles (for Svinö) and sanding gravel (for a väglag)
const LOADS = {
  snow: standardMat({ color: 0xf2f6fb, roughness: .9 }),
  sand: standardMat({ color: 0x8d8a84, roughness: 1 }),
}
for (const m of Object.values(LOADS)) m.userData.noSnow = true
export const dumper = (i = 0) => {
  const K = { ifk, jok }
  const g = vehicle(ifk.rest, { front: ifk.front, rear: ifk.rear })
  const body = g.children[0], front = g.children[1], rear = g.children[2]
  body.castShadow = false
  const cabShadow = makeShadowProxy(SHADOW.cab.ifk); g.add(cabShadow)
  const paint = mesh(ifk.paint, paintMat(DUMPER_PAINT[((i | 0) % DUMPER_PAINT.length + DUMPER_PAINT.length) % DUMPER_PAINT.length]), { shadow: false }); g.add(paint)
  if (!globalThis.__ASSET_TRACE) { body.raycast = boxRay(ifk.rest); paint.raycast = boxRay(ifk.paint) }
  addBeams(g, BEAM.x, BEAM.z, BEAM.y)
  // the amber lamps: the turn signals (left, right, and their glow), the beacons, the marker lamps (always lit)
  const lamp = (geo, m) => { const q = new THREE.Mesh(geo, m); q.raycast = noPick; g.add(q); return q }
  const ind = ['indL', 'indR'].map(k => lamp(AMBER.ifk[k], BLINK_OFF)), beacons = ['beaconL', 'beaconR'].map(k => lamp(AMBER.ifk[k], BEACON_OFF))
  const marks = ['markL', 'markR'].map(k => lamp(AMBER.ifk[k], MARK_ON))
  const sprite = blinkSprite()
  const spr = p => { const q = new THREE.Sprite(sprite); q.position.copy(p); q.scale.setScalar(2); q.visible = false; q.raycast = noPick; g.add(q); return q }
  const indGlow = IND_GLOW.map(({ p, sd }) => ({ q: spr(p), sd })), glow = BEACON_GLOW.map(spr)
  // the turn signals: flashing on the side it turns to (userData.markers(side, t): side -1 left, 1 right, 2 both, 0 or null
  // none), and all of them with the hazards on (userData.hazard)
  let hazOn = false, turnSide = null
  const signals = t => {
    const ph = (t * 1.6) % 1 < .5
    for (const [i, sd] of [-1, 1].entries()) {
      const on = ph && (hazOn || turnSide === sd || turnSide === 2)
      ind[i].material = on ? BLINK_ON : BLINK_OFF
      for (const G of indGlow) if (G.sd === sd) G.q.visible = on
    }
  }
  g.userData.markers = (side, t) => { turnSide = side; signals(t) }
  // the winter gear, each with its own lamps (left, right)
  const gear = Object.fromEntries(Object.entries(GEAR).map(([k, G]) => {
    const m = mesh(G.rest, MAT.vc); m.visible = false; g.add(m)
    const side = ['L', 'R'].map(sd => { const q = G.lamps[sd] && new THREE.Mesh(G.lamps[sd], BEACON_OFF); if (q) { q.raycast = noPick; m.add(q) } return q })
    const shine = side.map(q => { if (!q) return null; const o = new THREE.Sprite(sprite); o.position.copy(centre(q.geometry)); o.scale.setScalar(2); o.visible = false; o.raycast = noPick; m.add(o); return o })
    return [k, { m, side, shine }]
  }))
  let was = -1
  // userData.hazard(on, t, beacon): the hazards blinking (while it tips) and the beacons with them; beacon: the beacons
  // alone (while it ploughs), left and right in turn, each twice in quick succession, as a plough's do; the plough's and
  // the spreader's lamps with the roof beacon on the other side (their right with its left), as brightly
  g.userData.hazard = (on, t, beaconOn = false) => {
    hazOn = !!on; signals(t)
    const lit = on && (t * 1.6) % 1 < .5, f = (t * 1.25) % 1, dbl = u => u < .12 || (u > .2 && u < .32)
    const L = lit || (beaconOn && f < .5 && dbl(f)), R = lit || (beaconOn && f >= .5 && dbl(f - .5))
    const st = +L * 2 + +R
    if (st === was) return
    was = st
    ;[L, R].forEach((b, i) => {
      beacons[i].material = b ? BLINK_ON : BEACON_OFF
      // (the gear's lamp on the other side: its right with the roof's left)
      for (const G of Object.values(gear)) if (G.side[1 - i]) { G.side[1 - i].material = b ? BLINK_ON : BEACON_OFF; G.shine[1 - i].visible = b }
    })
    glow.forEach((q, i) => { q.visible = i ? R : L })
  }
  // the bed (userData.bed, hinged at HINGE) with its load (userData.load), and the cylinder that tips it
  const bed = new THREE.Group(); bed.position.set(...H); g.add(bed)
  const bedMesh = mesh(BED.ifk, MAT.vcShiny, { shadow: false }), bedShadow = makeShadowProxy(SHADOW.bed.ifk)
  if (!globalThis.__ASSET_TRACE) bedMesh.raycast = boxRay(BED.ifk)
  const load = mesh(loadGeo, MAT.vc); bed.add(bedMesh, bedShadow, load)
  const barrel = new THREE.Group(); barrel.position.set(...F); g.add(barrel)
  const rod = mesh(ROD, MAT.vcShiny, { shadow: false }); barrel.add(mesh(BARREL, MAT.vcShiny, { shadow: false }), rod)
  // userData.tipTo(f): the bed tipped f of the way up (0 down, 1 TIP_MAX), the cylinder following it
  g.userData.tipMax = TIP_MAX
  g.userData.tipTo = f => {
    const a = Math.max(0, Math.min(1, f)) * TIP_MAX, { turn, e } = tipped(a)
    bed.rotation.z = a; barrel.rotation.z = turn; rod.position.set(AXIS[0] * e, AXIS[1] * e, 0)
  }
  // the club (userData.jokerit): IFK's blue truck and bed, or Jokerit's red ones
  g.userData.setSponsor = j => {
    const k = j ? 'jok' : 'ifk', M = K[k]
    body.geometry = splitReverse(M.rest).body; g.userData.revMesh.geometry = splitReverse(M.rest).rev; front.geometry = M.front; rear.geometry = M.rear; paint.visible = !j
    cabShadow.geometry = SHADOW.cab[k]; bedShadow.geometry = SHADOW.bed[k]; bedMesh.geometry = BED[k]
    ind.forEach((m, i) => { m.geometry = AMBER[k][i ? 'indR' : 'indL'] }); beacons.forEach((m, i) => { m.geometry = AMBER[k][i ? 'beaconR' : 'beaconL'] }); marks.forEach((m, i) => { m.geometry = AMBER[k][i ? 'markR' : 'markL'] })
    if (!globalThis.__ASSET_TRACE) { body.raycast = boxRay(M.rest); bedMesh.raycast = boxRay(BED[k]) }
    g.userData.jokerit = !!j
  }
  g.userData.bed = bed; g.userData.load = load; g.userData.axles = AXLES
  g.userData.hdKind = 'dumper'; g.userData.hdPaint = paint   // the high-detail set draws a new body over it up close (assets-hd/manager.js)
  g.userData.gear = (p, sl = p) => { gear.plough.m.visible = !!p; gear.salter.m.visible = !!sl; g.userData.geared = !!p }
  // (what it carries: null, the gravel as drawn; 'snow' or 'sand')
  g.userData.loadKind = k => { load.material = LOADS[k] ?? MAT.vc; g.userData.carries = k ?? null }
  return g
}

export { HINGE, FRAME_PIVOT, BED_PIVOT, AXLES, TIP_MAX, IFK_BLUE, DUMPER_PAINT }

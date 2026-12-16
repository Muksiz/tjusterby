// The passenger train, Tyysterin Rautatiet's TR Sm3 (after VR's Sm3): drawn in Tinkercad (scripts/model-import.js
// --part --no-drl: train-*.js), a driving car at each end, the same but for their lamps (the Lok's white headlights lit
// and its grey ones not; the Bak, facing back, the other way round), and between them cars with a pantograph (vagnp) and
// plain ones (vagn). Each on two bogies (train-bogie.js) at the blue 5 mm cubes under it, turned to follow the track
// (bogie); the cars couple at the other blue blocks at their ends (carOffsets: PITCH apart, middle to middle, for the
// Sm3's own). Lent to Neste (freightKind): the Lok pulls a freight car with a pantograph (godsp) and freight wagons
// (godsvagn), on the same bogies, coupled at their own blocks. Lovisa's goods train (world/lovisa.js): a DV12 diesel
// (dv12, after VR's Dv12) pulling the same freight wagons, coupled at the small blue cylinder at its back; its bogies the
// same, closer together (each car's own half: userData.half).
// tagCar(kind, lead): kind 'lok', 'vagnp', 'vagn', 'bak', 'godsp', 'godsvagn' or 'dv12' (or as the old: front, lead: the Lok leading, the Bak at the
// back, a car with a pantograph between). Its origin is between its bogies, on the track's base: its wheels on the
// rails' tops (RAIL_TOP over it), their flanges (drawn down to z = 0) FLANGE below them; +x towards the Lok's end.
// userData: bogies (two groups, at ±half), half, body, lamps, carKind, look (the kind it looks like now), setLook(kind): drawn
// as another kind (its lamps only as its own)
import * as THREE from 'three/webgpu'
import { merge, mesh, MAT } from '../../world/kit.js'
import { addBeams, noPick } from './lights.js'
import { routeTex } from './bus.js'
import { PINS } from './train-joints.js'
import { RAIL_TOP } from '../../world/rail.js'
import * as lok from './train-lok.js'
import * as vagnp from './train-vagnp.js'
import * as vagn from './train-vagn.js'
import * as bak from './train-bak.js'
import * as godsp from './train-godsp.js'
import * as godsvagn from './train-godsvagn.js'
import * as dv12 from './train-dv12.js'
import * as bogie from './train-bogie.js'

// a car's own frame, from its pins (as drawn, all in one frame): the bogies' (5 mm cubes, their middles 9.73 mm up, as the
// bogie's own) and its couplings' (the others: the Sm3's taller blocks, the freight cars' small ones)
const BOGIE_Y = PINS.bogie[0][1], isBogie = p => Math.abs(p[1] - BOGIE_Y) < .03
const frame = name => {
  const P = PINS[name], bog = P.filter(isBogie).map(p => p[0]).sort((a, b) => a - b), cp = P.filter(p => !isBogie(p)).map(p => p[0])
  const x = (bog[0] + bog.at(-1)) / 2
  return { x, z: P[0][2], half: (bog.at(-1) - bog[0]) / 2, front: cp.filter(c => c > x).map(c => c - x)[0] ?? null, back: cp.filter(c => c < x).map(c => c - x)[0] ?? null }
}
const MODS = { lok, vagnp, vagn, bak, godsp, godsvagn, dv12 }, F = Object.fromEntries(Object.keys(MODS).map(k => [k, frame(k)]))
// the bogies' distance from a car's middle (the Sm3's and the freight cars'; the Dv12's its own: halfOf), the cars'
// middles apart, coupled (the same for every pair of the Sm3's)
export const halfOf = kind => F[kind].half
export const HALF = F.vagnp.half, PITCH = F.vagnp.front - F.vagn.back
// a train's cars' middles back from its front (the Lok's middle PITCH / 2 back, as the timetable has it), each the next
// coupled to the one before at their blocks
export const carOffsets = kinds => kinds.reduce((o, k, i) => (o.push(i ? o[i - 1] - F[kinds[i - 1]].back + F[k].front : PITCH / 2), o), [])
// (the wheels' flanges, 2 mm wider than the wheels, reach 1 mm below the rails' tops: as drawn, z = 0 is their bottom)
export const FLANGE = 1 * .09940694393520395
const Y = RAIL_TOP - FLANGE
const at = (g, f) => g && g.clone().translate(-f.x, Y, -f.z)
// (the destination display (#FBFBFB in Tinkercad, on the Lok's and the Bak's noses): drawn dark, its text on its outer face)
const dark = g => { if (!g) return null; const c = g.clone(), a = c.attributes.color; for (let i = 0; i < a.count; i++) a.setXYZ(i, .02, .025, .03); return c }
const GEO = Object.fromEntries(Object.entries(MODS).map(([k, M]) => [k, { body: merge([M.rest, dark(M.sign)].filter(Boolean)).translate(-F[k].x, Y, -F[k].z), front: at(M.front, F[k]), rear: at(M.rear, F[k]), sign: at(M.sign, F[k]) }]))
// the display's outer face: its middle, size, and which way it looks (+1 forward: the Lok's; -1 back: the Bak's)
const DISPLAY = Object.fromEntries(['lok', 'bak'].map(k => {
  const b = (GEO[k].sign.computeBoundingBox(), GEO[k].sign.boundingBox), out = k === 'lok' ? 1 : -1
  return [k, { out, w: b.max.z - b.min.z, h: b.max.y - b.min.y, at: new THREE.Vector3(out > 0 ? b.max.x + .005 : b.min.x - .005, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2) }]
}))
const BOGIE = (() => { const [p] = PINS.bogie; return bogie.rest.clone().translate(-p[0], Y, -p[2]) })()
// a leading car's headlights (the Lok's, the Dv12's): their height and spread, and where its beams start: the front of
// its nose, which reaches on past the lamps set into it (from them, the beams would light the bodywork). The Dv12's
// beams and glares are its lower pair's, a glare on the middle of each lamp (LOW_ROW: its upper pair, closer together,
// are the high beams)
const LOW_ROW = { dv12: true }
const lampAt = geo => {
  const b = (geo.computeBoundingBox(), geo.boundingBox), mid = (b.min.y + b.max.y) / 2, p = geo.attributes.position, v = new THREE.Vector3(), low = new THREE.Box3(), side = new THREE.Box3()
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (v.y < mid) { low.expandByPoint(v); if (v.z > 0) side.expandByPoint(v) } }
  return { y: (low.min.y + low.max.y) / 2, z: (side.min.z + side.max.z) / 2 }
}
const NOSE = Object.fromEntries(['lok', 'dv12'].map(k => {
  const b = (GEO[k].front.computeBoundingBox(), GEO[k].front.boundingBox), n = (GEO[k].body.computeBoundingBox(), GEO[k].body.boundingBox)
  const at = LOW_ROW[k] ? lampAt(GEO[k].front) : { y: (b.min.y + b.max.y) / 2, z: Math.max(Math.abs(b.min.z), Math.abs(b.max.z)) }
  return [k, { x: Math.max(b.max.x, n.max.x) + .05, lamp: b.max.x + .02, ...at }]
}))
export const noseOf = k => NOSE[k]

export const tagCar = (kind, lead = false) => {
  if (typeof kind !== 'string') kind = kind ? (lead ? 'lok' : 'bak') : 'vagnp'
  const G = GEO[kind], g = new THREE.Group(), body = mesh(G.body, MAT.vcShiny)
  g.add(body)
  const lit = []
  if (G.front) { const m = new THREE.Mesh(G.front, MAT.ledLamp); m.castShadow = false; g.add(m); lit.push(m) }
  if (G.rear) { const m = new THREE.Mesh(G.rear, MAT.red); m.castShadow = false; g.add(m); lit.push(m) }
  const half = F[kind].half, bogies = [half, -half].map(x => { const b = new THREE.Group(); b.position.x = x; b.add(mesh(BOGIE, MAT.vcShiny)); g.add(b); return b })
  const nose = NOSE[kind]
  // (its glares on its lamps' faces, set back in the nose; its beams from the front of it)
  if (lead && nose) addBeams(g, nose.x, nose.z, nose.y, false, nose.lamp)
  // its destination display (the Lok's and the Bak's): route(text), '' or null dark
  const d = DISPLAY[kind]
  let shown = null
  if (d) {
    shown = new THREE.Mesh(new THREE.PlaneGeometry(d.w, d.h).rotateY(d.out * Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, color: 0xb0b0b0 }))
    shown.position.copy(d.at); shown.visible = false; shown.raycast = noPick; Object.assign(shown.userData, { noSnow: true, display: true }); g.add(shown)
  }
  const route = text => { if (!shown) return; shown.visible = !!text; if (text) { shown.material.map = routeTex(String(text), d.w, d.h); shown.material.needsUpdate = true } }
  // (drawn as another kind, on the same bogies: Neste's freight cars; its own lamps only as itself)
  const setLook = k => { g.userData.look = k; body.geometry = GEO[k].body; lit.forEach(m => { m.visible = k === kind }) }
  Object.assign(g.userData, { bogies, half, body, lamps: lit, setLook, route, carKind: kind, look: kind, nose: (nose ?? NOSE.lok).x })
  g.rotation.order = 'YZX'
  return g
}

// the kinds of a train's n cars (3 at least): the Lok, a car with a pantograph, plain ones and pantograph ones by turns
// (PANTOGRAPHS of those at most, the rest plain), the Bak
export const PANTOGRAPHS = 2
// Neste's freight: a passenger train lent to the refinery (game.js contracts) runs as its own Lok pulling a freight car
// with a pantograph (the Lok has none) and freight wagons, as many as its other cars (2 to 5): what car k looks like then
// (null: the Lok, as itself)
export const freightKind = k => k === 0 ? null : k === 1 ? 'godsp' : 'godsvagn'
export const trainKinds = n => {
  let p = 0
  return ['lok', ...Array.from({ length: Math.max(1, n - 2) }, (_, i) => i % 2 === 0 && p < PANTOGRAPHS ? (p++, 'vagnp') : 'vagn'), 'bak']
}
// how long a train is, by its number (the same each time): 4 cars to 7, LENGTHS the chance of each, fewer the longer
export const LENGTHS = [[4, .35], [5, .28], [6, .21], [7, .16]]
export const trainLength = i => {
  // (an integer hash of its number: no pattern from one train to the next)
  let h = Math.imul((i + 1) ^ 0x5bd1e995, 0x27d4eb2d); h ^= h >>> 15; h = Math.imul(h, 0x165667b1); h ^= h >>> 13
  let u = (h >>> 0) / 4294967296
  for (const [n, p] of LENGTHS) { if (u < p) return n; u -= p }
  return LENGTHS.at(-1)[0]
}

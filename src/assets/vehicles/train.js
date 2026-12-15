// The passenger train, Tyysterin Rauta's TR Sm3 (after VR's Sm3): drawn in Tinkercad (scripts/model-import.js --part
// --no-drl: train-*.js), a driving car at each end, the same but for their lamps (the Lok's white headlights lit and its
// red ones not; the Bak, facing back, the other way round), and between them cars with a pantograph (vagnp) and plain
// ones (vagn). Each on two bogies (train-bogie.js) at the blue blocks under it, turned to follow the track (bogie);
// the cars couple at the taller blue blocks at their ends, PITCH apart, middle to middle.
// tagCar(kind, lead): kind 'lok', 'vagnp', 'vagn' or 'bak' (or as the old: front, lead: the Lok leading, the Bak at the
// back, a car with a pantograph between). Its origin is between its bogies, on the track's base: its wheels on the
// rails' tops (RAIL_TOP over it), their flanges (drawn down to z = 0) FLANGE below them; +x towards the Lok's end.
// userData: bogies (two groups, at ±HALF), body, lamps, setFreight(f): swapped for the old diesel or a tank wagon
import * as THREE from 'three/webgpu'
import { merge, mesh, MAT } from '../../world/kit.js'
import { lamps } from './parts.js'
import { addBeams } from './lights.js'
import { freightLocoGeo, tankGeo } from './freight.js'
import { PINS } from './train-joints.js'
import { RAIL_TOP } from '../../world/rail.js'
import * as lok from './train-lok.js'
import * as vagnp from './train-vagnp.js'
import * as vagn from './train-vagn.js'
import * as bak from './train-bak.js'
import * as bogie from './train-bogie.js'

// a car's own frame, from its pins (as drawn, all in one frame): the bogies' (the lower blocks) and its couplings'
const frame = name => {
  const P = PINS[name], bog = P.filter(p => p[1] < 1.1).map(p => p[0]).sort((a, b) => a - b), cp = P.filter(p => p[1] >= 1.1).map(p => p[0])
  const x = (bog[0] + bog.at(-1)) / 2
  return { x, z: P[0][2], half: (bog.at(-1) - bog[0]) / 2, front: cp.filter(c => c > x).map(c => c - x)[0] ?? null, back: cp.filter(c => c < x).map(c => c - x)[0] ?? null }
}
const MODS = { lok, vagnp, vagn, bak }, F = Object.fromEntries(Object.keys(MODS).map(k => [k, frame(k)]))
// the bogies' distance from a car's middle; the cars' middles apart, coupled (the same for every pair)
export const HALF = F.vagnp.half, PITCH = F.vagnp.front - F.vagn.back
// (the wheels' flanges, 2 mm wider than the wheels, reach 1 mm below the rails' tops: as drawn, z = 0 is their bottom)
export const FLANGE = 1 * .09940694393520395
const Y = RAIL_TOP - FLANGE
const at = (g, f) => g && g.clone().translate(-f.x, Y, -f.z)
const GEO = Object.fromEntries(Object.entries(MODS).map(([k, M]) => [k, { body: merge([M.rest, M.sign].filter(Boolean)).translate(-F[k].x, Y, -F[k].z), front: at(M.front, F[k]), rear: at(M.rear, F[k]) }]))
const BOGIE = (() => { const [p] = PINS.bogie; return bogie.rest.clone().translate(-p[0], Y, -p[2]) })()
// the Lok's headlights: their height and spread, and where its beams start: the front of its nose, which reaches on past
// the lamps set into it (from them, the beams would light the bodywork)
const NOSE = (() => {
  const b = (GEO.lok.front.computeBoundingBox(), GEO.lok.front.boundingBox), n = (GEO.lok.body.computeBoundingBox(), GEO.lok.body.boundingBox)
  return { x: Math.max(b.max.x, n.max.x) + .05, y: (b.min.y + b.max.y) / 2, z: Math.max(Math.abs(b.min.z), Math.abs(b.max.z)) }
})()
// (the old diesel's lamps, for a Lok swapped for it on Neste's contracts)
const FREIGHT_LAMPS = lamps(6.35, -6.35, 1, 1.1)

export const tagCar = (kind, lead = false) => {
  if (typeof kind !== 'string') kind = kind ? (lead ? 'lok' : 'bak') : 'vagnp'
  const G = GEO[kind], g = new THREE.Group(), body = mesh(G.body, MAT.vcShiny)
  g.add(body)
  const lit = []
  if (G.front) { const m = new THREE.Mesh(G.front, MAT.ledLamp); m.castShadow = false; g.add(m); lit.push(m) }
  if (G.rear) { const m = new THREE.Mesh(G.rear, MAT.red); m.castShadow = false; g.add(m); lit.push(m) }
  const bogies = [HALF, -HALF].map(x => { const b = new THREE.Group(); b.position.x = x; b.add(mesh(BOGIE, MAT.vcShiny)); g.add(b); return b })
  if (lead && kind === 'lok') addBeams(g, NOSE.x, NOSE.z, NOSE.y)
  // (Neste's freight: the body swapped for the old diesel (the lead) or a tank wagon, which bring their own wheels and lamps)
  let freightLamp = null
  const setFreight = f => {
    body.geometry = f ? (kind === 'lok' ? freightLocoGeo : tankGeo) : G.body
    bogies.forEach(b => { b.visible = !f }); lit.forEach(m => { m.visible = !f })
    if (kind === 'lok') {
      if (f && !freightLamp) { freightLamp = new THREE.Mesh(FREIGHT_LAMPS.front, MAT.lamp); freightLamp.castShadow = false; g.add(freightLamp) }
      if (freightLamp) freightLamp.visible = f
    }
  }
  Object.assign(g.userData, { bogies, body, lamps: lit, setFreight, carKind: kind, nose: NOSE.x })
  g.rotation.order = 'YZX'
  return g
}

// the kinds of a train's n cars (3 at least): the Lok, a car with a pantograph, plain ones and pantograph ones by turns
// (PANTOGRAPHS of those at most, the rest plain), the Bak
export const PANTOGRAPHS = 2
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

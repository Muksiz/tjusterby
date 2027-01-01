// Näste's tankers in the refinery: the map's own model (vehicles/tanker.js), the same one near and far. What is far off is
// drawn with fewer triangles, never so few that it can be seen (levels.js). Their cabs have the hauliers' colours (tankerPaint).
import * as THREE from 'three/webgpu'
import { KINGPIN, lastbil, tankerPaint } from '../vehicles/tanker.js'
import { bakeModel, repainted } from './geometry.js'
import { joinLevels, levelsOf, pickLevel, weld } from './levels.js'

export const SCALE = 1.35 // (a tanker of the map's in metres)
const STRAYS = [.01, .03, .08]
// (how far the truck reaches from its middle, metres: it is as near as its nearest end)
const REACH = 9
// the tractor, the trailer (its origin the kingpin) and the two in line, as levels (levelsOf)
export async function tankerLevels() {
  const model = lastbil(0), tail = model.userData.trailer
  const cab = await levelsOf(weld(bakeModel(model, { skip: o => o === tail })), STRAYS), tank = await levelsOf(weld(bakeModel(tail)), STRAYS)
  return { cab, tank, whole: joinLevels(cab, tank, KINGPIN) }
}
export async function buildTankers(air) {
  const L = await tankerLevels()
  // the levels with the cab in colour i, worked out the first time there is one of it
  const coats = new Map([[tankerPaint(0), L]])
  const coat = i => {
    const c = tankerPaint(i)
    if (!coats.has(c)) { const dye = levels => { const geos = repainted(levels.map(l => l.geo), tankerPaint(0), c); return levels.map((l, k) => ({ ...l, geo: geos[k] })) }; coats.set(c, { cab: dye(L.cab), tank: L.tank, whole: dye(L.whole) }) }
    return coats.get(c)
  }
  const unit = levels => { const g = new THREE.Group(); g.scale.setScalar(SCALE); g.userData.levels = levels; for (const l of levels) g.add(new THREE.Mesh(l.geo, air.solid)); return g }
  return {
    // the detailed tractor and trailer (truckrig.js). i, here and below: the cab's colour
    models: (i = 0) => [coat(i).cab[0].geo, L.tank[0].geo],
    // one that drives: { g, a: the tractor, b: the trailer }; one that stands, straight, is a single thing to draw
    driving(i = 0) { const a = unit(coat(i).cab), b = unit(L.tank), g = new THREE.Group(); g.add(a, b); return { g, a, b, units: [a, b] } },
    parked(i = 0) { const g = unit(coat(i).whole); return { g, units: [g] } },
    // d: how far off its middle is; seen: the least the eye tells apart a metre off (metres)
    detail(r, d, seen) { for (const u of r.units) { const k = pickLevel(u.userData.levels, Math.max(0, d - REACH), SCALE, seen); u.children.forEach((m, i) => { m.visible = i === k }) } },
    dispose() { for (const levels of new Set([...coats.values()].flatMap(Object.values))) for (const l of levels) l.geo.dispose() },
  }
}

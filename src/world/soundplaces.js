// The places on the main map that are heard for themselves, for listen.js: the refinery's units, pumps, cooling towers and flares
// ('plant'), the yards, the harbour and the power station in Johannisberg ('works'), the rapids at Strömsberg ('rapids'). No DOM, no three.js.
import { SITES } from './land.js'
import { COOLERS, FLARES, PUMPS, UNITS, VAPOUR } from './refineryplan.js'
import { YARDS, yardAt, yardBox } from './industry.js'
import { SIGHTS } from './sights.js'

// yards nothing runs on: a dance pavilion
const STILL = ['dansholmen']
export function soundPlaces() {
  const out = []
  for (const u of [...UNITS.filter(u => !u.old), ...COOLERS, PUMPS, VAPOUR]) out.push({ kind: 'plant', x: u.x, z: u.z, r: 16, size: Math.max(u.w, u.d) / 2 })
  for (const [x, z] of FLARES) out.push({ kind: 'plant', x, z, r: 22, size: 3 })
  for (const y of YARDS) {
    if (STILL.includes(y.id)) continue
    const b = yardBox(y), [x, z] = yardAt(y, (b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2)
    out.push({ kind: 'works', x, z, r: 14, size: Math.min(b.x1 - b.x0, b.z1 - b.z0) / 2 })
  }
  for (const s of SIGHTS) if (s.id === 'kraftverk') out.push({ kind: 'works', x: s.x, z: s.z, r: 12, size: 6 })
  if (SITES.strom) out.push({ kind: 'rapids', x: SITES.strom[0], z: SITES.strom[1], r: 16, size: 8 })
  return out
}

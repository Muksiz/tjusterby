// Speed limits (#190): each street's limit by what road it is and whether it is in town there, each kind of
// vehicle's top speed, winter's caps, and the snow showers that set them. Plain numbers, no three.js, so tests can use
// it. Speeds in km/h; KMH turns km/h into the map's units per second (the vehicles' scale, 1.35 m a unit).
export const KMH = 1 / 3.6 / 1.35
export const kmh = v => v * KMH

// by OpenStreetMap class (roads.json has no maxspeed): the motorway 120, the country roads 80, a residential street 40,
// yards and tracks 30, a pedestrian street 20
export const COUNTRY = 80, TOWN = 40
export const CLS_LIMIT = {
  motorway: 120, trunk: COUNTRY, primary: COUNTRY, secondary: COUNTRY, tertiary: COUNTRY, unclassified: COUNTRY,
  residential: TOWN, service: 30, track: 30, living_street: 20,
  motorway_link: 80, trunk_link: 70, primary_link: 60, secondary_link: 50, tertiary_link: 50,
}
// by what the road is built as (roadgraph.js TYPES), the most its class can give it: gravel 50, the town's own streets 40
export const TYPE_LIMIT = { motorvag: 120, vag: COUNTRY, ramp: 80, grus: 50, gata: TOWN, sten: TOWN }
// a street with no class and no type: the E18 (kind e18), its ramps, and the rest (a roundabout's ring)
export const KIND_LIMIT = { e18: 120, ramp: 80 }
export const DEFAULT_LIMIT = 50

// where it is town (or a village): at least TOWN_HOUSES houses within TOWN_R. houses: [{ x, z }]. Returns (x, z) => bool,
// worked out once for each TOWN_CELL square, when it is first asked for
export const TOWN_R = 50, TOWN_HOUSES = 4, TOWN_CELL = 10
export function townAt(houses) {
  const cells = new Map(), key = (i, j) => i * 65536 + j
  // (the houses by squares TOWN_R across, so a cell counts only those in the squares round it)
  const near = new Map()
  for (const h of houses) { const k = key(Math.floor(h.x / TOWN_R), Math.floor(h.z / TOWN_R)); if (!near.has(k)) near.set(k, []); near.get(k).push(h) }
  return (x, z) => {
    const i = Math.floor(x / TOWN_CELL), j = Math.floor(z / TOWN_CELL), k = key(i, j)
    let v = cells.get(k)
    if (v == null) {
      const cx = (i + .5) * TOWN_CELL, cz = (j + .5) * TOWN_CELL, a = Math.floor(cx / TOWN_R), b = Math.floor(cz / TOWN_R)
      let n = 0
      for (let p = a - 1; p <= a + 1; p++) for (let q = b - 1; q <= b + 1; q++) for (const h of near.get(key(p, q)) ?? []) if ((h.x - cx) ** 2 + (h.z - cz) ** 2 < TOWN_R * TOWN_R) n++
      cells.set(k, v = n >= TOWN_HOUSES)
    }
    return v
  }
}

// top speeds: the heavy ones 92, buses 100, cars as fast as the road lets them, Ville's taxi 140 whatever the limit is
export const HEAVY = 92
export const VEHICLE_MAX = { bil: 120, lastbil: HEAVY, dumper: HEAVY, sopbil: HEAVY, tankbil: HEAVY, buss: 100, ville: 140 }

// how fast Ville goes on a street with limit lim: well over it, but never over his own top speed
export const villeSpeed = lim => Math.min(lim * 1.75, VEHICLE_MAX.ville)

// winter's cap on everyone (k: winter's strength 0..1, fall: how hard it snows 0..1): 100, and 80 while it snows
export const WINTER_CAP = 100, SNOW_CAP = 80
export const winterCap = (k, fall = 0) => k < .5 ? Infinity : fall > .5 ? SNOW_CAP : WINTER_CAP

// Box Schakt's dump trucks in winter (vehicles.js roam): from the yard on they wear the plough and the salt spreader
// (dumperGear), plough no faster than PLOUGH_KMH, and what they carry (dumperLoad) is snow cleared from a building
// site's piles (site) or sanding gravel from the yard; null in summer, the gravel as drawn. (Where there is a snow tip,
// vehicles.js roam sends them there in winter instead: snow from the yard, gravel back)
export const PLOUGH_KMH = 50
export const dumperGear = k => k >= .5
export const dumperLoad = (k, site) => !dumperGear(k) ? null : site ? 'snow' : 'sand'
export const dumperCap = (k, fall = 0, gear = dumperGear(k)) => Math.min(winterCap(k, fall), gear ? PLOUGH_KMH : Infinity)

// how hard it snows at time t (seconds) in winter, 0..1: showers that come and go, a few minutes apart (two slow
// waves out of step, so the gaps vary), snowing about half the time
const TAU = Math.PI * 2
export const snowFall = t => {
  const w = Math.sin(t * TAU / 260) + .6 * Math.sin(t * TAU / 97 + 1.3)
  return Math.min(1, Math.max(0, (w + .35) / .7))
}

// the limit on each street: roads ({ id, kind, segs }, as L.roads), N: the network (N.segs[id]: cls, type). The fastest
// among its pieces, as a street is one road where OSM splits it. Returns (id, x, z) => km/h (DEFAULT_LIMIT if unknown):
// where town(x, z) (townAt) no more than TOWN, but for the motorway and its ramps; without a place, as out of town.
// refresh() reads roads and N again, after the road tool changed them.
export function speedLimits(roads, N, town = null) {
  const m = new Map(), big = new Set()
  const ofSeg = s => {
    const c = CLS_LIMIT[s?.cls], t = TYPE_LIMIT[s?.type]
    return c == null ? t : t == null ? c : Math.min(c, t)
  }
  const refresh = () => {
    m.clear(); big.clear()
    for (const r of roads) {
      const v = (r.segs ?? []).map(id => ofSeg(N.segs[id])).filter(v => v != null)
      m.set(r.id, v.length ? Math.max(...v) : KIND_LIMIT[r.kind] ?? DEFAULT_LIMIT)
      if (KIND_LIMIT[r.kind]) big.add(r.id)
    }
  }
  refresh()
  const limit = (id, x, z) => {
    const named = KIND_LIMIT[id] ?? (String(id).startsWith('ramp') ? KIND_LIMIT.ramp : null), v = m.get(id) ?? named ?? DEFAULT_LIMIT
    return town && x != null && v > TOWN && !big.has(id) && (m.has(id) || !named) && town(x, z) ? TOWN : v
  }
  return Object.assign(limit, { refresh })
}

// the speed (km/h) a vehicle of kind goes on a street with limit lim, under cap (winterCap)
export const speedFor = (kind, lim, cap = Infinity) => Math.min(lim, VEHICLE_MAX[kind] ?? VEHICLE_MAX.bil, cap)

// the map's limits (L.speedLimit): on its streets (roads) and, where a road is cut and the fleets route over the whole
// network (roadgraph.js streetNet), on that one's (whole) too. town: townAt
export function mapLimits(roads, N, whole = null, town = null) {
  const lim = speedLimits(roads, N, town)
  if (!whole) return lim
  const wholeLim = speedLimits(whole, N, town)
  let onMap
  const refresh = () => { lim.refresh(); onMap = new Set(roads.map(r => r.id)) }
  refresh()
  return Object.assign((id, x, z) => onMap.has(id) ? lim(id, x, z) : wholeLim(id, x, z), { refresh })
}

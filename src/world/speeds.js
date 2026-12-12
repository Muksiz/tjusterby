// Speed limits (#190): each street's limit by its OpenStreetMap class (roads.json has no maxspeed), each kind of
// vehicle's top speed, winter's caps, and the snow showers that set them. Plain numbers, no three.js, so tests can use
// it. Speeds in km/h; KMH turns km/h into the map's units per second (the vehicles' scale, 1.35 m a unit).
export const KMH = 1 / 3.6 / 1.35
export const kmh = v => v * KMH

// by class: the motorway 120, the main roads 100-60, the streets in town 50-40, yards and tracks 30, a pedestrian street 20
export const CLS_LIMIT = {
  motorway: 120, trunk: 100, primary: 80, secondary: 70, tertiary: 60, unclassified: 50,
  residential: 40, service: 30, track: 30, living_street: 20,
  motorway_link: 80, trunk_link: 70, primary_link: 60, secondary_link: 50, tertiary_link: 50,
}
// a street with no class: the E18 (kind e18), its ramps, and the rest (a lot's own road, a roundabout's ring)
export const KIND_LIMIT = { e18: 120, ramp: 80 }
export const DEFAULT_LIMIT = 50

// top speeds: trucks 80, buses 100, cars as fast as the road lets them
export const VEHICLE_MAX = { bil: 120, lastbil: 80, dumper: 80, sopbil: 80, tankbil: 80, buss: 100 }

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

// the limit on each street: roads ({ id, kind, segs }, as L.roads), N: the network (N.segs[id].cls). The fastest class
// among its pieces, as a street is one road where OSM splits it. Returns id => km/h (DEFAULT_LIMIT if unknown).
export function speedLimits(roads, N) {
  const m = new Map()
  for (const r of roads) {
    const cls = r.segs?.map(id => CLS_LIMIT[N.segs[id]?.cls]).filter(v => v != null) ?? []
    m.set(r.id, cls.length ? Math.max(...cls) : KIND_LIMIT[r.kind] ?? DEFAULT_LIMIT)
  }
  return id => m.get(id) ?? KIND_LIMIT[id] ?? (String(id).startsWith('ramp') ? KIND_LIMIT.ramp : DEFAULT_LIMIT)
}

// the speed (km/h) a vehicle of kind goes on a street with limit lim, under cap (winterCap)
export const speedFor = (kind, lim, cap = Infinity) => Math.min(lim, VEHICLE_MAX[kind] ?? VEHICLE_MAX.bil, cap)

// the map's limits (L.speedLimit): on its streets (roads) and, where a road is cut and the fleets route over the whole
// network (roadgraph.js streetNet), on that one's (whole) too
export function mapLimits(roads, N, whole = null) {
  const lim = speedLimits(roads, N)
  if (!whole) return lim
  const wholeLim = speedLimits(whole, N), onMap = new Set(roads.map(r => r.id))
  return id => onMap.has(id) ? lim(id) : wholeLim(id)
}

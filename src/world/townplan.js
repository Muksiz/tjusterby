// Which of the map's houses the game keeps, what it adds of its own, the ground the places take, and what ground is
// open for the dump trucks' dirt (fleet.js placeDirt). index.js builds from these, and scripts/lib/mainmap.js checks the dirt
// against the same. No DOM or three.js.
import { houseList } from './board.js'
import { houseGrid } from './forest.js'
import { gameFootprints } from './game.js'
import { nearLots, onLots, lotPoints } from './lots.js'
import { onPlot, PLOT } from './airport.js'
import { STRANDBODAR, shoreStores, onMarket, marketCells, cathedralClearances, planOldPorvoo } from './props.js'
import { planGarages } from './garages.js'
import { signAngle } from './refinery.js'
import { globeKeepOut } from './globeplan.js'
import { SITES, fromRunway } from './land.js'
import { AIR } from './data.js'
import { homesteadHouse, homesteadHall, homesteadClear } from './homestead.js'
import { playerHomeHouse, playerHomeClear } from './playerhome.js'
import { CITY } from './citydraft.js'
import { SIGHTS, sightCells } from './sights.js'
import { overlaps } from './footprint.js'
import { finish } from './slices.js'

// places: the board's, with the game's places used and the cathedral moved to its hill;
// hlist: the map's houses; L: the land (roadD, laneD, railD, height, roads); laidLots: lots.js layAll's;
// refPlan: refinery.js planRefinery's; globeAt: the snow globe's place; moved: where roads moved off the import's
// places stand now ([x, z]: junctiontune.js movedPlaces), the houses round them stepped off the roads (offMovedRoads).
// Returns { houses (the map's that stay), oldPorvooHouses, garages, garagesNow() (planned again), allHouses (all three), siteList (the places no
// house or road goes on, as houses for houseGrid), freeOf(extra) (houseGrid of all of them, the airport's plot, the car
// parks and extra), refSignA (the refinery sign's turn) }
export function planTown(...of) { return finish(planTownSteps(...of)) }
// (the same a piece at a time: slices.js)
export function* planTownSteps({ places, hlist, water, L, laidLots, refPlan, globeAt, moved = [], stranded = [] }) {
  // (none on the railway's way: as on the board, it is kept clear from the start; nor on the ground a game place takes,
  // game.js gameFootprints: Tolkis's pitches, Radio Gupi's hut and the rest stand where the map has houses)
  const foot = gameFootprints(places.game, places.rooms)
  // (nor on the airport's plot, a car park or the market, nor within the refinery's house-free margin round its fence)
  const taken = (x, z, r, plot, lot) => onPlot(x, z, plot + r) || nearLots(laidLots, x, z, lot + r) || onLots(x, z, 2 + r) || refPlan.onRefinery(x, z, (refPlan.houseClear ?? 4) + r) || onMarket(x, z, r)
  // (the farmhouse in Tjusterby moved over Storkärrsvägen first, homestead.js, and the player's A-frame home pushed back,
  // playerhome.js: both kept wherever they go)
  const stays = o => {
    const r = Math.max(o.w, o.d) / 2
    if (o.homestead || o.playerHome) return true
    if (strandedHouse(o, stranded)) return false
    // (nor where one of Borgå's sights stands)
    if (SIGHTS.some(s => overlaps(s, o, .8))) return false
    return !foot.some(f => Math.hypot(f.x - o.x, f.z - o.z) < f.r + r) && L.railD(o.x, o.z) > 8 + r && !taken(o.x, o.z, r, 6, 4)
  }
  const houses = []
  let n = 0
  for (const o of yield* offMovedRoadsSteps(houseList(hlist).map(homesteadHouse).map(playerHomeHouse), L.roadD, moved)) { if (stays(o)) houses.push(o); if (++n % 64 === 0) yield }
  // The waterfront comes first, so generated plots cannot break up the row.
  const oldPorvooHouses = []
  if (places.sites?.cathedral) {
    const ok = (x, z, r) => !foot.some(f => Math.hypot(f.x - x, f.z - z) < f.r + r) && !taken(x, z, r, 6, 4)
    const shore = shoreStores({ water, houses, quay: STRANDBODAR,
      ok: (x, z, r) => ok(x, z, r) && L.roadD(x, z) > 3 && L.laneD(x, z) > 3 && L.railD(x, z) > 8 })
    for (const i of [...shore.gone].sort((a, b) => b - a)) houses.splice(i, 1)
    yield
    const { oldHouses, gone } = planOldPorvoo({ site: places.sites.cathedral, houses, stores: [...shore.stores, ...SIGHTS],
      townhall: places.game.townhall, laneD: L.laneD, water, roadD: L.roadD, railD: L.railD, ok })
    for (const i of [...gone].sort((a, b) => b - a)) houses.splice(i, 1)
    oldPorvooHouses.push(...shore.stores, ...oldHouses)
    yield
  }
  const refSignA = signAngle(SITES.refSign, L.roads)
  // (no tree on a house, the refinery or a landmark)
  const SITE_R = { kungsporten: 34 }
  // (nor on the airport's plot: its own forest, buildAirForest, stands there until it is felled)
  const plotPts = []
  for (let u = -AIR.len / 2 - PLOT.du; u <= AIR.len / 2 + PLOT.du; u += 8) for (let v = PLOT.v0; v <= PLOT.v1; v += 8) { const [x, z] = fromRunway(u, v); plotPts.push({ x, z, w: 12, d: 12 }) }
  // (the landmarks, the refinery and the game's places: no road through them either, roadtool.js)
  const siteList = [
    ...marketCells(),
    ...refPlan.clearances(SITES.refSign, refSignA),
    ...cathedralClearances(places.sites?.cathedral).map(c => ({ x: c.x, z: c.z, w: c.r * 1.42, d: c.r * 1.42 })),
    ...Object.entries(places.sites).filter(([k, p]) => p && SITE_R[k]).map(([k, p]) => ({ x: p[0], z: p[1], w: SITE_R[k] * 1.42, d: SITE_R[k] * 1.42 })),
    // (the railway station's old spot on Näsebacken kept no more: the new Borgå has it by the line, stands.js)
    ...gameFootprints(places.game, places.rooms, CITY === 'b' ? ['borgaSt'] : []).map(f => ({ x: f.x, z: f.z, w: f.r * 1.42, d: f.r * 1.42 })),
    ...globeKeepOut(...globeAt).map(([x, z, r]) => ({ x, z, w: r * 1.42, d: r * 1.42 })),
    ...sightCells(),
    ...homesteadClear(),
    ...playerHomeClear()]
  yield
  const reserved = houseGrid([...oldPorvooHouses, ...plotPts, ...lotPoints(), ...siteList])
  const home = houses.find(h => h.homestead)
  // (as the houses, roads and small roads are now: again when the map editor changes them)
  const garagesNow = () => {
    const list = planGarages(houses.filter(h => !h.homestead && !h.playerHome), { height: L.height, roadD: L.roadD, laneD: L.laneD, railD: L.railD, water, free: reserved.free, town: places.sites?.cathedral })
    // (the farmhouse's hall in place of a garage, homestead.js)
    if (home) list.push(homesteadHall(home, L.height))
    return list
  }
  yield
  const garages = garagesNow()
  yield
  const allHouses = [...houses, ...oldPorvooHouses, ...garages]
  // (the houses and places as a lookup, with whatever else is to be kept off)
  // (green: for what grows, without the refinery's squares, whose own ground says where: refinerygreen.js growFree)
  const freeOf = (extra, green = false) => houseGrid([...extra, ...plotPts, ...lotPoints(), ...allHouses, ...(green ? siteList.filter(s => !s.refinery) : siteList)])
  return { houses, oldPorvooHouses, garages, garagesNow, allHouses, siteList, freeOf, refSignA }
}

// whether house o stands at one of the lanes (lanes.js laneList's) left without a road: a point of one within its
// reach and AT_LANE
const AT_LANE = 3
export const strandedHouse = (o, lanes) => lanes.some(l => l.pts.some(p => Math.hypot(p[0] - o.x, p[1] - o.z) < Math.max(o.w, o.d) / 2 + AT_LANE))

// How near a moved road a house is stepped off the roads, how far off their edges it is then, and how far at most
// it goes (further, it is left out)
export const MOVED_NEAR = 30
export const HOUSE_CLEAR = 3          // (past the shoulder and verge, roadsurface.js vergeWidth)
const STEP_MAX = 20
// the least roadD (how far off a road's edge) under house o's footprint at (x, z), turned as scenery.js draws it: its
// corners, sides' middles and middle
function footClear(o, x, z, roadD) {
  const c = Math.cos(o.a), s = Math.sin(o.a)
  let m = Infinity
  for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) {
    const du = u * o.w / 2, dv = v * o.d / 2
    m = Math.min(m, roadD(x + du * c + dv * s, z - du * s + dv * c))
  }
  return m
}
// Houses (houseList's) near a road moved (moved: [x, z], movedPlaces) that now runs over them, each
// stepped out the way the roads fall away until HOUSE_CLEAR off them (the barn by K105); one that can't be in STEP_MAX
// is left out. The rest as they were. Returns the list.
export function offMovedRoads(...of) { return finish(offMovedRoadsSteps(...of)) }
// (the same a piece at a time: slices.js)
export function* offMovedRoadsSteps(houses, roadD, moved) {
  if (!moved.length) return houses
  const out = []
  let n = 0
  for (const o of houses) {
    if (++n % 64 === 0) yield
    const near = moved.find(([x, z]) => Math.hypot(o.x - x, o.z - z) < MOVED_NEAR)
    // (one placed by hand in the map editor stays where it was put)
    if (!near || o.from || footClear(o, o.x, o.z, roadD) >= HOUSE_CLEAR) { out.push(o); continue }
    let x = o.x, z = o.z, ok = false
    for (let t = 0; t < STEP_MAX * 2; t++) {
      // (down roadD's slope; on a road, where it is flat, away from the junction)
      let gx = roadD(x + 1, z) - roadD(x - 1, z), gz = roadD(x, z + 1) - roadD(x, z - 1), g = Math.hypot(gx, gz)
      if (g < 1e-6) { gx = x - near[0]; gz = z - near[1]; g = Math.hypot(gx, gz) || 1 }
      x += gx / g * .5; z += gz / g * .5
      if (footClear(o, x, z, roadD) >= HOUSE_CLEAR) { ok = true; break }
    }
    // (map: where the map's file has it, which is what an edit to it must name)
    if (ok) out.push({ ...o, x, z, map: [o.x, o.z] })
  }
  return out
}

// Open ground for the tips, piles, pits and haul tracks (fleet.js placeDirt's clear): no water within a couple of
// units, the narrowest brook included, no road or small road (laneD: lanes.js, the houses' lanes and driveways), and
// nothing of hg's (houseGrid: the houses and places) within 4
export function dirtClear({ water, roadD, laneD = () => 99, hg }) {
  const dry = (x, z) => ![[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([u, v]) => water(x + u, z + v))
  // (with it, for fleet.js placeDirt: roadD and laneD, how far the patches keep from the roads; dirtD, from either, as
  // index.js's L.dirtD; and track: the same ground with the small roads open, which a long haul track may cross)
  const track = (x, z) => dry(x, z) && roadD(x, z) > 3 && hg.free(x, z, 4)
  return Object.assign((x, z) => track(x, z) && laneD(x, z) > 3, { roadD, laneD, dirtD: (x, z) => Math.min(roadD(x, z), laneD(x, z)), track })
}

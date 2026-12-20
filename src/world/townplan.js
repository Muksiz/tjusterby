// Which of the map's houses the game keeps, what it adds of its own, the ground the places take, and what ground is
// open for the dump trucks' dirt (fleet.js placeDirt). index.js builds from these, and tests/mainmap.js checks the dirt
// against the same. No DOM or three.js.
import { houseList } from './board.js'
import { houseGrid } from './forest.js'
import { gameFootprints } from './game.js'
import { nearLots, onLots, lotPoints } from './lots.js'
import { onPlot, PLOT } from './airport.js'
import { shoreStores, onMarket, marketCells, cathedralClearances, planOldPorvoo } from './props.js'
import { planGarages } from './garages.js'
import { signAngle } from './refinery.js'
import { globeKeepOut } from './globeplan.js'
import { SITES, fromRunway } from './land.js'
import { AIR } from '../data.js'

// places: the board's, with the game's places used and the cathedral moved to its hill; origCathedral: where the map
// has it; hlist: the map's houses; L: the land (roadD, laneD, railD, height, roads); laidLots: lots.js layAll's;
// refPlan: refinery.js planRefinery's; globeAt: the snow globe's place.
// Returns { houses (the map's that stay), oldPorvooHouses, garages, allHouses (all three), siteList (the places no
// house or road goes on, as houses for houseGrid), freeOf(extra) (houseGrid of all of them, the airport's plot, the car
// parks and extra), refSignA (the refinery sign's turn) }
export function planTown({ places, origCathedral, hlist, water, L, laidLots, refPlan, globeAt }) {
  // (none on the railway's way: as on the board, it is kept clear from the start; nor on the ground a game place takes,
  // game.js gameFootprints: Tolkis's pitches, Radio Gupi's hut and the rest stand where the map has houses)
  const foot = gameFootprints(places.game, places.rooms)
  // (nor on the airport's plot, a car park or the market, nor within the refinery's house-free margin round its fence)
  const taken = (x, z, r, plot, lot) => onPlot(x, z, plot + r) || nearLots(laidLots, x, z, lot + r) || onLots(x, z, 2 + r) || refPlan.onRefinery(x, z, (refPlan.houseClear ?? 4) + r) || onMarket(x, z, r)
  const houses = houseList(hlist).filter(o => {
    const r = Math.max(o.w, o.d) / 2
    return !foot.some(f => Math.hypot(f.x - o.x, f.z - o.z) < f.r + r) && L.railD(o.x, o.z) > 8 + r && !taken(o.x, o.z, r, 6, 4)
  })
  // Borgå's red storehouses (strandbodar) on the river's east bank below Old Porvoo, as the board has them
  // (props.js shoreStores), where nothing else stands
  let riverStores = []
  const cat = origCathedral ?? places.sites?.cathedral
  if (cat) {
    const ok = (x, z, r) => L.roadD(x, z) > 4 && L.laneD(x, z) > r * .7 && L.railD(x, z) > 8 && !foot.some(f => Math.hypot(f.x - x, f.z - z) < f.r + r) &&
      !cathedralClearances(places.sites?.cathedral).some(c => Math.hypot(c.x - x, c.z - z) < c.r + r + 1.5)
    // (the small houses the map has on the bank there give way to them)
    const { stores, gone } = shoreStores({ water, ok, houses, x0: cat[0] - 10, z0: cat[1] + 10, z1: cat[1] + 80 })
    for (const i of [...gone].sort((a, b) => b - a)) houses.splice(i, 1)
    riverStores = stores
  }
  // Old Porvoo (Gamla Borgå): historic wooden townhouses, converted 18th-century burgher mansions, and
  // Lilla kyrkan surrounding the hilltop cathedral (props.js planOldPorvoo + assets/buildings/oldporvoo.js)
  const oldPorvooHouses = [...riverStores]
  if (places.sites?.cathedral) {
    const ok = (x, z, r) => L.laneD(x, z) > r * .7 && !foot.some(f => Math.hypot(f.x - x, f.z - z) < f.r + r) && !taken(x, z, r, 6, 4)
    const { oldHouses, gone } = planOldPorvoo({ site: places.sites.cathedral, houses, stores: riverStores, water, roadD: L.roadD, railD: L.railD, ok })
    for (const i of [...gone].sort((a, b) => b - a)) houses.splice(i, 1)
    oldPorvooHouses.push(...oldHouses)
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
    ...gameFootprints(places.game, places.rooms, []).map(f => ({ x: f.x, z: f.z, w: f.r * 1.42, d: f.r * 1.42 })),
    ...globeKeepOut(...globeAt).map(([x, z, r]) => ({ x, z, w: r * 1.42, d: r * 1.42 }))]
  const reserved = houseGrid([...oldPorvooHouses, ...plotPts, ...lotPoints(), ...siteList])
  const garages = planGarages(houses, { height: L.height, roadD: (x, z) => Math.min(L.roadD(x, z), L.laneD(x, z)), railD: L.railD, water, free: reserved.free, town: places.sites?.cathedral })
  const allHouses = [...houses, ...oldPorvooHouses, ...garages]
  // (the houses and places as a lookup, with whatever else is to be kept off)
  // (green: for what grows, without the refinery's squares, whose own ground says where: refinerygreen.js growFree)
  const freeOf = (extra, green = false) => houseGrid([...extra, ...plotPts, ...lotPoints(), ...allHouses, ...(green ? siteList.filter(s => !s.refinery) : siteList)])
  return { houses, oldPorvooHouses, garages, allHouses, siteList, freeOf, refSignA }
}

// Open ground for the tips, piles, pits and haul tracks (fleet.js placeDirt's clear): no water within a couple of
// units, the narrowest brook included, no road, and nothing of hg's (houseGrid: the houses and places) within 4
export function dirtClear({ water, roadD, hg }) {
  const dry = (x, z) => ![[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([u, v]) => water(x + u, z + v))
  return (x, z) => dry(x, z) && roadD(x, z) > 3 && hg.free(x, z, 4)
}

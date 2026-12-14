import { afterAll, expect, test } from 'bun:test'
import { mainMap, restoreMap } from './mainmap.js'
import { MARKET, CATHEDRAL_HILL, localToWorld, marketFloor, marketGround, onMarket, marketCells, planOldPorvoo } from '../src/world/props.js'
import { houseList } from '../src/world/board.js'
import { marketSquare } from '../src/assets/buildings/market.js'
import housesRaw from '../public/map/main/houses.json'

afterAll(restoreMap)

test('Borgå torg fills the block between Fredsgatan, Mannerheimgatan, Sibeliusbulevarden and Alexandersgatan clear of streets', () => {
  const { L } = mainMap()
  const { site, w, d } = MARKET
  let clearance = Infinity
  for (let i = -12; i <= 12; i++) for (let j = -12; j <= 12; j++) {
    const p = localToWorld(site, i * w / 24, j * d / 24)
    clearance = Math.min(clearance, L.roadD(...p))
  }
  expect(w).toBeGreaterThanOrEqual(70)
  expect(d).toBeGreaterThanOrEqual(40)
  expect(clearance).toBeGreaterThan(1)
  expect(marketCells().every(c => onMarket(c.x, c.z))).toBe(true)
})

test('No map house stands on Borgå torg, the town goes on round it and Old Porvoo infill keeps off the square', () => {
  const { L } = mainMap()
  const all = houseList(housesRaw)
  expect(all.filter(o => onMarket(o.x, o.z, Math.max(o.w, o.d) / 2))).toEqual([])
  expect(all.filter(o => Math.hypot(o.x - MARKET.site[0], o.z - MARKET.site[1]) < 90).length).toBeGreaterThan(20)
  // planOldPorvoo places no houses inside the market square when filtered with !onMarket
  const { oldHouses } = planOldPorvoo({
    site: CATHEDRAL_HILL,
    houses: all,
    roadD: L.roadD,
    railD: L.railD,
    ok: (x, z, r) => !onMarket(x, z, r),
  })
  expect(oldHouses.some(h => onMarket(h.x, h.z, Math.max(h.w, h.d) / 2))).toBe(false)
})

test('Borgå torg paving drapes over the sloped terrain without floating', () => {
  const { L } = mainMap()
  const base = marketFloor(L.height)
  const groundY = marketGround(L.height)
  const m = marketSquare(MARKET.w, MARKET.d, groundY)
  expect(m.geometry.attributes.position.count).toBeGreaterThan(1000)
  // Verify terrain sampling spans the block smoothly and base matches center ground
  expect(base).toBeCloseTo(L.height(MARKET.site[0], MARKET.site[1]), 5)
  expect(groundY(0, 0)).toBeCloseTo(0, 5)
  expect(Math.abs(groundY(MARKET.w / 2, 0) - groundY(-MARKET.w / 2, 0))).toBeGreaterThan(1)
})

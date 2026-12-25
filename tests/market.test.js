import { afterAll, expect, test } from 'bun:test'
import { mainMap, restoreMap } from '../scripts/lib/mainmap.js'
import { MARKET, CATHEDRAL_HILL, localToWorld, marketFloor, marketGround, onMarket, marketCells, planOldPorvoo } from '../src/world/props.js'
import { houseList } from '../src/world/board.js'
import { marketSquare } from '../src/assets/buildings/market.js'
import { marketPlan, footprints, catenary, MARKET_SEASONS, HALF, STALL, PITCHES, LAMPS, LAMP_TOP, XMAS_TREE, BINS, RACK } from '../src/world/marketplan.js'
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
  expect(m.children[0].children[0].geometry.attributes.position.count).toBeGreaterThan(1000)
  // Verify terrain sampling spans the block smoothly and base matches center ground
  expect(base).toBeCloseTo(L.height(MARKET.site[0], MARKET.site[1]), 5)
  expect(groundY(0, 0)).toBeGreaterThanOrEqual(0)
  expect(groundY(0, 0)).toBeLessThan(.3)
  expect(Math.abs(groundY(MARKET.w / 2, 0) - groundY(-MARKET.w / 2, 0))).toBeGreaterThan(1)
})

const near = (a, b, r) => Math.hypot(a.x - b.x, a.z - b.z) < r

test('Each season sells its own goods on Borgå torg, in tents most of the year and in wooden huts at Christmas', () => {
  const goods = s => new Set(marketPlan(s).stalls.map(x => x.goods))
  expect(goods('summer').has('berries')).toBe(true)
  expect(goods('spring').has('tulips')).toBe(true)
  expect(goods('autumn').has('pumpkins') && goods('autumn').has('mushrooms')).toBe(true)
  expect(goods('winter').has('glogg') && goods('winter').has('gingerbread')).toBe(true)
  expect(goods('summer').has('glogg') || goods('winter').has('berries')).toBe(false)
  for (const s of MARKET_SEASONS) expect(marketPlan(s).stalls.every(x => x.kind === (s === 'winter' ? 'hut' : 'tent'))).toBe(true)
  // the summer market is the fullest, every pitch let
  expect(marketPlan('summer').stalls.length).toBe(PITCHES.length)
  expect(marketPlan('spring').stalls.length).toBeLessThan(marketPlan('summer').stalls.length)
  // (an unknown season falls back to summer; the plan is the same every time)
  expect(marketPlan('nope').season).toBe('summer')
  expect(marketPlan('winter')).toEqual(marketPlan('winter'))
})

test('In winter the Christmas tree stands on the covered fountain, with lights strung out to the lamps and arches over the ways in', () => {
  const w = marketPlan('winter')
  expect(w.centre).toBe('christmasTree')
  expect(w.trees).toBe('bare')
  expect(w.tables).toEqual([])
  expect(w.fires.length).toBeGreaterThan(0)
  expect(w.arches.length).toBe(4)
  expect(w.piles.length).toBeGreaterThan(0)
  // four strings run from the tree's top to lamps, every other one hangs between lamps
  const fromTop = w.strings.filter(s => s.a[0] === 0 && s.a[2] === 0)
  expect(fromTop.length).toBe(4)
  const lamp = ([x, , z]) => LAMPS.some(([lx, lz]) => lx === x && lz === z)
  expect(w.strings.every(s => lamp(s.b) && (lamp(s.a) || fromTop.includes(s)))).toBe(true)
  expect(fromTop.every(s => s.a[1] < XMAS_TREE.h && s.a[1] > LAMP_TOP)).toBe(true)
  for (const s of ['spring', 'summer', 'autumn']) {
    const p = marketPlan(s)
    expect(p.centre).not.toBe('christmasTree')
    expect(p.strings.length + p.arches.length + p.fires.length + p.piles.length).toBe(0)
  }
  expect(marketPlan('autumn').leaves.length).toBeGreaterThan(20)
  expect(marketPlan('summer').leaves).toEqual([])
})

test('A string of lights sags between its ends and keeps its bulbs evenly spaced', () => {
  const pts = catenary([0, 5, 0], [10, 5, 0], 1, .5)
  expect(pts[0]).toEqual([0, 5, 0])
  expect(pts.at(-1)).toEqual([10, 5, 0])
  expect(pts.length).toBe(21)
  const mid = pts[10]
  expect(mid[1]).toBeCloseTo(4, 5)
  expect(Math.min(...pts.map(p => p[1]))).toBeCloseTo(4, 5)
})

test('Nothing on Borgå torg overlaps or leaves the lot in any season, and the crowd keeps clear of it all', () => {
  for (const s of MARKET_SEASONS) {
    const p = marketPlan(s)
    const inside = (x, z, r = 0) => Math.abs(x) + r <= HALF.w && Math.abs(z) + r <= HALF.d
    for (const st of p.stalls) expect(inside(st.x, st.z, Math.max(STALL[st.kind].w, STALL[st.kind].d) / 2)).toBe(true)
    for (const f of footprints(p)) expect(inside(f.x, f.z)).toBe(true)
    // the movable things (tables, vans, fires, piles, extras, arches) are each clear of the stalls, the centre and one another
    const stallFp = footprints({ ...p, tables: [], vans: [], fires: [], piles: [], extras: [], arches: [] })
    const movable = [...p.tables.map(t => ({ ...t, r: 1.05 })), ...p.vans.map(v => ({ ...v, r: 2.3 })), ...p.fires.map(f => ({ ...f, r: .7 })),
      ...p.piles, ...p.extras]
    for (const m of movable) for (const f of stallFp) expect(near(m, f, m.r + f.r)).toBe(false)
    for (let i = 0; i < movable.length; i++) for (let j = i + 1; j < movable.length; j++) expect(near(movable[i], movable[j], movable[i].r + movable[j].r)).toBe(false)
    // the stalls themselves stand apart
    for (let i = 0; i < p.stalls.length; i++) for (let j = i + 1; j < p.stalls.length; j++) {
      const a = p.stalls[i], b = p.stalls[j], { w, d } = STALL[a.kind]
      expect(Math.abs(a.x - b.x) >= w + .5 || Math.abs(a.z - b.z) >= d + .5).toBe(true)
    }
    const all = footprints(p)
    expect(p.people.length).toBeGreaterThan(15)
    for (const q of p.people) {
      expect(inside(q.x, q.z, .3)).toBe(true)
      expect(all.some(f => near(q, f, f.r + .3))).toBe(false)
    }
    // winter's crowd wears hats, summer's mostly not
    if (s === 'winter') expect(p.people.filter(q => q.hat).length).toBeGreaterThan(p.people.length / 2)
    if (s === 'summer') expect(p.people.filter(q => q.hat).length).toBeLessThan(p.people.length / 2)
  }
})

test('Borgå torg shows one season at a time, builds each the first time it is needed, and lights up only in winter', () => {
  const m = marketSquare(MARKET.w, MARKET.d, () => 0, { season: 'summer' })
  expect(m.season).toBe('summer')
  // (a plain value: with a getter V8 kept the whole world the square first stood in after it was left)
  expect(Object.getOwnPropertyDescriptor(m, 'season').get).toBeUndefined()
  expect(m.layer('winter')).toBe(null)
  expect(m.layer('summer').bulbs).toBe(0)
  m.setSeason('winter')
  const w = m.layer('winter')
  expect(m.season).toBe('winter')
  expect(w.group.visible).toBe(true)
  expect(m.layer('summer').group.visible).toBe(false)
  // the tree's spiral, the strings, the huts, the arches and the bare trees: hundreds of bulbs in one mesh
  expect(w.bulbs).toBeGreaterThan(800)
  const lights = w.group.getObjectByName('lights')
  expect(lights.geometry.attributes.blink.count).toBe(w.bulbs * 24)
  expect(lights.castShadow).toBe(false)
  // a season shown again is the same layer, not built anew
  m.setSeason('summer'); m.setSeason('winter')
  expect(m.layer('winter')).toBe(w)
  // the pools of light show only after dark
  m.update(1, 0)
  expect(w.pools.visible).toBe(false)
  m.update(2, 1)
  expect(w.pools.visible).toBe(true)
  m.setSeason('spring')
  expect(m.layer('spring').pools.visible).toBe(true)
  m.setSeason('nope')
  expect(m.season).toBe('spring')
  // the Christmas tree's star stands above every other bulb and below nothing on the square
  const ys = lights.geometry.attributes.position.array.filter((_, i) => i % 3 === 1)
  expect(Math.max(...ys)).toBeGreaterThan(XMAS_TREE.h)
})

test('No ground shows through Borgå torg: the paving lies over the terrain\'s triangles everywhere, and its kerb hides the gap', () => {
  const { L } = mainMap()
  const base = marketFloor(L.height), groundY = marketGround(L.height)
  const H = (x, z) => L.height(x, z) - base
  // a quad's two triangles split along (0, 0)-(1, 1) or along (1, 0)-(0, 1), at (u, v) in it
  const split = (h00, h10, h01, h11, u, v, main) => main
    ? (u >= v ? h00 + u * (h10 - h00) + v * (h11 - h10) : h00 + v * (h01 - h00) + u * (h11 - h01))
    : (u + v <= 1 ? h00 + u * (h10 - h00) + v * (h01 - h00) : h11 + (1 - u) * (h01 - h11) + (1 - v) * (h10 - h11))
  const { w, d } = MARKET, nx = 48, nz = 28, cw = w / nx, cd = d / nz, LIFT = .22
  let worst = Infinity, edgeLift = 0
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const xa = -w / 2 + i * cw, za = -d / 2 + j * cd
    const c = [groundY(xa, za), groundY(xa + cw, za), groundY(xa, za + cd), groundY(xa + cw, za + cd)]
    for (const u of [0, .33, .67, 1]) for (const v of [0, .33, .67, 1]) {
      const pave = split(c[0], c[1], c[2], c[3], u, v, true) + LIFT
      const [wx, wz] = localToWorld(MARKET.site, xa + u * cw, za + v * cd)
      let ground = H(wx, wz)
      // the terrain drawn 1 and 2 units apart round the square (lod.js chunkLod), either way its quads are split
      for (const q of [1, 2]) {
        const gx = Math.floor(wx / q) * q, gz = Math.floor(wz / q) * q, fu = (wx - gx) / q, fv = (wz - gz) / q
        const k = [H(gx, gz), H(gx + q, gz), H(gx, gz + q), H(gx + q, gz + q)]
        ground = Math.max(ground, split(...k, fu, fv, true), split(...k, fu, fv, false))
      }
      worst = Math.min(worst, pave - ground)
      if (i === 0 || j === 0 || i === nx - 1 || j === nz - 1) edgeLift = Math.max(edgeLift, pave - H(wx, wz))
    }
  }
  expect(worst).toBeGreaterThan(0)
  // (the kerb skirt drops 1.3 below the paving's edge)
  expect(edgeLift).toBeLessThan(1.3)
})

test('Santa, Rudolph and two snowmen stand on the winter square, with bins and a bike rack all year that the crowd keeps clear of', () => {
  const w = marketPlan('winter')
  expect(w.extras.filter(e => e.kind === 'snowman').length).toBe(2)
  const santa = w.extras.find(e => e.kind === 'santa')
  expect(santa).toBeTruthy()
  for (const s of ['spring', 'summer', 'autumn']) expect(marketPlan(s).extras.some(e => e.kind === 'santa' || e.kind === 'snowman')).toBe(false)
  // a bin at one end of each of the eight benches round the edge
  expect(BINS.length).toBe(8)
  for (const s of MARKET_SEASONS) {
    const p = marketPlan(s)
    for (const q of p.people) {
      expect(BINS.some(([x, z]) => Math.hypot(q.x - x, q.z - z) < .6)).toBe(false)
      expect(Math.abs(q.x - RACK.x) < .9 && Math.abs(q.z - RACK.z) < RACK.len / 2 + .5).toBe(false)
    }
  }
  // Rudolph's nose is a red bulb, lit after dark, in front of Santa's sleigh; Santa and Rudolph go on the material the
  // snow leaves alone, with the Christmas tree's needles
  const m = marketSquare(MARKET.w, MARKET.d, () => 0, { season: 'winter' })
  const g = m.layer('winter').group, lights = g.getObjectByName('lights').geometry
  const P = lights.attributes.position.array, Cl = lights.attributes.color.array
  let nose = false
  for (let i = 0; i < P.length; i += 3) if (Cl[i] > .9 && Cl[i + 1] < .1 && P[i] > santa.x + 2.5 && P[i] < santa.x + 3.6 && Math.abs(P[i + 2] - santa.z) < .2) nose = true
  expect(nose).toBe(true)
  const clean = g.children.find(o => o.material?.userData.noSnow && o.name !== 'lights' && !o.material.transparent)
  let reindeer = false
  const C = clean.geometry.attributes.position.array
  for (let i = 0; i < C.length; i += 3) if (C[i] > santa.x + 1.3 && Math.abs(C[i + 2] - santa.z) < .6 && C[i + 1] > 1) reindeer = true
  expect(reindeer).toBe(true)
})

test('The fountain runs in spring and summer, stands still in autumn and holds no water in winter, and runs only once the snow has gone', () => {
  expect(marketPlan('spring').centre).toBe('fountain')
  expect(marketPlan('summer').centre).toBe('fountain')
  expect(marketPlan('autumn').centre).toBe('stillFountain')
  expect(marketPlan('winter').centre).toBe('christmasTree')
  const m = marketSquare(MARKET.w, MARKET.d, () => 0, { season: 'summer' })
  for (const s of MARKET_SEASONS) {
    m.setSeason(s)
    const water = m.layer(s).water
    if (s === 'spring' || s === 'summer') {
      expect(water.getObjectByName('pool')).toBeTruthy()
      // the curtains, the top jet and the four arching jets, moved in the shader: their streaks run along uv.y
      const flow = water.getObjectByName('flow')
      expect(flow.material.transparent).toBe(true)
      expect(flow.castShadow).toBe(false)
      expect(flow.geometry.attributes.uv).toBeTruthy()
    } else expect(water).toBe(null)
  }
  // (the snow of a winter just over still lies: the fountain waits for it to melt)
  m.setSeason('spring')
  const w = m.layer('spring').water
  m.update(1, 0, .6)
  expect(w.visible).toBe(false)
  m.update(2, 0, 0)
  expect(w.visible).toBe(true)
  // the water's own pieces stay inside the basin, its step within the fountain's keep-out
  for (const o of w.children) {
    o.geometry.computeBoundingBox()
    const b = o.geometry.boundingBox
    expect(Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z)).toBeLessThan(3.2)
  }
})

test('Borgå torg\'s paving draws its stones in the shader: one mesh, its zones setts, slab walks, kerbstones and skirt', () => {
  const m = marketSquare(72, 42, () => 0)
  const pave = m.children[0].children[0]
  const zones = new Set(pave.geometry.attributes.zone.array)
  expect([...zones].sort()).toEqual([0, 1, 2, 3])
  expect(pave.material.userData.paving).toBe(true)
  // (the stones aren't vertices: the paving stays a coarse grid of cells)
  expect(pave.geometry.attributes.position.count).toBeLessThan(10000)
})

test('without its people the market keeps everything else', () => {
  const triangles = people => { let n = 0; marketSquare(MARKET.w, MARKET.d, () => 0, { people }).traverse(o => { if (o.geometry) n += (o.geometry.index ?? o.geometry.attributes.position).count / 3 }); return n }
  const full = triangles(true), bare = triangles(false)
  expect(bare).toBeLessThan(full)
  expect(bare).toBeGreaterThan(full * .5)
})

// Bakes the trailer's opening drive (reels/night745.js) from the real map, as the game's intro film (cinematics/game-intro/film/)
// drives it: the 745's way from Hindhår to the farm, its speeds, revs and shots (cinematics/game-intro/film/route.js), and
// the land round it (the ground's heights, the roads, the houses, the farm, the forest's trees and Tjusterby's sign).
// The film loads only what this writes, never the game.
//
//   bun cinematics/trailer/bake/night745.js      # -> cinematics/trailer/art/night745.json
//
// Run it again when the map, the route or the intro's shots change.
import '../../../scripts/lib/canvas-stub.js'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { mainMap, DIR } from '../../../scripts/lib/mainmap.js'
import { filmRoute, drive, gearbox, filmShots, timeAt, TJ_SIGN, BREAK_SHORT, HOLD, SPEED } from '../../game-intro/film/route.js'
import { HOMESTEAD, homesteadHouse, homesteadHall } from '../../../src/world/homestead.js'
import { houseList } from '../../../src/world/board.js'
import { TYPES } from '../../../src/world/roadgraph.js'
import { TITLE_ENDS, TITLE_TOTAL } from '../../game-intro/film/titles.js'

const OUT = join(import.meta.dir, '..', 'art', 'night745.json')
const r2 = (v) => Math.round(v * 100) / 100
const M = mainMap(),
  R = filmRoute(M.L.net.N)
if (!R) throw Error('The intro route is missing from the map')
const D = drive(R),
  G = gearbox(D),
  shots = filmShots(R, D)
const height = (x, z) => M.L.height(x, z)

// the box the shots see: the route and every camera, with room round them for the forest and the hills
let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
const grow = (x, z) => ((x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (z0 = Math.min(z0, z)), (z1 = Math.max(z1, z)))
for (const p of R.pts) grow(p.x, p.z)
for (const s of shots) if (s.cam) grow(s.cam[0], s.cam[2])
const PAD = 170, STEP = 2
x0 = Math.floor(x0 - PAD); z0 = Math.floor(z0 - PAD); x1 = Math.ceil(x1 + PAD); z1 = Math.ceil(z1 + PAD)
const w = Math.ceil((x1 - x0) / STEP) + 1, h = Math.ceil((z1 - z0) / STEP) + 1
const inBox = (x, z, m = 0) => x > x0 - m && x < x1 + m && z > z0 - m && z < z1 + m

// the ground, in centimetres (water is level ice at 0)
const heights = new Int16Array(w * h)
for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
  const x = x0 + i * STEP, z = z0 + j * STEP
  heights[j * w + i] = M.water(x, z) ? 0 : Math.round(height(x, z) * 100)
}
// the land's kinds, from the ground picture (kinds.py)
const meta = JSON.parse(readFileSync(DIR + 'meta.json', 'utf8')), gm = meta.ground
const run = Bun.spawnSync(['python3', '-I', join(import.meta.dir, 'kinds.py'), DIR + gm.file, x0, z0, STEP, w, h, gm.x0, gm.z0].map(String))
if (run.exitCode) throw Error(run.stderr.toString())
const kinds = new Uint8Array(run.stdout)
const FOREST = gm.kinds.indexOf('forest'), SCRUB = gm.kinds.indexOf('scrub'), WET = gm.kinds.indexOf('wetland')

// the roads in the box: their surface's line (y on it) and width; gravel or paved
const roads = []
for (const s of Object.values(M.L.net.N.segs)) {
  if (!s.pts?.some((p) => inBox(p[0], p[1], 20))) continue
  const t = TYPES[s.type]
  if (!t || t.kind === 'e18' || t.kind === 'ramp') continue
  roads.push({ w: t.w, gravel: s.type === 'grus', pts: s.pts.map((p) => [r2(p[0]), r2(p[1]), r2(p[2] ?? height(p[0], p[1]))]) })
}

// the houses, the homestead's moved to its farm, and its hall beside it
const houses = []
for (const raw of houseList(JSON.parse(readFileSync(DIR + meta.houses, 'utf8')))) {
  const hh = homesteadHouse(raw)
  if (!inBox(hh.x, hh.z)) continue
  houses.push({ ...hh, y: r2(height(hh.x, hh.z)) })
  if (hh.homestead) houses.push(homesteadHall(hh, height))
}
const clearOfHouses = (x, z, m) => houses.every((o) => Math.hypot(o.x - x, o.z - z) > Math.hypot(o.w, o.d) / 2 + m)

// the forest's trees, seeded: one to a few square metres where the map has forest, thinner in scrub and wetland,
// none on the roads or round the houses
let seed = 745
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
const trees = []
for (let z = z0; z < z1; z += 3.3) for (let x = x0; x < x1; x += 3.3) {
  const tx = x + 3.3 * rnd(), tz = z + 3.3 * rnd(), k = kinds[Math.round((tz - z0) / STEP) * w + Math.round((tx - x0) / STEP)]
  const keep = k === FOREST ? 0.78 : k === SCRUB ? 0.22 : k === WET ? 0.12 : 0.004
  if (rnd() > keep || M.water(tx, tz) || M.L.roadD(tx, tz) < 3.5 || !clearOfHouses(tx, tz, 3)) continue
  // (spruce mostly, some pines, birches at the edges)
  const kind = k === FOREST ? (rnd() < 0.78 ? 0 : 1) : 2
  trees.push([r2(tx), r2(tz), r2(height(tx, tz)), r2(0.75 + 0.6 * rnd()), kind])
}

// the drive and its shots, sampled for the film: the arc length, speed and revs every 1/30 s
const tBreak = timeAt(D, R.len - BREAK_SHORT)
const json = {
  box: { x0, z0, step: STEP, w, h },
  heights: Buffer.from(heights.buffer).toString('base64'),
  route: { len: R.len, pts: R.pts.map((p) => [r2(p.x), r2(p.y), r2(p.z), Math.round(p.hx * 1e4) / 1e4, Math.round(p.hz * 1e4) / 1e4]) },
  drive: { dt: D.t[1] - D.t[0], dur: D.dur, s: D.s.map(r2), v: D.v.map(r2), rpm: D.t.map((t) => Math.round(G.rpm(t))), accel: SPEED.accel },
  shots: shots.map((s) => ({ name: s.name, time: s.time, cam: s.cam, chase: s.chase, sign: s.sign })),
  breakAt: tBreak,
  hold: HOLD,
  cards: { ends: TITLE_ENDS, total: TITLE_TOTAL },
  sign: { text: TJ_SIGN[0], x: TJ_SIGN[1], z: TJ_SIGN[2], a: TJ_SIGN[3], y: r2(height(TJ_SIGN[1], TJ_SIGN[2])) },
  homestead: HOMESTEAD,
  roads,
  houses,
  trees,
}
writeFileSync(OUT, JSON.stringify(json))
console.log(`${OUT}: ${w}×${h} heights, ${roads.length} roads, ${houses.length} houses, ${trees.length} trees, film ${shots.reduce((t, s) => t + s.time[1] - s.time[0], 0).toFixed(2)} s`)

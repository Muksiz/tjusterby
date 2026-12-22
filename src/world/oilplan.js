// Sköldvik refinery from the inside: where everything stands. The layout is the map's own (refineryplan.js, and its green
// hills, refinerygreen.js), drawn S times bigger: 1 unit = 1 metre here, the site some 510 by 890 m. Origin in its middle,
// +x east, +z south, its level ground y = 0, the sea SEA below. Always night. No DOM, no three.js.
import {
  GATE, GUARD, ROADS, TERMINAL, BAYS, BAY_X, CANOPY, BUNDS, TANKS, SPHERES, BULLETS, UNITS, OLD, COOLERS, STACKS, FLARES,
  BUILDINGS, MASTS, fenceRuns, inFence, rackRuns,
} from './refineryplan.js'
import { hillAt, paveAt, noise, inOld } from './refinerygreen.js'
import { rng, clamp, smooth } from './geo.js'
import { createSite, PAINT as C, paint } from './oilkit.js'
import { unit, tank, chimney, flareTower, mast, catwalk, stairTower, LEVELS, WALK, FLARE_TOP } from './oilunits.js'
import { controlHouse, HOUSE } from './oilcontrol.js'
import { buildShip, SHIP } from './oilship.js'

export const S = 2.4, MID = [855, 1556]
export const X = x => (x - MID[0]) * S, Z = z => (z - MID[1]) * S
export const mapX = x => x / S + MID[0], mapZ = z => z / S + MID[1]
const R = ([x0, z0, x1, z1]) => [X(x0), Z(z0), X(x1), Z(z1)]
const inR = ([x0, z0, x1, z1], x, z, m = 0) => x > x0 - m && x < x1 + m && z > z0 - m && z < z1 + m
export const SEA = -12.4
export const BOX = { x0: X(764), x1: X(977), z0: Z(1371), z1: Z(1742) }

// ---------- the ground ----------
// the truck park, east of the loading terminal, bigger than the map's
export const PARK = [32, 24, 100, 139]
export const LOTS = [36, 94].flatMap(z => Array.from({ length: 11 }, (_, i) => ({ x: 38 + i * 5.6, z0: z, z1: z + 24 })))
export const GATE_AT = { x: X(GATE.x), z: Z(GATE.z), z0: Z(GATE.z0), z1: Z(GATE.z1), lane: GATE.lane * S }
export const CONTROL = { x: X(BUILDINGS[0].x), z: Z(BUILDINGS[0].z) }
export const FLARE_AT = FLARES.map(([x, z]) => ({ x: X(x), y: FLARE_TOP, z: Z(z) }))
export const OLD_AT = R(OLD)
const ROAD_RECTS = ROADS.map(({ pts: [a, b], w }) => [Math.min(a[0], b[0]) - w / 2, Math.min(a[1], b[1]) - w / 2, Math.max(a[0], b[0]) + w / 2, Math.max(a[1], b[1]) + w / 2]).map(R)
export const onRoad = (x, z, m = 0) => ROAD_RECTS.some(r => inR(r, x, z, m))
// where the ground is kept level and paved besides what the map has: under the park, and by the way out on the jetty
const FLAT = [PARK, [272, -44, 300, -4]]
const rectOut = ([x0, z0, x1, z1], x, z) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1))
const flatK = (x, z) => { let d = 99; for (const r of FLAT) d = Math.min(d, rectOut(r, x, z)); return smooth(2, 20, d) }
// how high the green hills rise
export const hill = (x, z) => hillAt(mapX(x), mapZ(z)) * 1.7 * flatK(x, z)
// how far from the asphalt's edge (under 0: on it)
export const pave = (x, z) => { let d = paveAt(mapX(x), mapZ(z)) * S; for (const r of FLAT) d = Math.min(d, rectOut(r, x, z) - 1); return d }
export const inside = (x, z) => inFence(mapX(x), mapZ(z))
const APRON = [GATE_AT.x - 44, GATE_AT.z0 - 2, GATE_AT.x + 1, GATE_AT.z1 + 2]
export function ground(x, z) { return inside(x, z) ? hill(x, z) : inR(APRON, x, z) ? 0 : -30 }

export const SPAWN = { x: GATE_AT.x + 9, y: 0, z: GATE_AT.z + 17.5, yaw: -Math.PI / 2 - .12, pitch: .1 }

// ---------- the jetty's own frame: +x out to sea, the ship on its +z side ----------
export const HARBOUR = { x: X(1009), z: Z(1546.2), a: -.8124 }
const hc = Math.cos(HARBOUR.a), hs = Math.sin(HARBOUR.a)
export const fromHarbour = (x, z) => [HARBOUR.x + x * hc + z * hs, HARBOUR.z - x * hs + z * hc]
export const DECK = -5
export const SHIP_AT = { x: 58, z: 6.2 + SHIP.B / 2, turn: Math.PI } // (bow to the shore)

// ---------- the pipe racks ----------
const SP = 818
export const RACK_PATHS = [
  { path: [[SP, 1410], [SP, 1534]], towers: [0, 1] },
  { path: [[SP, 1457.5], [870, 1457.5], [870, 1462.5], [960, 1462.5]], towers: [1], from: 'joined' },
  { path: [[936, 1515], [936, 1546], [972, 1546]], towers: [0] },
  { path: [[819, 1617], [798, 1617], [798, 1672], [889, 1672]], towers: [0] },
].map(r => ({ ...r, path: r.path.map(([x, z]) => [X(x), Z(z)]) }))
const TIERS = [5.6, 8.3, 11], RW = 7.4
function racks(site, doors) {
  const r = rng(91), paints = [C.green, C.green2, C.alu, C.alu, C.alu2, C.white, C.yellow, C.green]
  RACK_PATHS.forEach(({ path, towers, from }, ri) => {
    const runs = rackRuns(path)
    // the steel: portals every 8 m or so, none in a road, and the long beams
    runs.forEach((run, k) => {
      const [ax, az] = run.from, [bx, bz] = run.to, dx = (bx - ax) / run.len, dz = (bz - az) / run.len, n = Math.round(run.len / 8), hw = RW / 2
      const steps = Math.ceil(run.len / 60)
      for (let i = 0; i <= n; i++) {
        const d = run.len * i / n, x = ax + dx * d, z = az + dz * d
        if (i % Math.ceil(n / steps) === 0) site.chunk(`rack${ri}.${k}.${Math.floor(i / Math.ceil(n / steps))}`)
        const clear = [-hw, hw].every(s => !onRoad(x - dz * s, z + dx * s, .8))
        for (const s of [-hw, hw]) {
          const px = x - dz * s, pz = z + dx * s
          if (clear) { site.bar(px, 0, pz, px, 12.3, pz, .32, C.steel); site.post(px, pz, .22, 0, 12); site.box(px, 0, pz, .9, .4, .9, C.conc) } else site.bar(px, 5, pz, px, 12.3, pz, .28, C.steel)
          if (i < n) { const ex = px + dx * run.len / n, ez = pz + dz * run.len / n; for (const y of TIERS) site.bar(px, y - .2, pz, ex, y - .2, ez, .2, C.steel, { h: .34 }); if (i % 3 === 1) site.bar(px, TIERS[0], pz, ex, TIERS[2], ez, .13, C.steel) }
        }
        for (const y of TIERS) site.bar(x - dz * -hw, y - .2, z + dx * -hw, x - dz * hw, y - .2, z + dx * hw, .22, C.steel, { h: .36 })
        site.bar(x - dz * -hw, 12.2, z + dx * -hw, x - dz * hw, 12.2, z + dx * hw, .2, C.steel, { h: .3 })
        site.lamp(x - dz * (i % 2 ? 2.4 : -2.4), TIERS[0] - .55, z + dx * (i % 2 ? 2.4 : -2.4), 'sodium', 1)
        if (i % 2) { const e = i % 4 === 1 ? 1 : -1; site.bar(x - dz * e * .8, 12.6, z + dx * e * .8, x - dz * e * .8, 15.2, z + dx * e * .8, .06, C.steel); site.lamp(x - dz * e * .8, 15.2, z + dx * e * .8, 'cold', 1) }
        if (i % 5 === 3) site.steam(x - dz * 3.4, TIERS[1] + .4, z + dx * 3.4, .4, { rise: 1.2, size: .8 })
      }
    })
    // the pipes, tier by tier, round the corners; at both ends they turn down into the ground
    site.chunk(`rackpipes${ri}`)
    const dirs = runs.map(q => [(q.to[0] - q.from[0]) / q.len, (q.to[1] - q.from[1]) / q.len])
    TIERS.forEach((y, t) => {
      let o = -RW / 2 + .5
      while (o < RW / 2 - .45) {
        const rad = r() < .16 ? r.range(.32, .46) : r.range(.09, .26), off = o + rad; o += rad * 2 + r.range(.1, .32)
        if (off + rad > RW / 2 - .2 || r() < .06) continue
        const pts = path.map((q, i) => { const a = dirs[Math.max(0, i - 1)], b = dirs[Math.min(dirs.length - 1, i)], nx = i === 0 ? -b[1] : i === path.length - 1 ? -a[1] : -a[1] - b[1], nz = i === 0 ? b[0] : i === path.length - 1 ? a[0] : a[0] + b[0]; return [q[0] + nx * off, y + rad, q[1] + nz * off] })
        const d0 = dirs[0], d1 = dirs.at(-1), out = 1.2 + t * 1.5, pa = pts[0], pb = pts.at(-1)
        if (!from) pts.unshift([pa[0] - d0[0] * out, -.2, pa[2] - d0[1] * out], [pa[0] - d0[0] * out, y + rad, pa[2] - d0[1] * out])
        pts.push([pb[0] + d1[0] * out, y + rad, pb[2] + d1[1] * out], [pb[0] + d1[0] * out, -.2, pb[2] + d1[1] * out])
        const p = paints[r() * paints.length | 0]
        site.pipe(pts, rad, p, { seg: rad > .28 ? 10 : 7 })
        // (what is bolted to it on the way)
        for (const q of runs) for (let d = 6 + r() * 14; d < q.len - 5; d += r.range(16, 40)) { const i = runs.indexOf(q), x = q.from[0] + dirs[i][0] * d - dirs[i][1] * off, z = q.from[1] + dirs[i][1] * d + dirs[i][0] * off, ax = dirs[i][0] ? 'x' : 'z'; if (r() < .4 && rad > .12) site.valve(x, y + rad, z, rad, C.dark, ax); else site.flange(x, y + rad, z, rad, p, ax) }
      }
    })
    // the walkway over it all
    runs.forEach((run, k) => {
      const [ax, az] = run.from, [bx, bz] = run.to, dx = Math.sign(Math.round(bx - ax)), dz = Math.sign(Math.round(bz - az)), first = k === 0, last = k === runs.length - 1, h = .75
      const more = (end, on) => on ? 9 : end ? 0 : h, a = first ? (towers.includes(0) ? 9 : from ? -h : 0) : h, b = more(last, last && towers.includes(1))
      const p0 = [ax - dx * a, az - dz * a], p1 = [bx + dx * b, bz + dz * b], x0 = Math.min(p0[0], p1[0]) - (dx ? 0 : h), x1 = Math.max(p0[0], p1[0]) + (dx ? 0 : h), z0 = Math.min(p0[1], p1[1]) - (dz ? 0 : h), z1 = Math.max(p0[1], p1[1]) + (dz ? 0 : h)
      const gaps = { n: [], s: [], e: [], w: [] }, L = WALK
      // (open where the next run goes on, where the one before came from, where a bridge or a stair tower comes in)
      const open = (x, z, m = h) => { if (dx) { if (Math.abs(z - z0) < .3 || z < z0) gaps.n.push([x - m, x + m]); else gaps.s.push([x - m, x + m]) } else if (x <= x0 + .3) gaps.w.push([z - m, z + m]); else gaps.e.push([z - m, z + m]) }
      if (!last) { const q = runs[k + 1]; open(bx + Math.sign(q.to[0] - bx) * h, bz + Math.sign(q.to[1] - bz) * h) }
      if (!first) { const q = runs[k - 1]; open(ax - Math.sign(ax - q.from[0]) * h, az - Math.sign(az - q.from[1]) * h) }
      for (const d of doors) if (d.x > x0 - .4 && d.x < x1 + .4 && d.z > z0 - .4 && d.z < z1 + .4) open(d.x, d.z)
      for (const [on, P, s] of [[first && towers.includes(0), p0, 1], [last && towers.includes(1), p1, -1]]) if (on) {
        // (the tower stands on beyond the end: its landing beside the walkway's last piece)
        const ux = dx * s, uz = dz * s // the way back in along the run
        site.chunk(`racktower${ri}.${s}`)
        const along = -3.075 + .725, side = 2.1, tx = P[0] - ux * -along + 0, tz = P[1] - uz * -along + 0
        // (turned so that the tower's -z looks back in along the run; its open side is then -x or +x)
        const q = uz === -1 ? 0 : ux === -1 ? 1 : uz === 1 ? 2 : 3
        const px = q % 2 ? 0 : side, pz = q % 2 ? side : 0, sx = q === 0 || q === 3 ? 1 : 1
        const localX = q === 0 ? px : q === 2 ? -px : q === 1 ? -pz : pz
        const opens = localX > 0 ? 'w' : 'e'
        site.at(tx + px * sx, 0, tz + pz, q, () => stairTower(site, [LEVELS[0], WALK], opens))
        // (its lower landing leads nowhere but up)
        open(P[0] + ux * .725 + (dx ? 0 : .75), P[1] + uz * .725 + (dz ? 0 : .75), .725)
        for (let d = 2; d < 9; d += 6) for (const e of [-h, h]) site.bar(P[0] + ux * d - uz * e, 0, P[1] + uz * d + ux * e, P[0] + ux * d - uz * e, L - .2, P[1] + uz * d + ux * e, .2, C.steel)
      }
      site.chunk(`rackwalk${ri}.${k}`)
      const endOpen = (first && from) // (joined to another rack's walkway)
      site.floor(x0, z0, x1, z1, L, { rail: dx ? { n: gaps.n, s: gaps.s, ...(first && !endOpen ? { [dx > 0 ? 'w' : 'e']: true } : !first ? { [dx > 0 ? 'w' : 'e']: true } : {}), [dx > 0 ? 'e' : 'w']: true } : { e: gaps.e, w: gaps.w, [dz > 0 ? 'n' : 's']: true, [dz > 0 ? 's' : 'n']: true } })
      if (first && from) doors.push({ x: ax + dx * h, z: az })
    })
  })
}

// ---------- the whole of it ----------
// steps: a generator, so the place can be built a piece a turn: it returns { site, ship, harbour, env parts }
export function* buildSteps() {
  const site = createSite(), r = rng(4242)
  // the units, each turned with its pipes to its rack
  const doors = []
  for (const [i, u] of UNITS.entries()) {
    const west = u.x < SP, north = u.z < 1553, q = north ? (west ? 1 : 3) : u.a ? 2 : 0, L = (north ? u.d : u.w) * S, D = (north ? u.w : u.d) * S
    const reach = (north ? Math.abs(SP - u.x) : 15) * S
    site.chunk(`unit${i}`).rust(u.old)
    site.at(X(u.x), 0, Z(u.z), q, () => unit(site, u.kind, { L, D, rnd: rng(u.seed * 31 + 7), reach, ok: (x, z) => !onRoad(x, z, .6) && !(Math.abs(x - X(SP)) < 5 && north), old: u.old }))
    // (where its bridge comes in to the walkway: the last deck laid whose end is there)
    if (!u.old) for (const d of site.decks) if (d.y === WALK && !d.r1) {
      const wx = X(SP), wz = Z(1672)
      if (north) { if (west ? Math.abs(d.x1 - wx + .65) < .2 : Math.abs(d.x0 - wx - .65) < .2) if (d.z1 - d.z0 < 1.5) { const p = { x: wx + (west ? -.75 : .75), z: (d.z0 + d.z1) / 2 }; if (!doors.some(o => o.x === p.x && o.z === p.z)) doors.push(p) } } else if ((u.a ? Math.abs(d.z0 - wz - .65) : Math.abs(d.z1 - wz + .65)) < .2 && d.x1 - d.x0 < 1.5) { const p = { x: (d.x0 + d.x1) / 2, z: wz + (u.a ? .75 : -.75) }; if (!doors.some(o => o.x === p.x && o.z === p.z)) doors.push(p) }
    }
    site.rust(false)
    yield 'unit'
  }
  // (the branch to the tank farm leaves the spine's walkway)
  doors.push({ x: X(SP) + .75, z: Z(1457.5) })
  racks(site, doors)
  yield 'racks'
  // the tanks in their bunds
  let n = 0
  for (const [bi, b] of BUNDS.entries()) {
    site.chunk(`bund${bi}`).rust(b.old)
    bund(site, R(b.rect), r)
    for (const t of TANKS) if (t.bund === bi) { n++; site.at(X(t.x), .05, Z(t.z), 0, () => tank(site, { r: t.r * S, h: t.h * S * (t.r < 4 ? .8 : 1), float: t.roof === 'float', a0: 1.2 + (n % 4) * .5, name: b.old || n % 3 ? '' : `T-${100 + n}` })) }
    site.rust(false)
    yield 'tanks'
  }
  spheres(site)
  // stacks, flares, masts, the cooling tower
  STACKS.forEach(([x, z, h], i) => { site.chunk(`stack${i}`); site.at(X(x), 0, Z(z), i % 2 ? 2 : 0, () => { chimney(site, h * S, 2.5 + h * .03, i % 2 === 0); site.steam(0, h * S + 1.5, 0, i < 2 ? 3 : 1.6, { rise: 4, size: 3.2 }) }) })
  FLARES.forEach(([x, z], i) => { site.chunk(`flare${i}`); site.at(X(x), 0, Z(z), i ? 2 : 0, () => flareTower(site)) })
  for (const [x, z] of MASTS) if (!inR(PARK, X(x), Z(z), 2)) { site.chunk('masts'); site.at(X(x), hill(X(x), Z(z)), Z(z), 0, () => mast(site)) }
  site.chunk('coolers'); for (const c of COOLERS) site.at(X(c.x), 0, Z(c.z), 0, () => cooler(site, c.w * S, c.d * S, 14))
  yield 'stacks'
  buildings(site)
  yield 'buildings'
  site.chunk('control'); site.at(CONTROL.x, 0, CONTROL.z, 0, () => controlHouse(site, rng(77)))
  yield 'control'
  terminal(site); gate(site); fence(site); roads(site); tracks(site)
  yield 'roads'
  const harbour = createSite()
  jetty(harbour); adopt(site, harbour)
  const ship = createSite()
  buildShip(ship)
  yield 'ship'
  workers(site)
  grow(site)
  return { site, harbour, ship }
}
export function buildPlan() { const it = buildSteps(); let s = it.next(); while (!s.done) s = it.next(); return s.value }

function bund(s, [x0, z0, x1, z1], r) {
  const h = 1.15, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, gravel = paint(0x7b776c, .05)
  s.box(cx, 0, cz, x1 - x0, .05, z1 - z0, gravel); s.floor(x0, z0, x1, z1, .05, { draw: false })
  for (const e of [z0, z1]) s.box(cx, 0, e, x1 - x0 + .4, h, .4, C.conc, { solid: true })
  for (const e of [x0, x1]) s.box(e, 0, cz, .4, h, z1 - z0, C.conc, { solid: true })
  // steps over it, one on every side
  const step = (x, z, q) => s.at(x, 0, z, q, () => { s.stairs(0, -2.4, 0, -.7, 0, 1.3, 1.2); s.floor(-.6, -.7, .6, .7, 1.3, { rail: { e: true, w: true } }); s.stairs(0, 2.4, 0, .7, .05, 1.3, 1.2) })
  step(cx + 3, z0, 0); step(cx - 3, z1, 2); step(x0, cz + 2, 1); step(x1, cz - 2, 3)
  // the farm's own pipes, low on sleepers along one side
  for (let k = 0; k < 4; k++) s.pipe([[x0 + 1 + k * .5, 0, z1 - 1.2 - k * .5], [x0 + 1 + k * .5, .5, z1 - 1.2 - k * .5], [x1 - 1 - k * .5, .5, z1 - 1.2 - k * .5], [x1 - 1 - k * .5, 0, z1 - 1.2 - k * .5]], r.range(.12, .22), [C.alu, C.green, C.alu2, C.alu][k])
  for (let x = x0 + 4; x < x1 - 3; x += 5) s.box(x, 0, z1 - 1.95, .3, .32, 2.4, C.conc)
}
function spheres(s) {
  s.chunk('spheres')
  const zs = Z(SPHERES[0].z), y = 1.8 * S + 2 * SPHERES[0].r * S
  for (const p of SPHERES) {
    const x = X(p.x), rad = p.r * S, cy = y - rad
    s.lathe(x, cy, zs, Array.from({ length: 13 }, (_, i) => { const a = -Math.PI / 2 + i / 12 * Math.PI; return [rad * Math.cos(a), rad * Math.sin(a)] }), C.white, { seg: 32 }); s.post(x, zs, rad * .75, 5, y - 1.5)
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + .39, u = Math.cos(a) * rad * .96, w = Math.sin(a) * rad * .96; s.lathe(x + u, 0, zs + w, [[.36, 0], [.3, cy]], C.white, { seg: 8 }); s.post(x + u, zs + w, .36, 0, cy); const e = a + .785; s.bar(x + u, 1, zs + w, x + Math.cos(e) * rad * .96, cy - 2, zs + Math.sin(e) * rad * .96, .08, C.steel) }
    s.floor(x - 1.8, zs - 1.8, x + 1.8, zs + 1.8, y + .3, { rail: { n: true, s: true, e: [[zs - .65, zs + .65]], w: [[zs - .65, zs + .65]] } }); s.cyl(x, y + .3, zs, .35, 1, C.red, { seg: 10 }); s.lamp(x + 1.5, y + 3, zs + 1.5, 'cold', 1.6); s.bar(x + 1.7, y + .3, zs + 1.7, x + 1.7, y + 3, zs + 1.7, .06, C.steel); s.steam(x, y + 1.5, zs, .3, { rise: 1, size: .7 })
    s.pipe([[x, 1, zs], [x, 2, zs], [x, 2, zs + rad + 2], [x, 0, zs + rad + 2]], .3, C.green); s.lamp(x, 3.8, zs, 'green', 1.6)
  }
  for (let i = 0; i < SPHERES.length - 1; i++) catwalk(s, X(SPHERES[i].x) + 1.75, zs, X(SPHERES[i + 1].x) - 1.75, zs, y + .3)
  const x0 = X(SPHERES[0].x)
  s.at(x0 - 13.4, 0, zs + 3.075, 0, () => stairTower(s, [LEVELS[0], LEVELS[1], y + .3], 'e')); catwalk(s, x0 - 12.1, zs, x0 - 1.75, zs, y + .3)
  s.chunk('bullets'); for (const b of BULLETS) { const x = X(b.x), z = Z(b.z); s.vessel(x, 4.4, z, b.r * S, b.len * S, C.white); for (const e of [-9, 9]) s.box(x + e, 0, z, 1, 2, 5, C.conc); s.wall(x, z, b.len * S, b.r * 2 * S - 1, 0, 8); for (const e of [-8, 0, 8]) { s.lamp(x + e, 8.6, z, 'cold', 1); s.pipe([[x + e, 7.6, z], [x + e, 9, z], [x + e + 1.4, 9, z], [x + e + 1.4, 0, z]], .14, C.yellow) } }
}
function cooler(s, w, d, h) {
  s.box(0, 0, 0, w + 2, 1, d + 2, C.conc); s.box(0, 1, 0, w, h - 1, d, C.green2); s.wall(0, 0, w + 2, d + 2, 0, h - .1)
  for (let y = 1.6; y < h - 2; y += .7) for (const e of [-1, 1]) s.bar(-w / 2, y, e * (d / 2 + .15), w / 2, y, e * (d / 2 + .15), .5, C.conc2, { h: .07 })
  s.floor(-w / 2, -d / 2, w / 2, d / 2, h, { see: false, p: C.conc, thick: .3, rail: { n: true, s: true, e: true, w: [[-d / 2 + .1, -d / 2 + 1.5]] } })
  s.at(-w / 2 - 2.4, 0, -d / 2 + 3.85, 0, () => stairTower(s, [LEVELS[0], h], 'e')); s.floor(-w / 2 - 1.1, -d / 2 + .05, -w / 2 + .05, -d / 2 + 1.5, h)
  for (let k = 0; k < 4; k++) { const x = -w / 2 + (k + .5) * w / 4, q = d * .33; s.lathe(x, h, 0, [[q * 1.12, 0], [q * .96, 1.6], [q * 1.05, 3.4], [q * .98, 3.4], [q * .9, 1.6], [q * 1.05, 0]], C.white, { seg: 28 }); s.post(x, 0, q * 1.1, h, h + 3.4); s.fan(x, h + 1.7, 0, q * .86); s.steam(x, h + 3.8, 0, 2.6, { rise: 3, size: 4.4 }); s.lamp(x + w / 8, h + 2.8, d / 2 - .4, 'cold', 1.6) }
  for (const e of [-1, 1]) for (let k = -1; k < 2; k++) s.lamp(k * w * .3, 5, e * (d / 2 + 2.2), 'green', 1.6)
}
const WALLS = { office: 0xe4e1d8, canteen: 0xb98a5a, hall: 0xb7bdbf, workshop: 0xa9aeb0, fire: 0xd8d6d0, lab: 0xe6e5e0, substation: 0xb0ab9d, hut: 0x98a8b2 }
function buildings(s) {
  BUILDINGS.forEach((b, i) => {
    if (b.kind === 'control') return
    s.chunk(`house${i}`)
    s.at(X(b.x), 0, Z(b.z), Math.round((b.a ?? 0) / (Math.PI / 2)) % 4, () => {
      const w = b.w * S, d = b.d * S * .92, big = b.kind === 'hall' || b.kind === 'workshop' || b.kind === 'fire', h = big ? 9 : b.h > 6 ? 8 : 4.4, wall = paint(WALLS[b.kind], .15)
      s.box(0, 0, 0, w + .8, .15, d + .8, C.conc); s.box(0, .15, 0, w, h, d, wall); s.wall(0, 0, w, d, 0, h + 3)
      if (big) for (const e of [-1, 1]) { for (let x = -w / 2 + .7; x < w / 2; x += 1.1) s.box(x, .3, e * (d / 2 + .04), .12, h - .5, .08, C.alu2, { fine: true }); s.bar(-w / 2 - .4, h + 1.1, e * d * .26, w / 2 + .4, h + 1.1, e * d * .26, d * .53, C.dark, { h: .2 }) } else { for (const e of [-1, 1]) { s.box(0, h + .15, e * (d / 2 - .15), w, .5, .3, wall); s.box(e * (w / 2 - .15), h + .15, 0, .3, .5, d, wall) } s.box(-w * .2, h + .15, 0, 3, 1.6, 2.2, C.alu2); s.fan(-w * .2, h + 1.85, 0, .8) }
      const floors = big ? 1 : h > 6 ? 2 : 1
      for (let f = 0; f < floors; f++) for (let x = -w / 2 + 1.8; x < w / 2 - 1.4; x += 2.7) for (const e of [-1, 1]) if (!(e > 0 && Math.abs(x - w / 2 + 3) < 2)) s.box(x, (big ? h - 1.9 : 1.4) + f * 3.7, e * (d / 2 + .02), 1.7, big ? .9 : 1.4, .06, (x * 3 + f * 7 + i * 5 + e) % 4 > 1.4 ? C.window : C.black)
      if (big) { const c = b.kind === 'fire' ? C.red : b.kind === 'workshop' ? paint(0xd6802a, .3) : C.alu2, m = b.kind === 'fire' ? 3 : 2; for (let k = 0; k < m; k++) { const x = -w / 2 + (k + .5) * w / m; s.box(x, .15, d / 2 + .05, 5.4, 5.4, .1, c); for (let y = .9; y < 5.4; y += .7) s.box(x, y, d / 2 + .11, 5.4, .06, .04, C.dark, { fine: true }); s.box(x, 5.9, d / 2 + .5, .6, .14, .9, C.dark); s.lamp(x, 5.8, d / 2 + .9, 'sodium', 2) } }
      s.box(w / 2 - 3, .15, d / 2 + .04, 1.3, 2.3, .08, paint(0x3b4f63, .4)); s.box(w / 2 - 3, 2.9, d / 2 + .9, 2.8, .14, 1.8, C.steel); s.lamp(w / 2 - 3, 2.8, d / 2 + 1, 'warm', 1.3)
      if (b.kind === 'fire') { s.box(w / 2 - 3.4, 0, -d / 2 + 3.4, 5.6, 21, 5.6, wall); s.box(w / 2 - 3.4, 21, -d / 2 + 3.4, 6, .8, 6, C.red) ; s.lamp(w / 2 - 3.4, 22.6, -d / 2 + 3.4, 'red', 1.2) }
      if (b.kind === 'substation') for (let k = 0; k < 2; k++) { const x = -4 + k * 7; s.box(x, 0, d / 2 + 3.4, 3.6, 2.8, 2.4, C.green2, { solid: true }); for (let q = 0; q < 6; q++) s.box(x - 1.5 + q * .6, .4, d / 2 + 4.8, .1, 2, .5, C.green2); for (let q = 0; q < 3; q++) s.lathe(x - 1 + q, 2.8, d / 2 + 3.4, [[.16, 0], [.26, .1], [.16, .2], [.26, .3], [.16, .4], [.26, .5], [.1, .6], [.1, 1.4]], C.cream, { seg: 8 }) }
      for (const e of [-1, 1]) s.lamp(e * (w / 2 + .5), h - .6, 0, 'sodium', 1.4)
      if (b.name) s.sign(b.name, big ? 0 : -w * .12, h - .75, d / 2 + .14, Math.min(w * .6, b.name.length * .62), .82, 0, { bg: '#1f7a46', fg: '#ffffff', glow: .55 })
    })
  })
}
function terminal(s) {
  const [x0, z0, x1, z1] = R(CANOPY), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, h = 7.4
  s.chunk('terminal')
  s.box(cx, h, cz, x1 - x0, .9, z1 - z0, C.white); s.box(cx, h - .12, cz, x1 - x0 - 1, .12, z1 - z0 - 1, C.alu2)
  for (const e of [x0, x1]) { s.box(e, h, cz, .2, .95, z1 - z0 + .2, C.naste); s.sign('NÄSTE  ·  LASTNING', e + Math.sign(e - cx) * .14, h + .48, cz, 26, .85, e > cx ? Math.PI / 2 : -Math.PI / 2, { bg: '#1f7a46', fg: '#ffffff', glow: .8 }) }
  for (const e of [z0, z1]) s.box(cx, h, e, x1 - x0 + .2, .95, .2, C.naste)
  BAYS.forEach((b, i) => {
    // an island on each lane's north side: its columns, loading arms, a meter stand and bollards
    const z = Z(b) - 5.2, x = X(BAY_X)
    s.box(cx, 0, z, 34, .22, 2.6, C.conc); s.floor(cx - 17, z - 1.3, cx + 17, z + 1.3, .22, { draw: false })
    for (const e of [-14, 0, 14]) { s.bar(cx + e, 0, z, cx + e, h, z, .5, C.steel); s.post(cx + e, z, .34, 0, h) }
    for (const e of [-6, 5]) { s.pipe([[x + e, 0, z + .6], [x + e, 5.4, z + .6], [x + e, 5.4, z + 3.4], [x + e, 4.4, z + 4.6]], .16, C.yellow); s.valve(x + e, 1.3, z + .6, .17, C.dark, 'y'); s.post(x + e, z + .6, .2, 0, 3); s.box(x + e + 1.4, .22, z, .9, 1.7, .6, C.naste, { solid: true }); s.box(x + e + 1.4, 1.3, z + .31, .6, .34, .02, C.cool, { fine: true }) }
    for (const e of [-16.6, 16.6]) for (const q of [-1, 1]) { s.lathe(cx + e, 0, z + q * 1, [[.12, 0], [.12, 1], [0, 1.08]], C.yellow, { seg: 8 }); s.post(cx + e, z + q, .13, 0, 1) }
    for (let e = -24; e <= 24; e += 12) { s.box(cx + e, h - .2, Z(b), 1.6, .1, .5, C.cool); s.lamp(cx + e, h - .5, Z(b), 'cold', 1.7, { body: false }) }
    s.sign(String(i + 1), x0 - .3, 6.2, Z(b), 1.3, 1.3, -Math.PI / 2, { bg: '#ffd23a', fg: '#16221d', glow: .8 })
  })
  s.box(cx, 0, z1 + 1.2, 34, .22, 2.4, C.conc); for (const e of [-14, 0, 14]) { s.bar(cx + e, 0, z1 - .6, cx + e, h, z1 - .6, .5, C.steel); s.post(cx + e, z1 - .6, .34, 0, h) }
  // the truck park: its lamps on tall posts down the middle
  s.chunk('park')
  for (let x = PARK[0] + 4; x < PARK[2]; x += 15) for (const z of [31, 83, 132]) { s.lathe(x, 0, z, [[.18, 0], [.1, 11]], C.alu2, { seg: 8 }); s.post(x, z, .24, 0, 8); s.bar(x - 1.4, 11, z, x + 1.4, 11, z, .12, C.alu2); for (const e of [-1.4, 1.4]) s.lamp(x + e, 10.9, z, 'sodium', 3.4) }
  s.sign('NÄSTE  ·  LASTBILSPARKERING', PARK[0] + 13, 5.2, PARK[1] + 1, 11, 1.2, Math.PI, { bg: '#1f7a46', fg: '#ffffff', glow: .8, double: true }); for (const e of [8, 18]) { s.bar(PARK[0] + e, 0, PARK[1] + 1.1, PARK[0] + e, 5.8, PARK[1] + 1.1, .14, C.steel); s.post(PARK[0] + e, PARK[1] + 1.1, .16, 0, 4) }
}
// the lanes' barriers, where a truck waits for them ({ x, z, hinge: which way the arm reaches })
export const BARS = [{ x: GATE_AT.x + 9, z: GATE_AT.z + GATE_AT.lane, side: -1 }, { x: X(GATE.bar.out) - 3, z: GATE_AT.z - GATE_AT.lane, side: 1 }]
function gate(s) {
  const { x, z, z0, z1 } = GATE_AT, gx = X(GUARD.x)
  s.chunk('gate')
  s.box(gx - 2, 0, z, 26, .2, 6, C.conc); s.floor(gx - 15, z - 3, gx + 11, z + 3, .2, { draw: false })
  s.box(gx, .2, z, 9, 3.1, 4.4, C.cream); s.box(gx, 1.3, z, 9.1, 1.2, 4.5, C.window); for (let e = -4.5; e <= 4.5; e += 1.5) s.box(gx + e, 1.2, z, .1, 1.4, 4.6, C.dark); s.box(gx, 3.3, z, 10, .3, 5.4, C.naste); s.wall(gx, z, 9, 4.4, 0, 4)
  // the canopy over both lanes with the name on it
  const h = 7.6, d = z1 - z0 - 6; s.box(gx - 2, h, z, 14, .9, d, C.white); for (const e of [-9.05, 5.05]) s.sign('NÄSTE  SKÖLDVIK', gx + e, h + .45, z, 22, .85, e < 0 ? -Math.PI / 2 : Math.PI / 2, { bg: '#1f7a46', fg: '#ffffff', glow: 1 })
  for (const e of [-7.5, 3.5]) for (const q of [-d / 2 + 1, d / 2 - 1, -2.6, 2.6]) { s.bar(gx + e, 0, z + q, gx + e, h, z + q, .4, C.steel); s.post(gx + e, z + q, .28, 0, h) }
  for (const q of [-1, 1]) for (const e of [-6, 0, 3]) { s.box(gx + e, h - .1, z + q * GATE_AT.lane, 1.6, .1, .5, C.cool); s.lamp(gx + e, h - .4, z + q * GATE_AT.lane, 'cold', 1.8, { body: false }) }
  for (const b of BARS) { s.box(b.x, 0, b.z + b.side * -5.2 * -1, .7, 1.2, .7, C.yellow, { solid: true }); }
  s.sign('STOPP\nVISA PASSERKORT', x + 7.6, 2.3, z1 - 3.5, 2.4, 1.2, -Math.PI / 2, { bg: '#b8291f', fg: '#ffffff', glow: .6 }); s.bar(x + 7.7, 0, z1 - 3.5, x + 7.7, 2.9, z1 - 3.5, .1, C.steel)
  s.spot('exit', x - 2, 0, z + 17, 'Gå ut till Sköldvik', 6)
}
const MESH = paint(0x8c9498, .5)
function fence(s) {
  s.chunk('fence')
  const h = 3, gaps = [[X(977), Z(1545.5), 9]]
  for (const [a, b] of fenceRuns()) {
    const ax = X(a[0]), az = Z(a[1]), bx = X(b[0]), bz = Z(b[1]), l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l
    // (the way out on the jetty)
    let pieces = [[0, l]]
    for (const [gx, gz, w] of gaps) { const t = (gx - ax) * ux + (gz - az) * uz, d = Math.hypot(gx - ax - ux * t, gz - az - uz * t); if (t > 0 && t < l && d < 3) pieces = [[0, t - w / 2], [t + w / 2, l]] }
    for (const [p, q] of pieces) {
      const x0 = ax + ux * p, z0 = az + uz * p, x1 = ax + ux * q, z1 = az + uz * q, m = q - p, n = Math.max(1, Math.round(m / 3.2)), g = s.chunks.get('fence').grate
      if (m < .5) continue
      s.line(x0, z0, x1, z1, -3, 8, .12)
      for (const sd of [1, -1]) { const v = (x, y, z) => g.v(x, y, z, -uz * sd, 0, ux * sd, MESH), A = v(x0, .05, z0), B = v(x1, .05, z1), E = v(x1, h - .3, z1), F = v(x0, h - .3, z0); g.q(A, B, E, F) }
      for (let k = 0; k <= n; k++) { const x = x0 + ux * m * k / n, z = z0 + uz * m * k / n; s.bar(x, -.5, z, x, h - .3, z, .08, C.steel); s.bar(x, h - .3, z, x - uz * -.35, h + .15, z + ux * -.35, .05, C.steel, { fine: true }) }
      for (const [y, o] of [[h - .3, 0], [h - .1, .16], [h + .12, .34], [.1, 0]]) s.bar(x0 + uz * o, y, z0 - ux * o, x1 + uz * o, y, z1 - ux * o, .035, C.steel)
    }
  }
}
const LINE = paint(0xd8d4c4, .1), YEL = paint(0xd8a92a, .1)
function roads(s) {
  s.chunk('marks')
  const flat = (x0, z0, x1, z1, p) => { const b = s.chunks.get('marks').main, v = (x, z) => b.v(x, .035, z, 0, 1, 0, p); b.q(v(x0, z1), v(x1, z1), v(x1, z0), v(x0, z0)) }
  for (const [i, { pts: [a, b], w, old }] of ROADS.entries()) {
    if (old) continue
    const x0 = X(a[0]), z0 = Z(a[1]), x1 = X(b[0]), z1 = Z(b[1]), l = Math.hypot(x1 - x0, z1 - z0), dx = Math.abs(x1 - x0) > 1, hw = w * S / 2 - .6
    for (let d = 3; d < l - 3; d += 7) { const x = dx ? x0 + d : x0, z = dx ? z0 : z0 + Math.sign(z1 - z0) * d; if (dx) flat(x, z - .09, x + 3, z + .09, LINE); else flat(x - .09, z - 1.5, x + .09, z + 1.5, LINE) }
    // (the edges, but where another road joins)
    for (const e of [-hw, hw]) for (let d = 0; d < l; d += 3) { const x = dx ? x0 + d : x0 + e, z = dx ? z0 + e : z0 + Math.sign(z1 - z0) * d; if (ROAD_RECTS.some((q, j) => j !== i && inR(q, x, z, .5)) || inR(PARK, x, z, 1) || inR(R(TERMINAL.rect), x, z, 1)) continue; if (dx) flat(x, z - .07, x + 3, z + .07, LINE); else flat(x - .07, z - 1.5, x + .07, z + 1.5, LINE) }
  }
  for (const p of LOTS) for (const e of [-2.8, 2.8]) flat(p.x + e - .07, p.z0, p.x + e + .07, p.z1, YEL)
  for (const b of BAYS) for (const e of [-3.2, 3.2]) flat(X(CANOPY[0]) - 6, Z(b) + e - .07, X(CANOPY[2]) + 6, Z(b) + e + .07, YEL)
}
// silver pipes low over the grass on concrete sleepers, from the racks out to the tanks and the harbour
function tracks(s) {
  const r = rng(8)
  const lines = [[[X(884), Z(1510)], [X(884), Z(1531)], [X(930), Z(1531)]], [[X(900), Z(1712)], [X(928), Z(1650)]], [[X(766), Z(1455)], [X(782), Z(1455)], [X(782), Z(1484)], [X(766), Z(1484)]], [[X(905), Z(1599)], [X(905), Z(1616)], [X(921), Z(1616)]]]
  lines.forEach((L, i) => {
    s.chunk(`track${i}`)
    if (i === 1) L = [L[0], [L[1][0], L[0][1]], L[1]]
    for (let k = 0; k < 3; k++) { const o = k * .62; const P = L.map(([x, z], j) => { const a = L[Math.max(0, j - 1)], b = L[Math.min(L.length - 1, j + 1)], ex = Math.sign(Math.round(b[0] - x) || Math.round(x - a[0])), ez = Math.sign(Math.round(b[1] - z) || Math.round(z - a[1])); return [x + o * (ez || 1), 0, z - o * (ex || 1)] })
      const pts = [], up = (x, z) => Math.max(hill(x, z), 0) + .75
      for (let j = 0; j < P.length - 1; j++) { const a = P[j], b = P[j + 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 6); for (let q = j ? 1 : 0; q <= n; q++) { const x = a[0] + (b[0] - a[0]) * q / n, z = a[2] + (b[2] - a[2]) * q / n; pts.push([x, up(x, z), z]); if (k === 1 && q < n) s.box(x, up(x, z) - 1.1, z, 1.9, .92, 1.9 * .2, C.conc) } }
      pts.unshift([pts[0][0], pts[0][1] - 1.2, pts[0][2]]); pts.push([pts.at(-1)[0], pts.at(-1)[1] - 1.2, pts.at(-1)[2]])
      s.pipe(pts, r.range(.16, .28), C.alu) }
  })
}
// the way out: a sloping trestle from the site, then the jetty beside the ship, its loading arms and dolphins
function jetty(s) {
  const y = DECK, deck = (x0, z0, x1, z1) => s.floor(x0, z0, x1, z1, y, { see: false, p: C.conc, thick: .7 })
  s.chunk('jetty')
  deck(-50, -4, 34, 4); deck(34, -13, 82, 5)
  for (const [x0, z0, x1, z1] of [[-50, -3.95, 34, -3.95], [-46, 3.95, 34, 3.95], [34, -12.95, 82, -12.95], [34, 4.95, 82, 4.95], [34, -12.95, 34, -4], [34, 4, 34, 4.95], [82, -12.95, 82, 4.95]]) s.rail(x0, z0, x1, z1, y)
  for (let x = -46; x < 82; x += 8) for (const z of x < 34 ? [-3, 3] : [-11, -4, 3.4]) s.lathe(x, -34, z, [[.5, 0], [.5, 34 + y - .6]], C.conc2, { seg: 10 })
  for (const [z, r, p] of [[-3.1, .36, C.alu], [-2.2, .36, C.green], [-1.4, .26, C.alu], [-.8, .2, C.yellow]]) { s.pipe([[-50, y + .75, z], [50, y + .75, z]], r, p); s.line(-50, z, 34, z, y, y + 1.1, .3) }
  for (let x = -48; x < 34; x += 5) s.box(x, y, -2, .3, .42, 3, C.steel)
  for (let x = -44; x < 80; x += 12) { const z = x < 34 ? 3.8 : -12.6; s.bar(x, y, z, x, y + 5.6, z, .1, C.steel); s.lamp(x, y + 5.6, z * .92, 'sodium', 2) }
  // the loading arms reaching over to her manifold
  for (let k = 0; k < 4; k++) { const x = 52 + k * 4; s.lathe(x, y, 1, [[.9, 0], [.9, .3], [.42, .3], [.42, 9]], C.white, { seg: 14, sharp: true }); s.post(x, 1, .5, y, y + 9); s.pipe([[x, y + 9, 1], [x, y + 18, 6.4], [x, y + 13, 9.2], [x, y + 9.4, 9.6]], .26, k % 2 ? C.yellow : C.green); s.pipe([[x + .5, y + 9, 1], [x + .5, y + 17, 5.8]], .1, C.steel); s.box(x, y + 7.4, -1.2, 1.6, 2.2, 1.6, C.conc2); s.valve(x, y + 1.6, -.6, .3, C.dark, 'z'); s.pipe([[x, y + .75, -2.2 + k * .3], [x, y + 1.6, -1.6], [x, y + 1.6, 1]], .26, C.green) }
  // its control hut, fire monitors on towers, and the gangway tower
  s.box(74, y, -9, 9, 3.4, 5, C.cream, { solid: true }); s.box(74, y + 1.2, -9, 9.1, 1.2, 5.1, C.window); s.box(74, y + 3.4, -9, 10, .25, 6, C.naste); s.sign('KAJ 1  ·  EAGLE S', 74, y + 3, -6.44, 5, .6, 0, { bg: '#1f7a46', fg: '#ffffff', glow: .7 })
  s.at(42, y, -7.5, 0, () => { stairTower(s, [6, 12], 'e'); s.floor(1.35, -3.8, 6.5, .5, 12, { rail: { n: true, e: true, s: true, w: [[-3.75, -2.3]] } }); s.floor(1.35, -3.8, 6.5, .5, 6, { rail: { n: true, e: true, s: true, w: [[-3.75, -2.3]] } }); for (const [x, z] of [[1.6, .3], [6.3, .3], [6.3, -3.6]]) s.bar(x, 0, z, x, 12, z, .3, C.steel); s.lathe(5.2, 12, -2.6, [[.3, 0], [.2, 1.3], [.45, 1.5], [0, 1.9]], C.red, { seg: 10 }); s.bar(5.2, 13.5, -2.6, 6.6, 14.3, -.6, .25, C.red); s.lamp(3, 15, -3.7, 'cold', 3); s.bar(3, 12, -3.75, 3, 15, -3.75, .1, C.steel) })
  // dolphins with their fenders, their catwalks, and the mooring lines out to her
  const bow = SHIP_AT.x - SHIP.L / 2, stern = SHIP_AT.x + SHIP.L / 2
  for (const x of [-20, 6, 26, 90, 112, 136]) { const z = 4.2; if (x > 82 || x < -200) { s.box(x, y - 1.6, 1, 6, 2.2, 6, C.conc); for (const e of [-2, 2]) s.lathe(x + e, -34, 1, [[.7, 0], [.7, 28]], C.conc2, { seg: 10 }); s.box(x, y + .6, -1, .7, .8, .7, C.yellow) } s.box(x, SEA + 1, z + 1, 3, 7, .9, C.black) }
  s.floor(82, -.6, 139, .6, y + .02, { rail: { n: true, s: true, e: true } })
  s.wall(82, 0, .3, 1.6, y, y + 2) // (its gate is shut)
  const line = (x0, y0, z0, x1, y1, z1) => { const n = 8; for (let k = 0; k < n; k++) { const f = t => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 1.6, z0 + (z1 - z0) * t]; s.bar(...f(k / n), ...f((k + 1) / n), .11, C.cream) } }
  const top = SEA + SHIP.D
  line(bow + 9, top + 2, SHIP_AT.z - 8, -40, y + .6, 3.4); line(bow + 16, top + 2, SHIP_AT.z - 12, -12, y + .6, 3.4); line(stern - 5, top, SHIP_AT.z - 13, 136, y + 1, 1); line(stern - 9, top, SHIP_AT.z - 14, 112, y + 1, 1); line(bow + 22, top + 2, SHIP_AT.z - 14.6, 30, y + .6, 3.4)
  s.spot('ship', 46, y, 2.4, 'Titta på Eagle S', 7)
}
// what is walked on and bumped into on the jetty, in the site's own coordinates; and the trestle down to it
function adopt(s, j) {
  const at = (x, z) => fromHarbour(x, z)
  for (const d of j.decks) { const z = (d.z0 + d.z1) / 2, [ax, az] = at(d.x0, z), [bx, bz] = at(d.x1, z); s.ramps.push({ x0: ax, z0: az, x1: bx, z1: bz, w: d.z1 - d.z0, y0: d.y, y1: d.y }) }
  for (const r of j.ramps) { const [ax, az] = at(r.x0, r.z0), [bx, bz] = at(r.x1, r.z1); s.ramps.push({ ...r, x0: ax, z0: az, x1: bx, z1: bz }) }
  for (const o of j.solids) {
    if (o.ax !== undefined) { const [ax, az] = at(o.ax, o.az), [bx, bz] = at(o.bx, o.bz); s.solids.push({ ...o, ax, az, bx, bz }) } else if (o.r) { const [x, z] = at(o.x, o.z); s.solids.push({ ...o, x, z }) } else {
      const long = o.hw > o.hd, r = Math.min(o.hw, o.hd), l = Math.max(o.hw, o.hd) - r, [ax, az] = at(o.x - (long ? l : 0), o.z - (long ? 0 : l)), [bx, bz] = at(o.x + (long ? l : 0) + .001, o.z + (long ? 0 : l) + .001)
      s.solids.push({ ax, az, bx, bz, r, y0: o.y0, y1: o.y1 })
    }
  }
  for (const p of j.spots) { const [x, z] = at(p.x, p.z); s.spots.push({ ...p, x, z }) }
  const [ex, ez] = at(-48, 0), sx = X(973), sz = Z(1545.5), l = Math.hypot(ex - sx, ez - sz), ux = (ex - sx) / l, uz = (ez - sz) / l
  s.chunk('trestle')
  s.ramps.push({ x0: sx, z0: sz, x1: ex, z1: ez, w: 7.4, y0: 0, y1: DECK })
  s.bar(sx, -.3, sz, ex + ux * 2, DECK - .35, ez + uz * 2, 7.4, C.conc, { h: .6 })
  for (const e of [-3.6, 3.6]) s.rail(sx + ux * 8 - uz * e, sz + uz * 8 + ux * e, ex - ux * 2 - uz * e, ez - uz * 2 + ux * e, DECK * 8 / l, DECK * (1 - 2 / l))
  for (let d = 10; d < l; d += 9) for (const e of [-3, 3]) { const x = sx + ux * d - uz * e, z = sz + uz * d + ux * e; s.bar(x, -30, z, x, DECK * d / l - .5, z, .7, C.conc2); if (e > 0) { s.bar(x, DECK * d / l, z, x, DECK * d / l + 5, z, .1, C.steel); s.lamp(x, DECK * d / l + 5, z, 'sodium', 1.8) } }
}
// the night shift: few, and in no hurry
function workers(s) {
  for (const [x, z, a, pose] of [[-196, 78, .4, 'stand'], [-198, 79.5, 2, 'stand'], [-60, 34, 3, 'work'], [-66, 66, 0, 'work'], [58, 63, 1, 'stand'], [-104, -140, -1.5, 'work'], [205, -20, 1.6, 'stand'], [-96, 190, 2, 'work'], [-206, 1, 1.57, 'stand']]) s.person(x, inside(x, z) ? hill(x, z) : 0, z, a, pose)
}

// ---------- what grows ----------
// The woods on the site's hills, as thick as the map's, and the abandoned corner taken back by the forest: birches up through
// the pads, ivy up the columns, ferns, grass and fireweed between
const GREEN_ROOM = (x, z, r) => pave(x, z) > .6 + r * .5
export const wooded = (x, z) => !inOld(mapX(x), mapZ(z)) && hillAt(mapX(x), mapZ(z)) > .5 && noise(mapX(x), mapZ(z), 17, 12) > .3 && flatK(x, z) > .6
const nearRack = (x, z) => RACK_PATHS.some(({ path }) => path.some((p, i) => { const q = path[i + 1]; if (!q) return false; const lx = q[0] - p[0], lz = q[1] - p[1], t = clamp(((x - p[0]) * lx + (z - p[1]) * lz) / (lx * lx + lz * lz), 0, 1); return Math.hypot(x - p[0] - lx * t, z - p[1] - lz * t) < 5.4 }))
function grow(s) {
  const r = rng(2026)
  // (what stands or is laid out there, a cell a metre and a half: nothing grows through it)
  const taken = new Set(), K = (x, z) => Math.floor(x / 1.5) * 4096 + Math.floor(z / 1.5), mark = (x0, x1, z0, z1) => { for (let x = x0; x <= x1 + 1.5; x += 1.5) for (let z = z0; z <= z1 + 1.5; z += 1.5) taken.add(K(Math.min(x, x1), Math.min(z, z1))) }
  for (const o of s.solids) if (o.y0 < 2 && o.ax === undefined) { const w = o.r ?? o.hw, d = o.r ?? o.hd; mark(o.x - w - .4, o.x + w + .4, o.z - d - .4, o.z + d + .4) }
  for (const t of s.ramps) if (Math.min(t.y0, t.y1) < 3) mark(Math.min(t.x0, t.x1) - 1, Math.max(t.x0, t.x1) + 1, Math.min(t.z0, t.z1) - 1, Math.max(t.z0, t.z1) + 1)
  for (const d of s.decks) if (d.y > .5 && !d.r1 && d.x1 - d.x0 < 3 || d.y > .5 && !d.r1 && d.z1 - d.z0 < 3) mark(d.x0, d.x1, d.z0, d.z1)
  const free = (x, z) => !taken.has(K(x, z))
  for (let x = BOX.x0; x < BOX.x1; x += 3.4) for (let z = BOX.z0; z < BOX.z1; z += 3.4) {
    const px = x + r() * 3.2, pz = z + r() * 3.2, a = r(), b = r()
    if (!inside(px, pz) || inOld(mapX(px), mapZ(pz), 1)) continue
    if (wooded(px, pz) && GREEN_ROOM(px, pz, 2) && free(px, pz) && !nearRack(px, pz)) {
      if (a < .72) { const kind = noise(mapX(px), mapZ(pz), 9, 21) > .56 ? 'birch' : b < .22 ? 'pine' : 'spruce', big = r.range(.75, 1.35); s.plant(kind, px, hill(px, pz) - .1, pz, big); s.solids.push({ x: px, z: pz, r: .16 * big, y0: -2, y1: 30 }) } else if (a < .9) s.plant(b < .5 ? 'fern' : 'bush', px, hill(px, pz), pz, r.range(.6, 1.2))
    } else if (pave(px, pz) > 1 && free(px, pz) && !nearRack(px, pz)) {
      if (a < .03) { s.plant('birch', px, hill(px, pz) - .1, pz, r.range(.5, .9)); s.solids.push({ x: px, z: pz, r: .12, y0: -2, y1: 30 }) } else if (a < .09) s.plant('bush', px, hill(px, pz), pz, r.range(.5, 1.1))
    }
  }
  // the grass, thick by the woods' edges, thin on the open lawns
  for (let x = BOX.x0; x < BOX.x1; x += 1.7) for (let z = BOX.z0; z < BOX.z1; z += 1.7) { const px = x + r() * 1.7, pz = z + r() * 1.7; if (r() < .25 + noise(mapX(px), mapZ(pz), 5, 33) && inside(px, pz) && !inOld(mapX(px), mapZ(pz), 1) && pave(px, pz) > .4 && free(px, pz)) s.plant('grass', px, hill(px, pz), pz, r.range(.5, 1.15)) }
  // the old corner
  const [x0, z0, x1, z1] = OLD_AT
  for (let x = x0; x < x1; x += 1.25) for (let z = z0; z < z1; z += 1.25) {
    const px = x + r() * 1.25, pz = z + r() * 1.25, a = r()
    if (!free(px, pz)) continue
    const wild = noise(mapX(px), mapZ(pz), 6, 8), y = Math.max(hill(px, pz), .06)
    if (a < .34 * (.35 + wild)) s.plant('grass', px, y, pz, r.range(.7, 1.6)); else if (a < .42) s.plant('fern', px, y, pz, r.range(.7, 1.5)); else if (a < .42 + .1 * wild) s.plant('fireweed', px, y, pz, r.range(.8, 1.3)); else if (a > .975) s.plant('bush', px, y, pz, r.range(.8, 1.7)); else if (a > .957 && wild > .4) { const big = r.range(.55, 1.15); s.plant('birch', px, y - .1, pz, big); s.solids.push({ x: px, z: pz, r: .14 * big, y0: -1, y1: 20 }) }
  }
  // ivy up everything round that has stood still long enough, and moss and seedlings on the floors it reaches
  for (const o of s.olds) { const top = Math.min(o.h * .8, 26), m = Math.round(o.r * top * 1.7); for (let k = 0; k < m; k++) { const a = r() * 6.283, u = r() ** 1.7, y = o.y + u * top, side = Math.sin(a * 2 + o.x) * .35 + .65; if (r() > side) continue; if (o.box) { const w = o.box[0] / 2 + .3, d = o.box[1] / 2 + .3, e = r() < .7, sg = r() < .5 ? -1 : 1, t = r.range(-1, 1); s.plant('ivy', o.x + (e ? t * w : sg * w), y, o.z + (e ? sg * d : t * d), r.range(.8, 1.7), { a: e ? (sg > 0 ? 0 : Math.PI) : sg * Math.PI / 2 }) } else s.plant('ivy', o.x + Math.cos(a) * (o.r + .06), y, o.z + Math.sin(a) * (o.r + .06), r.range(.7, 1.6), { a: Math.PI / 2 - a }) } }
  const posts = s.solids.filter(o => o.r && o.r < .3 && o.y0 === 0 && o.y1 > 6 && inR(OLD_AT, o.x, o.z))
  for (const o of posts) { const top = r.range(3, Math.min(o.y1, 15)); for (let y = .2; y < top; y += .45) for (const a of [r() * 6.28, r() * 6.28]) s.plant('ivy', o.x + Math.cos(a) * .24, y, o.z + Math.sin(a) * .24, r.range(.4, .95), { a: Math.PI / 2 - a }) }
  for (const d of s.decks) if (!d.r1 && d.y > 3 && d.x1 - d.x0 > 6 && d.z1 - d.z0 > 6 && inR(OLD_AT, (d.x0 + d.x1) / 2, (d.z0 + d.z1) / 2)) {
    for (let k = 0; k < 46 - d.y; k++) { const e = r() < .5, x = e ? r.range(d.x0, d.x1) : (r() < .5 ? d.x0 + .3 : d.x1 - .3), z = e ? (r() < .5 ? d.z0 + .3 : d.z1 - .3) : r.range(d.z0, d.z1); s.plant(r() < .7 ? 'grass' : 'fern', x, d.y, z, r.range(.4, .9)) }
    for (let k = 0; k < 40; k++) { const e = r() < .5, sg = r() < .5, x = e ? r.range(d.x0, d.x1) : sg ? d.x0 - .05 : d.x1 + .05, z = e ? (sg ? d.z0 - .05 : d.z1 + .05) : r.range(d.z0, d.z1); s.plant('hang', x, d.y, z, r.range(.8, 2.2), { a: e ? (sg ? Math.PI : 0) : sg ? -Math.PI / 2 : Math.PI / 2 }) }
  }
}
export { HOUSE, SHIP }

// which part of the plant one is in, for the sign on the screen
export function whereAt(x, z, y = 0) {
  if (Math.abs(x - CONTROL.x) < 16 && Math.abs(z - CONTROL.z) < 16) return y > 8 ? 'Kontrollrummet' : 'Kontrollbyggnaden'
  if (inR(OLD_AT, x, z, 2)) return 'Gamla delen'
  if (x > X(976)) return 'Kajen'
  if (inR(PARK, x, z)) return 'Lastbilsparkeringen'
  if (inR(R(TERMINAL.rect), x, z)) return 'Nästes lastning'
  if (y > WALK - 1 && nearRack(x, z)) return 'Rörbron'
  for (const f of FLARE_AT) if (Math.hypot(x - f.x, z - f.z) < 14) return 'Facklan'
  for (const u of UNITS) if (inR(R([u.x - u.w / 2, u.z - u.d / 2, u.x + u.w / 2, u.z + u.d / 2]), x, z, 2)) return { cdu: 'Råoljedestillationen', frame: 'Destillationen', fcc: 'Krackern', reformer: 'Reformeringen', hydro: 'Avsvavlingen', sulfur: 'Svavelverket' }[u.kind]
  for (const b of BUNDS) if (inR(R(b.rect), x, z)) return 'Cisternparken'
  return wooded(x, z) ? 'Skogsbacken' : 'Sköldviks raffinaderi'
}

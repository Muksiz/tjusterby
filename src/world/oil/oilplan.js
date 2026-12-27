// Sköldvik refinery from the inside: where everything stands. The layout is the map's own (refineryplan.js, and its green
// hills, refinerygreen.js), drawn S times bigger: 1 unit = 1 metre here, the site some 510 by 890 m. Origin in its middle,
// +x east, +z south, its level ground y = 0, the sea SEA below. Always night. No DOM, no three.js.
import {
  GATE, GUARD, ROADS, TERMINAL, BAYS, BAY_X, CANOPY, BUNDS, TANKS, SPHERES, BULLETS, UNITS, COOLERS, STACKS, FLARES,
  MASTS, VAPOUR, PUMPS, fenceRuns, rackRuns, NASTE_CSS
} from '../refineryplan.js'
import { rng } from '../geo.js'
import { createSite, PAINT as C, paint } from './oilkit.js'
import { unit, tank, chimney, flareTower, mast, catwalk, stairTower, LEVELS, WALK, FLARE_TOP } from './oilunits.js'
import { controlHouse, HOUSE } from './oilcontrol.js'
import { buildShip, SHIP } from './oilship.js'
import { avenues, grow, ruins } from './oilforest.js'
import { houses } from './oilhouses.js'
import { guards, quayhut, shedOf, sheds } from './oilsheds.js'
import { bridges, feeds, openings, rackDoors, twins } from './oillinks.js'
import { details } from './oildetail.js'
import { stands } from './oilstands.js'
import { quayPlant } from './oilquay.js'
import { bensaSite } from './oilbensa.js'
import { camSite } from './oilcams.js'
import { inCrude } from './oilcrude.js'
import { inRoom, safetySite } from './oilsafety.js'
import { KEYS_PATH, inOffice, keysSite } from './oilkeys.js'
import { HOLE, HOLE_PATH, STORE, STORY_RACK, inStore, shipLoad, storyOpenings, storySite } from './oilstory.js'
import { PIT, UNDER, cultSite } from './oilcult.js'
import { inSauna, isSaunaTank, sideOpenings, sideSite } from './oilside.js'
import {
  S, X, Z, R, inR, plotOf, SEA, PARK, LOTS, GATE_AT, CONTROL, HOUSES, OLD_AT, RACK_PATHS, ROAD_RECTS, TWINS, houseRect, inWild, inside, hill, lift, nearRack, onRoad, storyGround, storyIs, wooded,
} from './oilground.js'

export * from './oilground.js'
export const FLARE_AT = FLARES.map(([x, z]) => ({ x: X(x), y: FLARE_TOP + lift(X(x), Z(z)), z: Z(z) }))
export const SPAWN = { x: GATE_AT.x + 9, y: 0, z: GATE_AT.z + 17.5, yaw: -Math.PI / 2 - .12, pitch: .1 }

// ---------- the jetty's own frame: +x out to sea, the ship on its +z side ----------
export const HARBOUR = { x: X(1009), z: Z(1546.2), a: -.8124 }
const hc = Math.cos(HARBOUR.a), hs = Math.sin(HARBOUR.a)
export const fromHarbour = (x, z) => [HARBOUR.x + x * hc + z * hs, HARBOUR.z - x * hs + z * hc]
export const DECK = -5
export const SHIP_AT = { x: 58, z: 6.2 + SHIP.B / 2, turn: Math.PI } // (bow to the shore)

// ---------- the pipe racks ----------
const SP = 818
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
        site.pipe(pts, rad, p, { seg: rad > .28 ? 10 : 7, solid: rad > .28 })
        // (what is bolted to it on the way)
        for (const q of runs) for (let d = 6 + r() * 14; d < q.len - 5; d += r.range(16, 40)) { const i = runs.indexOf(q), x = q.from[0] + dirs[i][0] * d - dirs[i][1] * off, z = q.from[1] + dirs[i][1] * d + dirs[i][0] * off, ax = dirs[i][0] ? 'x' : 'z'; if (r() < .4 && rad > .12) site.valve(x, y + rad, z, rad, C.dark, ax); else site.flange(x, y + rad, z, rad, p, ax) }
      }
    })
    // (the lesser ones lie so close that one walks over them all)
    for (const q of runs) for (const y of TIERS) site.line(...q.from, ...q.to, y - .1, y + .34, RW / 2 - .3, 6)
    // (where they go under ground: a culvert of concrete with a steel lip)
    for (const [on, [cx, cz], d, s] of [[!from, path[0], dirs[0], -1], [true, path.at(-1), dirs.at(-1), 1]]) if (on) {
      const x = cx + d[0] * s * 2.7, z = cz + d[1] * s * 2.7, w = d[0] ? 4.6 : RW + .6, l = d[0] ? RW + .6 : 4.6
      if (onRoad(x, z, 2)) continue
      site.box(x, -.4, z, w, 1.5, l, C.conc, { solid: true }); site.box(x, 1.1, z, w + .16, .1, l + .16, C.steel); for (const e of [-1, 1]) if (d[0]) site.box(x, .55, z + e * (l / 2 + .02), w, .16, .04, C.yellow); else site.box(x + e * (w / 2 + .02), .55, z, .04, .16, l, C.yellow)
    }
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
      for (const d of doors) if (!(first && from && Math.hypot(d.x - ax - dx * h, d.z - az) < .1) && d.x > x0 - .4 && d.x < x1 + .4 && d.z > z0 - .4 && d.z < z1 + .4) open(d.x, d.z)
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
        site.at(tx + px * sx, 0, tz + pz, q, () => stairTower(site, [LEVELS[0], WALK], opens, 0, { shut: [LEVELS[0]] }))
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
// story: with what only the story has there (oilstory.js); empty: without its arsenic, in the warehouse and on the ship
export function* buildSteps({ story = false, empty = false, models } = {}) {
  storyGround(story)
  const site = createSite({ lift }), r = rng(4242)
  openings(site); if (story) { storyOpenings(site); sideOpenings(site) }
  // the units, each turned with its pipes to its rack
  const doors = []
  for (const [i, u] of UNITS.entries()) {
    const west = u.x < SP, north = u.z < 1553, q = north ? (west ? 1 : 3) : u.a ? 2 : 0, L = (north ? u.d : u.w) * S, D = (north ? u.w : u.d) * S
    const reach = (north ? Math.abs(SP - u.x) : 15) * S
    site.chunk(`unit${i}`).rust(u.old)
    site.at(X(u.x), 0, Z(u.z), q, () => unit(site, u.kind, { L, D, rnd: rng(u.seed * 31 + 7), reach, ok: (x, z) => !onRoad(x, z, .6) && !(Math.abs(x - X(SP)) < 5 && north), old: u.old, doors }))
    site.rust(false)
    yield 'unit'
  }
  // (the branch to the tank farm leaves the spine's walkway)
  doors.push({ x: X(SP) + .75, z: Z(1457.5) })
  doors.push(...rackDoors())
  racks(site, doors)
  yield 'racks'
  site.chunk('twins'); site.at(TWINS.x, 0, TWINS.z, 3, () => twins(site, rng(515))); bridges(site); feeds(site, rng(99))
  yield 'bridges'
  // the tanks in their bunds
  let n = 0
  for (const [bi, b] of BUNDS.entries()) {
    site.chunk(`bund${bi}`).rust(b.old)
    bund(site, R(b.rect), r)
    for (const t of TANKS) if (t.bund === bi && !(story && isSaunaTank(t))) { n++; site.at(X(t.x), .05, Z(t.z), 0, () => tank(site, { r: t.r * S, h: t.h * S * (t.r < 4 ? .8 : 1), float: t.roof === 'float', a0: 1.2 + (n % 4) * .5, name: b.old || n % 3 ? '' : `T-${100 + n}` })) }
    site.rust(false)
    yield 'tanks'
  }
  spheres(site)
  // stacks, flares, masts, the cooling tower
  STACKS.forEach(([x, z, h], i) => { site.chunk(`stack${i}`); site.at(X(x), 0, Z(z), i % 2 ? 2 : 0, () => { chimney(site, h * S, 2.5 + h * .03, i % 2 === 0); site.steam(0, h * S + 1.5, 0, i < 2 ? 3 : 1.6, { rise: 4, size: 3.2 }) }) })
  FLARES.forEach(([x, z], i) => { site.chunk(`flare${i}`); site.at(X(x), 0, Z(z), i ? 2 : 0, () => flareTower(site, story && i ? { foot: false, way: 1 } : {})) })
  for (const [x, z] of MASTS) if (!inR(PARK, X(x), Z(z), 2)) { site.chunk('masts'); site.at(X(x), hill(X(x), Z(z)), Z(z), 0, () => mast(site)) }
  site.chunk('coolers'); for (const c of COOLERS) site.at(X(c.x), 0, Z(c.z), 0, () => cooler(site, c.w * S, c.d * S, 14))
  quayPlant(site, rng(1546))
  yield 'stacks'
  sheds(site, rng(77))
  yield 'buildings'
  site.chunk('control'); site.at(CONTROL.x, 0, CONTROL.z, 0, () => controlHouse(site, rng(77), story ? PIT.map((v, k) => v - (k % 2 ? CONTROL.z : CONTROL.x)) : null))
  yield 'control'
  houses(site, rng(1964))
  yield 'houses'
  terminal(site); gate(site, story); fence(site, story ? [[HOLE.x, HOLE.z, HOLE.w]] : undefined); if (story) { storySite(site, models?.pallet, empty); safetySite(site, STORE); cultSite(site); sideSite(site); bensaSite(site); keysSite(site); camSite(site) } roads(site); tracks(site)
  yield 'roads'
  const harbour = createSite()
  jetty(harbour); adopt(site, harbour)
  const ship = createSite()
  buildShip(ship, models?.anchor); if (story && !empty) shipLoad(ship, models?.pallet)
  yield 'ship'
  ruins(site); details(site, rng(31)); avenues(site); stands(site, story ? [STORY_RACK] : [])
  yield 'details'
  workers(site)
  grow(site, story ? [HOLE_PATH, KEYS_PATH] : [])
  return { site, harbour, ship }
}
export function buildPlan(how) { const it = buildSteps(how); let s = it.next(); while (!s.done) s = it.next(); return s.value }

function bund(s, [x0, z0, x1, z1], r) {
  const h = 1.15, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, gravel = paint(0x7b776c, .05)
  s.box(cx, 0, cz, x1 - x0, .05, z1 - z0, gravel); s.floor(x0, z0, x1, z1, .05, { draw: false })
  for (const e of [z0, z1]) s.box(cx, 0, e, x1 - x0 + .4, h, .4, C.conc, { solid: true })
  for (const e of [x0, x1]) s.box(e, 0, cz, .4, h, z1 - z0, C.conc, { solid: true })
  // steps over it, one on every side
  const step = (x, z, q) => s.at(x, 0, z, q, () => { s.stairs(0, -2.4, 0, -.7, 0, 1.3, 1.2); s.floor(-.6, -.7, .6, .7, 1.3, { rail: { e: true, w: true } }); s.stairs(0, 2.4, 0, .7, .05, 1.3, 1.2) })
  step(cx + 3, z0, 0); step(cx - 3, z1, 2); step(x0, cz + 2, 1); step(x1, cz - 2, 3)
  // the farm's own pipes, low on sleepers along one side
  for (let k = 0; k < 4; k++) s.pipe([[x0 + 1 + k * .5, 0, z1 - 1.2 - k * .5], [x0 + 1 + k * .5, .5, z1 - 1.2 - k * .5], [x1 - 1 - k * .5, .5, z1 - 1.2 - k * .5], [x1 - 1 - k * .5, 0, z1 - 1.2 - k * .5]], r.range(.12, .22), [C.alu, C.green, C.alu2, C.alu][k], { solid: true })
  for (let x = x0 + 4; x < x1 - 3; x += 5) s.box(x, 0, z1 - 1.95, .3, .32, 2.4, C.conc)
}
function spheres(s) {
  s.chunk('spheres')
  const zs = Z(SPHERES[0].z), y = 1.8 * S + 2 * SPHERES[0].r * S
  for (const p of SPHERES) {
    const x = X(p.x), rad = p.r * S, cy = y - rad
    s.lathe(x, cy, zs, Array.from({ length: 13 }, (_, i) => { const a = -Math.PI / 2 + i / 12 * Math.PI; return [rad * Math.cos(a), rad * Math.sin(a)] }), C.white, { seg: 32 }); s.post(x, zs, rad * .96, cy - rad * .5, y, { dome: rad })
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + .39, u = Math.cos(a) * rad * .96, w = Math.sin(a) * rad * .96; s.lathe(x + u, 0, zs + w, [[.36, 0], [.3, cy]], C.white, { seg: 8 }); s.post(x + u, zs + w, .36, 0, cy); const e = a + .785; s.bar(x + u, 1, zs + w, x + Math.cos(e) * rad * .96, cy - 2, zs + Math.sin(e) * rad * .96, .08, C.steel) }
    s.floor(x - 1.8, zs - 1.8, x + 1.8, zs + 1.8, y + .3, { rail: { n: true, s: true, e: p === SPHERES.at(-1) || [[zs - .65, zs + .65]], w: [[zs - .65, zs + .65]] } }); s.cyl(x, y + .3, zs, .35, 1, C.red, { seg: 10 }); s.steam(x, y + 1.5, zs, .3, { rise: 1, size: .7 })
    s.pipe([[x, 1, zs], [x, 2, zs], [x, 2, zs + rad + 2], [x, 0, zs + rad + 2]], .3, C.green);
  }
  for (let i = 0; i < SPHERES.length - 1; i++) catwalk(s, X(SPHERES[i].x) + 1.75, zs, X(SPHERES[i + 1].x) - 1.75, zs, y + .3)
  const x0 = X(SPHERES[0].x)
  s.at(x0 - 13.4, 0, zs + 3.075, 0, () => stairTower(s, [LEVELS[0], LEVELS[1], y + .3], 'e', 0, { shut: LEVELS.slice(0, 2) })); catwalk(s, x0 - 12.1, zs, x0 - 1.75, zs, y + .3)
  s.chunk('bullets'); for (const b of BULLETS) { const x = X(b.x), z = Z(b.z); s.vessel(x, 4.4, z, b.r * S, b.len * S, C.white); for (const e of [-9, 9]) s.box(x + e, 0, z, 1, 2, 5, C.conc); s.wall(x, z, b.len * S, b.r * 2 * S, 0, 4.4 + b.r * S, { along: 'x' }); for (const e of [-8, 0, 8]) s.pipe([[x + e, 7.6, z], [x + e, 9, z], [x + e + 1.4, 9, z], [x + e + 1.4, 0, z]], .14, C.yellow) }
}
function cooler(s, w, d, h) {
  s.box(0, 0, 0, w + 2, 1, d + 2, C.conc); s.box(0, 1, 0, w, h - 1, d, C.green2); s.wall(0, 0, w + 2, d + 2, 0, 1); s.wall(0, 0, w, d, 0, h - .1)
  for (let y = 1.6; y < h - 2; y += .7) for (const e of [-1, 1]) s.bar(-w / 2, y, e * (d / 2 + .15), w / 2, y, e * (d / 2 + .15), .5, C.conc2, { h: .07 })
  s.floor(-w / 2, -d / 2, w / 2, d / 2, h, { see: false, p: C.conc, thick: .3, rail: { n: true, s: true, e: true, w: [[-d / 2 + .1, -d / 2 + 1.5]] } })
  s.at(-w / 2 - 2.4, 0, -d / 2 + 3.85, 0, () => stairTower(s, [LEVELS[0], h], 'e', 0, { shut: [LEVELS[0]] })); s.floor(-w / 2 - 1.1, -d / 2 + .05, -w / 2 + .05, -d / 2 + 1.5, h, { rail: { n: true, s: true } })
  // (the stacks' feet are q * 1.12 wide: clear of each other, with room to walk between them and the railing all round)
  for (let k = 0; k < 4; k++) { const x = -w / 2 + (k + .5) * w / 4, q = Math.min(d * .33, w / 4 * .36); s.lathe(x, h, 0, [[q * 1.12, 0], [q * .96, 1.6], [q * 1.05, 3.4], [q * .98, 3.4], [q * .9, 1.6], [q * 1.05, 0]], C.white, { seg: 28 }); s.post(x, 0, q * 1.1, h, h + 3.4); for (let i = -3; i < 4; i++) { const u = i * q * .27, l = Math.sqrt(q * q - u * u); s.bar(x + u, h + 3.36, -l, x + u, h + 3.36, l, .05, C.dark, { fine: true }); s.bar(x - l, h + 3.36, u, x + l, h + 3.36, u, .05, C.dark, { fine: true }) } s.fan(x, h + 1.7, 0, q * .86); s.steam(x, h + 3.8, 0, 2.6, { rise: 3, size: 4.4 }) }
}
// the truck park's lamp posts, [x, z] each
export const PARK_LAMPS = [34, 92, 117].flatMap(z => [0, 3, 6, 9].map(i => [LOTS[i].x + 2.8, z]))
// and the two posts its sign hangs between
export const PARK_SIGN = [0, 2].map(i => ({ x: LOTS[i].x + 2.8, z: PARK[1] + 1.1 }))
function terminal(s) {
  const [x0, z0, x1, z1] = R(CANOPY), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, h = 7.4
  s.chunk('terminal')
  s.box(cx, h, cz, x1 - x0, .9, z1 - z0, C.white, { solid: true }); s.box(cx, h - .12, cz, x1 - x0 - 1, .12, z1 - z0 - 1, C.alu2)
  for (const e of [x0, x1]) { s.box(e, h, cz, .2, .95, z1 - z0 + .2, C.naste); s.sign('LASTNING', e + Math.sign(e - cx) * .14, h + .48, cz, 26, .85, e > cx ? Math.PI / 2 : -Math.PI / 2, { bg: NASTE_CSS, fg: '#ffffff', glow: .8 }) }
  for (const e of [z0, z1]) s.box(cx, h, e, x1 - x0 + .2, .95, .2, C.naste)
  BAYS.forEach((b, i) => {
    // an island on each lane's north side: its columns, loading arms, a meter stand and bollards
    const z = Z(b) - 5.2, x = X(BAY_X)
    s.box(cx, 0, z, 34, .22, 2.6, C.conc); s.floor(cx - 17, z - 1.3, cx + 17, z + 1.3, .22, { draw: false })
    for (const e of [-14, 0, 14]) { s.bar(cx + e, 0, z, cx + e, h, z, .5, C.steel); s.post(cx + e, z, .34, 0, h) }
    for (const e of [-6, 5]) { s.pipe([[x + e, 0, z + .6], [x + e, 5.4, z + .6], [x + e, 5.4, z + 3.4], [x + e, 4.4, z + 4.6]], .16, C.yellow); s.valve(x + e, 1.3, z + .6, .17, C.dark, 'y'); s.post(x + e, z + .6, .2, 0, 3); s.box(x + e + 1.4, .22, z, .9, 1.7, .6, C.naste, { solid: true }); s.box(x + e + 1.4, 1.3, z + .31, .6, .34, .02, C.cool, { fine: true }) }
    for (const e of [-16.6, 16.6]) for (const q of [-1, 1]) { s.lathe(cx + e, 0, z + q * 1, [[.12, 0], [.12, 1], [0, 1.08]], C.yellow, { seg: 8 }); s.post(cx + e, z + q, .13, 0, 1) }
    for (let e = -24; e <= 24; e += 12) { s.box(cx + e, h - .2, Z(b), 1.6, .1, .5, C.warm); s.lamp(cx + e, h - .5, Z(b), 'warm', 2.2, { body: false }) }
    s.sign(String(i + 1), x0 - .1, 6.2, Z(b), 1.3, 1.3, -Math.PI / 2, { bg: '#ffd23a', fg: '#16221d', glow: .8 }); for (const e of [-.45, .45]) s.bar(x0 - .05, 5.7, Z(b) + e, x0 - .05, h, Z(b) + e, .07, C.steel)
  })
  s.box(cx, 0, z1 + 1.2, 34, .22, 2.4, C.conc); for (const e of [-14, 0, 14]) { s.bar(cx + e, 0, z1 - .6, cx + e, h, z1 - .6, .5, C.steel); s.post(cx + e, z1 - .6, .34, 0, h) }
  // the truck park: its lamps on tall posts at the ends of the lines between the bays, clear of the ways in, out and along
  s.chunk('park')
  for (const [x, z] of PARK_LAMPS) { s.lathe(x, 0, z, [[.18, 0], [.1, 11]], C.alu2, { seg: 8 }); s.post(x, z, .24, 0, 8); s.bar(x - 1.4, 11, z, x + 1.4, 11, z, .12, C.alu2); for (const e of [-1.4, 1.4]) s.lamp(x + e, 10.9, z, 'sodium', 3.4) }
  // (its sign over two of the bays, higher than a tanker, with a post on each side of them)
  const [p0, p1] = PARK_SIGN; s.sign('LASTBILSPARKERING', (p0.x + p1.x) / 2, 6.3, p0.z - .1, 11, 1.2, Math.PI, { bg: NASTE_CSS, fg: '#ffffff', glow: .8, double: true }); for (const { x, z } of PARK_SIGN) { s.bar(x, 0, z, x, 6.9, z, .14, C.steel); s.post(x, z, .16, 0, 4) }
}
// the lanes' barriers, where a truck waits for them ({ x, z, hinge: which way the arm reaches })
export const BARS = [{ x: GATE_AT.x + 9, z: GATE_AT.z + GATE_AT.lane, side: -1 }, { x: X(GATE.bar.out) - 3, z: GATE_AT.z - GATE_AT.lane, side: 1 }]
function gate(s, story) {
  const { x, z, z0, z1 } = GATE_AT, gx = X(GUARD.x)
  s.chunk('gate')
  s.box(gx - 2, 0, z, 26, .2, 6, C.conc); s.floor(gx - 15, z - 3, gx + 11, z + 3, .2, { draw: false })
  guards(s, gx, .2, z, rng(78), story); s.chunk('gate')
  // the canopy over both lanes with the name on it
  const h = 7.6, d = z1 - z0 - 6; s.box(gx - 2, h, z, 14, .9, d, C.white, { solid: true }); for (const e of [-9.05, 5.05]) s.sign('SKÖLDVIK', gx + e, h + .45, z, 22, .85, e < 0 ? -Math.PI / 2 : Math.PI / 2, { bg: NASTE_CSS, fg: '#ffffff', glow: 1 })
  for (const e of [-7.5, 3.5]) for (const q of [-d / 2 + 1, d / 2 - 1, -2.6, 2.6]) { s.bar(gx + e, 0, z + q, gx + e, h, z + q, .4, C.steel); s.post(gx + e, z + q, .28, 0, h) }
  for (const q of [-1, 1]) for (const e of [-6, 0, 3]) { s.box(gx + e, h - .1, z + q * GATE_AT.lane, 1.6, .1, .5, C.warm); s.lamp(gx + e, h - .4, z + q * GATE_AT.lane, 'warm', 2.4, { body: false }) }
  for (const b of BARS) { s.box(b.x, 0, b.z + b.side * -5.2 * -1, .7, 1.2, .7, C.yellow, { solid: true }); }
  s.sign('STOPP\nVISA PASSERKORT', x + 7.6, 2.3, z1 - 3.5, 2.4, 1.2, -Math.PI / 2, { bg: '#b8291f', fg: '#ffffff', glow: .6 }); s.bar(x + 7.7, 0, z1 - 3.5, x + 7.7, 2.9, z1 - 3.5, .1, C.steel)
  s.spot('exit', x - 2, 0, z + 17, 'Gå ut', 6)
}
const MESH = paint(0x8c9498, .5)
// gaps: [x, z, how wide] each: the way out on the jetty, unless told otherwise
function fence(s, gaps = [[X(977), Z(1545.5), 9]]) {
  s.chunk('fence')
  const h = 3
  for (const [a, b] of fenceRuns()) {
    const ax = X(a[0]), az = Z(a[1]), bx = X(b[0]), bz = Z(b[1]), l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l
    let pieces = [[0, l]]
    for (const [gx, gz, w] of gaps) { const t = (gx - ax) * ux + (gz - az) * uz, d = Math.hypot(gx - ax - ux * t, gz - az - uz * t); if (t > 0 && t < l && d < 3) pieces = [[0, t - w / 2], [t + w / 2, l]] }
    for (const [p, q] of pieces) {
      const x0 = ax + ux * p, z0 = az + uz * p, x1 = ax + ux * q, z1 = az + uz * q, m = q - p, n = Math.max(1, Math.round(m / 3.2)), g = s.chunks.get('fence').grate
      if (m < .5) continue
      s.line(x0, z0, x1, z1, -3, 300, .12) // (however high somebody comes from, nobody comes over it)
      for (const sd of [1, -1]) for (let k = 0; k < n; k++) { const at = t => [x0 + ux * m * t / n, z0 + uz * m * t / n], [ax2, az2] = at(k), [bx2, bz2] = at(k + 1), v = (x, y, z) => g.v(x, y, z, -uz * sd, 0, ux * sd, MESH), A = v(ax2, .05, az2), B = v(bx2, .05, bz2), E = v(bx2, h - .3, bz2), F = v(ax2, h - .3, az2); g.q(A, B, E, F) }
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
      s.pipe(pts, r.range(.16, .28), C.alu, { solid: true }) }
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
  for (let x = -44; x < 80; x += 12) { const z = x < 34 ? 3.8 : -12.6; s.bar(x, y, z, x, y + 5.6, z, .1, C.steel); s.bar(x, y + 5.6, z, x, y + 5.72, z * .92, .08, C.steel); s.lamp(x, y + 5.6, z * .92, 'sodium', 2) }
  // the loading arms reaching over to her manifold
  for (let k = 0; k < 4; k++) { const x = 52 + k * 4; s.lathe(x, y, 1, [[.9, 0], [.9, .3], [.42, .3], [.42, 9]], C.white, { seg: 14, sharp: true }); s.post(x, 1, .5, y, y + 9); s.pipe([[x, y + 9, 1], [x, y + 18, 6.4], [x, y + 13, 9.2], [x, y + 9.4, 9.6]], .26, k % 2 ? C.yellow : C.green); s.pipe([[x + .5, y + 9, 1], [x + .5, y + 17, 5.8]], .1, C.steel); s.box(x, y + 7.4, -1.2, 1.6, 2.2, 1.6, C.conc2); s.valve(x, y + 1.6, -.6, .3, C.dark, 'z'); s.pipe([[x, y + .75, -2.2 + k * .3], [x, y + 1.6, -1.6], [x, y + 1.6, 1]], .26, C.green) }
  // its control hut, fire monitors on towers, and the gangway tower
  quayhut(s, 74, y, -9, rng(79)); s.chunk('jetty'); s.sign('KAJ 1  ·  EAGLE S', 74, y + 3, -6.44, 5, .6, 0, { bg: NASTE_CSS, fg: '#ffffff', glow: .7 })
  s.at(42, y, -7.5, 0, () => { stairTower(s, [6, 12], 'e'); s.floor(1.35, -3.8, 6.5, .5, 12, { rail: { n: true, e: true, s: true, w: [[-3.75, -2.3]] } }); s.floor(1.35, -3.8, 6.5, .5, 6, { rail: { n: true, e: true, s: true, w: [[-3.75, -2.3]] } }); for (const [x, z] of [[1.6, .3], [6.3, .3], [6.3, -3.6]]) s.bar(x, 0, z, x, 12, z, .3, C.steel); s.lathe(5.2, 12, -2.6, [[.3, 0], [.2, 1.3], [.45, 1.5], [0, 1.9]], C.red, { seg: 10 }); s.bar(5.2, 13.5, -2.6, 6.6, 14.3, -.6, .25, C.red) })
  // dolphins with their fenders, their catwalks, and the mooring lines out to her
  const bow = SHIP_AT.x - SHIP.L / 2, stern = SHIP_AT.x + SHIP.L / 2
  for (const x of [-20, 6, 26, 90, 112, 136]) { const z = 4.2; if (x > 82 || x < -200) { s.box(x, y - 1.6, 1, 6, 2.2, 6, C.conc); for (const e of [-2, 2]) s.lathe(x + e, -34, 1, [[.7, 0], [.7, 28]], C.conc2, { seg: 10 }); s.box(x, y + .6, -1, .7, .8, .7, C.yellow) } s.box(x, SEA + 1, z + 1, 3, 7, .9, C.black) }
  s.floor(82, -.6, 139, .6, y + .02, { rail: { n: true, s: true, e: true } })
  s.wall(82, 0, .3, 1.6, y, y + 2) // (its gate is shut)
  const line = (x0, y0, z0, x1, y1, z1) => { const n = 8; for (let k = 0; k < n; k++) { const f = t => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 1.6, z0 + (z1 - z0) * t]; s.bar(...f(k / n), ...f((k + 1) / n), .11, C.cream) } }
  const top = SEA + SHIP.D
  line(bow + 9, top + 2, SHIP_AT.z - 8, -40, y + .6, 3.4); line(bow + 16, top + 2, SHIP_AT.z - 12, -12, y + .6, 3.4); line(stern - 5, top, SHIP_AT.z - 13, 136, y + 1, 1); line(stern - 9, top, SHIP_AT.z - 14, 112, y + 1, 1); line(bow + 22, top + 2, SHIP_AT.z - 14.6, 30, y + .6, 3.4)
  s.spot('ship', 46, y, 2.4, 'Titta', 7)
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
  for (const r of j.rails) { const [ax, az] = at(r.ax, r.az), [bx, bz] = at(r.bx, r.bz); s.rails.push({ ...r, ax, az, bx, bz }) }
  for (const p of j.spots) { const [x, z] = at(p.x, p.z); s.spots.push({ ...p, x, z }) }
  const [ex, ez] = at(-48, 0), sx = X(973), sz = Z(1545.5), l = Math.hypot(ex - sx, ez - sz), ux = (ex - sx) / l, uz = (ez - sz) / l
  s.chunk('trestle')
  s.ramps.push({ x0: sx, z0: sz, x1: ex, z1: ez, w: 7.4, y0: 0, y1: DECK }, { x0: ex - ux * .01, z0: ez - uz * .01, x1: ex + ux * 1.95, z1: ez + uz * 1.95, w: 7.4, y0: DECK, y1: DECK })
  s.bar(sx, -.3, sz, ex + ux * 2, DECK - .35, ez + uz * 2, 7.4, C.conc, { h: .6 })
  for (const e of [-3.6, 3.6]) s.rail(sx + ux * 7 - uz * e, sz + uz * 7 + ux * e, ex - ux * 2 - uz * e, ez - uz * 2 + ux * e, DECK * 7 / l, DECK * (1 - 2 / l))
  // (on the outer side on round its end to the pipes, where the jetty begins)
  { const p = d => [ex + ux * d + uz * 3.6, ez + uz * d - ux * 3.6], [ax, az] = p(-2), [bx, bz] = p(1.9); s.rail(ax, az, bx, bz, DECK * (1 - 2 / l), DECK); s.rail(bx, bz, bx - uz * 1.2, bz + ux * 1.2, DECK) }
  for (let d = 10; d < l; d += 9) for (const e of [-3, 3]) { const x = sx + ux * d - uz * e, z = sz + uz * d + ux * e; s.bar(x, -30, z, x, DECK * d / l - .5, z, .7, C.conc2); if (e > 0) { s.bar(x, DECK * d / l, z, x, DECK * d / l + 5, z, .1, C.steel); s.lamp(x, DECK * d / l + 5, z, 'sodium', 1.8) } }
}
// the night shift: few, and in no hurry
function workers(s) {
  for (const [x, z, a, pose] of [[-196, 78, .4, 'stand'], [-198, 79.5, 2, 'stand'], [-60, 34, 3, 'work'], [-66, 66, 0, 'work'], [58, 63, 1, 'stand'], [-104, -140, -1.5, 'work'], [205, -20, 1.6, 'stand'], [-96, 190, 2, 'work'], [-206, 1, 1.57, 'stand']]) s.person(x, inside(x, z) ? hill(x, z) : 0, z, a, pose)
}

export { HOUSE, SHIP }

// which part of the plant one is in, for the sign on the screen
export function whereAt(x, z, y = 0) {
  const up = y - lift(x, z), floor = Math.max(0, Math.floor((up + .6) / HOUSE.floor))
  if (storyIs() && inStore(x, z)) return inStore(x, z, y) ? 'Lager 5' : 'Taket på lager 5'
  if (storyIs() && inRoom(x, z, up)) return 'Omklädningen'
  if (storyIs() && inOffice(x, z, up)) return 'Gamla kontoret'
  if (storyIs() && inCrude(x, z)) return up > 17 ? 'Destillationstornet' : 'Destillationen vid bron'
  if (storyIs() && y < UNDER) return 'Finns inte på ritningen'
  if (storyIs() && inSauna(x, z, y)) return 'Cistern 35'
  if (Math.abs(x - CONTROL.x) < 16 && Math.abs(z - CONTROL.z) < 16) return up > 8 ? 'Kontrollrummet' : 'Kontrollbyggnaden'
  for (const k in HOUSES) if (inR(houseRect(HOUSES[k]), x, z)) return HOUSE_FLOORS[k][Math.min(HOUSE_FLOORS[k].length - 1, floor)]
  const shed = shedOf(x, z); if (shed && up < shed.h) return shed.name
  if (x < -170 && x > -210 && up > 4 && up < 7 && z > 70 && z < 200) return 'Glasgången'
  if (inWild(x, z) || inR(OLD_AT, x, z, 2)) return 'Gamla delen'
  if (x > X(976)) return 'Kajen'
  if (inR(PARK, x, z)) return 'Lastbilsparkeringen'
  if (inR(R(TERMINAL.rect), x, z)) return 'Lastningen'
  if (up > WALK - 1 && nearRack(x, z)) return 'Rörbron'
  for (const f of FLARE_AT) if (Math.hypot(x - f.x, z - f.z) < 14) return 'Facklan'
  if (Math.abs(x - TWINS.x) < TWINS.w / 2 && Math.abs(z - TWINS.z) < TWINS.d / 2) return 'Tvillingreaktorerna'
  for (const u of UNITS) if (inR(R([u.x - u.w / 2, u.z - u.d / 2, u.x + u.w / 2, u.z + u.d / 2]), x, z, 2)) return { cdu: 'Råoljedestillationen', frame: 'Destillationen', fcc: 'Krackern', reformer: 'Reformeringen', hydro: 'Avsvavlingen', sulfur: 'Svavelverket' }[u.kind]
  for (const b of BUNDS) if (inR(R(b.rect), x, z)) return 'Cisternparken'
  for (const [p, name] of [[VAPOUR, 'Gasåtervinningen'], [PUMPS, 'Lastpumparna']]) if (inR(plotOf(p), x, z, 1)) return name
  return wooded(x, z) ? 'Skogsbacken' : 'Sköldviks raffinaderi'
}
export const HOUSE_FLOORS = { office: ['Huvudkontoret', 'Kontorslandskapet', 'Konstruktionsavdelningen', 'Konferensvåningen'], canteen: ['Matsalen', 'Lunchgalleriet'], hall: ['Aulan'], lab: ['Forskningslaboratoriet', 'Forskarvåningen'] }
// is one under a roof there (for what is heard)
export function indoorsAt(x, z, y = 0) {
  const up = y - lift(x, z), w = HOUSE.w / 2
  if (storyIs() && (inStore(x, z, y) || inRoom(x, z, up) || inOffice(x, z, up) || inSauna(x, z, y) || y < UNDER && x < 0)) return true
  if (Math.abs(x - CONTROL.x) < w && Math.abs(z - CONTROL.z) < w) return up < HOUSE.floor * 3 - .5
  for (const k in HOUSES) if (inR(houseRect(HOUSES[k]), x, z)) return up < HOUSE.floor * { office: 4, canteen: 2, hall: 2, lab: 2 }[k] - .5
  const shed = shedOf(x, z); if (shed) return up < shed.h
  return Math.abs(x - X(GUARD.x)) < 4.5 && Math.abs(z - GATE_AT.z) < 2.2 && up < 3.3
}
// and is it a house a van keeps out of: warehouse 5 has room for one
export const noVansAt = (x, z, y = 0) => indoorsAt(x, z, y) && !(storyIs() && inStore(x, z, y))

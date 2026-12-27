// The drive between the main map and Lovisa (issues #374 to #378), in first person: when the corridor of E18 (trip.js)
// and then Lovisa are loaded, what the car drives on where a board ends and the corridor begins, and the change from one
// board's scene to the other's, halfway along and unseen. No DOM, no three.js: all it works on is handed to it (d), so
// the whole drive runs in a test (tests/tripdrive.test.js).
import { nearRoad } from './tripends.js'

// d: { where(): 'main' or 'lovisa'; body(): where the player is in first person ({ x, y, z, h, v, driving }) or null;
//   rect: the boards' rectangle; load(): Promise of { trip (trip.js), rules (e18trip.js) };
//   scene(where); main and lovisa: { ready(), load(): Promise, unload() }; show(to): the other board's scene on show; shift(dx, dz): first
//   person moved with it; renew(): its surroundings gathered again; rest(board, on): a board far off put to rest, or woken (rest.js); hold(on, to): the wait for a board shown;
//   failed(): it could not be loaded; arrived(to) }
export function createTripDrive(d) {
  let trip = null, rules = null, loading = null, asked = false, broken = false, holding = false, resting = null, away = 0
  const p = { s: 0, u: 0 }, q = { s: 0, u: 0 }, player = { s: 0, u: 0, v: 0 }, shown = { on: false }
  const R = d.rect
  const onBoard = (x, z) => x > R.x0 && x < R.x1 && z > R.z0 && z < R.z1
  // out on the road between the boards (x, z in the coordinates of the board on show)
  const between = (x, z) => !!trip && !onBoard(x, z) && Math.abs(trip.place(x, z, q).u) < rules.HALF && q.s > -rules.PAST && q.s < rules.LEN + rules.PAST

  function fetchTrip() {
    loading ??= d.load().then(t => {
      trip = t.trip; rules = t.rules
      trip.group.visible = false
      trip.hang(d.scene(d.where()), d.where())
      d.renew()
    }).catch(err => { console.error(err); loading = null; broken = true })
  }
  const other = () => d.where() === 'main' ? 'lovisa' : 'main'
  function ask(board) {
    if (asked || d[board].ready()) return
    asked = true
    d[board].load().catch(err => { console.error(err); broken = true }).finally(() => { asked = false })
  }
  function change(to) {
    const k = to === 'lovisa' ? -1 : 1
    d.show(to)
    trip.hang(d.scene(to), to)
    d.shift(k * rules.OFFSET[0], k * rules.OFFSET[1])
    d.arrived(to)
  }
  // the board on show at rest while it is out of sight, the other never
  function rest(board) {
    if (board === resting) return
    if (resting) d.rest(resting, false)
    resting = board
    if (board) d.rest(board, true)
  }
  const farOff = b => Math.hypot(Math.max(R.x0 - b.x, 0, b.x - R.x1), Math.max(R.z0 - b.z, 0, b.z - R.z1))
  // the road put away, a while after the player left it
  function leave(dt) {
    if (!trip) return
    shown.on = trip.group.visible = false
    if (away < AWAY && (away += dt) >= AWAY) trip.free()
  }
  function wait(on) { if (holding !== on) { holding = on; d.hold(on, other()) } }
  // off the road only the board one is on is kept
  const alone = () => d[other()].unload()

  return {
    get trip() { return trip },
    // the car stands still, waiting for the board ahead
    get holding() { return holding },
    // the board on show is at rest: 'main', 'lovisa' or null
    get resting() { return resting },
    // how far along the road the player is, or null when not on it
    get s() { const b = d.body(); return b && between(b.x, b.z) ? q.s : null },
    between,
    // the road made ready now, for whoever is put back out on it (index.js putBack); whether it is there
    async open() { if (!trip) { fetchTrip(); await loading } return !!trip },
    // the player went to the other board by train: the road hangs there from now on
    moved() { trip?.hang(d.scene(d.where()), d.where()) },
    // before first person's frame: what there is to load, and which board to be on
    before(dt = 0) {
      const b = d.body()
      if (!b) { wait(false); rest(null); broken = false; leave(dt); alone(); return }
      const where = d.where(), near = nearRoad(b.x, b.z, where)
      if (!trip) { alone(); if (near && !broken) fetchTrip(); return }
      const out = between(b.x, b.z)
      if (near || out) { shown.on = trip.group.visible = true; away = 0 } else leave(dt)
      if (!out) { wait(false); rest(null); alone(); return }
      trip.place(b.x, b.z, p)
      // (how far from the board one is on: the other is loaded some way out, and let go of again on the way back)
      const from = where === 'main' ? p.s : rules.LEN - p.s
      if (from < rules.LOAD_AT) broken = false; else if (!broken) ask(other())
      if (from < rules.UNLOAD_AT) alone()
      const to = rules.boardFor(p.s, where, d[other()].ready())
      if (to === 'wait') { if (broken) { wait(false); broken = false; d.failed() } else wait(true) } else { wait(false); if (to !== where) change(to) }
      const now = d.body(), far = now ? farOff(now) : 0
      rest(far > (resting === d.where() ? rules.WAKE : rules.REST) ? d.where() : null)
    },
    // after it, once the camera stands: the corridor drawn round it
    // view: { eye, target, dist, night, cap (the winter's limit, units a second) }
    update(dt, view) {
      if (!shown.on || !trip) return
      const b = d.body()
      let who = null
      if (b && between(b.x, b.z) && Math.abs(q.u) < 11) {
        // (its speed along the road: x east, z south, its heading h turning from x towards -z)
        const a = rules.along(q.s, aim)
        player.s = q.s; player.u = q.u; player.v = b.driving ? b.v * (Math.cos(b.h) * a.dx - Math.sin(b.h) * a.dz) : 0
        who = player
      }
      trip.traffic.limit(view.cap ?? Infinity)
      view.player = who
      trip.update(dt, view)
    },
    // what first person moves in (firstperson.js env), with the corridor joined to the board's own
    join(env) {
      if (!trip) return env
      const B = { surface: env.surface, solids: env.solids, carSolids: env.carSolids ?? env.solids, water: env.water, level: env.level, bounds: env.bounds, vehicles: env.vehicles, hit: env.onVehicleHit }, T = trip, off = trip.off
      const inBoard = (x, z) => x >= B.bounds.x0 && x <= B.bounds.x1 && z >= B.bounds.z0 && z <= B.bounds.z1
      env.surface = {
        ground: (x, z) => onBoard(x, z) ? B.surface.ground(x, z) : T.plan.ground(x - off[0], z - off[1]),
        at: (x, z, top, contact) => onBoard(x, z) ? B.surface.at(x, z, top, contact) : T.surface.at(x - off[0], z - off[1], top, contact),
        wheel: (x, z, top, contact) => onBoard(x, z) ? B.surface.wheel(x, z, top, contact) : T.surface.wheel(x - off[0], z - off[1], top, contact),
        deck: (y, x, z) => onBoard(x, z) ? B.surface.deck(y, x, z) : T.surface.deck(y, x - off[0], z - off[1]),
      }
      const both = (b, t) => ({
        count: b.count + t.count,
        push(x, z, r, o, feet, head) {
          if (onBoard(x, z)) return b.push(x, z, r, o, feet, head)
          const n = t.push(x - off[0], z - off[1], r, o, feet, head)
          o.x += off[0]; o.z += off[1]
          return n
        },
        hit: (x, z, r, y) => onBoard(x, z) ? b.hit(x, z, r, y) : t.hit(x - off[0], z - off[1], r, y),
      })
      env.solids = both(B.solids, T.solids)
      env.carSolids = both(B.carSolids, T.solids)
      env.walls = both(env.walls ?? B.solids, T.walls ?? T.solids)
      env.water = (x, z) => onBoard(x, z) ? !!B.water?.(x, z) : T.plan.land.isWater(x - off[0], z - off[1])
      env.level = (x, z) => onBoard(x, z) ? B.level?.(x, z) ?? -Infinity : T.plan.level(x - off[0], z - off[1])
      // (out of a board only by the road: its edge is shut elsewhere, as it always was)
      env.bounds = { ...B.bounds, has: (x, z) => {
        if (inBoard(x, z)) return true
        T.place(x, z, q)
        if (onBoard(x, z)) return Math.abs(q.u) < GATE
        return rules.inCorridor(x - off[0], z - off[1])
      } }
      env.vehicles = (x, z, y, r, out) => {
        if (typeof B.vehicles === 'function') B.vehicles(x, z, y, r, out)
        if (shown.on) T.traffic.near(x, z, y, r, out, off[0], off[1])
        return out
      }
      env.onVehicleHit = (obs, nx, nz, kmh) => { if (obs.trip) T.traffic.hit(obs.ref, nx, nz, kmh); else B.hit?.(obs, nx, nz, kmh) }
      return env
    },
  }
}
// how long after the player has left the road it is put away, s
export const AWAY = 20
const aim = { x: 0, z: 0, dx: 1, dz: 0 }
// how far to each side of the road's middle its way through a board's edge is
export const GATE = 20

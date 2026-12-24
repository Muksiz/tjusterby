// The data center's plan, built (docs/architecture/places.md): every room of dcrooms.js laid out with the kit, the ways and the
// lifts between them, and what each room is like to be in: its air, its dark, its one real lamp. No DOM, no three.js.
import { entre, hall, gang, drift, schakt, kontor, kontor2, vant, arkiv, papper, trapp } from '../../assets/datacenter/upper.js'
import { fieldModels, falt, krymp, kulvert, lakeModels, ror, sjo, skog } from '../../assets/datacenter/wilds.js'
import { by, deepModels, gem, glas, hack, kated, kret, olad, rod, vit } from '../../assets/datacenter/deep.js'
import { liftCar, models } from '../../assets/datacenter/things.js'
import { dress } from '../../assets/datacenter/dress.js'
import { oddities } from '../../assets/datacenter/odd.js'
import { props } from '../../assets/datacenter/props.js'
import { createKit, dice, passage } from './dckit.js'
import { CAR, LEVELS, LIFTS, PITCH, ROOMS, WAYS, carve, doorsOf, pickMovers, roomGrid } from './dcrooms.js'

export const SPAWN = { room: 'entre', x: 0, y: 0, z: 91, yaw: 0, pitch: 0 }
const BUILD = { entre, hall, gang, drift, schakt, kontor, vant, arkiv, papper, trapp1: trapp, skog, falt, sjo, krymp, ror, kulvert, kated, by, olad, kontor2, hack, gem, kret, rod, glas, trapp4: trapp, vit }
// What a room is like. fog: [colour, near, far]; ambient: [colour, how much] light that comes from nowhere; bright: the
// eye's own; motes: what hangs in the air (draw.js buildMotes); key: the room's one lamp with a shadow { at, to, c, i, angle };
// wander: [colour, how strong] a light that goes about by itself; torch: the one in one's own hand; hum: how loud its machines are; dips: how often (seconds between) its light fails for a moment
export const MOOD = {
  entre: { fog: [0x1a2230, 20, 90], ambient: [0xcfd8e8, .09], bright: 1.1, motes: { s: .006, k: .14, share: .2 }, key: { at: [-9, 8, 102], to: [0, 0, 84], c: 0x9db4ff, i: 700, angle: .7 }, hum: .1 },
  hall: { fog: [0x101a24, 8, 52], ambient: [0x9ab8d8, .06], bright: 1.15, motes: { c: 0xbfe0ff, s: .007, k: .25, share: .4, v: [.04, .05, 0] }, hum: .8, dips: 38 },
  gang: { fog: [0x6f7a6c, 3, 19], ambient: [0xd8e6d0, .07], bright: 1.05, motes: { s: .006, k: .12, share: .2 }, hum: .35, dips: 16 },
  drift: { fog: [0x0a121a, 10, 60], ambient: [0x6f8cb0, .05], bright: 1.3, motes: { c: 0x8fc8ff, s: .006, k: .2, share: .3 }, hum: .4 },
  schakt: { fog: [0x0a141d, 14, 105], ambient: [0x7f9cc0, .06], bright: 1.25, motes: { c: 0xa8d8ff, s: .01, k: .35, share: .6, v: [0, .35, 0] }, hum: 1 },
  kontor: { fog: [0x8b9498, 12, 70], ambient: [0xf0f4ff, .1], bright: .95, motes: { s: .005, k: .1, share: .2 }, hum: .15, dips: 27 },
  vant: { fog: [0x4a3524, 12, 70], ambient: [0xffdcae, .07], bright: 1.05, motes: { c: 0xffdcae, s: .008, k: .3, share: .5, v: [0, -.03, 0] }, hum: .1 },
  arkiv: { fog: [0x1d130a, 10, 58], ambient: [0xffc98a, .035], bright: 1.3, motes: { c: 0xffd8a0, s: .012, k: .5, share: .9, v: [0, -.04, 0] }, key: { at: [0, 8.9, -30], to: [0, 0, -44], c: 0xffd29a, i: 260, angle: .9 }, hum: .05, dips: 45 },
  papper: { fog: [0x2a2013, 4, 24], ambient: [0xffd8a0, .04], bright: 1.25, motes: { c: 0xffe4bc, s: .011, k: .4, share: .7, v: [0, -.05, 0] }, hum: .02 },
  trapp1: { fog: [0x2c2f33, 7, 26], ambient: [0xdfe4ea, .06], bright: 1.1, motes: { s: .006, k: .2, share: .3, v: [0, -.12, 0] }, hum: .25 },
  skog: { fog: [0x0b1a14, 5, 42], ambient: [0x5fae8c, .07], bright: 1.4, motes: { c: 0xb4ffb0, s: .035, k: .9, share: .14, v: [.06, .02, .03], twinkle: 1 }, wander: [0xa8ff9a, 26], key: { at: [-50, 15.4, 10], to: [-45, 0, -2], c: 0xbfffe0, i: 1100, angle: 1.1 }, hum: .5 },
  falt: { fog: [0x9dbfe0, 14, 88], ambient: [0xbcd4ff, .13], bright: .95, motes: { c: 0xffeeb0, s: .014, k: .55, share: .4, v: [.35, .03, .12] }, key: { at: [66, 34, 14], to: [54, 0, 0], c: 0xffecc0, i: 4200, angle: .95 }, hum: .12, wind: 1 },
  sjo: { fog: [0x071318, 8, 60], ambient: [0x5f9cb8, .05], bright: 1.35, motes: { c: 0xbfeaff, s: .009, k: .7, share: .22, v: [0, 2.2, 0], stretch: 7 }, hum: .3 },
  krymp: { fog: [0x2a160e, 10, 60], ambient: [0xffd9a8, .05], bright: 1.1, motes: { c: 0xffe0b0, s: .006, k: .3, share: .3 }, hum: .02 },
  ror: { fog: [0x1a1a1a, 4, 28], ambient: [0x9fb4c0, .045], bright: 1.3, motes: { c: 0xffffff, s: .06, k: .06, share: .5, v: [.1, .4, 0] }, hum: .9, dips: 33 },
  kulvert: { fog: [0x140807, 2, 18], ambient: [0xb0564a, .05], bright: 1.4, motes: { c: 0xff9a80, s: .007, k: .3, share: .5, v: [0, -.6, 0], stretch: 5 }, hum: .3, dips: 11, torch: 5 },
  kated: { fog: [0x18222e, 14, 120], ambient: [0x8fa8d0, .05], bright: 1.3, motes: { c: 0xd0e6ff, s: .012, k: .5, share: .7, v: [0, .04, 1.1] }, key: { at: [0, 18, -102.6], to: [0, 6, -70], c: 0xd8ecff, i: 5000, angle: 1.05, live: true }, hum: 1, wind: .6 },
  by: { fog: [0xe8a878, 24, 130], ambient: [0xffc8a8, .16], bright: 1, motes: { c: 0xffe0a0, s: .012, k: .5, share: .3, v: [.12, .02, .1] }, key: { at: [26, 30, -30], to: [58, 0, 0], c: 0xffb878, i: 7000, angle: .95 }, hum: .02, wind: .5 },
  olad: { fog: [0xd4d9de, 10, 46], ambient: [0xffffff, .22], bright: .95, motes: { c: 0x60ff90, s: .03, k: .5, share: .1, v: [0, .5, 0], twinkle: 1 }, key: { at: [-40, 13.4, 8], to: [-48, 0, 0], c: 0xffffff, i: 700, angle: 1.2 }, hum: 0 },
  kontor2: { fog: [0x5f6f66, 9, 48], ambient: [0xc8e8d4, .07], bright: 1.05, motes: { s: .006, k: .25, share: .4, v: [0, .1, 0] }, hum: .1, dips: 14 },
  hack: { fog: [0x0b1226, 6, 40], ambient: [0x6f8cff, .07], bright: 1.5, motes: { c: 0xffe89a, s: .03, k: .9, share: .08, v: [.05, .03, 0], twinkle: 1 }, key: { at: [36, 6.3, -57], to: [36, 0, -58], c: 0xa9c4ff, i: 260, angle: 1.4 }, hum: 0, wind: .5 },
  gem: { fog: [0x2c2f33, 14, 78], ambient: [0xffeedd, .06], bright: 1.05, motes: { c: 0xffe8c8, s: .008, k: .35, share: .5 }, key: { at: [-30, 19, -20], to: [-50, 0, 4], c: 0xffe2bc, i: 3200, angle: 1 }, hum: .5 },
  kret: { fog: [0x27323c, 24, 120], ambient: [0xa8c0dc, .07], bright: 1.05, motes: { c: 0xffffff, s: .05, k: .25, share: .3, v: [.05, -.04, .03] }, key: { at: [66, 23, 6], to: [54, 0, 0], c: 0xffeccc, i: 4200, angle: 1.12 }, hum: .7 },
  rod: { fog: [0x2a0408, 4, 34], ambient: [0xff5a48, .04], bright: 1.2, motes: { c: 0xffa080, s: .008, k: .4, share: .5 }, hum: .02, dips: 21 },
  glas: { fog: [0x06060e, 5, 34], ambient: [0x8a7cff, .04], bright: 1.35, motes: { c: 0xd8b0ff, s: .009, k: .5, share: .4 }, wander: [0xff5ab0, 30], hum: .1 },
  trapp4: { fog: [0x33302a, 7, 26], ambient: [0xffe8cc, .06], bright: 1.1, motes: { s: .006, k: .2, share: .3, v: [0, .12, 0] }, hum: .25 },
  vit: { fog: [0xffffff, 7, 19], ambient: [0xffffff, .75], bright: 1, haze: 4, motes: { k: 0, share: 0 }, key: { at: [2, 9, 9], to: [0, 0, 5], c: 0xffffff, i: 130, angle: .7 }, hum: 0 },
}
export const carId = (l, n) => `hiss ${l.id}${n}`

// steps(): hands over after every room; returns the kit: rooms (dckit.js), links between them, and where the lifts are
export function* planSteps() {
  const K = createKit(); models(K); fieldModels(K); lakeModels(K); deepModels(K); props(K); oddities(K)
  const links = {}, link = (a, b, way) => { (links[a] ??= []).push({ to: b, ...way }); (links[b] ??= []).push({ to: a, ...way }) }
  for (const id in ROOMS) {
    const spec = ROOMS[id], mood = MOOD[id]
    K.room(id, { ...spec, ambient: mood.ambient })
    const r = K.here, doors = doorsOf(id)
    if (spec.maze) {
      const { p, cols, rows } = roomGrid(spec), rnd = dice(spec.maze.seed); r.maze = { ...spec.maze, pitch: p }; r.walls = carve(cols, rows, rnd, spec.maze.loops)
      r.movers = spec.maze.movers ? pickMovers(r.walls, spec.maze.movers, rnd) : []
    }
    // (each is laid out as if its floor were at 0; the shaft goes through them all)
    if (id === 'schakt') { BUILD[id](K, r, doors); const h = r.h; for (const y of LEVELS) { r.y = 0; r.h = 9; K.at(0, y, 0, 0, () => dress(K, r, doors.filter(d => Math.abs(d.y + ROOMS.schakt.y - y) < .1))) } r.y = ROOMS.schakt.y; r.h = h } else { const y = r.y; r.y = 0; K.at(0, y, 0, 0, () => { BUILD[id](K, r, doors); dress(K, r, doors) }); r.y = y }
    // (where the ground has a shape of its own there is no floor under it)
    if (r.ground) r.floors = r.floors.filter(f => !(f.y0 === r.y && f.x0 === r.box[0] && f.x1 === r.box[1] && f.z0 === r.box[2]))
    yield id
  }
  for (const q of WAYS) { K.room(q.a); K.at(0, 0, 0, 0, () => passage(K, q.box, q.y, q.h, q.axis, q.a === 'falt' || q.a === 'by' ? {} : { lit: q.a === 'vit' ? null : 0xbfe0ff })); link(q.a, q.b, { box: q.box, y: q.y, h: q.h }) }
  // the cars: a small room each, with doors that datacenterworld.js moves
  const lifts = LIFTS.map(l => ({ ...l, stops: l.stops.map((s, n) => {
    const id = carId(l, n), e = CAR.r + CAR.gap, sn = Math.sin(s.ry), cs = Math.cos(s.ry)
    K.room(id, { id, name: 'Hissen', box: [s.x - CAR.r, s.x + CAR.r, s.z - CAR.r, s.z + CAR.r], y: s.y, h: CAR.h, plan: ROOMS[s.room].plan, ambient: [0xffe8cc, .05], car: true })
    K.at(s.x, s.y, s.z, s.ry, () => { liftCar(K, CAR, { lone: !!s.free, theme: l.id === 'E' ? 0xd8dcdf : l.id === 'C' ? 0xb99a5a : l.id === 'X' ? 0x9a6a5a : 0x9aa2a8 }); K.mark('tal', 0, CAR.dh + .13, CAR.r - .012, { w: .56, h: .19, ry: s.ry + Math.PI }) })
    // (the doorway: from the car's edge out through the wall)
    const a = CAR.r, door = [[-CAR.door / 2, a], [CAR.door / 2, e]].map(([u, v]) => [s.x + u * cs + v * sn, s.z - u * sn + v * cs]), box = [Math.min(door[0][0], door[1][0]), Math.max(door[0][0], door[1][0]), Math.min(door[0][1], door[1][1]), Math.max(door[0][1], door[1][1])]
    link(s.room, id, { box, y: s.y, h: CAR.dh, lift: l.id, stop: n, free: !!s.free })
    return { ...s, id, box, out: [sn, cs] }
  }) }))
  for (const id in links) for (const l of links[id]) if (!K.rooms[l.to]) throw new Error(`no room ${l.to}`)
  return { kit: K, rooms: K.rooms, links, lifts, PITCH }
}
export function planNow() { const g = planSteps(); let s; do { s = g.next() } while (!s.done); return s.value }

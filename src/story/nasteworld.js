// Välkommen till familjen, as it is seen and walked: what moves in the refinery while the mission goes on there
// (world/oil/oilworld.js mission:): the whistleblower and the night guard (tipworld.js), the cat with the camera (bensaworld.js), the
// keys and the door they open (keysworld.js), the camcorders with the films (camcorders.js), the warehouse's doors, the gates on the stairs that lead back up to its roof, the camera, and the piece of floor in
// the control building that isn't always there (cultworld.js: what is under it). The rules are naste.js and cult.js, the
// place is world/oil/oilstory.js and oilcult.js. Loaded with the refinery, on the way there.
import * as THREE from 'three/webgpu'
import { bufGeometry } from '../assets/oil/geometry.js'
import { PAINT, createSite, paint } from '../world/oil/oilkit.js'
import { DOORWAY, GATE_H, GATE_W, HOLE, HOLE_SPAWN, STORE, STORY_RACK, barred, gateFrame, inStore, rackStairs, shipShot } from '../world/oil/oilstory.js'
import { ground, lift } from '../world/oil/oilground.js'
import { HALL, KNEEL, PIT, UNDER } from '../world/oil/oilcult.js'
import { I } from '../world/oil/oilfurniture.js'
import { SPAWN } from '../world/oil/oilplan.js'
import { LIFT } from '../world/oil/oilside.js'
import { CRUDE_STAIRS } from '../world/oil/oilcrude.js'
import { BACK, KNEELING, OFFER, createCult } from './cult.js'
import { createSideWorld } from './sideworld.js'
import { hasCamera, hasPhotos } from './bensa.js'
import { createBensaWorld } from './bensaworld.js'
import { createKeysWorld, logbook } from './keysworld.js'
import { createReel } from './reel.js'
import { createTipWorld } from './tipworld.js'
import { createCamcorders } from './camcorders.js'
import { buildCult } from './cultworld.js'
import { LINES, lineOf } from './naste.js'

const GAZE = 2.4 // (s before the film)
const SLAM = .3, SWING = 3, WIDE = 1.75 // (seconds to slam, and to open for the night guard; how far open they stand)
// what the warehouse's doors take up, shut (from, to: through the doorway), and each leaf standing open, as a barred way
const SHUT = [-.3, .2]
const OPEN = [1, -1].map(e => {
  const dx = -Math.sin(WIDE), dz = e * Math.cos(WIDE), l = STORE.door.w / 4
  return { x: STORE.x0 - .24 + dx * l, z: STORE.door.z - e * STORE.door.w / 2 + dz * l, ux: dz, uz: -dx }
})
const DOOR = paint(0x4f6a5c, .35), RIB = paint(0x3d5348, .35)

// one piece that turns on its hinges: fn(site) builds it round them
function hung(air, fn) {
  const s = createSite(); s.chunk('m'); fn(s)
  const c = s.chunks.get('m'), g = new THREE.Group()
  for (const k of ['main', 'fine']) if (c[k].m) g.add(new THREE.Mesh(bufGeometry(c[k]), air.solid))
  return g
}
const leaf = e => s => {
  const w = STORE.door.w / 2, h = STORE.door.h
  s.box(0, .06, e * w / 2, .14, h - .1, w - .04, DOOR)
  for (let k = 0; k < 6; k++) for (const x of [-.1, .1]) s.box(x, .3, e * (k + .5) * w / 6, .08, h - .6, .3, RIB)
  for (const y of [.5, h / 2, h - .6]) for (const x of [-.12, .12]) s.box(x, y, e * w / 2, .06, .24, w - .1, PAINT.yellow)
  s.box(-.18, 1, e * (w - .35), .1, .5, .1, PAINT.dark)
}
const cage = s => {
  const w = GATE_W
  for (const z of [.03, w - .03]) s.bar(0, .1, z, 0, GATE_H, z, .07, PAINT.rail)
  for (const y of [.1, 1.3, GATE_H]) s.bar(0, y, .03, 0, y, w - .03, .06, PAINT.rail)
  for (let k = 1; k < 10; k++) s.bar(0, .1, k * w / 10, 0, GATE_H, k * w / 10, .025, PAINT.steel)
  s.box(0, 1.05, w - .18, .12, .24, .2, PAINT.red)
}

// the floor over the staircase, as the control building has it round it (oilcontrol.js, oilcontrolrooms.js)
const lid = s => { const [x0, z0, x1, z1] = PIT, x = (x0 + x1) / 2, z = (z0 + z1) / 2; s.box(x, 0, z, x1 - x0, .151, z1 - z0, PAINT.conc); s.box(x, .151, z, x1 - x0, .012, z1 - z0, I.raised) }

// M: createNaste()'s; hooks: from: the way in, 'hal' (the hole) or 'port' (the main gate); line([who, text]) said, kneel(on) the
// player kneels, or is on their feet again, photo(id or null) one taken, camera(on) whether the player has it: the cat may have, out(what, ride) out by one of the two, ride: at the wheel or in the saddle of that kind of Näste's; black(0..1): how dark it is before
// the eyes; save(); films: what shows the refinery's films (films.js); tractors(): how many the player has in Tycoon; taken(): somebody speaks, or there is a paper before the eyes;
// day: it is by day, after the mission, and the arsenic is gone: no picture is one to keep any more
export function createNasteWorld(M, hooks) {
  let ctx = null, leaves = [], gates = [], stairs = null, swung = 0, against = 9, freed = 0, floor = null, under = null, blackWas = 0, flashStep = 0
  // (moved: where the player is put down next)
  let moved = null
  const pending = []
  // what happens under the control building
  const happens = {
    tomt() { pending.push([.35, () => ctx.sound('stoneGrind')]) },
    mork() { flashStep = 0; ctx.sound('blowOut') },
    flash() { flashStep++; ctx.sound('nearer', flashStep) },
    ljus() { flashStep = 0; moved = BACK; ctx.sound('relight') },
    kna() { hooks.kneel(true) }, film() { circle.start() }, upp() { hooks.kneel(false) }, sagt() { ctx.sound('cultSworn') },
  }
  // (the film about them all, once one has been made welcome; risen: it was shown, and one is on one's feet as it ends)
  let risen = false
  const circle = createReel(hooks.films, 'under', shown => { risen = shown })
  // (how long the leader's words stay, if not as long as others': until the next, or the film)
  const STAYS = { mote: 6, bilder: OFFER.says[2][0] - OFFER.says[1][0], sagt: KNEELING.film - KNEELING.sworn }
  const cult = createCult(M.kept, what => { happens[what]?.(); if (what === 'traktorer') M.kept.tractors = hooks.tractors?.() ?? 0; const l = lineOf(what, M.kept.tractors ?? 0); if (l) hooks.line(l, STAYS[what] ?? 4.4); hooks.save() }, () => circle.busy)
  // the whistleblower, the changing room and the night guard; and what else there is to do here
  const tip = createTipWorld(M, hooks)
  // the cat with the camera
  const bensa = createBensaWorld(M, { ...hooks, home: () => keys.home(), taken: () => cams.busy || tip.busy || side.busy !== null || cult.kneeling || cult.dark || !!hooks.taken?.() })
  // the keys to the control building, and the door they open
  const keys = createKeysWorld(M, { ...hooks, taken: () => cams.busy || tip.busy || cult.kneeling || cult.dark || !!hooks.taken?.() })
  // the camcorders, each with its film
  const cams = createCamcorders(hooks.films)
  const side = createSideWorld(M.kept.side, { ...hooks, line: (l, secs) => hooks.line(l, secs), topped: () => M.kept.up, full: () => bensa.full, taken: () => cams.busy || tip.busy || cult.kneeling || cult.dark || cult.black > 0 || !!hooks.taken?.() }), look = { cam: null }
  const eye = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, feet = { x: 0, y: 0, z: 0, yaw: 0 }
  function pose() {
    // (they come round faster and faster, hit the frame and give a little)
    const k = swung < 1 ? swung * swung : 1 - .02 * Math.sin(Math.min(1, (swung - 1) * 3) * Math.PI), a = WIDE * (1 - k)
    leaves[0].rotation.y = -a; leaves[1].rotation.y = a
    for (const g of gates) g.rotation.y = g.shut - freed * 1.9
  }
  // said once, however long one goes on trying (against: how long since the last try)
  const stopped = words => { if (against > 1) hooks.line(words, 3); against = 0 }
  // out of the warehouse's doors, a body at o: through them nobody comes once they are shut, and open they stand out into the yard
  function doors(o, y, r) {
    if (y >= STORE.door.h) return false
    if (M.shut) return barred(o, DOORWAY, ...SHUT, STORE.door.w / 2, r, o.x < DOORWAY.x ? -1 : 1)
    let hit = false
    for (const l of OPEN) hit = barred(o, l, -.15, .15, STORE.door.w / 4, r) || hit
    return hit
  }
  // the two flights behind the barred gates: up to the pipe rack, and up the distillation unit's column
  const onStairs = (o, y, r) => {
    const up = y - lift(stairs.x, stairs.z), a = up < 5.5 && barred(o, stairs, -.35, up < 2.4 ? 1.7 : 8, up < 2.4 ? .72 : 2.2, r)
    return y < 5.5 && barred(o, CRUDE_STAIRS, -.35, y < 2.4 ? 1.7 : 8, y < 2.4 ? .72 : 1.4, r) || a
  }
  const openFloor = () => { floor.visible = !cult.open; ctx.site.under.lid.y = cult.open ? -99 : .15 }
  return {
    spawn: hooks.from === 'port' ? SPAWN : { ...HOLE_SPAWN, y: ground(HOLE_SPAWN.x, HOLE_SPAWN.z) }, racks: [STORY_RACK],
    dress() {},
    // ctx: { scene, air, site, reduce, rides, sound }
    start(c) {
      ctx = c
      const { x0, door } = STORE
      leaves = [1, -1].map(e => { const g = hung(c.air, leaf(e)); g.position.set(x0 - .24, 0, door.z - e * door.w / 2); c.scene.add(g); return g })
      stairs = rackStairs(c.site)
      gates = [stairs, CRUDE_STAIRS].map(q => {
        // (its frame stands before the lowest step, and the leaf hangs in that by one side)
        const g = hung(c.air, cage), f = hung(c.air, gateFrame), h = GATE_W / 2; g.shut = Math.atan2(-q.uz, q.ux)
        f.position.set(q.x - q.ux * .3, lift(q.x, q.z), q.z - q.uz * .3); f.rotation.y = g.shut; c.scene.add(f)
        g.position.set(q.x - q.ux * .3 + q.uz * h, lift(q.x, q.z), q.z - q.uz * .3 - q.ux * h); c.scene.add(g); return g
      })
      floor = hung(c.air, lid); c.scene.add(floor); openFloor()
      under = buildCult(c, cult)
      side.start(c); tip.start(c); bensa.start(c); keys.start(c)
      // (gone on with further in: the doors have slammed already, or the gate is open)
      swung = M.shut ? 1.34 : 0; freed = M.barred ? 0 : 1
      pose()
    },
    // a spot that isn't to be used now: the way out through the gate, and the ship at the jetty, which is shut
    off: s => s.id === 'exit' || s.id === 'ship' || s.id === 'kna' && !cult.may || s.id === 'loggbok' && M.done || s.id === 'film' && (cult.kneeling || cams.off(s.film)) || tip.off(s) || bensa.off(s) || keys.off(s) || side.off(s),
    use(s) {
      if (s.id === 'kna' && cult.kneel()) return { sit: [KNEEL.x, KNEEL.y + KNEEL.eye, KNEEL.z], yaw: Math.PI, pitch: KNEEL.pitch, kneel: true }
      if (s.id === 'loggbok') { ctx.sound('page'); hooks.paper(logbook()); cult.read(); return true }
      if (s.id === 'film') return cams.watch(s.film)
      return tip.use(s) || bensa.use(s) || keys.use(s) || side.use(s)
    },
    // at the gate: out through it, on foot or at the wheel, once one may
    gate: (ride, paint) => M.free ? hooks.out('port', ride, paint) : stopped(LINES.uppgift),
    // where the barred flight is (tests: start needs a scene)
    gateAt(s) { stairs = s },
    // the same for whoever looks for a way (world/oil/oilway.js): nothing is said, and it changes nothing
    shut(o, y, r) { return doors(o, y, r) || M.barred && !!stairs && onStairs(o, y, r) || keys.shut(o, y, r) },
    lift: () => M.kept.up ? { ...LIFT, y0: ctx.site.cage.y0, y1: ctx.site.cage.y1 } : null,
    tip, bensa, keys, cams,
    // the warehouse's doors alone (the camera behind a van)
    doors(x, z, y, r, out) { out.x = x; out.z = z; return doors(out, y, r) },
    // nobody walks or drives through the doors, nor up behind the barred gate
    push(x, z, y, r, out) {
      out.x = x; out.z = z
      let hit = doors(out, y, r)
      // (nor does anybody come down on the flight behind it, jumping from the walkway over there)
      if (M.barred && stairs) hit = onStairs(out, y, r) || hit
      // (nor out through the hole before the mission lets one: naste.js free)
      if (!M.free && Math.abs(out.x - HOLE.x) < HOLE.w && out.z > HOLE.z - .1 - r && out.z < HOLE.z + 2) { out.z = HOLE.z - .1 - r; hit = true; stopped(LINES.uppgift) }
      hit = tip.push(out, y, r) || hit
      hit = cult.push(out, y, r) || hit
      hit = bensa.push(out, y, r) || hit
      hit = keys.shut(out, y, r) || hit
      return hit && out
    },
    // what the cat in the van turns its wheel by
    paws: (dt, q, s) => bensa.paws(dt, q, s),
    // in the drum under the pipe, bowling or at the pool table: the player's hands and eyes are the game's
    get lens() { return side.lens }, get clicks() { return side.clicks }, letGo: () => side.letGo(), drop: () => side.drop(),
    get tub() { return side.tub },
    get liftState() { return side.liftState },
    control: (dt, input, eyes, view) => side.control(dt, input, eyes, view), get busy() { return side.busy }, press: () => side.press(), quit: () => side.quit(),
    // (on one's knees there is no getting up)
    get seated() { return cult.kneeling }, get risen() { return risen },
    get under() { return eye.y < UNDER - 1.5 }, below: o => o === under.group || o === under.abyss || o.name === 'footsteps',
    get chant() { return !cult.open || cult.dark || eye.y > .5 ? 0 : eye.y > UNDER ? .12 : Math.max(.2, Math.min(1, 1.25 - Math.hypot(eye.x - HALL.x, eye.z - HALL.z) / 34)) },
    cult,
    // a picture with the player's own camera, of what they are looking at
    shoot() {
      if (cult.kneeling || !hasCamera(M.kept)) return null
      if (cult.dark || cult.open && eye.y < HALL.eaves + 2) { if (cult.flash(feet)) { hooks.photo(null, true); return 'mote' } if (cult.dark) return null }
      const shows = hooks.day ? 'none' : inStore(eye.x, eye.z, eye.y) ? 'fat' : shipShot(eye), said = shows === 'good' ? 'skepp' : shows === 'none' ? null : shows, had = hasPhotos(M.kept), keep = M.shoot(said)
      hooks.photo(keep ? said : null)
      // (it is said of one to keep; where to go for a better one is in Dagbok)
      if (keep) { ctx?.sound('photoKeep'); hooks.line(LINES[!had && hasPhotos(M.kept) ? 'klart' : said], 6) }
      return said
    },
    // in the hole one is out: the ground ends at the fence, for a ride's front wheels too
    through(dt, me, ride = null) {
      against += dt
      if (M.free && me.z > HOLE.z - .2 - (ride ? ride.K.front + .5 : 0) && Math.abs(me.x - HOLE.x) < HOLE.w / 2 && me.y > UNDER) hooks.out('hal')
    },
    // from where, and which way, the player looks
    see(eyes, me) { eye.x = eyes.x; eye.y = eyes.y; eye.z = eyes.z; eye.yaw = me.yaw; eye.pitch = me.pitch; feet.x = me.x; feet.y = me.y; feet.z = me.z; feet.yaw = me.yaw },
    update(dt, clock, eyes, camera, me, ride, held) {
      look.cam = camera; side.update(dt, clock, eyes, camera, me, ride, held)
      this.see(eyes, me)
      M.at(me.x, me.z, me.y)
      tip.update(dt, clock, eyes, me, ride, !!hooks.taken?.())
      bensa.update(dt, clock, eyes, camera, me, ride, held)
      keys.update(dt, eyes)
      this.through(dt, me, ride)
      circle.step(dt)
      // (the film under the control building has the same player)
      cams.step(dt, me, !circle.busy && !cult.kneeling && !this.under)
      cult.update(dt, feet, !!hooks.taken?.())
      // (fetched while the leader speaks, and let go of if one leaves without having knelt)
      if (!circle.busy) circle.near(cult.speaking ? 0 : 9, 1)
      // (the film begins in the kneeling one's own view: the eyes are drawn back to the leader before it)
      if (cult.kneeling && cult.knelt > KNEELING.film - GAZE && cult.knelt <= KNEELING.film) { const k = Math.min(1, dt * 4); me.yaw += Math.atan2(Math.sin(Math.PI - me.yaw), Math.cos(Math.PI - me.yaw)) * k; me.pitch += (KNEEL.pitch - me.pitch) * k }
      if (moved) { Object.assign(me, moved, { pitch: 0 }); moved = null }
      if (floor.visible === cult.open) openFloor()
      for (let i = pending.length; i--;) if ((pending[i][0] -= dt) <= 0) pending.splice(i, 1)[0][1]()
      if (cult.black !== blackWas) hooks.black(blackWas = cult.black)
      under.update(dt, clock, eyes, camera, this.under)
      const was = swung, free = freed
      // (a van or bicycle left in the doorway is swept out of it)
      if (M.shut && !swung) ctx.rides?.clear(DOORWAY, ...SHUT, STORE.door.w / 2, SLAM)
      if (M.shut && swung < 1.34) { swung = Math.min(1.34, swung + dt / SLAM); if (was < 1 && swung >= 1) { ctx.sound('slam', { x: DOORWAY.x, y: 3.5, z: DOORWAY.z, ref: 18 }) } }
      // (opened by the night guard, slowly)
      if (!M.shut && swung) swung = Math.max(0, Math.min(1, swung) - dt / SWING)
      if (!M.barred && freed < 1) freed = Math.min(1, freed + dt)
      if (was !== swung || free !== freed) pose()
      // (the blow is felt)
      if (swung >= 1 && swung < 1.34 && !ctx.reduce) me.pitch += Math.sin(swung * 90) * .006
    },
    dispose() { under?.dispose(); side.dispose(); tip.dispose(); keys.dispose() },
  }
}

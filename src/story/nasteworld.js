// Välkommen till familjen, as it is seen and walked: what moves in the refinery while the mission goes on there
// (world/oilworld.js mission:): the warehouse's doors, the gate on the rack's stairs, and the camera. The rules are naste.js,
// the place is world/oilstory.js. Loaded with the refinery, on the way there.
import * as THREE from 'three/webgpu'
import { bufGeometry } from '../assets/oil/geometry.js'
import { PAINT, createSite, paint } from '../world/oilkit.js'
import { DOORWAY, HOLE_SPAWN, STORE, STORY_RACK, barred, inStore, rackStairs, shipShot } from '../world/oilstory.js'
import { ground, lift } from '../world/oilground.js'

const SLAM = .3, WIDE = 1.75 // (seconds; how far open they stand)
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
  for (const z of [0, 1.3]) s.bar(0, .1, z, 0, 2.5, z, .07, PAINT.rail)
  for (const y of [.1, 1.3, 2.5]) s.bar(0, y, 0, 0, y, 1.3, .06, PAINT.rail)
  for (let k = 1; k < 10; k++) s.bar(0, .1, k * .13, 0, 2.5, k * .13, .025, PAINT.steel)
  s.box(0, 1.05, 1.12, .12, .24, .2, PAINT.red)
}

// M: createNaste()'s; hooks: line([who, text]) said, goal() to be told again, photo(id or null) one taken, out() out through
// the hole
export function createNasteWorld(M, hooks) {
  let ctx = null, leaves = [], gate = null, stairs = null, swung = 0, told = false, freed = 0
  const eye = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }
  function pose() {
    // (they come round faster and faster, hit the frame and give a little)
    const k = swung < 1 ? swung * swung : 1 - .02 * Math.sin(Math.min(1, (swung - 1) * 3) * Math.PI), a = WIDE * (1 - k)
    leaves[0].rotation.y = -a; leaves[1].rotation.y = a
    gate.rotation.y = gate.shut - freed * 1.9
  }
  return {
    spawn: { ...HOLE_SPAWN, y: ground(HOLE_SPAWN.x, HOLE_SPAWN.z) }, racks: [STORY_RACK],
    dress() {},
    // ctx: { scene, air, site, reduce, sound }
    start(c) {
      ctx = c
      const { x0, door } = STORE
      leaves = [1, -1].map(e => { const g = hung(c.air, leaf(e)); g.position.set(x0 - .24, 0, door.z - e * door.w / 2); c.scene.add(g); return g })
      stairs = rackStairs(c.site)
      gate = hung(c.air, cage); gate.shut = Math.atan2(-stairs.uz, stairs.ux)
      gate.position.set(stairs.x - stairs.ux * .3 + stairs.uz * .65, lift(stairs.x, stairs.z), stairs.z - stairs.uz * .3 - stairs.ux * .65); c.scene.add(gate)
      pose()
    },
    // a spot that isn't to be used now: the way out through the gate, and the jokes on the jetty, which is shut
    off: s => s.id === 'exit' || s.id === 'ship' || s.id === 'quayhut',
    use(s) { if (s.id !== 'hal') return false; hooks.out(); return true },
    leaving: () => false,
    // nobody walks through the shut doors, nor up behind the barred gate
    push(x, z, y, r, out) {
      out.x = x; out.z = z
      let hit = M.shut && y < STORE.door.h && barred(out, DOORWAY, -.3, .2, STORE.door.w / 2, r, x < DOORWAY.x ? -1 : 1)
      if (M.barred && stairs && y < 2.4 + lift(stairs.x, stairs.z)) hit = barred(out, stairs, -.35, 1.7, .72, r) || hit
      return hit && out
    },
    breath: () => 1,
    seated: false,
    // a picture with the player's own camera, of what they are looking at
    shoot() {
      const shows = inStore(eye.x, eye.z, eye.y) ? 'fat' : shipShot(eye), said = shows === 'good' ? 'skepp' : shows === 'none' ? null : shows, keep = M.shoot(said)
      hooks.photo(keep ? said : null)
      return said
    },
    update(dt, clock, eyes, camera, me) {
      eye.x = eyes.x; eye.y = eyes.y; eye.z = eyes.z; eye.yaw = me.yaw; eye.pitch = me.pitch
      if (!told) { told = true; hooks.goal() }
      if (M.at(me.x, me.z, me.y)) hooks.goal()
      const was = swung, free = freed
      if (M.shut && swung < 1.34) { swung = Math.min(1.34, swung + dt / SLAM); if (was < 1 && swung >= 1) ctx.sound('slam') }
      if (!M.barred && freed < 1) freed = Math.min(1, freed + dt)
      if (was !== swung || free !== freed) pose()
      // (the blow is felt)
      if (swung >= 1 && swung < 1.34 && !ctx.reduce) me.pitch += Math.sin(swung * 90) * .006
    },
    dispose() {},
  }
}

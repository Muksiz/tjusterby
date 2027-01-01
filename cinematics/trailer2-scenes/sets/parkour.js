// The run through Borgå simhall, in first person: a real one. The game's own physics (src/story/parkour.js) carry the runner, who only
// turns towards the next pontoon and jumps, as tests/parkour.test.js does. Three rooms of it, cut together.
import * as THREE from 'three/webgpu'
import { createParkour } from '../../../src/story/parkour.js'
import { loadTown } from '../../../src/story/view.js'
import { buildBathWorld } from '../../../src/world/bath/bathworld.js'
import { daylight } from '../../../src/world/sky.js'
import { STEP, clockwork, gameRenderer } from '../guest.js'

// [the checkpoint the run starts from (courses.js), seconds run before the cut, seconds shown, the hour]
const CUTS = [[594, 2.75, 2.5, .45], [306, 2.2, 2.4, .47], [783, 2.4, 2.6, .9]]
export async function init({ width, height }) {
  const renderer = await gameRenderer({ width, height }, 17), land = await loadTown(), keys = { held: new Set(), jump: false }
  const parkour = createParkour({}, () => {}, false)
  const world = await buildBathWorld({
    el: renderer.domElement, keys, renderer, parkour, surroundings: land && { ...land, season: 'summer' },
    onExit() {}, onState() {}, onSound() {},
  })
  const cam = new THREE.PerspectiveCamera(70, width / height, .07, 400)
  const starts = CUTS.map((_, i) => CUTS.slice(0, i).reduce((s, c) => s + c[2], 0))
  let cut = -1, head = 0
  const run = clockwork(() => {
    const [checkpoint] = CUTS[cut]
    parkour.back({ version: 1, checkpoint, elapsed: 60 })
    head = null
  }, t => {
    const me = parkour.feet, next = parkour.pads[parkour.at + 1]
    if (next) {
      const dx = me.x - next.cx, dz = me.z - next.cz, d = Math.hypot(dx, dz)
      if (d > .15) me.yaw = Math.atan2(dx, dz)
      keys.held.clear(); if (d > .18) keys.held.add('fwd')
      keys.jump = true
    }
    const day = daylight(CUTS[cut][3])
    world.update(t, STEP, cam, { tod: CUTS[cut][3], sun: day.dir, night: day.night, twilight: day.twilight })
  })
  const forward = new THREE.Vector3(), euler = new THREE.Euler()
  return {
    renderer,
    dispose() { world.dispose(); renderer.dispose() },
    async frame(_u, s) {
      const n = Math.max(0, starts.findLastIndex(a => s >= a - 1e-4)), fresh = n !== cut
      if (fresh) { cut = n; await run(-1) }
      const t = CUTS[n][1] + s - starts[n]
      // (the runner's look snaps from one pontoon to the next: the camera's follows, a little behind and a little down)
      if (head === null) await run(Math.max(0, t - .5))
      for (let q = Math.max(0, t - .5); q <= t + 1e-6; q += STEP) { await run(q); const y = parkour.feet.yaw; head = head === null ? y : head + Math.atan2(Math.sin(y - head), Math.cos(y - head)) * .085 }
      cam.getWorldDirection(forward)
      cam.fov = world.fov + 2
      cam.rotation.copy(euler.set(-.1, head, (parkour.roll ?? 0) + .25 * Math.atan2(Math.sin(head - parkour.feet.yaw), Math.cos(head - parkour.feet.yaw)) * .3, 'YXZ'))
      cam.updateProjectionMatrix(); cam.updateMatrixWorld()
      renderer.render(world.scene, cam)
    },
  }
}

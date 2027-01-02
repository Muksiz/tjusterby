// The run through Borgå simhall, in first person: a real one. The game's own physics (src/story/parkour.js) carry the runner, who is
// played by the tests' bot (scripts/lib/parkourbot.js): bunnyhops and surf ramps. Three rooms of it, cut together.
import * as THREE from 'three/webgpu'
import { createParkour } from '../../../src/story/parkour.js'
import { loadTown } from '../../../src/story/view.js'
import { buildBathWorld } from '../../../src/world/bath/bathworld.js'
import { createBather } from '../../../src/world/bath/bathplan.js'
import { createBathEnv } from '../../../src/world/bath/bathsolids.js'
import { sections } from '../../../src/world/bath/courses.js'
import { play } from '../../../scripts/lib/parkourbot.js'
import { daylight } from '../../../src/world/sky.js'
import { STEP, clockwork, gameRenderer } from '../guest.js'

// [the room, run from the green tile before it, seconds run before the cut, seconds shown, the hour]
const CUTS = [['kanal', 2.2, 2.5, .45], ['manet', 3.6, 2.4, .47], ['hall', 5, 2.6, .9]], TICK = 1 / 120
// what the bot holds and where it looks, tick by tick
function record([room, before, shown]) {
  const run = createParkour({}, () => {}), me = createBather(), out = [], from = start(room)
  run.attach(me); run.back(from)
  play(run, me, createBathEnv(), { rate: 2.2, time: before + shown + .5, onStep: (_e, input) => out.push({ ...input, yaw: me.yaw }) })
  return { from, out }
}
const start = room => ({ version: 2, checkpoint: sections.find(s => s.room === room).first - 1, elapsed: 60 })
export async function init({ width, height }) {
  const renderer = await gameRenderer({ width, height }, 17), land = await loadTown(), keys = { held: new Set(), jump: false }
  const parkour = createParkour({}, () => {}, false), tick = parkour.tick, tapes = CUTS.map(record)
  let tape, at = 0, due = 0
  parkour.tick = (dt, _keys, env) => {
    let event
    for (due += dt; due > TICK - 1e-9; due -= TICK) { const k = tape.out[Math.min(at++, tape.out.length - 1)]; parkour.feet.yaw = k.yaw; event = tick(TICK, k, env) || event }
    return event
  }
  const world = await buildBathWorld({
    el: renderer.domElement, keys, renderer, parkour, surroundings: land && { ...land, season: 'summer' },
    onExit() {}, onState() {}, onSound() {},
  })
  const cam = new THREE.PerspectiveCamera(70, width / height, .07, 400)
  const starts = CUTS.map((_, i) => CUTS.slice(0, i).reduce((s, c) => s + c[2], 0))
  let cut = -1, head = 0
  const run = clockwork(() => {
    tape = tapes[cut]; at = due = 0
    parkour.back(tape.from)
    head = null
  }, t => {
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
      // (the bot turns as fast as a hand does, then not at all: the camera's look follows, a little behind and a little down)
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

// The whistleblower, the workwear and the night guard as they are seen and heard (rules: tipster.js, places:
// world/oil/oilsafety.js): the two people, who stay where they are, and the clothes on their hook. Part of nasteworld.js,
// loaded with the refinery. By day, once the mission is done, none of them is there.
import * as THREE from 'three/webgpu'
import { bakeModel, bufGeometry } from '../assets/oil/geometry.js'
import { part } from '../assets/oil/animals.js'
import { createWalker } from '../assets/people/walker.js'
import { merge } from '../world/kit.js'
import { paint } from '../world/oil/oilkit.js'
import { lift } from '../world/oil/oilground.js'
import { STORE } from '../world/oil/oilstory.js'
import { BUTTON, CLOTHES, GUARD, ROOM, WAITS } from '../world/oil/oilsafety.js'
import { TIP_LINES, createGuard, createTipster, met } from './tipster.js'

const { hypot, abs, min, max, PI, sin, cos, atan2 } = Math
// the eyes shut for a moment as the clothes go on (s): shutting, shut, opening
const BLINK = [.08, .1, .16]
const SEES = 80, ROUND = .3 // (how far off they are drawn, and how much room each takes)
const BLUE = paint(0x1f4b8f, .15), NAVY = paint(0x1b2f57, .15), BAND = paint(0xf2c61f, .3)

// M: naste.js's; hooks: nasteworld.js's: line, save, black
export function createTipWorld(M, hooks) {
  const K = M.kept
  let ctx = null, him = null, guard = null, clothes = null, blink = null
  const tip = createTipster(K, what => { hooks.line(TIP_LINES[what], 6); hooks.save() })
  const post = createGuard(K, () => { ctx?.sound('doorMotor', { x: STORE.x0, y: 3.5, z: STORE.door.z, ref: 18 }); hooks.save() })
  function blinking(dt) {
    if (!blink) return
    const [a, b, c] = BLINK, t = blink.t += dt
    hooks.black(t < a ? t / a : t < a + b ? 1 : max(0, 1 - (t - a - b) / c))
    if (t >= a) clothes.visible = false
    if (t >= a + b + c) { blink = null; hooks.black(0) }
  }
  const mesh = parts => new THREE.Mesh(bakeModel(new THREE.Mesh(merge(parts), new THREE.MeshBasicMaterial({ vertexColors: true })), { gloss: .15 }), ctx.air.solid)
  const thing = fn => { const g = new THREE.Group(); for (const b of part(fn)) if (b.m) g.add(new THREE.Mesh(bufGeometry(b), ctx.air.solid)); ctx.scene.add(g); return g }
  const turn = (r, to, k) => { r.rotation.y += atan2(sin(to - r.rotation.y), cos(to - r.rotation.y)) * min(1, k) }
  return {
    // ctx: nasteworld.js's
    start(c) {
      ctx = c
      if (M.done) return
      const y = lift(ROOM.x, ROOM.z) + ROOM.floor // (as the ground is in the story)
      c.site.spots.push({ id: 'arbetsklader', x: CLOTHES.x, y, z: CLOTHES.z + .75, label: 'Ta kläderna', r: 1.5 })
      // the jacket, the trousers and the helmet, on one hook
      clothes = thing(s => {
        s.rbox(0, .92, .1, .46, .66, .16, .06, BLUE, { puff: .015 }); for (const e of [-1, 1]) { s.bar(e * .2, 1.5, .1, e * .3, .98, .1, .12, BLUE); s.bar(e * .28, 1.1, .1, e * .29, 1.04, .1, .13, BAND) }
        for (const v of [1.04, 1.26]) s.box(0, v, .1, .475, .06, .175, BAND)
        for (const e of [-1, 1]) { s.bar(e * .1, .94, .08, e * .11, .3, .08, .15, NAVY); s.bar(e * .11, .5, .08, e * .11, .44, .08, .16, BAND) }
        s.lathe(0, 1.72, .12, [[.17, 0], [.16, .06], [.11, .13], [0, .17]], BAND, { seg: 18 }); s.lathe(0, 1.715, .12, [[0, .005], [.21, 0], [.21, .015], [.17, .025]], BAND, { seg: 18 })
      })
      clothes.position.set(CLOTHES.x, y, CLOTHES.z); clothes.visible = !met(K)
      // (no glasses, a grey beard; the guard is an older hand)
      him = createWalker(mesh, 2, { hair: 0x8d8a86, beard: 0x8d8a86, glasses: false }); guard = createWalker(mesh, 5, { hair: 0x6b4a2a })
      him.root.name = 'visselblasaren'; guard.root.name = 'vakten'
      c.scene.add(him.root, guard.root)
      him.root.position.set(WAITS.x, WAITS.y, WAITS.z)
      guard.root.position.set(GUARD.x, lift(GUARD.x, GUARD.z), GUARD.z); guard.root.rotation.y = GUARD.a
    },
    tip, guard: post,
    off: s => s.id === 'arbetsklader' && (M.done || met(K)),
    use(s) {
      if (s.id !== 'arbetsklader' || !tip.dress()) return false
      ctx.sound('zip'); blink = { t: 0 }; hooks.save()
      return true
    },
    get busy() { return !!blink },
    // nobody walks through either of them
    push(o, y, r) {
      if (M.done) return false
      let hit = false
      for (const [p, up] of [[GUARD, y < 2], [WAITS, abs(y - WAITS.y) < 1.5]]) { const dx = o.x - p.x, dz = o.z - p.z, d = hypot(dx, dz); if (up && d < ROUND + r && d > 1e-4) { o.x = p.x + dx / d * (ROUND + r); o.z = p.z + dz / d * (ROUND + r); hit = true } }
      return hit
    },
    // ride: what the player rides, or null; talking: something is said, or has their hands
    update(dt, t, eyes, me, ride, talking) {
      blinking(dt)
      if (M.done) return
      tip.step(dt, me, { free: !ride && !talking })
      const r = him.root
      r.visible = hypot(eyes.x - WAITS.x, eyes.y - WAITS.y, eyes.z - WAITS.z) < SEES
      if (r.visible) { turn(r, hypot(me.x - WAITS.x, me.z - WAITS.z) < 12 && abs(me.y - WAITS.y) < 8 ? atan2(me.x - WAITS.x, me.z - WAITS.z) : PI, dt * 4); him.pose({ t }) }
      watch(dt, t, eyes, me)
    },
    dispose() {},
  }
  function watch(dt, t, eyes, me) {
    const near = min(hypot(me.x - GUARD.x, me.z - GUARD.z), hypot(me.x - STORE.x0 + 1, me.z - STORE.door.z)), r = guard.root
    // (seen from outside only: not once one is in there, or on the roof)
    post.step(dt, me.y < 4 && me.x < STORE.x0 ? near : 99)
    r.visible = hypot(eyes.x - GUARD.x, eyes.z - GUARD.z) < SEES
    if (!r.visible) return
    // (turned to whoever is near, and to the button as he presses it)
    turn(r, post.does === 'trycker' ? atan2(BUTTON.x - GUARD.x, BUTTON.z - GUARD.z) + .5 : near < 9 && me.x < STORE.x0 ? atan2(me.x - GUARD.x, me.z - GUARD.z) : GUARD.a, dt * 4)
    guard.pose({ does: post.does, k: post.k, t })
  }
}

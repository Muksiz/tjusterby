// The whistleblower, the changing room and the night guard as they are seen and heard (rules: tipster.js, places:
// world/oil/oilsafety.js): the two people, the room's door, the clothes on their hook and the television. Part of
// nasteworld.js, loaded with the refinery. By day, once the mission is done, the room stands open and empty.
import * as THREE from 'three/webgpu'
import { texture, uniform, vec4 } from 'three/tsl'
import { bakeModel, bufGeometry } from '../assets/oil/geometry.js'
import { part } from '../assets/oil/animals.js'
import { createWalker } from '../assets/people/walker.js'
import { merge } from '../world/kit.js'
import { waySteps } from '../world/footway.js'
import { PAINT as C, paint } from '../world/oil/oilkit.js'
import { I } from '../world/oil/oilfurniture.js'
import { lift } from '../world/oil/oilground.js'
import { STORE, barred } from '../world/oil/oilstory.js'
import { BUTTON, CLOTHES, DOOR, DOORWAY, GUARD, HIS, ROOM, SEAT, TV, WAITS } from '../world/oil/oilsafety.js'
import { drawTelly } from './papers.js'
import { STANDS, TIP_LINES, TIP_SPOTS, createGuard, createTipster, met } from './tipster.js'

const { hypot, min, max, PI, sin, atan2 } = Math
// the eyes shut for a moment as the clothes go on, and a little longer where a film was to have been (s): shutting, shut, opening
const BLINK = [.08, .1, .16], LONG = [.35, .9, .6]
const AJAR = 1.75, SEES = 80
const BLUE = paint(0x1f4b8f, .15), NAVY = paint(0x1b2f57, .15), BAND = paint(0xf2c61f, .3)

// M: naste.js's; hooks: nasteworld.js's: line, save, black, films
export function createTipWorld(M, hooks) {
  const K = M.kept, films = hooks.films ?? { state: () => 'saknas', play: async () => {}, drop() {} }, throws = []
  let ctx = null, y0 = lift(ROOM.x, ROOM.z), him = null, guard = null, door = null, clothes = null, telly = null, swung = 0, finding = false, blink = null
  // (points: the way down; halfway: the page was loaded again on it; worn: the clothes are gone from their hook)
  let points = null, halfway = K.tip === 'vag', worn = true
  const glow = uniform(1)
  const tip = createTipster(K, films, (what, shown) => {
    if (TIP_LINES[what]) hooks.line(TIP_LINES[what], 6)
    if (what === 'last') ctx?.sound('locker')
    // (a film ends in black by itself)
    if (what === 'slut') { if (shown) after(); else shut(LONG, after) }
    hooks.save()
  })
  const post = createGuard(K, () => { ctx?.sound('grind'); hooks.save() })
  const after = () => { ctx?.sound('locker'); telly?.show(true); if (him) him.root.visible = false }
  // the eyes shut for so long (how: BLINK or LONG), what() while they are
  function shut(how, what) { blink = { t: 0, how, what } }
  function blinking(dt) {
    if (!blink) return
    const { how: [a, b, c] } = blink, t = blink.t += dt
    if (t >= a && blink.what) { const f = blink.what; blink.what = null; f() }
    hooks.black(t < a ? t / a : t < a + b ? 1 : max(0, 1 - (t - a - b) / c))
    if (t >= a + b + c) { blink = null; hooks.black(0) }
  }
  const mesh = parts => new THREE.Mesh(bakeModel(new THREE.Mesh(merge(parts), new THREE.MeshBasicMaterial({ vertexColors: true })), { gloss: .15 }), ctx.air.solid)
  const thing = fn => { const g = new THREE.Group(); for (const b of part(fn)) if (b.m) g.add(new THREE.Mesh(bufGeometry(b), ctx.air.solid)); ctx.scene.add(g); return g }
  function screen() {
    const c = document.createElement('canvas'); drawTelly(c, met(K))
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; throws.push(t)
    const m = ctx.air.material(); m.colorNode = vec4(texture(t).rgb.mul(glow), 1)
    const o = new THREE.Mesh(new THREE.PlaneGeometry(TV.w, TV.h), m); o.position.set(TV.x + .012, y0 + TV.y, TV.z); o.rotation.y = PI / 2; ctx.scene.add(o)
    o.show = over => { drawTelly(c, over); t.needsUpdate = true }
    return o
  }
  const isShut = () => !M.done && tip.shut
  const W = {
    // ctx: nasteworld.js's, and way: how one walks here (oilworld.js)
    start(c) {
      ctx = c; y0 = lift(ROOM.x, ROOM.z) // (as the ground is in the story)
      for (const s of TIP_SPOTS) c.site.spots.push({ id: s.id, x: s.at.x, y: y0 + ROOM.floor, z: s.at.z + s.dz, label: s.label, r: s.r })
      door = thing(s => { s.box(DOOR.w / 2, .02, 0, DOOR.w - .04, DOOR.h - .04, .06, I.blue); s.box(DOOR.w / 2, 1.35, 0, .4, .5, .07, C.dark); for (const e of [-1, 1]) s.bar(DOOR.w - .2, 1.02, e * .07, DOOR.w - .08, 1.02, e * .07, .03, I.chrome) })
      door.position.set(DOOR.x - DOOR.w / 2, y0 + ROOM.floor, DOOR.z); swung = isShut() ? 0 : 1; hang()
      telly = screen()
      if (M.done) return
      // the jacket, the trousers and the helmet, on one hook
      clothes = thing(s => {
        s.rbox(0, .92, .1, .46, .66, .16, .06, BLUE, { puff: .015 }); for (const e of [-1, 1]) { s.bar(e * .2, 1.5, .1, e * .3, .98, .1, .12, BLUE); s.bar(e * .28, 1.1, .1, e * .29, 1.04, .1, .13, BAND) }
        for (const v of [1.04, 1.26]) s.box(0, v, .1, .475, .06, .175, BAND)
        for (const e of [-1, 1]) { s.bar(e * .1, .94, .08, e * .11, .3, .08, .15, NAVY); s.bar(e * .11, .5, .08, e * .11, .44, .08, .16, BAND) }
        s.lathe(0, 1.72, .12, [[.17, 0], [.16, .06], [.11, .13], [0, .17]], BAND, { seg: 18 }); s.lathe(0, 1.715, .12, [[0, .005], [.21, 0], [.21, .015], [.17, .025]], BAND, { seg: 18 })
      })
      clothes.position.set(CLOTHES.x, y0 + ROOM.floor, CLOTHES.z)
      // (no glasses, a grey beard; the guard is an older hand)
      him = createWalker(mesh, 2, { hair: 0x8d8a86, beard: 0x8d8a86, glasses: false }); guard = createWalker(mesh, 5, { hair: 0x6b4a2a })
      him.root.name = 'visselblasaren'; guard.root.name = 'vakten'
      c.scene.add(him.root, guard.root)
      guard.root.position.set(GUARD.x, lift(GUARD.x, GUARD.z), GUARD.z); guard.root.rotation.y = GUARD.a
      if (c.way) this.find(c.way.walk)
    },
    // the way down from the tower, as the player could walk it themselves, once the changing room is open
    find(walk) {
      if (met(K)) return
      finding = true
      const it = waySteps(walk, WAITS, [{ x: STANDS.x, z: STANDS.z, y: y0 + ROOM.floor, r: .3 }])
      let s; do s = it.next(); while (!s.done)
      finding = false
      if (s.value.there) tip.way = points = s.value.points
      else console.error('no way from the tower to the changing room')
      return s.value
    },
    tip, guard: post,
    off: s => s.id === 'arbetsklader' ? K.tip !== 'rum' : s.id === 'filmsoffa' ? K.tip !== 'klader' || tip.sat : false,
    use(s) {
      if (s.id === 'arbetsklader') { if (tip.dress()) { ctx.sound('zip'); worn = false; shut(BLINK, () => { worn = true }) } return true }
      if (s.id === 'filmsoffa') return tip.sit() ? { sit: [SEAT.x - .05, y0 + ROOM.floor + 1.2, SEAT.z], yaw: PI / 2, pitch: 0, stand: { x: SEAT.x - .95, z: SEAT.z } } : true
      return false
    },
    // on the sofa till the film is over
    get seated() { return tip.sat },
    get busy() { return tip.sat || !!blink },
    shut: (o, y, r) => !finding && isShut() && y < y0 + 3 && barred(o, DOORWAY, -.16, .16, DOOR.w / 2, r),
    // nobody walks through the door while it is shut, nor through the guard
    push(o, y, r) {
      let hit = W.shut(o, y, r)
      if (!M.done && y < 2) { const dx = o.x - GUARD.x, dz = o.z - GUARD.z, d = hypot(dx, dz); if (d < .3 + r && d > 1e-4) { o.x = GUARD.x + dx / d * (.3 + r); o.z = GUARD.z + dz / d * (.3 + r); hit = true } }
      return hit
    },
    // free: on foot; talking: something is said
    update(dt, t, eyes, me, ride, talking) {
      blinking(dt)
      const to = isShut() ? 0 : 1
      if (swung !== to) { swung = to ? min(1, swung + dt / .7) : max(0, swung - dt / .25); hang() }
      // (it flickers as an old one does)
      telly.visible = hypot(eyes.x - ROOM.x, eyes.z - ROOM.z) < SEES
      if (telly.visible) glow.value = ctx.reduce ? .8 : .78 + .05 * sin(t * 9.1) + .04 * sin(t * 23.7)
      if (M.done) return
      if (halfway && points) tip.resume(points, me)
      halfway = false
      tip.step(dt, me, { up: me.y - y0, free: !ride, talking })
      clothes.visible = !met(K) && (K.tip !== 'klader' || !worn)
      pose(dt, t, eyes, me)
      watch(dt, t, eyes, me)
    },
    dispose() { for (const q of throws) q.dispose() },
  }
  function hang() { const k = swung * swung * (3 - 2 * swung); door.rotation.y = -AJAR * k }
  // the whistleblower: up in the tower, on the way, by the sofa, or on it
  function pose(dt, t, eyes, me) {
    const g = tip.guide, r = him.root
    if (met(K)) { if (!blink) r.visible = false; return }
    const inside = K.tip === 'inne' || K.tip === 'rum' || K.tip === 'klader'
    if (!inside && !g) { r.visible = false; return }
    if (inside) {
      const sits = K.tip === 'klader'
      r.position.set(sits ? HIS.x + .06 : STANDS.x, y0 + ROOM.floor, sits ? HIS.z : STANDS.z)
      r.rotation.y = sits ? -PI / 2 : atan2(me.x - r.position.x, me.z - r.position.z)
    } else { r.position.set(g.x, g.y, g.z); r.rotation.y = g.yaw }
    r.visible = hypot(eyes.x - r.position.x, eyes.z - r.position.z) < SEES
    if (!r.visible) return
    if (K.tip === 'klader') him.pose({ how: 'sit', t, turn: tip.sat ? .25 * max(0, sin(t * .9)) : 0 })
    else if (inside) him.pose({ t })
    else him.pose({ how: g.how, gone: g.gone, v: g.v, t })
  }
  function watch(dt, t, eyes, me) {
    const near = min(hypot(me.x - GUARD.x, me.z - GUARD.z), hypot(me.x - STORE.x0 + 1, me.z - STORE.door.z)), r = guard.root
    // (seen from outside only: not once one is in there, or on the roof)
    post.step(dt, me.y < 4 && me.x < STORE.x0 ? near : 99)
    r.visible = hypot(eyes.x - GUARD.x, eyes.z - GUARD.z) < SEES
    if (!r.visible) return
    // (turned to whoever is near, and to the button as he presses it)
    const to = post.does === 'trycker' ? atan2(BUTTON.x - GUARD.x, BUTTON.z - GUARD.z) + .5 : near < 9 && me.x < STORE.x0 ? atan2(me.x - GUARD.x, me.z - GUARD.z) : GUARD.a
    r.rotation.y += atan2(sin(to - r.rotation.y), Math.cos(to - r.rotation.y)) * min(1, dt * 4)
    guard.pose({ does: post.does, k: post.k, t })
  }
  return W
}

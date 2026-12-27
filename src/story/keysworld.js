// The keys to the control building as they are seen and heard (rules: keys.js, place: world/oil/oilkeys.js): the bunch on its
// hook and the photograph in the old office, the guard on his way to the door with them, and the door's two leaves; and what
// the logbook up in there says. Part of nasteworld.js, loaded with the refinery. By day, once the mission is done, the door stands open.
import * as THREE from 'three/webgpu'
import { texture, vec4 } from 'three/tsl'
import { bufGeometry } from '../assets/oil/geometry.js'
import { part } from '../assets/oil/animals.js'
import { waySteps } from '../world/footway.js'
import { PAINT as C, paint } from '../world/oil/oilkit.js'
import { lift } from '../world/oil/oilground.js'
import { OWNER } from '../world/oil/oilbensa.js'
import { barred } from '../world/oil/oilstory.js'
import { CONTROL_DOOR, KEYS_AT, OFFICE, PHOTO_AT, UNLOCKS } from '../world/oil/oilkeys.js'
import { KEYS_LINES, createKeys, hasKeys, isOpen } from './keys.js'
import { drawPhoto } from './papers.js'
import { createReel } from './reel.js'

const { sin, cos, atan2, hypot, min, max, PI } = Math
const SEES = 110, OPENS = 1.4 // (how far off he and the leaves are drawn; how long the leaves take to open, s)
const BRASS = paint(0xc49a3f, .8, { room: 1 }), IRON = paint(0x8f9498, .8, { room: 1 }), LEAF = paint(0x2b3034, .4), PANE = paint(0x11181d, .9)

// what the logbook says (papers.js drawLog): the last nights, and this one
export function logbook(now = new Date()) {
  const day = back => { const d = new Date(now); d.setDate(d.getDate() - back); return `${d.getDate()}.${d.getMonth() + 1}` }
  const rows = [[day(6), 'Tärnan', 'bensin', 'Siv'], [day(5), 'Kustvind II', 'diesel', 'Siv'], [day(4), 'inget', 'dimma', 'Göran'], [day(3), 'Tärnan', 'bensin', 'Siv'], [day(1), 'Lillemor', 'diesel', 'Göran'], [day(0), 'Eagle S', 'arsenik', 'Näste']]
  return { kind: 'loggbok', rows, head: 'Loggbok, kajen', body: rows.map((r, i) => i < rows.length - 1 ? r.join(', ') : `${r.slice(0, 3).join(', ')}. Beställare: bara ett märke, en droppe i en ring`) }
}

// M: naste.js's; hooks: nasteworld.js's: line, save, films, and over(): Bensa is home and what comes with it is over; owner: hers
// (bensaworld.js); taken(): something else has the player's hands or ears just now
export function createKeysWorld(M, hooks) {
  const K = M.kept, { owner } = hooks, throws = [], reel = createReel(hooks.films, 'tidsresan')
  let ctx = null, bunch = null, photo = null, leaves = [], swung = 0, finding = null
  const keys = createKeys(K, reel, what => {
    if (KEYS_LINES[what]) hooks.line(KEYS_LINES[what], what === 'hittade' ? 5 : 6)
    if (what === 'tog' || what === 'laser' || what === 'hittade') ctx?.sound('keys')
    if (what === 'gar') owner.taken = true
    else if (what === 'oppen') ctx?.sound('locker')
    // (bensaworld.js has him in his chair again)
    else if (what === 'hemma') { owner.taken = false; owner.walker?.root.position.set(OWNER.x + .04, OWNER.y, OWNER.z); if (owner.walker) owner.walker.root.rotation.y = OWNER.a }
    hooks.save()
  })
  const thing = fn => { const g = new THREE.Group(); for (const b of part(fn)) if (b.m) g.add(new THREE.Mesh(bufGeometry(b), ctx.air.solid)); ctx.scene.add(g); return g }
  const hang = () => { const k = swung * swung * (3 - 2 * swung); leaves.forEach((g, i) => { g.rotation.y = (i ? 1 : -1) * k * PI / 2 }) }
  // his way to the door, a bit each frame while the player is off with the keys
  function* find(walk) {
    const from = { x: OWNER.x + .75, y: OWNER.y, z: OWNER.z }, to = { x: UNLOCKS.x, y: .15, z: UNLOCKS.z }, it = waySteps(walk, from, [{ ...to, y: null, r: .3 }])
    let s; while (!(s = it.next()).done) yield
    if (!s.value.there) console.error('no way from the main gate to the control building')
    keys.way = s.value.there ? s.value.points : [from, to]
  }
  function lookFor() {
    if (keys.way || K.keys !== 'har' && K.keys !== 'folj') return
    finding ??= find(ctx.way.walk)
    for (let i = 0; i < 6 && !finding.next().done; i++);
  }
  function pose(dt, t, eyes) {
    const g = keys.guide, w = owner.walker
    if (!g || !w) return
    const r = w.root, near = r.visible = hypot(eyes.x - g.x, eyes.z - g.z) < SEES
    r.position.set(g.x, g.y, g.z)
    if (!near) return
    const to = keys.lock > 0 && keys.lock < 1 ? UNLOCKS.a : g.yaw
    r.rotation.y += atan2(sin(to - r.rotation.y), cos(to - r.rotation.y)) * min(1, dt * 7)
    if (keys.lock > 0 && keys.lock < 1) w.pose({ does: 'trycker', k: keys.lock, t }); else w.pose({ how: g.how, gone: g.gone, v: g.v, t })
  }
  return {
    // ctx: nasteworld.js's
    start(c) {
      ctx = c
      const y0 = lift(OFFICE.x, OFFICE.z) + OFFICE.floor
      for (const [id, label] of [['fraga', 'Fråga om kontrollrummet'], ['genycklar', 'Ge nycklarna']]) c.site.spots.push({ id, x: OWNER.x, y: OWNER.y, z: OWNER.z, label, r: 2.8 })
      // (a ring, five keys on it, the largest with a tag)
      bunch = thing(s => {
        s.lathe(0, 0, 0, [[.038, -.003], [.045, -.003], [.045, .003], [.038, .003], [.038, -.003]], IRON, { axis: 'z', seg: 18 })
        for (let k = 0; k < 5; k++) { const a = -PI / 2 + (k - 2) * .27, l = .1 + k % 3 * .02, p = k % 2 ? IRON : BRASS, at = (d, o = 0) => [cos(a) * d - sin(a) * o, sin(a) * d + cos(a) * o, k * .006 - .012]; s.bar(...at(.045), ...at(.045 + l), .009, p, { h: .009 }); s.bar(...at(.04), ...at(.072), .032, p, { h: .006 }); for (const e of [0, .018]) s.bar(...at(.035 + l - e), ...at(.035 + l - e, .022), .009, p, { h: .006, fine: true }) }
        s.box(-.055, -.1, .012, .05, .075, .005, C.naste)
      })
      bunch.position.set(KEYS_AT.x, y0 + KEYS_AT.y - .02, KEYS_AT.z)
      const p = document.createElement('canvas'); drawPhoto(p)
      const tex = new THREE.CanvasTexture(p); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; throws.push(tex)
      const m = c.air.material(); m.colorNode = vec4(texture(tex).rgb.mul(.5), 1)
      photo = new THREE.Mesh(new THREE.PlaneGeometry(PHOTO_AT.w, PHOTO_AT.h), m); photo.position.set(PHOTO_AT.x, y0 + PHOTO_AT.y, PHOTO_AT.z); photo.rotation.y = PI; c.scene.add(photo)
      // the two leaves, on their hinges: dark, with a bar to push and a dark pane
      const w = CONTROL_DOOR.w / 2, h = CONTROL_DOOR.h - .15
      leaves = [1, -1].map(e => {
        const g = thing(s => {
          s.box(0, .01, -e * w / 2, .06, .95, w - .02, LEAF); s.box(0, h - .16, -e * w / 2, .06, .14, w - .02, LEAF); for (const q of [.06, w - .07]) s.box(0, .9, -e * q, .06, h - 1, .12, LEAF)
          s.box(0, .96, -e * w / 2, .012, h - 1.12, w - .24, PANE)
          for (const x of [-.07, .07]) s.bar(x, .8, -e * (w - .1), x, 1.4, -e * (w - .1), .035, C.steel); s.box(.035, .62, -e * (w - .1), .02, .1, .07, C.steel)
        })
        g.position.set(CONTROL_DOOR.x, .15, CONTROL_DOOR.z + e * w); return g
      })
      swung = isOpen(K) ? 1 : 0; hang()
    },
    keys, get busy() { return keys.busy || reel.busy },
    off(s) {
      switch (s.id) {
        case 'fraga': return !keys.may(hooks.over()) || !!hooks.taken()
        case 'genycklar': return isOpen(K) || K.keys !== 'har' || !keys.way
        case 'nycklar': return isOpen(K) || K.keys !== 'leta'
        default: return false
      }
    },
    use(s) { return s.id === 'fraga' ? keys.ask() : s.id === 'genycklar' ? keys.give() : s.id === 'nycklar' ? keys.take() : false },
    // nobody comes in through the door while it is shut, but whoever is inside comes out
    shut: (o, y, r) => !isOpen(K) && y < CONTROL_DOOR.h && barred(o, CONTROL_DOOR, CONTROL_DOOR.from, CONTROL_DOOR.to, CONTROL_DOOR.w / 2, r, -1),
    update(dt, t, eyes, me) {
      reel.step(dt)
      const to = isOpen(K) ? 1 : 0
      if (swung !== to) { swung = to ? min(1, swung + dt / OPENS) : max(0, swung - dt); hang() }
      const near = hypot(eyes.x - OFFICE.x, eyes.z - OFFICE.z) < 40
      bunch.visible = near && !hasKeys(K); photo.visible = near
      const by = hypot(eyes.x - CONTROL_DOOR.x, eyes.z - CONTROL_DOOR.z) < SEES * 1.6; for (const g of leaves) g.visible = by
      if (M.done) return
      lookFor(); keys.step(dt, me); pose(dt, t, eyes)
    },
    dispose() { for (const q of throws) q.dispose() },
  }
}

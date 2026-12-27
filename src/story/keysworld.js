// The keys to the control building as they are seen and heard (rules: keys.js, place: world/oil/oilkeys.js): the bunch on its
// hook and the photograph in the old office, what the guard says of them, and the door's two leaves; and what the logbook up in
// there says. Part of nasteworld.js, loaded with the refinery. By day, once the mission is done, the door stands open.
import * as THREE from 'three/webgpu'
import { texture, vec4 } from 'three/tsl'
import { bufGeometry } from '../assets/oil/geometry.js'
import { part } from '../assets/oil/animals.js'
import { PAINT as C, paint } from '../world/oil/oilkit.js'
import { lift } from '../world/oil/oilground.js'
import { OWNER } from '../world/oil/oilbensa.js'
import { barred } from '../world/oil/oilstory.js'
import { CONTROL_DOOR, KEYS_AT, OFFICE, PHOTO_AT } from '../world/oil/oilkeys.js'
import { KEYS_LINES, createKeys, hasKeys, isOpen } from './keys.js'
import { drawPhoto } from './papers.js'

const { sin, cos, hypot, min, max, PI } = Math
const SEES = 176, OPENS = 1.4 // (how far off the leaves are drawn; how long they take to open, s)
const BRASS = paint(0xc49a3f, .8, { room: 1 }), IRON = paint(0x8f9498, .8, { room: 1 }), LEAF = paint(0x2b3034, .4), PANE = paint(0x11181d, .9)

// what the logbook says (papers.js drawLog): the last nights, and this one
export function logbook(now = new Date()) {
  const day = back => { const d = new Date(now); d.setDate(d.getDate() - back); return `${d.getDate()}.${d.getMonth() + 1}` }
  const rows = [[day(6), 'Tärnan', 'bensin', 'Siv'], [day(5), 'Kustvind II', 'diesel', 'Siv'], [day(4), 'inget', 'dimma', 'Göran'], [day(3), 'Tärnan', 'bensin', 'Siv'], [day(1), 'Lillemor', 'diesel', 'Göran'], [day(0), 'Eagle S', 'arsenik', 'Näste']]
  return { kind: 'loggbok', rows, head: 'Loggbok, kajen', body: rows.map((r, i) => i < rows.length - 1 ? r.join(', ') : `${r.slice(0, 3).join(', ')}. Beställare: bara ett märke, en droppe i en ring`) }
}

// M: naste.js's; hooks: nasteworld.js's: line, save, and taken(): something else has the player's hands or ears just now
export function createKeysWorld(M, hooks) {
  const K = M.kept, throws = []
  let ctx = null, bunch = null, photo = null, leaves = [], swung = 0
  const keys = createKeys(K, what => {
    // (nothing is said as they are taken)
    if (KEYS_LINES[what]) hooks.line(KEYS_LINES[what], 6.5); else ctx?.sound('keys')
    if (what === 'last') ctx?.sound('locker')
    hooks.save()
  })
  const thing = fn => { const g = new THREE.Group(); for (const b of part(fn)) if (b.m) g.add(new THREE.Mesh(bufGeometry(b), ctx.air.solid)); ctx.scene.add(g); return g }
  const hang = () => { const k = swung * swung * (3 - 2 * swung); leaves.forEach((g, i) => { g.rotation.y = (i ? 1 : -1) * k * PI / 2 }) }
  return {
    // ctx: nasteworld.js's
    start(c) {
      ctx = c
      const y0 = lift(OFFICE.x, OFFICE.z) + OFFICE.floor
      c.site.spots.push({ id: 'fraga', x: OWNER.x, y: OWNER.y, z: OWNER.z, label: 'Fråga om kontrollhuset', r: 2.2 })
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
    // the cat is back with him (bensaworld.js)
    home: () => keys.thank(),
    keys,
    off(s) {
      switch (s.id) {
        case 'fraga': return !keys.may || !!hooks.taken()
        case 'nycklar': return hasKeys(K)
        case 'las': return isOpen(K) || !hasKeys(K)
        default: return false
      }
    },
    use(s) { return s.id === 'fraga' ? keys.ask() : s.id === 'nycklar' ? keys.take() : s.id === 'las' ? keys.unlock() : false },
    // nobody comes in through the door while it is shut, but whoever is inside comes out
    shut: (o, y, r) => !isOpen(K) && y < CONTROL_DOOR.h && barred(o, CONTROL_DOOR, CONTROL_DOOR.from, CONTROL_DOOR.to, CONTROL_DOOR.w / 2, r, -1),
    update(dt, eyes) {
      const to = isOpen(K) ? 1 : 0
      if (swung !== to) { swung = to ? min(1, swung + dt / OPENS) : max(0, swung - dt); hang() }
      const near = hypot(eyes.x - OFFICE.x, eyes.z - OFFICE.z) < 40
      bunch.visible = near && !hasKeys(K); photo.visible = near
      const by = hypot(eyes.x - CONTROL_DOOR.x, eyes.z - CONTROL_DOOR.z) < SEES; for (const g of leaves) g.visible = by
      if (!M.done) keys.step(dt)
    },
    dispose() { for (const q of throws) q.dispose() },
  }
}

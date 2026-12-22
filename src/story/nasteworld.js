// Välkommen till familjen, as it is seen and walked: what the mission puts into the refinery (world/oilworld.js mission:) and
// how it goes on there. The rules and the places are naste.js. Loaded with the refinery, on the way there.
import * as THREE from 'three/webgpu'
import { bakeModel, bufGeometry } from '../assets/oil/geometry.js'
import { buildPoints } from '../assets/oil/glows.js'
import { workerParts, WORKER_H } from '../assets/people/worker.js'
import { merge } from '../world/kit.js'
import { createSite, PAINT, paint } from '../world/oilkit.js'
import { hill, lift } from '../world/oilground.js'
import { CLUES, CROWD, HALL_DOOR, MY_SEAT, PUMP, SCENE, SPOTS_OFF, clueOf, facing, hallSeats, heightOf, sceneAt } from './naste.js'

const CARD = { bg: '#f4f0e2', fg: '#16221d', glow: .35, room: 1 }, HAT = paint(0xf4f4f0, .5, { keep: true }), WAX = paint(0xe9dfc4, .2, { keep: true }), FLAME = paint(0xffb347, 0, { glow: 1, keep: true })
const FACE = paint(0xe0b08c, .1, { room: 1 }), BLUE = paint(0x1f4f9c, .1, { room: 1 }), BAND = paint(0xf2c61f, .2, { room: 1, glow: .12 }), EYE = paint(0x15181a, .5, { room: 1 }), NAVY = paint(0x1b2f57, .1, { room: 1 }), WHITE = paint(0xf4f4f0, .5, { room: 1 })
const REACH = .62, SEEN = Math.cos(.95)

// what lies about: before the refinery is made into meshes (site: createSite()'s, with its lamps, signs and spots)
export function dress(site) {
  site.chunk('naste')
  const candle = (x, y, z) => { site.lathe(x, y, z, [[.035, 0], [.035, .12], [0, .125]], WAX, { seg: 7 }); site.lathe(x, y + .13, z, [[0, 0], [.014, .02], [0, .06]], FLAME, { seg: 5 }) }
  const helmet = (x, y, z, p) => { site.lathe(x, y, z, [[.19, 0], [.19, .02], [.15, .03], [.13, .1], [.07, .16], [0, .175]], p, { seg: 12 }) }
  for (const c of CLUES) site.spot(c.id, c.x, c.y, c.z, c.label, c.r, { clue: true })
  { // the badge, on a small table under a lamp
    const { x, z } = clueOf('bricka')
    site.box(x, .72, z, .9, .05, .6, PAINT.white, { solid: true }); for (const a of [-.38, .38]) for (const b of [-.24, .24]) site.box(x + a, 0, z + b, .04, .72, .04, PAINT.dark)
    site.sign('BESÖKARE\nGUPIBLADET\nIN 21.47   UT —', x - .1, .98, z, .56, .4, -Math.PI / 2, { ...CARD, glow: .7, room: 0 })
    site.bar(x + .4, 0, z + .25, x + .4, 2.3, z + .25, .05, PAINT.dark); site.lamp(x + .1, 2.2, z + .1, 'warm', 1.1)
  }
  { // the table laid for the night shift
    const { x, y, z } = clueOf('bordet')
    for (const cz of [-.24, .24]) for (const cx of [-.8, 0, .8]) site.lathe(x + cx, y + .765, z + cz, [[.07, 0], [.12, .05], [.105, .05], [0, .03]], PAINT.white, { seg: 12 })
    site.sign('GUPIBLADET', x - .8, y + .87, z + .13, .34, .13, 0, { ...CARD, double: true }); site.sign('RAUNO', x, y + .87, z + .13, .28, .12, 0, { ...CARD, double: true }); site.sign('BITTE', x + .8, y + .87, z + .13, .28, .12, 0, { ...CARD, double: true })
    for (const cx of [-.42, .42]) candle(x + cx, y + .765, z)
  }
  { // the binder on the reception's counter
    const { x, y, z } = clueOf('parmen')
    site.box(x - 1.25, y + 1.16, z + .75, .3, .07, .42, paint(0xb8291f, .3, { room: 1 })); site.sign('PERSONAL\nUPPSÄGNINGAR\n1965–: 0', x - 1.12, y + 1.44, z + .75, .5, .36, Math.PI / 2, CARD)
  }
  { // the shift's log on the long desk
    const { x, y, z } = clueOf('loggen')
    site.box(x + .85, y + .75, z, .32, .05, .44, paint(0x1f7a46, .3, { room: 1 })); site.sign('SKIFTLOGG\nIN  UT  IN  UT', x + .84, y + .97, z, .5, .3, -Math.PI / 2, CARD)
  }
  { // the helmets, candles between them, and one with no name in the middle
    const y = hill(PUMP.x, PUMP.z), n = 14
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, x = PUMP.x + Math.cos(a) * 1.35, z = PUMP.z + Math.sin(a) * 1.35; if (k % 2) helmet(x, y + .02, z, k % 4 === 1 ? HAT : PAINT.yellow); else candle(x, y, z) }
    site.box(PUMP.x, y, PUMP.z, .5, .28, .5, PAINT.conc); helmet(PUMP.x, y + .29, PUMP.z, HAT)
    site.lamp(PUMP.x, y + .7, PUMP.z, 'ember', 1.7, { body: false, dark: true })
  }
  { // the one seat left
    const { x, y, z } = MY_SEAT
    site.sign('RESERVERAT\nGUPIBLADET', x, y + .86, z - .23, .44, .24, 0, { ...CARD, glow: .8 })
    site.lamp(x, y + 2.6, z, 'warm', 1.2, { body: false })
    site.spot('platsen', x - .2, y, z + .4, 'Sätt dig på din plats', 1.9, { clue: true })
  }
  // (two rows of small lights from the road to the hall's door)
  for (let k = 0; k < 9; k++) for (const e of [-1.7, 1.7]) { const x = HALL_DOOR.x + 2.4 + k * 2.3, z = HALL_DOOR.z + e; candle(x, hill(x, z), z) }
}

// the hall's people, all in one mesh: sitting towards the stage, or up on their feet and turned to the player's seat
function audience(site, up) {
  const s = createSite({ lift })
  s.chunk('people')
  hallSeats().forEach((q, i) => {
    const tall = .94 + (i * 37 % 11) * .012, a = up ? facing(q.x, q.z, MY_SEAT.x, MY_SEAT.z) : 0, c = Math.cos(a), n = Math.sin(a), y = q.y + (up ? .82 : .47), z = q.z + (up ? .1 : -.08), at = (dx, dz) => [q.x + dx * c + dz * n, z - dx * n + dz * c]
    s.lathe(q.x, y, z, [[.15, 0], [.2, .06], [.2, .24 * tall], [.205, .25 * tall], [.205, .32 * tall], [.19, .33 * tall], [.17, .54 * tall], [.06, .6 * tall]], BLUE, { seg: 7 })
    s.lathe(q.x, y + .25 * tall, z, [[.215, 0], [.21, .07]], BAND, { seg: 7 })
    s.lathe(q.x, y + .6 * tall, z, [[.06, 0], [.11, .06], [.11, .17], [.05, .24]], FACE, { seg: 7 })
    for (const e of [-1, 1]) { const [ex, ez] = at(e * .043, .1); s.lathe(ex, y + .69 * tall, ez, [[0, 0], [.017, .017], [0, .036]], EYE, { seg: 5 }) }
    s.lathe(q.x, y + .75 * tall, z, [[.17, 0], [.13, .03], [.12, .1], [0, .15]], WHITE, { seg: 8 })
    for (const e of [-1, 1]) {
      const [sx, sz] = at(e * .22, 0), [hx, hz] = up ? at(e * .05, .3) : at(e * .14, .34), [kx, kz] = at(e * .1, .42), [fx, fz] = at(e * .1, 0)
      s.bar(sx, y + .5 * tall, sz, hx, y + (up ? .42 : .1), hz, .1, BLUE)
      if (up) s.bar(fx, q.y, fz, fx, y + .04, fz, .14, NAVY); else { s.bar(fx, y + .06, z, kx, y + .06, kz, .14, NAVY); s.bar(kx, q.y, kz, kx, y + .08, kz, .12, NAVY) }
    }
  })
  return bufGeometry(s.chunks.get('people').main)
}

// The mission's side of the refinery. M: createNaste()'s; hooks: line([who, text]) said, note(clue) shown, photo() one taken,
// goal() to be told again, end() the last scene over
export function createNasteWorld(M, hooks) {
  let ctx = null, crowd = [], flames = null, seated = null, risen = null, sceneT = -1, over = false, said = 0, step = null, breathT = 0, shown = false

  // (what the night shift's people are drawn with: four of them, shared)
  let looks = []
  function muster() {
    step = M.step
    for (const p of crowd) ctx.scene.remove(p.mesh)
    crowd = CROWD[step].map((p, i) => {
      const mesh = new THREE.Mesh(looks[(i * 3 + step.length) % looks.length], ctx.air.solid)
      mesh.position.set(p.x, heightOf(p), p.z); mesh.rotation.y = p.a; ctx.scene.add(mesh)
      return { ...p, y: mesh.position.y, mesh }
    })
    for (let i = 0; i < FLAMES; i++) { const p = crowd[i]; if (p?.light) lit(i, p); else flames.set(i, 0, -90, 0, 0, 0, 0, 0) }
    flames.send()
    // (made when there is somebody to see: on the way to the hall)
    if (step === 'hall' && !seated) { seated = new THREE.Mesh(audience(ctx.site, false), ctx.air.solid); risen = new THREE.Mesh(audience(ctx.site, true), ctx.air.solid); risen.visible = false; for (const m of [seated, risen]) { m.matrixAutoUpdate = false; ctx.scene.add(m) } }
  }
  const FLAMES = Math.max(...Object.values(CROWD).map(c => c.length))
  const lit = (i, p) => { const a = p.mesh.rotation.y; flames.set(i, p.x + Math.sin(a) * .46, p.y + 1.22, p.z + Math.cos(a) * .46, .5, 1.7, .95, .35) }

  return {
    dress,
    // ctx: { scene, air, site, me }
    start(c) {
      ctx = c
      looks = [0, 1, 2, 3].map(i => bakeModel(new THREE.Mesh(merge(workerParts(i * 2 + 1, i === 3 ? 'work' : 'stand').map(g => g.scale(1.8 / WORKER_H, 1.8 / WORKER_H, 1.8 / WORKER_H))), new THREE.MeshBasicMaterial({ vertexColors: true })), { gloss: .15 }))
      flames = buildPoints(ctx.air, FLAMES); ctx.scene.add(flames.mesh)
      muster()
    },
    // a spot that isn't to be used now
    off: s => s.clue ? s.id === 'platsen' ? M.step !== 'hall' : !M.open().some(q => q.id === s.id) : SPOTS_OFF.has(s.id),
    use(s) {
      if (s.id === 'platsen') { if (!M.sit()) return false; sceneT = 0; said = 0; return { sit: [MY_SEAT.x, MY_SEAT.y + lift(MY_SEAT.x, MY_SEAT.z) + 1.18, MY_SEAT.z], yaw: Math.PI, pitch: .02 } }
      const c = s.clue && clueOf(s.id)
      if (!c) return false
      hooks.photo(c)
      M.find(c.id)
      hooks.note(c)
      return true
    },
    // out through the gate: not when it is shut
    leaving: () => !M.shut,
    // nobody walks through anybody
    push(x, z, y, r, out) {
      let hit = false
      out.x = x; out.z = z
      for (const p of crowd) { const dx = out.x - p.x, dz = out.z - p.z, d = Math.hypot(dx, dz), m = r + .3; if (d < m && Math.abs(y - p.y) < 1.7) { const k = d > 1e-3 ? m / d : 0; out.x = p.x + (k ? dx * k : m); out.z = p.z + dz * k; hit = true } }
      return hit && out
    },
    // the flares breathe: one in, the other out; when somebody has found the ring, faster
    breath(i, dt) { if (!i) breathT += dt * (M.step === 'gate' || M.step === 'clues' ? .55 : 1.05); return Math.max(.12, .68 + .62 * Math.sin(breathT + i * Math.PI)) },
    get seated() { return over || sceneT >= 0 },
    update(dt, clock, eyes, camera, me) {
      if (!shown) { shown = true; hooks.goal() }
      if (step !== M.step && M.step !== 'caught') muster()
      if (M.at(me.x, me.z)) muster()
      // whoever isn't looked at turns to the player
      const fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw)
      let moved = false
      crowd.forEach((p, i) => {
        const dx = p.x - eyes.x, dz = p.z - eyes.z, d = Math.hypot(dx, dz)
        p.mesh.visible = d < (p.indoors ? 70 : 170)
        if (d < 90 && d > REACH && (dx * fx + dz * fz) / d < SEEN) { const a = facing(p.x, p.z, eyes.x, eyes.z); if (Math.abs(a - p.mesh.rotation.y) > .02) { p.mesh.rotation.y = a; if (p.light) { lit(i, p); moved = true } } }
      })
      if (moved) flames.send()
      if (seated) { const near = Math.hypot(eyes.x - MY_SEAT.x, eyes.z - MY_SEAT.z) < 60; seated.visible = near && !risen.standing; risen.visible = near && !!risen.standing }
      if (sceneT < 0) return
      sceneT += dt
      const q = sceneAt(sceneT)
      me.yaw = Math.PI * (1 - q.turn); me.pitch = .02 + .24 * q.turn
      risen.standing = q.up
      while (said < q.said) hooks.line(SCENE[said++].slice(1), said)
      hooks.dark(q.dark)
      if (q.over) { sceneT = -1e9; over = true; hooks.end() }
    },
    dispose() { for (const g of looks) g.dispose() },
  }
}

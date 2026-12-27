// Bensa in the first mission as she is seen and heard (rules: bensa.js, places: world/oil/oilbensa.js): the cat herself on her
// way, her paw prints, the barrels, the sandwich and the film roll, the posters, her owner at the main gate, and how she is
// carried: in the player's arms, in a bicycle's basket or at a van's wheel. Part of nasteworld.js, loaded with the refinery. By day,
// once the mission is done, she sleeps beside her owner.
import * as THREE from 'three/webgpu'
import { texture, vec4 } from 'three/tsl'
import { bakeModel, bufGeometry } from '../assets/oil/geometry.js'
import { part } from '../assets/oil/animals.js'
import { catTailOut, createCat } from '../assets/oil/cat.js'
import { rimAt, standBike, standVan } from '../assets/oil/rides.js'
import { STEERED } from '../assets/oil/van.js'
import { createWalker } from '../assets/people/walker.js'
import { merge } from '../world/kit.js'
import { Buf, PAINT as C, paint } from '../world/oil/oilkit.js'
import { BARREL, BARRELS, OWNER, PLATE_AT, POSTERS, TABLE, floorAt, legs, openBarrel, sandwich } from '../world/oil/oilbensa.js'
import { BENSA_LINES, EATS, comes, createBensa, createPaws, isHome, wants } from './bensa.js'
import { drawPoster } from './papers.js'

const { sin, cos, PI, hypot, atan2, max, min, abs } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v
const PAW = paint(0xb5a589, .5), FAR = 110
// how long a barrel takes to fall (s), and how long each of her lines stays
const FALLS = .55, SAID = 5
// at the wheel of a van: on the driver's lap, across from the right, a paw on each side of the rim's top. She looks where she steers
const LAP = { x: .87, y: .92, z: -.39, a: .4 }

// M: naste.js's; hooks: nasteworld.js's: line, save, paper, films, taken(): something else has the player's hands or ears just now
export function createBensaWorld(M, hooks) {
  const K = M.kept, throws = [], say = (l, secs = SAID) => hooks.line(l, secs)
  let ctx = null, her = null, rolf = null, tail = null, roll = null, food = null, prints = {}, held = null, bike = null, basket = null, van = null, cab = null, barrels = [], meow = 3, told = 0, vWas = 0, still = 0, dropped = false
  const owner = { walker: null, taken: false }
  const holds = [new THREE.Vector3(), new THREE.Vector3()], inv = new THREE.Matrix4(), drives = createPaws(), tipped = BARRELS.map(() => 0)
  const sound = (n, ...a) => ctx?.sound(n, ...a)
  const B = createBensa(K, hooks.films ?? { state: () => 'saknas', play: async () => {}, drop() {} }, (what, k) => {
    if (BENSA_LINES[what]) say(BENSA_LINES[what], what === 'stold' || what === 'tack' ? 7 : SAID)
    if (what === 'stold') { sound('page'); sound('meow', .8) } else if (what === 'fel') { sound('dong', 150 + k * 9, .9); sound('hiss') } else if (what === 'hittad') { sound('dong', 120, .8); sound('meow', 1) }
    else if (what === 'gomd') sound('thud'); else if (what === 'hopp') sound('whoosh', .4); else if (what === 'tank' || what === 'hungrig' || what === 'hemma') sound('meow', .8)
    else if (what === 'rulle') { dropped = true; sound('bump', .15) } else if (what === 'famnen') { dropped = false; sound('purr'); sound('chime'); say(BENSA_LINES.famnen, 3) } else if (what === 'slut') sound('purr')
    hooks.save()
  })
  const mesh = b => { const g = new THREE.Group(); for (const k of [].concat(b)) if (k.m) g.add(new THREE.Mesh(bufGeometry(k), ctx.air.solid)); return g }
  const solid = parts => new THREE.Mesh(bakeModel(new THREE.Mesh(merge(parts), new THREE.MeshBasicMaterial({ vertexColors: true })), { gloss: .15 }), ctx.air.solid)
  // her prints along one stretch: on the ground under the pipe too, where the soot off her paws has fallen; none in a leap
  function trail(pts) {
    const b = new Buf(), dot = (x, y, z, r) => { const v = (a, d) => b.v(x + cos(a) * d, y, z + sin(a) * d, 0, 1, 0, PAW), m = v(0, 0); for (let k = 0; k < 6; k++) b.t(m, v(k / 6 * PI * 2, r), v((k + 1) / 6 * PI * 2, r)) }
    let d = 0, n = 0
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1], q = pts[i], l = hypot(q.x - p.x, q.z - p.z); if (q.leap || l < .01) { d = 0; continue }
      const ux = (q.x - p.x) / l, uz = (q.z - p.z) / l
      for (; d < l; d += .55, n++) { const e = n % 2 ? .1 : -.1, x = p.x + ux * d - uz * e, z = p.z + uz * d + ux * e, y = (p.up && q.up ? p.y + (q.y - p.y) * d / l : floorAt(x, z)) + .05; dot(x, y, z, .062); for (const w of [-.068, -.023, .023, .068]) dot(x + ux * (.092 - abs(w) * .3) - uz * w, y, z + uz * (.092 - abs(w) * .3) + ux * w, .026) }
      d -= l
    }
    const m = new THREE.Mesh(bufGeometry(b), ctx.air.solid); m.visible = false; ctx.scene.add(m); return m
  }
  function posters() {
    const c = document.createElement('canvas'); drawPoster(c)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; throws.push(t)
    const m = ctx.air.material(); m.colorNode = vec4(texture(t).rgb.mul(.75), 1)
    for (const p of POSTERS) { const o = new THREE.Mesh(new THREE.PlaneGeometry(.62, .83), m); o.position.set(p.x + sin(p.a) * .06, floorAt(p.x, p.z) + 1.45, p.z + cos(p.a) * .06); o.rotation.y = p.a; ctx.scene.add(o) }
  }
  function sitAtWheel(q, t) {
    standVan(van, cab, q); const g = her.root; g.updateMatrix(); inv.copy(g.matrix).invert()
    const turned = clamp(q.steer * STEERED, -.5, .5)
    holds.forEach((h, i) => rimAt(q, (i ? .5 : -.5) + q.steer * STEERED - turned, .012, h).applyMatrix4(inv))
    her.pose({ t, holds, look: clamp(-LAP.a + turned * .9 + sin(t * .7) * .12, -1, .6) })
  }
  const W = {
    bensa: B,
    // ctx: nasteworld.js's
    start(c) {
      ctx = c; const G = () => new THREE.Group()
      her = createCat(mesh); held = G(); bike = G(); basket = G(); van = G(); cab = G(); bike.add(basket); van.add(cab); c.scene.add(her.root, held, bike, van)
      posters()
      rolf = createWalker(solid, 3, { hair: 0xb9b4ab, beard: 0xb9b4ab }); owner.walker = rolf; rolf.root.name = 'husse'; rolf.root.position.set(OWNER.x + .04, OWNER.y, OWNER.z); rolf.root.rotation.y = OWNER.a; c.scene.add(rolf.root)
      if (M.done) return
      const all = legs(); for (const k in all) prints[k] = trail(all[k])
      const one = mesh(part(openBarrel)); barrels = BARRELS.map((b, i) => { const g = i ? one.clone() : one; g.position.set(b.x, floorAt(b.x, b.z), b.z); g.rotation.order = 'YXZ'; c.scene.add(g); return g })
      tail = mesh(catTailOut()); tail.rotation.z = -.9; c.scene.add(tail)
      food = mesh(part(sandwich)); c.scene.add(food)
      // (a roll of 35 mm film: between her teeth, and on the ground when she lets go of it)
      roll = mesh(part(s => { s.lathe(0, 0, 0, [[0, -.022], [.0125, -.022], [.0125, .022], [0, .022]], C.yellow, { seg: 12, axis: 'z' }); for (const e of [-1, 1]) s.lathe(0, 0, e * .023, [[0, -.002], [.0135, -.002], [.0135, .002], [0, .002]], C.black, { seg: 12, axis: 'z' }); s.box(.022, -.012, 0, .022, .002, .034, C.dark) }))
    },
    // her owner, for whoever has more for him to do once her step of the mission is over: set taken, and he is no longer posed or stood in the way of here.
    // over: she is home, and the film shown or passed
    owner, get over() { return isHome(K) && !B.busy },
    // (nor may anything more be carried)
    get full() { return K.bensa === 'famnen' || B.food === 'hand' }, get busy() { return B.busy },
    off(s) {
      switch (s.id) {
        case 'fat': return K.bensa !== 'fat' || B.running || B.cat.how !== 'gomd' || B.fallen.includes(s.n)
        case 'macka': return M.done || K.bensa !== 'macka' || B.food !== 'bord' || B.running
        case 'laggmacka': return B.food !== 'hand'
        case 'husse': return K.bensa !== 'famnen'
        default: return false
      }
    },
    use(s) {
      switch (s.id) {
        case 'fat': return B.look(s.n)
        case 'macka': if (!B.take()) return false; sound('page'); return true
        case 'laggmacka': if (!B.put()) return false; sound('bump', .1); return true
        case 'husse': return B.give()
        case 'affisch': sound('page'); hooks.paper({ head: 'Bortsprungen: Bensa', body: ['Röd, rund, lyssnar inte. Gillar sill.', 'Tar saker ur väskor. Det är inget personligt.', 'Lämnas till Rolf vid huvudporten. Hittelön: hennes tacksamhet (0 euro).'], art: 'bensa' }); return true
        default: return false
      }
    },
    // what she turns a van's wheel by, as the player's own keys do (input.s)
    paws(dt, q, s) {
      if (K.bensa !== 'famnen') { drives.rest(); return 0 }
      const pull = drives.step(dt, q.v, s, wants(q.x, q.z, q.h))
      if (drives.grabbed) { if (!told) say(['Bensa', 'Mjau. (Det betyder: hem, tack.)']); if (told++ % 4 === 0) sound('meow', .7) }
      return pull
    },
    // nobody walks through her owner or a barrel that stands
    push(o, y, r) {
      let hit = false
      const round = (x, z, q, top) => { const dx = o.x - x, dz = o.z - z, d = hypot(dx, dz); if (d < q + r && d > 1e-4 && y < top) { o.x = x + dx / d * (q + r); o.z = z + dz / d * (q + r); hit = true } }
      if (!owner.taken && abs(o.x - OWNER.x) < 9 && abs(o.z - OWNER.z) < 9) round(OWNER.x, OWNER.z, OWNER.r, OWNER.y + 1.4)
      if (!M.done && abs(o.z - BARRELS[0].z) < 6 && abs(o.x - BARRELS[3].x) < 14) BARRELS.forEach((b, i) => { if (!B.fallen.includes(i)) round(b.x, b.z, BARREL.r, floorAt(b.x, b.z) + BARREL.h) })
      return hit
    },
    update(dt, t, eyes, camera, me, ride, keys) {
      const near = (x, z, r = FAR) => abs(eyes.x - x) < r && abs(eyes.z - z) < r
      const v = ride ? ride.v : 0, hit = ride && !ride.brake ? abs(vWas) - abs(v) : 0; vWas = v
      B.step(M.done ? 0 : dt, me, { free: !ride && !me.on && !me.move && !hooks.taken?.() })
      const r = rolf.root; if (!owner.taken) r.visible = near(OWNER.x, OWNER.z)
      if (!owner.taken && r.visible) { const to = atan2(me.x - OWNER.x, me.z - OWNER.z) - OWNER.a, d = hypot(me.x - OWNER.x, me.z - OWNER.z), way = atan2(sin(to), cos(to)); rolf.pose({ how: 'sit', t, turn: d < 12 ? clamp(way, -1.1, 1.1) : 0, nod: d < 12 ? 0 : .3 + sin(t * .8) * .04 }) }
      cat(dt, t, eyes, camera, me, ride, keys, near, hit)
      if (M.done) return
      for (const k in prints) prints[k].visible = k === K.bensa
      const by = near(BARRELS[3].x, BARRELS[3].z)
      barrels.forEach((g, i) => {
        g.visible = by; if (!by) return
        if (B.fallen.includes(i) && tipped[i] < 1) tipped[i] = min(1, tipped[i] + dt / FALLS)
        const q = tipped[i]; if (q) { const b = BARRELS[i], a = q * q * PI / 2, e = i % 2 ? 1 : -1; g.rotation.x = e * a; g.position.set(b.x, floorAt(b.x, b.z) + sin(a) * BARREL.r, b.z + e * sin(a) * BARREL.r * .9) }
      })
      // her tail over the rim: up now and then, and down when somebody comes near
      const b = BARRELS[B.barrel], d = hypot(me.x - b.x, me.z - b.z), up = B.tail && B.cat.how === 'gomd' && d > 2.6 ? .5 + .5 * sin(t * 1.15) : 0
      still += (up - still) * min(1, dt * 5); tail.visible = by && still > .06
      if (tail.visible) { tail.position.set(b.x + .1, floorAt(b.x, b.z) + BARREL.h - .3 + still * .36, b.z); tail.rotation.set(sin(t * 2.6) * .12, 0, -.95 + sin(t * 1.9) * .1) }
      const F = B.food; food.visible = F === 'bord' ? near(TABLE.x, TABLE.z, 40) : F === 'hand' ? !keys?.outside : F === 'mark'
      if (F === 'hand') { food.position.set(.17, -.2, -.42).applyQuaternion(camera.quaternion).add(camera.position); food.quaternion.copy(camera.quaternion); food.scale.setScalar(1) } else { food.rotation.set(0, .3, 0); const m = F === 'mark'; food.position.set(m ? PLATE_AT.x : TABLE.x + .12, m ? floorAt(PLATE_AT.x, PLATE_AT.z) + .01 : floorAt(TABLE.x, TABLE.z) + TABLE.top + .012, m ? PLATE_AT.z : TABLE.z + .05); food.scale.setScalar(m && B.cat.how === 'ater' ? max(.35, food.scale.x - dt / EATS * .65) : 1) }
      // the film roll
      const has = K.bensa && K.bensa !== 'famnen' && !isHome(K) && !dropped, to = has ? her.head : ctx.scene
      if (roll.parent !== to) { to.add(roll); if (has) { roll.position.set(.104, -.034, 0); roll.rotation.set(0, 0, 0) } else { roll.position.set(PLATE_AT.x + .1, floorAt(PLATE_AT.x, PLATE_AT.z) + .03, PLATE_AT.z - .22); roll.rotation.set(0, .7, 0) } }
      roll.visible = has || dropped
    },
    dispose() { for (const q of throws) q.dispose() },
  }
  function cat(dt, t, eyes, camera, me, ride, keys, near, hit) {
    const g = her.root, c = B.cat, carried = K.bensa === 'famnen', onBike = ride?.kind === 'bike', onVan = ride?.kind === 'van', up = !carried ? ctx.scene : onBike ? basket : onVan ? cab : held
    // (in one's arms, in the bicycle's basket with her paws on its rim, or at a van's wheel)
    if (g.parent !== up) { up.add(g); if (up === basket) g.position.set(.74, 1, 0); else if (up === cab) g.position.set(LAP.x, LAP.y, LAP.z); else g.position.set(0, 0, 0); g.rotation.set(0, up === cab ? LAP.a : 0, up === basket ? .3 : 0) }
    held.visible = !keys?.outside
    if (carried) {
      g.visible = true
      if (onBike) { standBike(bike, basket, ride); her.pose({ t, look: sin(t * .6) * .7 }) } else if (onVan) sitAtWheel(ride, t); else {
        const bob = sin((me.stride ?? 0) * 4) * .006
        held.position.set(.06, -.4 + bob, -.46).applyQuaternion(camera.quaternion).add(camera.position); held.quaternion.copy(camera.quaternion); held.rotateY(2.2); held.rotateZ(.1); her.pose({ t, look: sin(t * .7) * .4 })
      }
      if (hit > 3) { sound('meow', 1); say(['Bensa', 'MJAU!'], 2.5) }
      return
    }
    const there = K.bensa ? c.how !== 'gomd' : comes(K)
    g.visible = there && near(c.x, c.z, 170); if (!there) return
    if (g.visible) {
      g.position.set(c.x, c.y, c.z); g.rotation.set(0, c.a, 0)
      const close = near(c.x, c.z, 16), a = atan2(-(eyes.z - c.z), eyes.x - c.x) - c.a, look = clamp(atan2(sin(a), cos(a)), -1.2, 1.2)
      if (c.how === 'springer' || c.how === 'smyger') { her.pose({ t, run: max(.001, c.time), near: close }); if (c.how === 'springer') g.position.y += abs(sin(c.time * 13)) * .1 }
      // (she washes a paw for a while, and looks up)
      else if (c.how === 'tvattar') her.pose({ t, sits: true, washes: hypot(me.x - c.x, me.z - c.z) < 4.5 ? 0 : clamp(sin(t * .55) * 6 + 3, 0, 1), look, near: close })
      else if (c.how === 'sover') her.pose({ t, asleep: !B.busy, look, near: close }); else her.pose({ t, sits: c.how === 'sitter', eats: c.how === 'ater', look, near: close })
    }
    if ((meow -= dt) < 0) { meow = (K.bensa === 'tank' ? 3.5 : 7) + (t * 7 % 4); const k = clamp(1 - hypot(eyes.x - c.x, eyes.y - c.y, eyes.z - c.z) / (K.bensa === 'tank' ? 130 : 60), 0, 1) ** 1.6; if (k > .04) sound(c.how === 'sover' ? 'purr' : 'meow', k) }
  }
  return W
}

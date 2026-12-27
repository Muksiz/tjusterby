// Bensa in the first mission as she is seen and heard (rules: bensa.js, places: world/oil/oilbensa.js): the cat herself on her
// way, her paw prints, the barrels, the sandwich and the player's camera, her owner in the main gate's house, and how she is
// carried: in the player's arms, in a bicycle's basket or at a van's wheel. Part of nasteworld.js, loaded with the refinery. By day,
// once the mission is done, she sleeps beside her owner.
import * as THREE from 'three/webgpu'
import { bakeModel, bufGeometry } from '../assets/oil/geometry.js'
import { part } from '../assets/oil/animals.js'
import { catTailOut, createCat } from '../assets/oil/cat.js'
import { SEATS, rimAt, standBike, standVan } from '../assets/oil/rides.js'
import { createWalker } from '../assets/people/walker.js'
import { merge } from '../world/kit.js'
import { Buf, PAINT as C, paint } from '../world/oil/oilkit.js'
import { BARREL, BARRELS, CRATES, OWNER, SANDWICH, floorAt, legs, openBarrel, sandwich } from '../world/oil/oilbensa.js'
import { BENSA_LINES, EATS, createBensa, createPaws, guards, hasCamera, sits, wants } from './bensa.js'

const { sin, cos, PI, hypot, atan2, max, min, abs } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v
const PAW = paint(0xb5a589, .5), FAR = 110
// how long a barrel takes to fall, how long each of her lines stays, and how long before she says no again to whoever wants past her (s)
const FALLS = .55, SAID = 5, NO = 6
// at the wheel of a van: on the driver's lap, across from the right, a paw on each side of the rim's top. She looks where she steers
// (how far she is from the middle of the wheel, in a truck too)
const LAP = { x: -.19, y: -.25, z: .04, a: .4 }

// M: naste.js's; hooks: nasteworld.js's: line, save, paper, home(): she has been given back, taken(): something else has the player's hands or ears just now
export function createBensaWorld(M, hooks) {
  const K = M.kept, say = (l, secs = SAID) => hooks.line(l, secs)
  let ctx = null, her = null, rolf = null, tail = null, cam = null, food = null, prints = {}, held = null, bike = null, basket = null, van = null, cab = null, barrels = [], meow = 3, told = 0, vWas = 0, still = 0, no = NO, had = true
  const feet = { z: 0 }
  const holds = [new THREE.Vector3(), new THREE.Vector3()], inv = new THREE.Matrix4(), drives = createPaws(), tipped = BARRELS.map(() => 0)
  const sound = (n, ...a) => ctx?.sound(n, ...a)
  const B = createBensa(K, (what, k) => {
    if (BENSA_LINES[what]) say(BENSA_LINES[what], what === 'stold' ? 7 : what === 'kamera' ? 3 : SAID)
    if (what === 'stold') { sound('page'); sound('meow', .9, 'steal') }
    else if (what === 'fel') { const b = BARRELS[k]; sound('barrelTip', 148 + k * 9, .95, b && { x: b.x, y: floorAt(b.x, b.z), z: b.z }); sound('hiss', .9) }
    else if (what === 'hittad') { sound('barrelTip', 122, .85); sound('meow', 1, 'happy') }
    else if (what === 'gomd') sound('barrelTip', 135, .5)
    else if (what === 'hopp') sound('catJump', .65)
    else if (what === 'hungrig') sound('meow', .9, 'hungry')
    else if (what === 'kamera') { sound('purr', 1); sound('photoKeep') }
    else if (what === 'famnen') sound('meow', .8, 'happy')
    else if (what === 'hemma') { sound('meow', .85, 'happy'); sound('purr', .95); hooks.home?.() }
    hooks.save()
  })
  const mesh = b => { const g = new THREE.Group(); for (const k of [].concat(b)) if (k.m) g.add(new THREE.Mesh(bufGeometry(k), ctx.air.solid)); return g }
  const solid = parts => new THREE.Mesh(bakeModel(new THREE.Mesh(merge(parts), new THREE.MeshBasicMaterial({ vertexColors: true })), { gloss: .15 }), ctx.air.solid)
  // her prints along one stretch; none in a leap or on the stairs
  function trail(pts) {
    const b = new Buf(), dot = (x, y, z, r) => { const v = (a, d) => b.v(x + cos(a) * d, y, z + sin(a) * d, 0, 1, 0, PAW), m = v(0, 0); for (let k = 0; k < 6; k++) b.t(m, v(k / 6 * PI * 2, r), v((k + 1) / 6 * PI * 2, r)) }
    let d = 0, n = 0
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1], q = pts[i], l = hypot(q.x - p.x, q.z - p.z); if (q.leap || l < .01 || abs(q.y - p.y) > l * .35) { d = 0; continue }
      const ux = (q.x - p.x) / l, uz = (q.z - p.z) / l
      for (; d < l; d += .55, n++) { const e = n % 2 ? .1 : -.1, x = p.x + ux * d - uz * e, z = p.z + uz * d + ux * e, y = (p.up && q.up ? p.y + (q.y - p.y) * d / l : floorAt(x, z)) + .05; dot(x, y, z, .062); for (const w of [-.068, -.023, .023, .068]) dot(x + ux * (.092 - abs(w) * .3) - uz * w, y, z + uz * (.092 - abs(w) * .3) + ux * w, .026) }
      d -= l
    }
    const m = new THREE.Mesh(bufGeometry(b), ctx.air.solid); m.visible = false; ctx.scene.add(m); return m
  }
  function sitAtWheel(q, t) {
    standVan(van, cab, q); const { steered, wheel: [x, y, z] } = SEATS[q.kind], turned = clamp(q.steer * steered, -.5, .5), g = her.root
    g.position.set(x + LAP.x, y + LAP.y, z + LAP.z); g.updateMatrix(); inv.copy(g.matrix).invert()
    holds.forEach((h, i) => rimAt(q, (i ? .5 : -.5) + q.steer * steered - turned, .012, h).applyMatrix4(inv))
    her.pose({ t, holds, look: clamp(-LAP.a + turned * .9 + sin(t * .7) * .12, -1, .6) })
  }
  const W = {
    bensa: B,
    // ctx: nasteworld.js's
    start(c) {
      ctx = c; const G = () => new THREE.Group()
      her = createCat(mesh); held = G(); bike = G(); basket = G(); van = G(); cab = G(); bike.add(basket); van.add(cab); c.scene.add(her.root, held, bike, van)
      rolf = createWalker(solid, 3, { hair: 0xb9b4ab, beard: 0xb9b4ab }); rolf.root.name = 'husse'; rolf.root.position.set(OWNER.x + .04, OWNER.y, OWNER.z); rolf.root.rotation.y = OWNER.a; c.scene.add(rolf.root)
      if (M.done) return
      const all = legs(); for (const k in all) prints[k] = trail(all[k])
      const one = mesh(part(openBarrel)); barrels = BARRELS.map((b, i) => { const g = i ? one.clone() : one; g.position.set(b.x, floorAt(b.x, b.z), b.z); g.rotation.order = 'YXZ'; c.scene.add(g); return g })
      tail = mesh(catTailOut()); tail.rotation.z = -.9; c.scene.add(tail)
      food = mesh(part(sandwich)); c.scene.add(food)
      // (the player's camera, by its strap between her teeth)
      cam = mesh(part(s => {
        s.rbox(0, -.13, 0, .034, .058, .1, .008, C.black, { n: 1 }); s.box(0, -.082, 0, .035, .011, .1, C.silver); s.box(0, -.072, 0, .022, .014, .03, C.black)
        s.lathe(.017, -.106, .006, [[.021, 0], [.021, .012], [.018, .013], [.018, .03], [.013, .031], [0, .025]], C.dark, { seg: 14, axis: 'x' }); s.cyl(0, -.072, .036, .006, .006, C.red, { seg: 8 })
        for (const e of [-1, 1]) s.bar(0, -.082, e * .048, 0, .004, e * .014, .007, C.naste, { h: .003 }); s.bar(0, .004, -.016, 0, .004, .016, .007, C.naste, { h: .003 })
      })); her.head.add(cam); cam.position.set(.104, -.034, 0)
    },
    // (nor may anything more be carried)
    get full() { return K.bensa === 'famnen' || K.bensa === 'mat' },
    off(s) {
      switch (s.id) {
        case 'fat': return K.bensa !== 'fat' || B.running || B.cat.how !== 'gomd' || B.fallen.includes(s.n)
        case 'macka': return M.done || K.bensa !== 'macka' || B.running
        case 'gemacka': return M.done || B.food !== 'hand'
        case 'husse': return M.done || K.bensa !== 'famnen'
        default: return false
      }
    },
    use(s) {
      switch (s.id) {
        case 'fat': return B.look(s.n)
        case 'macka': if (!B.take()) return false; sound('page'); return true
        case 'gemacka': return B.feed()
        case 'husse': return B.give()
        default: return false
      }
    },
    // what she turns a van's wheel by, as the player's own keys do (input.s)
    paws(dt, q, s) {
      if (K.bensa !== 'famnen') { drives.rest(); return 0 }
      const pull = drives.step(dt, q.v, s, wants(q.x, q.z, q.h))
      if (drives.grabbed) { if (!told) say(['Bensa', 'Mjau. (Det betyder: hem, tack.)']); if (told++ % 4 === 0) sound('meow', .75, 'scold') }
      return pull
    },
    // where the player's feet are (they are moved after they have been pushed)
    see(me) { feet.z = me.z },
    // nobody walks through her owner or a barrel that stands, nor past her on the bridge
    push(o, y, r) {
      let hit = guards(K, o, y, r, feet)
      if (hit && no >= NO) { no = 0; say(BENSA_LINES.vakt, 3); sound('meow', .9, 'scold') }
      const round = (x, z, q, top) => { const dx = o.x - x, dz = o.z - z, d = hypot(dx, dz); if (d < q + r && d > 1e-4 && y < top) { o.x = x + dx / d * (q + r); o.z = z + dz / d * (q + r); hit = true } }
      if (abs(o.x - OWNER.x) < 9 && abs(o.z - OWNER.z) < 9) round(OWNER.x, OWNER.z, OWNER.r, OWNER.y + 1.4)
      if (!M.done && abs(o.z - BARRELS[0].z) < 6 && abs(o.x - BARRELS[3].x) < 14) BARRELS.forEach((b, i) => { if (!B.fallen.includes(i)) round(b.x, b.z, BARREL.r, floorAt(b.x, b.z) + BARREL.h) })
      return hit
    },
    update(dt, t, eyes, camera, me, ride, keys) {
      const near = (x, z, r = FAR) => abs(eyes.x - x) < r && abs(eyes.z - z) < r
      this.see(me); no += dt
      const v = ride ? ride.v : 0, hit = ride && !ride.brake ? abs(vWas) - abs(v) : 0; vWas = v
      B.step(M.done ? 0 : dt, me, { free: !ride && !me.on && !me.move && !hooks.taken?.() })
      const r = rolf.root; r.visible = near(OWNER.x, OWNER.z, 60)
      if (r.visible) { const to = atan2(me.x - OWNER.x, me.z - OWNER.z) - OWNER.a, d = hypot(me.x - OWNER.x, me.z - OWNER.z), way = atan2(sin(to), cos(to)); rolf.pose({ how: 'sit', t, turn: d < 12 ? clamp(way, -1.1, 1.1) : 0, nod: d < 12 ? 0 : .3 + sin(t * .8) * .04 }) }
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
      // (at the wheel or on a bicycle it is put away)
      const F = B.food; food.visible = F === 'bord' ? near(SANDWICH.x, SANDWICH.z, 30) : F === 'hand' ? !ride : F === 'katt'
      if (F === 'hand') { food.position.set(.17, -.2, -.42).applyQuaternion(camera.quaternion).add(camera.position); food.quaternion.copy(camera.quaternion); food.scale.setScalar(1) } else if (F === 'katt') { const c = B.cat; food.rotation.set(0, c.a + .3, 0); food.position.set(c.x + cos(c.a) * .33, floorAt(CRATES.x, CRATES.z) + CRATES.h + .01, c.z - sin(c.a) * .33); food.scale.setScalar(max(.35, food.scale.x - dt / EATS * .65)) } else { food.rotation.set(0, .3, 0); food.position.set(SANDWICH.x, SANDWICH.y + .012, SANDWICH.z); food.scale.setScalar(1) }
      cam.visible = !hasCamera(K)
      if (had !== !cam.visible) hooks.camera?.(had = !cam.visible)
    },
  }
  function cat(dt, t, eyes, camera, me, ride, keys, near, hit) {
    const g = her.root, c = B.cat, carried = !M.done && K.bensa === 'famnen', onBike = ride?.kind === 'bike', onVan = !!ride && !onBike, up = !carried ? ctx.scene : onBike ? basket : onVan ? cab : held
    // (in one's arms, in the bicycle's basket with her paws on its rim, or at a van's or a truck's wheel)
    if (g.parent !== up) { up.add(g); if (up === basket) g.position.set(.74, 1, 0); else if (up === held) g.position.set(0, 0, 0); g.rotation.set(0, up === cab ? LAP.a : 0, up === basket ? .3 : 0) }
    held.visible = !keys?.outside
    if (carried) {
      g.visible = true
      if (onBike) { standBike(bike, basket, ride); her.pose({ t, look: sin(t * .6) * .7 }) } else if (onVan) sitAtWheel(ride, t); else {
        const bob = sin((me.stride ?? 0) * 4) * .006
        held.position.set(.06, -.4 + bob, -.46).applyQuaternion(camera.quaternion).add(camera.position); held.quaternion.copy(camera.quaternion); held.rotateY(2.2); held.rotateZ(.1); her.pose({ t, look: sin(t * .7) * .4 })
      }
      if (hit > 3) { sound('meow', 1, 'startled'); say(['Bensa', 'MJAU!'], 2.5) }
      return
    }
    const there = M.done || K.bensa ? c.how !== 'gomd' : sits(K)
    g.visible = there && near(c.x, c.z, 170); if (!there) return
    if (g.visible) {
      g.position.set(c.x, c.y, c.z); g.rotation.set(0, c.a, 0)
      const close = near(c.x, c.z, 16), a = atan2(-(eyes.z - c.z), eyes.x - c.x) - c.a, look = clamp(atan2(sin(a), cos(a)), -1.2, 1.2)
      if (c.how === 'springer') { her.pose({ t, run: max(.001, c.time), near: close }); g.position.y += abs(sin(c.time * 13)) * .1 }
      // (she washes a paw for a while, and looks up)
      else if (c.how === 'tvattar') her.pose({ t, sits: true, washes: hypot(me.x - c.x, me.z - c.z) < 4.5 ? 0 : clamp(sin(t * .55) * 6 + 3, 0, 1), look, near: close })
      else if (c.how === 'sover') her.pose({ t, asleep: true, look, near: close }); else her.pose({ t, sits: c.how === 'sitter', eats: c.how === 'ater', look, near: close })
    }
    if ((meow -= dt) < 0) {
      meow = 7 + (t * 7 % 4)
      const dist = hypot(eyes.x - c.x, eyes.y - c.y, eyes.z - c.z)
      if (dist < 62 && (K.bensa || abs(eyes.y - c.y) < 6)) {
        const at = { x: c.x, y: c.y, z: c.z, ref: 10, maxDist: 65 }
        if (c.how === 'sover') sound('purr', .9, at)
        else sound('meow', .9, K.bensa === 'macka' ? 'hungry' : 'curious', at)
      }
    }
  }
  return W
}

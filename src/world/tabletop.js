
// What lies on the table beside the board, as if a game were in progress: two dice, play money and spare houses
// at the front right, and at the front left a brass compass whose needle points north (map north is −z).
// The compass can be picked up and thrown (grab, drag, release): it flies, bounces off houses and trees, slides,
// comes to rest on top of whatever is under it, and floats on open water. It changes nothing in the game.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { BOARD, rng } from './geo.js'
import { mesh, instanced } from './kit.js'
import { SNACKVIKEN } from './winter.js'

import { dieFace } from '../assets/tabletop/die.js'
import { note } from '../assets/tabletop/note.js'
import { houseGeo } from '../assets/tabletop/spareHouse.js'
import { R, buildCompass } from '../assets/tabletop/compass.js'

// ---------- the table ----------
// L: the land (heights), renderer: for the compass's height probe, emit: particles (its splash), top: the plinth's
// top face (the board stands on it), table: the table's height; level(x, z): the water's surface where there is open
// water, else null (the sea at 0 where the land is below it, unless the map says); spot: Snäckviken's ice, [x, z, r]
export function buildTabletop(L, scene, { renderer, emit, top, table, low = false, reduce = false, level = (x, z) => L.height(x, z) < -.4 ? 0 : null, spot = SNACKVIKEN } = {}) {
  const props = new THREE.Group()
  scene.add(props)
  const { x0, x1, z0, z1 } = BOARD

  // dice, one showing five and one six
  const faces = [3, 4, 1, 6, 2, 5].map(dieFace) // +x, −x, +y, −y, +z, −z: opposite faces add up to seven
  const dieGeo = new RoundedBoxGeometry(8, 8, 8, 4, 1.2)
  for (const [x, z, rx, ry] of [[x1 - 88, z1 + 30, Math.PI / 2, .5], [x1 - 72, z1 + 41, Math.PI, -.35]]) {
    const d = new THREE.Mesh(dieGeo, faces)
    d.rotation.order = 'YXZ'; d.rotation.set(rx, ry, 0)
    d.position.set(x, table + 4, z); d.castShadow = d.receiveShadow = true
    props.add(d)
  }

  // play money: a pile of each note, and a few loose ones fanned out
  const edge = new THREE.MeshStandardMaterial({ color: 0xeee8d8, roughness: .9 })
  const noteGeo = new THREE.BoxGeometry(30, .22, 15)
  const r = rng(77)
  for (const [i, [v, ink, tint]] of [[20, '#1f4f8a', '#cddcef'], [50, '#a4531a', '#f3d9bf'], [100, '#1f6b3d', '#cfe8d4']].entries()) {
    const face = new THREE.MeshStandardMaterial({ map: note(v, ink, tint), roughness: .85 })
    const n = 9 + Math.floor(r() * 6), cx = x1 - 190 + i * 36, cz = z1 + 40 + (i % 2) * 6, items = []
    for (let k = 0; k < n; k++) items.push({ x: cx + r.range(-.6, .6), y: table + .11 + k * .23, z: cz + r.range(-.6, .6), ry: r.range(-.07, .07) + (i - 1) * .12 })
    if (i === 2) for (let k = 0; k < 3; k++) items.push({ x: cx + 14 + k * 6, y: table + .11 + k * .23, z: cz + 14 + k * 3, ry: -.5 + k * .35 })
    props.add(instanced(noteGeo, [edge, edge, face, face, edge, edge], items))
  }

  // spare houses, one knocked over
  const hg = houseGeo()
  for (const [x, z, ry, tipped] of [[x1 - 40, z1 + 26, .3, false], [x1 - 31, z1 + 33, -.2, false], [x1 - 46, z1 + 37, 1.1, false], [x1 - 26, z1 + 45, .6, true]]) {
    const h = mesh(hg)
    h.rotation.order = 'YXZ'; h.rotation.set(0, ry, tipped ? Math.PI / 2 : 0)
    h.position.set(x, table + (tipped ? 2.45 : 0), z)
    props.add(h)
  }

  // ---------- the compass, and throwing it ----------
  const { group: compass, needle, frost } = buildCompass(low)
  scene.add(compass)
  const out = (x, z) => Math.max(x0 - x, x - x1, z0 - z, z - z1, 0)
  // sea ice: all of it in winter (setIce), and Snäckviken's always
  let iceK = 0
  const frozen = (x, z) => iceK > .5 || Math.hypot(x - spot[0], z - spot[1]) < spot[2] * .8
  // (the water's surface where the compass would float, or null)
  const wet = (x, z) => out(x, z) === 0 && !frozen(x, z) ? level(x, z) : null
  // the floor when nothing stands there: the land (the sea bed under open water, the ice on frozen water), the
  // plinth's top, the lip and the table (which the OLED theme hides from the probe)
  const floor = (x, z) => {
    const o = out(x, z)
    if (o === 0) { const h = L.height(x, z); return frozen(x, z) ? Math.max(h, level(x, z) ?? h) : h }
    return o <= 11 ? top : o <= 15 ? top - 12 : table
  }
  const probe = renderer ? surfaceProbe(renderer, scene, o => o === compass) : null
  // what the compass rests on at (x, z): it tilts a little towards the higher side, and its base lies just above
  // every point under it (trees, houses, vehicles, the board's edge), so nothing pokes through
  const RF = R + 1.8, OFFS = []
  for (let dz = -RF; dz <= RF; dz += 1.5) for (let dx = -RF; dx <= RF; dx += 1.5) if (dx * dx + dz * dz <= RF * RF) OFFS.push(dx, dz)
  const HS = new Float32Array(OFFS.length / 2), sup = { y: 0, a: 0, b: 0 }
  const QUAD = [[0, 0], [0, -RF * .6], [0, RF * .6], [RF * .6, 0], [-RF * .6, 0]]
  function support(x, z, moving) {
    probe?.cover(x, z, RF, moving ? .3 : 2)
    const fq = QUAD.map(([dx, dz]) => floor(x + dx, z + dz))
    let n = fq[1], s = fq[2], e = fq[3], w = fq[4]
    for (let k = 0; k < HS.length; k++) {
      const dx = OFFS[k * 2], dz = OFFS[k * 2 + 1], h = probe ? probe.at(x + dx, z + dz) : -Infinity
      HS[k] = h
      if (dz < 0) n = Math.max(n, h); else s = Math.max(s, h)
      if (dx > 0) e = Math.max(e, h); else w = Math.max(w, h)
    }
    const a = Math.max(-.3, Math.min(.3, (e - w) / (2.4 * RF))), b = Math.max(-.3, Math.min(.3, (s - n) / (2.4 * RF)))
    let y = -Infinity
    QUAD.forEach(([dx, dz], k) => { y = Math.max(y, fq[k] - a * dx - b * dz) })
    for (let k = 0; k < HS.length; k++) y = Math.max(y, HS[k] - a * OFFS[k * 2] - b * OFFS[k * 2 + 1])
    sup.y = y; sup.a = a; sup.b = b
    return sup
  }
  const DRAFT = 1.8 // how deep it floats
  const FAR = 170 // an invisible fence this far outside the board keeps the compass in reach
  const pos = new THREE.Vector3(x0 + 120, table, z1 + 46), vel = new THREE.Vector3()
  let held = false, settled = true, floating = false, yaw = 0, spin = 0, tiltX = 0, tiltZ = 0, tvX = 0, tvZ = 0
  let north = 0, northV = 0 // the needle's heading in the world (0 = north) and how fast it swings
  const hold = { plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), at: new THREE.Vector3(), off: new THREE.Vector3(), v: new THREE.Vector3() }
  const G = 420, _p = new THREE.Vector3()
  let nudgeIn = 6, lastT = null, onHit = null

  function place() {
    compass.position.copy(pos)
    // yaw first, then the tilts about the world's axes: tiltX lifts the north edge, tiltZ the east edge
    compass.rotation.order = 'XZY'; compass.rotation.set(tiltX, yaw, tiltZ)
    needle.rotation.y = north - yaw
  }
  place()
  const splash = k => {
    onHit?.(k, 'splash')
    emit?.burst(pos.x, .6, pos.z, Math.round(10 + 20 * k), { color: 0xe4f4f8, size: 2.2, grow: 5, life: .9, rise: 10 + 20 * k, speed: 20 + 40 * k, alpha: .85, spread: RF * .7 })
  }

  const api = {
    object: compass, props,
    set onHit(f) { onHit = f },
    // k: how frozen the sea is, 0 to 1
    setIce(k) { iceK = k },
    // drop it from above at (x, z) (for trying things from the console)
    drop(x, z) { held = settled = floating = false; pos.set(x, 60, z); vel.set(0, 0, 0) },
    // grab, drag and hit take a Raycaster
    hit: ray => ray.intersectObject(compass, true).length > 0,
    // grab: start holding where the ray meets it; the compass lifts and follows the pointer at that height
    grab(ray) {
      const h = ray.intersectObject(compass, true)[0]
      if (!h) return false
      held = true; settled = floating = false
      hold.plane.constant = -(pos.y + 16)
      hold.off.set(pos.x - h.point.x, 0, pos.z - h.point.z)
      hold.at.copy(pos).y += 16; hold.v.set(0, 0, 0)
      return true
    },
    drag(ray) {
      if (!held || !ray.ray.intersectPlane(hold.plane, _p)) return
      _p.add(hold.off)
      // keep the pointer's spot within reach of the camera's working area
      _p.x = Math.min(Math.max(_p.x, x0 - FAR), x1 + FAR); _p.z = Math.min(Math.max(_p.z, z0 - FAR), z1 + FAR)
      const under = Math.max(support(_p.x, _p.z, true).y, wet(_p.x, _p.z) ?? -Infinity)
      hold.at.set(_p.x, Math.max(-hold.plane.constant, under + 10), _p.z)
    },
    // let go: it flies off with the hand's speed, a little upwards, and spinning
    release() {
      if (!held) return
      held = false
      const v = hold.v.clone()
      const sp = Math.min(v.length(), 900)
      if (sp > 0) v.setLength(sp)
      vel.copy(v); vel.y = Math.max(vel.y, 0) + sp * .18
      spin += (Math.random() - .5) * sp * .012
    },
    update(t) {
      const dt = lastT == null ? 0 : Math.min(.05, t - lastT)
      lastT = t
      if (!dt) return
      let tgtX = 0, tgtZ = 0, lean = false
      if (held) {
        // follow the hand with a little lag, and remember how fast it moved
        const k = 1 - Math.exp(-dt * 18)
        _p.copy(pos)
        pos.lerp(hold.at, k)
        const v = _p.subVectors(pos, _p).divideScalar(dt)
        hold.v.lerp(v, 1 - Math.exp(-dt * 14))
        tiltX += (Math.max(-.5, Math.min(.5, hold.v.z * .0012)) - tiltX) * k
        tiltZ += (Math.max(-.5, Math.min(.5, -hold.v.x * .0012)) - tiltZ) * k
        spin *= Math.exp(-dt * 3)
        northV += -hold.v.x * .0024 * dt
      } else {
        const moving = !settled
        vel.y -= G * dt
        const nx = pos.x + vel.x * dt, nz = pos.z + vel.z * dt
        // a wall (a house, a tree, the side of the board or of the plinth): bounce off it
        if ((vel.x || vel.z) && support(nx, nz, moving).y > pos.y + 4) {
          const bx = support(nx, pos.z, moving).y > pos.y + 4, bz = support(pos.x, nz, moving).y > pos.y + 4
          if (bx || !bz) vel.x *= -.45
          if (bz || !bx) vel.z *= -.45
          onHit?.(Math.min(1, Math.hypot(vel.x, vel.z) / 500), 'knock')
          northV += (Math.random() - .5) * 3
        } else { pos.x = nx; pos.z = nz }
        // the fence
        if (out(pos.x, pos.z) > FAR) {
          if (pos.x < x0 - FAR || pos.x > x1 + FAR) vel.x *= -.5
          if (pos.z < z0 - FAR || pos.z > z1 + FAR) vel.z *= -.5
          pos.x = Math.min(Math.max(pos.x, x0 - FAR), x1 + FAR); pos.z = Math.min(Math.max(pos.z, z0 - FAR), z1 + FAR)
        }
        pos.y += vel.y * dt
        const s = support(pos.x, pos.z, moving)
        // open water: it floats, low in the water, bobbing, unless it rests on something there (a shallow, a boat)
        const bob = reduce ? 0 : Math.sin(t * 1.4) * .3 + Math.sin(t * .83 + 1) * .2
        const wl = wet(pos.x, pos.z), line = wl != null ? wl - DRAFT + bob : -Infinity
        const wasFloating = floating
        floating = line > s.y && pos.y < line + 1
        if (floating) {
          if (!wasFloating && vel.y < -60) { splash(Math.min(1, -vel.y / 500)); vel.y *= .25; northV += (Math.random() - .5) * 4 }
          // buoyancy pulls it to the waterline; the water slows it, and a slow current carries it off
          // (the water carries its weight: gravity is given back, so it settles at the waterline, not below it)
          vel.y += (G + (line - pos.y) * 55 - vel.y * 7) * dt
          const f = Math.exp(-dt * 1.4), ca = t * .05
          vel.x = vel.x * f + Math.cos(ca) * 2.2 * (1 - f); vel.z = vel.z * f + Math.sin(ca) * 1.4 * (1 - f)
          spin = spin * Math.exp(-dt * .8) + (reduce ? 0 : Math.sin(t * .3) * .02 * dt)
          if (!reduce) { tgtX = Math.sin(t * 1.3) * .045 + Math.sin(t * .7) * .02; tgtZ = Math.cos(t * 1.1) * .04 }
          settled = false
        } else if (pos.y <= s.y) {
          pos.y = s.y
          if (vel.y < -40) {
            // a bounce: it rattles, wobbles and the needle swings
            const hit = -vel.y
            onHit?.(Math.min(1, hit / 400), 'knock')
            vel.y = hit * .32
            tvX += (Math.random() - .5) * hit * .012; tvZ += (Math.random() - .5) * hit * .012
            northV += (Math.random() - .5) * hit * .05
            spin += (Math.random() - .5) * hit * .01
          } else vel.y = 0
          // sliding: friction on the ground
          const f = Math.exp(-dt * 4)
          vel.x *= f; vel.z *= f; spin *= Math.exp(-dt * 2.5)
          settled = vel.y === 0 && Math.hypot(vel.x, vel.z) < 4 && Math.abs(spin) < .2
          if (settled) { vel.x = vel.z = 0 }
          // it lies the way the ground under it lies
          tgtX = Math.atan(-s.b); tgtZ = Math.atan(s.a)
        } else { lean = true; settled = false }
        if (lean) {
          // in the air it leans into its flight
          tiltX += (Math.max(-.6, Math.min(.6, vel.z * .0008)) - tiltX) * (1 - Math.exp(-dt * 4))
          tiltZ += (Math.max(-.6, Math.min(.6, -vel.x * .0008)) - tiltZ) * (1 - Math.exp(-dt * 4))
        } else {
          // a rocking wobble that settles
          tvX += (-60 * (tiltX - tgtX) - 5 * tvX) * dt; tvZ += (-60 * (tiltZ - tgtZ) - 5 * tvZ) * dt
          tiltX += tvX * dt; tiltZ += tvZ * dt
        }
      }
      yaw += spin * dt
      // the needle: drawn back to north, dragged a little by the case turning under it, now and then nudged
      if (!reduce && settled && (nudgeIn -= dt) <= 0) { nudgeIn = 6 + Math.random() * 10; northV += (Math.random() - .5) * .5 }
      const d = Math.atan2(Math.sin(north), Math.cos(north))
      northV += (-14 * d - 1.3 * northV + .6 * (spin - northV)) * dt
      north += northV * dt
      // frost on the glass in winter, or in Snäckviken
      const fk = Math.max(iceK, Math.hypot(pos.x - SNACKVIKEN[0], pos.z - SNACKVIKEN[1]) < SNACKVIKEN[2] ? 1 : 0)
      frost.material.opacity += (fk - frost.material.opacity) * (1 - Math.exp(-dt * 1.5))
      frost.visible = frost.material.opacity > .01
      place()
    },
  }
  return api
}

// A height map of what stands round a point, seen from straight above: a small depth render of the scene (only
// solid meshes, without skip(o)) into a float texture, read back. cover() takes a new one when the area asked for
// is outside the last one, or the last one is older than maxAge seconds; at() reads it (−Infinity where there is
// nothing, or before the first capture).
function surfaceProbe(renderer, scene, skip) {
  if (!renderer.extensions.has('EXT_color_buffer_float')) return null
  const N = 160, HALF = N / 2, TOP = 400, NEAR = 1, FARZ = 480 // one pixel per world unit
  const rt = new THREE.WebGLRenderTarget(N, N, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
  const cam = new THREE.OrthographicCamera(-HALF, HALF, HALF, -HALF, NEAR, FARZ)
  cam.rotation.x = -Math.PI / 2 // looking down, with north at the top of the image
  const mat = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide })
  const buf = new Float32Array(N * N * 4), clear = new THREE.Color()
  let cx = 0, cz = 0, at = -Infinity
  function capture(x, z) {
    cx = Math.round(x); cz = Math.round(z); at = performance.now()
    cam.position.set(cx, TOP, cz); cam.updateMatrixWorld()
    const hidden = []
    scene.traverse(o => {
      if (!o.visible) return
      if (skip(o) || o.isPoints || o.isSprite || o.isLine || (o.isMesh && [].concat(o.material).some(m => m.transparent))) { o.visible = false; hidden.push(o) }
    })
    const bg = scene.background, prev = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate, alpha = renderer.getClearAlpha()
    renderer.getClearColor(clear)
    scene.background = null; scene.overrideMaterial = mat; renderer.shadowMap.autoUpdate = false
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear()
    renderer.render(scene, cam)
    renderer.readRenderTargetPixels(rt, 0, 0, N, N, buf)
    renderer.setRenderTarget(prev); renderer.setClearColor(clear, alpha)
    scene.background = bg; scene.overrideMaterial = null; renderer.shadowMap.autoUpdate = auto
    for (const o of hidden) o.visible = true
  }
  return {
    cover(x, z, r, maxAge) {
      if (Math.abs(x - cx) + r > HALF - 2 || Math.abs(z - cz) + r > HALF - 2 || performance.now() - at > maxAge * 1000) capture(x, z)
    },
    at(x, z) {
      const i = Math.floor(x - cx + HALF), j = Math.floor(cz + HALF - z) // row 0 is the image's bottom: the south
      if (i < 0 || j < 0 || i >= N || j >= N) return -Infinity
      const v = buf[(j * N + i) * 4]
      return v > 0 ? TOP - (NEAR + (1 - v) * (FARZ - NEAR)) : -Infinity
    },
  }
}

// The bad ending: GEM-1 turns the model into paperclips.
//
// Every standard material on the board gets a TSL shader patch: inside the "front" (a few growing
// circles) the surface becomes a heap of steel paperclips, with a cold glow where the front is moving.
// On top of that, real 3D paperclips pop up as the front passes, and at the very end a giant one rises
// where the data centres stood.
import * as THREE from 'three/webgpu'
import {
  uniform, uniformArray, renderGroup, Fn, If, Loop, select, float, vec2, vec3, vec4,
  sin, cos, dot, fract, floor, abs, length, min, clamp, smoothstep, mix, fwidth,
  positionLocal, positionWorld, normalWorldGeometry, modelWorldMatrix, modelWorldMatrixInverse,
  diffuseColor, diffuseContribution, roughness, metalness,
} from 'three/tsl'
import { standardMat } from './material.js'
import { BOARD, rng, clamp as clampNum, smooth } from './geo.js'
import { DC_SPOTS, TJ, oldAt } from './land.js'

// where the conversion spreads from: the data centres, Tjusterby, Borgå, Sköldvik (read when the world is built: the
// first two are the game's places, wherever the map shown puts them; the others given on the old board, through oldAt)
const blobs = () => [DC_SPOTS[0].slice(0, 2), TJ.slice(0, 2), oldAt(630, 110), oldAt(270, 545)]
// radius of each blob per stage (-1 = not yet), on the old board; stage -1 is GEM-1 just switched on
const RADII = {
  '-1': [55, -1, -1, -1],
  0: [95, -1, -1, -1],
  1: [140, 125, -1, -1],
  2: [200, 130, 140, -1],
  3: [330, 135, 150, 180],
  4: [800, 135, 150, 180],
  5: [4700, 135, 150, 180],
  6: [4700, 135, 150, 180],
}
// camera views that show each stage happen: [x, z, distance], on the old board
const STAGE_VIEW = { 1: [320, 170, 420], 2: [620, 120, 440], 3: [280, 500, 520], 4: [520, 400, 1450], 5: [520, 400, 1800] }
// (on the map shown: k, how many of its units to one of the old board's, as buildGem was given it)
let K = 1
export const stageView = st => { const v = STAGE_VIEW[st]; return v && [...oldAt(v[0], v[1]), v[2] * K] }

const gemBlobs = [0, 1, 2, 3].map(() => new THREE.Vector3(0, 0, -1))
const uGem = uniformArray(gemBlobs, 'vec3').setGroup(renderGroup)
const uGemOn = uniform(0).setGroup(renderGroup)
// uGemT: time, for the shaking; uGemShake: how hard the front shakes (1 while it spreads, calmer when it rests)
const uGemT = uniform(0).setGroup(renderGroup), uGemShake = uniform(0).setGroup(renderGroup)
const wob = (x, z) => (Math.sin(x * .031) + Math.sin(z * .027 + 1.3) + Math.sin((x + z) * .019 + 2.1)) * 7
// signed distance to the front, negative inside; the same sum as in the shader
function front(x, z) {
  let d = 1e5
  for (const v of gemBlobs) if (v.z > 0) d = Math.min(d, Math.hypot(x - v.x, z - v.y) - v.z)
  return d + wob(x, z)
}
// is this spot paperclips already?
export const inGem = (x, z) => uGemOn.value > 0 && front(x, z) < 0

// ---------- TSL helpers ----------
const gemHash = Fn(([p]) => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453)))

const gemFront = Fn(([w]) => {
  const d = float(1e5).toVar()
  Loop(4, ({ i }) => {
    const g = uGem.element(i)
    If(g.z.greaterThan(0.0), () => {
      d.assign(min(d, length(w.xz.sub(g.xy)).sub(g.z)))
    })
  })
  return d.add(
    sin(w.x.mul(0.031))
      .add(sin(w.z.mul(0.027).add(1.3)))
      .add(sin(w.x.add(w.z).mul(0.019).add(2.1)))
      .mul(7.0)
  )
})

const gemSeg = Fn(([p, a, b]) => {
  const pa = p.sub(a), ba = b.sub(a)
  return length(pa.sub(ba.mul(clamp(dot(pa, ba).div(dot(ba, ba)), 0.0, 1.0))))
})

// two nested loops of wire: a paperclip, seen from above, in a unit cell
const gemClip = Fn(([p]) => {
  const d = abs(gemSeg(p, vec2(-0.2, 0.0), vec2(0.2, 0.0)).sub(0.16))
  return min(d, abs(gemSeg(p, vec2(-0.12, 0.035), vec2(0.17, 0.035)).sub(0.095)))
})

const gemPattern = Fn(([q]) => {
  const px = length(fwidth(q))
  const col = vec3(0.12, 0.14, 0.18).toVar()
  Loop(2, ({ i }) => {
    const fl = float(i)
    const o = vec2(fl.mul(0.5), fl.mul(0.37))
    const c = floor(q.add(o))
    const f = fract(q.add(o)).sub(0.5)
    const h = gemHash(c.add(o.mul(13.0)))
    const a = h.mul(6.2832), cs = cos(a), sn = sin(a)
    const fp = f.add(vec2(gemHash(c.add(3.1)), gemHash(c.add(7.7))).sub(0.5).mul(0.25))
    const p = vec2(cs.mul(fp.x).sub(sn.mul(fp.y)), sn.mul(fp.x).add(cs.mul(fp.y)))
    const m = float(1.0).sub(smoothstep(float(0.032).sub(px), float(0.032).add(px), gemClip(p)))
    const base = vec3(0.7, 0.76, 0.83).mul(float(0.75).add(gemHash(c.add(9.0)).mul(0.35)))
    const c2 = select(
      h.greaterThan(0.95),
      select(h.greaterThan(0.985), vec3(0.85, 0.2, 0.2), select(h.greaterThan(0.97), vec3(0.2, 0.45, 0.85), vec3(0.95, 0.78, 0.2))),
      base
    )
    col.assign(mix(col, c2, m))
  })
  return mix(col, vec3(0.4, 0.45, 0.53), smoothstep(0.1, 0.35, px))
})

// patch a standard material so that it turns to paperclips inside the front
export function gemify(m) {
  if (!m?.isWorldStandardMaterial || m.userData.gem || m.userData.noGem) return false
  m.userData.gem = true
  m.fx.gem = {
    key: 'gem1',
    vertex() {
      // the world shudders along the front, and what is behind it is crumpled
      If(uGemOn.greaterThan(0.5), () => {
        const w = modelWorldMatrix.mul(vec4(positionLocal, 1.0)).xyz
        const gd = gemFront(w)
        const edge = float(1.0).sub(smoothstep(0.0, 16.0, abs(gd))).mul(uGemShake)
        const crumple = float(1.0).sub(smoothstep(-6.0, 0.0, gd))
        const d1 = vec3(
          sin(uGemT.mul(31.0).add(w.x.mul(1.7)).add(w.z.mul(0.3))),
          float(0.5).add(sin(uGemT.mul(43.0).add(w.z.mul(1.3))).mul(0.5)),
          cos(uGemT.mul(27.0).add(w.z.mul(1.9)).sub(w.x.mul(0.4)))
        ).mul(edge.mul(1.1))
        const d2 = vec3(
          gemHash(floor(w.xz.mul(0.7))),
          gemHash(floor(w.zx.mul(0.7)).add(3.0)),
          gemHash(floor(w.xz.mul(0.7)).add(7.0))
        ).sub(0.5).mul(crumple.mul(0.7))
        positionLocal.addAssign(modelWorldMatrixInverse.mul(vec4(d1.add(d2), 0.0)).xyz)
      })
    },
    init(_builder, st) {
      st.gemK = float(0.0).toVar()
      st.gemE = float(0.0).toVar()
      If(uGemOn.greaterThan(0.5), () => {
        const gd = gemFront(positionWorld)
        st.gemK.assign(float(1.0).sub(smoothstep(-1.5, 1.5, gd)))
        st.gemE.assign(float(1.0).sub(smoothstep(0.0, 6.0, abs(gd))))
      })
    },
    apply(_builder, st) {
      If(uGemOn.greaterThan(0.5), () => {
        const an = abs(normalWorldGeometry)
        const q = select(
          an.y.greaterThan(0.55),
          positionWorld.xz,
          select(an.x.greaterThan(an.z), positionWorld.zy, positionWorld.xy)
        ).mul(0.42)
        diffuseColor.rgb.assign(mix(diffuseColor.rgb, gemPattern(q), st.gemK))
        diffuseColor.a.assign(mix(diffuseColor.a, 1.0, st.gemK))
      })
    },
    variants(_builder, st) {
      If(uGemOn.greaterThan(0.5), () => {
        roughness.assign(mix(roughness, 0.3, st.gemK))
        metalness.assign(mix(metalness, 0.88, st.gemK))
        diffuseContribution.assign(diffuseColor.rgb.mul(metalness.oneMinus()))
      })
    },
    emissive(_builder, st) {
      const pulse = sin(uGemT.mul(23.0).add(positionWorld.x.mul(0.2)))
        .mul(sin(uGemT.mul(17.0).add(positionWorld.z.mul(0.23))))
        .mul(1.2)
      return vec3(0.45, 0.85, 1.0)
        .mul(st.gemE)
        .mul(float(1.4).add(uGemShake.mul(float(1.2).add(pulse))))
    },
  }
  m.needsUpdate = true
  return true
}
export function gemifyScene(scene) {
  scene.traverse(o => {
    if (!o.material) return
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) gemify(m)
  })
}

// a paperclip as a tube, standing in the xy plane, centred on the origin, about 3.8 units tall
export function clipGeometry(wire = .12, tubular = 64, radial = 5) {
  const pts = []
  const line = (x, y0, y1, n) => { for (let i = 0; i < n; i++) pts.push(new THREE.Vector3(x, y0 + (y1 - y0) * i / n, 0)) }
  const arc = (cx, cy, r, a0, a1, n) => { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push(new THREE.Vector3(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0)) } }
  line(.3, 1.2, .9, 2); arc(0, .9, .3, 0, -Math.PI, 8)
  line(-.3, .9, 3.4, 10); arc(.1, 3.4, .4, Math.PI, 0, 10)
  line(.5, 3.4, .5, 12); arc(0, .5, .5, 0, -Math.PI, 12)
  line(-.5, .5, 2.6, 8); pts.push(new THREE.Vector3(-.5, 2.6, 0))
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal')
  return new THREE.TubeGeometry(curve, tubular, wire, radial).translate(0, -1.9, 0)
}

// k: how many of the map's units to one of the old board's (a map is drawn bigger), for the front's reach
export function buildGem(L, scene, emit, { low = false, k = 1 } = {}) {
  K = k
  blobs().forEach(([x, z], i) => gemBlobs[i].set(x, z, -1))
  const RAD = st => RADII[st].map(v => v < 0 ? v : v * k)
  const steel = standardMat({ color: 0xe8eef4, metalness: .9, roughness: .24 })
  steel.userData.noGem = true

  // loose paperclips and heaps, lying on the board; they appear as the front passes
  // (as many to the area as on the old board)
  const N = Math.round((low ? 700 : 1300) * Math.min(k * k, 6)), r = rng(91)
  const geo = clipGeometry(.13, 48, 4).rotateX(-Math.PI / 2)
  const clips = new THREE.InstancedMesh(geo, steel, N)
  clips.receiveShadow = true
  clips.frustumCulled = false
  const items = []
  const heaps = Array.from({ length: Math.round(50 * Math.min(k * k, 6)) }, () => [r.range(BOARD.x0 + 20, BOARD.x1 - 20), r.range(BOARD.z0 + 20, BOARD.z1 - 20)])
  const _o = new THREE.Object3D(), _c = new THREE.Color()
  for (let i = 0; i < N; i++) {
    let x, z
    if (i % 3 === 0) { const [hx, hz] = heaps[i % heaps.length], a = r() * 6.28, d = r() * r() * 26; x = hx + Math.cos(a) * d; z = hz + Math.sin(a) * d }
    else { x = r.range(BOARD.x0 + 4, BOARD.x1 - 4); z = r.range(BOARD.z0 + 4, BOARD.z1 - 4) }
    const big = r() < .04
    const s = big ? r.range(5, 9) : r.range(1.4, 3.2)
    items.push({ x, z, y: Math.max(0, L.height(x, z)) + .14 * s, s, yaw: r() * 6.28, tilt: r.range(-.25, .25), t: -1 })
    const h = r()
    clips.setColorAt(i, _c.setHex(h > .97 ? 0xd84040 : h > .94 ? 0x3a72d0 : h > .92 ? 0xf0c030 : 0xd9dee3))
    _o.scale.setScalar(0); _o.updateMatrix(); clips.setMatrixAt(i, _o.matrix)
  }
  clips.visible = false
  clips.userData.dynamic = true
  scene.add(clips)

  // the monument: one giant paperclip where the data centres stood
  const mon = new THREE.Mesh(clipGeometry(.12, 220, 14), steel)
  mon.castShadow = true
  const MON = { x: DC_SPOTS[0][0], z: DC_SPOTS[0][1] - 4, s: 22 }
  const monY = Math.max(0, L.height(MON.x, MON.z)) + 1.9 * MON.s - .4 * MON.s
  mon.scale.setScalar(MON.s)
  mon.rotation.set(0, .5, .08)
  mon.position.set(MON.x, monY, MON.z)
  mon.visible = false
  scene.add(mon)

  // paperclips thrown out of the front while it spreads: they tumble through the air and land in a mess
  const FLY = low ? 70 : 180
  const flyers = new THREE.InstancedMesh(geo, steel, FLY)
  flyers.frustumCulled = false
  flyers.visible = false
  flyers.userData.dynamic = true
  const fly = Array.from({ length: FLY }, () => ({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, wx: 0, wy: 0, s: 1, landed: false }))
  _o.scale.setScalar(0); _o.updateMatrix()
  for (let i = 0; i < FLY; i++) flyers.setMatrixAt(i, _o.matrix)
  scene.add(flyers)
  let flyNext = 0
  const throwClip = (x, z) => {
    const f = fly[flyNext]; flyNext = (flyNext + 1) % FLY
    const a = Math.random() * 6.283, sp = 6 + Math.random() * 22
    Object.assign(f, { on: true, landed: false, x, y: Math.max(0, L.height(x, z)) + 1, z, vx: Math.cos(a) * sp, vy: 18 + Math.random() * 30, vz: Math.sin(a) * sp,
      rx: Math.random() * 6, ry: Math.random() * 6, wx: (Math.random() - .5) * 16, wy: (Math.random() - .5) * 16, s: 1.2 + Math.random() * (Math.random() < .1 ? 5 : 2) })
  }
  // a random spot on the front, near a blob that is still growing if there is one
  const edgePoint = () => {
    const live = gemBlobs.map((v, i) => [v, i]).filter(([v]) => v.z > 0)
    const growing = live.filter(([v, i]) => v.z < target[i] - .5)
    const pool = growing.length ? growing : live
    if (!pool.length) return null
    const [c] = pool[Math.floor(Math.random() * pool.length)], a = Math.random() * 6.283, dx = Math.cos(a), dz = Math.sin(a)
    let r = c.z
    for (let k = 0; k < 4; k++) r -= front(c.x + dx * r, c.y + dz * r)
    const x = c.x + dx * r, z = c.y + dz * r
    if (Math.abs(front(x, z)) > 4 || x < BOARD.x0 || x > BOARD.x1 || z < BOARD.z0 || z > BOARD.z1) return null
    return [x, z]
  }
  const spawnAcc = { spark: 0, dust: 0, fly: 0 }

  const target = [-1, -1, -1, -1]
  let stage = null, monT = -1, moving = false
  function setItem(i, k) {
    const it = items[i]
    _o.position.set(it.x, it.y, it.z)
    _o.rotation.set(it.tilt, it.yaw, it.tilt * .6)
    _o.scale.setScalar(Math.max(.001, it.s * k))
    _o.updateMatrix()
    clips.setMatrixAt(i, _o.matrix)
  }

  return {
    get stage() { return stage },
    // stage: null (no GEM-1), -1 … 6; instant = jump straight there (loading a save)
    set(st, instant = false) {
      if (st === stage) return
      stage = st
      uGemOn.value = st == null ? 0 : 1
      clips.visible = st != null
      flyers.visible = st != null
      if (st == null) { fly.forEach(f => { f.on = false }); _o.scale.setScalar(0); _o.updateMatrix(); for (let i = 0; i < FLY; i++) flyers.setMatrixAt(i, _o.matrix); flyers.instanceMatrix.needsUpdate = true; uGemShake.value = 0 }
      const R = st == null ? [-1, -1, -1, -1] : RAD(st)
      R.forEach((v, i) => { target[i] = v; if (instant || st == null || v < 0) gemBlobs[i].z = v })
      if (st == null || instant) {
        items.forEach((it, i) => { const on = st != null && front(it.x, it.z) < 0; it.t = on ? 9 : -1; setItem(i, on ? 1 : 0) })
        clips.instanceMatrix.needsUpdate = true
      }
      if (st == null) { mon.visible = false; monT = -1 }
    },
    // the giant paperclip: rise() animates it, show() puts it there
    rise(dur = 5) { mon.visible = true; monT = 0; mon.userData.dur = dur },
    show(on) { mon.visible = on; monT = on ? 1e9 : -1; mon.position.y = monY },
    // how hard the camera should shake (0 when calm or with reduced motion)
    get shake() { return stage == null || stage >= 5 ? 0 : moving ? uGemShake.value : 0 },
    update(dt, still, elapsed = dt) {
      if (stage == null) return
      // grow the front towards the stage's radii
      moving = false
      gemBlobs.forEach((v, i) => {
        const tgt = target[i]
        if (tgt < 0 || v.z >= tgt) return
        if (v.z < 0) v.z = 0
        v.z = still ? tgt : Math.min(tgt, v.z + clampNum((tgt - v.z) * .3, 22 * K, 120 * K) * dt)
        moving = true
      })
      // paperclips pop up just behind the front
      let dirty = false
      items.forEach((it, i) => {
        if (it.t < 0) {
          if (!moving || front(it.x, it.z) > -2) return
          it.t = 0
          if (!still && Math.random() < .35) emit.burst(it.x, it.y + 1, it.z, 5, { color: 0xcfe4f2, size: 1.3, life: .8, rise: 5, speed: 8, bright: true, alpha: .9 })
        }
        if (it.t >= .6) return
        it.t = still ? .6 : it.t + dt
        // they pop up too big and snap back
        const k = smooth(0, .6, it.t)
        setItem(i, k + Math.sin(k * Math.PI) * .7); dirty = true
      })
      if (dirty) clips.instanceMatrix.needsUpdate = true

      // chaos along the front: shaking, sparks, dust and flying paperclips (none of it with reduced motion)
      uGemShake.value = still || stage >= 5 ? 0 : uGemShake.value + ((moving ? 1 : .25) - uGemShake.value) * Math.min(1, dt * 2)
      if (!still) {
        uGemT.value += dt
        if (moving) {
          spawnAcc.spark += dt * 30; spawnAcc.dust += dt * 12; spawnAcc.fly += dt * (low ? 10 : 24)
          for (; spawnAcc.spark >= 1; spawnAcc.spark--) {
            const p = edgePoint(); if (!p) continue
            emit.burst(p[0], Math.max(0, L.height(p[0], p[1])) + 1.5, p[1], 7, { color: Math.random() < .3 ? 0xffe08a : 0xbfe8ff, size: 1.1, life: .7, rise: 9, speed: 14, bright: true, alpha: 1 })
          }
          for (; spawnAcc.dust >= 1; spawnAcc.dust--) {
            const p = edgePoint(); if (!p) continue
            emit.puff(p[0], Math.max(0, L.height(p[0], p[1])) + 1, p[1], { color: 0x9aa4ab, size: 5, grow: 18, life: 2.2, rise: 4, drift: 5, alpha: .55 })
          }
          for (; spawnAcc.fly >= 1; spawnAcc.fly--) { const p = edgePoint(); if (p) throwClip(...p) }
        }
        let any = false
        fly.forEach((f, i) => {
          if (!f.on || f.landed) return
          any = true
          f.vy -= 40 * dt
          f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt
          f.rx += f.wx * dt; f.ry += f.wy * dt
          const g = Math.max(0, L.height(f.x, f.z)) + .15 * f.s
          if (f.y < g && f.vy < 0) {
            // bounce once, then lie flat where it fell
            if (f.vy < -12) { f.vy *= -.35; f.vx *= .5; f.vz *= .5; f.y = g }
            else { f.y = g; f.landed = true; f.rx = (Math.random() - .5) * .5 }
          }
          _o.position.set(f.x, f.y, f.z); _o.rotation.set(f.rx, f.ry, 0); _o.scale.setScalar(f.s); _o.updateMatrix()
          flyers.setMatrixAt(i, _o.matrix)
        })
        if (any) flyers.instanceMatrix.needsUpdate = true
      }
      if (monT >= 0 && monT < 1e9) {
        monT += elapsed
        const k = clampNum(monT / mon.userData.dur, 0, 1), e = 1 - (1 - k) ** 3
        mon.position.y = monY - 3.8 * MON.s * (1 - e)
        mon.rotation.y = .5 + (1 - e) * 1.4
        if (!still && Math.random() < dt * 30 && k < 1) emit.puff(MON.x + (Math.random() - .5) * 40, Math.max(0, L.height(MON.x, MON.z)) + 2, MON.z + (Math.random() - .5) * 30, { color: 0xb8c4cc, size: 6, grow: 16, life: 2.4, rise: 3, drift: 4 })
      }
    },
  }
}

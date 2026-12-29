// The data center under the gravel pits (docs/story-mode.md, "Fråga mig vad som helst"): a first-person place (fpplaces.js)
// for the story, built when one travels there and disposed of on the way out. Its plan is dcplan.js, how one walks in it
// dcwalk.js, what isn't right in it dctricks.js, what it looks like assets/datacenter/. The place only: no mission yet.
//
// How it holds nearly thirty rooms: a thousand lamps are baked at load into one volume of light (dclight.js), so that a
// lamp costs nothing in the frame; everything shares a handful of materials; only the rooms seen through the open doors
// are drawn, and in them only what the fog leaves. The room one is in has one real lamp with a shadow, drawn once.
import * as THREE from 'three/webgpu'
import { paintSheet } from '../../assets/datacenter/art.js'
import { artRect } from '../../assets/datacenter/artlist.js'
import { airMaterials, blackWater, buildAir, buildMotes, buildRoom, dcMaterials, depthFirst, geometryOf, liveScreen, roomLight, screenSky } from '../../assets/datacenter/draw.js'
import { dcPaintSteps, surfaceArrays } from '../../assets/datacenter/surfaces.js'
import { CAR, PITCH, ROOMS } from './dcrooms.js'
import { lightSteps, planBricks } from './dclight.js'
import { MOOD, SPAWN, planSteps } from './dcplan.js'
import { createLifts, createMovers, gangStep, stairStep, whiteStep } from './dctricks.js'
import { createLegs } from '../legs.js'
import { WALK, createGround, createWalker, feet, roomsSeen, stepWalk } from './dcwalk.js'
import {
  HEMMA_BED_EYE, HEMMA_BESIDE_BED, HEMMA_WRONG_FACE, SHAFT_FALL_MIN, UNCANNY_RISE_TIME, VITA_GLIDE_TIME,
  shaftRecover, shaftStrength, uncannyRise, vitaSeat,
} from './dcanim.js'
import { NO_ZOOM } from '../zoom.js'
import { nightExposure } from '../daytime.js'
import { smooth } from '../geo.js'

const clamp = (v, a, b) => v < a ? a : v > b ? b : v
const LOOK = .0024, PITCH_MAX = 1.48, STEP = { grating: ['schakt', 'ror'], grass: ['falt', 'by', 'hack', 'skog', 'gem'], wetstep: ['kulvert', 'sjo'] }
const stepOf = Object.fromEntries(Object.entries(STEP).flatMap(([s, l]) => l.map(id => [id, s])))
// Rooms where a pixel is covered many times over: their depth is drawn first (draw.js depthFirst). It costs their triangles
// and draw calls once more, so not where little is hidden, nor for the field's stalks on Låg, which are fewer
const DEEP_ROOMS = new Set(['arkiv', 'skog'])
export const DC_FOV = 68

export async function buildDatacenterWorld({ el, keys, lock = null, zoom = NO_ZOOM, renderer = null, quality = 'high', artScale = 1, reduce = false, progress = () => {}, onExit, onState, onNote, onSound }) {
  const low = quality === 'low', breath = () => new Promise(r => setTimeout(r)), sound = (...a) => onSound?.(...a)
  const spread = async g => { let s, t = performance.now(); do { s = g.next(); if (performance.now() - t > 40) { await breath(); t = performance.now() } } while (!s.done); return s.value }
  progress('Hissen är på väg…'); await breath()
  const plan = await spread(planSteps()), rooms = Object.values(plan.rooms)
  progress('Tänder tusen lampor…')
  const bricks = planBricks(rooms, low ? .7 : 1), baked = await spread(lightSteps(rooms, bricks))
  progress('Målar korridorerna…')
  const size = low ? 128 : 256, anisotropy = low ? 2 : 8, [tone, relief] = surfaceArrays(await spread(dcPaintSteps(size)), size, anisotropy)
  const sheet = await spread(paintSheet(low ? .5 : artScale, anisotropy))

  const scene = new THREE.Scene(); scene.background = new THREE.Color(0); scene.fog = new THREE.Fog(0, 10, 60)
  const M = dcMaterials({ tone, relief, sheet, baked, low }), A = airMaterials(M), geos = new Map(), extra = [sheet, tone, relief], R = {}
  // the lamp with the shadow, the light that wanders, the one in the hand
  const key = new THREE.SpotLight(0xffffff, 0, 0, .8, .5, 2), wander = new THREE.PointLight(0xffffff, 0, 16, 2), torch = new THREE.PointLight(0xffe8c8, 0, 12, 2)
  key.castShadow = !low; key.shadow.autoUpdate = false; key.shadow.mapSize.setScalar(2048); key.shadow.camera.near = .5; key.shadow.camera.far = 90; key.shadow.bias = -.0006; key.shadow.normalBias = .03; key.shadow.radius = 3
  if (renderer) renderer.shadowMap.enabled = !low
  scene.add(key, key.target, wander, torch)
  progress('Flyttar in serverskåpen…')
  for (const r of rooms) {
    r.light = roomLight(bricks.bricks[r.id])
    const b = buildRoom(r, plan.kit, M, geos), air = buildAir(r, A); b.group.add(air); scene.add(b.group)
    const halos = air.children.find(m => m.userData.face)
    R[r.id] = { r, ...b, halos, meshes: b.group.children.filter(m => m.isMesh) }
    if (low) for (const m of R[r.id].meshes) if (/stalk|reed|clip/.test(m.name) && m.count) m.count = Math.ceil(m.count * .5)
    if (DEEP_ROOMS.has(r.id) || (r.id === 'falt' && !low)) for (const m of R[r.id].meshes) if (!m.material.transparent && !b.small.includes(m)) depthFirst(m, M)
    await breath()
  }
  // a thing that moves, made of one of the kit's models
  function mover(model, room, n = 0) {
    const src = plan.kit.models.get(model), g = new THREE.Group()
    for (const list in src.buf) {
      const k = `${model}|${list}`; let geo = geos.get(k); if (!geo) geos.set(k, geo = geometryOf(src.buf[list]))
      let m
      if (n) { const q = new THREE.BufferGeometry(); for (const a in geo.attributes) q.setAttribute(a, geo.attributes[a]); q.setIndex(geo.index); q.setAttribute('tint', new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3)); m = new THREE.InstancedMesh(q, M.get({ instanced: true }), n); m.frustumCulled = false } else m = new THREE.Mesh(geo, M.get({}))
      m.userData.dc = R[room].r.light; m.castShadow = !n; m.receiveShadow = true; m.name = `${room} ${model}`; g.add(m)
    }
    R[room].group.add(g); return g
  }
  const flat = (room, w, h, mat, { x, y, z, ry = 0, rx = 0 }) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.rotation.set(rx, ry, 0, 'YXZ'); m.position.set(x, y, z); m.userData.dc = R[room].r.light; R[room].group.add(m); return m }
  // a display with letters on it
  function display(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c), m = new THREE.MeshBasicMaterial({ map: t }), g = c.getContext('2d'); t.colorSpace = THREE.SRGBColorSpace; let was = null; extra.push(t, m); return { mat: m, show(s, px, colour) { if (s === was) return; was = s; g.fillStyle = '#0a0504'; g.fillRect(0, 0, w, h); g.fillStyle = colour; g.font = `700 ${px}px monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, w / 2, h / 2 + px * .05); t.needsUpdate = true } } }

  // ---------- what moves, or shows something ----------
  const G = createGround(plan), lifts = createLifts(plan, G), movers = createMovers(plan, G), rackOf = movers.all.map((_, n) => R.hall.moving[`m${n}`])
  const marks = id => plan.rooms[id].marks, say = display(160, 54), queue = display(512, 128)
  for (const p of lifts.stops) { const t = marks(p.s.id).tal; flat(p.s.id, t.w, t.h, say.mat, t); p.leaves = [-1, 1, -1, 1].map((s, i) => { const g = mover('dorrblad', i < 2 ? p.s.room : p.s.id); g.rotation.y = p.s.ry; g.userData.side = s; g.userData.open = -1; g.userData.car = i > 1; return g }) }
  const setLeaves = p => { for (const g of p.leaves) { if (g.userData.open === p.open) continue; g.userData.open = p.open; const u = g.userData.side * (.325 + p.open * p.open * (3 - 2 * p.open) * .64), v = CAR.r + CAR.gap * .5, s = Math.sin(p.s.ry), c = Math.cos(p.s.ry); g.position.set(p.s.x + u * c + v * s, p.s.y, p.s.z - u * s + v * c) } }
  flat('vant', marks('vant').ko.w, marks('vant').ko.h, queue.mat, marks('vant').ko)
  const skyOf = (id, evening) => { const [x0, x1, z0, z1] = ROOMS[id].box, m = flat(id, x1 - x0, z1 - z0, screenSky(M, sheet, artRect('signal'), { evening }), { x: (x0 + x1) / 2, y: ROOMS[id].y + ROOMS[id].h - .02, z: (z0 + z1) / 2, rx: Math.PI / 2 }); m.name = `${id} sky` }
  skyOf('falt', false); skyOf('by', true)
  const fan = mover('flakt', 'kated'); fan.position.set(marks('kated').fan.x, marks('kated').fan.y, marks('kated').fan.z)
  const swing = mover('swing', 'by'); swing.position.set(marks('by').swing.x, marks('by').swing.y, marks('by').swing.z); swing.rotation.order = 'YXZ'; swing.rotation.y = .4
  // the lake: what stands in it once more, upside down under the surface, and the water over that
  const lake = R.sjo, surface = plan.rooms.sjo.y + plan.rooms.sjo.water, under = new THREE.Group(); under.name = 'sjo mirrored'
  { const l = { ...plan.rooms.sjo.light, flip: new THREE.Vector2(surface, 1) }
    for (const m of lake.meshes) { if (/ (blob|float|glass)$/.test(m.name) || lake.small.includes(m)) continue; const c = m.isInstancedMesh ? new THREE.InstancedMesh(m.geometry, m.material, m.count) : new THREE.Mesh(m.geometry, m.material); if (c.isInstancedMesh) { c.instanceMatrix = m.instanceMatrix; c.boundingSphere = m.boundingSphere } c.userData.dc = l; c.name = `${m.name} mirrored`; c.matrixAutoUpdate = false; under.add(c) }
    under.scale.y = -1; under.position.y = surface * 2; lake.group.add(under)
    const [x0, x1, z0, z1] = ROOMS.sjo.box, w = flat('sjo', x1 - x0, z1 - z0, blackWater(M), { x: (x0 + x1) / 2, y: surface, z: (z0 + z1) / 2, rx: -Math.PI / 2 }); w.renderOrder = 2; w.name = 'sjo water' }
  // traffic on the copper, clips out of the machine
  const tracks = plan.rooms.kret.tracks.map(P => { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2])); return { P, L, all: L.at(-1) } })
  const CARS = low ? 24 : 52, cars = mover('electron', 'kret', CARS), DROPS = low ? 20 : 44, drops = mover('clip', 'gem', DROPS), spout = marks('gem').spout
  // the camera behind one that isn't there: seen on the wall of the control room, and on one's own computer
  const film = new THREE.RenderTarget(low ? 256 : 512, low ? 90 : 180, { type: THREE.HalfFloatType }), behind = new THREE.PerspectiveCamera(58, 512 / 180, .1, 80), me3 = new THREE.Group(), ONLY = 2, liveMat = liveScreen(film.texture, M); extra.push(film, liveMat)
  { const coat = new THREE.MeshStandardMaterial({ color: 0x3b4148, roughness: .9, emissive: 0x20262c }), skin = new THREE.MeshStandardMaterial({ color: 0x4a3426, roughness: .9, emissive: 0x1c1410 }); extra.push(coat, skin)
    const put = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.layers.set(ONLY); me3.add(o) }
    put(new THREE.CapsuleGeometry(.21, .5, 4, 10), coat, 0, 1.12, 0); put(new THREE.SphereGeometry(.125, 12, 10), skin, 0, 1.68, 0); for (const s of [-1, 1]) { put(new THREE.CapsuleGeometry(.08, .62, 3, 8), coat, s * .11, .42, 0); put(new THREE.CapsuleGeometry(.06, .5, 3, 8), coat, s * .29, 1.1, 0) } }
  behind.layers.enable(ONLY); scene.add(me3)
  const live = [flat('drift', marks('drift').live.w, marks('drift').live.h, liveMat, marks('drift').live), flat('by', marks('by').hem.w, marks('by').hem.h, liveMat, marks('by').hem)]
  const motes = buildMotes(M, low ? 500 : 1500); scene.add(motes); motes.visible = !reduce
  // (what never moves keeps its matrix)
  for (const id in R) R[id].group.matrixAutoUpdate = false

  // ---------- the walker ----------
  const me = createWalker(SPAWN), input = { f: 0, s: 0, run: false, jump: false, crouch: false }, euler = new THREE.Euler(0, 0, 0, 'YXZ'), view = new THREE.Matrix4(), seen = new Set(), exposure0 = renderer?.toneMappingExposure ?? 1
  const st = { loops: 0, found: false }, look = { room: '', bright: 1, near: 10, far: 60, fog: new THREE.Color(), want: new THREE.Color(), keyI: 0 }
  let drag = null, near = null, told, leaving = false, sitting = null, step = 0, still = 0, echo = 0, ring = 0, filmed = 0, turned = false, dip = { room: '', at: 20, till: 0 }
  // embodied animations (dcanim.js): big-fall knee recovery, Vita rummet CRT glide, and memory-house uncanny bed rise
  const recover = { t: -1, strength: 0, now: { dy: 0, pitch: 0, roll: 0, pace: 1, done: true } }
  const vita = { at: 0, dir: 0, told: false, spot: null, from: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, saved: { x: 0, y: 0, z: 0 }, now: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0 } }
  const rise = { t: -1, from: { yaw: 0, pitch: 0 }, now: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0 } }
  const resetAnim = () => { sitting = null; rise.t = -1; vita.dir = 0; vita.at = 0; recover.t = -1; recover.now.dy = recover.now.pitch = recover.now.roll = 0; recover.now.pace = 1; recover.now.done = true }
  const finishBed = (setYaw = false) => {
    me.x = HEMMA_BESIDE_BED.x; me.z = HEMMA_BESIDE_BED.z
    const f = G.floor('by', me.x, me.z, ROOMS.by.y, 1.6); if (f > -Infinity) me.y = f
    me.legs = createLegs(); me.loose = false
    if (setYaw) { me.yaw = HEMMA_WRONG_FACE; me.pitch = -.03 }
    rise.t = -1; sitting = null; tell(true)
  }
  function standUp(now = reduce) {
    if (!sitting) return false
    if (sitting === 'computer') {
      if (now) {
        me.x = vita.saved.x; me.y = vita.saved.y; me.z = vita.saved.z
        sitting = null; vita.dir = 0; vita.at = 0; tell(true)
        return true
      }
      if (vita.dir > 0) { vita.dir = -1; tell(true) }
      return true
    }
    if (sitting === 'bed') {
      if (rise.t < 0) { rise.from.yaw = rise.now.yaw = me.yaw; rise.from.pitch = rise.now.pitch = me.pitch }
      if (!now) { if (rise.t < 0) { rise.t = 0; tell(true) } return true }
      finishBed(true)
      return true
    }
    sitting = null; tell(true); return true
  }
  const captured = () => !!lock?.locked, onBlur = () => { drag = null }, onDown = e => { if (e.button === 0 && !captured()) drag = { x: e.clientX, y: e.clientY } }, onUp = () => { drag = null }
  const onMove = e => {
    let dx, dy
    if (captured()) { dx = e.movementX || 0; dy = e.movementY || 0 } else if (drag && e.buttons) { dx = e.clientX - drag.x; dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY } else return
    me.yaw -= dx * LOOK * zoom.turn; me.pitch = clamp(me.pitch - dy * LOOK * zoom.turn, -PITCH_MAX, PITCH_MAX)
  }
  el.addEventListener('pointerdown', onDown); addEventListener('pointerup', onUp); addEventListener('pointermove', onMove); addEventListener('blur', onBlur)
  function tell(force = false) {
    near = null
    if (!sitting) {
      const p = lifts.aboard(me)
      if (p) near = { id: p.s.id, lift: true, prompt: 'Tryck' }
      else if (!lifts.ride) { let best = 9; for (const s of plan.rooms[me.room].spots) { const d = Math.hypot(me.x - s.x, me.z - s.z); if (d < s.r && Math.abs(feet(me) - s.y) < 1.6 && d < best) { best = d; near = s } } }
    }
    const prompt = sitting
      ? (sitting === 'bed' && rise.t < 0) || (sitting === 'computer' && vita.dir > 0 && vita.at >= 1) ? 'Res dig' : null
      : near?.prompt ?? null
    const promptId = sitting ? (prompt ? 'stand' : null) : near?.id ?? null
    const k = sitting ? `sit:${sitting}:${prompt ?? ''}` : near ? `${me.room} ${near.id}` : ''
    if (!force && k === told) return
    told = k; onState?.({ sitting, prompt, promptId, exit: '← Kör hem' })
  }
  function interact() {
    if (leaving) return false
    if (sitting) return standUp()
    if (!near) return false
    if (near.lift) { if (!lifts.go(me)) return false; sound('locker'); tell(); return true }
    if (near.exit) { if (!onExit) return false; leaving = true; onExit(); return true }
    if (near.bed) {
      recover.t = -1; sitting = 'bed'; rise.t = -1
      me.yaw = HEMMA_BED_EYE.yaw; me.pitch = HEMMA_BED_EYE.pitch
      tell(true); return true
    }
    if (near.id === 'gem1' && me.room === 'vit') {
      recover.t = -1; sitting = 'computer'
      vita.from.x = me.x; vita.from.y = me.y + WALK.eye + me.lift; vita.from.z = me.z; vita.from.yaw = me.yaw; vita.from.pitch = me.pitch
      vita.saved.x = me.x; vita.saved.y = me.y; vita.saved.z = me.z
      vita.at = reduce ? 1 : 0; vita.dir = 1; vita.told = false; vita.spot = near
      vita.now.yaw = me.yaw; vita.now.pitch = me.pitch
      if (reduce) {
        vitaSeat(vita.from, 1, vita.now)
        me.yaw = vita.now.yaw; me.pitch = vita.now.pitch
        vita.told = true
        onNote?.({ title: near.speaks ? near.title : '', text: near.text }); sound('paper')
      }
      tell(true); return true
    }
    if (near.to) { const [room, x, z, yaw] = near.to; resetAnim(); Object.assign(me, { room, x, z, y: ROOMS[room].y, yaw, legs: createLegs() }); sound('doorOpen'); tell(); return true }
    if (near.title) { onNote?.({ title: near.speaks ? near.title : '', text: near.text }); sound(near.ring ? 'key' : 'paper') }
    return true
  }

  // ---------- what is drawn ----------
  const _v = new THREE.Vector3(), openLink = l => !l.lift || lifts.openAt(liftId(l)) > .01
  const liftId = l => plan.lifts.find(q => q.id === l.lift).stops[l.stop].id
  function sight(eye) {
    roomsSeen(plan, me.room, eye, view.elements, openLink, seen)
    const far = look.far + 2, small = low ? 7 : 17
    for (const id in R) {
      const q = R[id], on = seen.has(id); q.group.visible = on
      if (!on) continue
      for (const m of q.meshes) { const s = m.boundingSphere ?? m.geometry.boundingSphere; m.visible = eye.distanceTo(s.center) - s.radius < (q.small.includes(m) ? small : far) }
    }
    // (a lift's doors belong to the room outside; the car has a pair of its own for when that isn't drawn)
    for (const p of lifts.stops) for (const g of p.leaves) if (g.userData.car) g.visible = !seen.has(p.s.room)
    // (the chairs that have turned round)
    for (const m of R.vant.moving.fram) m.visible &&= !turned
    for (const m of R.vant.moving.bak) m.visible &&= turned
  }
  // the air and the light of the room one has come to
  function arrive(now) {
    if (me.room === look.room) return
    const mood = MOOD[plan.rooms[me.room].car ? plan.lifts.flatMap(l => l.stops).find(s => s.id === me.room).room : me.room], first = !look.room
    look.room = me.room; look.mood = mood; look.want.set(mood.fog[0]).multiplyScalar(mood.haze ?? 1)
    if (first || now) { look.fog.copy(look.want); look.near = mood.fog[1]; look.far = mood.fog[2]; look.bright = mood.bright }
    motes.userData.set(mood.motes)
    const k = mood.key, y = (ROOMS[me.room] ?? ROOMS.schakt).y
    key.intensity = 0
    if (k && ROOMS[me.room]) { key.position.set(k.at[0], y + k.at[1], k.at[2]); key.target.position.set(k.to[0], y + k.to[1], k.to[2]); key.target.updateMatrixWorld(); key.color.set(k.c); key.angle = k.angle; key.intensity = k.i; key.shadow.needsUpdate = true; look.shadow = 2 }
    wander.color.set(mood.wander?.[0] ?? 0); wander.intensity = mood.wander?.[1] ?? 0; torch.intensity = mood.torch ?? 0
    dip = { room: me.room, at: mood.dips ? mood.dips * (.4 + Math.random() * .8) : Infinity, till: 0 }
  }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1), _e = new THREE.Euler()
  function animate(clock, dt, eye, camera) {
    const t = reduce ? 0 : clock
    for (const id of seen) R[id].halos?.userData.face(camera, eye)
    for (const p of lifts.stops) if (seen.has(p.s.room) || seen.has(p.s.id)) setLeaves(p)
    if (seen.has('hall')) movers.all.forEach((m, n) => { if (m.drawn === m.k) return; m.drawn = m.k; for (const o of rackOf[n]) { o.matrix.makeTranslation(m.k * PITCH, 0, 0); o.matrixWorldNeedsUpdate = true } })
    if (seen.has('kated')) { fan.rotation.z = -t * .55; if (me.room === 'kated' && !low && !reduce) key.shadow.needsUpdate = true }
    if (seen.has('by')) swing.rotation.x = Math.sin(t * 1.9) * (.28 + Math.sin(t * .13) * .22)
    if (seen.has('falt')) plan.rooms.falt.crows.forEach(([x, , z], n) => {
      // (each turns to one while it isn't looked at)
      const d = Math.hypot(x - me.x, z - me.z); if (-Math.sin(me.yaw) * (x - me.x) - Math.cos(me.yaw) * (z - me.z) > d * .45 && d < 26) return
      const a = Math.atan2(me.x - x, me.z - z); for (const o of R.falt.moving[`krake${n}`]) { o.matrix.makeTranslation(x, 0, z).multiply(_m.makeRotationY(a)).multiply(_m.makeTranslation(-x, 0, -z)); o.matrixWorldNeedsUpdate = true }
    })
    if (seen.has('kret')) {
      for (const o of cars.children) { for (let i = 0; i < CARS; i++) { const T = tracks[i % tracks.length], s = (t * (5 + i % 4) + i * 23) % T.all; let k = 1; while (T.L[k] < s) k++; const a = T.P[k - 1], b = T.P[k], u = (s - T.L[k - 1]) / (T.L[k] - T.L[k - 1]); _m.compose(_v.set(a[0] + (b[0] - a[0]) * u, a[1], a[2] + (b[2] - a[2]) * u), _q.setFromEuler(_e.set(0, Math.atan2(b[0] - a[0], b[2] - a[2]), 0)), _s); o.setMatrixAt(i, _m) } o.instanceMatrix.needsUpdate = true }
    }
    if (seen.has('gem')) for (const o of drops.children) { for (let i = 0; i < DROPS; i++) { const u = (t * .8 + i / DROPS * 1.6) % 1.6, a = i * 2.4; _m.compose(_v.set(spout.x + Math.cos(a) * u * .5, spout.y - u * u * 3.2, spout.z + u * .9 + Math.sin(a) * u * .4), _q.setFromEuler(_e.set(u * 5 + i, i, u * 3)), _s); o.setMatrixAt(i, _m) } o.instanceMatrix.needsUpdate = true }
    if (wander.intensity) { const a = clock * .33; wander.position.set(me.x + Math.sin(a) * 5.5, feet(me) + 1.5 + Math.sin(a * 2.3) * .7, me.z + Math.cos(a * 1.31) * 5.5) }
    torch.position.copy(eye)
  }
  // the picture from behind one, eight times a second, only where there is a screen for it
  function takeFilm(clock) {
    const home = me.room === 'by' && Math.hypot(me.x - live[1].position.x, me.z - live[1].position.z) < 9
    if (!renderer || !(me.room === 'drift' || home) || clock - filmed < .12) return
    filmed = clock
    const back = home ? 1.7 : 2.8, s = Math.sin(me.yaw), c = Math.cos(me.yaw)
    behind.position.set(me.x + s * back, feet(me) + 2.1, me.z + c * back); behind.lookAt(me.x - s * 3, feet(me) + 1.25, me.z - c * 3)
    me3.position.set(me.x, feet(me), me.z); me3.rotation.y = me.yaw; me3.updateMatrixWorld(true); behind.updateMatrixWorld()
    for (const m of live) m.visible = false
    const was = renderer.getRenderTarget(); renderer.setRenderTarget(film); renderer.render(scene, behind); renderer.setRenderTarget(was)
    for (const m of live) m.visible = true
  }

  function update(clock, dt, camera) {
    const k = keys.held
    input.f = (k.has('fwd') ? 1 : 0) - (k.has('back') ? 1 : 0); input.s = (k.has('right') ? 1 : 0) - (k.has('left') ? 1 : 0); input.run = !!keys.fast; input.jump = !!keys.jump; input.crouch = !!keys.crouch
    if (!sitting) {
      if (recover.t >= 0) {
        recover.t += dt
        shaftRecover(recover.t, recover.strength, recover.now)
        if (recover.now.done) { recover.t = -1; recover.now.dy = recover.now.pitch = recover.now.roll = 0; recover.now.pace = 1 }
        else { input.f *= recover.now.pace; input.s *= recover.now.pace; if (recover.now.pace < .3) input.jump = false }
      }
      const push = me.room === 'kated' && Math.abs(me.x) < 7 && me.z < -34 ? [0, .75] : null
      stepWalk(plan, G, me, input, dt, push)
    }
    // ----- what isn't right -----
    const did = lifts.step(me, dt)
    if (did === 'moved') G.live[me.room] ??= []
    if (did === 'start') sound('bump', .5)
    if (did === 'arrive') { sound('bell'); if (lifts.last === 'X') turned = !turned }
    if (!sitting) {
      if (gangStep(st, me) || stairStep(me)) look.room = me.room === look.room ? look.room : ''
      whiteStep(me)
    }
    if (movers.step(me, dt)) sound('blinds')
    const foot = stepOf[me.room] ?? 'step'
    if (!sitting && me.landed) {
      step = 0
      if (me.landed > 1.2) sound('bump', Math.min(1, me.landed / 8)); else sound(foot)
      if (!reduce && me.landed > SHAFT_FALL_MIN) {
        recover.strength = shaftStrength(me.landed); recover.t = 0
        shaftRecover(0, recover.strength, recover.now)
      }
    }
    if (!sitting && me.pace > .5) { step += me.pace * dt; still = 0; if (step > (input.run ? 1.15 : .78) && !me.legs.up) { step = 0; sound(foot) } } else if (!sitting && dt) { still += dt; if (still > .45 && still - dt <= .45 && /gang|papper|kulvert|arkiv|rod/.test(me.room)) echo = 2 }
    // (somebody stops a step or two after one)
    if (echo && still > 1 - echo * .22) { echo--; sound(foot) }
    if (me.room === 'kontor' && (ring -= dt) < 0) { ring = 5.5; sound('sms') }

    arrive()
    const mood = look.mood, e = 1 - Math.exp(-dt * 2.4)
    look.fog.lerp(look.want, e); look.near += (mood.fog[1] - look.near) * e; look.far += (mood.fog[2] - look.far) * e; look.bright += (mood.bright - look.bright) * e
    // the light fails, for a moment
    dip.at -= dt
    if (dip.at < 0) { dip.at = (mood.dips ?? 1e9) * (.6 + Math.random()); dip.till = clock + .25 + Math.random() * 1.1; if (!reduce) sound('tick') }
    const room = R[me.room]?.r, fails = !reduce && clock < dip.till ? (Math.sin(clock * 47) + Math.sin(clock * 31) > .3 ? .75 : .12) : 1
    if (room) room.light.power.v = fails
    if (lifts.ride) { const w = lifts.dark > 0 ? .04 : lifts.dark < 0 ? 1 - lifts.dark * 3 : reduce ? 1 : .82 + .18 * Math.sin(clock * 9) * lifts.sway; if (room) room.light.power.v = w }
    say.show(lifts.ride ? lifts.shown : plan.rooms[me.room].car ? plan.lifts.flatMap(l => l.stops).find(s => s.id === me.room).label : '−', 40, '#ff7a3c')
    queue.show(String((4294967295 + (turned ? Math.floor(clock / 7) % 2 : 0)) % 4294967296).replace(/\B(?=(\d{3})+$)/g, ' '), 68, '#ff5a3c')

    let camRoll = reduce ? 0 : lifts.roll, camPitch = me.pitch
    if (sitting === 'computer') {
      if (vita.dir > 0 && vita.at >= 1 && input.f < 0) standUp()
      vita.at = clamp(vita.at + vita.dir * dt / VITA_GLIDE_TIME, 0, 1)
      const prevYaw = vita.now.yaw, prevPitch = vita.now.pitch
      const p = vitaSeat(vita.from, vita.at, vita.now)
      camera.position.set(p.x, p.y, p.z)
      me.yaw += p.yaw - prevYaw; me.pitch = clamp(me.pitch + p.pitch - prevPitch, -PITCH_MAX, PITCH_MAX)
      camPitch = me.pitch; camRoll = p.roll
      if (vita.dir > 0 && vita.at >= 1 && !vita.told) {
        vita.told = true
        const s = vita.spot
        onNote?.({ title: s.speaks ? s.title : '', text: s.text }); sound('paper'); tell(true)
      }
      if (vita.dir < 0 && vita.at <= 0) { sitting = null; vita.dir = 0; tell(true) }
    } else if (sitting === 'bed' && rise.t >= 0) {
      const prevYaw = rise.now.yaw, prevPitch = rise.now.pitch
      const p = uncannyRise(rise.t += dt, rise.from, rise.now)
      camera.position.set(p.x, p.y, p.z)
      me.yaw += p.yaw - prevYaw; me.pitch = clamp(me.pitch + p.pitch - prevPitch, -PITCH_MAX, PITCH_MAX)
      camPitch = me.pitch; camRoll = p.roll
      if (rise.t >= UNCANNY_RISE_TIME) finishBed(false)
    } else if (sitting === 'bed') {
      camera.position.set(HEMMA_BED_EYE.x, HEMMA_BED_EYE.y, HEMMA_BED_EYE.z)
    } else {
      const shake = reduce ? 0 : lifts.sway * .006, bob = reduce ? 0 : Math.sin(me.gone * 4) * .018 * Math.min(1, me.pace / 2)
      const recY = recover.t >= 0 ? recover.now.dy : 0
      if (recover.t >= 0) { camPitch = clamp(me.pitch + recover.now.pitch, -PITCH_MAX, PITCH_MAX); camRoll += recover.now.roll }
      camera.position.set(me.x + Math.sin(clock * 31) * shake, me.y + WALK.eye + me.lift + bob + recY + Math.sin(clock * 43) * shake, me.z)
    }
    camera.quaternion.setFromEuler(euler.set(camPitch, me.yaw, camRoll, 'YXZ'))
    camera.near = .05; camera.far = 260; camera.updateProjectionMatrix(); camera.updateMatrixWorld()
    view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    scene.fog.color.copy(look.fog); scene.fog.near = look.near; scene.fog.far = look.far; scene.background.copy(look.fog)
    M.clock.value = reduce ? 0 : clock; M.eye.value.copy(camera.position); M.wind.value.set(Math.sin(clock * .21) * .5 + .5, .4).multiplyScalar(mood.wind ?? .3)
    // (no hour is seen in here: the dark rooms are its nights, told by their air; the pale ones stay as they are)
    const { r, g, b } = look.fog, gloom = 1 - smooth(.03, .2, .2126 * r + .7152 * g + .0722 * b)
    if (renderer) renderer.toneMappingExposure = exposure0 * look.bright * nightExposure(gloom)
    sight(camera.position); animate(clock, dt, camera.position, camera)
    if (look.shadow) { look.shadow--; key.shadow.needsUpdate = true }
    takeFilm(clock); tell()
  }

  // what is heard: the machines, the wind, the drops. inside keeps the weather out
  const scape = { inside: 1, near: 1, sea: 0, forest: 0, field: 0, road: 0, dc: 0, pool: 0, fall: 0, under: 0, plant: 0, flare: 0, hiss: 0, pan: {} }
  function hear() {
    const m = look.mood ?? MOOD.entre
    scape.dc = lifts.ride ? .5 : m.hum; scape.plant = me.room === 'ror' ? .7 : lifts.ride ? .5 : me.room === 'schakt' ? .5 : 0; scape.hiss = me.room === 'ror' ? .3 : 0; scape.flare = me.room === 'kated' ? .5 : 0
    scape.pool = me.room === 'sjo' || me.room === 'kulvert' ? .5 : 0; scape.forest = me.room === 'skog' ? .4 : me.room === 'by' ? .3 : 0
    return scape
  }
  function dispose() {
    el.removeEventListener('pointerdown', onDown); removeEventListener('pointerup', onUp); removeEventListener('pointermove', onMove); removeEventListener('blur', onBlur)
    const g = new Set(geos.values()), m = new Set([A.shaft, A.halo])
    scene.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry) g.add(o.geometry); if (o.material) m.add(o.material) })
    for (const x of g) x.dispose()
    for (const x of m) x.dispose()
    M.dispose(); for (const x of extra) x.dispose()
    key.shadow?.map?.dispose?.(); if (renderer) { renderer.toneMappingExposure = exposure0; renderer.shadowMap.enabled = !low }
    scene.clear()
  }
  const roomAt = (x, z, y) => rooms.find(r => !r.car && x > r.box[0] && x < r.box[1] && z > r.box[2] && z < r.box[3] && y > r.y - 2.5 && y < r.y + r.h - .5 && r.id !== 'schakt')?.id ?? (Math.abs(x) < 15 && Math.abs(z) < 15 && y > -110 ? 'schakt' : null)
  tell(true)
  return {
    scene, fov: DC_FOV, update, hear, interact, dispose,
    get sitting() { return sitting },
    plan, lifts, me, trick: st,
    standUp,
    // (nothing here follows the shadow map's steps: its shadow is drawn once a room. Only the resolution can give)
    setQuality() {}, setBudget() {},
    look(x, z, yaw = me.yaw, pitch = me.pitch, y = me.y) { resetAnim(); const room = roomAt(x, z, y) ?? me.room; Object.assign(me, { x, z, y, yaw, pitch, room, legs: createLegs(), loose: false }); const f = G.floor(room, x, z, y, 1.6); if (f > -Infinity) me.y = f; st.found = true; look.room = ''; arrive(); tell(true) },
    // where the player is and what they have changed there, as JSON; and back to it in a place just built (story/resume.js)
    // (the room is said: some lie where others do, and a lift's car is none of those look() finds)
    keep() {
      const x = sitting === 'bed' ? HEMMA_BESIDE_BED.x : sitting === 'computer' ? vita.saved.x : me.x
      const y = sitting === 'computer' ? vita.saved.y : me.y
      const z = sitting === 'bed' ? HEMMA_BESIDE_BED.z : sitting === 'computer' ? vita.saved.z : me.z
      return { x, y, z, yaw: me.yaw, pitch: me.pitch, room: me.room, turned, loops: st.loops, found: st.found }
    },
    back(k) {
      if (!plan.rooms[k.room]) return
      resetAnim()
      Object.assign(me, { x: k.x, y: k.y, z: k.z, yaw: k.yaw, pitch: k.pitch, room: k.room, legs: createLegs(), loose: false })
      const f = G.floor(k.room, k.x, k.z, k.y, 1.6); if (f > -Infinity) me.y = f
      turned = k.turned; st.loops = k.loops; st.found = k.found; look.room = ''; arrive(); tell(true)
    },
    state: () => ({ x: me.x, y: feet(me), z: me.z, yaw: me.yaw, pitch: me.pitch, sitting, room: plan.rooms[me.room].name, id: me.room }),
  }
}

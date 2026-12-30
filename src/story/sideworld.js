// The refinery's minigames as they are seen, heard and played (rules: side.js, places: world/oil/oilside.js): what moves of
// them, what E does at each, and what the player does while in the drum under the pipe or on the bowling ramp (control). Part of
// nasteworld.js, loaded with the refinery. Whatever stands far off isn't drawn, and each game does its work only when near.
import * as THREE from 'three/webgpu'
import { texture, vec4 } from 'three/tsl'
import { bufGeometry } from '../assets/oil/geometry.js'
import { buildPoints } from '../assets/oil/glows.js'
import { part } from '../assets/oil/animals.js'
import { PAINT as C, paint } from '../world/oil/oilkit.js'
import { hill, lift } from '../world/oil/oilground.js'
import { CONE, DRUMS_AT, LANE, LIFT, RACE, RACE_BOARD, SPEAKER } from '../world/oil/oilside.js'
import { HEAP, TUB, bogie, tub as tubParts } from '../world/oil/oiltub.js'
import { HEAP_START_PITCH, HEAP_UP_TIME, TUB_IN_TIME, heapGetUp, tubClimbIn } from '../world/oil/oilanim.js'
import { BARREL, NOTES, ROUNDS, TUNE, bowlTable, clock, createBowling, createDrums, createRace, createTub, paceAt, raceTable } from './side.js'
import { createSideWorld2 } from './sideworld2.js'
import { drawBoard, drawBowling } from './papers.js'

const { sin, cos, PI, hypot, atan2, max, min, abs, tan } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v

// K: kept.side; hooks: line, paper(what or null), meter(null or { text, k }), save, dust(colour, ms), black, taken(): the mission or
// something said has the player just now, full(): the player has the cat in their arms
export function createSideWorld(K, hooks) {
  let ctx = null, S = null, points = null, clockNow = 0, me = null, eye = null, tolled = 0, meterWas = null
  const throws = [], spots = {}, say = (who, text, secs = 6) => hooks.line([who, text], secs), tell = (text, secs = 6) => say('', text, secs), sound = (n, ...a) => ctx.sound(n, ...a), kept = () => hooks.save()
  const near = (x, z, r) => abs(eye.x - x) < r && abs(eye.z - z) < r
  const loud = (x, z, r) => clamp(1 - hypot(eye.x - x, eye.z - z) / r, 0, 1) ** 1.6
  const y0 = (x, z) => lift(x, z) + hill(x, z)
  // meshes of the refinery's own stuff
  const mesh = b => { const g = new THREE.Group(); for (const k of [].concat(b)) if (k.m) g.add(new THREE.Mesh(bufGeometry(k), ctx.air.solid)); return g }
  const put = (g, x, y, z, a = 0) => { g.position.set(x, y, z); g.rotation.y = a; ctx.scene.add(g); return g }
  // a picture on a board
  function board(w, h, draw, x, y, z, a, glow = .62) {
    const c = document.createElement('canvas'); draw(c)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
    const m = ctx.air.material(); m.colorNode = vec4(texture(t).rgb.mul(glow), 1); throws.push(t)
    const o = put(new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), x, y, z, a); o.again = d => { d(c); t.needsUpdate = true }
    return o
  }
  // what the player holds, before the camera

  const waits = []
  // (tune: one of the notes the drums play by themselves)
  const later = (s, f, tune = false) => waits.push([s, f, tune])

  // ----- the lift -----
  const lifted = { to: 0, cage: null, ding: false }
  function callLift(s) {
    const c = ctx.site.cage, at = c.y > (c.y0 + c.y1) / 2 ? 1 : 0, in_ = abs(me.x - LIFT.x) < .7 && abs(me.z - LIFT.z) < .75
    if (!hooks.topped()) return tell('Hissen är låst uppifrån.', 8)
    lifted.to = in_ ? 1 - at : s.up ? 1 : 0; lifted.ding = true; sound('liftStart', { x: LIFT.x, y: c.y, z: LIFT.z, ref: 12 })
  }

  // ----- the race -----
  const pace = { x: 0, z: 0 }, race = createRace((what, t) => {
    if (what === 'start') { sound('raceStart'); tell('Rörloppet! X avbryter.', 4) } else if (what === 'quit') tell('Rörloppet avbrutet.', 4); else if (what === 'port') sound('raceGate'); else if (what === 'mal') { const best = !K.race || t < K.race; if (best) { K.race = Math.round(t * 10) / 10; kept(); boards.race.again(raceBoard) } sound(best ? 'win' : 'chime'); const n = raceTable(K.race).findIndex(r => r.you) + 1; tell(`${clock(t)}. ${best ? `Plats ${n} på tavlan.` : `Ditt bästa är ${clock(K.race)}.`}`, 7) } else tell(what === 'av' ? 'Man måste sitta på cykeln.' : 'Kaj var snabbare.', 4)
  }), boards = {}
  const raceBoard = c => drawBoard(c, 'RÖRLOPPET', raceTable(K.race).map(r => [r.name, clock(r.time), r.you]), 'Start vid kritstrecket.')
  const bowlBoard = c => {
    if (bowl.playing) drawBowling(c, bowl, ROUNDS)
    else drawBoard(c, 'NATTSKIFTETS BOWLING', bowlTable(K.bowl).map(r => [r.name, String(r.points), r.you]))
  }

  // ----- the drum under the pipe -----
  // (hiss: the steam out of the last valve hit, how much is left of it and where)
  const tub = { group: null, bogie: null, swing: null, seat: null }, hiss = { left: 0, x: 0, y: 0, z: 0, wet: false }
  const tubIn = { t: 0, dropped: false, from: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, seat: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, now: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, sway: 0 } }
  const heapUp = { active: false, t: 0, from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 0, z: 0 }, now: { x: 0, y: 0, z: 0, pitch: 0, roll: 0 } }
  const down = createTub((what, a, hits) => {
    if (what === 'small') { sound('tubValveHit', 175); const o = down.o, h = hypot(o.tx, o.tz) || 1; Object.assign(hiss, { left: 1, x: o.x - o.tz / h * sin(a.a) * TUB.wheel, y: o.y - cos(a.a) * TUB.wheel, z: o.z + o.tx / h * sin(a.a) * TUB.wheel }) }
    else if (what === 'forbi') sound('tubWhoosh', clamp(down.v / 24, .2, 1)); else if (what === 'skarv') sound('tubSeam', clamp(down.v / 50, .08, .45)); else if (what === 'stopp') sound('bump', .55)
    else if (what === 'slut') sound('tubOffPipe'); else {
      const best = !K.ride || a < K.ride; if (best) K.ride = Math.round(a * 10) / 10; if (!hits) K.clean = true; kept(); hooks.dust('#e6cf2a', 1500); sound('sulphurLand'); sound(hits ? 'chime' : 'win')
      const tx = HEAP.x + HEAP.r * 1.08, tz = HEAP.z, ty = y0(HEAP.x + HEAP.r, HEAP.z)
      Object.assign(me, { x: tx, z: tz, y: ty, yaw: PI / 2, pitch: ctx.reduce ? 0 : HEAP_START_PITCH, smooth: 0 })
      if (!ctx.reduce) {
        heapUp.active = true; heapUp.t = 0
        Object.assign(heapUp.from, { x: tx - .55, y: ty, z: tz + .25 }); Object.assign(heapUp.to, { x: tx, y: ty, z: tz })
        heapGetUp(0, heapUp.from, heapUp.to, heapUp.now)
      }
      tell(`${clock(a)}, ${hits || 'inga'} ${hits === 1 ? 'ventil' : 'ventiler'}`, 7)
    }
  })
  // the drum where it is: its rollers along the pipe, what hangs from them swung out, the drum itself nearly level
  function placeTub(t) {
    const g = tub.group, o = down.o; g.visible = near(o.x, o.z, 260); if (!g.visible) return
    g.position.set(o.x, o.y, o.z); g.rotation.set(0, atan2(-o.tz, o.tx), 0); const slope = Math.asin(clamp(o.ty, -1, 1)); tub.bogie.rotation.z = slope
    tub.swing.rotation.set(down.on ? -down.a : -down.a + (ctx.reduce ? 0 : sin(t * 1.3) * .015), 0, slope * .35)
  }

  // ----- the bowling -----
  const score = { bowling: true, text: '', k: 0, low: false }
  let lastRound, lastThrow, lastPoints, lastStatus
  function bowlingMeter() {
    const aiming = bowl.phase === 'sikta', up = bowl.up
    const status = aiming ? 'Kraft' : bowl.barrel.gone ? 'Ränna' : up
    if (lastRound !== bowl.round || lastThrow !== bowl.throw || lastPoints !== bowl.points || lastStatus !== status) {
      lastRound = bowl.round; lastThrow = bowl.throw; lastPoints = bowl.points; lastStatus = status
      score.text = `Omgång ${bowl.round}/${ROUNDS} · Kast ${bowl.throw}/2 · ${bowl.points} p · ${typeof status === 'number' ? status + ' kvar' : status}`
    }
    score.k = aiming ? bowl.power : (10 - up) / 10
    score.low = aiming ? bowl.guideEnd < LANE.pins : bowl.barrel.gone
    return score
  }
  const pins = [], lane = { barrel: null, guide: null, base: 0 }, bowl = createBowling((what, a, b) => {
    if (what === 'rulla') sound('rollBarrel', a)
    else if (what === 'kagla') { sound('pins', clamp(a / 9, .15, 1)); boards.bowl.again(bowlBoard) }
    else if (what === 'ranna') sound('gutter')
    else if (what === 'vagg') sound('backWall')
    else if (what === 'slag') {
      if (b) sound('win')
      tell(b === 'strike' ? 'STRIKE! 10 + 10' : b === 'sparr' ? `Spärr! ${a} + 5` : a ? `${a} ${a === 1 ? 'kona' : 'koner'}` : bowl.barrel.gone ? 'Ränna!' : 'Miss!', 1.15)
      boards.bowl.again(bowlBoard)
    } else if (what === 'klar') {
      const best = a > K.bowl; if (best) { K.bowl = a; kept() } boards.bowl.again(bowlBoard); sound(best ? 'win' : 'chime'); tell(`${a} poäng. ${best ? 'Personbästa.' : `Ditt bästa är ${K.bowl}.`}`, 7)
    }
  })

  // ----- the tanks -----
  const ringing = DRUMS_AT.map(() => 0), drums = createDrums((what, k) => {
    if (what === 'ton' && k === 1) tell('Cisternerna · X Avbryt', 3)
    else if (what === 'spelad') { K.tune = true; K.heard = true; kept(); later(1.6, () => play(.42, 1)); later(8, () => sound('win')) } else if (what === 'fel') { sound('tankWrong'); tell(k > 1 ? 'Fel ton. Raden från början.' : 'Fel ton. Från början.', 3) }
  })
  function strike(i, loudness = 1) {
    ringing[i] = 1
    const d = DRUMS_AT[i]
    sound('tank', NOTES[i] / 2, loudness, { x: d.x, y: lift(d.x, d.z) + 4, z: d.z, ref: 32, maxDist: 240 })
  }
  // (from: 1 on the drums, 0 out of the loudspeaker, one tune at a time)
  function play(gap, from) { for (let i = waits.length - 1; i >= 0; i--) if (waits[i][2] !== false) waits.splice(i, 1); TUNE.forEach((n, k) => later(k * gap + (k >= 7 ? gap : 0), () => { if (from) strike(n, max(.35, loud(DRUMS_AT[n].x, DRUMS_AT[n].z, 180))); else { sound('speaker', NOTES[n], { x: SPEAKER.x, y: y0(SPEAKER.x, SPEAKER.z) + 4.5, z: SPEAKER.z, ref: 24, maxDist: 150 }); ringing[n] = max(ringing[n], .45) } }, from ? 'drums' : 'speaker')) }

  const more = createSideWorld2(K, { mesh, put, board, near, y0, tell, sound, kept, full: hooks.full })

  // ---------- begun ----------
  function start(c) {
    ctx = c; S = c.site; points = buildPoints(c.air, 52); c.scene.add(points.mesh); points.off = () => { for (let i = 0; i < 52; i++) points.set(i, 0, -50, 0, 0, 0, 0, 0); points.send() }; points.off()
    for (const s of S.spots) (spots[s.id] ??= []).push(s)
    // the lift
    lifted.cage = put(mesh(part(s => { const h = LIFT.half - .06; s.box(0, -.04, 0, h * 2, .08, h * 2, C.grate); s.box(0, 2.3, 0, h * 2, .08, h * 2, C.yellow); for (const x of [-h, h]) { for (const z of [-h, h]) s.bar(x, 0, z, x, 2.3, z, .06, C.yellow); s.bar(x, 1.05, -h, x, 1.05, h, .05, C.yellow) } s.box(h - .06, 1.1, .3, .06, .3, .2, C.dark); s.box(h - .1, 1.25, .3, .03, .06, .06, C.hot) })), LIFT.x, S.cage.y, LIFT.z)
    { const g = tub.group = new THREE.Group(); g.add(tub.bogie = mesh(part(bogie)), tub.swing = mesh(part(tubParts))); c.scene.add(g) }
    // the boards and posters
    { const { x, z } = RACE_BOARD; boards.race = board(2.6, 1.62, raceBoard, x, y0(x, z) + 1.8, z + .045, 0) } boards.bowl = board(7.4, 4.62, bowlBoard, LANE.x + LANE.l + .98, y0(LANE.x + LANE.l, LANE.z) + 3.27, LANE.z, -PI / 2)
    // the bowling's barrel and cones
    lane.base = y0(LANE.x, LANE.z) + .02
    const rollG = part(s => {
      s.lathe(0, 0, 0, [[0, -BARREL.half], [BARREL.r, -BARREL.half], [BARREL.r, BARREL.half], [0, BARREL.half]], C.red, { seg: 18, axis: 'z' })
      for (const e of [-.16, .16]) s.lathe(0, 0, e, [[BARREL.r + .015, -.02], [BARREL.r + .015, .02]], C.yellow, { seg: 18, axis: 'z' })
      for (const e of [-.32, .32]) s.lathe(0, 0, e, [[BARREL.r + .012, -.018], [BARREL.r + .012, .018]], C.steel, { seg: 18, axis: 'z' })
      for (const e of [-1, 1]) s.box(e * .297, -.014, 0, .009, .028, .275, C.cream)
      s.cyl(.15, .14, 0, .04, .2, C.white, { seg: 8 })
    })
    lane.barrel = put(mesh(rollG), 0, -50, 0); lane.barrel.visible = false
    // One dashed sight line, ending at the front cone or the lip of the gutter.
    const chalk = paint(0x66ffde, .1, { glow: .95 })
    lane.guide = put(mesh(part(s => {
      for (let i = 0; i < 16; i++) s.box((i + .5) / 17, 0, 0, .032, .012, .065 + i * .004, chalk)
      for (const e of [-1, 1]) s.bar(.95, .01, e * .21, 1, .01, 0, .085, chalk, { h: .018 })
    })), 0, -50, 0)
    lane.guide.visible = false
    const cone = part(s => { s.box(0, 0, 0, .4, .035, .4, C.black); s.lathe(0, .03, 0, [[.15, 0], [.035, .62], [0, .63]], CONE, { seg: 14 }); s.lathe(0, .03, 0, [[.112, .22], [.083, .37]], C.white, { seg: 14, fine: true }) }), one = mesh(cone)
    for (let k = 0; k < 10; k++) { const g = k ? one.clone() : one; pins.push(put(g, 0, -50, 0)) }
    more.start(c)
    c.scene.updateMatrixWorld(true)
  }

  // is a spot not for now?
  function off(s) {
    switch (s.id) {
      case 'hiss': return abs(S.cage.y - (lifted.to ? S.cage.y1 : S.cage.y0)) > .01
      case 'rutsch': return !!hooks.full?.() || !down.home
      case 'bowla': return !!hooks.full?.()
      default: return more.off(s)
    }
  }
  // E at one: true if it was one of these
  let tubStart
  function use(s) {
    switch (s.id) {
      case 'hiss': callLift(s); return true
      case 'rutsch': {
        tubStart = { x: me.x, y: me.y, z: me.z, yaw: me.yaw, pitch: me.pitch }
        const seatYaw = atan2(-down.o.tx, -down.o.tz)
        heading = seatYaw
        if (ctx.reduce) { down.start(false); me.yaw = seatYaw; me.pitch = -.1; sound('tubLaunch') } else {
          down.start(true); const o = down.o
          tubIn.t = 0; tubIn.dropped = false
          Object.assign(tubIn.from, { x: eye ? eye.x : me.x, y: eye ? eye.y : me.y + 1.66, z: eye ? eye.z : me.z, yaw: me.yaw, pitch: me.pitch })
          Object.assign(tubIn.seat, { x: o.x - o.tx * TUB.back, y: o.y - TUB.eye, z: o.z - o.tz * TUB.back, yaw: seatYaw, pitch: -.1 })
          tubClimbIn(0, tubIn.from, tubIn.seat, tubIn.now)
        }
        return true
      }
      case 'bowla': bowl.start(); me.yaw = -PI / 2; me.pitch = -.14; boards.bowl.again(bowlBoard); return true
      case 'cistern': strike(s.n); if (!waits.some(w => w[2] === 'drums')) drums.hit(s.n); return true
      case 'hogtalare': K.heard = true; kept(); play(.5, 0); tell('Och nu…', 6); return true
      default: return more.use(s)
    }
  }

  // the player's own hands taken over: in the drum under the pipe, and at the bowling. True while it lasts; sets the eyes
  let heading = 0
  function control(dt, input, eyes, view) {
    if (down.on && down.boarding) {
      const o = down.o, h = hypot(o.tx, o.tz) || 1, rx = -o.tz / h, rz = o.tx / h
      const prevYaw = tubIn.now.yaw, prevPitch = tubIn.now.pitch
      tubIn.t += dt
      if (!tubIn.dropped && tubIn.t >= .58) { tubIn.dropped = true; down.rock(dt, 1.35); sound('bump', .32) } else down.rock(dt, 0)
      tubIn.seat.x = o.x + rx * sin(down.a) * TUB.eye - o.tx * TUB.back
      tubIn.seat.y = o.y - cos(down.a) * TUB.eye
      tubIn.seat.z = o.z + rz * sin(down.a) * TUB.eye - o.tz * TUB.back
      const p = tubClimbIn(tubIn.t, tubIn.from, tubIn.seat, tubIn.now)
      eyes.set(p.x, p.y, p.z)
      me.x = eyes.x; me.y = eyes.y - TUB.floor + TUB.eye; me.z = eyes.z
      me.yaw += p.yaw - prevYaw; me.pitch = clamp(me.pitch + p.pitch - prevPitch, -1.5, 1.5)
      view.roll = p.roll + down.a * .4 * cos(me.yaw - heading) * p.sway; view.pitch = view.yaw = 0
      if (tubIn.t >= TUB_IN_TIME) { down.launch(); sound('tubLaunch') }
      return true
    }
    if (down.on) {
      down.step(dt, input.s)
      if (!down.on) {
        if (heapUp.active) { eyes.set(heapUp.now.x, heapUp.now.y, heapUp.now.z); view.roll = heapUp.now.roll; view.pitch = view.yaw = 0; return true }
        view.roll = view.pitch = view.yaw = 0; return true
      }
      const o = down.o, h = hypot(o.tx, o.tz) || 1, rx = -o.tz / h, rz = o.tx / h, k = ctx.reduce ? 0 : down.shake
      if (down.air) eyes.set(down.air.x, down.air.y, down.air.z)
      else eyes.set(o.x + rx * sin(down.a) * TUB.eye - o.tx * TUB.back, o.y - cos(down.a) * TUB.eye, o.z + rz * sin(down.a) * TUB.eye - o.tz * TUB.back)
      me.x = eyes.x; me.y = eyes.y - TUB.floor + TUB.eye; me.z = eyes.z
      // (the look turns with the drum, and is the player's own to turn from there)
      const now = atan2(-o.tx, -o.tz); me.yaw += atan2(sin(now - heading), cos(now - heading)); heading = now
      view.roll = ctx.reduce || down.air ? 0 : down.a * .4 * cos(me.yaw - heading); view.pitch = sin(clockNow * 61) * .03 * k; view.yaw = sin(clockNow * 47) * .02 * k
      return true
    }
    if (heapUp.active) {
      const prevPitch = heapUp.now.pitch
      heapUp.t += dt
      const p = heapGetUp(heapUp.t, heapUp.from, heapUp.to, heapUp.now)
      eyes.set(p.x, p.y, p.z)
      me.pitch = clamp(me.pitch + p.pitch - prevPitch, -1.5, 1.5)
      view.roll = p.roll; view.pitch = view.yaw = 0
      if (heapUp.t >= HEAP_UP_TIME) { heapUp.active = false; view.roll = view.pitch = view.yaw = 0 }
      return true
    }
    if (bowl.playing) {
      // Consume horizontal mouse movement as fine aim. The camera stays put even on a gutter ball.
      bowl.steer(dt, input.s, bowl.aim + (-PI / 2 - me.yaw) * .19)
      const showing = bowl.phase === 'visar'
      bowl.step(dt)
      if (showing && bowl.playing && bowl.phase === 'sikta') boards.bowl.again(bowlBoard)
      me.x = LANE.x + LANE.stand; me.z = LANE.z + bowl.side; me.y = lane.base + LANE.high
      me.yaw = -PI / 2; me.pitch = -.19
      view.roll = view.pitch = view.yaw = 0
      eyes.set(LANE.x - 7.3, lane.base + 3.45, LANE.z)
      return true
    }
    return more.control(dt, input, eyes, view)
  }
  const busy = { prompt: null }
  const tubState = { active: false, v: 0, a: 0, air: false }
  const liftState = { moving: false, dir: 0, y: 0 }
  const world = {
    start, off, use, control,
    get bowling() { return bowl.playing },
    get tub() {
      tubState.active = down.on && !down.boarding
      tubState.v = down.v
      tubState.a = down.a
      tubState.air = !!down.air
      return tubState
    },
    get liftState() { return liftState },
    // what the prompt says while it lasts, or null
    get busy() {
      if (down.on || heapUp.active) { busy.prompt = null; return busy }
      if (bowl.playing) { busy.prompt = bowl.phase === 'sikta' ? 'Rulla · A/D Flytta · Mus Sikta · X Avsluta' : null; return busy }
      return more.busy
    },
    press() { if (bowl.playing) { if (bowl.phase === 'sikta') bowl.roll(); return true } return more.press() },
    quit() {
      if (bowl.playing) { bowl.stop(); boards.bowl.again(bowlBoard); return true }
      if (down.on) { down.on = down.boarding = false; Object.assign(me, tubStart); return true }
      if (race.on) { race.stop('quit'); return true }
      if (more.quit()) return true
      if (drums.at) { drums.reset(); tell('Melodin avbruten.', 3); return true }
      return false
    },
    update(dt, t, eyes, camera, body, ride, keys) {
      clockNow = t; me = body; eye = eyes
      for (let i = waits.length; i--;) if ((waits[i][0] -= dt) <= 0) waits.splice(i, 1)[0][1]()
      if (bowl.playing && keys?.back) world.quit()
      // the lift
      { const c = S.cage, to = lifted.to ? c.y1 : c.y0, d = to - c.y; liftState.moving = abs(d) > .005; liftState.dir = d > 0 ? 1 : d < 0 ? -1 : 0; if (liftState.moving) { c.y += clamp(d, -LIFT.speed * dt, LIFT.speed * dt); if (abs(to - c.y) <= .005) { c.y = to; liftState.moving = false; if (lifted.ding) { lifted.ding = false; sound('liftArrive', { x: LIFT.x, y: c.y, z: LIFT.z, ref: 14 }) } } } liftState.y = c.y; lifted.cage.position.y = c.y; lifted.cage.visible = near(LIFT.x, LIFT.z, 190) }
      // the race: rings of light at the next gate, Siv's lamp ahead
      race.step(dt, me, ride?.kind === 'bike', ride ? ride.v : 0)
      let send = false
      if (race.on) { const g = RACE[race.next], y = y0(g.x, g.z), time = min(raceTable(K.race)[0].time, 1e3); for (let k = 0; k < 12; k++) { const a = k / 12 * PI * 2 + t * .8, r = g.r * .8; points.set(k, g.x + cos(a) * r, y + .5 + (k % 3) * .7 + sin(t * 3 + k) * .1, g.z + sin(a) * r, .8, 2.2, 1.7, .9) } paceAt(race.time, time, pace); points.set(12, pace.x, y0(pace.x, pace.z) + 1, pace.z, race.time < time ? 2.6 : 0, 1.6, 2.4, 1.6); send = true; world.lit = true } else if (world.lit) { world.lit = false; points.off() }
      // the tanks that ring: light runs round them
      let any = false
      for (let i = 0; i < 6; i++) if (ringing[i] > 0) { any = true; ringing[i] = max(0, ringing[i] - dt * .9) }
      if (any || world.rang) { let i = 0, b = 0; for (let k = 0; k < 6; k++) if (ringing[k] > b) { b = ringing[k]; i = k } const d = DRUMS_AT[i], y = lift(d.x, d.z); for (let k = 0; k < 20; k++) { const a = k / 20 * PI * 2 + t, r = d.r + .4 + (1 - b) * 3; points.set(14 + k, d.x + cos(a) * r, y + d.h * (.35 + .6 * (1 - b)), d.z + sin(a) * r, any ? 1.6 * b : 0, 1.8 * b, 1.4 * b, .5 * b) } world.rang = any; send = true }
      // the drum: back up when nobody is in it; steam out of a valve that was hit
      down.back(dt); placeTub(t)
      if (hiss.left > 0 || hiss.wet) { hiss.left = max(0, hiss.left - dt * .55); const k = 1 - hiss.left; for (let i = 0; i < 12; i++) { const a = i * 2.4, r = (.15 + k * 1.6) * (.4 + (i % 4) * .2), b = hiss.left > 0 ? .3 * hiss.left : 0; points.set(i, hiss.x + cos(a) * r, hiss.y - .3 + k * 1.4 + (i % 3) * .2, hiss.z + sin(a) * r, b ? .5 + k * 2 : 0, b, b, b * .95) } hiss.wet = hiss.left > 0; send = true }
      if (send) points.send()
      // the bowling lane
      const byLane = near(LANE.x + 15, LANE.z, 110); lane.barrel.visible = byLane && bowl.playing
      for (let k = 0; k < 10; k++) { const p = bowl.pins[k], g = pins[k]; g.visible = byLane && !p.cleared; if (g.visible) { const q = p.tip * 1.45; g.position.set(LANE.x + p.u, lane.base + sin(q) * .1, LANE.z + p.v); g.rotation.set(sin(p.dir) * q, 0, -cos(p.dir) * q, 'XYZ') } }
      lane.guide.visible = byLane && bowl.phase === 'sikta'
      if (lane.guide.visible) {
        const start = .55
        lane.guide.position.set(LANE.x + start, lane.base + .035, LANE.z + bowl.side + (start - BARREL.start) * tan(bowl.aim))
        lane.guide.rotation.y = -bowl.aim
        lane.guide.scale.x = max(.01, bowl.guideEnd - start) / cos(bowl.aim)
      }
      if (lane.barrel.visible) {
        const b = bowl.barrel, ramp = clamp((.4 - b.u) / 2.1, 0, 1)
        lane.barrel.position.set(LANE.x + b.u, lane.base + BARREL.r + LANE.high * ramp - (b.gone ? .1 : 0), LANE.z + b.v)
        lane.barrel.rotation.set(0, bowl.phase === 'sikta' ? -bowl.aim : -atan2(b.dv, max(b.du, 1)), -b.spin, 'YXZ')
      }
      more.update(dt, t, eyes, body, ride)
      // what is counted on the screen
      const m = race.on ? { text: `${clock(race.time)} · ${race.left} portar kvar`, k: 1 - race.left / (RACE.length + 1) } : bowl.playing ? bowlingMeter() : down.on && !down.boarding ? { text: `${clock(down.t)} · ${Math.round(down.v * 3.6)} km/h · X Avbryt`, k: down.k } : more.meter()
      if (m || meterWas) hooks.meter(m); meterWas = m
      // (the loudspeaker plays now and then by itself)
      if ((tolled += dt) > 75 && !waits.length && near(SPEAKER.x, SPEAKER.z, 70)) { tolled = 0; play(.5, 0) }
    },
    dispose() { for (const t of throws) t.dispose() },
  }

  return world
}

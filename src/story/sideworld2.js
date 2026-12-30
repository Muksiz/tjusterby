// 3D presentation, live controls, scoreboards and beacons for the four additional refinery minigames:
// Backprovet, Rörhoppet, Lunchbiljard and Truckkörkortet (rules: sidegames.js, static places: oilside2.js).
// Mounted by sideworld.js and shares its hooks, scene and sound emitter. No per-frame allocations.
import * as THREE from 'three/webgpu'
import { buildPoints } from '../assets/oil/glows.js'
import { part } from '../assets/oil/animals.js'
import { PAINT as C, paint } from '../world/oil/oilkit.js'
import { I } from '../world/oil/oilrooms.js'
import { CONE } from '../world/oil/oilside.js'
import { BACK_BAY, BACK_BOARD, BACK_CONES, FORK_AT, FORK_BAYS, FORK_BOARD, FORK_HOME, FORK_PALLETS, PARKOUR, PARKOUR_BOARD, POOL_AT, POOL_BOARD, POOL_TABLE, parkourY, poolFloorY } from '../world/oil/oilside2.js'
import { wrap } from '../world/oil/oilhaul.js'
import { clock } from './side.js'
import { CONE_PENALTY, backTable, createBackprov, createForklift, createParkour, createPool, forkTable, parkourTable, poolTable } from './sidegames.js'
import { drawBoard } from './papers.js'

const { sin, cos, PI, hypot, atan2, max, abs } = Math
const clamp = (v, a, b) => v < a ? a : v > b ? b : v

const BALL_PAINTS = [I.white, I.yellow, I.blue, I.red, I.orange, I.navy, I.black]
const PALLET_PAINTS = [paint(0xc43c32, .35), paint(0x2e6ba8, .35), paint(0x3a8f52, .35)]

// K: kept.side; api: helpers from sideworld.js ({ mesh, put, board, near, y0, tell, sound, kept, full })
export function createSideWorld2(K, api) {
  let ctx = null, me = null, eye = null, points = null
  const boards = {}, busy = { prompt: null }
  const meterObj = { bowling: false, text: '', k: 0, low: false }
  const gateY = PARKOUR.map(parkourY)
  const poolY = poolFloorY()
  const clothY = poolY + POOL_TABLE.cloth
  const forkY0 = FORK_HOME.floor
  const _push = { x: 0, z: 0 }

  // ---------- 1. Backprovet ----------
  const backCones = []
  const backBoard = c => drawBoard(c, 'BACKPROVET', backTable(K.back).map(r => [r.name, clock(r.time), r.you]), 'Kör tankbil till startcirkeln.')
  const back = createBackprov((what, a, b) => {
    if (what === 'start') { api.sound('raceStart'); api.tell('Backprovet! Backa in hela tankbilen i rutan.', 5) }
    else if (what === 'kona') { api.sound('pins', .6); api.tell(`Kona! +${CONE_PENALTY} s (${a} ${a === 1 ? 'kona' : 'koner'})`, 3) }
    else if (what === 'klar') {
      const best = !K.back || a < K.back
      if (best) { K.back = Math.round(a * 10) / 10; api.kept(); boards.back.again(backBoard) }
      api.sound(best ? 'win' : 'chime')
      const n = backTable(K.back).findIndex(r => r.you) + 1
      api.tell(`${clock(a)}${b ? ` (${b} ${b === 1 ? 'kona' : 'koner'})` : ''}. ${best ? `Plats ${n} på tavlan.` : `Ditt bästa är ${clock(K.back)}.`}`, 7)
    } else if (what === 'av') api.tell('Backprovet avbrutet.', 4)
    else if (what === 'borta') api.tell('För långt från rutan.', 4)
    else if (what === 'sent') api.tell('Kaj hann före.', 4)
  })

  // ---------- 2. Rörhoppet ----------
  const parkourBoard = c => drawBoard(c, 'RÖRHOPPET', parkourTable(K.parkour).map(r => [r.name, clock(r.time), r.you]), 'Nudda inte marken.')
  const parkour = createParkour((what, t) => {
    if (what === 'start') { api.sound('raceStart'); api.tell('Rörhoppet! Hoppa över rören — nudda inte marken.', 5) }
    else if (what === 'port') api.sound('raceGate')
    else if (what === 'mal') {
      const best = !K.parkour || t < K.parkour
      if (best) { K.parkour = Math.round(t * 10) / 10; api.kept(); boards.parkour.again(parkourBoard) }
      api.sound(best ? 'win' : 'chime')
      const n = parkourTable(K.parkour).findIndex(r => r.you) + 1
      api.tell(`${clock(t)}. ${best ? `Plats ${n} på tavlan.` : `Ditt bästa är ${clock(K.parkour)}.`}`, 7)
    } else if (what === 'fall') { api.sound('bump', .45); api.tell('Ner på marken! Klättra upp och försök igen.', 4) }
    else if (what === 'sent') api.tell('Kaj var snabbare.', 4)
  })

  // ---------- 3. Lunchbiljard ----------
  const poolBalls = [], poolVis = { cue: null, guide: null, target: null, ghost: null }
  let poolPrevYaw = 0, poolHigh = false
  const poolBoard = c => drawBoard(c, 'LUNCHBILJARD', poolTable(K.pool).map(r => [r.name, `${r.shots} slag`, r.you]), 'Sänk alla 6 kulor.')
  const pool = createPool((what, a) => {
    if (what === 'stöt') api.sound('poolHit', .35 + a * .65)
    else if (what === 'kula') api.sound('poolClack', clamp(a / 2.2, .15, 1))
    else if (what === 'vall') api.sound('bump', clamp(a / 4, .1, .45))
    else if (what === 'hal') api.sound('poolPocket')
    else if (what === 'vit') { api.sound('gutter'); api.tell('Vit i hål! +1 slag.', 3) }
    else if (what === 'klar') {
      const best = !K.pool || a < K.pool
      if (best) { K.pool = a; api.kept(); boards.pool.again(poolBoard) }
      api.sound(best ? 'win' : 'chime')
      const n = poolTable(K.pool).findIndex(r => r.you) + 1
      api.tell(`Bordet rent på ${a} slag. ${best ? `Plats ${n} på tavlan.` : `Ditt bästa är ${K.pool} slag.`}`, 7)
      leavePoolPos()
    }
  })
  function leavePoolPos() {
    if (!me) return
    me.x = POOL_AT.x; me.z = POOL_AT.z; me.y = poolY; me.yaw = -PI / 2; me.pitch = -.15
  }

  // ---------- 4. Truckkörkortet ----------
  const forkVis = { root: null, carriage: null, pallets: [] }
  let forkPrevH = FORK_HOME.h
  const forkBoard = c => drawBoard(c, 'TRUCKKÖRKORTET', forkTable(K.fork).map(r => [r.name, clock(r.time), r.you]), 'Ställ röd, blå & grön pall i rätt ruta.')
  const fork = createForklift((what, a, b) => {
    if (what === 'start') { api.sound('forklift'); api.tell('Truckkörkortet! Lyft pallarna med E till rutorna 1–3.', 6) }
    else if (what === 'upp') api.sound('forkLift', true)
    else if (what === 'ner') api.sound('forkLift', false)
    else if (what === 'stöt') api.sound('bump', clamp(a / 5, .2, .8))
    else if (what === 'levererad') { api.sound('raceGate'); api.tell(`Pall ${a + 1} på plats (${b}/${FORK_PALLETS.length}).`, 3) }
    else if (what === 'klar') {
      const best = !K.fork || a < K.fork
      if (best) { K.fork = Math.round(a * 10) / 10; api.kept(); boards.fork.again(forkBoard) }
      api.sound(best ? 'win' : 'chime')
      const n = forkTable(K.fork).findIndex(r => r.you) + 1
      api.tell(`${clock(a)}. ${best ? `Truckkörkortet klart! Plats ${n} på tavlan.` : `Ditt bästa är ${clock(K.fork)}.`}`, 7)
      leaveForkPos()
    } else if (what === 'av') leaveForkPos()
  })
  function leaveForkPos() {
    if (!me) return
    // Step out cleanly to the left of the forklift (or fallback to FORK_AT)
    const sx = fork.x + sin(fork.h) * 1.45, sz = fork.z + cos(fork.h) * 1.45
    let gx = sx, gz = sz
    if (ctx?.env) {
      ctx.env.pushWide(sx, sz, forkY0 + .2, forkY0 + 1.8, _push, .45)
      if (hypot(_push.x - sx, _push.z - sz) > .25) { gx = FORK_AT.x; gz = FORK_AT.z }
    }
    me.x = gx; me.z = gz; me.y = forkY0; me.pitch = -.08
  }

  // ---------- 3D asset builders ----------
  function start(c) {
    ctx = c
    points = buildPoints(c.air, 36)
    c.scene.add(points.mesh)
    points.off = () => { for (let i = 0; i < 36; i++) points.set(i, 0, -50, 0, 0, 0, 0, 0); points.send() }
    points.off()

    // 1. Backprovet board & 10 knockable bay cones
    { const { x, z } = BACK_BOARD; boards.back = api.board(2.6, 1.62, backBoard, x, api.y0(x, z) + 1.8, z - .045, PI) }
    const coneMesh = api.mesh(part(s => {
      s.box(0, 0, 0, .42, .035, .42, C.black)
      s.lathe(0, .03, 0, [[.16, 0], [.038, .66], [0, .67]], CONE, { seg: 14 })
      s.lathe(0, .03, 0, [[.118, .24], [.086, .4]], C.white, { seg: 14, fine: true })
    }))
    BACK_CONES.forEach((p, i) => {
      const g = i ? coneMesh.clone() : coneMesh
      backCones.push(api.put(g, p.x, api.y0(p.x, p.z), p.z))
    })

    // 2. Rörhoppet board
    { const { x, z } = PARKOUR_BOARD; boards.parkour = api.board(1.65, 1.15, parkourBoard, x - .045, parkourY(PARKOUR_BOARD) + 1.35, z, -PI / 2) }

    // 3. Lunchbiljard board, 7 balls, cue stick, dashed aim guide & ghost ball
    boards.pool = api.board(1.42, .94, poolBoard, POOL_BOARD.x - .04, poolY + 1.38, POOL_BOARD.z, -PI / 2)
    for (let i = 0; i < BALL_PAINTS.length; i++) {
      const r = POOL_TABLE.r
      const b = api.mesh(part(s => s.lathe(0, 0, 0, [[0, -r], [r * .72, -r * .72], [r, 0], [r * .72, r * .72], [0, r]], BALL_PAINTS[i], { seg: 12 })))
      poolBalls.push(api.put(b, POOL_TABLE.x, clothY + r, POOL_TABLE.z))
    }
    // Cue stick pointing along +x (scaled/rotated dynamically in update)
    poolVis.cue = api.put(api.mesh(part(s => {
      s.lathe(0, 0, 0, [[.007, 0], [.009, .18], [.016, 1.35], [0, 1.36]], I.birch, { axis: 'x', seg: 10 })
      s.lathe(0, 0, 0, [[.0075, -.01], [.0075, .025]], I.blue, { axis: 'x', seg: 8 })
      s.lathe(0, 0, 0, [[.0155, .95], [.0165, 1.34]], I.walnut, { axis: 'x', seg: 10 })
    })), POOL_TABLE.x, -50, POOL_TABLE.z)
    poolVis.cue.visible = false
    const glowGuide = paint(0x66ffde, .1, { glow: .95 })
    poolVis.guide = api.put(api.mesh(part(s => {
      for (let i = 0; i < 12; i++) s.box((i + .5) / 12, 0, 0, .042, .004, .009, glowGuide)
    })), POOL_TABLE.x, -50, POOL_TABLE.z)
    poolVis.guide.visible = false
    poolVis.target = api.put(api.mesh(part(s => {
      for (let i = 0; i < 5; i++) s.box((i + .5) / 5, 0, 0, .1, .004, .009, paint(0xffd266, .1, { glow: .95 }))
    })), POOL_TABLE.x, -50, POOL_TABLE.z)
    poolVis.target.visible = false
    poolVis.ghost = api.put(api.mesh(part(s => {
      s.ring(0, 0, 0, POOL_TABLE.r, .004, glowGuide, { seg: 16 })
    })), POOL_TABLE.x, -50, POOL_TABLE.z)
    poolVis.ghost.visible = false

    // 4. Truckkörkortet board, drivable yellow forklift (body + hydraulic fork carriage), and 3 coloured cargo pallets
    boards.fork = api.board(2.05, 1.28, forkBoard, FORK_BOARD.x, forkY0 + 1.75, FORK_BOARD.z + .04, 0)
    // Forklift faces +x in local coordinates (matching oildrive.js heading convention: forward = (cos h, -sin h))
    const fkRoot = new THREE.Group()
    const fkBody = api.mesh(part(s => {
      s.rbox(-.5, .2, 0, 1.4, .75, 1.1, .09, I.yellow, { n: 2 })
      s.rbox(-1.12, .3, 0, .35, .8, 1.12, .12, I.dark, { n: 2 })
      s.rbox(.35, .2, 0, .7, .18, 1.05, .03, I.dark, { n: 1 })
      s.rbox(-.55, .95, 0, .5, .12, .5, .05, I.black, { n: 1 })
      s.rbox(-.8, 1.05, 0, .1, .5, .5, .04, I.black, { n: 1 })
      s.bar(.45, .4, 0, .2, 1.15, 0, .05, I.black)
      s.lathe(.2, 1.15, 0, [[.16, 0], [.18, .015], [.16, .03]], I.black, { seg: 14 })
      for (const e of [-1, 1]) {
        for (const [x0, x1] of [[.55, .4], [-1.05, -.9]]) s.bar(x0, .8, e * .48, x1, 2.15, e * .48, .07, I.black)
        s.bar(-.95, 2.15, e * .48, .45, 2.15, e * .48, .07, I.black)
        s.bar(.82, .1, e * .3, .82, 2.55, e * .3, .1, I.dark, { h: .14 })
        for (const [tx, r] of [[.4, .28], [-.9, .24]]) s.lathe(tx, r, e * .5, [[0, -.09], [r, -.09], [r, .09], [0, .09]], I.black, { axis: 'z', seg: 16 })
      }
      for (let k = 0; k < 6; k++) s.bar(-.85 + k * .22, 2.17, -.46, -.85 + k * .22, 2.17, .46, .035, I.black)
      for (const v of [.3, 1.5, 2.5]) s.bar(.82, v, -.35, .82, v, .35, .08, I.dark)
      s.lathe(-.8, 2.2, 0, [[.06, 0], [.06, .1], [0, .12]], paint(0xffa020, .1, { glow: .9 }), { seg: 10 })
    }))
    const fkCarriage = api.mesh(part(s => {
      for (const e of [-1, 1]) {
        s.rbox(1.45, .04, e * .26, 1.15, .045, .12, .01, I.steel, { n: 1 })
        s.rbox(.92, .04, e * .26, .05, .62, .12, .01, I.steel, { n: 1 })
      }
      s.box(.9, .34, 0, .06, .48, .72, I.dark)
    }))
    fkRoot.add(fkBody, fkCarriage)
    forkVis.root = api.put(fkRoot, FORK_HOME.x, forkY0, FORK_HOME.z, FORK_HOME.h)
    forkVis.carriage = fkCarriage

    // 3 coloured wooden pallets + cargo crates
    FORK_PALLETS.forEach((p, i) => {
      const m = api.mesh(part(s => {
        for (const z of [-.42, 0, .42]) s.box(0, 0, z, 1.1, .08, .12, I.birch)
        for (let k = 0; k < 5; k++) s.box(-.44 + k * .22, .08, 0, .14, .035, 1, I.birch)
        s.rbox(0, .115, 0, .86, .66, .76, .03, PALLET_PAINTS[i], { n: 1 })
        for (const e of [-.28, .28]) s.box(0, .44, e, .88, .06, .05, I.birch)
      }))
      forkVis.pallets.push(api.put(m, p.x, forkY0, p.z))
    })
  }

  function off(s) {
    if (s.id === 'biljard') return !!api.full?.() || pool.playing
    if (s.id === 'truckprov') return !!api.full?.() || fork.on
    if (s.id === 'rorhopp') return parkour.on
    return false
  }

  function use(s) {
    if (s.id === 'backprov') {
      api.tell(back.on ? 'Backa in hela ekipaget i rutan utan att riva koner.' : 'Ta en tankbil här intill och kör fram till startcirkeln.', 6)
      return true
    }
    if (s.id === 'rorhopp') {
      parkour.start()
      return true
    }
    if (s.id === 'biljard') {
      pool.start()
      poolHigh = false
      const yaw0 = atan2(-cos(pool.aim), -sin(pool.aim))
      me.yaw = poolPrevYaw = yaw0; me.pitch = -.42
      return true
    }
    if (s.id === 'truckprov') {
      fork.start()
      forkPrevH = fork.h
      me.yaw = fork.h - PI / 2; me.pitch = -.12
      return true
    }
    return false
  }

  function control(dt, input, eyes, view) {
    if (pool.playing) {
      if (pool.phase === 'sikta') {
        const mouseTurn = wrap(poolPrevYaw - me.yaw)
        pool.steer(dt, mouseTurn * .65 + input.s * dt * 1.45)
        if (input.f > 0) poolHigh = true
        else if (input.f < 0) poolHigh = false
      }
      pool.step(dt)
      if (!pool.playing) { view.roll = view.pitch = view.yaw = 0; return true }
      const cue = pool.balls[0], cx = POOL_TABLE.x + cue.x, cz = POOL_TABLE.z + cue.z
      const dx = cos(pool.aim), dz = sin(pool.aim)
      const dist = poolHigh ? 1.85 : 1.32, liftEye = poolHigh ? 1.42 : .68
      const ex = clamp(cx - dx * dist, POOL_TABLE.x - 2.3, POOL_TABLE.x + 2.3)
      const ez = clamp(cz - dz * dist, POOL_TABLE.z - 2.7, POOL_TABLE.z + 2.7)
      eyes.set(ex, clothY + liftEye, ez)
      me.x = ex; me.y = poolY; me.z = ez
      const lookYaw = atan2(-dx, -dz)
      me.yaw = poolPrevYaw = lookYaw
      me.pitch = poolHigh ? -.76 : -.42
      view.roll = view.pitch = view.yaw = 0
      return true
    }
    if (fork.on) {
      const pushEnv = ctx?.env ? (x, z, r, o) => ctx.env.pushWide(x, z, forkY0 + .2, forkY0 + 2.2, o, r) : null
      fork.step(dt, input, pushEnv)
      if (!fork.on) { view.roll = view.pitch = view.yaw = 0; return true }
      const dh = wrap(fork.h - forkPrevH); forkPrevH = fork.h
      me.yaw += dh
      // Eyes in the forklift driver's seat looking straight out through the mast
      eyes.set(fork.x - cos(fork.h) * .48, forkY0 + 1.56, fork.z + sin(fork.h) * .48)
      me.x = fork.x; me.y = forkY0; me.z = fork.z
      view.roll = clamp(-fork.steer * fork.v * .012, -.04, .04); view.pitch = view.yaw = 0
      return true
    }
    return false
  }

  function getBusy() {
    if (pool.playing) {
      busy.prompt = pool.phase === 'sikta' ? 'Stöt · A/D & Mus Sikta · W/S Vy · Esc Avsluta' : null
      return busy
    }
    if (fork.on) {
      const nearP = fork.carried >= 0 ? 'Sätt ner pall' : fork.nearPallet() ? 'Lyft pall' : null
      busy.prompt = `${nearP ? `${nearP} · ` : ''}WASD Kör · Space/C Gafflar · Esc Kliv av`
      return busy
    }
    return null
  }

  function press() {
    if (pool.playing) { if (pool.phase === 'sikta') pool.shoot(); return true }
    if (fork.on) { fork.toggle(); return true }
    return false
  }

  function quit() {
    if (pool.playing) { pool.stop(); leavePoolPos(); return true }
    if (fork.on) { fork.stop(); return true }
    return false
  }

  let lit = false
  function update(dt, t, eyes, body, ride) {
    me = body; eye = eyes

    // 1. Backprovet update + cones
    back.step(dt, ride, me)
    const byBack = api.near(BACK_BAY.x, (BACK_BAY.z0 + BACK_BAY.z1) / 2, 130)
    for (let i = 0; i < backCones.length; i++) {
      const c = back.cones[i], g = backCones[i]
      g.visible = byBack
      if (!byBack) continue
      const q = c.tip * 1.45
      g.position.set(c.x, api.y0(c.x, c.z) + sin(q) * .1, c.z)
      g.rotation.set(sin(c.dir) * q, 0, -cos(c.dir) * q, 'XYZ')
    }

    // 2. Rörhoppet update
    parkour.step(dt, me, !!ride)

    // 3. Lunchbiljard visuals (visible when upstairs in Matsalen)
    const byPool = api.near(POOL_TABLE.x, POOL_TABLE.z, 55) && abs(eye.y - poolY) < 4.5
    for (let i = 0; i < poolBalls.length; i++) {
      const b = pool.balls[i], m = poolBalls[i]
      m.visible = byPool && (!b.down || b.drop < .95)
      if (!m.visible) continue
      m.position.set(POOL_TABLE.x + b.x, clothY + POOL_TABLE.r - b.drop * .09, POOL_TABLE.z + b.z)
    }
    const aimShow = byPool && pool.playing && pool.phase === 'sikta'
    poolVis.cue.visible = aimShow
    poolVis.guide.visible = aimShow
    poolVis.ghost.visible = aimShow && pool.guide.hit
    poolVis.target.visible = aimShow && pool.guide.hit
    if (aimShow) {
      const cue = pool.balls[0], cx = POOL_TABLE.x + cue.x, cz = POOL_TABLE.z + cue.z
      const dx = cos(pool.aim), dz = sin(pool.aim), pull = .04 + pool.power * .26
      poolVis.cue.position.set(cx - dx * pull, clothY + POOL_TABLE.r + .018, cz - dz * pull)
      poolVis.cue.rotation.set(0, atan2(dz, -dx), .08, 'YXZ')
      const gx = POOL_TABLE.x + pool.guide.x, gz = POOL_TABLE.z + pool.guide.z
      const len = hypot(gx - cx, gz - cz)
      poolVis.guide.position.set(cx, clothY + .006, cz)
      poolVis.guide.rotation.y = atan2(-(gz - cz), gx - cx)
      poolVis.guide.scale.x = max(.01, len)
      if (pool.guide.hit) {
        poolVis.ghost.position.set(gx, clothY + .008, gz)
        const tx = POOL_TABLE.x + pool.guide.tx, tz = POOL_TABLE.z + pool.guide.tz
        const tl = hypot(tx - gx, tz - gz)
        poolVis.target.position.set(gx, clothY + .007, gz)
        poolVis.target.rotation.y = atan2(-(tz - gz), tx - gx)
        poolVis.target.scale.x = max(.01, tl)
      }
    }

    // 4. Truckkörkortet visuals (visible when near Utrustningsförrådet)
    const byFork = api.near(FORK_HOME.x - 10, FORK_HOME.z, 95)
    forkVis.root.visible = byFork
    if (byFork) {
      forkVis.root.position.set(fork.x, forkY0, fork.z)
      forkVis.root.rotation.y = fork.h
      forkVis.carriage.position.y = fork.forkY
    }
    for (let i = 0; i < forkVis.pallets.length; i++) {
      const p = fork.pallets[i], m = forkVis.pallets[i]
      m.visible = byFork
      if (!byFork) continue
      m.position.set(p.x, forkY0 + p.y, p.z)
      m.rotation.y = p.h
    }

    // Shared glow beacons (36 points: 0..11 Backprovet, 12..23 Rörhoppet, 24..35 Truckkörkortet)
    let send = false
    if (back.on || parkour.on || fork.on) {
      for (let i = 0; i < 36; i++) points.set(i, 0, -50, 0, 0, 0, 0, 0)
      if (back.on) {
        const ok = back.aligned, r = ok ? .6 : 2.2, g = ok ? 2.4 : 1.5, b = ok ? 1.1 : .4
        const corners = [
          [BACK_BAY.x - BACK_BAY.hw, BACK_BAY.z0], [BACK_BAY.x + BACK_BAY.hw, BACK_BAY.z0],
          [BACK_BAY.x - BACK_BAY.hw, BACK_BAY.z1], [BACK_BAY.x + BACK_BAY.hw, BACK_BAY.z1],
          [BACK_BAY.x - BACK_BAY.hw, (BACK_BAY.z0 + BACK_BAY.z1) / 2], [BACK_BAY.x + BACK_BAY.hw, (BACK_BAY.z0 + BACK_BAY.z1) / 2],
        ]
        corners.forEach(([cx, cz], i) => {
          const y = api.y0(cx, cz) + .9 + sin(t * 3 + i) * .15
          points.set(i, cx, y, cz, 1.3, r, g, b)
        })
      }
      if (parkour.on) {
        const g = PARKOUR[parkour.next], y = gateY[parkour.next]
        for (let k = 0; k < 12; k++) {
          const a = k / 12 * PI * 2 + t * 1.1, rad = g.r * .65
          points.set(12 + k, g.x + cos(a) * rad, y + .7 + (k % 3) * .55 + sin(t * 3.2 + k) * .1, g.z + sin(a) * rad, .85, .7, 2.3, 1.9)
        }
      }
      if (fork.on) {
        const target = fork.carried >= 0 ? FORK_BAYS[fork.carried] : fork.pallets.find(p => !p.done)
        if (target) {
          const cols = [[2.3, .6, .5], [.6, 1.4, 2.4], [.6, 2.3, 1.0]][target.id]
          for (let k = 0; k < 12; k++) {
            const a = k / 12 * PI * 2 + t * 1.2, rad = fork.carried >= 0 ? .95 : .75
            points.set(24 + k, target.x + cos(a) * rad, forkY0 + .55 + (k % 2) * .6 + sin(t * 3 + k) * .1, target.z + sin(a) * rad, .7, cols[0], cols[1], cols[2])
          }
        }
      }
      points.send(); lit = true; send = true
    } else if (lit) { lit = false; points.off(); send = true }
    void send
  }

  function meter() {
    if (back.on) {
      meterObj.bowling = false
      meterObj.text = back.aligned
        ? `${clock(back.total)} · Håll still!${back.hits ? ` · ${back.hits} koner` : ''}`
        : `${clock(back.total)} · Backa in i rutan · ${back.hits} koner`
      meterObj.k = back.aligned ? clamp(back.hold / .5, .15, 1) : 0
      meterObj.low = back.hits > 0
      return meterObj
    }
    if (parkour.on) {
      meterObj.bowling = false
      meterObj.text = `${clock(parkour.time)} · ${parkour.left} portar kvar`
      meterObj.k = 1 - parkour.left / PARKOUR.length
      meterObj.low = false
      return meterObj
    }
    if (pool.playing) {
      meterObj.bowling = true
      const aiming = pool.phase === 'sikta'
      meterObj.text = `Lunchbiljard · ${pool.shots} slag · ${pool.left} kulor kvar${aiming ? ' · Kraft' : ''}`
      meterObj.k = aiming ? pool.power : (6 - pool.left) / 6
      meterObj.low = false
      return meterObj
    }
    if (fork.on) {
      meterObj.bowling = false
      const carried = fork.carried >= 0 ? `Bär ${fork.pallets[fork.carried].name.toLowerCase()} pall → ruta ${fork.carried + 1}` : 'Hämta en pall'
      meterObj.text = `${clock(fork.t)} · ${fork.delivered}/${FORK_PALLETS.length} · ${carried}`
      meterObj.k = fork.delivered / FORK_PALLETS.length
      meterObj.low = false
      return meterObj
    }
    return null
  }

  return {
    start, off, use, control, press, quit, update, meter,
    get busy() { return getBusy() },
    get active() { return pool.playing || fork.on },
    back, parkour, pool, fork,
  }
}

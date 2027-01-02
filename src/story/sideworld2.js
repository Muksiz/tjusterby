// 3D presentation, live controls, scoreboards and beacons for the three additional refinery minigames:
// Backprovet, Lunchbiljard and Truckkörkortet (rules: sidegames.js, static places: oilside2.js; the pool table is poolworld.js).
// Mounted by sideworld.js and shares its hooks, scene and sound emitter. No per-frame allocations.
import * as THREE from 'three/webgpu'
import { buildPoints } from '../assets/oil/glows.js'
import { part } from '../assets/oil/animals.js'
import { PAINT as C, paint } from '../world/oil/oilkit.js'
import { I } from '../world/oil/oilrooms.js'
import { CONE } from '../world/oil/oilside.js'
import { BACK_BAY, BACK_BOARD, BACK_CONES, FORK_AT, FORK_BAYS, FORK_BOARD, FORK_HOME, FORK_PALLETS } from '../world/oil/oilside2.js'
import { wrap } from '../world/oil/oilhaul.js'
import { clock } from './side.js'
import { CONE_PENALTY, backTable, createBackprov, createForklift, forkTable } from './sidegames.js'
import { createPoolWorld } from './poolworld.js'
import { drawBoard } from './papers.js'

const { sin, cos, PI, hypot } = Math
const clamp = (v, a, b) => v < a ? a : v > b ? b : v

const PALLET_PAINTS = [paint(0xc43c32, .35), paint(0x2e6ba8, .35), paint(0x3a8f52, .35)]

// K: kept.side; api: helpers from sideworld.js ({ mesh, put, board, near, y0, tell, sound, kept, full })
export function createSideWorld2(K, api) {
  let ctx = null, me = null, eye = null, points = null
  const boards = {}, busy = { prompt: null }
  const meterObj = { bowling: false, text: '', k: 0, low: false }
  const forkY0 = FORK_HOME.floor
  const _push = { x: 0, z: 0 }

  // ---------- 1. Backprovet ----------
  const backCones = []
  const backBoard = c => drawBoard(c, 'BACKPROVET', backTable(K.back).map(r => [r.name, clock(r.time), r.you]), 'Kör tankbil till startcirkeln.')
  const back = createBackprov((what, a, b) => {
    if (what === 'start') { api.sound('raceStart'); api.tell('Backprovet! Backa in hela tankbilen i rutan. X avbryter.', 5) }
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

  // ---------- 2. Lunchbiljard ----------
  const pool = createPoolWorld(K, api)

  // ---------- 3. Truckkörkortet ----------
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
    points = buildPoints(c.air, 16)
    c.scene.add(points.mesh)
    points.off = () => { for (let i = 0; i < 16; i++) points.set(i, 0, -50, 0, 0, 0, 0, 0); points.send() }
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

    // 2. Lunchbiljard
    pool.start(c)

    // 3. Truckkörkortet board, drivable yellow forklift (body + hydraulic fork carriage), and 3 coloured cargo pallets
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
    return false
  }

  function use(s) {
    if (s.id === 'backprov') {
      api.tell(back.on ? 'Backa in hela ekipaget i rutan utan att riva koner.' : 'Ta en tankbil här intill och kör fram till startcirkeln.', 6)
      return true
    }
    if (s.id === 'biljard') {
      pool.begin(me)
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
    if (pool.playing) return pool.control(dt, input, eyes, view)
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
    if (pool.playing) return pool.busy
    if (fork.on) {
      const nearP = fork.carried >= 0 ? 'Sätt ner pall' : fork.nearPallet() ? 'Lyft pall' : null
      busy.prompt = `${nearP ? `${nearP} · ` : ''}WASD Kör · Space/C Gafflar · X Kliv av`
      return busy
    }
    return null
  }

  function press() {
    if (pool.playing) { pool.press(); return true }
    if (fork.on) { fork.toggle(); return true }
    return false
  }

  function quit() {
    if (pool.playing) { pool.quit(); return true }
    if (fork.on) { fork.stop(); return true }
    if (back.on) { back.stop(); return true }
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

    // 2. Lunchbiljard
    pool.update(dt, eye)

    // 3. Truckkörkortet visuals (visible when near Utrustningsförrådet)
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

    // Shared glow beacons (16 points: 0..3 Backprovet, 4..15 Truckkörkortet)
    let send = false
    if (back.on || fork.on) {
      for (let i = 0; i < 16; i++) points.set(i, 0, -50, 0, 0, 0, 0, 0)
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
      if (fork.on) {
        const target = fork.carried >= 0 ? FORK_BAYS[fork.carried] : fork.pallets.find(p => !p.done)
        if (target) {
          const cols = [[2.3, .6, .5], [.6, 1.4, 2.4], [.6, 2.3, 1.0]][target.id]
          for (let k = 0; k < 12; k++) {
            const a = k / 12 * PI * 2 + t * 1.2, rad = fork.carried >= 0 ? .95 : .75
            points.set(4 + k, target.x + cos(a) * rad, forkY0 + .55 + (k % 2) * .6 + sin(t * 3 + k) * .1, target.z + sin(a) * rad, .7, cols[0], cols[1], cols[2])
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
    if (pool.playing) return pool.meter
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
    letGo() { if (pool.playing) pool.letGo() }, drop() { pool.drop() },
    // (played with the mouse's button, and through a lens of its own)
    get clicks() { return pool.playing }, get lens() { return pool.playing ? pool.lens : 0 },
    get active() { return pool.playing || fork.on },
    back, pool, fork,
  }
}

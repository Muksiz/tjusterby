// Lunchbiljard as it is seen, heard and played (rules: pool.js, place: world/oil/oilside2.js POOL_TABLE). The eyes go round the
// white as one aims, and draw back to see the whole table while the balls roll. Part of sideworld2.js.
import * as THREE from 'three/webgpu'
import { smoothstep, uv, vec4 } from 'three/tsl'
import { part } from '../assets/oil/animals.js'
import { paint } from '../world/oil/oilkit.js'
import { I } from '../world/oil/oilrooms.js'
import { POOL_AT, POOL_BOARD, POOL_TABLE, poolFloorY } from '../world/oil/oilside2.js'
import { wrap } from '../world/oil/oilhaul.js'
import { createPool, poolTable } from './pool.js'
import { drawBoard } from './papers.js'

const { sin, cos, PI, hypot, atan2, abs, exp, max, min } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v
const LENS = 52, R = POOL_TABLE.r, PAINTS = [I.white, I.yellow, I.blue, I.red, I.orange, paint(0x7d3fa8), I.black].map(p => ({ ...p, gloss: 235 }))
const SPOT = PAINTS[0], MARK = { ...I.red, gloss: 235 }
const STROKE = .22 // (s the cue is seen going through the white)

// K: kept.side; api: { mesh, put, board, near, tell, sound, kept }
export function createPoolWorld(K, api) {
  const floor = poolFloorY(), cloth = floor + POOL_TABLE.cloth + .005, balls = [], marks = [], spin = new THREE.Vector3(), turned = new THREE.Quaternion(), at = new THREE.Matrix4()
  const meter = { bowling: true, text: '', k: 0, low: false }, busy = { prompt: null, keys: 'E' }
  // (the eyes: round which point, from which side, how high up 0..1 and how far off; seen: the way they look, which may lag behind the aim)
  const cam = { x: 0, z: 0, tilt: .3, dist: 1 }, struck = { t: 9, x: 0, z: 0, aim: 0, tip: 0, pull: 0 }
  let board, cue, guide, target, after, ghost, shadows, calm = false, me = null, yaw = 0, pitch = 0, seen = 0, tilt = .3, fine = 0, settle = 1, lastShots = -1, lastLeft = -1, lastTip = 9

  const G = createPool((what, a) => {
    if (what === 'stöt') api.sound('poolHit', .3 + a * .7)
    else if (what === 'kula') api.sound('poolClack', clamp(a / 2.4, .12, 1))
    else if (what === 'vall') api.sound('poolRail', clamp(a / 2.5, .1, 1))
    else if (what === 'hal') api.sound('poolPocket')
    else if (what === 'vit') { api.sound('poolPocket'); api.tell('Vit i hål! +1 slag.', 3) }
    else if (what === 'klar') {
      const best = !K.pool || a < K.pool
      if (best) { K.pool = a; api.kept(); board.again(draw) }
      api.sound(best ? 'win' : 'chime')
      api.tell(`Bordet rent på ${a} slag. ${best ? `Plats ${poolTable(K.pool).findIndex(r => r.you) + 1} på tavlan.` : `Ditt bästa är ${K.pool} slag.`}`, 7)
      leave()
    }
  })
  const draw = c => drawBoard(c, 'LUNCHBILJARD', poolTable(K.pool).map(r => [r.name, `${r.shots} slag`, r.you]), 'Sänk alla 6 kulor.')
  function leave() { if (!me) return; me.x = POOL_AT.x; me.z = POOL_AT.z; me.y = floor; me.yaw = -PI / 2; me.pitch = -.15 }

  // a ball: round, with six spots that show how it turns (red ones on the white)
  const ballMesh = i => api.mesh(part(s => {
    const n = 9, p = PAINTS[i], on = i ? SPOT : MARK, size = i ? .42 : .2
    s.lathe(0, 0, 0, Array.from({ length: n + 1 }, (_, k) => { const a = k / n * PI - PI / 2; return [k % n ? cos(a) * R : 0, sin(a) * R] }), p, { seg: 20 })
    for (const axis of ['x', 'y', 'z']) for (const e of [-1, 1]) {
      const c = [0, .5, 1].map(k => [sin(k * size) * R * 1.008, cos(k * size) * R * 1.008 * e])
      s.lathe(0, 0, 0, e > 0 ? c.reverse() : c, on, { seg: 12, axis })
    }
  }))
  // the soft dark under each ball, all of them one draw call
  function shade() {
    const m = new THREE.MeshBasicNodeMaterial(); m.transparent = true; m.depthWrite = false; m.fog = false
    m.colorNode = vec4(0, 0, 0, smoothstep(.5, .12, uv().sub(.5).length()).mul(.62))
    const g = new THREE.PlaneGeometry(R * 3.1, R * 3.1); g.rotateX(-PI / 2)
    const o = new THREE.InstancedMesh(g, m, PAINTS.length); o.frustumCulled = false; o.position.set(POOL_TABLE.x, cloth + .0012, POOL_TABLE.z)
    return o
  }

  function start(ctx) {
    calm = !!ctx.reduce
    board = api.board(1.42, .94, draw, POOL_BOARD.x - .04, floor + 1.38, POOL_BOARD.z, -PI / 2)
    PAINTS.forEach((_, i) => { balls.push(api.put(ballMesh(i), POOL_TABLE.x, cloth + R, POOL_TABLE.z)); marks.push({ x: 0, z: 0 }) })
    shadows = shade(); ctx.scene.add(shadows)
    const hidden = (fn, n) => { const o = api.put(api.mesh(part(fn)), POOL_TABLE.x, -50, POOL_TABLE.z); o.visible = false; o.name = n; return o }
    // the cue lies along +x from its tip, turned and moved in update()
    cue = hidden(s => {
      s.lathe(0, 0, 0, [[0, 0], [.006, .001], [.0065, .012]], I.blue, { axis: 'x', seg: 12 })
      s.lathe(0, 0, 0, [[.0065, .012], [.0068, .035]], I.white, { axis: 'x', seg: 12 })
      s.lathe(0, 0, 0, [[.0068, .035], [.011, .85]], I.birch, { axis: 'x', seg: 12 })
      s.lathe(0, 0, 0, [[.011, .85], [.0115, .87]], I.brass, { axis: 'x', seg: 12 })
      s.lathe(0, 0, 0, [[.0115, .87], [.0155, 1.4], [0, 1.41]], I.walnut, { axis: 'x', seg: 12 })
    }, 'cue')
    const mint = paint(0x66ffde, .1, { glow: .95 }), gold = paint(0xffd266, .1, { glow: .95 }), pale = paint(0xe8f4ff, .1, { glow: .5 })
    const dashes = (n, w, p) => s => { for (let i = 0; i < n; i++) s.box((i + .3) / n, 0, 0, .55 / n, .002, w, p) }
    guide = hidden(dashes(14, .006, mint), 'guide'); target = hidden(dashes(1, .008, gold), 'target'); after = hidden(dashes(3, .005, pale), 'after')
    ghost = hidden(s => s.ring(0, 0, 0, R, .0022, mint, { seg: 24 }), 'ghost')
  }

  // a line along the cloth from one point to another
  function line(o, ax, az, bx, bz) {
    const l = hypot(bx - ax, bz - az); o.visible = l > .012; if (!o.visible) return
    o.position.set(POOL_TABLE.x + ax, cloth + .0042, POOL_TABLE.z + az); o.rotation.y = atan2(-(bz - az), bx - ax); o.scale.x = l
  }

  function begin(body) {
    me = body; G.start(); seen = G.aim; tilt = .3; fine = 0; settle = 1; struck.t = 9; lastShots = -1
    Object.assign(cam, { x: G.balls[0].x, z: G.balls[0].z, tilt, dist: 1 })
    me.yaw = yaw = atan2(-cos(seen), -sin(seen)); me.pitch = pitch = 0
  }

  function control(dt, input, eyes, view) {
    const aiming = G.phase === 'sikta', dyaw = wrap(yaw - me.yaw), dpitch = me.pitch - pitch
    if (aiming) {
      // (A and D: slowly at first, for the last hair)
      fine = input.s ? min(1, fine + dt * .9) : 0
      const turn = dyaw * .5 + input.s * dt * (.05 + fine * fine * .9), was = G.aim
      const { aim, tip } = G, pull = .03 + G.power * .24
      G.steer(dt, turn, input.f * dt * 1.5)
      seen = wrap(seen + wrap(G.aim - was))
      Object.assign(struck, { x: G.balls[0].x, z: G.balls[0].z, aim, tip, pull })
      tilt = clamp(tilt - dpitch * .9, 0, 1)
    }
    const was = G.phase
    G.step(dt)
    if (!G.playing) { view.roll = view.pitch = view.yaw = 0; eyes.set(me.x, me.y + 1.66, me.z); return true }
    if (was === 'rullar' && G.phase === 'sikta') settle = 0
    settle = min(1, settle + dt * 1.2)
    // where the eyes want to be: by the white, or back from the middle of the table
    const rolls = G.phase === 'rullar' && G.t > .25, k = calm ? 1 : 1 - exp(-dt * (rolls ? 2.2 : 3 + settle * 9)), c = G.balls[0]
    if (!rolls || !calm) {
      const wide = rolls ? 1 : 0
      cam.x += ((wide ? 0 : c.x) - cam.x) * k; cam.z += ((wide ? 0 : c.z) - cam.z) * k
      cam.tilt += ((wide ? max(tilt, .62) : tilt) - cam.tilt) * k; cam.dist += ((wide ? 1.75 : .85 + tilt * .35) - cam.dist) * k
    }
    if (aiming || G.phase === 'sikta') seen = wrap(seen + wrap(G.aim - seen) * (calm ? 1 : 1 - exp(-dt * (2.5 + settle * 12))))
    // (never up into the lamp over the table, nor into the board beside it)
    const a = .2 + cam.tilt * .62, h = min(1.02, sin(a) * cam.dist + .06), back = cos(a) * cam.dist, dx = cos(seen), dz = sin(seen)
    const ex = clamp(cam.x - dx * back, -1.9, 1.9), ez = clamp(cam.z - dz * back, -2.6, 2.6)
    eyes.set(POOL_TABLE.x + ex, cloth + h, POOL_TABLE.z + ez)
    // (a little past the white, which then lies low in the view)
    const lx = cam.x + dx * .22 - ex, lz = cam.z + dz * .22 - ez
    me.yaw = yaw = atan2(-lx, -lz); me.pitch = pitch = atan2(R - h, hypot(lx, lz))
    me.x = eyes.x; me.y = floor; me.z = eyes.z
    view.roll = view.pitch = view.yaw = 0
    return true
  }

  function update(dt, eye) {
    const by = api.near(POOL_TABLE.x, POOL_TABLE.z, 55) && abs(eye.y - floor) < 4.5, aiming = by && G.phase === 'sikta'
    shadows.visible = by
    for (let i = 0; i < balls.length; i++) {
      const b = G.balls[i], o = balls[i], m = marks[i], gone = b.down && b.drop >= .95
      o.visible = by && !gone
      // (turned as far as it has gone, or as the cue has spun it)
      if (b.vx || b.vz || b.wx || b.wz) { const w = hypot(b.wx, b.wz); if (w > .01) { spin.set(b.wx / w, 0, b.wz / w); o.quaternion.premultiply(turned.setFromAxisAngle(spin, min(w * dt, 1.3))) } }
      if (!by) continue
      o.position.set(POOL_TABLE.x + b.x, cloth + R - b.drop * .1, POOL_TABLE.z + b.z)
      const s = b.down ? 0 : 1
      if (m.x !== b.x || m.z !== b.z || m.s !== s) { m.x = b.x; m.z = b.z; m.s = s; at.makeScale(s, s, s).setPosition(b.x, 0, b.z); shadows.setMatrixAt(i, at); shadows.instanceMatrix.needsUpdate = true }
    }
    guide.visible = aiming; ghost.visible = target.visible = after.visible = aiming && G.guide.hit
    // (struck, it goes on through where the white was, and is gone)
    if (G.phase === 'rullar') struck.t += dt; else struck.t = 0
    cue.visible = aiming || by && G.phase === 'rullar' && struck.t < STROKE
    if (cue.visible) {
      const q = struck, go = aiming ? -(.03 + G.power * .24) : min(.05, -q.pull + q.t * 7), dx = cos(q.aim), dz = sin(q.aim), hit = -R + go
      // (held so high that it clears the cushion behind it)
      const rail = min(dx > .01 ? (q.x + POOL_TABLE.hx) / dx : dx < -.01 ? (q.x - POOL_TABLE.hx) / dx : 9, dz > .01 ? (q.z + POOL_TABLE.hz) / dz : dz < -.01 ? (q.z - POOL_TABLE.hz) / dz : 9)
      const up = clamp(atan2(.055 - q.tip * R * .5, max(.05, rail)), .05, .6)
      cue.position.set(POOL_TABLE.x + q.x + dx * hit, cloth + R + q.tip * R * .55 - hit * sin(up) * .3, POOL_TABLE.z + q.z + dz * hit)
      cue.rotation.set(0, atan2(dz, -dx), up, 'YXZ')
    }
    if (!aiming) return
    const w = G.balls[0], g = G.guide, c = cos(G.aim), s = sin(G.aim)
    line(guide, w.x + c * R, w.z + s * R, g.x - (g.hit ? c * R : 0), g.z - (g.hit ? s * R : 0))
    if (!g.hit) return
    ghost.position.set(POOL_TABLE.x + g.x, cloth + .0042, POOL_TABLE.z + g.z)
    const tl = hypot(g.tx - g.x, g.tz - g.z), ux = (g.tx - g.x) / tl, uz = (g.tz - g.z) / tl
    line(target, g.x + ux * R * 3, g.z + uz * R * 3, g.tx + ux * R * 2, g.tz + uz * R * 2)
    line(after, g.x, g.z, g.cx, g.cz)
  }

  return {
    start, begin, control, update, lens: LENS, game: G,
    get playing() { return G.playing },
    press() { G.press() }, letGo() { G.letGo() },
    // (X lets go of a stroke begun before it leaves)
    quit() { if (G.charge.on) { G.charge.drop(); return } G.stop(); leave() },
    drop() { if (G.playing) G.charge.drop() },
    get busy() {
      busy.prompt = G.phase === 'sikta' ? 'Håll in och släpp · Mus Sikta · A/D Finsikta · W/S Skruv · X Avsluta' : null
      return busy
    },
    get meter() {
      const tip = Math.round(G.tip * 10) * 10
      if (lastShots !== G.shots || lastLeft !== G.left || lastTip !== tip) { lastShots = G.shots; lastLeft = G.left; lastTip = tip; meter.text = `${G.shots} slag · ${G.left} ${G.left === 1 ? 'kula' : 'kulor'} kvar${tip ? ` · ${tip > 0 ? 'Överskruv' : 'Underskruv'} ${abs(tip)} %` : ''}` }
      meter.k = G.power
      return meter
    },
  }
}

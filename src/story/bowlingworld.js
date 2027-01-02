// Nattskiftets bowling as it is seen, heard and played (rules: bowling.js, place: world/oil/oilside.js LANE). The eyes stand
// behind the barrel on the ramp while one aims, and run after it down the lane to see it strike. Part of sideworld.js.
import { CONE, LANE } from '../world/oil/oilside.js'
import { part } from '../assets/oil/animals.js'
import { PAINT as C, paint } from '../world/oil/oilkit.js'
import { BARREL, CONE_MID, ROUNDS, bowlTable, createBowling } from './bowling.js'
import { drawBoard, drawBowling } from './papers.js'

const { sin, cos, PI, hypot, atan2, exp, max, min, tan, random } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v
const LENS = 42, WIDE = 53, AHEAD = -PI / 2
// (the sparks of a strike, among sideworld.js's points of light)
const SPARKS = { from: 34, n: 18 }

// K: kept.side; api: { mesh, put, board, near, y0, tell, sound, kept }
export function createBowlingWorld(K, api) {
  const pins = [], sparks = Array.from({ length: SPARKS.n }, () => ({ x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0 }))
  // (the camera and what it looks at, in the lane's u, y, v)
  const cam = { u: 0, y: 0, v: 0, lu: 0, ly: 0, lv: 0 }, to = { u: 0, y: 0, v: 0, lu: 0, ly: 0, lv: 0 }
  const meter = { bowling: true, text: '', k: 0, low: false }, busy = { prompt: null, keys: 'E' }
  let barrel, guide, board, points, base = 0, calm = false, yaw = 0, lens = LENS, shake = 0, lit = 0, shown = -1, quiet = 0, me = null, turn = 0
  let lastRound, lastThrow, lastPoints

  const B = createBowling((what, a, b) => {
    if (what === 'rulla') api.sound('rollBarrel', a)
    else if (what === 'small') { shake = calm ? 0 : clamp(a / 15, .2, 1); api.sound('barrelCrash', clamp(a / 15, .25, 1)) }
    else if (what === 'kagla') { if (quiet <= 0) { quiet = .07; api.sound('pins', clamp(a / 9, .15, .8)) } }
    else if (what === 'ranna') api.sound('gutter')
    else if (what === 'vagg') api.sound('backWall')
    else if (what === 'slag') {
      if (b) { api.sound('win'); burst() }
      api.tell(b === 'strike' ? 'STRIKE! 10 + 10' : b === 'sparr' ? `Spärr! ${a} + 5` : a ? `${a} ${a === 1 ? 'kona' : 'koner'}` : B.barrel.gone ? 'Ränna!' : 'Miss!', 1.5)
      board.again(draw)
    } else if (what === 'klar') {
      const best = a > K.bowl
      if (best) { K.bowl = a; api.kept() }
      board.again(draw); api.sound(best ? 'win' : 'chime'); api.tell(`${a} poäng. ${best ? 'Personbästa.' : `Ditt bästa är ${K.bowl}.`}`, 7)
      leave()
    }
  })
  const draw = c => { if (B.playing) drawBowling(c, B, ROUNDS); else drawBoard(c, 'NATTSKIFTETS BOWLING', bowlTable(K.bowl).map(r => [r.name, String(r.points), r.you])) }
  function burst() {
    lit = calm ? 0 : 1.5
    for (const p of sparks) { const a = random() * PI * 2, r = 1 + random() * 2.2; Object.assign(p, { x: LANE.x + LANE.pins + 1, y: base + .5, z: LANE.z, dx: cos(a) * r, dy: 3.5 + random() * 3.5, dz: sin(a) * r }) }
  }
  function leave() { if (!me) return; me.x = LANE.x + LANE.stand; me.z = LANE.z; me.y = base + LANE.high; me.yaw = AHEAD; me.pitch = -.14 }

  function start(ctx, glow) {
    points = glow; calm = !!ctx.reduce
    board = api.board(7.4, 4.62, draw, LANE.x + LANE.l + .98, api.y0(LANE.x + LANE.l, LANE.z) + 3.27, LANE.z, -PI / 2)
    base = api.y0(LANE.x, LANE.z) + .02
    barrel = api.put(api.mesh(part(s => {
      s.lathe(0, 0, 0, [[0, -BARREL.half], [BARREL.r, -BARREL.half], [BARREL.r, BARREL.half], [0, BARREL.half]], C.red, { seg: 28, axis: 'z', sharp: true })
      for (const e of [-.16, .16]) s.lathe(0, 0, e, [[BARREL.r + .015, -.02], [BARREL.r + .015, .02]], C.yellow, { seg: 28, axis: 'z' })
      for (const e of [-.32, .32]) s.lathe(0, 0, e, [[BARREL.r + .012, -.018], [BARREL.r + .012, .018]], C.steel, { seg: 28, axis: 'z' })
      for (const e of [-1, 1]) s.box(e * .297, -.014, 0, .009, .028, .275, C.cream)
      s.cyl(.15, .14, 0, .04, .2, C.white, { seg: 8 })
    })), 0, -50, 0)
    barrel.visible = false
    // one dashed sight line, ending at the front cone or the lip of the gutter
    const chalk = paint(0x66ffde, .1, { glow: .95 })
    guide = api.put(api.mesh(part(s => {
      for (let i = 0; i < 16; i++) s.box((i + .5) / 17, 0, 0, .032, .012, .065 + i * .004, chalk)
      for (const e of [-1, 1]) s.bar(.95, .01, e * .21, 1, .01, 0, .085, chalk, { h: .018 })
    })), 0, -50, 0)
    guide.visible = false
    // (turned about its middle, as the rules have it)
    const one = api.mesh(part(s => { const y = -CONE_MID; s.box(0, y, 0, .4, .035, .4, C.black); s.lathe(0, y + .03, 0, [[.15, 0], [.035, .62], [0, .63]], CONE, { seg: 14 }); s.lathe(0, y + .03, 0, [[.112, .22], [.083, .37]], C.white, { seg: 14, fine: true }) }))
    for (let k = 0; k < 10; k++) pins.push(api.put(k ? one.clone() : one, 0, -50, 0))
  }

  // where the eyes want to be, and at what they look
  function aimCamera() {
    const b = B.barrel, away = !calm && B.phase !== 'sikta' && !(b.gone && b.u < 2)
    if (!away) { to.u = -5.6 - B.power * .35; to.y = LANE.high + 1.75; to.v = B.side * .8; to.lu = 15; to.ly = -.9; to.lv = B.side + tan(B.aim) * 13; return }
    const u = min(b.u, LANE.pins - 1)
    to.u = min(u - 3.6, LANE.pins - 5.4); to.y = B.hit ? 2.6 : 1.75; to.v = clamp(b.v * .7, -1.2, 1.2)
    to.lu = B.hit ? LANE.pins + 1.3 : min(u + 5, LANE.pins + 1); to.ly = B.hit ? 1.45 : .4; to.lv = clamp(b.v * .5, -.8, .8)
  }
  // dt, what is held, the eyes and the sway of the view
  function control(dt, input, eyes, view) {
    // (the mouse has turned the head since last time: that much finer it aims)
    const moved = atan2(sin(yaw - me.yaw), cos(yaw - me.yaw))
    B.steer(dt, input.s, B.aim + moved * .14)
    const phase = B.phase
    B.step(dt, input.s)
    if (!B.playing) { view.roll = view.pitch = view.yaw = 0; eyes.set(me.x, me.y + 1.66, me.z); return true }
    if (phase === 'visar' && B.phase === 'sikta') board.again(draw)
    aimCamera()
    const back = phase !== 'sikta' && B.phase === 'sikta'
    if (back) turn = 0
    // (at once where one aims, softly on the way there and after the barrel)
    turn = min(1, turn + dt * 1.1)
    const rate = B.phase === 'sikta' ? 3 + turn * 11 : B.hit ? 3.5 : 6, k = calm ? 1 : 1 - exp(-dt * rate)
    for (const q in cam) cam[q] += (to[q] - cam[q]) * k
    lens += ((B.phase === 'sikta' ? LENS : WIDE) - lens) * (calm ? 0 : 1 - exp(-dt * 4))
    eyes.set(LANE.x + cam.u, base + cam.y, LANE.z + cam.v)
    me.x = LANE.x + LANE.stand; me.z = LANE.z + B.side; me.y = base + LANE.high
    me.yaw = yaw = atan2(-(cam.lu - cam.u), -(cam.lv - cam.v)); me.pitch = atan2(cam.ly - cam.y, hypot(cam.lu - cam.u, cam.lv - cam.v))
    shake *= exp(-dt * 5)
    const s = shake * .03, t = B.t * 60
    view.roll = sin(t * .9) * s * .7; view.pitch = sin(t * 1.3) * s; view.yaw = sin(t * 1.1 + 1) * s * .6
    return true
  }

  // true while the points of light want to be sent
  function update(dt) {
    quiet -= dt
    const by = api.near(LANE.x + 15, LANE.z, 110), aiming = B.phase === 'sikta', b = B.barrel
    barrel.visible = by && B.playing
    for (let k = 0; k < 10; k++) {
      const p = B.pins[k], g = pins[k]
      g.visible = by && !p.cleared
      if (g.visible) { g.position.set(LANE.x + p.u, base + p.y, LANE.z + p.v); g.quaternion.set(p.q[0], p.q[1], p.q[2], p.q[3]) }
    }
    guide.visible = by && aiming
    if (aiming) {
      const from = .55
      guide.position.set(LANE.x + from, base + .035, LANE.z + B.side + (from - BARREL.start) * tan(B.aim))
      guide.rotation.y = -B.aim
      guide.scale.x = max(.01, B.guideEnd - from) / cos(B.aim)
    }
    if (barrel.visible) {
      const ramp = clamp((.4 - b.u) / 2.1, 0, 1), strain = aiming && !calm ? B.power ** 3 * .006 : 0
      barrel.position.set(LANE.x + b.u, base + BARREL.r + LANE.high * ramp + random() * strain, LANE.z + b.v + (random() - .5) * strain)
      barrel.rotation.set(0, aiming ? -B.aim : -atan2(b.dv, max(b.du, 1)) * 1.6, -b.spin, 'YXZ')
    }
    // (the board is drawn again only when another cone has gone down)
    if (B.playing && shown !== B.up) { shown = B.up; board.again(draw) }
    if (lit <= 0) return false
    lit -= dt
    sparks.forEach((p, i) => {
      p.dy -= 9 * dt; p.x += p.dx * dt; p.y += p.dy * dt; p.z += p.dz * dt
      if (p.y < base + .05) { p.y = base + .05; p.dy *= -.45 }
      const k = max(0, min(1, lit)); points.set(SPARKS.from + i, p.x, p.y, p.z, lit > 0 ? .55 : 0, 2.6 * k, (i % 3 ? 1.5 : 2.4) * k, (i % 3 ? .4 : 1.9) * k)
    })
    return true
  }

  return {
    start, control, update,
    get playing() { return B.playing }, get lens() { return lens }, game: B,
    see(body) { me = body },
    begin(body) { me = body; turn = 0; lens = LENS; shake = 0; shown = -1; B.start(); aimCamera(); Object.assign(cam, to); me.yaw = yaw = atan2(-(cam.lu - cam.u), -(cam.lv - cam.v)); board.again(draw) },
    press() { B.press() }, letGo() { B.letGo() },
    // (X lets go of a throw begun before it leaves)
    quit() { if (B.charge.on) { B.charge.drop(); return } B.stop(); board.again(draw); leave() },
    drop() { if (B.playing) B.charge.drop() },
    get busy() {
      busy.keys = B.phase === 'sikta' ? 'E' : ''
      busy.prompt = B.phase === 'sikta' ? 'Håll in och släpp · A/D Flytta · Mus Sikta · X Avsluta' : B.phase === 'rullar' && !B.hit && !B.barrel.gone ? 'A/D Skruva' : null
      return busy
    },
    // (while it rolls the board at the lane's end says it all)
    get meter() {
      if (B.phase !== 'sikta') return null
      if (lastRound !== B.round || lastThrow !== B.throw || lastPoints !== B.points) { lastRound = B.round; lastThrow = B.throw; lastPoints = B.points; meter.text = `Omgång ${B.round}/${ROUNDS} · Kast ${B.throw}/2 · ${B.points} p` }
      meter.k = B.power; meter.low = B.guideEnd < LANE.pins
      return meter
    },
  }
}

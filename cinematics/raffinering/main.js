// The film: where the drops are, where the camera is, and the lettering, at any moment. Built as one long take along the model, but
// for the kitchen (pot.js). The script is in SCRIPT.md, the times in plan.js.
import * as T from 'three'
import { blue, cotton, group, paint, swarm } from './kit.js'
import { drop, speedOf } from './drop.js'
import { cuts, finis, floors, ink, lines, title } from './plan.js'
import { pot } from './pot.js'
import { clamp, ease, mix, ramp, random, studio, track } from './studio.js'
import { soundtrack } from './sound.js'
import { car, CRACK, LORRY, lorry, PUMP, ROAD, table, TOWER, WASH, ways } from './table.js'

const { sin, cos, PI, abs, max, min } = Math
const along = (path, u) => path.getPointAt(clamp(u)).toArray()
const hop = (a, b, k, high) => { const u = clamp(k); return [mix(a[0], b[0], u), mix(a[1], b[1], u) + 4 * high * u * (1 - u), mix(a[2], b[2], u)] }

// ---------- the crude drop, from the ship to the furnace ----------
const HATCH = [-51, 3.1, 1], RIM = [-49.2, 4.75, 1.6]
function crude(t) {
  if (t < 5) return [HATCH[0], mix(1.6, 4.15, 1 - (1 - clamp((t - 4.2) / 0.5)) ** 2 * 1) + (t > 4.7 ? 0.05 * sin(t * 4) : 0), HATCH[2]]
  if (t < 7) return [HATCH[0], 4.15 + 0.05 * sin(t * 4), HATCH[2]]
  if (t < 7.6) return hop([HATCH[0], 4.15, HATCH[2]], RIM, (t - 7) / 0.6, 1.3)
  if (t < 9.5) return RIM
  if (t < 10) return hop(RIM, [-46.4, 5.4, 1], (t - 9.5) / 0.5, 0.5)
  if (t < 12.3) { const u = (t - 10) / 2.3; return along(ways.shore, u * (0.62 + 0.38 * u)) }
  // (into the water, down, round and up again: oil floats)
  if (t < 17) {
    const u = (t - 12.3) / 4.7, sink = Math.exp(-(t - 12.3) * 1.25) * sin(min(1, (t - 12.3) / 0.5) * PI * 0.5)
    return [mix(-18, -12.2, ease(u)), WASH.y + 0.35 + mix(1.35, 0, min(1, (t - 12.3) / 0.35) ** 2) - 2 * sink + 0.1 * sin(t * 5), 0.8 + 0.3 * sin(t * 1.7)]
  }
  if (t < 17.6) return hop([-12.2, WASH.y + 0.35 + 0.1 * sin(17 * 5), 0.8 + 0.3 * sin(17 * 1.7)], [-11, 6, 0.6], (t - 17) / 0.6, 0.4)
  return along(ways.hot, track.hot(t)[0])
}
track.hot = track([[17.6, 0], [18.8, 0.2], [20.2, 0.36], [21.6, 0.55], [23, 0.63], [24, 0.72]])

// ---------- the five it is split into ----------
const spot = i => [TOWER.x - 1.75, floors[i].y + 0.62 + (i ? 0.2 : 0.25), 1.35]
function part(i, t) {
  const f = floors[i], s = spot(i), from = [TOWER.x - 2.3, 5.2, 0.6]
  if (t < 28.4) return [mix(from[0], TOWER.x, ramp(t, 27.4, 28.4)) + 0.5 * cos(i * 1.26 + t), 5.2 + 0.5 * sin(i * 1.26 + t), 0.6]
  const wait = [TOWER.x + 0.5 * cos(i * 1.26 + 28.4), 5.2 + 0.5 * sin(i * 1.26 + 28.4), 0.6]
  if (!i) return t < f.at ? [mix(wait[0], s[0], ramp(t, 28.4, 30)), mix(wait[1], s[1], clamp((t - 29.2) / 0.8) ** 2), mix(0.6, s[2], ramp(t, 28.4, 30))] : s
  const go = f.at - 0.55, u = clamp((t - 28.4) / (go - 28.4)), over = [TOWER.x + 0.25 * sin(t * 3 + i), f.y + 1.9, 0.5]
  if (t < go) { const y = mix(wait[1], over[1], u); return [mix(wait[0], over[0], ease(u * 3)), y, mix(0.6, 0.5, u)] }
  const h = [TOWER.x + 0.25 * sin(go * 3 + i), f.y + 1.9, 0.5]
  if (f.id === 'gas' && t > 40) return [mix(s[0], TOWER.x, ramp(t, 40, 40.4)), s[1] + 6 * clamp((t - 40.2) / 0.9) ** 2, mix(s[2], 0, ramp(t, 40, 40.4))]
  return hop(h, s, (t - go) / 0.55, 0.5)
}
// the heavy one goes on to the cracker, and lands on the iron
const IRON = [CRACK.x, CRACK.y + 2.55, 0.6]
function thick(t) {
  if (t < 40.9) return part(0, t)
  if (t < 41.3) return hop(spot(0), along(ways.thick, 0), (t - 40.9) / 0.4, 0.3)
  if (t < 43.4) { const u = (t - 41.3) / 2.1; return along(ways.thick, u * (0.8 + 0.2 * u)) }
  return [IRON[0], max(IRON[1], mix(12.4, IRON[1], ((t - 43.4) / 0.4) ** 2)), IRON[2]]
}
// five light ones come out of it
const LIGHT = [['petrol', 0.44], ['diesel', 0.5], ['petrol', 0.4], ['petrol', 0.42], ['diesel', 0.46]]
function light(i, t) {
  const a = -0.5 + (i - 2) * 0.62, home = [IRON[0] + sin(a + 0.5) * 1.75, IRON[1] - 0.05, 0.6 + 1.2 - abs(i - 2) * 0.35]
  if (t < 45.6) { const u = clamp((t - 45) / 0.6); return hop(IRON, home, u, 1.5 + (i % 2)) }
  const go = 46 + (4 - i) * 0.22
  if (t < go) return [home[0], home[1] + 0.25 * abs(sin((t - 45.6) * 9 + i)) * max(0, 1 - (t - 45.6) * 1.6), home[2]]
  if (t < go + 0.35) return hop(home, along(ways.light, 0), (t - go) / 0.35, 0.4)
  return along(ways.light, pace(t - go - 0.35)[0])
}
const pace = track([[0, 0], [1.3, 0.24], [3.1, 0.5], [4.1, 0.78], [4.7, 1]])
const lightAway = i => 46 + (4 - i) * 0.22 + 0.35 + 4.7

// ---------- the vehicles ----------
const haul = track([[51.7, LORRY + 1.35], [53.1, PUMP - 9.5], [60, PUMP - 9.4]])
const STOP = 19
const drive = track([[54.5, PUMP], [55.3, PUMP - 3.4], [56.6, 34], [57.5, STOP + 1.6], [58.1, STOP], [60, STOP]])

// ---------- the camera ----------
// [t, eye, what it looks at, its angle, how far ahead it goes with the hero (0 to 1), iris]
const shots = [
  { from: 0, keys: [
    [0, 0, 19, 98, 2, 18.5, 0, 34, 0.9], [2.4, -6, 18, 90, -5, 17, 0, 34, 0.9], [4.2, -47.6, 7, 17, -50.4, 4.6, 1, 32, 1.5], [6.6, -48.6, 6, 12.6, -50.3, 4.6, 1, 32, 1.6],
    [9, -47.6, 6.2, 12.4, -48.9, 5, 1, 34, 1.6], [10, -45, 7.6, 14.5, -46, 6, 1, 36, 1.4], [11, -33, 7, 17, -34, 5, 1, 38, 1.3], [12.3, -18, 6.6, 16, -17.4, 4.8, 0.8, 36, 1.3],
    [14.5, -16, 5.2, 12.6, -15.6, 4.2, 0.8, 36, 1.5], [16.6, -12.8, 5.6, 13, -13, 4.3, 0.8, 36, 1.5], [18.6, -1, 7, 18, 0, 5.8, 0, 36, 1.2], [21, 2.2, 6.4, 14.6, 1.6, 5.8, 0, 38, 1.3], [24, 5.4, 7, 12.6, 4.4, 6.6, 0, 38, 1.4],
  ] },
  { from: cuts.pot, keys: [[24, 3.4, 7, 15.5, 0, 4, 0, 34, 1], [25.4, 2, 6.8, 13, 0, 4.7, 0, 34, 1.2], [26.3, 0.8, 5.6, 9.5, 0, 5, 0, 36, 1.2], [27, 0, 5.4, 4.6, 0, 5.4, 0, 40, 0.8]] },
  { from: cuts.tower, keys: [
    [27, 20, 12, 47, 18.6, 13.4, 0, 36, 0.9], [28.3, 19.6, 11, 42, 18.4, 12.6, 0, 36, 0.9], [29.8, 19.4, 5, 18.5, 18.7, 3.6, 0, 36, 1.4], [30.5, 19.4, 5.2, 18, 18.7, 4, 0, 36, 1.4], [31.7, 19.5, 9.4, 18, 18.7, 8.2, 0, 36, 1.4], [33.2, 19.6, 14.2, 18, 18.7, 13, 0, 36, 1.4],
    [34.7, 19.5, 19, 18, 18.7, 17.8, 0, 36, 1.4], [36.2, 19.4, 23.8, 18.4, 18.7, 22.6, 0, 36, 1.4], [37, 19.4, 23.6, 20, 18.7, 22, 0, 36, 1.2], [38.6, 21.4, 15, 48, 20.4, 12.2, 0, 36, 0.8], [40.3, 21.6, 14.2, 47, 20.8, 12, 0, 36, 0.8],
    [41.4, 25, 6.4, 19, 24.6, 4.6, 0, 38, 1.2], [42.6, 29, 13, 19, 29.4, 12, 0.6, 38, 1.2], [43.7, 33.4, 8.8, 15, 33, 7.4, 0.6, 38, 1.4], [44.8, 33, 7.4, 11.4, 33, 6.7, 0.6, 36, 1.5], [46.2, 34, 7.6, 13, 33.8, 6.5, 0.6, 36, 1.4],
    [47.6, 42, 6.4, 15.5, 42.4, 4.4, 0.8, 36, 1.4], [49.8, 45.4, 6.6, 15.5, 45, 4.2, 1.4, 36, 1.4], [51.2, 52, 8, 20, 51.4, 4.8, 5, 38, 1.2], [52.6, 58, 6.6, 24, 58.6, 3.6, 6, 38, 1.1], [53.6, 63.6, 4.6, 20, 63.6, 2.3, 6, 36, 1.2], [54.6, 63, 4.4, 20, 63.4, 2.2, 6, 36, 1.2],
    [55.6, 57, 5.4, 25, 56, 2.6, 6, 38, 1], [56.6, 36, 5.6, 25, 34, 2.6, 6, 38, 1], [57.6, 21, 5, 23, 20, 2, 6, 36, 1.1], [58.4, 18.6, 5.2, 24, 18.4, 2.3, 5, 36, 1.1], [59.1, 12, 13.2, 55, 10.2, 13.4, 0, 36, 0.9], [60, 11, 14, 59, 9.4, 14.2, 0, 36, 0.9],
  ] },
].map(s => ({ from: s.from, path: track(s.keys) }))

export async function init({ width, height }) {
  const { renderer, scene, cam, photograph, letters } = await studio(width, height)
  const model = group(scene), kitchen = group(scene)
  const lights = LIGHT.map((_, i) => t => light(i, t))
  const move = table(model, crude, lights), boil = pot(kitchen)
  const hero = drop(model, ink.crude, { gloss: 0.1 })
  const five = floors.map((f, i) => drop(model, ink[f.id], { brows: !i, gloss: i ? 0.2 : 0.12 }))
  const small = LIGHT.map(([k]) => drop(model, ink[k]))
  const tanker = group(model, 0, 0.07, ROAD)
  lorry(tanker, blue, 'NÄSTE')
  const ride = car(group(model, 0, 0.07, ROAD), 0xc23b2a), own = drop(ride.g, ink.petrol)
  // (the hose at the pump, the smoke of a car that has run dry, and the splash when the drop goes into the water)
  const hose = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[PUMP + 0.6, 2, 5], [PUMP + 1.4, 1, 5.8], [PUMP + 2.2, 0.5, 6.6], [PUMP + 1.8, 1.05, 7.72]].map(p => new T.Vector3(...p))), 50, 0.09, 10), paint(0x2c2a2b))
  hose.castShadow = true
  model.add(hose)
  const cough = swarm(model, cotton, paint(0xa79f92, { rough: 1 }), 24), splash = swarm(model, new T.SphereGeometry(1, 12, 8), paint(0x9cc6e6, { rough: 0.1, coat: 1 }), 40)
  const steam = swarm(model, cotton, paint(0xfffdf6, { rough: 1 }), 30)
  const rnd = random(99), dice = Array.from({ length: 40 }, () => [rnd() * 6.3, rnd(), rnd()])
  const from = new T.Vector3(), to = new T.Vector3()

  function pose(t) {
    // the crude one: up through the hatch, a look at the visitor and one at the pipe, and away
    const look = t < 6.2 ? [0.9 * sin(t * 2.6), 0.3] : t < 7 ? [0, 0] : t < 8.4 ? [0, 0.1] : t < 9.4 ? [1, 0.9] : [1, 0]
    const crouch = t > 9.1 && t < 9.5 ? 1 - 0.3 * sin(((t - 9.1) / 0.4) * PI) : t > 6.75 && t < 7 ? 1 - 0.25 * sin(((t - 6.75) / 0.25) * PI) : t > 7.6 && t < 8 ? 1 - 0.28 * sin(((t - 7.6) / 0.4) * PI) : 1
    const heat = ramp(t, 19.4, 23.6)
    hero.pose(t, {
      p: crude(t).map((v, i) => v + heat * 0.045 * sin(t * (61 + i * 13))), v: speedOf(crude, t), r: t > 24 || t < 4 ? 0 : (1 - 0.75 * ramp(t, 23.5, 23.95)) * (t < 10 ? 1.02 : mix(1.02, 0.56, ramp(t, 9.7, 10.1))) * (t > 12.3 && t < 17.2 ? mix(1, 1.55, ramp(t, 12.4, 12.9) * (1 - ramp(t, 16.8, 17.2))) : 1),
      look: t > 12.4 && t < 17 ? [sin(t * 2), cos(t * 3) * 0.6] : t > 18 ? [0.6, -0.7 + 0.5 * sin(t * 5)] : look, squash: crouch * (1 + 0.05 * sin(t * 5)), heat, lie: t < 10 ? 0.35 : 1, scared: ramp(t, 18.6, 19.4) + (t > 9.6 && t < 12 ? 1 : 0), roll: t > 12.4 && t < 17 ? 0.2 * sin(t * 3.4) : 0,
    })
    floors.forEach((f, i) => {
      const where = i ? q => part(i, q) : thick, rest = t - f.at, land = rest > 0 && rest < 0.5 ? 1 - 0.35 * sin((rest / 0.5) * PI) * (1 - rest) : 1
      const pool = f.id === 'gas' ? 0 : 0.42 * ramp(t, f.at - 0.2, f.at + 4), floats = i ? 1 : t < 40.9 ? 1 : 0
      const p = where(t), on = t >= 27 && t < (i ? 41.8 : 45), late = !i && t > 40.9, wobble = !i && t > 44 ? (t - 44) : 0
      if (rest > 0) p[1] += pool * 0.55 * floats + (late ? 0 : 0.05 * sin(t * 4 + i))
      five[i].pose(t, {
        p: wobble ? p.map((v, j) => v + 0.05 * wobble * sin(t * (53 + j * 9))) : p, v: speedOf(where, t), r: !on ? 0 : i ? 0.6 : late ? mix(0.86, t < 43.4 ? 0.74 : 1.2, ramp(t, 40.9, 41.3)) : 0.86,
        look: late ? [t > 43.8 ? sin(t * 11) : 1, t > 43.8 ? 0.2 : -0.2] : rest > 0 ? (t > 37 ? [0, 0] : [min(1, rest), 0.1]) : [0, 0.8], squash: (t > 43.8 && !i ? 1 - 0.4 * max(0, 1 - (t - 43.8) * 3) : 1) * land, scared: late ? ramp(t, 42.8, 43.6) : 0, lie: rest > 0 && !late ? 0 : 1,
      })
    })
    small.forEach((s, i) => {
      const w = lights[i], end = lightAway(i)
      s.pose(t, { p: w(t), v: speedOf(w, t), r: t < 45 || t > end + 0.1 ? 0 : mix(LIGHT[i][1], 0.42, ramp(t, 46, 46.6)) * 1.12, look: [t < 46 ? 0 : 1, 0.1], scared: t < 45.8 ? 1 : 0 })
    })
    // the lorry drives when all are in; the car comes back along the whole model and runs dry before the tower
    tanker.position.x = haul(t)[0]
    tanker.position.y = 0.07 + (t > 50.6 && t < 52 ? 0.04 * abs(sin(t * 19)) : 0)
    for (const w of tanker.userData.wheels ?? []) w.rotation.z = -haul(t)[0] / 0.5
    const x = drive(t)[0], still = t > 57 ? ramp(t, 57.9, 58.2) : 0, sick = t > 57 ? (1 - still) : 0
    ride.g.position.x = x
    ride.g.rotation.y = PI
    ride.body.position.y = (t > 53.4 && t < 57 ? 0.02 * sin(t * 41) : 0) + sick * 0.09 * abs(sin(t * 12))
    ride.body.rotation.z = -sick * 0.045 * sin(t * 12) + (t > 54.5 && t < 55.6 ? 0.05 * sin((t - 54.5) * 2.85) : 0)
    for (const w of ride.wheels) w.rotation.z = (x - PUMP) / 0.42
    // (its last drop looks out through the roof)
    const peep = ramp(t, 54.2, 54.5)
    own.pose(t, { p: [0, 1.75 + 0.28 * peep, 0], r: t > 53.4 ? 0.52 * peep * (1 - ramp(t, 57.3, 58.1)) : 0, yaw: PI, look: [t < 57 ? 0.9 : 0, t > 57 ? -0.8 : 0], scared: t > 57 ? 1 : 0, lie: 0 })
    hose.visible = t < 54.5
    dice.slice(0, 24).forEach(([a, k, s], i) => { const f = (t - 57.05 - floorTo(k * 3) * 0.32) / 1.3; cough.set(i, x + 2.2 + max(0, f) * (0.7 + s), 0.6 + max(0, f) * (1.1 + k * 1.4), ROAD + cos(a) * 0.4 * (1 + f), f > 0 && f < 1 ? 0.36 * sin(f * PI) * (0.6 + s) : 0) })
    // (the crude one goes up in vapour at the end of the furnace)
    const gone = ramp(t, 23.1, 24), last = crude(Math.min(t, 24))
    dice.slice(0, 30).forEach(([a, k, s], i) => steam.set(i, last[0] + cos(a) * k * (0.5 + 1.3 * gone), last[1] + (s - 0.5) * 0.7, last[2] + 0.12 + sin(a) * 0.35, t < 24.05 && gone > k * 0.6 ? 0.42 * gone * (0.5 + s) : 0, a))
    dice.forEach(([a, k, s], i) => { const f = t - 12.62; splash.set(i, -17.8 + cos(a) * (0.5 + k) * f * 2.2, WASH.y + 0.4 + (3 + s * 2) * f - 7 * f * f, 0.8 + sin(a) * (0.4 + k * 0.6) * f * 1.6, f > 0 && f < 0.75 ? 0.05 + s * 0.09 : 0) })
  }

  const at = new T.Vector3(), put = p => { at.set(...p).project(cam); return [(at.x + 1) * 640, (1 - at.y) * 360] }
  function write(c, t) {
    let any = false
    const cap = lines.find(([a, b]) => t >= a && t < b)
    c.textBaseline = 'middle'
    // the labels in the tower
    if (t > 29.6 && t < 41.1) for (const f of floors) {
      const k = ramp(t, f.at, f.at + 0.35) * (1 - ramp(t, 40.7, 41.1))
      if (k <= 0) continue
      const up = f.id === 'gas' ? 2 : 2.4, a = put([TOWER.x + 2.9, f.y + up, 1]), wide = ramp(t, 37.2, 38.4), b = [mix(a[0] + 96, a[0] + 150, wide), a[1]]
      if (a[1] < 30 || a[1] > (cap ? 585 : 680)) continue
      any = true
      c.globalAlpha = k
      c.strokeStyle = '#4a2f20'; c.lineWidth = 2.5; c.lineCap = 'round'
      c.beginPath(); c.moveTo(...a); c.lineTo(mix(a[0], b[0], k), b[1]); c.stroke()
      c.fillStyle = '#4a2f20'; c.beginPath(); c.arc(...a, 5, 0, 7); c.fill()
      const big = mix(38, 30, wide), small = mix(27, 23, wide)
      c.font = `600 ${big}px Rubik`; const w = max(c.measureText(f.name).width, (c.font = `600 ${small}px Rubik`, c.measureText(f.temp).width)) + 50, h = big + small + 26
      slab(c, b[0], b[1] - h / 2, w, h, '#fbf3df')
      c.fillStyle = hex(ink[f.id]); c.fillRect(b[0] + 10, b[1] - h / 2 + 10, 9, h - 20)
      c.textAlign = 'left'; c.fillStyle = '#4a2f20'; c.font = `600 ${big}px Rubik`; c.fillText(f.name, b[0] + 30, b[1] - small * 0.5)
      c.fillStyle = '#b8472a'; c.font = `600 ${small}px Rubik`; c.fillText(f.temp, b[0] + 30, b[1] + big * 0.56)
    }
    // the thermometer by the furnace
    const hot = ramp(t, 18.8, 19.3) * (1 - ramp(t, 23.6, 23.95))
    if (hot > 0) {
      any = true
      const deg = Math.round(mix(120, 350, ramp(t, 19.2, 22.8))), x = 1112 + 160 * (1 - hot), h = 300 * clamp(deg / 400)
      slab(c, x - 50, 110, 150, 450, '#fbf3df')
      c.strokeStyle = '#4a2f20'; c.lineWidth = 3; c.fillStyle = '#fffdf6'
      c.beginPath(); c.roundRect(x - 13, 130, 26, 330, 13); c.fill(); c.stroke()
      c.fillStyle = '#c8391f'; c.beginPath(); c.arc(x, 470, 25, 0, 7); c.fill(); c.stroke(); c.fillRect(x - 7, 455 - h, 14, h)
      c.fillStyle = '#4a2f20'; c.textAlign = 'left'; c.font = '600 19px Rubik'
      for (const d of [0, 100, 200, 300, 400]) { const y = 455 - (300 * d) / 400; c.fillRect(x + 17, y - 1, 10, 2.5); c.fillText(d + '°', x + 33, y) }
      c.textAlign = 'center'; c.font = '600 32px Rubik'; c.fillStyle = '#c8391f'; c.fillText(deg + '°', x + 25, 530)
    }
    if (t > title[0] && t < title[1]) {
      any = true
      const k = min(ramp(t, title[0], title[0] + 0.4), 1 - ramp(t, title[1] - 0.4, title[1]))
      c.globalAlpha = k; c.textAlign = 'center'; c.fillStyle = '#4a2f20'
      c.font = '66px "Alfa Slab One"'; c.fillText(title[2], 640, 118 - 16 * (1 - k))
      c.font = '600 34px Rubik'; c.fillStyle = '#b8472a'; c.fillText(title[3], 640, 184 - 16 * (1 - k))
    }
    if (t > finis[0]) {
      any = true
      c.globalAlpha = ramp(t, finis[0], finis[0] + 0.25); c.textAlign = 'center'; c.fillStyle = '#4a2f20'
      c.font = '120px "Alfa Slab One"'; c.fillText(finis[1], 262, 190)
    }
    if (cap) {
      any = true
      c.globalAlpha = min(1, (t - cap[0]) / 0.18, (cap[1] - t) / 0.18); c.textAlign = 'center'
      c.font = '600 42px Rubik'
      const w = c.measureText(cap[2]).width + 64
      slab(c, 640 - w / 2, 616, w, 70, '#fbf3df')
      c.fillStyle = '#4a2f20'; c.fillText(cap[2], 640, 653)
    }
    return any
  }

  return {
    renderer, cam, audio: soundtrack,
    frame(t) {
      const inPot = t >= cuts.pot && t < cuts.tower
      model.visible = !inPot
      kitchen.visible = inPot
      if (inPot) boil(t)
      else { move(t); pose(t) }
      const [ex, ey, ez, tx, ty, tz, fov, iris] = shots.findLast(s => t >= s.from).path(t)
      cam.position.copy(from.set(ex, ey, ez))
      cam.fov = fov
      cam.updateProjectionMatrix()
      cam.lookAt(to.set(tx, ty, tz))
      cam.updateMatrixWorld()
      const fade = min(ramp(t, 0, 0.5), 1 - ramp(t, 59.75, 60))
      renderer.setRenderTarget(null)
      photograph(scene, cam, t, { focus: from.distanceTo(to), iris: iris * 0.05, light: fade })
      if (fade > 0.3) letters(c => write(c, t))
    },
  }
}
const floorTo = Math.floor
const hex = n => '#' + n.toString(16).padStart(6, '0')
function slab(c, x, y, w, h, color) {
  const a = c.globalAlpha
  c.fillStyle = 'rgba(58,34,18,.28)'; c.beginPath(); c.roundRect(x + 3, y + 5, w, h, 14); c.fill()
  c.globalAlpha = a; c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, 14); c.fill()
}

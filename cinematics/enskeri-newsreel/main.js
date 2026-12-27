// The newsreel, shot by shot: the sets are posed from the film's clock, the lettering goes over them, and the lot through
// the old projector (wear.js), which shows twenty pictures a second and holds each of them.
import { group, box, cyl, round, white, dark, red, steel } from '../arkivet-lib/model.js'
import { actor, drums } from '../arkivet-lib/actors.js'
import { sea, port, chart } from '../arkivet-lib/voyage.js'
import { sign, tanker } from '../arkivet-lib/fabrication.js'
import { ease, mix, shoot } from '../arkivet-lib/reel.js'
import { clamp, random } from '../arkivet-lib/print.js'
import { dinner, sauna, seabed, warehouse } from './sets.js'
import { drum, label, reach, skulls } from './props.js'
import { projector, STEP } from './wear.js'
import { lettering } from './lettering.js'
import { soundtrack } from './sound.js'
import { beat, rings, cues, cuts, duration } from './plan.js'
import { hull, deck, berth, crossing, navigation } from './shipping.js'
import config from './film.js'

const TICK = beat(1) - beat(0)
// how long a drum falls from the rail to the water, so that it hits it on the beat
const FALL = 1.5
export async function init(size) {
  const app = await shoot(size, config, { lines: [] }, build, { audio: soundtrack, shadows: true, env: true })
  if (size.plan?.model) return app
  const { renderer } = app,
    letters = lettering(renderer),
    project = projector(renderer, size.width, size.height),
    starts = Object.values(cuts),
    BLANK = new Set(['leader', 'title', 'card', 'end'])
  let last = -1
  return {
    ...app,
    frame(time) {
      const n = Math.floor(time * STEP + 1e-4)
      if (n === last) return
      last = n
      const t = n / STEP + 1e-6,
        name = Object.keys(cuts).findLast(k => t >= cuts[k])
      if (BLANK.has(name)) {
        renderer.setRenderTarget(null)
        renderer.clear()
      } else app.frame(t)
      letters(t)
      const reel = t >= cuts.dawn && t < cuts.sauna,
        since = n - Math.ceil(starts.findLast(a => t >= a) * STEP - 1e-4),
        next = starts.find(a => a > t) ?? duration
      project(n, {
        // the colour comes up like a lamp being turned on
        colour: reel ? ease((t - cuts.dawn) / 1.2) : 0,
        jump: since === 0 && n ? 1 : since === 1 ? -0.35 : 0,
        cue: [cuts.board, cuts.card, cuts.sauna].includes(next) && next - t < 0.3 ? 1 : 0,
      })
    },
  }
}

function build(stage) {
  const quay = stage(),
    ocean = stage(),
    table = stage(),
    deep = stage(),
    hot = stage(),
    bridge = stage(),
    store = stage()

  // ---------- Sköldvik ----------
  const { wave, ship, pier, buoy } = port(quay)
  buoy.visible = false
  hull(ship)
  sign(ship, 'ENSKERI', 57, 8.3, 15.75, 15, 3, 0, null, '#f2f0e8')
  drums(ship, 13, 11.56, 6.51, 640, 57, 0.634)
  const rollers = Array.from({ length: 6 }, (_, i) => {
    const g = group(pier, 0, 2.76, 2.35 + (i % 2) * 0.5),
      man = actor(g, -0.98, 0, i, i % 3 ? 'plant' : 'mask', Math.PI / 2),
      lying = group(g, 0, 0.31),
      spin = group(lying)
    // on its side, the lid towards us
    spin.rotation.x = Math.PI / 2
    const turn = group(spin)
    drum(turn, 0, -0.43, 0)
    const lid = label(turn, 0, false)
    lid.visible = false
    man.g.rotation.x = 0
    return { g, man, turn, i }
  })
  // the man with the labels, on a corner of the quay with the ship's side behind him
  const corner = group(pier, 60, 2.76, 2.6),
    clerk = actor(corner, -0.6, -0.12, 0, 'mask', 0.62),
    bench = box(corner, 0x6a4a2c, 0, 0.2, 0, 0.8, 0.4, 0.8),
    hero = drum(corner, 0, 0.4, 0),
    smile = label(corner, 0.4 + 0.46, true),
    mate = actor(corner, 1.02, -0.5, 1, 'mask', -0.5)
  void bench
  berth(pier, corner)
  smile.scale.setScalar(1.03)
  const waiting = []
  for (let i = 0; i < 5; i++) for (let k = 0; k < 2; k++) waiting.push(drum(corner, 1.9 + i * 0.68, 0, -0.5 + k * 0.7))

  // ---------- the board, the government, Lager 5 ----------
  const eat = dinner(table),
    sweat = sauna(hot),
    hall = warehouse(store)

  // ---------- Africa ----------
  const swell = sea(ocean),
    away = tanker(ocean)
  hull(away)
  deck(away)
  const fly = crossing(ocean)
  const cargo = drums(away, 13, 11.56, 6.9, 380, 38, 0.665)
  skulls(away, Array.from({ length: 38 }, (_, i) => [13 + i * 0.665, 12.02, 6.9 + 9 * 0.665]))
  const men = Array.from({ length: 7 }, (_, i) => actor(away, 16 + i * 3, 14.18, i, 'mask'))
  men.forEach(m => (m.g.position.y = 11.54))
  const rnd = random(400)
  const falls = men.map((_, i) => {
    const splash = group(ocean, 16 + 3 * i, 0, 18.3),
      foam = group(ocean, 16 + 3 * i, 0.06, 18.3)
    for (let j = 0; j < 150; j++) {
      const a = rnd() * 2 * Math.PI,
        r = 0.1 + 0.95 * rnd(),
        h = 3.4 * (1.05 - r * 0.8) * rnd() ** 0.7
      round(splash, j % 3 ? white : 0xbfdde6, Math.cos(a) * r, h, Math.sin(a) * r, 0.16, 0.16 + 0.24 * rnd(), 0.16)
    }
    for (let j = 0; j < 26; j++) round(foam, white, Math.cos(j * 2.4) * (0.6 + (j % 3) * 0.3), 0, Math.sin(j * 2.4) * (0.6 + (j % 3) * 0.3), 0.3, 0.05, 0.16)
    const drop = drum(away)
    drop.scale.setScalar(1.25)
    return { splash, foam, drop }
  })
  const dolphins = Array.from({ length: 4 }, () => {
    const d = group(ocean)
    round(d, steel, 0, 0, 0, 2.2, 0.58, 0.54)
    round(d, 0xbfd1d6, 0.16, -0.14, 0, 1.65, 0.36, 0.48)
    round(d, steel, 1, -0.04, 0, 0.67, 0.155, 0.16)
    round(d, dark, 0.72, 0.045, 0.18, 0.05)
    round(d, steel, -1, 0, 0, 0.48, 0.12, 0.89)
    round(d, steel, -0.2, 0.3, 0, 0.4, 0.36, 0.08)
    return d
  })
  const under = seabed(deep)

  // ---------- the chart ----------
  const route = chart(bridge, false),
    toy = group(bridge)
  navigation(bridge, toy)
  toy.scale.setScalar(0.87)
  box(toy, 0x1c2a33, 0, 0.035, 0.03, 0.36, 0.07, 0.07)
  box(toy, red, 0, 0.004, 0.03, 0.34, 0.014, 0.072)
  box(toy, white, -0.12, 0.11, 0.03, 0.08, 0.09, 0.06)
  cyl(toy, 0xd97a2c, -0.15, 0.175, 0.03, 0.016, 0.06)
  for (let i = 0; i < 6; i++) cyl(toy, 0x9c4929, -0.05 + i * 0.038, 0.09, 0.03, 0.016, 0.045)

  return ({ view, name, t, p, u }) => {
    const day = { light: 0.8, haze: 0.004, shadowCenter: [57, 4, 23], shadowRange: 13 },
      dusk = { light: 0.9, gold: 0.95, shadowCenter: name === 'dawn' ? [99, 5, 13] : [24, 10, 14], shadowRange: 23 }
    switch (name) {
      case 'quay': {
        wave(t)
        corner.visible = false
        rollers.forEach(({ g, man, turn, i }) => {
          g.visible = true
          g.position.x = 42 + i * 3.1 + u * 3.1
          turn.rotation.y = -(g.position.x / 0.31)
          man.walk(t * 13 + i * 2)
          man.g.position.y = 0.03 * Math.abs(Math.sin(t * 13 + i * 2))
          // bent over what he pushes
          man.g.rotation.set(0.42, Math.PI / 2, 0, 'YXZ')
          for (const [k, s] of [-1, 1].entries()) reach(man.arms[k], s * 0.17, 0.78 + 0.05 * Math.sin(t * 13 + k * 3), 0.62)
          man.head.rotation.x = -0.35
        })
        return view(quay, [57.6 - 1.2 * p, 4.6, 34.4], [57.2 - 0.6 * p, 4.85, 15], 42, day)
      }
      case 'label': {
        wave(t)
        corner.visible = true
        rollers.forEach(r => (r.g.visible = false))
        const k = clamp((t - cues.slap + 0.35) / 0.35),
          s = k * k,
          on = t >= cues.slap
        // the label: held up for us to see, and then on the drum
        const show = [-0.32, 1.42, 0.42],
          at = [0, 0.86, 0],
          hand = mix(show, at, s)
        smile.position.set(...hand)
        smile.rotation.set(0, 0.35 * (1 - s) * Math.sin(t * 5), 0)
        // (in the clerk's own frame, turned by its yaw; on the label's front)
        const wx = hand[0] - 0.12 - clerk.g.position.x,
          wz = hand[2] + 0.31 - clerk.g.position.z,
          a = clerk.g.rotation.y
        const pat = on ? 0.05 * Math.max(0, Math.sin((t - cues.slap) * 11)) * (t < cues.slap + 0.9 ? 1 : 0) : 0
        const off = on ? ease((t - cues.slap - 0.95) * 4) : 0,
          to = [wx * Math.cos(a) - wz * Math.sin(a), hand[1] - 0.12, wx * Math.sin(a) + wz * Math.cos(a) + pat]
        reach(clerk.arms[1], ...mix(to, [0.3, 0.74, 0.16], off))
        reach(clerk.arms[0], -0.27, 0.72, 0.1)
        clerk.head.rotation.set(0.12 + 0.2 * s, 0.25 - 0.5 * (on ? ease((t - cues.slap - 0.5) * 3) : 0), 0)
        // the mate shakes his head, looks, and gives a thumb's worth of a nod
        mate.head.rotation.set(on ? 0.22 * Math.sin((t - cues.slap) * 9) : 0.1, on ? 0 : -0.35 + 0.1 * Math.sin(t * 3), 0)
        reach(mate.arms[1], 0.26, 0.72, 0.12)
        reach(mate.arms[0], -0.2, on ? 1.18 : 0.72, on ? 0.45 : 0.12)
        hero.position.y = 0.4 - (on ? 0.012 * Math.exp(-(t - cues.slap) * 9) : 0)
        return view(quay, [60.25 - 0.12 * p, 4.45, 27.7 - 0.35 * p], [60.12, 3.68, 24.5], 39, day)
      }
      case 'board': {
        eat(t, rings.some(([start, end]) => t >= start && t < end), ease((t - cues.toast) / 0.7))
        const near = t < cues.toast
        return view(table, near ? [0.5 - 0.35 * p, 1.62, 2.35] : [0, 1.55, 3.9 - 0.5 * p], near ? [0, 1.18, -0.4] : [0, 1.38, -0.6], near ? 42 : 40, { light: 0.4, shadowRange: 4 })
      }
      case 'dawn':
      case 'line':
      case 'masks': {
        swell(t)
        fly(t - cuts.dawn)
        const k = (t - cuts.line) / TICK
        men.forEach((m, i) => {
          // each has every seventh beat
          const { splash, foam, drop } = falls[i],
            age = (((k - i) % 7) + 7) % 7,
            turn = Math.floor((k - i) / 7),
            to = (7 - age) * TICK,
            live = t >= cuts.line - FALL && turn >= -1 && (turn >= 0 || k - i > -7)
          // before the hit: over the rail and down
          const f = FALL - to
          drop.visible = live && f > -1.1
          if (drop.visible) {
            const fall = Math.max(0, f)
            drop.position.set(16 + i * 3, 11.55 + (f < 0 ? 0.55 * ease(1 + f / 1.1) : 0.55 - (12.4 / FALL ** 2) * fall * fall), 14.95 + (f < 0 ? 0.35 * ease(1 + f / 1.1) : 0.35 + 2 * fall))
            drop.rotation.set(f < 0 ? 0.5 * ease(1 + f / 1.1) : 0.5 + fall * 2.6, 0.2 * i, 0)
          }
          const hit = age * TICK,
            wet = turn >= 0 && t >= cuts.line
          splash.visible = wet && hit < 0.85
          splash.scale.set(1.1 + hit * 1.2, Math.max(0.001, Math.sin((hit / 0.85) * Math.PI)) * 1.7, 1.1 + hit * 1.2)
          foam.visible = wet && hit < 2.4
          foam.scale.set(1 + hit, Math.max(0.01, 1 - hit / 2.4), 1 + hit)
          // the whole line sways to it; whoever has the drum heaves
          const push = clamp(1 - Math.abs(f + 0.1) * 1.4),
            sway = Math.sin(k * Math.PI)
          m.g.rotation.z = 0.09 * sway
          m.g.position.z = 14.18 + 0.16 * push
          m.head.rotation.set(0.1 + 0.25 * push, 0.35 * Math.sin((k * Math.PI) / 2), 0.12 * sway)
          for (const [j, s] of [-1, 1].entries()) reach(m.arms[j], s * 0.2, 0.98 + 0.32 * push, 0.36 + 0.24 * push)
        })
        cargo.count(380)
        dolphins.forEach((d, i) => {
          const a = t * 3 + i * 1.6
          d.position.set(98 + i * 3 + 1.8 * (t - cuts.dawn), Math.sin(a) * 1.27 - 0.3, 19 + i * 1.76)
          d.rotation.set(0, 0, Math.cos(a) * 0.64)
        })
        if (name === 'dawn') return view(ocean, [119, 2.6, 41], [103 + 1.5 * u, 3.4, 15], 46, dusk)
        if (name === 'line') return view(ocean, [40 - 11 * p, 4.6, 36 - 1.5 * p], [25.5 - 1.5 * p, 6.1, 15], 45, dusk)
        return view(ocean, [23.6 + 1.2 * p, 13.1, 18.4], [21.4 + 0.6 * p, 12.65, 14.1], 40, dusk)
      }
      case 'fish': {
        const k = (t - cuts.fish) / TICK,
          { star, school, falling, bubbles, weeds } = under
        // a drum lands on each beat: the first beside the fish, the others behind it
        const land = [[0.95, -1.05, 0.1], [-2.7, -2.4, 0.5], [2.6, -2.2, 1.4], [-1.2, -4.2, 0.2], [1.2, -3.8, 1.5], [3.9, -4.8, 0.3], [-3.6, -4.8, 1.4], [0, -6, 0.1], [-5, -6, 1.2]]
        under.reef.time.value = t
        falling.forEach((d, i) => {
          const [x, z, tip] = land[i],
            s = (k - i) * TICK,
            h = Math.max(0, -s) * 3.4
          under.reef.impact(i, x, z, s)
          d.visible = h < 7
          const settle = s > 0 ? Math.exp(-s * 5) * Math.abs(Math.sin(s * 14)) : 0
          d.position.set(x + 0.12 * Math.sin(h * 2), h + 0.12 * settle + (tip > 1 && s > 0 ? 0.27 * ease(s * 3) : 0), z)
          d.rotation.set(s > 0 ? (tip > 1 ? tip * ease(s * 3) : 0.1 * settle) : 0.35 * Math.sin(h * 2 + i), i ? 0.5 * i : -0.25, s > 0 ? 0.08 * settle : 0.25 * Math.sin(h * 1.7), 'YXZ')
        })
        weeds.forEach((w, i) => (w.rotation.z = 0.16 * Math.sin(t * 1.4 + i)))
        // it swims in, reads the label, looks at us, and has a mask on
        const come = ease(u / 1.25),
          look = ease((u - 1.55) / 0.35),
          m = clamp((t - cues.mask + 0.4) / 0.4),
          nod = t > cues.mask ? Math.exp(-(t - cues.mask) * 4) * Math.sin((t - cues.mask) * 16) : 0
        star.swim(t)
        star.g.position.set(-3.1 + 2.85 * come, 0.82 + 0.05 * Math.sin(t * 2.4), 0.15)
        star.g.rotation.set(0, -0.12 - 1.12 * look, 0.12 * nod - 0.13 * come * (1 - look), 'YXZ')
        star.gear.visible = t > cues.mask - 0.4
        star.gear.position.set(0.36 + 0.75 * (1 - m * m), 0.015 - 0.9 * (1 - m * m), 0)
        star.gear.rotation.z = -1.2 * (1 - m)
        school.forEach((f, i) => {
          const s = t - cues.school + 0.5 - i * 0.12
          f.g.visible = s > 0
          f.swim(t * 1.3 + i)
          f.g.position.set(-4.8 + s * 2.7, 1.35 + 0.42 * ((i % 3) - 0.6) + 0.07 * Math.sin(t * 4 + i), -1.3 - (i % 2) * 0.55)
        })
        bubbles.forEach(b => {
          const [a, c, d] = b.userData.s,
            y = (c * 6 + t * (0.7 + a)) % 6,
            by = land[Math.floor(d * 5)]
          b.position.set(by[0] + (a - 0.5) * 0.9 + 0.08 * Math.sin(t * 5 + a * 9), y, by[1] + (c - 0.5) * 0.6)
          b.scale.setScalar(0.6 + a)
        })
        return view(deep, [0.25 - 0.1 * p, 1.05, 3.35 - 0.3 * p], [0.15, 0.95, -0.4], 42, { light: 0.72, sunDir: [0.52, 1, 0.23], fillSky: 0x98f3ff, shadowRange: 7, sky: false, haze: 0.045, fogColor: 0x1d6f7c })
      }
      case 'sauna': {
        const hiss = t - cues.steam,
          mine = clamp((t - cues.mine) / 1.5)
        sweat(t, hiss, clamp((t - cues.vote) / 0.8), mine)
        return view(hot, [0.5 - 0.7 * p, 1.75, 4.5 - 0.75 * p], [0.02 - 0.2 * p, 1.42, -0.9], 42, { light: 0.27, envIntensity: 0.09, shadowRange: 5, sky: false, haze: 0.012, fogColor: 0xc9b79c, exposure: 0.8 })
      }
      case 'turn': {
        const out = 0.66,
          stop = 0.75,
          k = t - cuts.turn,
          back = ease((k - stop) / 2.3),
          q = 0.05 + (out - 0.05) * (k < stop ? ease(0.75 + k / 3) : 1 - back)
        route(q)
        const [x, y] = route.at(q)
        // Keep the full width of the miniature clear of the chart as it pivots.
        const yaw = Math.PI * (1 - ease((k - 0.45) / 0.5))
        toy.position.set(x, y, 0.115 + 0.115 * Math.sin(yaw) + 0.01 * Math.sin(t * 9))
        // it spins round once on the spot before it goes home
        toy.rotation.set(0, yaw, 0.07 * Math.sin(t * 8))
        const eye = mix([-0.62, -0.2, 2.0], [0.55, 0.5, 2.1], ease((k - 0.9) / 2.1))
        return view(bridge, eye, [eye[0] + 0.02, eye[1] - 0.06, 0], 47)
      }
      case 'store': {
        const s = clamp((t - cuts.store - 0.55) / (cues.slam - cuts.store - 0.55)),
          k = s ** 1.5
        hall.leaves.forEach((l, i) => (l.position.x = (i ? 1 : -1) * (5.3 - 3.5 * k)))
        hall.men.forEach((m, i) => {
          m.g.position.x = (i ? 1 : -1) * (3.6 - 2.5 * k)
          m.g.rotation.y = i ? -1.1 : 1.1
          m.walk(t * 11 * (s < 1 ? 1 : 0))
        })
        const dark_ = t >= cues.slam ? 0.03 : 2 - 1.3 * k
        return view(store, [0, 2.0, 0.6 - 0.7 * p], [0, 2.75, -14], 38, { light: 0.35, envIntensity: 0.08, shadowCenter: [0, 3, -14], sky: false, haze: 0.006, fogColor: 0x3a3a38, exposure: dark_ })
      }
    }
  }
}

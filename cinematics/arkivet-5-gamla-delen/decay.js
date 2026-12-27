// The disused southern units, bund and ruins. Rebase refineryplan.js and oilforest.js on the centre of Pumphus 3.
import { group, box, bar, cyl, round, steel, dark } from '../arkivet-lib/model.js'
import { fabricate, rng } from '../arkivet-lib/fabrication.js'
import { PAINT as C } from '../arkivet-lib/oilkit.js'
import { tank, unit } from '../arkivet-lib/oilunits.js'
import { site } from '../arkivet-lib/site.js'
import { forest } from './forest.js'
import { bridge } from './pipebridge.js'
import { pumphus } from './pumphus.js'
import { patina } from './patina.js'
import { random } from '../arkivet-lib/print.js'
import { ease } from '../arkivet-lib/reel.js'
import { duration, impact } from './plan.js'

const local = ([x, z]) => [x - site.pump[0], z - site.pump[1]]
const tanks = Array.from({ length: 6 }, (_, i) => ({
  x: -44 + i * 21.6, z: -46.4, r: 7.2, h: [15.82, 14.90, 13.98, 16.74][i % 4] * .8,
}))

function plant(g, coat) {
  // The six small cone roofs share bund 10. Run the same unit seeds and quarter turns as oilplan.js.
  for (const [i, { x, z, r, h }] of tanks.entries()) {
    coat(fabricate(group(g, x, .05, z), s => tank(s, { r, h, a0: 1.2 + ((33 + i) % 4) * .5 }), { night: false }))
  }
  for (const [kind, x, z, seed, old] of [
    ['sulfur', -14, -107.6, 190, true], ['frame', 53.2, -107.6, 207, true],
    ['fcc', 120.4, -107.6, 224, false], ['reformer', 53.2, -179.6, 156, false],
    ['frame', -14, -179.6, 139, false], ['hydro', 120.4, -179.6, 173, false],
  ]) {
    const structure = fabricate(group(g, x, 0, z), s => unit(s, kind, {
      L: 57.6, D: 43.2, rnd: rng(seed * 31 + 7), reach: 36, ok: () => true, old,
    }), { night: !old, fine: old })
    if (z > -150) structure.rotation.y = Math.PI
    if (old) coat(structure)
  }
  for (const side of [-1, 1]) {
    box(g, 0x88847b, 10 + side * 67.2, .54, -46.4, .45, 1.1, 26.4)
    box(g, 0x88847b, 10, .54, -46.4 + side * 13.2, 134.4, 1.1, .45)
  }
  for (let i = 0; i < 3; i++) {
    fabricate(group(g, 96.16 + 23.04 * i, .05, -45.44), s =>
      tank(s, { r: 8.16, h: 14.231 - i * .784, a0: 1.2 + ((39 + i) % 4) * .5 }), { fine: false })
  }
  // Mesh perimeter, floodlights and the concrete pads under the pipe runs.
  for (let x = -126; x < 122; x += 3.2) {
    bar(g, steel, [x, 0, 21], [x, 2.45, 21], .044)
    for (let j = 0; j < 8; j++) bar(g, dark, [x + j * .4, 0, 21], [x + j * .4, 2.1, 21], .012)
  }
  for (let i = 0; i < 9; i++) bar(g, dark, [-126, .12 + i * .28, 21], [122, .12 + i * .28, 21], .012)
  for (const x of [-61, -22, 18, 59]) {
    const z = -16.8
    box(g, 0x88867c, x, .36, z, 1.08, .72, 1.08)
    cyl(g, steel, x, 5, z, .102, 10)
    bar(g, dark, [x - 1.12, 9.86, z], [x + 1.12, 9.86, z], .077)
    for (const side of [-.8, .8]) {
      box(g, dark, x + side, 10, z, .75, .52, .26).rotation.x = .55
      box(g, 0xd5d4bd, x + side, 9.94, z + .13, .68, .47, .03).rotation.x = .55
    }
  }
  // Workshops on the far side of the main avenue, from refineryplan.js BUILDINGS.
  for (const [x, z, w, d, h] of [[-107.6, -215.6, 36, 28.8, 16.8], [-107.6, -167.6, 36, 28.8, 16.8],
    [-107.6, -119.6, 33.6, 24, 14.4], [-105.2, -74, 28.8, 19.2, 10.8]]) {
    box(g, 0xa59c90, x, h / 2, z, w, h, d)
    box(g, steel, x, h, z, w + 1, .58, d + 1)
    box(g, 0x424e56, x, h * .72, z + d / 2, w * .94, 1.8, .12)
    for (let j = -2; j <= 2; j++) {
      box(g, 0x4c565c, x + j * 5, 2.64, z + d / 2, 4.1, 5.3, .15)
      box(g, dark, x + j * 5, h + .63, z - 3, 2, 1.2, 2)
    }
  }
  const header = group(g, 0, 0, -37)
  coat(fabricate(header, s => {
    for (let j = 0; j < 3; j++) {
      const y = .68 + .52 * j
      s.pipe([[-57, y, 0], [75, y, 0]], .19, [C.green, C.alu, C.red][j])
      for (let x = -56; x < 75; x += 6) s.flange(x, y, 0, .19, C.dark, 'x')
    }
    for (const { x } of tanks) {
      s.pipe([[x-8.3, .81, -9.4], [x-8.3, .81, 0]], .19, C.green)
      s.valve(x-8.3, .81, -1.3, .24, C.red, 'z')
    }
  }))
  for (let x = -55; x < 75; x += 4) box(g, dark, x, .91, -36.73, .19, 1.82, .18)
}

// The hollow shell is open at both ends after the head tears off. Its six collars are seven metres apart.
function still(g, coat) {
  const [x, z] = local(site.column)
  const shell = coat(fabricate(group(g, x, 0, z), s => {
    s.lathe(0, 0, 0, [[2.3, 0], [2.3, 42], [2.18, 42], [2.18, 0], [2.3, 0]], C.alu, { sharp: true, seg: 40 })
    for (let y = 4; y < 42; y += 7) {
      s.lathe(0, y, 0, [[2.3, -.14], [2.44, -.14], [2.44, .14], [2.3, .14]], C.steel, { sharp: true, seg: 40 })
      for (let i = 0; i < 28; i++) {
        const a = i * Math.PI / 14
        s.cyl(2.37 * Math.cos(a), y + .14, 2.37 * Math.sin(a), .04, .06, C.dark)
      }
    }
    for (const y of [9, 24]) s.lathe(-1, y, -1.9, [[.5, .6], [.5, -.7], [.7, -.7], [.7, -.85], [0, -.85]], C.steel, { axis: 'z', sharp: true })
  }))
  // Drain and return pipes wrap the still. The thinner fittings shear away on impact.
  const feed = coat(fabricate(group(shell), s => {
    for (const [j, y] of [5, 12, 19, 26, 33, 40].entries()) {
      const dx = (j - 2.5) * .36
      s.pipe([[dx, y, 2.12], [dx, y, 3.3], [dx, .3, 3.3]], .113, j % 2 ? C.steel : C.alu)
      for (let h = 2; h < y; h += 4) s.flange(dx, h, 3.3, .113, C.dark, 'y')
      s.gallery(0, 0, 2.29, 3.07, y - 1.1, { seg: 30 })
    }
  }, { night: false }))
  // Foundation bolts, valves and the inlet turn towards the pipe bridge.
  cyl(g, 0x736d63, x, .18, z, 3.28, .36)
  const inlet = coat(fabricate(group(g, x, 0, z), s => {
    for (let j = 0; j < 3; j++) {
      const dx = -2.94 - j * .56
      s.pipe([[0, .85 + j * .66, 0], [dx, .85 + j * .66, 0], [dx, .85 + j * .66, -33], [dx, -.2, -33]], .21, C.green)
      for (let k = -1; k > -33; k -= 4) s.flange(dx, .85 + j * .66, k, .21, C.steel, 'z')
      s.valve(dx, .85 + j * .66, -3, .27, C.red, 'z')
    }
    for (let j = 0; j < 32; j++) {
      const a = j * Math.PI / 16
      s.cyl(2.62 * Math.cos(a), .37, 2.62 * Math.sin(a), .065, .18, C.dark)
    }
  }))
  const crown = coat(fabricate(group(shell, 0, 42, 0), s => {
    s.lathe(0, 0, 0, [[2.3, 0], [2.1, .68], [1.32, 1.19], [0, 1.42]], C.alu, { seg: 32 })
    s.gallery(0, 0, 2.28, 3.26, -.8, { seg: 32 })
  }, { night: false }))
  const ladder = coat(fabricate(group(shell), s => s.ladder(0, 2.8, 0, -1, 0, 41.2), { night: false }))
  const rnd = random(348)
  const dust = Array.from({ length: 56 }, (_, i) => {
    const cloud = group(g, x + 7 + .62 * i, 0, z)
    for (let k = 0; k < 5; k++) round(cloud, k % 2 ? 0x746052 : 0x937759,
      rnd() * 2 - 1, rnd(), rnd() * 2 - 1, 1.3, 1.1, 1.5)
    return { cloud, side: i % 2 ? -1 : 1, speed: .55 + rnd() }
  })
  return t => {
    const fall = Math.max(0, Math.min(1, (t - impact + 2.45) / 2.45))
    const after = Math.max(0, t - impact)
    shell.rotation.z = -(fall ** 2) * Math.PI / 2 + Math.abs(Math.sin(after * 9)) * .042 * Math.exp(-after * 4)
    shell.position.y = fall * 2.3 - .55 * ease(after / .62)
    crown.rotation.x = ease(after / .62) * 1.24
    crown.position.set(1.7 * ease(after / .68), 42 + 2 * ease(after / .69), -2 * ease(after / .9))
    ladder.position.x = 2.4 * ease(after / .4)
    inlet.scale.y = 1 - .7 * ease(after / .33)
    feed.position.x = 1.92 * ease(after / .42)
    feed.scale.x = 1 - .89 * ease(after / .52)
    feed.scale.z = 1 - .27 * ease(after / .52)
    for (const { cloud, side, speed } of dust) {
      const dt = after * speed
      cloud.visible = dt > 0 && dt < 1.45
      if (!cloud.visible) continue
      cloud.position.y = .4 + 3.8 * dt
      cloud.position.z = z + side * (1.7 + 4 * dt)
      cloud.scale.setScalar(1.65 * ease(dt / .27) * (1 - ease((dt - .27) / 1.18)))
    }
  }
}

function siding(g, coat) {
  coat(fabricate(group(g), s => {
    for (const side of [-.76, .76]) s.bar(-129, .16, side-2, -86, .16, side-2, .08, C.steel, { h: .15 })
    for (const [i, v] of site.wagons.entries()) {
      const [x, z] = local(v)
      s.box(x, 1, z, 11, .35, 2.5, C.dark)
      for (const e of [-3.7, -2, 2, 3.7]) for (const q of [-.76, .76])
        s.lathe(x+e, .67, z+q, [[0, -.07], [.46, -.07], [.46, .07], [0, .07]], C.dark, { axis: 'z', seg: 14, sharp: true })
      if (i < 2) {
        s.vessel(x, 2.75, z, 1.4, 10.6, C.cream)
        s.cyl(x, 4.05, z, .5, .5, C.steel)
        for (const dx of [.9, 1.4]) s.bar(x+dx, 1.2, z+1.5, x+dx, 4.6, z+1.2, .05, C.steel)
        for (let k = 0; k < 11; k++) s.bar(x+.9, 1.35+k*.3, z+1.49-k*.027, x+1.4, 1.35+k*.3, z+1.49-k*.027, .04, C.steel)
        s.sign('NESTE', x-2.6, 2.9, z+1.42, 3, .8, 0, { bg: null, fg: '#b9b09a' })
      } else {
        for (const side of [-1, 1]) s.box(x, 1.35, z+side*1.2, 10.6, 1.3, .1, C.steel)
        s.box(x-5.25, 1.35, z, .1, 1.3, 2.4, C.steel)
      }
    }
    const [x, z] = local(site.lorry)
    s.at(x, 0, z, 1, () => {
      s.box(0, .35, 0, 9.4, .3, 1.1, C.dark)
      s.box(3.6, .5, 0, 2.1, 1.1, 2.3, C.blue)
      s.box(3.1, 1.6, 0, 1.2, 1, 2.2, C.blue)
      s.box(3.73, 1.7, 0, .04, .7, 1.9, C.black)
      s.vessel(-1.6, 1.75, 0, 1.12, 6.4, C.cream)
      for (const q of [-1, 1]) for (const e of [3.6, -1.6, -3])
        s.lathe(e, .43, q*1.05, [[0, -.16], [.5, -.16], [.5, .16], [0, .16]], C.black, { axis: 'z', seg: 12, sharp: true })
    })
  }))
  for (let x = -129; x < -86; x += 1.1) box(g, 0x53392b, x, .06, -2, .27, .15, 2.6)
}

export function years(g) {
  const { coat, update } = patina()
  plant(g, coat)
  siding(g, coat)
  const fall = still(g, coat), collapse = pumphus(g, coat)
  const grow = forest(g, tanks), lean = bridge(g)
  const [bx, bz] = local(site.basin), water = group(g, bx, 0, bz), reeds = group(g)
  for (const side of [-1, 1]) {
    box(g, steel, bx + side * 8.5, .45, bz, .5, 1, 13)
    box(g, steel, bx, .45, bz + side * 6.5, 17.5, 1, .5)
  }
  box(water, 0x264944, 0, .31, 0, 16.65, .25, 12.7)
  bar(g, dark, [bx - 13, .82, bz - 2], [bx - 7, .82, bz - 2], .42)
  bar(g, dark, [bx - 7, .82, bz - 2], [bx - 7, .3, bz - 2], .42)
  const rnd = random(707)
  for (let j = 0; j < 280; j++) {
    const a = j * 2.4, e = .7 + rnd() * .28, h = rnd() * 1.6 + .6
    cyl(reeds, j % 3 ? 0x657134 : 0x938337, bx + 8 * Math.sin(a) * e, h / 2 + .6, bz + 6 * Math.cos(a) * e, .06, h)
  }
  box(g, 0x526044, 0, -.55, -66, 1700, 1, 1400)
  return t => {
    const age = ease(t / (duration - 1.5))
    const storm = ease((t - impact + 4) / 2) * (1 - ease((t - impact - .64) / 2.5))
    const cycle = Math.sin(t * 1.17)
    const winter = ease((t - 4) / 3) * (1 - ease((t - 21) / 4)) * ease((Math.cos((t - 18) * 1.19) - .32) / .64)
    update(age, winter)
    collapse(t)
    lean(age)
    grow(age, winter, ease((Math.cos((t - 17) * 1.19) - .32) / .67), t - impact)
    fall(t)
    reeds.scale.y = .01 + ease((t - 6) / 15)
    water.position.y = .35 * age
    return {
      shadowCenter: [-20, 10, -31], shadowRange: 86,
      sunDir: [.68 * Math.sin(t * .49), .72 + .26 * cycle, .71],
      warmth: .35 * (1 - winter) * (1 - storm),
      sleet: storm > .46, light: (.85 + .15 * cycle) * (1 - storm * .84),
      gold: (.24 - .21 * cycle) * (1 - storm),
      haze: .0029 + storm * .004,
      exposure: 1 + 1.62 * Math.exp(-Math.abs(t - impact + .4) * 16),
    }
  }
}

// Pumphus 3 in the same footprint and orientation as oilforest.js. The roof folds in, leaving the two machines.
import { group, box, bar, cyl, steel, dark } from '../arkivet-lib/model.js'
import { fabricate, sign } from '../arkivet-lib/fabrication.js'
import { PAINT } from '../arkivet-lib/oilkit.js'
import { random } from '../arkivet-lib/print.js'
import { ease } from '../arkivet-lib/reel.js'
import { when } from './build.js'
import { cuts } from './plan.js'

export function pumphus(g, coat) {
  const rnd = random(431), shell = when(group(g), 2.4, 4.7), roof = [], losses = []
  const wall = (x, z, angle, length, gaps) => {
    const run = group(shell, x, 0, z)
    run.rotation.y = angle
    for (let j = 0; j < length; j += 1.25) {
      const centre = j + .625
      const gap = gaps.find(([at]) => Math.abs(at - centre) < 1)
      const top = 3 + rnd() * 1.16
      const chip = group(run, centre, top, 0)
      losses.push(chip)
      box(chip, 0x844633, 0, (4.2 - top) / 2, 0, 1.25, 4.2 - top, .38)
      const base = gap ? 2.5 : 0
      if (gap?.[1] === 'window') box(run, 0x864531, centre, .55, 0, 1.25, 1.1, .38)
      box(run, rnd() < .5 ? 0x854633 : 0x8f4b35, centre, (top + base) / 2, 0, 1.25, top - base, .38)
      if (gap) box(run, 0x958578, centre, 2.55, 0, 1.25, .14, .45)
    }
  }
  wall(-7.5, -5, 0, 15, [[3.8, 'door'], [10, 'window']])
  wall(-7.5, 5, 0, 15, [[3, 'window'], [7.5, 'window'], [12, 'window']])
  wall(-7.5, -5, -Math.PI / 2, 10, [[5, 'window']])
  wall(7.5, -5, -Math.PI / 2, 10, [[6, 'door']])
  sign(shell, 'PUMPHUS 3', -3.7, 2.89, -5.21, 2.6, .5, Math.PI, '#5d5a4a')
  coat(fabricate(when(group(g), 2.2, 4), s => {
    for (const x of [-3.6, 1.2]) {
      s.box(x, 0, 1.4, 2.8, .4, 1.4, PAINT.conc)
      s.vessel(x, 1, 1.4, .55, 2.3, PAINT.blue)
      s.pipe([[x+1, 1.5, 1.4], [x+1, 3.1, 1.4], [x+1, 3.1, 5.6], [x+1, -.2, 5.6]], .16, PAINT.steel)
    }
  }))
  cyl(g, 0x244671, 5, .42, 2.4, .32, .82)
  for (let j = 0; j < 12; j++) {
    const panel = when(group(g, -7.15 + j * 1.3, 4.26, 0), 4.8 + j * .07, 5.4 + j * .07)
    for (let i = -2; i <= 2; i++) box(panel, i % 2 ? dark : steel, i * .26, 0, 0, .26, i % 2 ? .18 : .23, 10.6)
    bar(panel, 0x653f26, [0, -.2, -5], [0, -.2, 5], .11)
    roof.push(panel)
  }
  // (the roof goes some seconds after the doors have been shut for good)
  const gone = cuts.forfall + 3.7
  return t => {
    roof.forEach((panel, i) => {
      const sag = ease((t - gone - Math.abs(i - 6) * .17) / .86)
      panel.position.y = 4.26 - sag * (3.95 + .38 * Math.sin(i * 3))
      panel.rotation.set(.16 * sag * Math.sin(i), .28 * sag * Math.cos(i), sag * Math.sin(i * 2.4))
    })
    losses.forEach((chip, i) => { chip.scale.y = Math.max(.001, 1 - ease((t - gone - .6 - (i % 9) * .4) / 3)) })
  }
}

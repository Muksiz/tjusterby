// Tidsresan: Sköldvik's refinery from the first felled spruce until today, in under a minute. The old yard is seen three times from
// the same place, and between them everything the player has walked past is built.
import { batch, group } from '../arkivet-lib/model.js'
import { ease, mix, shoot } from '../arkivet-lib/reel.js'
import { clock, frost, raise } from './build.js'
import { cranes } from './cranes.js'
import { season, years } from './decay.js'
import { land, YARD } from './land.js'
import * as plan from './plan.js'
import { refinery } from './refinery.js'
import { sound } from './sound.js'
import config from './film.js'

export const init = size => shoot(size, config, plan, build, { shadows: true, env: true, audio: sound })

const yard = { eye: [-125, 57.4, 484], to: [-93, 13, 403], fov: 49 }
// Each shot's camera: from, to (eye and target) and its lens; wide: how much ground its shadows cover, round at
const SHOTS = {
  skog: { from: yard, to: yard, wide: 92, at: [-102, 10, 391] },
  hamn: { from: { eye: [496, 30, -66], to: [398, -8, 10] }, to: { eye: [474, 22, -84], to: [384, -2, 6] }, fov: 54, wide: 170, at: [350, 0, -30] },
  torn: { from: { eye: [44, 34, -14], to: [-96, 14, -190] }, to: { eye: [30, 66, -52], to: [-104, 24, -230] }, fov: 52, wide: 210, at: [-80, 10, -200] },
  cisterner: { from: { eye: [318, 74, -66], to: [150, 6, -240] }, to: { eye: [270, 92, -40], to: [130, 0, -250] }, fov: 48, wide: 200, at: [150, 5, -240] },
  slitage: { from: yard, to: yard, wide: 92, at: [-102, 10, 391] },
  lager: { from: { eye: [172, 30, -84], to: [258, 10, -14] }, to: { eye: [186, 42, -100], to: [258, 12, -18] }, fov: 50, wide: 100, at: [245, 8, 0] },
  kontroll: { from: { eye: [-272, 38, -84], to: [-176, 8, 60] }, to: { eye: [-268, 74, -58], to: [-128, 2, 136] }, fov: 54, wide: 230, at: [-110, 8, 190] },
  forfall: { from: yard, to: yard, wide: 92, at: [-102, 10, 391] },
  idag: { from: { eye: [-125, 57.4, 484], to: [-93, 13, 403] }, to: { eye: [-212, 168, 610], to: [-8, 2, 150] }, fov: 49, wide: 330, at: [0, 0, 150] },
}

function build(stage) {
  const all = stage(), old = group(all, YARD.x, YARD.y, YARD.z)
  const age = years(old), works = refinery(all), lifting = cranes(all), ground = land(all, works)
  batch(all)
  raise(old)
  for (const o of all.children) if (o !== old && !o.userData.own && !o.geometry?.attributes.born) raise(o)
  return ({ t, p, name, view }) => {
    clock.value = t
    const shot = SHOTS[name], k = name === 'idag' ? ease(p / .92) : p, { winter, fall } = season(t)
    frost.value = winter
    const old = age(t)
    const at = key => mix(shot.from[key], shot.to[key], k)
    // Days go over the site: the sun swings from east to west, lower in winter
    const sweep = Math.sin(t * .62 + .6), last = name === 'idag' ? ease(p / .75) : 0
    const dt = t - plan.impact
    const storm = ease((dt + 4.2) / 2.6) * (1 - ease((dt - .7) / 1.9))
    const light = (.9 + .1 * Math.cos(t * 1.24)) * (1 - storm * .82) * (1 - .52 * last)
    const dusk = Math.max(.85 * last, storm * .5)
    ground(t, { age: old, winter, fall })
    works.update(t, { dusk, light })
    lifting(t)
    const sun = [-.7 * sweep - .25, .62 - .1 * winter - .34 * last, .62]
    // A small jolt through the tripod, followed by a damped shudder. The date stays still.
    const target = at('to'), shake = dt > 0 && dt < 1 ? Math.exp(-6 * dt) : 0
    target[1] += shake * (.82 * Math.sin(37 * dt) + .27 * Math.sin(72 * dt))
    target[0] += shake * .33 * Math.sin(46 * dt)
    view(all, at('eye'), target, shot.fov ?? shot.from.fov, {
      roll: shake * .004 * Math.sin(25 * dt),
      sunDir: name === 'idag' ? [-.86, .55 - .33 * last, .3] : sun,
      shadowCenter: shot.at, shadowRange: shot.wide, sunDistance: Math.max(75, shot.wide * 1.7),
      warmth: .35 * (1 - winter) * (1 - storm), light, gold: (.16 + .1 * sweep) * (1 - storm) * (1 - last) + .78 * last,
      sleet: storm > .46, haze: (name === 'idag' ? .0007 : .0011) + storm * .004,
      exposure: 1 + 1.62 * Math.exp(-Math.abs(dt + .4) * 16),
    })
  }
}

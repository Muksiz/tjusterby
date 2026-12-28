// The first mission's final film. The ritual frames the haulier's career and the journalist's file.
import * as T from 'three'
import { ease, mix, shoot } from '../arkivet-lib/reel.js'
import { actor } from '../arkivet-lib/actors.js'
import { group, batch } from '../arkivet-lib/model.js'
import { robeMesh, glovedHand } from './cult.js'
import { buildHall, redBook } from './hall.js'
import { buildAbyss, greatDrop } from './abyss.js'
import { career } from './career.js'
import { evidence, photographs } from './evidence.js'
import { audio } from './sound.js'
import * as plan from './plan.js'
import config from './film.js'

const models = { robe: () => robeMesh(), leader: () => robeMesh({ leader: true }), book: redBook }
export async function init(size) {
  const photos = await photographs()
  return shoot(size, config, plan, stage => build(stage, photos, size.height), { shadows: true, env: true, envMode: 'dark', audio, models })
}

function build(stage, photos, height) {
  const careerShot = career(stage), records = evidence(stage, photos)
  const black = stage(), sanctum = stage(), hall = buildHall(sanctum)
  const hollow = stage(), abyss = buildAbyss(hollow, height), eye = greatDrop(hollow)
  // The hollow has its own baked lighting.
  batch(hollow)
  hollow.traverse(o => { o.userData.noShadow = true })
  const circle = group(sanctum)
  const leader = robeMesh({ leader: true })
  leader.position.set(0, .36, 6.4)
  leader.rotation.y = Math.PI
  circle.add(leader)
  for (let i = 1; i < 8; i++) {
    const a = i * Math.PI / 4
    const robe = robeMesh()
    robe.position.set(Math.sin(a) * 3.2, 0, 4.1 + Math.cos(a) * 2.4)
    robe.rotation.y = Math.PI + a
    circle.add(robe)
  }
  const driver = actor(circle, 0, 4.88, 1)
  const desk = stage(), book = redBook(), hand = glovedHand()
  desk.add(book, hand)
  const table = new T.Mesh(new T.BoxGeometry(3, .1, 2), new T.MeshStandardMaterial({ color: 0x50221b }))
  table.position.y = -.051
  desk.add(table)
  const nib = new T.Vector3(-.105, 0, 0).applyEuler(hand.userData.pen.rotation).add(hand.userData.pen.position)
  const dark = { sky: false, light: .06, sunIntensity: .42, fillIntensity: .62, fogColor: 0x090b12,
    haze: .0018, warmth: .52, envIntensity: .34, exposure: 1.22 }
  return shot => {
    const { name, t, p, view, u } = shot
    if (t >= plan.cuts.promise) return view(black, [0, 0, 1], [0, 0, 0], 40, dark)
    if (name === 'hood' || name === 'chosen') {
      const close = name === 'hood'
      driver.g.visible = !close
      driver.head.rotation.x = -.18 + .19 * ease((p - .38) * 4) - .19 * ease((p - .64) * 4)
      leader.userData.hood.rotation.x = .2 * ease(p)
      hall.update({ t, lean: .8, power: close ? 1.8 - p : 1 })
      return close
        ? view(sanctum, [0, 1.6 + .39 * p, 4.05 + 2.04 * ease(p)], [0, 1.99, 6.4], 42, dark)
        : view(sanctum, mix([-3, 1.45, 2.68], [-2.58, 1.17, 3.22], p), [0, 1.08, 5.46], 50, dark)
    }
    if (name === 'chambers' || name === 'abyss' || name === 'upsidedown' || name === 'eye') {
      abyss.update({ t, breath: 1 })
      eye(name === 'eye', ease((p - .14) * 3), .075 * (1 - ease((p - .47) * 6)), t)
      const light = { ...dark, haze: .0056, fogColor: 0x1d3853, fillIntensity: .88, sunIntensity: .88,
        sunDir: [.48, .17, -.85], fillSky: 0x9ebdff, fillGround: 0x638cca, warmth: .21, envIntensity: .34, exposure: 1.08 }
      if (name === 'chambers') return view(hollow, mix([-32, 24, 5], [-49, 13, 70], p), [-58, 12, 96], 53, light)
      if (name === 'eye') return view(hollow, [0, 18, 5 + ease(p) * 12.6], [0, 20 - 2.4 * p, 32], 43, { ...light, exposure: .7, focus: 1 / (22 - ease(p) * 12.6), iris: 25 })
      if (name === 'abyss') return view(hollow, mix([-64, -12, -68], [12, -8, -24], p), [0, 3, 65], 56, light)
      return view(hollow, mix([26, 12, 17], [-3.8, 18, 29], p), mix([1, 16, 53], [-4, 22, 48], p), 49, light)
    }
    if (name === 'file' || name === 'sign') {
      const writing = name === 'sign'
      const q = writing ? ease((u - 1) / 2.25) : 0
      book.userData.setState({ writeProgress: q })
      hand.visible = writing
      const lift = 1 - ease(u) + ease((u - 3.25) / .95)
      hand.position.copy(book.userData.tip).sub(nib)
      hand.position.x += lift * .3
      hand.position.y += lift * .06
      const x = .124
      const z = writing ? .023 : -.022 + .038 * p
      const height = writing ? .219 : .309
      return view(desk, [x, height, z + .046], [x, .02, z], 42, { sky: false, gold: .25, roll: -.035, shadowRange: .41 })
    }
    if (name === 'network' || name === 'surveillance' || t >= plan.cuts.home) return records(shot)
    return careerShot(shot)
  }
}

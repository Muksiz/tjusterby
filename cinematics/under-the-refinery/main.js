// The first mission's final film. The ritual frames the haulier's career and the journalist's file.
import * as T from 'three'
import { ease, mix, shoot } from '../arkivet-lib/reel.js'
import { actor } from '../arkivet-lib/actors.js'
import { group } from '../arkivet-lib/model.js'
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
  return shoot(size, config, plan, stage => build(stage, photos), { env: true, envMode: 'dark', audio, models })
}

function build(stage, photos) {
  const careerShot = career(stage), records = evidence(stage, photos)
  const black = stage(), sanctum = stage(), hall = buildHall(sanctum)
  const hollow = stage(), abyss = buildAbyss(hollow), eye = greatDrop(hollow)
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
  driver.g.position.y = -.48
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
      driver.head.rotation.x = .55 * ease(p * 2)
      leader.userData.hood.rotation.x = .2 * ease(p)
      hall.update({ t, lean: .8, power: close ? 1.8 - p : 1 })
      return close
        ? view(sanctum, [0, 1.6 + .39 * p, 4.3 + 1.92 * ease(p)], [0, 1.99, 6.4], 42, dark)
        : view(sanctum, mix([-2, 1.6, 2.8], [-1.6, 1.24, 3.55], p), [0, 1.15, 5.56], 50, dark)
    }
    if (name === 'chambers' || name === 'abyss' || name === 'upsidedown' || name === 'eye') {
      abyss.update({ t, breath: 1 })
      eye(name === 'eye', ease((p - .14) * 3), .075 * (1 - ease((p - .47) * 6)))
      if (name === 'chambers') return view(hollow, mix([-8, 24, 6], [-47, 14, 71], p), [-58, 12, 96], 53, dark)
      if (name === 'eye') return view(hollow, [0, 18, 19 + ease(p) * 13], [0, 20 - 2.4 * p, 42], 43, dark)
      if (name === 'abyss') return view(hollow, mix([0, 3.2, 11.4], [-6.2, 11.8, 27.5], p), [0, 19.5, 56], 54, dark)
      return view(hollow, mix([14.5, 16.8, 28], [-1.2, 20.2, 32.5], p), [0, 23.4, 48.5], 48, dark)
    }
    if (name === 'register' || name === 'file' || name === 'sign') {
      const writing = name === 'sign', list = name === 'register'
      const q = writing ? ease((u - 1) / 2.25) : 0
      book.userData.setState({ writeProgress: q })
      hand.visible = writing
      const lift = 1 - ease(u) + ease((u - 3.25) / .95)
      hand.position.set(.051 + q * .105 + lift * .3, .022 + lift * .06, .03 + .005 * Math.sin(t * 34)).sub(nib)
      const x = list ? -.118 : .124
      const z = list ? -.048 + p * .082 : writing ? .023 : -.041 + .064 * p
      const height = list ? .31 : writing ? .206 : .26
      return view(desk, [x, height, z + .046], [x, .02, z], 42, { sky: false, gold: .25, roll: -.035 })
    }
    if (name === 'network' || name === 'surveillance' || t >= plan.cuts.home) return records(shot)
    return careerShot(shot)
  }
}

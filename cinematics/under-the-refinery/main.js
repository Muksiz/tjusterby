// The first mission's final film. The ritual frames the simhall builder's career and the journalist's file.
import * as T from 'three'
import { ease, mix, shoot } from '../arkivet-lib/reel.js'
import { batch } from '../arkivet-lib/model.js'
import { robeMesh, glovedHand } from './cult.js'
import { redBook } from './book.js'
import { buildAbyss, greatDrop } from './abyss.js'
import { career } from './career.js'
import { evidence, photographs } from './evidence.js'
import { location } from './location.js'
import { audio } from './sound.js'
import * as plan from './plan.js'
import config from './film.js'

const models = { robe: () => robeMesh(), book: redBook }
export async function init(size) {
  const photos = await photographs()
  const spans = Object.fromEntries(Object.entries(config.shots).map(([name, [a, b]]) => [name, b - a]))
  const place = size.plan?.model ? null : await location(size, spans)
  return shoot(size, config, plan, stage => build(stage, photos, size.height), { shadows: true, env: true, envMode: 'dark', audio, models, location: place })
}

function build(stage, photos, height) {
  const careerShot = career(stage), records = evidence(stage, photos)
  const black = stage()
  const hollow = stage(), abyss = buildAbyss(hollow, height), eye = greatDrop(hollow)
  // The hollow has its own baked lighting.
  batch(hollow)
  hollow.traverse(o => { o.userData.noShadow = true })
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
    if (name === 'plants' || name === 'abyss' || name === 'upsidedown' || name === 'eye') {
      abyss.update({ t, breath: 1 })
      eye(name === 'eye', ease((p - .14) * 3), .075 * (1 - ease((p - .47) * 6)), t)
      const light = { ...dark, haze: .0021, fogColor: 0x1b1438, fillIntensity: .88, sunIntensity: .88,
        sunDir: [.48, .17, -.85], fillSky: 0x9ebdff, fillGround: 0x638cca, warmth: .21, envIntensity: .34, exposure: 1.08 }
      if (name === 'plants') return view(hollow, mix([-32, 24, 5], [-49, 13, 70], p), [-58, 12, 96], 53, light)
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

// The committee's photographs and its illuminated map of influence, for main.js.
import * as T from 'three'
import { group, box, bar, round, lanterns } from '../arkivet-lib/model.js'
import { player } from '../trailer/art/players.js'
import { ease } from '../arkivet-lib/reel.js'

export async function photographs() {
  const loader = new T.TextureLoader()
  const photos = {}
  await Promise.all(['garden', 'future', 'depot', 'supra-e18', 'raffinaderi-topp'].map(async name => {
    const local = ['garden', 'future', 'depot'].includes(name)
    const map = await loader.loadAsync((local ? '/cinematics/under-the-refinery/' : '/entry/') + name + '.webp')
    map.colorSpace = T.SRGBColorSpace
    photos[name] = map
  }))
  return photos
}

export function evidence(stage, photos) {
  const board = stage(), prints = {}, paths = []
  for (const [name, map] of Object.entries(photos)) {
    const print = prints[name] = group(board)
    const photo = new T.Mesh(new T.PlaneGeometry(16, 9), new T.MeshBasicMaterial({ map }))
    print.add(photo)
    box(print, 0xfff1ce, 0, 0, -.07, 16.65, 9.7, .1)
  }
  box(board, 0x321f18, 0, 0, -.27, 38, 22, .1)
  const network = group(board, 0, 0, .1)
  const gold = new T.MeshBasicMaterial({ color: new T.Color(3, 1.4, .18) })
  // Borgå torg on the 16 × 9 city print, just east of the river.
  const market = new T.Vector3(.54, -.20, 0)
  for (let i = 0; i < 22; i++) {
    const x = Math.sin(i * 42) * 6.4, y = Math.cos(i * 15) * 3.4
    const path = new T.QuadraticBezierCurve3(new T.Vector3(x, y, 0), new T.Vector3(x * .4, y + 1, 1.6), market)
    const tube = new T.Mesh(new T.TubeGeometry(path, 40, .019, 6), gold)
    network.add(tube)
    lanterns(network, [[x, y, 0]], .26)
    paths.push(tube)
  }
  lanterns(network, [market.toArray()], 1.2)

  const fence = stage()
  box(fence, 0x524f30, 0, -.11, 0, 48, .2, 48)
  for (let i = -4; i <= 4; i++) {
    box(fence, 0x43332a, i * 2, 1.3, 0, .075, 2.6, .075)
    for (let j = 0; j < 15; j++) {
      if (!i && j < 12) continue
      for (const sign of [-1, 1]) bar(fence, 0x887e6b, [i * 2 + j * .13, 0, 0], [i * 2 + j * .13 + sign * .38, 2.42, 0], .01)
    }
  }
  for (const h of [2.4, 2.56]) box(fence, 0x524635, 0, h, 0, 19, .035, .035)
  for (let i = -15; i <= 15; i++) {
    const h = 3 + 1.4 * Math.sin(i * 35)
    round(fence, 0x25382d, i * 1.1, 0, 15 + Math.cos(i * 11), 3, h * 2, 4)
  }
  const reporter = player(fence, 0, 'summer', { glasses: true })
  return ({ view, name, p, u }) => {
    const file = name === 'surveillance'
    if (file && u >= 5.2) {
      const walk = u - 5.2, z = 1.95 - walk * 1.4
      reporter.pose(walk, {
        at: [.77, .97, z], turn: Math.PI, stride: Math.sin(walk * 7.7),
        lean: .1, yaw: -.78 * Math.sin(walk * 1.5), pitch: -.06,
      })
      // Track him from inside the fence, looking back through the gap.
      return view(fence, [1.38, 1.73, -3.8], [.77, 1.27, z], 31, { light: .49, gold: .5, sunDir: [.7, .45, -1], haze: .025, roll: -.06 })
    }
    const key = file ? u < 2.6 ? 'garden' : 'supra-e18'
      : name === 'future' ? u < 1.6 ? 'depot' : u < 3.4 ? 'future' : 'raffinaderi-topp'
      : name === 'network' ? 'future' : 'garden'
    for (const [id, print] of Object.entries(prints)) print.visible = key === id
    network.visible = name === 'network'
    if (network.visible) paths.forEach((tube, i) => tube.geometry.setDrawRange(0, 36 * Math.ceil(40 * ease((u - i * .12) / 2.4))))
    const z = file ? 15 - (u % 2.6) * .75 : 12.1 - p * 1.3
    view(board, [0, 0, z], [0, 0, 0], 40, { sky: false, roll: file ? key === 'garden' ? .062 : -.074 : 0 })
  }
}

// Eight captures of the actual December builds. Keep the horizon fixed across the three views on the same road.
import { T, bitmap, form, shot } from '../../trailer/art/workshop.js'
import { photo } from '../art.js'

const builds = [
  ['11de9c51', 6, 'Första versionen'],
  ['72185a69', 10, 'Kartan tar över'],
  ['c22660dc', 16, 'Tjusterby i närbild'],
  ['c22660dc-walk', 16, 'Till fots'],
  ['c22660dc-drive', 16, 'Bakom ratten'],
  ['e2317de9-cab', 16, 'Inifrån M5:an'],
  ['0925d1b9', 22, 'Hemma i Tjusterby'],
  ['419be752', 22, 'Borgå simhall'],
]

export async function historien(scene) {
  const panel = (map, x, y, z, w, h) => form(scene, new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }), x, y, z)
  const screens = await Promise.all(builds.map(async ([id, day, title], index) => {
    const page = await photo('/cinematics/trailer2-scenes/history/' + id + '.jpg')
    const label = bitmap(928, 116, g => {
      g.scale(2, 2)
      g.fillStyle = '#141421'
      g.fillRect(0, 0, 464, 58)
      g.fillStyle = '#86ebcd'
      g.fillRect(0, 0, 6, 58)
      g.font = '800 22px Rubik'
      g.fillText(day + ' DEC', 22, 32)
      g.fillStyle = '#fff8ee'
      g.font = '600 23px Rubik'
      g.fillText(title, 120, 32, 222)
      g.fillStyle = '#bcbcd2'
      g.font = '500 16px Inter'
      g.fillText(id.slice(0, 8), 362, 31)
      g.fillStyle = '#39394b'
      g.fillRect(6, 53, 458, 5)
      g.fillStyle = '#86ebcd'
      g.fillRect(6, 53, 458 * (index + 1) / builds.length, 5)
    })
    return { screen: panel(page, 0, 0, 0, 1280, 720), caption: panel(label, -370, -241, 1, 464, 58) }
  }))
  return (cam, u) => {
    const at = u * builds.length, current = Math.floor(at)
    screens.forEach(({ screen, caption }, i) => {
      screen.visible = caption.visible = current === i
      if (current !== i) return
      const road = i >= 3 && i <= 5
      const progress = road ? (at - 3) / 3 : at - i
      screen.scale.setScalar(1 + progress * (i === 0 ? .19 : .065))
    })
    cam.far = 1500
    shot(cam, [0, 0, 720], [0, 0, 0], 2 * Math.atan(.5) * 180 / Math.PI)
  }
}

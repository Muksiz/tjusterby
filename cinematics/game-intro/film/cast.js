// The trailer's driver, the mission cat and the prize ceremony, lit by reel.js.
import { batch } from '../../arkivet-lib/model.js'
import { T, shot, slab, mist, type } from '../../trailer/art/workshop.js'
import { playerDrive } from '../../trailer/reels/googol.js'
import { ceremony } from '../../under-the-refinery/career.js'
import { createCat } from '../../../src/assets/oil/cat.js'
import { bufGeometry } from '../../../src/assets/oil/geometry.js'
import { contact } from './shadow.js'

export function player(scene, { key }) {
  scene.background.setHex(0xa6cde9)
  scene.fog = new T.FogExp2(0xffe6cc, .003)
  key.color.setHex(0xffe2bc)
  slab(scene, 0x889353, 0, -.16, 0, 500, .26, 500)
  const pass = playerDrive(scene)
  return (cam, id, u, t) => pass(cam, u, t)
}

export function winner(scene) {
  const award = ceremony(() => scene)
  batch(scene)
  return (cam, id, u) => award({
    name: 'award', p: u, t: 53.8 + 2.6 * u,
    view: (_hall, eye, target, fov) => shot(cam, eye, [0, target[1] - .44 * u, 0], fov - 21 * u),
  })
}

// The refinery stores sRGB paint and gloss together. The film needs linear RGB
// without the gloss byte, which WebGL would otherwise use as opacity.
function coat(parts) {
  const group = new T.Group()
  for (const part of parts) {
    if (!part.m) continue
    const geo = bufGeometry(part)
    const { col, nrm } = geo.attributes
    const rgb = new T.BufferAttribute(new Float32Array(col.count * 3), 3)
    const c = new T.Color()
    for (let i = 0; i < col.count; i++) {
      c.fromBufferAttribute(col, i).convertSRGBToLinear()
      rgb.setXYZ(i, c.r, c.g, c.b)
    }
    geo.setAttribute('color', rgb)
    geo.setAttribute('normal', nrm)
    group.add(new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide })))
  }
  return group
}

export function bensa(scene) {
  const cat = createCat(coat)
  scene.add(cat.root)
  slab(scene, 0x9e684b, 0, -.26, 0, .94, .52, .78)
  contact(scene, 0, .002, 0, .8, .52)
  type(scene, 'NÄSTE', 1.45, .45, -.94, .37, -2, '#fff', '#095d8f').rotation.y = .48
  for (let i = 0; i < 16; i++) {
    const x = (i - 8) * .44
    slab(scene, 0x455679, x, 0, -2.2, .08, 3, .1)
    mist(scene, i % 2 ? 0xff932d : 0x78cdff, x, .65 + Math.sin(i) * .1, -2, .6, .6, 1)
  }
  return (cam, id, u, t) => {
    cat.pose({ t, look: -.32 - .55 * T.MathUtils.smoothstep(u, .16, .64) })
    shot(cam, [.88 - .23 * u, .32, .78 - .33 * u], [.13 + .08 * u, .2, 0], 32)
  }
}

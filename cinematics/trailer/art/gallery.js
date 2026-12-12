import { T, node, form, finish, slab, oak, brass, shot } from './workshop.js'

export const pictures = ['buoy', 'perch', 'tower', 'winter', 'tractor']
const maps = {}
export function loadGallery() {
  const loader = new T.TextureLoader()
  return Promise.all(
    pictures.map(async (id) => {
      const map = await loader.loadAsync(new URL('./paintings/' + id + '.jpg', import.meta.url).href)
      map.colorSpace = T.SRGBColorSpace
      maps[id] = map
    }),
  )
}
export function picture(p, id, x, y, z, w) {
  const frame = node(p, x, y, z)
  const map = maps[id] ?? null
  slab(frame, oak, 0, 0, 0, w + 0.09, w / 1.5 + 0.09, 0.052)
  slab(frame, brass, 0, 0, 0.029, w + 0.022, w / 1.5 + 0.022, 0.009)
  form(
    frame,
    new T.PlaneGeometry(w, w / 1.5),
    finish(0xffffff, 0.81, 0, { map, bumpMap: map, bumpScale: 0.001 }),
    0,
    0,
    0.035,
  )
  return frame
}
export function insert(env, id) {
  if (!pictures.includes(id)) return
  const p = env.set('clear', 'none')
  picture(p, id, 0, 0, 0, 2)
  return (cam, u) => shot(cam, [-0.04 + 0.06 * u, 0, 1.54], [0, 0, 0], 39)
}

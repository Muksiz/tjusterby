import { T, node, form, finish, slab, oak, brass, shot } from './workshop.js'

// An id must not be the name of a set: these are matched first.
export const pictures = [
  'greenm5', 'silage', 'bluesupra', 'skoldvik', 'pendolino', 'datacentre', 'volvo745', 'bloodcruise', 'gupimast', 'tanker',
  'buoy', 'perch', 'tower', 'winter', 'tractor',
  'moose', 'rowboat', 'smokesauna', 'coffee', 'postboxes', 'cows', 'bay', 'bicycle', 'icefishing', 'redmoon',
  'riverhouses', 'cathedral', 'oldstreet', 'oldbridge', 'snowtown', 'lakeisland', 'haybarn', 'kitchen',
]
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
// The `i`th study as a texture cropped to `aspect`, for a picture of any shape on a wall.
export function study(i, aspect) {
  const map = maps[pictures[i % pictures.length]]?.clone()
  if (!map) return null
  const across = Math.min(1, aspect / 1.5),
    up = Math.min(1, 1.5 / aspect)
  map.repeat.set(across, up)
  map.offset.set((1 - across) / 2, (1 - up) / 2)
  return map
}
export function picture(p, id, x, y, z, w, { glow } = {}) {
  const frame = node(p, x, y, z)
  const map = maps[id] ?? null
  slab(frame, oak, 0, 0, 0, w + 0.09, w / 1.5 + 0.09, 0.052)
  slab(frame, brass, 0, 0, 0.029, w + 0.022, w / 1.5 + 0.022, 0.009)
  form(
    frame,
    new T.PlaneGeometry(w, w / 1.5),
    // on its own in a jump cut a painting is shown in its own colours, not as the room lights it
    glow ? new T.MeshBasicMaterial({ map, color: 0xd9d9d9 }) : finish(0xffffff, 0.81, 0, { map, bumpMap: map, bumpScale: 0.001 }),
    0,
    0,
    0.035,
  )
  return frame
}
export function insert(env, id) {
  if (!pictures.includes(id)) return
  const p = env.set('clear', 'none')
  picture(p, id, 0, 0, 0, 2, { glow: true })
  return (cam, u) => shot(cam, [-0.04 + 0.06 * u, 0, 1.54], [0, 0, 0], 39)
}

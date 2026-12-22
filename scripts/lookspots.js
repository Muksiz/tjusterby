// Where scripts/look.js can stand in the first-person places, by name: { name, x, z, y (near which floor), heading, pitch
// (degrees), what }. In their own metres, north -z, as the map. The simhall's are bathreview.js's views, and each room by
// its id and its name on the plan.
import { VIEWS } from './bathviews.js'
import { ROOMS } from '../src/world/bathplan.js'

const deg = 180 / Math.PI
const s = (name, x, z, heading, pitch = 0, y = 0) => ({ name, x, z, y, heading, pitch, what: 'spot' })
const views = Object.entries(VIEWS).map(([name, v]) => ({ name, x: v.x, z: v.z, y: v.y ?? 0, heading: (360 - (v.yaw ?? 0) * deg) % 360, pitch: (v.pitch ?? 0) * deg, room: v.room, what: 'view' }))
const rooms = Object.entries(ROOMS).flatMap(([id, r]) => {
  const v = views.find(v => v.room === id) ?? { x: (r.box[0] + r.box[1]) / 2, z: (r.box[2] + r.box[3]) / 2, y: r.y, heading: 0, pitch: 0 }
  return [...new Set([id, r.name])].map(name => ({ ...v, name, room: id, what: 'room' }))
})

export const SPOTS = {
  home: [
    s('door', -1.5, 4.35, 10, -3), s('living room', 3.8, 4.8, 325, -8), s('hammock', -2.6, 3, 140, -10), s('bed', .4, -2.2, 135, -15),
    s('painting', 2.4, -2.6, 0, 0), s('bathroom', -1.8, -2, 235, -15), s('sauna', -1.8, -4, 260, -15), s('back deck', 0, -7.6, 0, -5),
    s('garden', 0, -9.5, 340, -8), s('swing', 3, -10.5, 125, -5), s('greenhouse', -7.2, -13.2, 270, -8), s('back of the house', 0, -16, 180, 5),
    s('garage', 9.2, 8.4, 0, -5), s('front', -1.5, 9.2, 0, 3),
    s('loft', .4, 4.0, 200, -30, 3.16), s('catalogue', .7, -4.6, 60, -30), s('small pictures', 1.2, -3.4, 285, 0), s('jacuzzi', .2, -14.6, 0, -8),
  ],
  simhall: [...views, ...rooms],
}

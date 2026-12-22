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
  raffinaderi: [
    s('gate', -209, 11, 97, 5), s('control', -168, 40, 235, 14), s('spine', -89, -40, 0, 8), s('unit', -112, -200, 330, 12), s('rack', -89, -120, 0, -6, 16),
    s('furnace', -120, -330, 280, 5), s('control room', -183, 60, 75, -4, 9.35), s('control hall', -179, 70, 300, -3), s('relay room', -196.3, 62, 325, -3), s('night shift', -186, 70, 320, -5, 4.8), s('vans', -168, 60, 0, 0), s('workshop', -174, 262, 300, -4), s('fire station', -182, 306, 290, -4), s('store', 117, -37, 120, -4), s('forge', 158, -35, 160, -5), s('switchgear', -65, -30, 100, -4), s('north control', 1, -30, 140, -4), s('guard house', -202, -6.6, 80, -4), s('park', 26, 80, 60, 3), s('terminal', -40, 100, 330, 6), s('tanks', 60, -190, 40, 8),
    s('spheres', -120, 60, 90, 10), s('flare', -170, 380, 210, 25), s('old', -60, 284, 180, 8), s('old inside', -62.5, 330, 200, 6), s('jetty', 349, -45.3, 175, 4, -5), s('ship', 400, -3, 215, 12, -5), s('ship stern', 463.5, 75.7, 285, 5, -5),
    s('woods', 160, 30, 200, 5), s('trail', -146, 404, 95, 2), s('fallen column', -90, 431, 270, 2), s('pump house', -76, 426, 300, 4), s('lean-to', -12, 425, 170, 2), s('wagons', -178, 413, 250, 2),
    s('office', -178, 113, 265, 2), s('open plan', -176, 121, 300, -4, 4.8), s('drawing office', -196, 100, 140, -4, 9.4), s('conference room', -188, 104, 75, -3, 14), s('glass bridge', -186, 84, 180, 0, 4.8),
    s('canteen', -179, 152, 280, -2), s('kitchen', -190, 157, 300, -4), s('lecture hall', -189.6, 196, 180, -8, 6.6), s('stage', -189.6, 216, 0, 6, .7), s('laboratory', -195, 342, 180, -4), s('pilot plant', -181, 349, 60, 8),
    s('twins', -31, -238, 0, 10), s('skybridge', -131.3, -305, 0, -4, 21.7), s('stack top', 15.6, -346.6, 200, -12, 73.4), s('mid stack', 15.6, -293.7, 250, -8, 53.4),
  ],
}

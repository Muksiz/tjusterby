// Where scripts/look.js can stand in the first-person places, by name: { name, x, z, y (near which floor), heading, pitch
// (degrees), what }. In their own metres, north -z, as the map. The simhall's are bathviews.js's, and each room by
// its id and its name on the plan.
import { VIEWS } from './bathviews.js'
import { ROOMS } from '../../src/world/bath/bathplan.js'

const deg = 180 / Math.PI
const s = (name, x, z, heading, pitch = 0, y = 0) => ({ name, x, z, y, heading, pitch, what: 'spot' })
const views = Object.entries(VIEWS).map(([name, v]) => ({ name, x: v.x, z: v.z, y: v.y ?? 0, heading: (360 - (v.yaw ?? 0) * deg) % 360, pitch: (v.pitch ?? 0) * deg, room: v.room, what: 'view' }))
const rooms = Object.entries(ROOMS).flatMap(([id, r]) => {
  const v = views.find(v => v.room === id) ?? { x: (r.box[0] + r.box[1]) / 2, z: (r.box[2] + r.box[3]) / 2, y: r.y, heading: 0, pitch: 0 }
  return [...new Set([id, r.name])].map(name => ({ ...v, name, room: id, what: 'room' }))
})

// the cabin: x, z, heading, pitch, near which floor
const CABIN = {
  yard: [1, 14.5, 0, 4], porch: [1, 9.5, 0, 0], hall: [.9, 4.2, 15, -8], corridor: [.6, .4, 90, -6], stuga: [-1, .5, 290, -6], fireplace: [-4.6, -2, 180, -4], 'dining table': [-3.2, -1.2, 50, -14], piano: [-2.6, -1.6, 100, -6],
  kitchen: [-2.4, 2, 235, -10], 'kitchen counter': [-3.6, 3.2, 200, -14], range: [-4.6, 3.4, 0, -10], pantry: [-1.25, 1.75, 110, -6], study: [2.4, -1, 320, -10], bedroom: [3.8, -1, 60, -12], bathroom: [2.9, 1.7, 160, -14], nursery: [5, .4, 150, -14],
  veranda: [-1.9, -5.6, 285, -10], loft: [.6, .4, 80, -8, 2.72], attic: [-.6, 1.9, 265, -10, 2.72], terrace: [1, -6, 0, -4], shore: [2, -24, 0, 0], jetty: [2, -41, 180, 6], sauna: [10.6, -17.4, 20, -12], 'sauna benches': [12.4, -17.6, 40, -8],
  'wood shed': [-10, 9.6, 320, -4], greenhouse: [13.4, 12.6, 40, -4], garden: [9.6, 2.6, 110, -14], 'fire pit': [-4.6, -11.6, 315, -10], boathouse: [-9.5, -19.5, 320, -2], 'from the sea': [2, -43.6, 180, 4],
}
// the data center (src/world/datacenter/dcrooms.js): the same
const DC = {
  entre: [1.5, 92, 350, 0], reception: [-2, 86, 40, -4], hall: [-10.5, 69, 0, 0], 'hall maze': [4.5, 43.5, 270, 0], gang: [-41.5, 60, 0, 0], drift: [-47.5, -40, 270, -2], schakt: [11.5, 12.5, 310, -6], 'schakt down': [10.6, 11, 316, -50],
  kontor: [-20, 0, 270, -2, -12], 'kontor desk': [-38, 2, 230, -10, -12], vant: [20, 0, 90, 0, -12], 'vant tv': [36, 6, 40, 2, -12], arkiv: [0, -20, 0, 6, -12], 'arkiv middle': [2.4, -56, 20, 8, -12], papper: [-17.5, -29.5, 270, 0, -12], 'papper maze': [-34.5, -34.5, 0, 4, -12], trapp1: [-1.5, 19, 150, -28, -12],
  skog: [-20, 0, 270, 4, -36], 'skog camp': [-56, 20, 235, -4, -36], 'skog middle': [-44, 4, 300, 6, -36], falt: [20, 2, 90, 4, -36], 'falt middle': [54, 0, 45, 6, -36], sjo: [0, -20, 0, -4, -36], 'sjo middle': [-4, -47, 30, -6, -36], krymp: [0, 19, 180, 0, -36], ror: [37.5, -63.5, 90, 0, -36], 'ror maze': [57, -60, 0, 0, -36], kulvert: [-52.5, -34, 0, 0, -36], 'kulvert maze': [-46.5, -45, 0, 0, -36],
  kated: [0, -20, 0, 8, -72], altar: [0, -82, 0, 12, -72], by: [19.5, 0, 90, 2, -72], 'by square': [50, 2, 130, 2, -72], 'by church': [70, -6, 25, 12, -72], 'ditt hus': [26, -23, 0, 0, -72], 'ditt hus inne': [25.6, -26.5, 35, -8, -72], olad: [-19, 0, 270, 2, -72], 'olad middle': [-46, 2, 300, 0, -72], kontor2: [0, 60, 0, 6, -72], hack: [19.5, -59.5, 0, 0, -72], 'hack middle': [36, -61, 160, 8, -72],
  gem: [-19.5, 0, 270, 0, -104], 'gem machine': [-42, 6, 295, 8, -104], kret: [19.5, 0, 90, 6, -104], 'kret coin': [50, 20, 170, 6, -104], rod: [0, -20, 0, 0, -104], glas: [7.5, -52.5, 90, 0, -104], 'glas maze': [24, -60, 45, 0, -104], trapp4: [-1.5, 19, 150, 0, -104], vit: [0, -5, 180, -2, -170],
}
const spots = o => Object.entries(o).map(([name, [x, z, heading, pitch, y]]) => s(name, x, z, heading, pitch, y))
export const SPOTS = {
  datacenter: spots(DC),
  emsalo: spots(CABIN),
  home: [
    s('door', -1.5, 4.35, 10, -3), s('living room', 3.8, 4.8, 325, -8), s('hammock', -2.6, 3, 140, -10), s('bed', .4, -2.2, 135, -15),
    s('painting', 2.4, -2.6, 0, 0), s('bathroom', -1.8, -2, 235, -15), s('sauna', -1.8, -4, 260, -15), s('back deck', 0, -7.6, 0, -5),
    s('garden', 0, -9.5, 340, -8), s('swing', 3, -10.5, 125, -5), s('greenhouse', -7.2, -13.2, 270, -8), s('back of the house', 0, -16, 180, 5),
    s('garage', 9.6, 6.2, 0, -5), s('driveway', 5.6, 10.3, 60, -8), s('recall', 10.4, 5.2, 100, -8), s('wardrobe', 9.8, .5, 105, -8), s('front', -1.5, 9.2, 0, 3),
    s('loft', .4, 4.0, 200, -30, 3.16), s('catalogue', 3.95, -4.2, 345, -35), s('small pictures', 1.2, -3.4, 285, 0), s('jacuzzi', .2, -14.6, 0, -8),
  ],
  simhall: [...views, ...rooms],
  simmaren: [...views, ...rooms],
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

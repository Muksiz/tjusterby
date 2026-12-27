// Sköldvik refinery from the inside, only for the story's first mission: the camcorders on their tripods, one where each of the
// films belongs (story/side.js REELS), whose little screen somebody has folded out. E at one shows its film (story/camcorders.js).
// Built by oilplan.js buildSteps({ story: true }) only. No DOM, no three.js (tests/camcorders.test.js).
import { GATE_HOUSE } from './oilbensa.js'
import { FILM_AT } from './oilcrude.js'
import { OFFICE } from './oilkeys.js'
import { PAINT as C, paint } from './oilkit.js'
import { ROOM } from './oilsafety.js'
import { STORE } from './oilstory.js'

const { sin, cos, PI } = Math
const BODY = paint(0x24272b, .5), GRIP = paint(0x3a3e43, .2), LENS = paint(0x0b1014, 1), PICTURE = paint(0x7fb4e6, .4, { glow: .75 }), REC = paint(0xff2410, 0, { glow: 1 })

// film: which one it shows; x, z: where it stands and y: its floor, as the ground's lift has it there; q: the quarter turn that its screen
// is turned (0: to +z, 1: to +x, 2: to -z, 3: to -x)
// (worked out when first asked for: the places come from files that lead back here by way of oilplan.js)
let all = null
export const cams = () => all ??= [
  { film: 'sakerhet', x: ROOM.x - 2.6, y: ROOM.floor, z: ROOM.z, q: 1 },
  // (inside warehouse 5's doors, out of a van's way)
  { film: 'enskeri', x: STORE.x0 + 5.2, y: .05, z: 4.9, q: 3 },
  // (on the landing by the second gallery, the furnace below it)
  { film: 'raffinering', x: FILM_AT.x + .75, y: FILM_AT.y, z: FILM_AT.z - .75, q: 3 },
  { film: 'bensa', x: GATE_HOUSE.x - 1.5, y: GATE_HOUSE.y, z: GATE_HOUSE.z + 1.05, q: 3 },
  { film: 'tidsresan', x: OFFICE.x - 2.7, y: OFFICE.floor, z: OFFICE.z + 1.1, q: 1 },
]
// how wide its legs stand, and how high the camera is
export const CAM = { r: .3, h: 1.22 }

function camcorder(s) {
  const top = CAM.h
  for (let k = 0; k < 3; k++) { const a = PI / 2 + k * PI * 2 / 3; s.bar(cos(a) * .05, top - .16, sin(a) * .05, cos(a) * CAM.r, 0, sin(a) * CAM.r, .026, C.dark); s.bar(cos(a) * .12, top - .5, sin(a) * .12, 0, top - .56, 0, .012, C.steel, { fine: true }) }
  s.cyl(0, top - .58, 0, .017, .5, C.steel, { seg: 8 }); s.cyl(0, top - .1, 0, .045, .07, C.dark, { seg: 12 }); s.box(0, top - .03, 0, .09, .025, .13, C.dark)
  // the camera looks to -z; whoever watches stands at +z
  s.rbox(0, top, 0, .1, .125, .25, .018, BODY, { n: 1 }); s.rbox(.062, top + .02, .01, .03, .085, .17, .012, GRIP, { n: 1 })
  s.lathe(0, top + .066, -.12, [[0, -.1], [.036, -.1], [.044, -.095], [.044, -.03], [.05, -.02], [.05, .01]], BODY, { axis: 'z', seg: 16 }); s.lathe(0, top + .066, -.12, [[0, -.101], [.032, -.101]], LENS, { axis: 'z', seg: 16 })
  s.bar(0, top + .135, -.08, 0, top + .175, -.05, .018, BODY); s.bar(0, top + .175, -.05, 0, top + .175, .07, .02, BODY); s.bar(0, top + .175, .07, 0, top + .135, .1, .018, BODY)
  s.rbox(0, top + .085, .15, .04, .04, .07, .012, GRIP, { n: 1 }); s.box(.03, top + .1, .126, .012, .012, .004, REC, { fine: true })
  // the screen, folded out to the left and turned to the watcher, with a picture standing on it
  s.bar(-.05, top + .065, .1, -.075, top + .065, .1, .02, GRIP); s.rbox(-.155, top + .005, .1, .165, .12, .014, .005, BODY, { n: 1 }); s.box(-.155, top + .016, .1085, .145, .098, .002, PICTURE)
}

export function camSite(s) {
  for (const { film, x, y, z, q } of cams()) {
    s.chunk(`kamera-${film}`, { near: 60 })
    s.at(x, y, z, q, () => { camcorder(s); s.post(0, 0, .16, 0, CAM.h); s.spot('film', 0, 0, 0, 'Se film', 1.7, { film, clue: true }) })
  }
}

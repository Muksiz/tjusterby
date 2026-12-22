// Sköldvik refinery from the inside: the houses one can walk through. The head office (lobby, open-plan offices, the drawing
// office, the conference floor), the canteen with its kitchen, the lecture hall and the research building, and the glazed
// bridges that join the first three to the control building. No DOM, no three.js.
import { PAINT as C, paint } from './oilkit.js'
import { HATCH, pot } from './oilcontrol.js'
import { CONTROL, HOUSES, lift } from './oilground.js'
import { H, I, LED, at0, bench, board, chair, conference, counter, desk, flask, fridge, hang, hood, kettle, microscope, oven, part, range, round, shelf, shell, sofa, table } from './oilrooms.js'

// (how far off what stands in a room is still drawn)
const NEAR = { near: 75 }, SIGN = { bg: '#1f7a46', fg: '#ffffff', glow: .6, room: 1 }, DOOR = { bg: '#1f4b7a', fg: '#ffffff', glow: .5, room: 1 }
const HX = CONTROL.x + HATCH // where the glazed bridges run, north to south

export function houses(s, rnd) {
  const { office, canteen, hall, lab } = HOUSES, put = (h, name, fn) => { s.chunk(name); s.at(h.x, 0, h.z, 0, () => fn(s, h, rnd)) }
  put(office, 'office', headOffice); put(canteen, 'canteen', dining); put(hall, 'aula', lecture); put(lab, 'lab', research)
  s.chunk('glassway')
  glassway(s, CONTROL.z + 14.2, office.z - office.d / 2 + .3); glassway(s, office.z + office.d / 2 - .3, canteen.z - canteen.d / 2 + .3); glassway(s, canteen.z + canteen.d / 2 - .3, hall.z - hall.d / 2 + .3)
}
// a corridor of glass in the air, from z0 to z1 at the houses' first floor
function glassway(s, z0, z1) {
  const w = 1.35, h = 2.75, ha = lift(HX, z0) + at0(1), hb = lift(HX, z1) + at0(1)
  s.span(HX, z0, ha, HX, z1, hb, under => {
    s.floor(HX - w, z0, HX + w, z1, 0, { see: false, p: I.carpet, thick: .1, edge: false }); s.bar(HX, -.22, z0, HX, -.22, z1, w * 2 + .3, C.white, { h: .38 }); s.bar(HX, h + .12, z0, HX, h + .12, z1, w * 2 + .5, C.white, { h: .24 }); s.bar(HX, h - .02, z0 + .5, HX, h - .02, z1 - .5, .3, I.lamp, { h: .03 })
    for (const e of [-w, w]) { s.line(HX + e, z0, HX + e, z1, -.3, h, .06); s.glass([HX + e, .02, z0], [HX + e, .02, z1], [HX + e, h, z1], [HX + e, h, z0]); s.bar(HX + e, 1, z0, HX + e, 1, z1, .05, C.naste); const n = Math.round((z1 - z0) / 2.2); for (let k = 0; k <= n; k++) s.bar(HX + e, 0, z0 + (z1 - z0) * k / n, HX + e, h, z0 + (z1 - z0) * k / n, .09, C.dark) }
    const m = (z0 + z1) / 2, g = under(HX, m); for (const e of [-1, 1]) { s.bar(HX + e * 1.6, g, m, HX + e * .8, -.4, m, .34, C.white); s.post(HX + e * 1.4, m, .22, g, -.5) } s.box(HX, g, m, 4.6, .35, 1.2, C.conc)
  })
  for (const z of [z0 + 3, z1 - 3]) s.lamp(HX - 2, 3.6, z, 'cold', .9)
}

// ---------- the head office ----------
function headOffice(S, h, rnd) {
  const { w, d } = h, W = w / 2, D = d / 2, wall = paint(0xd9dcd8, .3)
  shell(S, { w, d, floors: 4, wall, doors: [{ side: 'e', at: 0, w: 3 }, { side: 'n', at: HX - h.x, k: 1, w: 2.7, h: 2.9 }, { side: 's', at: HX - h.x, k: 1, w: 2.7, h: 2.9 }], stairs: { x: -W + .5, z: -10 }, floor: [I.tile, I.carpet] })
  S.sign('NÄSTE', W + .1, at0(4) - .1 - 1.1, 0, 7, 1.7, Math.PI / 2, { bg: null, fg: '#1f7a46', glow: 1.4 }); S.sign('HUVUDKONTOR', W + .08, 3.6, 0, 5, .55, Math.PI / 2, { ...SIGN, room: 0 }); S.sign('NÄSTE', -W - .1, at0(4) - 1.2, 0, 7, 1.7, -Math.PI / 2, { bg: null, fg: '#1f7a46', glow: 1.4 })
  lobby(S, W, D, rnd); landscape(S, W, D, rnd); drawing(S, W, D, rnd); board4(S, W, D, rnd)
}
function lobby(S, W, D, rnd) {
  const y = at0(0); S.chunk('office0', NEAR)
  // the reception under the firm's name, the turnstiles, a sofa corner, the history of oil on the wall
  part(S, -4, -D + .4, -4, D - .4, y, { doors: [6, 20.5], p: I.green }); S.box(1.5, y, -3.6, 1, 1.1, 6, I.wood, { solid: true }); S.box(1.5, y + 1.1, -3.6, 1.3, .06, 6.2, I.white); S.box(2.02, y + .1, -3.6, .02, .8, 5.6, I.green)
  for (const z of [-5, -2.4]) { S.screen('mail', .95, y + 1.4, z, .56, .36, -Math.PI / 2); S.box(.98, y + 1.2, z, .03, .4, .6, I.dark); chair(S, .1, y, z, Math.PI / 2) } S.person(0, y, -3.6, Math.PI / 2, 'stand')
  S.sign('NÄSTE', -3.92, y + 2.6, -3.6, 5, 1.1, Math.PI / 2, { bg: null, fg: '#ffffff', glow: 1.1, room: 1 }); S.sign('EN STILLSAM ENERGIJÄTTE', -3.92, y + 1.8, -3.6, 4.4, .3, Math.PI / 2, { bg: null, fg: '#ffffff', glow: .7, room: 1 })
  for (let k = 0; k < 4; k++) { const z = 3.4 + k * 1.5; S.box(5.4, y, z, 1.3, 1, .24, I.steel, { solid: true }); S.box(5.4, y + 1, z, 1.3, .04, .26, I.dark); if (k < 3) { S.box(5.4, y + .6, z + .5, .05, .4, .55, k === 1 ? LED[0] : LED[1]) } }
  sofa(S, 10, y, -11.4, 0, 3); sofa(S, 7.2, y, -9.2, 1, 2.4); round(S, 10.2, y, -9.2, 0, .5); sofa(S, 13.4, y, -9.2, 3, 2.4); board(S, 'poster0', W - .45, y + 1.7, -11, -Math.PI / 2, 1.5, 2); board(S, 'poster1', 5.5, y + 1.7, D - .42, Math.PI, 1.5, 2); board(S, 'poster2', 8.5, y + 1.7, D - .42, Math.PI, 1.5, 2)
  // (the tower that started it all, a man high, in a glass case; and the lift)
  S.box(11.5, y, 9, 2.2, .7, 2.2, I.white, { solid: true }); for (const [x, r, t] of [[11.2, .16, 1.6], [11.9, .1, 1.3]]) { S.lathe(x, y + .7, 9, [[r, 0], [r, t], [0, t + .1]], I.steel, { seg: 12 }); for (let k = 1; k < 5; k++) S.lathe(x, y + .7 + k * .28, 9, [[r + .08, 0], [r + .08, .02], [r, .02]], I.yellow, { seg: 12, sharp: true }) } for (const [a, b, c, e] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) S.glass([11.5 + a, y + .7, 9 + b], [11.5 + c, y + .7, 9 + e], [11.5 + c, y + 2.9, 9 + e], [11.5 + a, y + 2.9, 9 + b])
  S.spot('tower', 11.5, y, 7.2, 'Titta på det första destillationstornet', 1.6)
  for (const z of [1, 3.4]) { S.box(-4.08, y, z, .06, 2.3, 1.5, I.steel); S.box(-3.92, y, z, .06, 2.3, 1.5, I.steel); S.box(-3.88, y, z, .02, 2.3, .03, I.dark) } S.sign('HISSEN ÄR UR FUNKTION\nSEDAN 1987', -3.86, y + 1.5, 1, .9, .3, Math.PI / 2, { bg: '#f2efe2', fg: '#b8291f', room: 1 })
  // behind: the archive, the post room and the cloakroom by the stairs
  part(S, -4, -1, -9, -1, y); part(S, -9, -D + .4, -9, D - .4, y, { doors: [5, 12, 20.4] })
  for (let k = 0; k < 4; k++) for (const x of [-8.6, -6.1]) shelf(S, x + .1 + (x > -8 ? .7 : 0), y, -11.6 + k * 2.6, 1, 2.1, 2.3, rnd); S.sign('ARKIV', -8.92, y + 2.5, -7.8, 1.2, .26, Math.PI / 2, DOOR)
  for (let k = 0; k < 3; k++) { S.box(-7.6 + k * 1.5, y, 12.4, 1.1, 1.05, .8, I.white, { solid: true }); S.box(-7.6 + k * 1.5, y + 1.05, 12.3, 1, .18, .6, I.dark); S.screen('text', -7.3 + k * 1.5, y + 1.32, 12.06, .24, .14, Math.PI, .4) } for (let k = 0; k < 18; k++) S.box(-6.5 + (k % 6) * .4, y + 1.1 + (k / 6 | 0) * .34, -.88, .36, .3, .3, k % 5 ? I.wood : I.white)
  for (let k = 0; k < 10; k++) { const z = 2 + k * .55; S.box(-W + .75, y + 1.7, z, .3, .03, .5, I.wood); if (rnd() < .7) S.box(-W + .78, y + .75, z, .22, .9, .36, [I.blue, I.yellow, I.dark, I.red][k % 4]); if (rnd() < .6) S.lathe(-W + .76, y + 1.73, z, [[.17, 0], [.15, .1], [0, .16]], [I.white, I.yellow, I.red][k % 3], { seg: 10 }) }
  for (const [x, z] of [[W - 1, -5], [W - 1, 5.5], [-3.2, 12.6], [4.4, -12.6]]) pot(S, x, y, z)
}
function landscape(S, W, D, rnd) {
  // sixty desks and nobody but one
  const y = at0(1); S.chunk('office1', NEAR); let n = 0
  for (const x of [-9.6, -5.9, -2.2, 7.4, 11, 14.5]) for (const z of [-9.6, -5, -.4, 4.2, 8.8]) {
    if (x > 14 && Math.abs(z + .4) < 1) continue
    desk(S, x, y, z - .45, 2, n++); desk(S, x, y, z + .45, 0, n++); S.box(x, y + .7, z, 1.7, .62, .05, [I.green, I.blue, I.low][n % 3])
  }
  S.person(7.4, y, 6, Math.PI, 'work'); S.lathe(-12.2, y, 8, [[.17, 0], [.17, .9], [.14, .9], [.15, 1.35], [0, 1.4]], I.blue, { seg: 12 }); S.post(-12.2, 8, .2, y, y + 1.4); S.spot('water', -12.2, y, 7, 'Ta en mugg vatten', 1.2)
  counter(S, -9, y, 12.4, 2, 4, .8, { sink: true, shelf: true }); fridge(S, -5.8, y, 12.6, 2, 1.2); round(S, -9.5, y, 10.6, 0, .4); board(S, 'plan0', -W + .45, y + 1.8, 9.5, Math.PI / 2, 3.4, 1.5); for (let k = 0; k < 4; k++) shelf(S, -15 + k * 2.3, y, -D + .65, 0, 2.1, 1.3, rnd)
  S.sign('EKONOMI', -5.9, y + 3.5, 1.9, 2.2, .4, 0, { ...DOOR, double: true }); S.sign('INKÖP', 11, y + 3.5, 1.9, 2.2, .4, 0, { ...DOOR, double: true }); S.sign('← KONTROLLRUM      MATSAL →', HX - HOUSES.office.x - 1.6, y + 2.5, 0, 3.4, .32, Math.PI / 2, { ...SIGN, double: true })
  for (const [x, z] of [[1, -12], [1, 12], [6, -12.2], [W - 1, 12.4], [-12.4, -12.4]]) pot(S, x, y, z)
}
function drawing(S, W, D, rnd) {
  // the drawing office: pipes on every screen, a plotter, the plant on the wall, a server room and a meeting room in glass
  const y = at0(2); S.chunk('office2', NEAR); let n = 0
  for (const x of [-9.4, -5.6, -1.8]) for (const z of [-9.4, -4.6, .2, 5]) { desk(S, x, y, z - .5, 2, n++, { kind: n % 3 ? 'cad' : 'sheet', w: 2 }); desk(S, x, y, z + .5, 0, n++, { kind: n % 4 ? 'cad' : 'flow', w: 2 }) }
  board(S, 'cadwall', -4, y + 1.9, D - .42, Math.PI, 7, 2.6); S.spot('drawings', -4, y, D - 1.6, 'Studera rörritningen', 1.8)
  table(S, -10.8, y, 10, 1.6, 3.4, I.white); S.box(-10.8, y + .77, 10, 1.3, .01, 2.6, I.blue); for (const e of [-1.1, .2, 1.2]) S.lathe(-10.8, y + .86, 10 + e, [[0, -.6], [.06, -.6], [.06, .6], [0, .6]], I.white, { axis: 'x', seg: 8 }); S.box(-12.4, y, 6.4, 1, 1, 2.2, I.grey, { solid: true }); S.box(-12.4, y + 1, 6.4, .8, .2, 2, I.dark); S.box(-11.85, y + .3, 6.4, .02, .6, 1.6, I.white)
  part(S, 3, -D + .4, 3, D - .4, y, { glass: true, doors: [4.6, 14, 22] }); part(S, 3, -3.4, W - .4, -3.4, y, { glass: false }); part(S, 3, 5.4, W - .4, 5.4, y, { glass: true })
  // (the servers, humming)
  for (const z of [-11.4, -8.6, -5.8]) for (let k = 0; k < 8; k++) { const x = 6 + k * 1.15; S.box(x, y, z, 1.1, 2.2, 1, I.dark, { solid: true }); for (const e of [-1, 1]) for (let q = 0; q < 14; q++) S.box(x - .4 + (q % 7) * .13, y + .4 + (q * 37 % 11) * .15, z + e * .51, .05, .03, .02, LED[(q * 3 + k) % 4], { fine: true }) } S.sign('SERVERRUM', 3.08, y + 2.5, -8.5, 1.7, .28, Math.PI / 2, DOOR); S.sign('SERVERRUM', 2.92, y + 2.5, -8.5, 1.7, .28, -Math.PI / 2, DOOR); S.spot('server', 4.4, y, -8.5, 'Lyssna på servrarna', 1.5)
  conference(S, 9.8, y, 1, 8, 1.8); board(S, 'plan1', W - .5, y + 1.8, 1, -Math.PI / 2, 4, 1.7); S.sign('RUM TJUSTERBY', 2.92, y + 2.5, 1, 2.2, .28, -Math.PI / 2, DOOR)
  for (let k = 0; k < 3; k++) { desk(S, 6 + k * 3.8, y, 9.4, k % 2 ? 2 : 0, k + 30, { kind: 'cad', w: 2.2 }); shelf(S, 6 + k * 3.8, y, D - .7, 2, 2.6, 2, rnd) }
  for (const [x, z] of [[1.6, -12.4], [1.6, 12.4], [W - 1, 6.2], [-12.4, -12.4]]) pot(S, x, y, z)
}
function board4(S, W, D, rnd) {
  // the conference floor: two big rooms for deciding things in, the managing director's, and a lounge between
  const y = at0(3), wood = R4; S.chunk('office3', NEAR)
  part(S, 0, -D + .4, 0, -1, y, { glass: true, doors: [3, 10] }); part(S, 0, -1, W - .4, -1, y, { p: wood }); part(S, 0, 1.6, W - .4, 1.6, y, { p: wood }); part(S, 0, 1.6, 0, D - .4, y, { glass: true, doors: [2.4, 9.4] })
  conference(S, 7.6, y, -7.2, 11, 2.4); conference(S, 7.6, y, 7.4, 11, 2.4)
  board(S, 'slides0', W - .5, y + 2.1, -7.2, -Math.PI / 2, 4.6, 2.5); board(S, 'slides1', W - .5, y + 2.1, 7.4, -Math.PI / 2, 4.6, 2.5); board(S, 'plan2', 6.5, y + 1.8, -1.12, Math.PI, 5, 1.6); board(S, 'plan0', 6.5, y + 1.8, 1.72, 0, 5, 1.6)
  for (const z of [-7.2, 7.4]) for (const x of [4, 7.6, 11.2]) hang(S, x, y + 2.6, z); for (const z of [-11.9, 12]) { S.box(8, y, z, 5, .8, .5, wood, { solid: true }); for (let k = 0; k < 9; k++) S.lathe(6.2 + k * .42, y + .8, z, [[.05, 0], [.05, .2], [.02, .26], [.02, .3]], [I.green, I.white, I.blue][k % 3], { seg: 8, fine: true }) }
  S.sign('STORA KONFERENSRUMMET', -.08, y + 2.5, -7, 3.4, .32, -Math.PI / 2, DOOR); S.sign('RUM KILPILAHTI', -.08, y + 2.5, 7.6, 2.4, .32, -Math.PI / 2, DOOR); S.spot('meeting', 1.4, y, -7.2, 'Läs dagordningen', 1.6); S.spot('chairman', 2, y, 7.4, 'Sätt dig vid bordsändan', 1.3, { sit: [.2, 1.24, 0], yaw: -Math.PI / 2, pitch: -.04, seat: 'Ordförandens stol' })
  // the managing director's
  part(S, -12.4, 3, -3, 3, y, { p: wood, doors: [4.6] }); part(S, -3, 3, -3, D - .4, y, { glass: true }); S.box(-7.6, y + .72, 9, 3.2, .07, 1.3, wood); for (const e of [-1.4, 1.4]) S.box(-7.6 + e, y, 9, .2, .72, 1.1, wood); S.wall(-7.6, 9, 3.2, 1.3, y, y + .9); S.box(-6.9, y + 1.05, 8.9, .7, .44, .04, I.dark); S.screen('sheet', -6.9, y + 1.05, 8.93, .66, .4, 0); chair(S, -7.6, y, 10.3, Math.PI); chair(S, -8.4, y, 7.5, 0); chair(S, -6.8, y, 7.5, 0)
  S.sign('VERKSTÄLLANDE DIREKTÖR', -7.2, y + 2.6, 2.92, 3, .28, Math.PI, DOOR); board(S, 'poster3', -W + .45, y + 1.9, 8, Math.PI / 2, 2.2, 1.6, wood); shelf(S, -11.9, y, 12.6, 2, 2.8, 2.2, rnd); S.lathe(-6.4, y + .8, 9.3, [[.12, 0], [.03, .04], [.02, .3], [.1, .38], [.12, .5], [0, .52]], I.yellow, { seg: 12 }); S.spot('director', -7.6, y, 11.2, 'Sätt dig i direktörens stol', 1.3, { sit: [0, 1.24, -.9], yaw: 0, pitch: -.1, seat: 'Direktörens stol' })
  sofa(S, -7.6, y, -1.6, 2, 3.2, I.green); sofa(S, -7.6, y, -5.4, 0, 3.2, I.green); round(S, -7.6, y, -3.5, 0, .55); counter(S, -7.5, y, -12.4, 0, 5, .8, { sink: true, shelf: true }); S.spot('coffee', -7.5, y, -11.2, 'Ta en kopp kaffe', 1.4); S.box(-5.6, y + .93, -12.4, .5, .55, .4, I.dark)
  for (const [x, z] of [[-1, -12.6], [-1, .4], [-12, -12.4], [W - 1, .3]]) pot(S, x, y, z)
}
const R4 = paint(0x7a5232, .45, { room: 1 })

// ---------- the canteen and its kitchen ----------
function dining(S, h, rnd) {
  const { w, d } = h, W = w / 2, D = d / 2
  shell(S, { w, d, floors: 2, wall: paint(0xa9674a, .15), band: C.cream, doors: [{ side: 'e', at: 2, w: 3 }, { side: 'n', at: HX - h.x, k: 1, w: 2.7, h: 2.9 }, { side: 's', at: HX - h.x, k: 1, w: 2.7, h: 2.9 }], blind: ['w0'], stairs: { x: -W + .5, z: -8.4 }, floor: [I.tile, I.floor] })
  S.sign('MATSAL', W + .08, 3.6, 2, 3.4, .7, Math.PI / 2, { ...SIGN, room: 0 })
  const y = at0(0); S.chunk('canteen0', NEAR)
  part(S, -12.2, -D + .4, -12.2, 7.6, y); part(S, -12.2, 7.6, 2, 7.6, y, { doors: [5, 12.6], p: I.white })
  // the serving line, open over the counter
  S.box(2, y, -2.6, .9, .9, 13.4, I.steel, { solid: true }); S.box(2.75, y + .82, -2.6, .5, .03, 13.4, I.steel); S.box(2, y + .9, -2.6, 1, .05, 13.4, I.white); S.box(2, y + 2.75, -2.6, .5, 1.5, 13.4, I.white); S.box(2, y, -10, .5, H - .4, 1.4, I.white, { solid: true }); S.box(2, y, 5.8, .3, H - .4, 3.4, I.white, { solid: true }); S.box(2, y + 2.7, -2.6, .3, .03, 12, I.lamp)
  for (let k = 0; k < 9; k++) { const z = -8.4 + k * 1.35; S.box(1.95, y + .95, z, .6, .02, 1.05, I.dark); S.lathe(1.95, y + .95, z, [[.24, 0], [.27, .13], [.25, .13], [0, .07 + (k % 3) * .03]], [I.steel, I.yellow, I.red, I.green, I.wood][k % 5], { seg: 14 }); S.glass([2.42, y + 1.05, z - .6], [2.42, y + 1.05, z + .6], [2.2, y + 1.6, z + .6], [2.2, y + 1.6, z - .6]) }
  board(S, 'menu', 2.3, y + 3.4, -2.6, Math.PI / 2, 5, 1.1); for (let k = 0; k < 5; k++) S.box(3.1, y + .7 + k * .04, 4.6, .42, .02, .34, [I.green, I.red][k % 2]); S.box(3.1, y, 4.6, .6, .68, .5, I.grey, { solid: true }); S.spot('menu', 4.2, y, -3, 'Läs matsedeln', 2)
  for (const x of [6.3, 9.7, 13.6]) for (const z of [-8.6, -4.6, 6.6]) longTable(S, x, y, z); for (const z of [1.6]) longTable(S, 9.2, y, z - 1.4)
  for (const x of [6.3, 9.7, 13.6]) for (const z of [-6.6, 6.6]) hang(S, x, y + 2.9, z)
  // ----- the kitchen -----
  S.sign('KÖK', -4.4, y + 2.6, 7.7, 1, .3, 0, DOOR); range(S, -5.2, y, -5.4, 7, rnd); range(S, -5.2, y, -.6, 7, rnd); for (let k = 0; k < 4; k++) oven(S, -11.6, y, -7.6 + k * 1.05, 1); for (let k = 0; k < 3; k++) kettle(S, -11.3, y, -2.2 + k * 1.6)
  counter(S, -4.6, y, 3.6, 0, 6.4, 1, { shelf: false }); counter(S, -9.4, y, 7, 2, 3.4, .8, { sink: true, shelf: true }); counter(S, -2.4, y, 7, 2, 2.6, .8, { sink: true, shelf: true }); counter(S, 0, y, -2.6, 1, 9, .7); for (let k = 0; k < 3; k++) fridge(S, -10.2 + k * 1.5, y, -D + .9, 0); counter(S, -3.6, y, -D + .9, 0, 5, .8, { shelf: true })
  for (let k = 0; k < 9; k++) { S.lathe(.05, y + .93, -6.4 + k * .95, [[.13, 0], [.15, .02 * (3 + k % 5)], [0, .02 * (3 + k % 5)]], I.white, { seg: 12, fine: true }) } for (let k = 0; k < 7; k++) { const x = -7.2 + k * .85; if (k % 3 === 0) { S.box(x, y + .93, 3.6, .5, .03, .32, I.wood); S.bar(x - .2, y + .97, 3.75, x + .15, y + .97, 3.72, .03, I.steel, { fine: true }) } else for (let q = 0; q < 6; q++) S.lathe(x + (q % 3) * .1 - .1, y + .93, 3.5 + (q / 3 | 0) * .12, [[.02, 0], [.055, .05], [.02, .1]], [I.red, I.yellow, I.green, I.wood][k % 4], { seg: 7, fine: true }) }
  // (the walk-in cold room, its door ajar, and what hangs in it)
  S.box(-1.2, y, -D + 1.6, 2.2, 2.6, 2.4, I.white, { solid: true }); S.box(-1.2, y + .1, -D + 2.84, 1, 2.1, .06, I.steel); S.bar(-.85, y + .9, -D + 2.92, -.85, y + 1.4, -D + 2.92, .05, I.dark); S.sign('KYLRUM +2°', -1.2, y + 2.4, -D + 2.85, 1.2, .22, 0, DOOR); S.person(-5.2, y, -3, 0, 'work'); S.spot('kitchen', -5, y, 2.4, 'Smaka på soppan', 1.6); S.spot('coldroom', -1.2, y, -D + 3.9, 'Kika in i kylrummet', 1.1)
  for (const [x, z] of [[W - 1, -D + 1], [W - 1, D - 1], [4.6, D - 1]]) pot(S, x, y, z)
  // ----- the gallery over it: more tables, a piano nobody plays, the way on -----
  const g = at0(1); S.chunk('canteen1', NEAR); for (const [x, z] of [[-9, -8], [-5, -8], [-1, -8], [-9, -3.6], [-5, -3.6], [-1, -3.6], [-9, 1], [-5, 1], [-1, 1], [-9, 6], [-5, 6], [-1, 6], [8, -8], [12, -8], [8, -3.6], [12, -3.6], [8, 1], [12, 1]]) round(S, x, g, z, 4, .55)
  sofa(S, 8, g, 9.6, 2, 3); sofa(S, 12.4, g, 9.6, 2, 3); round(S, 10.2, g, 7.6, 0, .5); S.box(14.8, g, 4.6, .7, 1.25, 1.6, I.dark, { solid: true }); S.box(14.35, g + .72, 4.6, .3, .06, 1.4, I.white); chair(S, 13.7, g, 4.6, Math.PI / 2); S.spot('piano', 13.4, g, 5.4, 'Spela en ton', 1.2)
  board(S, 'poster1', -W + .45, g + 1.8, 3, Math.PI / 2, 1.5, 2); board(S, 'poster0', -W + .45, g + 1.8, 6, Math.PI / 2, 1.5, 2); S.sign('← HUVUDKONTOR      AULA →', HX - h.x - 1.6, g + 2.5, 0, 3.4, .32, Math.PI / 2, { ...SIGN, double: true })
  for (const [x, z] of [[W - 1, -D + 1], [1.6, D - 1], [6, -D + 1], [-12, D - 1]]) pot(S, x, g, z)
}
function longTable(S, x, y, z) {
  table(S, x, y, z, 2.4, .9, I.wood); for (const e of [-1, 1]) for (const u of [-.8, 0, .8]) chair(S, x + u, y, z + e * .78, e > 0 ? Math.PI : 0)
  S.lathe(x, y + .76, z, [[.05, 0], [.06, .2], [.02, .26]], I.white, { seg: 8, fine: true }); S.lathe(x + .2, y + .76, z, [[.04, 0], [.035, .12], [0, .13]], I.red, { seg: 8, fine: true })
}

// ---------- the lecture hall ----------
const RED = paint(0x8a2f2a, .1, { room: 1 }), SLAT = paint(0x9a6b3f, .35, { room: 1 }), NIGHT = paint(0x2a2f36, .1, { room: 1 })
function lecture(S, h, rnd) {
  const { w, d } = h, W = w / 2, D = d / 2, y0 = at0(0), g = at0(1)
  shell(S, { w, d, floors: 2, wall: paint(0x5e6b70, .3), doors: [{ side: 'e', at: -10, w: 3.4 }, { side: 'n', at: HX - h.x, k: 1, w: 2.7, h: 2.9 }], blind: ['w', 's', 'e1'], voids: { 1: [[-W + .3, -7, W - .3, D - .3, true]] }, floor: [I.tile, NIGHT] })
  S.sign('AULA', W + .1, 6.6, -2, 5, 1.8, Math.PI / 2, { bg: null, fg: '#ffffff', glow: 1.2 }); S.chunk('aula0', { near: 60 })
  // ten rows down from the gallery to the floor, an aisle down the middle and one along either side
  const n = 10, rise = (g - y0) / (n + 1), run = 1.2
  for (let i = 0; i < n; i++) {
    const y = g - rise * (i + 1), z = -7 + run * (i + .5)
    S.box(0, y0, z, 24, y - y0, run, NIGHT); S.floor(-12, z - run / 2, 12, z + run / 2, y, { draw: false, thick: .05 }); S.wall(0, z, 24, run, y0, y)
    for (const e of [-1, 1]) { for (let k = 0; k < 14; k++) { const x = e * (1.25 + k * .66); S.box(x, y + .38, z - .02, .52, .1, .46, RED); S.box(x, y + .46, z - .3, .52, .56, .1, RED); S.box(x + .31, y + .55, z - .06, .05, .05, .42, SLAT, { fine: true }) } S.box(e * 5.54, y, z - .25, 9.2, .4, .1, I.dark); S.wall(e * 5.54, z - .14, 9.3, .5, y, y + 1); S.box(e * .75, y + .1, z - run / 2 + .02, .16, .06, .02, I.lamp); S.box(e * 11, y + .1, z - run / 2 + .02, .16, .06, .02, I.lamp) }
  }
  for (const e of [-1, 1]) for (let i = 0; i < n; i++) { const y = g - rise * (i + 1), z = -7 + run * i; S.rail(e * 11.95, z, e * 11.95, z + run, y) }
  // the stage: a screen as wide as a tanker, the lectern, a table for the panel, loudspeakers and light
  S.box(0, y0, 10.2, 22, .42, 5.6, SLAT); S.floor(-11, 7.4, 11, 13, y0 + .42, { draw: false, thick: .1 }); board(S, 'slides2', 0, y0 + 4.6, D - .5, Math.PI, 11, 5.4); S.box(-6.6, y0 + .42, 9, .8, 1.1, .6, SLAT, { solid: true }); S.box(-6.6, y0 + 1.52, 9.05, .9, .05, .7, I.dark); S.pipe([[-6.5, y0 + 1.55, 9.2], [-6.5, y0 + 1.85, 9.1], [-6.45, y0 + 1.9, 8.9]], .015, I.dark); S.sign('NÄSTE', -6.6, y0 + 1.1, 8.68, .6, .24, Math.PI, SIGN)
  table(S, 5, y0 + .42, 10, 4.4, .9, SLAT); for (let k = 0; k < 4; k++) { chair(S, 3.4 + k * 1.05, y0 + .42, 10.8, Math.PI); S.bar(3.4 + k * 1.05, y0 + 1.18, 9.9, 3.4 + k * 1.05, y0 + 1.5, 9.75, .02, I.dark) }
  for (const e of [-1, 1]) { S.box(e * 7.6, y0 + 3.4, D - .8, .8, 3, .7, I.dark); for (let k = 0; k < 4; k++) S.lathe(e * 7.6, y0 + 3.8 + k * .72, D - 1.16, [[.28, 0], [.2, .08], [0, .06]], I.grey, { axis: 'z', seg: 12 }); S.bar(-11, at0(2) - 1, 5 + e * 1.4, 11, at0(2) - 1, 5 + e * 1.4, .1, I.dark); for (let k = 0; k < 7; k++) { S.lathe(-9 + k * 3, at0(2) - 1.3, 5 + e * 1.4, [[.18, 0], [.12, .3]], I.dark, { seg: 10 }); S.lathe(-9 + k * 3, at0(2) - 1.28, 5 + e * 1.4, [[.15, 0], [0, -.01]], I.lamp, { seg: 10 }) } }
  // slats of wood up the walls, and sails under the ceiling
  for (const e of [-1, 1]) for (let z = -6.4; z < D - .6; z += .42) S.box(e * (W - .42), y0 + .4, z, .1, 8 + Math.sin(z * .8) * .6, .16, SLAT); for (let k = 0; k < 4; k++) S.bar(-10, at0(2) - .9 + (k % 2) * .16, -4.6 + k * 2.9, 10, at0(2) - .9 + (k % 2) * .16, -4.6 + k * 2.9, 2, SLAT, { h: .06 })
  // up from the hall along the west wall to the gallery, whose railing is open there and at the aisles
  S.stairs(-15, 4, -15, -7, y0, g, 2, { open: false, p: I.grey }); S.rail(-W + .4, -7.05, -16, -7.05, g); S.rail(-14, -7.05, -12, -7.05, g); S.rail(12, -7.05, W - .4, -7.05, g); S.box(0, y0, -7.06, 24, g - y0 - .4, .12, SLAT); S.wall(0, -7.06, 24, .12, y0, g - .5)
  // the foyer under the gallery
  for (let k = 0; k < 4; k++) board(S, 'poster' + k, -8 + k * 5, y0 + 1.9, -7.2, Math.PI, 1.5, 2); sofa(S, -6, y0, -12.4, 0, 3, RED); sofa(S, 0, y0, -12.4, 0, 3, RED); counter(S, 8, y0, -12.4, 0, 5, .8, { shelf: true }); S.spot('aulacoffee', 8, y0, -11.2, 'Ta en bulle', 1.4); for (let k = 0; k < 12; k++) S.lathe(6.2 + (k % 6) * .3, y0 + .93, -12.3 + (k / 6 | 0) * .24, [[.09, 0], [.1, .04], [.03, .08], [0, .08]], SLAT, { seg: 9 })
  sofa(S, -8, g, -12.4, 0, 3, RED); sofa(S, 9, g, -12.4, 0, 3, RED); S.sign('AULA', 0, g + 2.7, -D + .5, 2.4, .5, 0, SIGN)
  S.spot('lecture', -6.6, y0 + .42, 10.2, 'Ställ dig i talarstolen', 1.2); S.spot('seat2', -1.6, g - rise * 5, -7 + run * 4.5 + .35, 'Sätt dig i publiken', 1.1, { sit: [-.6, 1.18, -.35], yaw: Math.PI, pitch: -.05, seat: 'Rad fem' })
  for (const [x, z] of [[-16.6, -12.4], [15.8, -7.8]]) pot(S, x, y0, z); void rnd
}

// ---------- the research building ----------
const TUBE = { ...paint(0x3fd06a, .8, { room: 1, glow: .55 }) }, AMBER = paint(0xd98a1c, .9, { room: 1, glow: .4 })
function research(S, h, rnd) {
  const { w, d } = h, W = w / 2, D = d / 2, y = at0(0), g = at0(1)
  shell(S, { w, d, floors: 2, wall: paint(0xe8e9e4, .4), band: C.blue, doors: [{ side: 'e', at: 1, w: 3 }], stairs: { x: -W + .5, z: -8 }, voids: { 1: [[6, -D + .3, W - .3, .6]] }, floor: [I.tile, I.carpet] })
  S.sign('FORSKNING & UTVECKLING', W + .08, 3.6, 1, 6, .6, Math.PI / 2, { bg: '#1f4b7a', fg: '#ffffff', glow: .7 }); S.chunk('lab0', NEAR)
  // two laboratories on either side of a corridor, all in glass
  part(S, -12.2, -1, 5.6, -1, y, { glass: true, doors: [4, 14] }); part(S, -12.2, 3, W - .4, 3, y, { glass: true, doors: [4, 14, 22] }); part(S, -12.2, -D + .4, -12.2, -1, y); part(S, 5.6, -D + .4, 5.6, -1, y, { glass: true }); part(S, 5, 3, 5, D - .4, y, { doors: [2] }); part(S, -12.2, 3, -12.2, D - .4, y)
  for (const x of [-8.4, -3.4, 1.8]) bench(S, x, y, -5.4, 1, 5.6, rnd); for (let k = 0; k < 5; k++) hood(S, -10.8 + k * 3.1, y, -D + .95, 0); for (const z of [5.6, 8.4]) bench(S, -4.4, y, z, 0, 9, rnd); for (let k = 0; k < 4; k++) shelf(S, -9.6 + k * 3.4, y, D - .65, 2, 2.6, 2.3, rnd, k % 2 === 0)
  S.sign('OKTANLABORATORIET', -8.2, y + 2.95, -.92, 3, .3, 0, DOOR); S.sign('SMÖRJMEDEL', -8.2, y + 2.95, 2.92, 2.2, .3, Math.PI, DOOR); S.sign('ALGER', 13, y + 2.95, 2.92, 1.4, .3, Math.PI, DOOR); board(S, 'periodic', 3.6, y + 1.9, D - .42, Math.PI, 2.6, 1.7)
  S.person(-6, y, -4.4, Math.PI / 2, 'work'); S.person(-2, y, 7, 0, 'work'); S.spot('flask', -6.6, y, -2.2, 'Lukta på provet', 1.4); S.box(4.4, y, 6, .7, .2, .7, I.yellow); S.pipe([[4.7, y, 9.4], [4.7, y + 2.2, 9.4], [4.2, y + 2.2, 9.4]], .03, I.green); S.lathe(4.1, y + 2.1, 9.4, [[.14, 0], [.03, .08]], I.green, { seg: 10 }); S.sign('NÖDDUSCH', 4.93, y + 2.6, 9.4, .9, .22, -Math.PI / 2, SIGN)
  // the pilot plant: a refinery of glass two storeys high
  S.box(11.3, y, -5.4, 8, .12, 7, I.grey); S.wall(11.3, -5.4, 7.4, 4.6, y, y + 8); for (const x of [7.8, 11.3, 14.8]) for (const z of [-7.6, -3.2]) S.bar(x, y, z, x, y + 8, z, .1, I.yellow); for (const q of [2.4, 4.8, 7.2]) { for (const z of [-7.6, -3.2]) S.bar(7.8, y + q, z, 14.8, y + q, z, .08, I.yellow); for (const x of [7.8, 11.3, 14.8]) S.bar(x, y + q, -7.6, x, y + q, -3.2, .08, I.yellow) }
  for (const [x, r, p] of [[9, .3, I.white], [11.3, .22, I.steel], [13.5, .34, I.white]]) { S.lathe(x, y + .6, -5.4, [[0, 0], [r * 1.7, .1], [r * 1.7, .9], [r, 1.2], [r, 6.6], [0, 7]], p, { seg: 16 }); for (let k = 0; k < 9; k++) S.lathe(x, y + 2 + k * .6, -5.4, [[r + .01, 0], [r + .05, .03], [r + .01, .06]], k % 3 ? I.steel : AMBER, { seg: 16 }); S.lathe(x, y + .75, -5.4, [[r * 1.72, .1], [r * 1.72, .5]], AMBER, { seg: 16 }) }
  for (let k = 0; k < 9; k++) { const a = 8.4 + (k * 1.7) % 5.6, b = 8.6 + (k * 2.9) % 5.4, q = 1.6 + k * .66; S.pipe([[a, y + q, -4.6 + (k % 3) * .3], [a, y + q + .8, -4.6 + (k % 3) * .3], [b, y + q + .8, -4.6 + (k % 3) * .3], [b, y + q + 1.3, -5.2]], .035 + (k % 2) * .02, [I.steel, AMBER, I.steel, TUBE][k % 4]); S.valve(a, y + q + .3, -4.6 + (k % 3) * .3, .05, I.dark, 'y') }
  S.screen('flow', 11.3, y + 1.4, -2.95, .9, .56, 0); S.box(11.3, y, -3.05, 1.1, 1.7, .16, I.panel); S.spot('pilot', 11.3, y, -1.6, 'Titta på försöksanläggningen', 1.8)
  // the algae: what the cars are to drink next, green in its tubes
  for (let k = 0; k < 4; k++) { const z = 5.2 + k * 1.75; for (let q = 0; q < 7; q++) S.lathe(10.8, y + .4 + q * .3, z, [[0, -3.6], [.1, -3.6], [.1, 3.6], [0, 3.6]], TUBE, { axis: 'x', seg: 8 }); for (const e of [-3.5, 0, 3.5]) S.box(10.8 + e, y, z, .08, 2.5, .34, I.steel); S.wall(10.8, z, 7.4, .4, y, y + 2.6) } S.spot('algae', 15.4, y, 6, 'Vinka åt algerna', 2)
  // ----- upstairs: the researchers' own rooms, microscopes, a library, and a view down into the pilot hall -----
  S.chunk('lab1', NEAR); let n = 50; for (const x of [-8.6, -4.4, -.2]) for (const z of [-8, -3.6]) { desk(S, x, g, z - .45, 2, n++); desk(S, x, g, z + .45, 0, n++) }
  part(S, -12.2, 2.4, 5, 2.4, g, { glass: true, doors: [3.4, 13] }); part(S, 5, 2.4, 5, D - .4, g, { glass: true, doors: [4.6] })
  for (const z of [5, 8.6]) { table(S, -4, g, z, 11, 1.1, I.white); for (let k = 0; k < 6; k++) { const x = -8.6 + k * 1.85; microscope(S, x, g + .76, z); chair(S, x, g, z + .95, Math.PI); if (k % 2) { S.screen('micro', x + .7, g + 1.12, z - .1, .6, .44, 0); S.box(x + .7, g + .9, z - .14, .64, .48, .04, I.dark) } flask(S, x + .4, g + .76, z + .3, k + 1) } } S.sign('MIKROSKOPI', -8.2, g + 2.95, 2.32, 2, .3, Math.PI, DOOR); S.spot('microscope', -4.9, g, 6.6, 'Titta i mikroskopet', 1.4)
  for (let k = 0; k < 4; k++) shelf(S, 6.6 + k * 2.4, g, D - .65, 2, 2.2, 2.4, rnd); sofa(S, 9, g, 7.6, 2, 2.8); sofa(S, 9, g, 4.2, 0, 2.8); round(S, 9, g, 5.9, 0, .5); conference(S, 13.2, g, 6, 3.4, 1.5); board(S, 'plan1', W - .5, g + 1.8, 6, -Math.PI / 2, 3.6, 1.6)
  for (const [x, z] of [[W - 1, 10.4], [4.2, 1.4], [-12.6, -10.4], [4.2, -10.4]]) pot(S, x, g, z); pot(S, 6.6, y, 2)
}

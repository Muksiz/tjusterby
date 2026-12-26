// The kitchen, switchboard, hearing room and printing press. All text here is on physical props.
import { group, box, round, bar, cyl, white, yellow, red, steel, dark, blue, lanterns } from '../arkivet-lib/model.js'
import { panel, sign } from '../arkivet-lib/fabrication.js'
import { actor, cup } from '../arkivet-lib/actors.js'
import { mix as soundtrack } from './plan.js'
import { ease, mix } from '../arkivet-lib/reel.js'

function room(g) {
  box(g, 0x684638, 0, -0.1, 0, 20, 0.2, 16)
  box(g, 0x807261, 0, 2, -3, 20, 5, 0.25)
  for (let i = -38; i <= 38; i++) box(g, 0x6a4830, i * 0.26, 1, -2.8, 0.24, 2, 0.08)
  for (let i = -3; i <= 3; i++) {
    box(g, dark, i * 2.7, 2.38, -2.67, 2.32, 1.52, 0.1)
    for (const x of [-0.54, 0.54]) box(g, 0x273b4e, i * 2.7 + x, 2.38, -2.61, 1.03, 1.38, 0.025)
    bar(g, dark, [i * 2.7, 2.84, -0.96], [i * 2.7, 5, -0.96], 0.01)
    cyl(g, 0xffdb83, i * 2.7, 2.84, -0.96, 0.29, 0.12)
    lanterns(g, [[i * 2.7, 2.76, -0.96]], 1.15)
  }
  box(g, 0x764024, 0, 0.736, 0, 7, 0.13, 0.98)
  for (const x of [-3, 3]) box(g, dark, x, 0.35, 0, 0.154, 0.72, 0.83)
}
function rotary(g) {
  const tel = group(g, 0, 0.803, 0)
  box(tel, 0x24252a, 0, 0.044, 0, 0.262, 0.087, 0.23)
  cyl(tel, steel, 0, 0.091, 0.026, 0.084, 0.013)
  for (let i = 0; i < 10; i++) cyl(tel, 0x15161a, 0.063 * Math.cos(0.58 * i), 0.099, 0.026 + 0.063 * Math.sin(0.58 * i), 0.012, 0.01)
  cyl(tel, white, 0, 0.1, 0.026, 0.031, 0.011)
  const handset = group(tel, 0, 0.153, -0.066)
  bar(handset, dark, [-0.14, 0, 0], [0.14, 0, 0], 0.024)
  for (const s of [-1, 1]) cyl(handset, dark, s * 0.135, -0.017, 0, 0.045, 0.086)
  for (let i = 0; i < 32; i++) round(tel, dark, -0.12 - i * 0.007, 0.013, -0.092 + 0.015 * Math.sin(i * 2), 0.023)
  return handset
}
function paper(g, title, heading, permit = false) {
  return panel(g, 0, 0, 0, 1.12, 1.35, c => {
    c.fillStyle = '#eadfc2'
    c.fillRect(0, 0, 1024, 640)
    c.fillStyle = '#1b1a1b'
    c.font = 'bold 54px Georgia, serif'
    c.textAlign = 'center'
    c.fillText(heading, 512, 78, 907)
    c.fillRect(36, 102, 952, 4)
    c.font = '600 62px Rubik'
    c.fillText(title, 512, 188, 934)
    for (let i = 0; i < 3; i++) for (let j = 0; j < 34; j++) c.fillRect(52 + 315 * i, 224 + 11 * j, 279 - 97 * (j % 6 === 5), 4)
    if (!permit) {
      c.fillStyle = '#405364'
      c.fillRect(45, 221, 611, 262)
      c.fillStyle = '#d3c7b1'
      c.fillRect(45, 416, 611, 67)
      c.fillRect(180, 340, 65, 58)
      c.fillStyle = '#242528'
      c.beginPath()
      c.moveTo(117, 388)
      c.lineTo(564, 377)
      c.lineTo(511, 431)
      c.lineTo(156, 431)
      c.fill()
      c.fillRect(211, 288, 6, 68)
      c.fillRect(483, 310, 5, 71)
    }
  })
}
export function interiors(stage) {
  const kitchen = stage(),
    meeting = stage(),
    print = stage(),
    hall = stage()
  room(kitchen)
  room(meeting)
  const son = actor(kitchen, 0.52, -0.72),
    dad = actor(kitchen, -0.15, -0.72, 2, 'office'),
    phone = rotary(kitchen)
  cup(kitchen, 0.45, 0.803, -0.12)
  const reporter = actor(kitchen, -0.15, -0.72, 1, 'office')
  const clerk = actor(kitchen, -0.15, -0.72, 0)
  const journalist = sign(kitchen, 'REDAKTION', 0.54, 2.12, -2.36, 2.3, 0.44)
  const portOffice = sign(kitchen, 'HAMNKONTOR', 0.54, 2.12, -2.36, 2.4, 0.44)
  const fork = group(dad.arms[0], 0, -0.61, 0)
  bar(fork, steel, [0, 0, 0], [0, -0.2, 0], 0.01)
  for (let j = 0; j < 3; j++) bar(fork, steel, [j * 0.012, -0.19, 0], [j * 0.012, -0.24, 0], 0.004)
  const directors = Array.from({ length: 7 }, (_, i) => {
    const x = (i - 3) * 0.875
    cup(meeting, x - 0.26, 0.803, -0.26)
    return actor(meeting, x, -0.74, i, 'office')
  })
  const candles = group(meeting),
    mics = group(meeting)
  for (let j = -2; j <= 2; j++) {
    cyl(candles, white, j, 0.97, 0.17, 0.028, 0.34)
    round(candles, yellow, j, 1.17, 0.17, 0.025, 0.077, 0.025)
    lanterns(candles, [[j, 1.185, 0.17]], 0.53)
    bar(mics, steel, [j * 0.22, 0.8, 0.18], [j * 0.14, 1.21, -0.12], 0.013)
    round(mics, [blue, red, dark, blue, dark][j + 2], j * 0.14, 1.22, -0.13, 0.098, 0.098, 0.16)
  }
  const company = sign(meeting, 'NÄSTE', 0, 2.23, -2.46, 2.59, 0.66)
  const hammer = group(meeting, 0.35, 0.9, -0.22)
  cyl(meeting, 0x3e1f14, 0, 0.832, -0.22, 0.14, 0.059)
  bar(hammer, 0x482618, [0, 0, 0], [-0.35, 0, 0], 0.019)
  cyl(hammer, 0x49271c, -0.35, 0.037, 0, 0.068, 0.15)
  cyl(hammer, yellow, -0.35, 0.037, 0, 0.07, 0.044)
  box(print, 0x38414a, 0, 0, -0.22, 7, 5, 0.27)
  const front = paper(print, 'HEMLIG LAST TILL ENSKERI', 'Morgonbladet     15.3.1975')
  const swede = paper(print, 'GIFT PÅ VÄG MOT AFRIKA', 'Kvällsposten')
  const form = paper(print, 'Ansökan om tillstånd', 'NÄSTE     19.3.1975', true)
  const stamp = sign(print, 'HEMLIG', 0, -0.075, 0.03, 0.77, 0.17, 0, '#a1241a')
  stamp.rotation.z = 0.19
  for (let j = -1; j <= 1; j += 2) {
    bar(print, steel, [-2, j * 0.704, 0.074], [2, j * 0.704, 0.074], 0.129)
    for (let i = -4; i <= 4; i++) bar(print, dark, [i * 0.25, j * 0.704, 0.074], [i * 0.25 + 0.059, j * 0.704, 0.074], 0.133)
  }
  box(hall, 0x755136, 0, -0.1, 0, 14, 0.2, 12)
  for (const x of [-3, 3]) box(hall, 0x979789, x, 2, -1, 4.4, 4, 0.23)
  box(hall, dark, 0, 1.58, -2, 3, 4, 0.2)
  const door = group(hall, -0.81, 0, -1)
  box(door, 0x57301a, 0.81, 1.7, 0, 1.63, 3.4, 0.15)
  round(door, yellow, 1.43, 1.1, 0.14, 0.128)
  const signs = ['KÖPENHAMN', 'BRASÍLIA', 'LAS PALMAS', 'GIBRALTAR'].map(s => sign(door, s, 0.81, 1.97, 0.1, 1.42, 0.27))
  const closed = sign(door, 'STÄNGT', 0.81, 1.5, 0.1, 1.1, 0.32, 0, '#962f22')
  const ambassador = actor(hall, -0.49, 0.07, 1, 'office', 2.4)
  return ({ name, t, p, view }) => {
    switch (name) {
      case 'son':
      case 'call':
      case 'office':
      case 'phone':
      case 'question':
      case 'tip': {
        reporter.g.visible = journalist.visible = ['question', 'tip'].includes(name)
        clerk.g.visible = portOffice.visible = ['office', 'phone'].includes(name)
        dad.g.visible = !reporter.g.visible && !clerk.g.visible
        const speaker = reporter.g.visible ? reporter : clerk.g.visible ? clerk : dad
        son.g.visible = name === 'son'
        son.head.rotation.y = -0.83 * ease(p * 3)
        speaker.head.rotation.y = name === 'son' ? ease(p * 2) : 0.28 * Math.sin(t)
        fork.visible = name === 'son'
        const lift = name === 'call' ? ease((p - 0.25) * 2) : ['question', 'tip'].includes(name) ? 1 : 0
        phone.position.set(...mix([0, 0.153, -0.066], [0.061, 0.74, -0.517], lift))
        phone.rotation.z = lift * 1.25
        speaker.arms[0].rotation.x = name === 'office' ? -1.49 : name === 'son' ? -0.83 - 0.96 * (1 - p) : -0.37
        speaker.arms[0].rotation.z = name === 'office' ? -1.29 : 0
        const arm = speaker.arms[1]
        arm.rotation.x = name === 'phone' ? -0.44 - 0.58 * ease(p * 3) : -1.06 - lift * 1.23
        arm.rotation.z = -0.12 + lift * 0.19
        arm.scale.y = 1 - lift * 0.56
        const close = name === 'phone'
        return view(
          kitchen,
          close ? [0.34, 1.26, 0.59] : [0.49 - p * 0.44, 1.48, name === 'son' ? 1.39 : 1.49],
          close ? [0, 0.94, -0.09] : [son.g.visible ? 0.12 : -0.12, name === 'call' ? 1.18 : 1.38, -0.6],
          close ? 35 : 39,
          { light: name === 'tip' ? 0.08 : 0.54 },
        )
      }
      case 'dinner':
      case 'board':
      case 'vote':
      case 'briefing':
      case 'lie':
      case 'gavel': {
        candles.visible = name === 'dinner'
        mics.visible = ['briefing', 'lie'].includes(name)
        company.visible = !['gavel', 'vote'].includes(name)
        directors.forEach((man, i) => {
          man.arms[1].rotation.x = ['vote', 'board'].includes(name) ? -2.95 * ease(3 * p - i * 0.14) : -0.61
          man.head.rotation.y = 0.34 * Math.sin(t * 2 + i)
        })
        hammer.visible = name === 'gavel'
        hammer.rotation.z = -1.24 * (1 - ease((t - planImpact + 0.22) / 0.22))
        if (hammer.visible) return view(meeting, [0.22, 1.13, 0.68], [0.075, 1.038, -0.22], 32)
        return view(meeting, mics.visible ? [0.36 - 0.61 * p, 1.39, 1.54] : [3 - p * 6, 1.67, 4.39], [0, 1.48, -0.68], 40, {
          light: candles.visible ? 0.12 : 0.64,
        })
      }
      case 'press':
      case 'sweden':
      case 'permit':
        front.visible = name === 'press'
        swede.visible = name === 'sweden'
        form.visible = name === 'permit'
        stamp.visible = form.visible && t >= 76.4
        front.position.y = -1.5 * (1 - ease(p * 4))
        return view(print, [0.05 - 0.12 * p, 0.27, 1.4], [0, 0.167, 0], 39, { roll: 0.076 - 0.13 * p })
      default: {
        const id = { embassy: 0, brazil: 1, open: 1, palmas: 2, gibraltar: 3 }[name]
        signs.forEach((s, i) => (s.visible = i === id))
        closed.visible = id >= 2 && p > 0.39
        door.rotation.y = name === 'open' ? 1.4 * ease(p) : 0
        ambassador.g.visible = id < 2
        ambassador.g.position.x = name === 'embassy' ? -1 + 4 * p : -0.72 + 0.65 * door.rotation.y
        ambassador.g.rotation.y = name === 'embassy' ? 1.35 : 2.52
        ambassador.walk(name === 'embassy' ? t * 12 : 0)
        return view(hall, [0.38, 1.6, 2.6], [0, 1.48, -0.74], id >= 2 ? 28 : 42)
      }
    }
  }
}
const planImpact = soundtrack.stop

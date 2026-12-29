// The starting gift buys exactly four tractors. Later a lobster and an envelope
// find their way onto the same desk. The seal is the town's, from the summer film.
import { family } from './family.js'
import { IMPACT, fleetStart } from './edit.js'
import { T, PI, sin, cos, node, range, lit, form, slab, finish, bitmap, shot, walnut, brass, drum } from '../../trailer/art/workshop.js'
import { candle, throne, supper, cutlery, glassware, stamp, seal } from '../../trailer/art/table.js'
import { folder, cup, pencil, spectacles } from '../../trailer/art/props.js'
import { DONATION } from '../../../src/tycoon/game.js'
import * as machine from '../../../src/assets/vehicles/traktor.js'
import { contact } from './shadow.js'

export function tractor(p) {
  const q = node(p)
  form(q, machine.rest, finish(0xffffff, .52, .12, { vertexColors: true }))
  form(q, machine.front, lit(0xffedb5))
  form(q, machine.rear, lit(0xff361b))
  form(q, machine.blink, lit(0xfd8c11))
  contact(q, 0, .012, 0, 7.3, 4)
  return q
}
function printed(p, w, h, draw) {
  const map = bitmap(1536, Math.round(1536 * h / w), draw)
  const sheet = form(p, new T.PlaneGeometry(w, h), finish(0xffffff, .85, 0, { map }))
  sheet.rotation.x = -PI / 2
  return sheet
}
function receipt(g, w, h) {
  g.fillStyle = '#e5eed1'
  g.fillRect(0, 0, w, h)
  g.strokeStyle = '#28685f25'
  g.lineWidth = 2
  for (let i = 0; i < 145; i++) {
    g.beginPath()
    g.ellipse(760, 330, 930, 224, i * .027, 0, 2 * PI)
    g.stroke()
  }
  g.lineWidth = 7
  g.strokeStyle = '#17493d'
  g.strokeRect(21, 21, w - 42, h - 42)
  g.lineWidth = 2
  g.strokeRect(34, 34, w - 68, h - 68)
  g.fillStyle = '#103831'
  g.font = '800 52px Inter'
  g.fillText('FAMILJEN', 72, 111)
  g.font = '500 46px Inter'
  g.fillText('000 745', 1270, 111)
  g.font = '400 212px "Alfa Slab One"'
  g.textAlign = 'center'
  g.fillText(DONATION + ' €', w / 2, h * .6)
  g.font = '800 48px Inter'
  g.fillText('EN LITEN DONATION', w / 2, h - 91)
}
export function townHall(p, { key, rim, sky }) {
  key.color.setHex(0xffdfbb)
  key.intensity = 1.7
  rim.color.setHex(0xffad6c)
  sky.intensity = .94
  p.background = new T.Color(0x190f1a)
  slab(p, 0x423139, 0, .35, -1.6, 6, 3.2, .08)
  for (let i = -10; i <= 10; i++) slab(p, walnut, i * .25, .48, -1.53, .032, 2, .06)
  slab(p, walnut, 0, -.055, 0, 2.45, .11, 1.18, .043)
  for (let i = -1; i < 2; i++) throne(p, i * .8, -.86)
  for (const x of [-.79, .79]) throne(p, x, 1.15, PI)
  const lights = [-.52, .52].map(x => candle(p, x, -.29, false))
  for (const x of [-.79, .79]) {
    folder(p, x, 0, -.12, x * .2)
    contact(p, x, .001, -.12, .48, .54)
    glassware(p, x - .07, .16)
    cup(p, x + .08, 0, .22)
  }
  pencil(p, -.38, 0, .18, 1.2)
  spectacles(p, .4, .005, .25, .75)
  const paper = node(p, 0, .003, 0)
  printed(paper, .56, .26, receipt)
  const handoff = family(p, paper)
  const gift = node(p), dinner = node(p)
  const fleet = range(4, i => {
    const m = tractor(gift)
    m.rotation.y = -1.02
    m.position.x = (i - 1.5) * .158
    return m
  })
  const coins = range(32, i => {
    const c = node(gift)
    drum(c, brass, 0, 0, 0, .015, .003)
    drum(c, 0xffca49, 0, 0, 0, .012, .0032)
    slab(c, brass, 0, .0016, 0, .0028, .0004, .014)
    c.position.set((.31 + .12 * sin(i * 42)) * (i % 2 ? 1 : -1), 0, cos(i * 14) * .27)
    return c
  })
  const food = supper(dinner)
  cutlery(food.dish, 0, 0)
  contact(food.dish, 0, .001, 0, .54, .48)
  const pen = stamp(dinner), mark = seal(dinner)
  mark.position.set(.13, .004, .015)
  const under = node(dinner, 0, .01, 0)
  const vote = printed(dinner, .48, .25, (g, w, h) => {
    g.fillStyle = '#fff6db'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#252d45'
    g.font = '800 105px Inter'
    g.fillText('FULLMÄKTIGE', 76, 158)
    g.fillRect(78, 201, w - 156, 8)
    g.font = '500 74px Inter'
    g.fillText('Röstning', 78, 348)
    g.font = '800 101px Inter'
    g.fillText('3 JA     2 NEJ', 78, 501)
    g.fillRect(78, h - 126, w - 156, 5)
  })
  vote.position.y = .003
  for (let i = 0; i < 5; i++) slab(under, 0xe9ae6b, 0, .003 * i, 0, .18, .003, .095).rotation.y = .12 * i
  const flap = printed(under, .181, .093, (g, w, h) => {
    g.fillStyle = '#ffcb81'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#d29340'
    g.beginPath()
    g.moveTo(0, 0); g.lineTo(w / 2, h * .65); g.lineTo(w, 0)
    g.fill()
    g.fillStyle = '#a72b15'
    g.beginPath()
    g.arc(w / 2, h * .6, 90, 0, PI * 2); g.fill()
  })
  flap.position.y = .014
  return (cam, id, u, t) => {
    const before = ['offer', 'gift', 'fleet', 'council'].includes(id)
    gift.visible = id === 'fleet'
    dinner.visible = !before
    paper.visible = before && id !== 'council'
    under.visible = id === 'envelope'
    vote.visible = id !== 'dinner'
    under.position.x = -.35 + .84 * u
    under.rotation.y = u * .58 - .25
    lights.forEach(c => c.burn(t))
    food.dish.visible = id === 'dinner'
    food.stir(t * 2)
    mark.visible = t >= IMPACT
    pen.position.set(.13, .004 + Math.min(.38, 4 * (t - IMPACT) ** 2), .015)
    pen.visible = id === 'approved'
    handoff(cam, id, u)
    if (id === 'fleet') {
      shot(cam, [.31 - .58 * u, .17 + .14 * u, .59 + .16 * u], [0, .07, 0], 37, -.045)
    } else if (id === 'dinner') {
      shot(cam, [.3 - .5 * u, .41 - .22 * u, .42 + .08 * u], [0, .045, 0], 37)
    } else if (!before) {
      const x = id === 'approved' ? .015 : 0
      shot(cam, [x + .02, .45 - .055 * u, .13 - u * .08], [x, 0, .016], 39, -.14)
    }
    fleet.forEach((m, i) => {
      const dt = t - fleetStart - .5 * i
      m.visible = dt >= 0
      m.scale.setScalar(.032 * Math.min(1, Math.max(0, dt * 7)))
      m.position.y = .003 + Math.max(0, .16 - 2.9 * dt ** 2) + (dt > .235 ? .012 * Math.max(0, sin((dt - .235) * 24)) * Math.exp(-7 * (dt - .235)) : 0)
      m.position.z = .04 * Math.max(0, dt - .3)
    })
    coins.forEach((c, i) => {
      const dt = t - fleetStart - i * .063
      c.visible = dt > 0
      c.rotation.x = Math.min(1, Math.max(0, dt * 1.88)) * PI * 6
      c.position.y = .005 + Math.max(0, 2.5 * dt * (.53 - dt))
    })
  }
}

// A freshly typeset front page spins off the press. The lower half flies past
// the lens as the story cuts to the actual blockade.
export function frontPage(p, { random }) {
  const daily = printed(p, 1, 1.32, (g, w, h) => {
    g.fillStyle = '#f1ead4'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#161e2a'
    g.textAlign = 'center'
    g.font = '400 159px "Alfa Slab One"'
    g.fillText('Borgåbladet', w / 2, 205)
    g.fillRect(56, 246, w - 112, 11)
    g.fillRect(56, 340, w - 112, 4)
    g.font = '800 45px Inter'
    g.fillText('ÖSTRA NYLAND      •      EXTRAUPPLAGA      •      NR 745', w / 2, 317)
    g.fillStyle = '#b12b1c'
    g.font = '800 157px Inter'
    g.fillText('STOPP PÅ E18', w / 2, 549)
    g.fillStyle = '#161e2a'
    g.font = '800 65px Inter'
    g.fillText('Traktorer blockerar motorvägen', w / 2, 662)
    g.fillRect(56, 720, w - 112, 5)
    for (let i = 0; i < 4; i++) for (let y = 770; y < h; y += 26) {
      for (let x = 0; x < 280;) {
        const word = 17 + 50 * random()
        g.fillRect(61 + i * 360 + x, y, word, 13)
        x += word + 7
      }
    }
  })
  return (cam, id, u) => {
    const k = (1 - u) ** 9
    daily.rotation.order = 'YXZ'
    daily.rotation.y = k * 5 + .11 - .16 * u
    shot(cam, [0, 1.12 + 1.3 * k - u * .32, -.36 + .13 * u], [0, 0, -.37], 38)
  }
}

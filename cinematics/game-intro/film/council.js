// The family offers its donation and later meets for dinner at the same table.
import { family } from './family.js'
import { T, PI, node, form, slab, finish, bitmap, shot, walnut } from '../../trailer/art/workshop.js'
import { candle, throne, supper, cutlery, glassware } from '../../trailer/art/table.js'
import { folder, cup, pencil, spectacles } from '../../trailer/art/props.js'
import { DONATION } from '../../../src/tycoon/game.js'
import { contact } from './shadow.js'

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
  const dinner = node(p)
  const food = supper(dinner)
  cutlery(food.dish, 0, 0)
  contact(food.dish, 0, .001, 0, .54, .48)
  return (cam, id, u, t) => {
    dinner.visible = id === 'dinner'
    paper.visible = id === 'offer' || id === 'gift'
    lights.forEach(c => c.burn(t))
    handoff(cam, id, u)
    if (dinner.visible) {
      food.stir(t * 2)
      shot(cam, [.3 - .5 * u, .41 - .22 * u, .42 + .08 * u], [0, .045, 0], 37)
    }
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

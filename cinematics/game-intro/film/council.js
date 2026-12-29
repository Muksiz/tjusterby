// The family offers its donation and later meets for dinner at the same table (reel.js).
// Rich candlelit Nordic manor chamber with recessed oak wall panelling, gilded heritage painting,
// brass sconces, dripping candle wax, polished walnut table grain, shadows, dust motes & bounced env light.
import { family } from './family.js'
import { T, PI, node, form, slab, drum, oval, finish, lit, mist, motes, light, bitmap, shot, surfaceMat, sin, cos } from '../../trailer/art/workshop.js'
import { candle, throne, supper, cutlery, glassware } from '../../trailer/art/table.js'
import { folder, cup, pencil, spectacles } from '../../trailer/art/props.js'
import { DONATION } from '../../../src/tycoon/game.js'
import { contact } from './shadow.js'
import { setupInteriorCinema } from './setkit.js'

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

// Dark brooding oil seascape painting in a gilded frame for the manor council chamber wall.
function manorPainting(parent, x, y, z) {
  const g = node(parent, x, y, z)
  const gold = finish(0xc49a42, .34, .76)
  slab(g, gold, 0, 0, -.02, 1.56, 1.04, .06)
  slab(g, finish(0x7c5a22, .45, .65), 0, 0, .005, 1.44, .92, .03)
  const tex = bitmap(512, 320, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h)
    gr.addColorStop(0, '#141926'); gr.addColorStop(.48, '#38303c'); gr.addColorStop(.62, '#7c4c38'); gr.addColorStop(1, '#121822')
    c.fillStyle = gr; c.fillRect(0, 0, w, h)
    // Moody silhouetted refinery & archipelago horizon in old-master chiaroscuro
    c.fillStyle = '#0c1018'
    c.fillRect(0, h * .58, w, h * .42)
    for (const [sx, sh] of [[120, 62], [150, 48], [320, 74], [355, 52]]) c.fillRect(sx, h * .58 - sh, 10, sh)
    c.fillStyle = 'rgba(255,155,72,0.55)'
    c.beginPath(); c.arc(325, h * .58 - 82, 16, 0, PI * 2); c.fill()
  })
  form(g, new T.PlaneGeometry(1.36, .84), finish(0xffffff, .68, .05, { map: tex }), 0, 0, .025)
  return g
}

// Melted dripping wax collar & teardrops pooling around a brass candlestick base.
function waxDrips(parent, x, z) {
  const wax = finish(0xefe4cc, .52, 0)
  oval(parent, wax, x, .006, z, .072, .01, .068)
  oval(parent, wax, x + .036, .005, z + .032, .026, .007, .024)
  oval(parent, wax, x - .032, .005, z + .036, .022, .006, .02)
  for (let i = 0; i < 4; i++) {
    const a = i * 1.65 + .4
    oval(parent, wax, x + cos(a) * .018, .125 + (i % 2) * .016, z + sin(a) * .018, .006, .022 + (i % 3) * .006, .006)
  }
}

// Pleated heavy burgundy velvet drapery hanging along the chamber side walls.
function drape(parent, x, y, z, w, h, ry = 0) {
  const geo = new T.PlaneGeometry(w, h, 28, 12)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i), py = pos.getY(i)
    pos.setZ(i, .09 * sin(px * 11) + .035 * cos(px * 23 + py * 1.2))
  }
  geo.computeVertexNormals()
  const mat = surfaceMat(0x4a1620, 'linen', 3, .92, .004)
  mat.side = T.DoubleSide
  const m = form(parent, geo, mat, x, y, z)
  m.rotation.y = ry
  return m
}

export function townHall(p, ctx) {
  const { key, rim, sky } = ctx
  const interior = setupInteriorCinema(p, ctx, {
    exposure: 1.06,
    envIntensity: .55,
    far: 40,
    middle: new T.Vector3(0, .65, -.2),
  })
  p.background = new T.Color(0x140c16)
  p.fog = new T.FogExp2(0x140c16, .085)

  // Warm overhead chandelier key with soft shadows + cool velvet rim
  key.color.setHex(0xffd7a4)
  key.intensity = 2.0
  key.position.set(1.2, 3.6, 1.8)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  Object.assign(key.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4, near: .3, far: 12 })
  key.shadow.bias = -.0003
  key.shadow.normalBias = .012
  key.shadow.camera.updateProjectionMatrix()
  rim.color.setHex(0xffa460)
  rim.intensity = .75
  rim.position.set(-2.4, 2.2, -1.2)
  sky.color.setHex(0x523b4a)
  sky.groundColor.setHex(0x281814)
  sky.intensity = .55

  // ---------- 1. Rich Dark Oak Panelled Manor Chamber (Wainscoting, Recessed Panels, Painting, Sconces, Drapes) ----------
  const darkWalnut = surfaceMat(0x3a2219, 'oak', 2, .38, .012)
  const trimWood = surfaceMat(0x2a1711, 'oak', 2, .45, .01)
  const plasterWall = surfaceMat(0x3b2c33, 'stucco', 3, .88, .014)
  const brassMat = finish(0xd4a84c, .26, .84)

  // Back & side walls with dark wallpaper/plaster above oak wainscoting + crown & chair rail mouldings
  slab(p, plasterWall, 0, .85, -1.68, 6.8, 3.8, .1)
  for (const s of [-1, 1]) slab(p, plasterWall, s * 3.1, .85, 0, .1, 3.8, 4.8)
  // Dark oak wainscoting dado & recessed moulded panels across back wall
  slab(p, darkWalnut, 0, -.32, -1.61, 6.4, 1.35, .06)
  slab(p, trimWood, 0, .38, -1.58, 6.4, .09, .12) // chair rail
  slab(p, trimWood, 0, 2.15, -1.58, 6.4, .14, .14) // crown moulding
  for (let i = -3; i <= 3; i++) {
    const px = i * .82
    slab(p, trimWood, px, .92, -1.6, .085, 2.65, .09) // pilaster
    if (i < 3) {
      const mx = px + .41
      // Recessed upper framed panel borders
      slab(p, trimWood, mx, 1.82, -1.62, .64, .045, .05)
      slab(p, trimWood, mx, .54, -1.62, .64, .045, .05)
      slab(p, trimWood, mx - .3, 1.18, -1.62, .045, 1.28, .05)
      slab(p, trimWood, mx + .3, 1.18, -1.62, .045, 1.28, .05)
    }
  }
  // Gilded painting & antique brass wall sconces with warm glowing shades flanking the council!
  manorPainting(p, 0, 1.25, -1.56)
  for (const sx of [-1.25, 1.25]) {
    drum(p, brassMat, sx, 1.15, -1.58, .055, .18)
    slab(p, brassMat, sx, 1.12, -1.5, .03, .03, .16)
    drum(p, lit(0xffcf7a, 2.6), sx, 1.25, -1.43, .055, .16)
    const sh = mist(p, 0xffaa4c, sx, 1.26, -1.4, .85, .75, .42)
    sh.material.blending = T.AdditiveBlending
    light(p, 0xffb25a, 2.2, sx, 1.25, -1.25)
  }
  // Heavy burgundy velvet drapery framing the far left and right edges of the room
  drape(p, -2.55, .9, -1.35, 1.1, 3.4, .18)
  drape(p, 2.55, .9, -1.35, 1.1, 3.4, -.18)

  // ---------- 2. Polished Beveled Walnut Council Table with Wood Grain, Brass Trim & Wax Drips ----------
  const tableTop = surfaceMat(0x522e20, 'oak', 1.4, .19, .006)
  slab(p, tableTop, 0, -.05, 0, 2.52, .10, 1.24, .038)
  slab(p, trimWood, 0, -.12, 0, 2.38, .09, 1.08) // table apron under bevel
  slab(p, brassMat, 0, -.002, .57, 2.36, .004, .012) // subtle brass inlay strip along front edge
  slab(p, brassMat, 0, -.002, -.57, 2.36, .004, .012)
  for (let i = -1; i < 2; i++) throne(p, i * .8, -.86)
  for (const x of [-.79, .79]) throne(p, x, 1.15, PI)

  const lights = [-.52, .52].map(x => {
    waxDrips(p, x, -.29)
    return candle(p, x, -.29, false)
  })
  // Warm candle glow sprites & subtle flickering point lights right above the candle flames
  const candleLights = [-.52, .52].map(x => light(p, 0xff9f44, 1.8, x, .36, -.29))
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

  // Floating golden dust motes drifting lazily through the warm candlelit chamber air
  const dust = motes(p, 0xffdfa8, .014, 110, (i, t) => [
    sin(i * 3.7 + t * .18) * 1.4,
    .2 + ((i * .29 + t * .045) % 1.45),
    -.9 + cos(i * 2.3 + t * .15) * .9,
  ])

  // Bake self-bounced indoor environment reflections once the room is furnished!
  interior.bakeEnv()

  return (cam, id, u, t) => {
    dinner.visible = id === 'dinner'
    paper.visible = id === 'offer'
    lights.forEach(c => c.burn(t))
    candleLights.forEach((l, i) => { l.intensity = 1.65 + .35 * sin(t * 11 + i * 2.4) + .18 * cos(t * 19 + i) })
    dust(t)
    handoff(cam, id, u)
    if (dinner.visible) {
      food.stir(t * 2)
      shot(cam, [.3 - .5 * u, .41 - .22 * u, .42 + .08 * u], [0, .045, 0], 37)
    }
  }
}

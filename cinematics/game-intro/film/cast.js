// Reused scenes from other in-game cinematics: Bensas dag and Under raffinaderiet,
// upgraded with cinema lighting, shadows, bounced env reflections, cloth folds, audience & readable gauges for reel.js.
import { batch } from '../../arkivet-lib/model.js'
import { T, PI, node, form, slab, drum, hoop, rod, tube, oval, finish, lit, mist, motes, light, bitmap, surfaceMat, shot, mix, sin, cos } from '../../trailer/art/workshop.js'
import { mould } from '../../trailer2/art/many.js'
import { robeMesh } from '../../under-the-refinery/cult.js'
import { builder } from '../../under-the-refinery/builder.js'
import { trophyCup } from '../../under-the-refinery/municipal.js'
import { buildAbyss, greatDrop } from '../../under-the-refinery/abyss.js'
import { createBensa } from '../../bensas-day/bensa.js'
import { buildConsole } from '../../bensas-day/sets.js'
import { setupInteriorCinema } from './setkit.js'

// Fit the same anonymous robes as the council to the hall's seated poses.
// The aisle camera turns each hood independently of its shoulders.
export function congregation(p, count) {
  const spill = new T.DirectionalLight(0xb9cafa, 1.8)
  spill.position.set(-2, 4, 5)
  p.add(spill)
  const robe = robeMesh({ empty: true })
  const hood = robe.userData.hood
  hood.removeFromParent()
  const cast = (part, neck) => mould(g => {
    part.rotation.y = PI
    part.scale.setScalar(.81)
    part.position.set(0, neck, 0)
    g.add(part)
  })(p, count, () => {})
  return { bodies: cast(robe, 0), heads: cast(hood, -.04) }
}

// Sculpted deep-pleated velvet theater curtains replacing flat stage slabs.
function velvetCurtain(parent, x, y, z, w, h, ry = 0, depth = .12) {
  const geo = new T.PlaneGeometry(w, h, 42, 16)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i), py = pos.getY(i)
    const fold = depth * sin(px * 7.8) + depth * .35 * cos(px * 16.5 + py * .6)
    pos.setZ(i, fold)
  }
  geo.computeVertexNormals()
  const mat = surfaceMat(0x6e1522, 'linen', 4, .92, .005)
  mat.side = T.DoubleSide
  const m = form(parent, geo, mat, x, y, z)
  m.rotation.y = ry
  return m
}

// The same stage in both directions. The red velvet, birch slats, suspended speakers,
// conference desk and lighting bridge follow the refinery's lecture hall (oilhalls.js).
export function auditorium(p, award = false) {
  const room = node(p, 0, .34, -7.5)
  const oak = surfaceMat(0x875332, 'oak', 2, .4)
  const steel = finish(0x262832, .4, .58)
  const gold = finish(0xd29547, .28, .76)
  slab(room, oak, 0, -.17, 0, 10.9, .34, 2.96)
  slab(room, gold, 0, -.08, 1.49, 10.9, .025, .02)
  slab(room, 0x141c27, 0, 2.7, -1.39, 11, 5.4, .1)
  for (const s of [-1, 1]) {
    velvetCurtain(room, s * 4.12, 2.5, -1.12, 2.54, 5, 0, .16)
    for (let j = 0; j < 12; j++) slab(room, oak, s * 5.45, 2.54, -1.15 + j * .32, .12, 5, .19)
    for (let j = 0; j < 4; j++) {
      const y = 3.28 + j * .39
      slab(room, steel, s * 4.74, y, .96, .64, .37, .49, .03)
      for (const dx of [-.14, .14]) drum(room, 0x13181a, s * 4.74 + dx, y, 1.21, .12, .02, 'z')
    }
    const lamp = light(room, 0xff8741, 6, s * 3.65, .34, -.6)
    lamp.distance = 4
    for (let j = 0; j < 2; j++) {
      const x = s * (1.7 + .78 * j)
      slab(room, steel, x, .13, 1.22, .5, .24, .33, .035)
      slab(room, lit(0xffcd86, 2), x, .22, 1.31, .37, .025, .085)
    }
  }
  for (const y of [4.67, 4.93]) rod(room, steel, .045, [-5.4,y,.8], [5.4,y,.8])
  for (let i = -10; i <= 10; i++) {
    rod(room, steel, .02, [i * .5, 4.67, .8], [i * .5 + .5, 4.93, .8])
    if (i % 3) continue
    drum(room, steel, i * .5, 4.5, .8, .14, .32)
    drum(room, lit(0xffebc3, 3), i * .5, 4.33, .8, .117, .01)
  }
  const screen = bitmap(2048, 888, (g, w, h) => {
    const bg = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, 1200)
    bg.addColorStop(0, '#274963'); bg.addColorStop(1, '#101e34')
    g.fillStyle = bg; g.fillRect(0, 0, w, h)
    g.lineWidth = 5
    for (let i = 0; i < 18; i++) {
      g.strokeStyle = 'rgba(125,212,214,.23)'
      g.beginPath(); g.moveTo(0, 600 + i * 19)
      g.bezierCurveTo(900, 350 + i * 38, 1250, 1300 - i * 32, w, 320 + i * 26); g.stroke()
    }
    if (award) {
      g.textAlign = 'center'
      g.fillStyle = '#ffdb91'; g.font = '600 167px Rubik'
      g.fillText('ÅRETS FÖRETAGARE', w / 2, 284)
      g.fillStyle = '#fff4da'; g.font = '600 100px Rubik'
      g.fillText('Alla har samma möjligheter.', w / 2, 448)
    }
  })
  slab(room, steel, 0, 2.76, -1.25, 5.98, 2.65, .12)
  form(room, new T.PlaneGeometry(5.82, 2.53), new T.MeshBasicMaterial({ map: screen }), 0, 2.76, -1.17)
  light(room, 0xabcfff, 6, 0, 2.35, -.96)
  // Oak acoustic battens under the screen, with a recessed brass picture light.
  for (let j = -34; j <= 34; j++) {
    const x = j * .084
    slab(room, oak, x, .71, -1.285, .055, 1.42, .075 + .018 * cos(j * .76))
  }
  for (const y of [1.435, 4.085]) slab(room, gold, 0, y, -1.176, 5.86, .018, .033)
  slab(room, lit(0xffcf82, 1.25), 0, 1.416, -1.193, 5.67, .009, .018)
  for (const side of [-1, 1]) {
    const x = 1.42 * side
    const wash = light(room, 0xffac56, 1.3, x, 1.28, -.99)
    wash.distance = 1.5
    for (let j = 0; j < 3; j++) {
      const rail = node(room, side * (2.56 + j * .068), 2.57, -.8)
      drum(rail, gold, 0, 0, 0, .012, 4.72)
      for (let k = 0; k < 10; k++) drum(rail, lit(0xffcd86, 1.7), 0, k * .46 - 2.07, 0, .013, .055)
    }
  }
  // Microphones and water glasses for three absent panelists.
  const table = node(room, -3.2, 0, -.06)
  slab(table, oak, 0, .76, 0, 2.6, .06, .82)
  slab(table, 0x652328, 0, .38, .32, 2.48, .74, .05)
  for (const x of [-.8, 0, .8]) {
    slab(table, 0x75232a, x, .69, -.54, .58, .81, .1, .045)
    rod(table, steel, .012, [x, .78, .1], [x, 1.04, -.12])
    oval(table, 0x252326, x, 1.05, -.13, .031, .031, .054)
    drum(table, 0x7d928e, x + .21, .86, 0, .045, .14)
    slab(table, 0xeee9da, x - .18, .8, .03, .22, .01, .31)
  }
  const lectern = node(room, 0, 0, .51)
  slab(lectern, oak, 0, .54, 0, .94, 1.08, .51)
  for (let j = -6; j <= 6; j++) slab(lectern, 0x664029, j * .067, .53, .265, .039, .98, .034)
  slab(lectern, gold, 0, 1.08, 0, 1.05, .048, .61)
  slab(lectern, oak, 0, 1.12, 0, 1.06, .043, .62)
  tube(lectern, steel, .012, [-.34, 1.11, .13], [-.34, 1.35, .08], [-.15, 1.46, -.2])
  oval(lectern, 0x101419, -.15, 1.46, -.2, .037, .033, .064)
  for (const side of [-1, 1]) {
    slab(lectern, gold, side * .453, .542, .258, .011, 1.01, .022)
    slab(lectern, oak, side * .49, .55, 0, .05, 1.07, .54, .012)
  }
  drum(lectern, steel, -.34, 1.15, .13, .047, .023)
  for (let i = 0; i < 4; i++) drum(lectern, i === 3 ? gold : steel, -.34, 1.166 + i * .009, .125, .024 - .002 * i, .007)
  for (let j = 0; j < 4; j++) slab(lectern, 0xe7dfc8, -.06, 1.146 + .002 * j, .02, .285, .002, .22).rotation.y = j * .055
  const tumbler = finish(0xbde4ec, .15, .2, { transparent: true, opacity: .38 })
  drum(lectern, tumbler, .36, 1.215, .02, .039, .14)
  for (const y of [1.15, 1.23, 1.285]) hoop(lectern, tumbler, .36, y, .02, .039, .003, 'y')
  if (!award) return
  const winner = builder(room), arm = winner.arms[1], cup = node(arm, 0, -.6, 0)
  trophyCup(cup)
  // Rolled rim, beaded foot and chased flutes on the gold bowl.
  for (const [y, r] of [[-.105, .104], [-.08, .104], [.078, .032], [.106, .034], [.346, .143]]) hoop(cup, gold, 0, y, 0, r, .005, 'y')
  for (let i = 0; i < 24; i++) {
    const a = i * PI / 12
    rod(cup, gold, .003, [.092 * sin(a), .183, .092 * cos(a)], [.128 * sin(a), .266, .128 * cos(a)])
  }
  for (const side of [-1, 1]) {
    slab(winner.g, 0x462e29, .065 * side, 1.262, .11, .038, .196, .016).rotation.z = -.32 * side
    drum(winner.arms[side > 0 ? 1 : 0], 0xf6e6ce, 0, -.54, 0, .049, .024)
  }
  drum(winner.g, gold, .08, 1.31, .128, .013, .008, 'z')
  batch(room)
  return u => {
    arm.rotation.z = .76 + T.MathUtils.smoothstep(u, .02, .6) * 1.56
    cup.rotation.z = -arm.rotation.z
    winner.head.rotation.y = .32 * sin(u * PI)
  }
}

export function winner(scene, ctx) {
  const { key, rim, sky } = ctx
  const interior = setupInteriorCinema(scene, ctx, { exposure: 1.12, envIntensity: .46, far: 40, middle: new T.Vector3(0, 2, -6.6) })
  key.color.setHex(0xffd5a5)
  key.position.set(1.7, 4, 3)
  key.intensity = 2.2
  rim.color.setHex(0xffb46a)
  rim.intensity = 1.2
  sky.intensity = .55
  const raise = auditorium(scene, true)
  light(scene, 0xffdfb5, 8, 0, 3.7, -5.8)
  const dust = motes(scene, 0xffdda1, .012, 175, (i,t) => [sin(i * 3.1 + t * .16) * 4, (i * .41 + t * .06) % 4, -7 + cos(i) * 1.6])
  interior.bakeEnv()
  return (cam, _id, u, t) => {
    raise(u)
    dust(t)
    shot(cam, [.56 - .82 * u, 1.48 + .25 * u, -1.3 - 1.6 * u], [0, 2.44 - .22 * u, -7.6], 37 - 5 * u)
  }
}

// The cosmic subterranean abyss with the floating upside-down 1966 refinery from Under raffinaderiet.
export function abyss(scene, { key, rim, sky }) {
  scene.background = new T.Color(0x1b1438)
  scene.fog = new T.FogExp2(0x1b1438, .0021)
  key.color.setHex(0xffd7b0)
  key.intensity = 1.1
  key.position.set(24, 14, -36)
  rim.color.setHex(0x88b4ff)
  rim.intensity = 1.3
  sky.intensity = .88
  const hollow = new T.Group()
  scene.add(hollow)
  const world = buildAbyss(hollow, 720)
  const eye = greatDrop(hollow)
  batch(hollow)
  return (cam, _id, u, t) => {
    world.update({ t, breath: 1 })
    eye(false, 0, 0, t)
    const from = [mix(26, -3.8, u), mix(12, 18, u), mix(17, 29, u)]
    const to = [mix(1, -4, u), mix(16, 22, u), mix(53, 48, u)]
    shot(cam, from, to, 49)
  }
}

// High-resolution readable backlit industrial refinery pressure/temp/flow gauge face.
function gaugeFace(unit, needleAngle, danger = false) {
  return bitmap(256, 256, (g, w, h) => {
    const cx = w / 2, cy = h / 2, r = 112
    g.fillStyle = '#14181e'; g.fillRect(0, 0, w, h)
    g.fillStyle = '#f2ece0'; g.beginPath(); g.arc(cx, cy, r, 0, PI * 2); g.fill()
    // Red danger arc on upper right quadrant
    g.strokeStyle = '#d4261e'; g.lineWidth = 14
    g.beginPath(); g.arc(cx, cy, r - 18, -.55, .65); g.stroke()
    // Crisp tick marks & scale numerals
    g.strokeStyle = '#1c2026'; g.fillStyle = '#1c2026'
    for (let i = 0; i <= 20; i++) {
      const a = 2.35 + (i / 20) * 4.71
      const major = i % 4 === 0
      g.lineWidth = major ? 4 : 2
      g.beginPath()
      g.moveTo(cx + cos(a) * (r - (major ? 26 : 16)), cy + sin(a) * (r - (major ? 26 : 16)))
      g.lineTo(cx + cos(a) * (r - 6), cy + sin(a) * (r - 6))
      g.stroke()
    }
    g.textAlign = 'center'
    g.font = '700 22px Inter'; g.fillStyle = danger ? '#c82018' : '#3a4654'
    g.fillText(unit, cx, cy + 62)
    // Crisp red needle pointing into the scale
    g.strokeStyle = '#c81c18'; g.lineWidth = 6; g.lineCap = 'round'
    g.beginPath(); g.moveTo(cx - cos(needleAngle) * 18, cy - sin(needleAngle) * 18)
    g.lineTo(cx + cos(needleAngle) * (r - 22), cy + sin(needleAngle) * (r - 22)); g.stroke()
    g.fillStyle = '#22262e'; g.beginPath(); g.arc(cx, cy, 13, 0, PI * 2); g.fill()
  })
}

// Bensa at the refinery alarm console — cinema shadows, bounced env light, crisp backlit readable gauges,
// refinery night window vista, coffee mug, clipboard & pulsing red alarm wash!
export function bensa(scene, ctx) {
  const { key, rim, sky } = ctx
  const interior = setupInteriorCinema(scene, ctx, {
    exposure: 1.06,
    envIntensity: .55,
    far: 60,
    middle: new T.Vector3(0, 1.35, .1),
  })
  scene.background = new T.Color(0x0b1220)
  key.color.setHex(0xdcebff)
  key.intensity = 1.6
  key.position.set(2.4, 3.6, 2.2)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  Object.assign(key.shadow.camera, { left: -2.8, right: 2.8, top: 2.8, bottom: -2.8, near: .3, far: 12 })
  key.shadow.bias = -.0003
  key.shadow.normalBias = .012
  key.shadow.camera.updateProjectionMatrix()
  rim.color.setHex(0xffb878)
  rim.intensity = .8
  sky.color.setHex(0x8eaad0)
  sky.groundColor.setHex(0x28303c)
  sky.intensity = .65

  const cat = createBensa()
  const desk = buildConsole(() => {
    const group = new T.Group()
    scene.add(group)
    return group
  })
  scene.add(cat.root)
  batch(scene)

  // Mount crisp readable backlit industrial pressure/temperature/flow dials cleanly over the riser face (zero overlap!)
  const steel = finish(0x8c96a2, .28, .82)
  // Full-depth instrument bezel faceplate covering bensas-day's flat dials completely (front at z = -0.324)
  slab(scene, finish(0x1b222a, .52, .38), 0, 1.08, -.366, 3.18, .44, .084)
  const dials = [
    [-1.12, '14.8 BAR', .25, true],
    [-.67, '388 °C', .42, true],
    [-.22, '620 m³/h', -.35, false],
    [.23, '94 %', .52, true],
    [.68, '42 BAR', .12, false],
    [1.12, '0.92 BAR', -.85, false],
  ]
  for (const [gx, unit, ang, danger] of dials) {
    const tex = gaugeFace(unit, ang, danger)
    const bezel = drum(scene, steel, gx, 1.08, -.318, .135, .028, 'z')
    bezel.castShadow = false
    const face = form(scene, new T.CircleGeometry(.122, 32), finish(0xffffff, .22, .12, {
      map: tex, emissiveMap: tex, emissive: new T.Color(danger ? 0xffe4cc : 0xe4f2ff), emissiveIntensity: .68,
    }), gx, 1.08, -.302)
    face.castShadow = false
    hoop(scene, steel, gx, 1.08, -.3, .123, .006)
    for (const x of [-.142, .142]) for (const y of [-.145, .145]) {
      drum(scene, steel, gx + x, 1.08 + y, -.32, .009, .012, 'z')
      slab(scene, 0x131719, gx + x, 1.08 + y, -.313, .012, .002, .002).rotation.z = 8 * gx + x
    }
  }

  // Knurled selectors, pointer caps and graduated scales on the front bank.
  const graphite = finish(0x192331, .48, .32)
  for (let i = -4; i <= 4; i++) {
    const x = i * .34
    const knob = node(scene, x + .125, .824, .314)
    knob.rotation.y = 2.8 * sin(i * 4.3)
    drum(knob, steel, 0, -.024, 0, .03, .006)
    for (let j = 0; j < 16; j++) {
      const a = j * PI / 8
      drum(knob, graphite, .023 * cos(a), 0, .023 * sin(a), .002, .051)
    }
    slab(knob, 0xffefbb, 0, .036, .01, .004, .002, .02)
    for (let j = -5; j <= 5; j++) slab(scene, 0xe8ebde, x + j * .019, .795, .353, .002, .002, j % 5 ? .008 : .015)
    const tab = node(scene, x + .077 * sin(i * 2.45), .807, .314)
    slab(tab, graphite, 0, 0, 0, .028, .021, .056)
    slab(tab, steel, 0, .011, 0, .023, .004, .052)
    slab(tab, 0xf6d68d, 0, .014, 0, .004, .002, .048)
  }
  // Dark switch surrounds and raised key tops follow the rake of the desk.
  for (let row = 0; row < 4; row++) for (let col = -10; col <= 10; col++) {
    const keycap = node(scene, col * .135, .855 - row * .025, -.24 + row * .16)
    keycap.rotation.x = .16
    slab(keycap, graphite, 0, .008, 0, .068, .011, .064)
    slab(keycap, col % 5 ? steel : 0xb2472c, 0, .018, 0, .047, .012, .044)
    slab(keycap, 0xfbf0de, 0, .025, .009, .021, .001, .003)
  }
  // Night refinery vista outside the control-room window (replaces flat blue window pane with atmospheric night depth!)
  const vistaTex = bitmap(1024, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h)
    gr.addColorStop(0, '#091224'); gr.addColorStop(.55, '#152540'); gr.addColorStop(1, '#1d2230')
    g.fillStyle = gr; g.fillRect(0, 0, w, h)
    // Silhouetted distillation columns, pipe racks & glowing warm work lights
    g.fillStyle = '#0e1420'
    for (let i = 0; i < 18; i++) {
      const tx = 40 + i * 54, th = 65 + (i * 37) % 110, tw = 12 + (i % 3) * 8
      g.fillRect(tx, h - th, tw, th)
      g.fillStyle = '#ffbe68'
      for (let y = h - th + 14; y < h - 10; y += 22) g.fillRect(tx + 3, y, 4, 4)
      g.fillStyle = '#0e1420'
    }
    // Glowing orange Sköldvik flare in the night sky
    const fl = g.createRadialGradient(240, 68, 4, 240, 68, 72)
    fl.addColorStop(0, 'rgba(255,220,140,0.95)'); fl.addColorStop(.35, 'rgba(255,115,42,0.55)'); fl.addColorStop(1, 'rgba(255,90,30,0)')
    g.fillStyle = fl; g.fillRect(160, 0, 160, 150)
  })
  const vista = form(scene, new T.PlaneGeometry(7.4, 1.54), new T.MeshBasicMaterial({ map: vistaTex }), 0, 2.0, -3.01)
  vista.castShadow = false
  // Window steel mullions
  for (let mx = -3.4; mx <= 3.5; mx += 1.7) slab(scene, finish(0x28303a, .45, .6), mx, 2.0, -2.99, .08, 1.6, .08)

  // Ceramic Näste coffee mug with handle, clipboard & pulsing red alarm floodlight washing over Bensa!
  const mugMat = finish(0x24486b, .28, .08)
  drum(scene, mugMat, .72, .88, .12, .042, .095)
  hoop(scene, mugMat, .762, .88, .12, .026, .007, 'z')
  drum(scene, finish(0x2c1a10, .2), .72, .922, .12, .036, .01)
  slab(scene, finish(0x6e4a2c, .75), -.68, .85, .18, .22, .014, .3)
  slab(scene, finish(0xf4efe4, .85), -.68, .86, .18, .19, .005, .26)
  hoop(scene, mugMat, .72, .928, .12, .04, .003, 'y')
  slab(scene, steel, -.68, .87, .069, .091, .009, .025)
  for (let i = 0; i < 9; i++) slab(scene, 0x696b69, -.69, .863, .1 + i * .017, .11 + .022 * sin(i * 3.4), .001, .002)
  drum(scene, 0x24486b, -.62, .869, .168, .005, .153, 'z')
  const redWash = light(scene, 0xff281c, 3.2, -.45, 1.55, -.25)
  const alarmHalo = mist(scene, 0xff3020, -.42, 1.38, -.46, 1.25, 1.25, .65)
  alarmHalo.material.blending = T.AdditiveBlending

  desk.op.g.position.set(-.32, 0, .92)
  cat.root.position.set(.04, .85, .02)
  cat.root.rotation.y = -.35
  interior.bakeEnv()

  return (cam, _id, u, t) => {
    const alarm = cos(u * 18 * PI)
    const pulse = 1 + alarm
    desk.beaconMat.emissiveIntensity = 2.4 * pulse
    desk.alarmLight.intensity = 1.4 * pulse
    redWash.intensity = 1.4 + 3.6 * Math.max(0, alarm)
    alarmHalo.material.opacity = .22 + .58 * Math.max(0, alarm)
    cat.pose({ mode: 'loaf', leftEye: .42, rightEye: .42, headYaw: .3 * sin(t), breath: t })
    shot(cam, [1.25 - .3 * u, 1.19, 1.3], [.12, 1.04, -.14], 44)
  }
}

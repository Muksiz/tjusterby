// Reused scenes from other in-game cinematics: Bensas dag and Under raffinaderiet,
// upgraded with cinema lighting, shadows, bounced env reflections, cloth folds, audience & readable gauges for reel.js.
import { batch } from '../../arkivet-lib/model.js'
import { T, PI, node, form, slab, drum, hoop, finish, lit, mist, motes, light, bitmap, surfaceMat, shot, mix, sin, cos } from '../../trailer/art/workshop.js'
import { mould } from '../../trailer2/art/many.js'
import { robeMesh } from '../../under-the-refinery/cult.js'
import { ceremony } from '../../under-the-refinery/career.js'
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

// Årets företagare award stage — pleated velvet drapes, warm footlights, overhead spotlight beam, dust motes & hooded audience!
export function winner(scene, ctx) {
  const { key, rim, sky } = ctx
  const interior = setupInteriorCinema(scene, ctx, {
    exposure: 1.04,
    envIntensity: .52,
    far: 45,
    middle: new T.Vector3(0, 1.6, .4),
  })
  scene.background = new T.Color(0x160a10)
  scene.fog = new T.FogExp2(0x160a10, .055)
  key.color.setHex(0xffe0b0)
  key.intensity = 2.4
  key.position.set(2.2, 5.2, 4.4)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  Object.assign(key.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: .5, far: 18 })
  key.shadow.bias = -.0003
  key.shadow.normalBias = .018
  key.shadow.camera.updateProjectionMatrix()
  rim.color.setHex(0xffb466)
  rim.intensity = 1.15
  rim.position.set(-2.6, 3.4, -2.5)
  sky.color.setHex(0x6a4448)
  sky.groundColor.setHex(0x221012)
  sky.intensity = .55

  const award = ceremony(() => scene)
  batch(scene)

  // Deep pleated velvet curtains cleanly BEHIND the banner (z = -1.96) & framing the far stage wings!
  velvetCurtain(scene, -4.15, 2.2, -1.88, 2.1, 4.6, .14, .12)
  velvetCurtain(scene, 4.15, 2.2, -1.88, 2.1, 4.6, -.14, .12)
  velvetCurtain(scene, 0, 2.2, -1.96, 7.2, 4.6, 0, .09)
  // Polished timber stage apron & warm brass footlights along the front lip
  const stageWood = surfaceMat(0x52311f, 'oak', 3, .32, .01)
  slab(scene, stageWood, 0, -.04, .95, 7.6, .12, 2.6)
  const brass = finish(0xd8ae4e, .26, .84)
  for (let fx = -2.4; fx <= 2.45; fx += .8) {
    slab(scene, brass, fx, .06, 2.15, .22, .12, .16)
    slab(scene, lit(0xffdf9e, 3.2), fx, .09, 2.08, .16, .06, .04)
    const fg = mist(scene, 0xffc66e, fx, .14, 2.0, .65, .45, .32)
    fg.material.blending = T.AdditiveBlending
  }
  light(scene, 0xffd28c, 5.5, 0, 3.8, 1.4)
  const spotGlow = mist(scene, 0xffe4b0, 0, 3.6, .4, 3.8, 4.8, .14)
  spotGlow.material.blending = T.AdditiveBlending
  const motesStage = motes(scene, 0xffe8ba, .016, 130, (i, t) => [
    sin(i * 3.1 + t * .22) * 2.4,
    .4 + ((i * .47 + t * .08) % 3.2),
    -1.1 + cos(i * 2.7 + t * .18) * 1.9,
  ])

  // Foreground seated anonymous hooded cult audience framing the bottom corners watching the ceremony!
  const crowdGroup = node(scene)
  const seats = []
  for (const [cx, cy, cz, ry, sc] of [
    [-1.42, .22, 3.15, PI + .24, .78],
    [-.86, .16, 3.45, PI + .12, .76],
    [.86, .16, 3.45, PI - .12, .76],
    [1.42, .22, 3.15, PI - .24, .78],
    [-1.95, .28, 2.75, PI + .32, .80],
    [1.95, .28, 2.75, PI - .32, .80],
  ]) {
    const robe = robeMesh({ empty: true })
    robe.position.set(cx, cy, cz)
    robe.rotation.y = ry
    robe.scale.setScalar(sc)
    crowdGroup.add(robe)
    seats.push(robe)
  }
  interior.bakeEnv()

  return (cam, _id, u, t) => {
    motesStage(t)
    seats.forEach((r, i) => { r.userData.hood.rotation.x = -.12 + .06 * sin(t * 2.4 + i * 1.3) })
    award({
      name: 'award', p: u, t: 53.8 + 2.6 * u,
      view: (_hall, eye, target, fov) => shot(cam, eye, [0, target[1] - .44 * u, 0], fov - 21 * u),
    })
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
function gaugeFace(label, unit, needleAngle, danger = false) {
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
    g.font = '800 26px Inter'; g.textAlign = 'center'
    g.fillText(label, cx, cy - 34)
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
    [-1.12, 'TRYCK', '14.8 BAR', .25, true],
    [-.67, 'TEMP', '388 °C', .42, true],
    [-.22, 'FLÖDE', '620 m³/h', -.35, false],
    [.23, 'NIVÅ', '94 %', .52, true],
    [.68, 'ÅNGA', '42 BAR', .12, false],
    [1.12, 'VAKUUM', '0.92 BAR', -.85, false],
  ]
  const needles = []
  for (const [gx, label, unit, ang, danger] of dials) {
    const tex = gaugeFace(label, unit, ang, danger)
    const bezel = drum(scene, steel, gx, 1.08, -.318, .135, .028, 'z')
    bezel.castShadow = false
    const face = form(scene, new T.CircleGeometry(.122, 32), finish(0xffffff, .22, .12, {
      map: tex, emissiveMap: tex, emissive: new T.Color(danger ? 0xffe4cc : 0xe4f2ff), emissiveIntensity: .68,
    }), gx, 1.08, -.302)
    face.castShadow = false
    needles.push(face)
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
  const redWash = light(scene, 0xff281c, 3.2, -.45, 1.55, -.25)
  const alarmHalo = mist(scene, 0xff3020, -.42, 1.38, -.46, 1.25, 1.25, .65)
  alarmHalo.material.blending = T.AdditiveBlending

  desk.op.g.position.set(-.32, 0, .92)
  cat.root.position.set(.04, .85, .02)
  cat.root.rotation.y = -.35
  interior.bakeEnv()

  return (cam, _id, u, t) => {
    const pulse = 1 + sin(t * 11)
    desk.beaconMat.emissiveIntensity = 2.4 * pulse
    desk.alarmLight.intensity = 1.4 * pulse
    redWash.intensity = 1.4 + 3.6 * Math.max(0, sin(t * 11))
    alarmHalo.material.opacity = .22 + .58 * Math.max(0, sin(t * 11))
    needles.forEach((f, i) => { f.rotation.z = .015 * sin(t * (7 + i * 2.3)) })
    cat.pose({ mode: 'loaf', leftEye: .42, rightEye: .42, headYaw: .3 * sin(t), breath: t })
    shot(cam, [1.25 - .3 * u, 1.19, 1.3], [.12, 1.04, -.14], 44)
  }
}

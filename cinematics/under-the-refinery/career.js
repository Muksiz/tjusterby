// The same haulier before and after each favour. The yard, office and award stage go with main.js.
import * as T from 'three'
import { steam } from '../trailer2/art/fire.js'
import { fit } from '../trailer/art/workshop.js'
import { group, box, cyl, round, bar, lanterns, dark, white, red, steel } from '../arkivet-lib/model.js'
import { actor, cup } from '../arkivet-lib/actors.js'
import { sign, panel } from '../arkivet-lib/fabrication.js'
import { ease, mix } from '../arkivet-lib/reel.js'
import { robeMesh } from './cult.js'

const brass = 0xe7a542, wood = 0x62382a, ink = 0x161921
function lorry(g, x, z) {
  box(g, ink, x, .63, z, 2.25, .46, 7.8)
  box(g, 0xd7b887, x, 2.1, z - 1.18, 2.44, 2.58, 5.62)
  for (let j = -4; j <= 4; j++) box(g, steel, x + .279 * j, 2.13, z + 1.65, .04, 2.51, .04)
  box(g, red, x, 1.36, z + 2.78, 2.37, 1.28, 2.14)
  box(g, 0x243241, x, 2.4, z + 2.78, 2.26, 1, 2)
  box(g, red, x, 2.98, z + 2.78, 2.4, .2, 2.14)
  box(g, ink, x, 1.29, z + 3.87, 1.46, .71, .06)
  for (let j = 0; j < 5; j++) box(g, steel, x, 1.06 + j * .12, z + 3.91, 1.42, .035, .02)
  box(g, steel, x, .73, z + 3.9, 2.43, .23, .16)
  for (const s of [-1, 1]) {
    box(g, white, x + s * .97, 1.17, z + 3.87, .31, .28, .09)
    box(g, red, x + s * 1.11, 2.43, z + 3.76, .11, 1, .1)
    box(g, ink, x + s * 1.34, 2.24, z + 3.7, .14, .42, .24)
    for (const k of [-3, -1.85, 2.73]) {
      cyl(g, ink, x + s * 1.09, .51, z + k, .51, .36).rotation.z = Math.PI / 2
      cyl(g, steel, x + s * 1.1, .51, z + k, .29, .38).rotation.z = Math.PI / 2
    }
  }
  box(g, 0x252327, x, .012, z, 2.56, .02, 8.2)
}
function yard(stage) {
  const lot = stage(), depot = group(lot), row = group(lot), fleet = group(lot)
  box(lot, 0x56545a, 0, -.2, 0, 180, .4, 180)
  for (let i = -10; i <= 10; i++) {
    const g = i === 0 ? lot : depot
    box(g, 0x817767, i * 5, 2.9, -10, 5, 5.8, 8)
    box(g, dark, i * 5, 2.2, -5.97, 4.2, 4.4, .12)
    for (let j = 1; j < 10; j++) box(g, steel, i * 5, j * .43, -5.9, 4.1, .04, .05)
    box(g, red, i * 5, 5.7, -6, 5, .47, 1)
    box(g, white, i * 5, 4.9, -5.92, 1.2, .11, .16)
    box(lot, white, i * 5 + 2.5, 0, 17, .08, .02, 43)
  }
  for (let i = 0; i < 50; i++) lorry(i === 0 ? lot : i < 5 ? row : fleet, ((i + 5) % 10 - 5) * 5, Math.floor(i / 10) * 11)
  for (let j = 0; j < 8; j++) {
    box(fleet, dark, 0, 7 + j * 3, -13, 30, 3, 10)
    for (let i = -8; i <= 8; i++) box(fleet, (i + j) % 4 ? 0x497084 : 0xe0b065, i * 1.7, 7 + j * 3, -7.94, 1.58, 2.46, .15)
  }
  for (let i = -54; i <= 54; i++) {
    const h = 6 + 4 * Math.sin(i * 35)
    cyl(lot, wood, i * 1.7, h / 2, -18, .24, h)
    for (let j = 0; j < 4; j++) round(lot, 0x293d32, i * 1.7, h * (.55 + j * .15), -18, 3.6 - j * .72, 4, 3.6 - j * .72)
  }
  for (const x of [-7, 7, 17, -17]) {
    cyl(lot, steel, x, 3.5, -4.7, .07, 7)
    box(lot, steel, x, 7, -4, .14, .14, 1.5)
    box(lot, white, x, 6.84, -3.4, .46, .22, .76)
    lanterns(lot, [[x, 6.71, -3.4]], .26)
  }
  const man = actor(lot, -1.87, 4, 1, 'plant', .35)
  return ({ view, name, p }) => {
    fleet.visible = name === 'fleet'
    row.visible = depot.visible = fleet.visible || name === 'five'
    man.g.visible = name === 'driver'
    man.head.rotation.y = ease((p - .25) * 2) * 1.1
    const [eye, target] = man.g.visible ? [[-4, 1.55, 8], [-1.34, 1.57, 4]]
      : fleet.visible ? [[-37, 43, 76], [-2, 3, 17]]
      : row.visible ? [[3, 6, 22], [10, 2, 0]] : [[-5, 3, 14], [0, 1.9, 0]]
    view(lot, mix(eye, target, p * .15), target, 40, { gold: .8, light: .64, haze: .006, warmth: .38 })
  }
}
// The receiver pivots about the grip. The sleeve folds between the shoulder and
// wrist, including while the hand draws back from the cradle.
function telephone(room, official) {
  const phone = group(room, -.48, .8, .83)
  box(phone, ink, 0, .051, 0, .27, .105, .21)
  cyl(phone, steel, 0, .107, .042, .055, .012)
  const receiver = group(phone)
  box(receiver, ink, 0, 0, 0, .3, .05, .064)
  for (const s of [-1, 1]) cyl(receiver, ink, s * .122, -.03, 0, .045, .05)
  const glove = group(receiver)
  round(glove, ink, 0, .037, -.021, .126, .078, .119)
  for (let i = 0; i < 4; i++) round(glove, ink, i * .026 - .039, .01, .034, .029, .081, .038)
  round(glove, ink, .053, -.003, -.036, .04, .063, .083)
  const sleeve = group(official)
  const cloth = new T.MeshStandardMaterial({ color: 0x1e2024, roughness: .86 })
  const upper = new T.Mesh(new T.CylinderGeometry(.096, .083, 1, 20), cloth)
  const lower = new T.Mesh(new T.CylinderGeometry(.115, .096, 1, 20), cloth)
  const bend = new T.Mesh(new T.SphereGeometry(.096, 20, 12), cloth)
  sleeve.add(upper, lower, bend)
  const shoulder = new T.Vector3(-.2, 1.36, 0), wrist = new T.Vector3()
  return (call, u) => {
    sleeve.visible = glove.visible = call
    const raised = call ? 1 - ease((u - .94) / 1.56) : 0
    receiver.rotation.z = -raised * 1.32
    receiver.position.set(.29 * raised, .17 + .58 * raised, -.04 - .64 * raised)
    if (!call) return
    const release = ease((u - 2.5) / .86)
    glove.position.set(.12 * release, .12 * release + .054 * Math.sin(Math.PI * release), -.42 * release)
    wrist.set(0, .037, -.066).applyEuler(receiver.rotation).add(glove.position).add(receiver.position).add(phone.position)
    const elbow = bend.position
    elbow.set(-.42 - .1 * raised, 1.03 + .2 * raised, .35 - .16 * raised - .26 * release)
    fit(upper, shoulder, elbow)
    fit(lower, elbow, wrist)
  }
}

function coffee(room) {
  const mug = cup(room, .51, .786, 1.16, true)
  mug.scale.setScalar(1.3)
  const liquid = new T.Mesh(new T.CircleGeometry(.043, 48).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ color: 0x381a09, roughness: .16 }))
  liquid.position.y = .103
  mug.add(liquid)
  const wisp = steam(mug, 0, .105, 0, .18, .28, { gain: .32, pace: 1.4 })
  return u => {
    wisp(u)
    const ripple = .014 + .059 * Math.exp(-Math.abs(u - 2.5) * 4)
    liquid.rotation.set(ripple * Math.sin(u * 18), 0, ripple * Math.cos(u * 15))
  }
}

function office(stage) {
  const room = stage(), official = robeMesh({ empty: true, reaching: true })
  room.add(official)
  for (let i = -18; i <= 18; i++) box(room, i % 2 ? wood : 0x462719, i * .24, 1.5, -1.4, .23, 4, .21)
  box(room, wood, 0, .7, .97, 3.5, .17, 1.3)
  const stir = coffee(room), hangUp = telephone(room, official)
  sign(room, 'BORGÅ STAD', 0, .895, 1.4, .59, .2, 0, '#30231d', '#ffdf95')
  const docs = {}
  for (const [key, title, detail] of [
    ['contract','BORGÅ STAD','Avtal om skolmatstransporter'],
    ['credit','KREDITBESLUT','Fordonslån utan säkerhet'],
    ['zoning','DETALJPLAN','Parkmark blir terminalområde'],
    ['rival','ANBUD NR 2','Samma körningar till halva priset'],
    ['paper','Borgåbladet','FRÅN INGENTING TILL MILJONÄR'],
  ]) {
    const sheet = docs[key] = group(room, 0, .8, .91)
    sheet.userData.paper = panel(sheet, 0, 0, 0, .56, .35, c => {
      c.fillStyle = '#f1e7c9'
      c.fillRect(0, 0, 1024, 640)
      c.textAlign = 'center'
      c.fillStyle = '#222231'
      c.font = 'bold 82px Georgia, serif'
      c.fillText(title, 512, 122)
      c.fillRect(49, 154, 926, 6)
      c.font = 'bold 51px Georgia, serif'
      c.fillText(detail, 512, 237, 925)
      c.font = 'italic 46px Georgia, serif'
      c.fillText(key === 'paper' ? 'Hårt arbete bakom framgången' : key === 'rival' ? 'Borgå Frakt Ab' : 'Sköldviks Transport Ab', 512, 310)
      for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) c.fillRect(54 + j * 310, 365 + i * 23, 266 - (i * 43 + j * 11) % 49, 6)
    }, 0, -Math.PI / 2)
  }
  const seal = panel(room, .07, .805, .995, .246, .087, c => {
    c.strokeStyle = c.fillStyle = '#992619'
    c.lineWidth = 28
    c.strokeRect(20, 20, 984, 600)
    c.font = 'bold 405px Rubik'
    c.fillText('GODKÄND', 45, 468, 928)
  }, .13, -Math.PI / 2)
  const stamp = group(room, .07, 0, .995)
  stamp.rotation.y = .13
  box(stamp, ink, 0, .018, 0, .25, .035, .1)
  cyl(stamp, brass, 0, .066, 0, .023, .079)
  round(stamp, wood, 0, .12, 0, .1)
  const shredder = group(room, 0, .81, .735)
  box(shredder, ink, 0, .013, 0, .65, .04, .06)
  const strips = group(shredder)
  for (let i = -15; i <= 15; i++) box(strips, white, i * .018, -.01, -.16, .014, .002, .29)
  return ({ name, p, view, u }) => {
    const rival = name === 'rival', call = name === 'phone'
    official.userData.hood.rotation.x = .18 * ease(p * 2)
    hangUp(call, u)
    if (call) stir(u)
    for (const [key, sheet] of Object.entries(docs)) sheet.visible = key === name
    const fed = ease((u - .4) / 2)
    const page = docs.rival.userData.paper
    strips.scale.z = Math.max(.001, fed)
    page.scale.y = Math.max(.001, 1 - fed)
    page.position.z = -.175 * fed
    page.material.map.repeat.y = 1 - fed
    shredder.visible = rival
    stamp.visible = !rival && name !== 'paper' && !call
    // Clear the overhead camera on the return stroke.
    const lift = ease(Math.abs(u - 1.2) / .5)
    stamp.position.set(.07 + .42 * lift, .806 + .19 * lift, .995)
    seal.visible = stamp.visible && u >= 1.2
    if (call) return view(room, [.55 - p * .6, 1.62, 3.18 - p * .48], [-.13, 1.24, .45], 38, { sky: false })
    if (rival) return view(room, [0, 1.64, .97], [0, .8, .83], 42, { sky: false, roll: -.06 })
    view(room, [p * .05 - .025, 1.42 - .05 * p, 1.01], [0, .8, .91], 39, { sky: false, roll: -.06, gold: .48 })
  }
}

function ceremony(stage) {
  const hall = stage()
  box(hall, wood, 0, -.14, 3, 22, .28, 24)
  for (let i = -30; i <= 30; i++) cyl(hall, i % 2 ? 0x7d1924 : 0x641323, i * .31, 2, -2, .21, 8)
  sign(hall, 'ÅRETS FÖRETAGARE', 0, 3.4, -1.7, 6, .84, 0, '#241723', '#ffdf95')
  sign(hall, 'Alla har samma möjligheter.', 0, 2.65, -1.7, 6, .66, 0, '#241723', '#fff1df')
  const winner = actor(hall, 0, 0, 1, 'office')
  box(hall, wood, 0, .54, .58, .96, 1.08, .49)
  box(hall, brass, 0, 1.07, .58, 1.05, .07, .53)
  bar(hall, ink, [-.31, 1, .61], [-.12, 1.44, .34], .016)
  round(hall, ink, -.12, 1.44, .34, .075)
  const arm = winner.arms[1], trophy = group(arm, 0, -.6, 0)
  cyl(trophy, brass, 0, .09, 0, .026, .27)
  round(trophy, brass, 0, .26, 0, .26, .21, .26)
  cyl(trophy, brass, 0, .36, 0, .15, .034)
  const audience = []
  for (let j = 0; j < 3; j++) for (let i = -4; i <= 4; i++) {
    const r = robeMesh({ empty: true })
    r.position.set(i * 1.05 + (j % 2) * .45, 0, 3 + j * 1.36)
    r.rotation.y = Math.PI + Math.atan2(r.position.x, r.position.z)
    hall.add(r)
    audience.push(r)
  }
  lanterns(hall, Array.from({ length: 19 }, (_, i) => [(i - 9) * .56, 4.12, -1.6]), .12)
  return ({ view, name, t, p }) => {
    const wide = name === 'applause'
    arm.rotation.z = .76 + ease((t - 54) / 2) * 1.44
    trophy.rotation.z = -arm.rotation.z
    audience.forEach((r, i) => {
      r.visible = wide
      const clap = Math.sin(t * 22 + i)
      r.userData.hood.rotation.x = .07 * Math.sin(t * 11 + i)
      r.userData.sleeves.scale.x = .96 + .09 * clap
      r.userData.sleeves.position.y = .03 * clap
    })
    view(hall, wide ? mix([0, 2.1, 6.6], [1.4, 3.3, 10], ease(p)) : [.7 - p, 1.6, 5.6 - .4 * p],
      [0, 2.07, 0], wide ? 33 : 38, { sky: false, gold: .53, warmth: .45, exposure: 1.14 })
  }
}

export function career(stage) {
  const trucking = yard(stage), paperwork = office(stage), prize = ceremony(stage)
  return shot => {
    if (['driver', 'alone', 'five', 'fleet'].includes(shot.name)) return trucking(shot)
    if (['award', 'applause'].includes(shot.name)) return prize(shot)
    return paperwork(shot)
  }
}

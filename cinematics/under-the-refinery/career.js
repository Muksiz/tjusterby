// The simhall's builder before and after each favour. The building site, office and award stage go with main.js.
// The finished hall is the game's own, in location.js.
import * as T from 'three'
import { steam } from '../trailer2/art/fire.js'
import { fit, slab, turn, walnut, finish } from '../trailer/art/workshop.js'
import { group, box, cyl, round, bar, lanterns, white } from '../arkivet-lib/model.js'
import { cup } from '../arkivet-lib/actors.js'
import { sign, panel } from '../arkivet-lib/fabrication.js'
import { ease, mix } from '../arkivet-lib/reel.js'
import { officeFurniture, rotary, paperwork, award } from './municipal.js'
import { builder } from './builder.js'
import { building } from './building.js'
import { robeMesh } from './cult.js'
import { action, cuts } from './plan.js'

const brass = 0xe7a542, wood = 0x62382a, ink = 0x161921
// The receiver pivots about the grip. The sleeve folds between the shoulder and
// wrist, including while the hand draws back from the cradle.
function telephone(room, official) {
  const phone = group(room, -.48, .8, .83)
  const receiver = group(phone)
  const cord = rotary(phone, receiver)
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
    const raised = call ? 1 - ease((u - action.hangUp + 1.4) / 1.4) : 0
    receiver.rotation.z = -raised * 1.32
    receiver.position.set(.29 * raised, .17 + .58 * raised, -.04 - .64 * raised)
    cord()
    if (!call) return
    const release = ease((u - action.hangUp) / .86)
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
    const ripple = .014 + .059 * Math.exp(-Math.abs(u - action.hangUp) * 4)
    liquid.rotation.set(ripple * Math.sin(u * 18), 0, ripple * Math.cos(u * 15))
  }
}

function office(stage) {
  const room = stage(), official = robeMesh({ empty: true, reaching: true })
  room.add(official)
  for (let i = -18; i <= 18; i++) box(room, i % 2 ? wood : 0x462719, i * .24, 1.5, -1.4, .23, 4, .21)
  officeFurniture(room)
  const stir = coffee(room), hangUp = telephone(room, official)
  sign(room, 'BORGÅ STAD', 0, .895, 1.4, .59, .2, 0, '#30231d', '#ffdf95')
  const docs = {}
  for (const [key, title, detail] of [
    ['contract','BORGÅ STAD','Avtal om Borgå simhall'],
    ['credit','KREDITBESLUT','Byggnadslån utan säkerhet'],
    ['rival','ANBUD NR 2','Samma simhall till halva priset'],
    ['paper','Borgåbladet','FRÅN INGENTING TILL MILJONÄR'],
  ]) {
    const sheet = docs[key] = group(room, 0, .8, .91)
    sheet.userData.paper = panel(sheet, 0, 0, 0, .56, .35, c => paperwork(c, key, title, detail), 0, -Math.PI / 2)
  }
  const seal = panel(room, .07, .805, .995, .246, .087, c => {
    c.strokeStyle = c.fillStyle = '#992619'
    c.lineWidth = 23
    c.strokeRect(45, 59, 934, 518)
    c.lineWidth = 12
    c.strokeRect(20, 20, 984, 600)
    c.font = 'bold 405px Rubik'
    c.fillText('GODKÄND', 45, 468, 928)
  }, .13, -Math.PI / 2)
  const stamp = group(room, .07, 0, .995)
  stamp.rotation.y = .13
  slab(stamp, ink, 0, .01, 0, .25, .02, .1, .004)
  slab(stamp, walnut, 0, .028, 0, .253, .022, .103, .005)
  cyl(stamp, brass, 0, .044, 0, .037, .017)
  turn(stamp, finish(0x671f14, .2), 0, 0, 0, [[.023, .048], [.02, .074], [.045, .12], [.033, .144], [0, .151]])
  const shredder = group(room, 0, .81, .735)
  slab(shredder, ink, 0, .013, 0, .65, .04, .066, .009)
  for (const z of [-.025, .025]) box(shredder, 0x757e8b, 0, .031, z, .59, .007, .01)
  for (let j = -15; j <= 15; j++) box(shredder, 0x596068, j * .018, .033, 0, .007, .004, .028)
  cyl(shredder, 0x79ffa6, .305, .035, 0, .008, .004)
  const strips = group(shredder)
  for (let i = -15; i <= 15; i++) box(strips, white, i * .018, -.009, -.166, .014, .002, .321 + .019 * Math.sin(i * 83))
  return ({ name, p, view, u }) => {
    const rival = name === 'rival', call = name === 'phone'
    official.userData.hood.rotation.x = .18 * ease(p * 2)
    hangUp(call, u)
    stir(u)
    for (const [key, sheet] of Object.entries(docs)) sheet.visible = key === name
    const fed = ease((u - action.shred) / action.feed)
    const page = docs.rival.userData.paper
    strips.scale.z = Math.max(.001, fed)
    page.scale.y = Math.max(.001, 1 - fed)
    page.position.z = -.175 * fed
    page.material.map.repeat.y = 1 - fed
    shredder.visible = rival
    stamp.visible = !rival && name !== 'paper' && !call
    // Clear the overhead camera on the return stroke.
    const lift = ease(Math.abs(u - action.stamp) / .5)
    stamp.position.set(.07 + .42 * lift, .806 + .19 * lift, .995)
    seal.visible = stamp.visible && u >= action.stamp
    if (call) return view(room, [.55 - p * .6, 1.62, 3.28 - p * .36], [-.06, 1.22, .45], 40, { sky: false, sunIntensity: 1.42, warmth: .57, shadowRange: 3.6 })
    if (rival) return view(room, [0, 1.64, .97], [0, .8, .83], 42, { sky: false, roll: -.06 })
    view(room, [p * .05 - .025, 1.42 - .05 * p, 1.01], [0, .8, .91], 39, { sky: false, roll: -.06, gold: .48 })
  }
}

export function ceremony(stage) {
  const hall = stage()
  slab(hall, walnut, 0, -.14, 3, 22, .28, 24)
  for (let i = -30; i <= 30; i++) cyl(hall, i % 2 ? 0x7d1924 : 0x641323, i * .31, 2, -2, .21, 8)
  sign(hall, 'ÅRETS FÖRETAGARE', 0, 3.4, -1.7, 6, .84, 0, '#241723', '#ffdf95')
  sign(hall, 'Alla har samma möjligheter.', 0, 2.65, -1.7, 6, .66, 0, '#241723', '#fff1df')
  const winner = builder(hall)
  box(hall, wood, 0, .54, .58, .96, 1.08, .49)
  box(hall, brass, 0, 1.07, .58, 1.05, .07, .53)
  bar(hall, ink, [-.31, 1, .61], [-.12, 1.44, .34], .016)
  round(hall, ink, -.12, 1.44, .34, .075)
  const arm = winner.arms[1], trophy = group(arm, 0, -.6, 0)
  award(hall, trophy)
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
    arm.rotation.z = .76 + ease((t - cuts.award) / 2) * 1.44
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
  const site = building(stage), paperwork = office(stage), prize = ceremony(stage)
  return shot => {
    if (['builder', 'site'].includes(shot.name)) return site(shot)
    if (['award', 'applause'].includes(shot.name)) return prize(shot)
    return paperwork(shot)
  }
}

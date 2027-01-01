// The Family's tiny fortune, a police line-up and the afterparty. The player and the builder share the stage with the night shift.
import { T, PI, tau, sin, cos, node, range, drum, slab, rod, hoop, finish, lit, mist, light, shot, bitmap, instances } from '../../trailer/art/workshop.js'
import { player } from '../../trailer/art/players.js'
import { cow } from '../../trailer/art/cow.js'
import { receipt } from '../../game-intro/film/council.js'
import { setupInteriorCinema } from '../../game-intro/film/setkit.js'
import { robeMesh } from '../../under-the-refinery/cult.js'
import { builder } from '../../under-the-refinery/builder.js'
import { batch } from '../../arkivet-lib/model.js'
import { trophyCup } from '../../under-the-refinery/municipal.js'
import { contact, ease, face, gloss, hash, lettered, mix } from '../art.js'

function room(scene, ctx, color) {
  const lighting = setupInteriorCinema(scene, ctx, { exposure: 1.17 })
  scene.background = new T.Color(color)
  ctx.key.position.set(-2, 4, 3)
  ctx.key.color.set(0xffe6ca)
  ctx.rim.position.set(1, 2, -3)
  ctx.rim.color.set(0x71bcff)
  ctx.rim.intensity = 2.4
  ctx.sky.intensity = .48
  gloss(scene, ctx, 24, 20, finish(color, .4, .14, { transparent: true, opacity: .78 }))
  return lighting
}

function robe(scene, x, z) {
  const g = robeMesh({ empty: true })
  scene.add(g)
  g.position.set(x, 0, z)
  contact(scene, x, .01, z, 1.4, 1)
  return g
}

const note = p => face(p, bitmap(1536, 714, receipt), 0, 0, 0, .48, .223, .18)

// Lowered through the vault ceiling, upside down, for precisely 103 euros.
export function kuppen(scene, ctx) {
  const lighting = room(scene, ctx, 0x182439)
  slab(scene, 0x253342, 0, 2.5, -2.6, 12, 6, .3)
  const steel = finish(0x798899, .32, .65)
  drum(scene, steel, 0, 1.9, -2.3, 1.88, .34, 'z')
  for (const r of [.65, 1.46, 1.78]) hoop(scene, 0x273546, 0, 1.9, -2.1, r, .065)
  for (let i = 0; i < 12; i++) drum(scene, 0xc3b7a0, 1.63 * sin(i * PI / 6), 1.9 + 1.63 * cos(i * PI / 6), -2.06, .07, .19, 'z')
  const red = lit(0xff1625, 3.2)
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
    rod(scene, red, .009, [side * .39, .03, -.6 + .3 * i], [side * (2 + i * .65), 4, -.6 + .3 * i])
  }
  for (const side of [-1, 1]) light(scene, 0xff1a17, 7, side * 1.2, 1.12, .32)
  drum(scene, steel, 0, .31, 0, .36, .62)
  drum(scene, 0x711425, 0, .65, 0, .4, .08)
  hoop(scene, lit(0x87ffef, 2), 0, .6, 0, .35, .02, 'y')
  const loot = note(scene), rope = node(scene), thief = player(rope)
  rope.rotation.z = PI
  thief.pose(0, { at: [0, 0, 0], feet: [[-.06, -.87, 0], [.06, -.87, 0]], hands: [[-.34, .2, .22], [.42, .88, .2]], smile: 1 })
  drum(rope, 0x141519, 0, -.77, 0, .158, .15)
  rod(rope, 0x3c3934, .024, [0, -.78, 0], [0, -6, 0])
  batch(scene)
  lighting.bakeEnv()
  return (cam, u) => {
    const lift = ease(u, .61, .98), y = 1.06 * (1 - ease(u, -.08, .5)) + 1.5 * lift
    rope.position.set(.26, 1.63 + y, -.2)
    loot.position.set(0, .74 + 1.5 * lift, .015)
    loot.rotation.set(-.42 + lift * .3, 0, -.12 * lift)
    shot(cam, [-.56 + u, 1.34 + lift * .78, 3.54 - 1.62 * ease(u, 0, .6)], [.08, 1.42 - .45 * ease(u, 0, .59) + lift * .86, 0], 38, .06 - .11 * u)
  }
}

export function vittnet(scene, ctx) {
  const lighting = room(scene, ctx, 0x243644)
  slab(scene, 0xabb9b7, 0, 1.65, -1.5, 13, 3.4, .2)
  for (let i = 0; i < 13; i++) {
    const y = .4 + i * .19
    slab(scene, 0x42505b, 0, y, -1.38, 13, .015, .01)
  }
  const who = player(scene), man = builder(scene, -2.36, 0, 0, 0xffcb37)
  const witness = robe(scene, .46, .06), suspect = cow(scene, 3)
  suspect.root.position.set(2.07, 0, -.25)
  const money = note(suspect.head)
  money.position.set(0, -.095, .51)
  money.rotation.set(-.82, 0, -.18)
  for (const [i, x] of [-2.36, -.94, .46, 2.07].entries()) {
    contact(scene, x, .012, 0, 1.2, 1.5)
    face(scene, lettered(280, 220, [['0' + (i + 1), 134, '#161b23']], { bg: '#f9df97' }), x, 2.28, -1.36, .46, .36)
  }
  const police = light(scene, 0x225fff, 14, -3, 2.65, 1)
  batch(scene)
  lighting.bakeEnv()
  return (cam, u, t) => {
    const k = ease(u, .19, .58), zoom = ease(u, .45, .87)
    who.pose(t, { at: [-.94, .97, .04], yaw: k * 1.02, open: k })
    man.head.rotation.y = k * .91
    witness.userData.hood.rotation.y = k * .99
    suspect.live(t, 0, .13 * sin(t * 3))
    police.color.setHex(Math.floor(u * 8) % 2 ? 0xfb3720 : 0x245dff)
    shot(cam, [mix(0, 2.37, k), 1.46, 6.7 - 3.5 * zoom], [mix(.08, 2.07, k), 1.18, 1], 35 - 6 * zoom)
  }
}

export function festen(scene, ctx) {
  const lighting = room(scene, ctx, 0x100e21)
  const cyan = lit(0x20eeef, 2), pink = lit(0xff2585, 2)
  slab(scene, 0x160f26, 0, 3, -5, 18, 6, .16)
  for (let i = -7; i <= 7; i++) {
    slab(scene, i % 2 ? pink : cyan, i * .84, 0, -.8, .017, .014, 8)
    slab(scene, cyan, 0, 0, i * .65, 13, .014, .016)
    slab(scene, i % 2 ? pink : cyan, i * .84, 2, -4.85, .045, 4, .04)
  }
  face(scene, lettered(1400, 240, [['RADIO GUPI', 196, '#fff5d5', 'Rubik', 800]], { bg: '#971148' }), 0, 3.03, -4.7, 4.5, .76, .9)
  const beams = range(8, i => {
    const g = node(scene, (i - 3.5) * 1.32, .28, -3.84)
    const color = i % 2 ? 0xff248d : 0x22e7ff
    mist(g, color, 0, 0, 0, 2, 2, .93).material.blending = T.AdditiveBlending
    for (let j = -2; j <= 2; j++) rod(g, i % 2 ? pink : cyan, .01, [0, 0, 0], [j * .34, 6, 0])
    return g
  })
  const crowd = [-2.75, -1.62, -.56, .55, 1.69, 2.78].map((x, i) => robe(scene, x, -1.46 - .28 * (i % 2)))
  const dancers = [0, 1, 2, 4, 3].map(id => player(scene, id, 'summer', { glasses: !id }))
  const man = builder(scene, .65, 0, -.18), cup = node(man.arms[1], 0, -.6, 0)
  trophyCup(cup)
  const lamps = [-1, 1].map(s => light(scene, s < 0 ? 0x14eaff : 0xff267f, 20, s * 2.4, 2, 1.2))
  const confetti = instances(scene, new T.BoxGeometry(.035, .064, .008), lit(0xffffff, 1.5), 650, (o, i) => {
    o.position.set(hash(i) * 10 - 5, hash(i, 2) * 6, hash(i, 3) * 4 - 3)
    o.rotation.set(i, i * 7, i * .39)
    return new T.Color().setHSL(hash(i, 4), .95, .63)
  })
  batch(scene)
  lighting.bakeEnv()
  return (cam, u, t) => {
    const beat = u * 12, angle = beat * PI, pull = ease(beat, .6, 4.2)
    const jump = Math.max(0, sin((beat - .05) * PI)) * .2
    dancers.forEach(({ pose }, i) => {
      const sway = sin(angle + .32 * i), x = [-.62, -1.98, 1.99, -3.3, 3.3][i]
      const h = .905 + .05 * cos(angle * 2) + jump
      pose(t, { at: [x + sway * .07, h, i ? -.28 : .13], smile: 1, open: .76, pitch: -.11, yaw: .45 * sway,
        turn: -.09 * x, sway: .12 * sway, twist: .24 * sway,
        feet: [[-.18, .09 + jump - h, .09], [.18, .09 + jump - h, -.06]],
        hands: [[-.41, .61 + .29 * sway, .22], [.41, .61 - .29 * sway, .22]] })
    })
    man.g.position.y = jump
    man.g.rotation.z = -.095 * sin(angle)
    man.head.rotation.y = -.25 + .48 * sin(angle)
    man.arms[0].rotation.z = -1.64 + .86 * cos(angle)
    man.arms[1].rotation.z = 2.35 + .47 * sin(angle)
    cup.rotation.z = -man.arms[1].rotation.z
    crowd.forEach((g, i) => {
      g.position.y = jump * 1.5
      g.rotation.z = .19 * sin(angle + i * .23)
      g.userData.hood.rotation.x = .33 * sin(2 * angle)
      g.userData.hood.rotation.y = .45 * cos(angle)
    })
    beams.forEach((g, i) => { g.rotation.z = .58 * sin(angle * .5 + i) })
    lamps.forEach((l, i) => { l.intensity = 24 + 15 * cos(angle + i * PI) })
    confetti.position.y = 3.8 - t * 1.84
    shot(cam, [.5 * sin(u * tau), 1.4 + .4 * cos(angle * .25), 3.15 + 3.0 * pull - 2 * ease(beat, 9, 12)],
      [0, 1.43, -.35], 39 + 5 * pull, .052 * sin(angle * .5))
  }
}

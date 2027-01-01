// Borgåbladet goes to press: the paper races through the machine, the copies come down the belt, and one of them spins up to the
// camera as it has in every film with a newspaper in it. The headlines are the game's own (src/tycoon/paper.js PROJ).
import { T, PI, form, node, lit, motes, shot, slab, drum, rod, finish, light, bitmap, surfaceMat } from '../../trailer/art/workshop.js'
import { setupInteriorCinema, concreteMat, brickMat } from '../../game-intro/film/setkit.js'
import { SLAB, contact, ease, gloss, hash, mix } from '../art.js'

const PAGES = [
  ['Rekordförsäljning av kuvert', 'Pappershandeln i Borgå har sålt slut på bruna kuvert i storlek C4.', 'kuvert'],
  ['Ny höpress väcker grannarna', 'Den hydrauliska höpressen i Tjusterby väser dygnet runt.', 'bal'],
  ['Busstillstånd beviljat i bastun', 'Mötet hölls enligt protokollet ”på övre laven”.', 'buss'],
  ['Hockeylaget får ny sponsor', 'Hinthaaran Junnut spelar nästa säsong med en höbal på bröstet.', 'bal'],
]
const INK = '#1c1b19', GREY = '#8d887c'
function front([head, lead, art], i) {
  return bitmap(1024, 1448, (g, w) => {
    g.fillStyle = '#ece5d3'; g.fillRect(0, 0, w, 1448)
    g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'alphabetic'
    g.font = `400 150px ${SLAB}`; g.fillText('Borgåbladet', w / 2, 168, 930)
    g.fillRect(48, 200, w - 96, 5); g.fillRect(48, 250, w - 96, 2)
    g.font = '500 28px Inter'; g.fillText(`Nr ${i + 1}   ·   Östra Nylands enda oberoende tidning   ·   2 €`, w / 2, 238, 900)
    // the headline, in as many lines as it takes
    g.font = `400 112px ${SLAB}`
    const lines = ['']
    for (const word of head.split(' ')) { const t = `${lines.at(-1)} ${word}`.trim(); if (g.measureText(t).width > w - 110) lines.push(word); else lines[lines.length - 1] = t }
    lines.forEach((l, k) => g.fillText(l, w / 2, 372 + k * 118, w - 100))
    let y = 372 + lines.length * 118 - 62
    g.font = '500 35px Inter'; g.fillText(lead, w / 2, y, w - 110); y += 36
    // the picture, in newsprint's grey dots
    const ph = 1030 - y; g.fillStyle = '#cfc8b6'; g.fillRect(50, y, w - 100, ph)
    g.save(); g.beginPath(); g.rect(50, y, w - 100, ph); g.clip(); g.translate(w / 2, y + ph * .62)
    g.fillStyle = '#9b9587'; g.fillRect(-500, 40, 1000, 400)
    if (art === 'kuvert') for (let k = 0; k < 9; k++) { g.save(); g.translate((k % 3 - 1) * 250 + k * 12, 70 - Math.floor(k / 3) * 92); g.rotate((hash(k) - .5) * .3); g.fillStyle = ['#6e685c', '#7d7668', '#5c574d'][k % 3]; g.fillRect(-125, -75, 250, 150); g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(-125, -75, 250, 150); g.beginPath(); g.moveTo(-125, -75); g.lineTo(0, 20); g.lineTo(125, -75); g.stroke(); g.restore() }
    if (art === 'bal') for (const [x, yy, r] of [[-230, 10, 105], [0, -10, 125], [235, 12, 102], [-110, -165, 92], [120, -165, 92]]) { g.fillStyle = '#f0eadb'; g.beginPath(); g.arc(x, yy, r, 0, 7); g.fill(); g.strokeStyle = '#6e685c'; g.lineWidth = 6; for (const q of [.3, .55, .8, 1]) { g.beginPath(); g.arc(x, yy, r * q, 0, 7); g.stroke() } }
    if (art === 'buss') { g.fillStyle = '#4d4941'; g.beginPath(); g.roundRect(-330, -150, 660, 220, 26); g.fill(); g.fillStyle = '#e6dfcd'; for (let k = 0; k < 6; k++) g.fillRect(-300 + k * 102, -120, 86, 78); g.fillStyle = INK; for (const x of [-200, 210]) { g.beginPath(); g.arc(x, 75, 48, 0, 7); g.fill() } }
    g.restore()
    // columns of small print
    g.fillStyle = GREY
    for (let c = 0; c < 4; c++) for (let l = 0; l < 20; l++) g.fillRect(50 + c * 236, 1066 + l * 17, (l % 7 === 6 ? .55 : .93 + .07 * hash(c, l)) * 216, 7)
  })
}
// the way the paper takes through the machine, in the plane the rollers turn in: [x, y] of each roller, its size, and the side it goes round
const R = .42, UNIT = 3.6, UNITS = 5
export function pressen(scene, ctx) {
  const { key, rim, sky, onDrop } = ctx
  const room = setupInteriorCinema(scene, ctx, { exposure: 1.1, envIntensity: .55, middle: new T.Vector3(0, 2.4, 4), far: 120 })
  scene.background = new T.Color(0x11100e)
  scene.fog = new T.FogExp2(0x17130f, .02)
  const pages = PAGES.map(front), W = 2.5
  gloss(scene, ctx, 60, 26, concreteMat({ color: 0x4d4a46, rx: 12, ry: 5, roughness: .5, seed: 3 }), { x: 2, z: 2, color: 0x777777 }).material.opacity = .86
  scene.children.at(-1).material.transparent = true
  slab(scene, brickMat({ rx: 12, ry: 3 }), 2, 4, -5.5, 60, 9, .3)
  for (let i = -5; i < 7; i++) { slab(scene, lit(0x9fb8d6, .5), i * 4.4, 5.6, -5.33, 2.6, 2.6, .03); for (const d of [-.43, .43]) { slab(scene, 0x1d2124, i * 4.4 + d, 5.6, -5.28, .07, 2.6, .06); slab(scene, 0x1d2124, i * 4.4, 5.6 + d, -5.28, 2.6, .07, .06) } }

  const green = finish(0x1f4a41, .42, .35), steel = finish(0xb9c0c2, .22, .9), inked = finish(0x17181a, .2, .5), brass = finish(0xc79a45, .3, .85), stripe = finish(0xe9e2cf, .6)
  const rollers = [], path = []
  const x0 = -UNITS * UNIT + 2
  for (let u = 0; u < UNITS; u++) {
    const x = x0 + u * UNIT
    for (const s of [-1, 1]) {
      slab(scene, green, x, 1.75, s * (W / 2 + .24), 2.5, 3.5, .3, .06)
      slab(scene, green, x, 3.55, s * (W / 2 + .24), 1.5, .5, .3, .06)
      slab(scene, brass, x, 3.05, s * (W / 2 + .41), 1.2, .26, .03)
      for (const [dx, dy] of [[-.55, .9], [.55, .9], [-.55, 2.1], [.55, 2.1]]) { drum(scene, brass, x + dx, dy, s * (W / 2 + .42), .17, .08, 'z'); const g = node(scene, x + dx, dy, s * (W / 2 + .47)); rollers.push([g, dx < 0 ? 1 : -1]); for (let k = 0; k < 3; k++) { const q = slab(g, steel, 0, 0, 0, .27, .035, .03); q.rotation.z = k * PI / 3 } }
    }
    for (const [dx, dy, m] of [[-.55, .9, steel], [.55, .9, inked], [-.55, 2.1, inked], [.55, 2.1, steel]]) {
      const g = node(scene, x + dx, dy, 0); drum(g, m, 0, 0, 0, R, W + .1, 'z'); for (let k = 0; k < 3; k++) { const q = slab(g, m === inked ? steel : inked, 0, 0, 0, .1, R * 2 + .012, W * .96); q.rotation.z = k * PI / 3 }
      rollers.push([g, dx < 0 ? 1 : -1])
    }
    // (in at the foot, up between the two pairs, over the top and on to the next)
    path.push([x - 1.15, .36], [x - .2, .36], [x, .75], [x, 1.5], [x, 2.4], [x + .05, 3.5], [x + .5, 3.95], [x + 1.2, 3.95], [x + UNIT / 2, 3.5], [x + UNIT / 2, 1.2])
  }
  const exit = x0 + UNITS * UNIT - .6
  path.push([exit - .4, .5], [exit + .2, .8], [exit + .7, 1.35])
  const curve = new T.CatmullRomCurve3(path.map(([x, y]) => new T.Vector3(x, y, 0)), false, 'catmullrom', .35), n = 900, along = curve.getSpacedPoints(n), long = curve.getLength()
  const web = new T.BufferGeometry(), pos = [], uv = [], idx = []
  along.forEach((q, i) => { for (const s of [-1, 1]) { pos.push(q.x, q.y, s * W / 2 * .94); uv.push(s < 0 ? 0 : 1, i / n * long / 1.77) } if (i) { const a = i * 2; idx.push(a - 2, a - 1, a, a, a - 1, a + 1) } })
  web.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); web.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); web.setIndex(idx); web.computeVertexNormals()
  const print = pages[0].clone(); print.wrapS = print.wrapT = T.RepeatWrapping; print.repeat.set(2, 1); print.needsUpdate = true
  form(scene, web, finish(0xffffff, .8, 0, { map: print, side: T.DoubleSide })).receiveShadow = true
  onDrop(() => print.dispose())

  // the belt, and the copies on it one over the next
  const BELT = 9.5, by = 1.1
  for (const s of [-1, 1]) { slab(scene, green, exit + BELT / 2 + .4, by - .12, s * .98, BELT, .22, .1); for (let k = 0; k < 4; k++) slab(scene, green, exit + 1 + k * 2.6, by / 2 - .1, s * .98, .14, by, .14) }
  slab(scene, inked, exit + BELT / 2 + .4, by - .05, 0, BELT, .04, 1.84)
  const copies = Array.from({ length: 34 }, (_, i) => { const g = node(scene); slab(g, stripe, 0, -.008, 0, 1.06, .014, 1.5); const q = form(g, new T.PlaneGeometry(1.06, 1.5), finish(0xffffff, .78, 0, { map: pages[i % 4] }), 0, .001, 0); q.rotation.set(-PI / 2, 0, 0); return g })
  // (they are read from beyond the belt's end: turned to face there)
  for (const g of copies) { g.scale.set(1, 1, 1); g.children[1].rotation.z = PI / 2; g.children[1].scale.set(1, .71, 1); g.children[1].geometry = new T.PlaneGeometry(1.5, 1.49) }
  const stack = node(scene, exit + BELT + 1.25, 0, 0); slab(stack, surfaceMat(0x8a6238, 'oak', 1, .85, .006), 0, .09, 0, 1.3, .18, 1.8); for (let i = 0; i < 18; i++) { const q = slab(stack, stripe, (hash(i) - .5) * .05, .2 + i * .034, (hash(i, 1) - .5) * .05, 1.06, .03, 1.5); q.rotation.y = (hash(i, 2) - .5) * .06 }
  contact(scene, stack.position.x, .012, 0, 2.4, 2.9)
  // the one that comes up
  const hero = node(scene), sheet = form(hero, new T.PlaneGeometry(1.06, 1.5, 24, 30), finish(0xffffff, .82, 0, { map: pages[0], side: T.DoubleSide }))
  sheet.castShadow = false

  const shades = []
  for (let i = -3; i < 5; i++) { const x = i * 3.6; rod(scene, 0x22282a, .02, [x, 9, 2.6], [x, 5.3, 2.6]); const hat = form(scene, new T.ConeGeometry(.55, .4, 28, 1, true), finish(0x23463f, .4, .4, { side: T.DoubleSide }), x, 5.2, 2.6); hat.castShadow = false; drum(scene, lit(0xffdca4, 2.6), x, 5.08, 2.6, .17, .1); shades.push(x) }
  for (const x of [-9, -2.5, 4, 10]) light(scene, 0xffce93, 62, x, 4.7, 2.8)
  key.color.set(0xffdcb0); key.intensity = 1.7; key.position.set(4, 11, 9); key.target.position.set(0, 1, 0); key.castShadow = true; key.shadow.mapSize.set(4096, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .02
  Object.assign(key.shadow.camera, { left: -18, right: 18, top: 8, bottom: -7, near: 1, far: 32 }); key.shadow.camera.updateProjectionMatrix()
  rim.color.set(0x8fb4ea); rim.position.set(-4, 6, -8); rim.intensity = .8
  sky.color.set(0xd6dde4); sky.groundColor.set(0x5a4a3a); sky.intensity = .5
  hero.visible = false
  room.bakeEnv()
  hero.visible = true
  const dust = motes(scene, 0xffe2b4, .02, 500, (i, t) => [hash(i, 1) * 26 - 14, (hash(i, 2) * 5 + t * .12) % 5, hash(i, 3) * 5 + .5])
  const V = 2.1, face = new T.Matrix4(), eye = new T.Vector3(), q0 = new T.Quaternion(), spin = new T.Quaternion(), ahead = new T.Vector3(), axis = new T.Vector3(0, 0, 1)
  return (cam, _u, t) => {
    print.offset.y = -t * 4.2
    for (const [g, s] of rollers) g.rotation.z = -s * t * 11
    copies.forEach((g, i) => { const gap = .29, d = (i * gap + V * t) % (copies.length * gap); g.position.set(exit + .35 + d, by + .045 + .0005 * d + .014 * Math.sin(t * 30 + i), 0); g.rotation.set(0, (hash(i) - .5) * .05, -.056) })
    dust(t)
    const k = ease(t, -.4, 4.1), x = mix(x0 + 1.3, exit + BELT * .97, k), down = ease(t, 1.3, 3.7), shake = .006 * Math.sin(t * 61)
    shot(cam, [x, mix(2.5, 2.75, down) + shake, mix(5.9, .25, down)], [x - mix(-2.4, 4.4, down), mix(2.05, 1.1, down), 0], mix(50, 44, down), mix(-.04, 0, down))
    // up from the pile, turning, until it fills the picture
    const up = ease(t, 4.05, 5.15)
    hero.visible = t > 4.05
    eye.copy(cam.position); ahead.set(0, 0, -1).applyQuaternion(cam.quaternion)
    face.identity()
    sheet.position.set(0, 0, 0)
    hero.position.copy(eye).addScaledVector(ahead, mix(7, 1.5, up)).add(new T.Vector3(0, mix(-1.6, -.22, up), 0))
    q0.copy(cam.quaternion); spin.setFromAxisAngle(axis, (1 - up) * 13 + .035); hero.quaternion.copy(q0).multiply(spin)
    hero.scale.setScalar(mix(.25, 1, up) * (1 + .03 * ease(t, 5.1, 6)))
  }
}

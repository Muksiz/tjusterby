// The villagers as GEM-1 remembers them: one man, many times over, with seven fingers on each hand. And GEM-1 itself, in training.
import { T, PI, sin, cos, node, form, slab, rod, drum, bitmap, finish, oval, range } from '../trailer/art/workshop.js'
import { cloth } from '../trailer2/art/skin.js'
import { computer } from '../trailer2/sets/gemet.js'

const face = (draw) => new T.MeshStandardMaterial({ transparent: true, roughness: 0.6, map: bitmap(512, 512, (c) => {
  c.lineCap = 'round'
  c.lineWidth = 22
  c.strokeStyle = c.fillStyle = '#1b1512'
  draw(c)
}) })
let faces
const looks = () => (faces ??= {
  happy: face((c) => {
    for (const x of [150, 362]) { c.beginPath(); c.moveTo(x - 46, 215); c.lineTo(x, 165); c.lineTo(x + 46, 215); c.stroke() }
    c.beginPath(); c.moveTo(130, 290); c.lineTo(382, 290); c.arc(256, 290, 126, 0, PI); c.fill()
    c.fillStyle = '#f4efe4'; c.fillRect(150, 296, 212, 34)
  }),
  stare: face((c) => {
    for (const x of [150, 362]) {
      c.fillStyle = '#f7f3ea'; c.beginPath(); c.arc(x, 195, 62, 0, 2 * PI); c.fill(); c.lineWidth = 12; c.stroke()
      c.fillStyle = '#1b1512'; c.beginPath(); c.arc(x, 195, 17, 0, 2 * PI); c.fill()
    }
    c.lineWidth = 18; c.beginPath(); c.moveTo(176, 372); c.lineTo(336, 372); c.stroke()
  }),
})
const flesh = finish(0xd9a27c, 0.62), hair = finish(0x6a4426, 0.8), jeans = cloth(0x2b3f63, { own: true }), shoe = finish(0x2a211b, 0.5)
const shirts = [0x2f6db5, 0xb5301f, 0xd9a520, 0x3c7d4a].map((c) => cloth(c, { own: true }))
const hats = [0xe8572a, 0x2aa7c9, 0xf2c53d, 0xc13f8d].map((c) => finish(c, 0.45))

function hand(p) {
  const g = node(p, 0, -0.6, 0)
  slab(g, flesh, 0, -0.04, 0, 0.13, 0.11, 0.055, 0.02)
  // (the sixth and the seventh are where there was room)
  return range(7, (i) => {
    const a = (i - 3) * 0.33, f = node(g, sin(a) * 0.055, -0.075 - cos(a) * 0.01, 0)
    f.rotation.z = a
    slab(f, flesh, 0, -0.055, 0, 0.022, 0.12, 0.03, 0.01)
    return f
  })
}
export function hat(p, i, ...at) {
  const g = node(p, ...at)
  form(g, new T.ConeGeometry(0.11, 0.27, 32), hats[i % 4], 0, 0.13, 0)
  oval(g, finish(0xfbf7ee, 0.9), 0, 0.28, 0, 0.032)
  return g
}
export function villager(p, x, z, { turn = 0, i = 0, y = 0.07, party = false } = {}) {
  const root = node(p, x, y, z), body = node(root), shirt = shirts[i % 4]
  root.rotation.y = turn
  for (const s of [-1, 1]) {
    slab(body, jeans, s * 0.115, 0.42, 0, 0.2, 0.72, 0.22, 0.03)
    slab(body, shoe, s * 0.115, 0.045, 0.035, 0.21, 0.09, 0.3, 0.03)
  }
  slab(body, shirt, 0, 1.06, 0, 0.5, 0.6, 0.27, 0.05)
  const arms = [-1, 1].map((s) => {
    const a = node(body, s * 0.34, 1.29, 0)
    slab(a, shirt, 0, -0.16, 0, 0.17, 0.42, 0.2, 0.04)
    slab(a, flesh, 0, -0.45, 0, 0.14, 0.24, 0.16, 0.03)
    a.userData.fingers = hand(a)
    return a
  })
  const head = node(body, 0, 1.38, 0)
  slab(head, flesh, 0, 0.19, 0, 0.36, 0.36, 0.33, 0.08)
  slab(head, hair, 0, 0.355, -0.015, 0.385, 0.1, 0.36, 0.045)
  slab(head, hair, 0, 0.24, -0.13, 0.385, 0.26, 0.13, 0.045)
  const mask = form(head, new T.PlaneGeometry(0.31, 0.31), looks().happy, 0, 0.17, 0.168)
  if (party) hat(head, i + 1, 0, 0.4, 0)
  return {
    root, body, head, arms,
    look: (name) => { mask.material = looks()[name] },
    // arms: how far each is lifted, 0 to 1; hop: metres
    move(left, right, hop = 0, sway = 0) {
      arms[0].rotation.z = -left * 2.75 - 0.06
      arms[1].rotation.z = right * 2.75 + 0.06
      body.position.y = hop
      body.rotation.z = sway
    },
  }
}

const GREEN = '#58f5a4'
function screen(state) {
  return (c) => {
    c.fillStyle = '#010302'
    c.fillRect(0, 0, 1024, 768)
    c.fillStyle = c.strokeStyle = GREEN
    c.lineWidth = 30
    c.lineCap = 'round'
    c.textAlign = 'center'
    const line = (...pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke() }
    const { mode, rep = 0, load = 0 } = state
    if (mode === 'alone') {
      for (const x of [330, 694]) c.fillRect(x - 35, 230, 70, 130)
      c.beginPath(); c.arc(512, 620, 110, 1.2 * PI, 1.8 * PI); c.stroke()
    } else if (mode === 'train') {
      for (const s of [-1, 1]) line([512 + s * 240, 190 - 20 * rep], [512 + s * 130, 260], [512 + s * 240, 330 + 20 * rep])
      c.beginPath(); c.ellipse(512, 430, 70 + 20 * rep, 22 + 55 * rep, 0, 0, 2 * PI); c.fill()
      c.lineWidth = 8
      c.strokeRect(162, 590, 700, 56)
      c.fillRect(174, 602, 676 * load, 32)
      c.font = '700 62px "Liberation Mono", monospace'
      c.fillText(`TRÄNAR  ${Math.round(load * 100)} %`, 512, 715)
    } else if (mode === 'stare') {
      for (const x of [320, 704]) {
        c.beginPath(); c.arc(x, 330, 120, 0, 2 * PI); c.stroke()
        c.beginPath(); c.arc(x, 330, 30, 0, 2 * PI); c.fill()
      }
      line([400, 600], [624, 600])
    } else {
      for (const x of [320, 704]) { c.beginPath(); c.arc(x, 300, 95, 1.1 * PI, 1.9 * PI); c.stroke() }
      // (more teeth than one needs)
      c.beginPath(); c.moveTo(190, 430); c.lineTo(834, 430); c.quadraticCurveTo(780, 680, 512, 690); c.quadraticCurveTo(244, 680, 190, 430); c.fill()
      c.strokeStyle = '#010302'; c.lineWidth = 7
      for (let x = 226; x < 834; x += 36) line([x, 430], [x, 690])
      line([190, 540], [834, 540])
    }
    c.textAlign = 'left'
  }
}
export function gem(p, x, z, turn) {
  const root = node(p, x, 0.07, z), state = { mode: 'alone' }
  root.rotation.y = turn
  // a crate to stand on
  const card = finish(0xa67c4c, 0.9)
  slab(root, card, 0, 0.3, 0.12, 0.86, 0.6, 0.98, 0.012)
  const label = bitmap(1024, 420, (c, w, h) => {
    c.fillStyle = '#a67c4c'; c.fillRect(0, 0, w, h)
    c.fillStyle = '#3a2817'; c.textAlign = 'center'; c.font = '700 190px Rubik'; c.fillText('GOOGOL', w / 2, 230)
    c.font = '600 74px Rubik'; c.fillText('DENNA SIDA NER', w / 2, 350)
  })
  form(root, new T.PlaneGeometry(0.72, 0.295), finish(0xffffff, 0.9, 0, { map: label }), 0, 0.32, 0.614)
  const top = node(root, 0, 0.605, 0), body = node(top)
  body.scale.setScalar(1.15)
  const show = computer(body, 0, 0, 0.012, screen(state))
  // a headband, and arms that somebody has screwed on
  slab(body, finish(0xc22b1e, 0.95), 0, 0.506, 0.1, 0.436, 0.04, 0.148, 0.012)
  const iron = finish(0x2a2d30, 0.4, 0.6), beige = finish(0xc9bd9c, 0.6)
  const arms = [-1, 1].map((s) => {
    const upper = node(body, s * 0.25, 0.4, 0.06)
    oval(upper, iron, 0, 0, 0, 0.045)
    upper.rotation.z = s * 0.35
    slab(upper, beige, 0, -0.12, 0, 0.075, 0.24, 0.085, 0.02)
    const fore = node(upper, 0, -0.24, 0)
    oval(fore, iron, 0, 0, 0, 0.042)
    slab(fore, beige, 0, -0.1, 0, 0.065, 0.2, 0.075, 0.02)
    rod(fore, iron, 0.014, [-0.11, -0.22, 0], [0.11, -0.22, 0])
    for (const e of [-1, 1]) for (const k of [0, 1]) drum(fore, iron, e * (0.085 + k * 0.03), -0.22, 0, 0.085 - k * 0.018, 0.026, 'x')
    return fore
  })
  return {
    root, state,
    // rep: how far up the weights are, 0 to 1
    live(t, rep) {
      state.rep = rep
      arms.forEach((a) => { a.rotation.x = -0.5 - 1.95 * rep })
      body.position.y = 0.012 * rep
      body.rotation.x = -0.05 * rep
      show(t, 0)
    },
  }
}

import * as T from 'three'
import { grain, group, mesh, ball, drum, box, tube, lathe, ivory, dark, skin, red } from './props.js'
const { cos, sin, PI } = Math
const suits = [0x147979, 0xe19324, 0x964136, 0x344256, 0x457289]
const weave = grain('#b9b9b9', 18).map
weave.wrapS = weave.wrapT = T.RepeatWrapping
weave.repeat.set(2, 2)
const fabric = suits.map(
  (color) => new T.MeshStandardMaterial({ color, bumpMap: weave, bumpScale: 0.0018, roughness: 0.86 }),
)
const hair = [0x4d291b, 0x9b582d, 0x30201f, 0x757177, 0xc3894e]
const face = [
  [0, -0.353],
  [0.09, -0.347],
  [0.155, -0.315],
  [0.223, -0.26],
  [0.268, -0.18],
  [0.294, -0.08],
  [0.3, 0.04],
  [0.298, 0.15],
  [0.27, 0.23],
  [0.21, 0.29],
  [0.1, 0.33],
  [0, 0.345],
]
const torso = [
  [0, -0.1],
  [0.351, -0.09],
  [0.32, 0.2],
  [0.367, 0.55],
  [0.374, 0.68],
  [0.34, 0.754],
  [0.19, 0.82],
  [0.12, 0.84],
  [0, 0.84],
]
const gold = new T.MeshStandardMaterial({ color: 0xffbd4e, metalness: 0.32, roughness: 0.22 })

export function hand(p, ring = false) {
  const h = group(p, 0, 0, 0)
  ball(h, skin, 0, 0.065, 0, 0.088, 0.112, 0.049)
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.043
    ball(h, skin, x, 0.181, 0, 0.023, 0.084 - 0.009 * Math.abs(1 - i), 0.024).rotation.z = -x
    if (ring && i === 2) drum(h, gold, x, 0.16, 0, 0.027, 0.035)
  }
  ball(h, skin, -0.084, 0.097, 0.022, 0.035, 0.086, 0.041).rotation.z = 0.44
  return h
}

// The shoulder, elbow and wrist are independent so the hands can carry props.
function arm(body, s, shirt) {
  const joint = group(body, s * 0.346, 0.67, 0)
  ball(joint, shirt, 0, -0.135, 0, 0.133, 0.252, 0.146)
  drum(joint, shirt, 0, -0.28, 0, 0.116, 0.064)
  ball(joint, skin, 0, -0.347, 0, 0.095, 0.154, 0.101)
  const elbow = group(joint, 0, -0.413, 0)
  ball(elbow, skin, 0, -0.155, 0, 0.087, 0.232, 0.088)
  const wrist = hand(elbow)
  wrist.position.y = -0.35
  wrist.rotation.z = PI
  return { joint, elbow, wrist }
}

export function actor(p, x, y, z, id = 0, style = 'shirt') {
  const body = group(p, x, y, z),
    shirt = style === 'bare' ? skin : fabric[id],
    locks = hair[id]
  lathe(body, shirt, 0, 0, 0, torso).scale.z = 0.65
  drum(body, skin, 0, 0.896, 0, 0.137, 0.29)
  if (style !== 'bare') {
    const collar = mesh(body, new T.TorusGeometry(0.164, 0.032, 16, 56), ivory, 0, 0.811, 0)
    collar.rotation.x = PI / 2
    for (let i = 0; i < 4; i++) ball(body, ivory, 0, 0.64 - i * 0.154, 0.243, 0.015)
    for (const s of [-1, 1]) box(body, shirt, s * 0.136, 0.739, 0.166, 0.178, 0.14, 0.035).rotation.z = s * 0.43
    if (style === 'formal' || style === 'cap') {
      box(body, ivory, 0, 0.52, 0.233, 0.202, 0.435, 0.032)
      box(body, red, 0, 0.5, 0.267, 0.079, 0.466, 0.023)
      for (const s of [-1, 1]) box(body, shirt, s * 0.148, 0.59, 0.248, 0.111, 0.477, 0.042).rotation.z = -s * 0.36
    }
  }
  const left = arm(body, -1, shirt),
    right = arm(body, 1, shirt)
  const head = group(body, 0, 1.235, 0.015)
  head.scale.set([1, 0.96, 1.08, 1.04, 0.93][id], [1, 1.04, 0.98, 1.01, 1.04][id], 1)
  lathe(head, skin, 0, 0, 0, face).scale.z = 1.05
  const fringe = group(head, 0, 0, 0)
  ball(head, locks, 0, 0.118, -0.112, 0.314, 0.265, 0.255)
  if (style === 'cap') {
    drum(head, dark, 0, 0.27, 0, 0.335, 0.167)
    drum(head, gold, 0, 0.224, 0, 0.338, 0.024)
    ball(head, dark, 0, 0.19, 0.25, 0.325, 0.025, 0.25)
    ball(head, gold, 0, 0.294, 0.335, 0.046, 0.048, 0.009)
  } else {
    ball(head, locks, 0, 0.259, -0.012, 0.311, 0.126, 0.31)
    for (let i = 0; i < 19; i++) {
      const a = (i - 9) / 10,
        r = Math.sqrt(1 - a * a)
      const wave = id === 4 ? 0.092 : id === 0 ? 0.054 : 0.029
      const tuft = ball(
        fringe,
        locks,
        0.287 * a,
        0.254 + wave * sin(5 * a + id),
        0.219 * r,
        0.058,
        id === 2 ? 0.049 : 0.079,
        0.118,
      )
      for (let j = 0; j < 3; j++) {
        const h = 0.254 + wave * sin(5 * a + id)
        const x = 0.287 * a + 0.011 * j
        tube(
          fringe,
          locks,
          0.006,
          [x - 0.044, h + 0.032, 0.209 * r],
          [x, h + 0.07, 0.283 * r],
          [x + 0.032, h - 0.019, 0.332 * r],
        )
      }
      tuft.rotation.set(0.34, -0.53, 0.39 + 0.1 * sin(i))
    }
  }
  if (id === 4)
    for (let i = 0; i < 16; i++) {
      const a = (PI * i) / 15
      ball(head, locks, 0.249 * cos(a), 0.12, -0.281 - 0.044 * sin(a), 0.058, 0.214, 0.057)
    }
  if (id === 0 && style !== 'shades') {
    for (const s of [-1, 1]) {
      mesh(head, new T.TorusGeometry(0.098, 0.007, 12, 48), dark, s * 0.126, 0.02, 0.335).rotation.y = s * 0.15
      tube(head, dark, 0.007, [s * 0.22, 0.05, 0.33], [s * 0.269, 0.061, 0.251], [s * 0.313, 0.053, 0.04])
    }
    box(head, dark, 0, 0.03, 0.35, 0.052, 0.009, 0.009)
  }
  const eyes = []
  for (const s of [-1, 1]) {
    ball(head, skin, 0.295 * s, -0.022, 0, 0.055, 0.089, 0.056)
    ball(head, 0xb66049, 0.316 * s, -0.022, 0.035, 0.027, 0.057, 0.024)
    ball(head, locks, 0.284 * s, 0.123, 0.039, 0.034, 0.139, 0.104)
    const eye = group(head, 0.119 * s, 0.018, 0.278)
    eye.rotation.y = 0.32 * s
    ball(eye, ivory, 0, 0, 0, 0.069, 0.047, 0.034)
    const pupil = group(eye, 0, 0, 0.033)
    ball(pupil, id % 2 ? 0x365968 : 0x594128, 0, 0, 0, 0.034, 0.036, 0.009)
    ball(pupil, 0x191218, 0, 0, 0.007, 0.021, 0.024, 0.006)
    ball(pupil, ivory, -0.009, 0.013, 0.012, 0.008)
    const brow = group(head, 0.121 * s, 0.111, 0.294)
    brow.rotation.y = 0.39 * s
    tube(brow, locks, 0.014, [-0.073, 0, 0], [0, 0.014, 0.008], [0.073, 0, 0])
    eyes.push({ eye, pupil, brow, s })
    if (style === 'shades') {
      box(head, dark, s * 0.128, 0.026, 0.338, 0.236, 0.153, 0.045, 0.022).rotation.y = s * 0.15
      tube(head, dark, 0.012, [s * 0.233, 0.069, 0.327], [s * 0.282, 0.073, 0.251], [s * 0.315, 0.032, 0])
      box(head, 0x718c9c, s * 0.131, 0.074, 0.364, 0.152, 0.008, 0.01).rotation.y = s * 0.15
    }
  }
  if (style === 'shades') box(head, dark, 0, 0.056, 0.354, 0.047, 0.015, 0.023)
  ball(head, skin, 0, -0.033, 0.303, 0.045, 0.091, 0.045)
  ball(head, skin, 0, -0.079, 0.335, 0.065, 0.049, 0.063)
  if (id === 3 || id === 2)
    for (const s of [-1, 1]) ball(head, locks, s * 0.064, -0.131, 0.287, 0.081, 0.031, 0.035).rotation.z = -s * 0.21

  // Deform the lips and teeth along a shared smile arc, keeping the corners closed.
  const mouth = group(head, 0, -0.178, 0.279)
  const lips = ball(mouth, 0x60262a, 0, 0, 0, 0.112, 0.017, 0.024)
  const teeth = ball(mouth, ivory, 0, 0.005, 0.009, 0.093, 0.012, 0.018)
  const corners = [-1, 1].map((s) => ball(mouth, 0x742f2a, s * 0.104, 0.009, -0.013, 0.028, 0.009, 0.012))
  function act(t, { turn = 0, tilt = 0, nod = 0, smile = 0, open = 0, lift = 0, look = 0, squint = 0, wind = 0 } = {}) {
    const phase = t * 2.7 + id * 4
    head.rotation.set(nod + 0.017 * sin(phase), turn, tilt, 'YXZ')
    head.position.y = 1.235 + 0.008 * sin(phase)
    fringe.rotation.x = wind * 0.08 * sin(phase * 6)
    const blink = 1 - 0.96 * Math.pow(Math.max(0, cos(t * 2.35 + id * 3)), 128)
    for (const { eye, pupil, brow, s } of eyes) {
      eye.scale.y = blink * (1 - 0.76 * squint + 0.17 * lift)
      pupil.position.x = look * 0.025
      brow.position.y = 0.104 + lift * 0.044 + 0.011 * s * sin(phase)
      brow.rotation.z = s * (-0.07 - 0.25 * lift)
    }
    lips.scale.set(0.102 + 0.032 * smile, 0.011 + open * 0.056, 0.026)
    teeth.visible = smile > 0.32 && open > 0.18
    teeth.scale.x = 0.108 * smile
    teeth.position.y = 0.018 * open
    for (const [i, c] of corners.entries()) {
      c.position.set((i ? 1 : -1) * (0.094 + 0.025 * smile), 0.02 * smile, -0.012)
      c.rotation.z = (i ? 1 : -1) * smile * 0.7
    }
  }
  return { body, head, act, left, right }
}

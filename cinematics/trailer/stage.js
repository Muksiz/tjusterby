import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
const { sin, cos, PI } = Math
const ivory = 0xffecd0,
  red = 0xba3025,
  dark = 0x20202a,
  wood = 0x995329,
  skin = 0xe89058
const sphere = new T.SphereGeometry(1, 48, 32),
  cylinder = new T.CylinderGeometry(1, 1, 1, 48)
function add(parent, obj, x, y, z) {
  parent.add(obj)
  obj.position.set(x, y, z)
  return obj
}
function group(p, ...xyz) {
  return add(p, new T.Group(), ...xyz)
}
function mesh(p, g, c, ...xyz) {
  return add(p, new T.Mesh(g, c.isMaterial ? c : new T.MeshStandardMaterial({ color: c, roughness: 0.48 })), ...xyz)
}
function ball(p, c, x, y, z, a, b = a, d = a) {
  const m = mesh(p, sphere, c, x, y, z)
  m.scale.set(a, b, d)
  return m
}
function drum(p, c, x, y, z, r, h) {
  const m = mesh(p, cylinder, c, x, y, z)
  m.scale.set(r, h, r)
  return m
}
const boxes = new Map()
function box(p, c, x, y, z, a, b, d, r = 0.025) {
  const key = [a, b, d, r].join()
  if (!boxes.has(key)) boxes.set(key, r ? new RoundedBoxGeometry(a, b, d, 3, r) : new T.BoxGeometry(a, b, d))
  return mesh(p, boxes.get(key), c, x, y, z)
}
function glow(color, power = 2) {
  return new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power) })
}
function paint(draw) {
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 1024
  draw(canvas.getContext('2d'))
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}
function grain(base, step) {
  let seed = 17
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const map = paint((g) => {
    g.fillStyle = base
    g.fillRect(0, 0, 2048, 1024)
    for (let i = 0; i < 32000; i++) {
      g.fillStyle = i % 2 ? '#ffffff19' : '#230e1620'
      g.fillRect(rand() * 2048, rand() * 1024, rand() * 140, rand() * 3)
    }
    g.fillStyle = '#26151a88'
    for (let y = 0; y < 1024; y += step) g.fillRect(0, y, 2048, 5)
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.025 })
}
const boards = grain('#a93726', 64),
  oak = grain('#985426', 256),
  water = grain('#358ba3', 2048)
water.roughness = 0.22
function person(p, x, y, z, color, shades = false) {
  const body = group(p, x, y, z)
  ball(body, color, 0, 0.45, 0, 0.45, 0.6, 0.28)
  ball(body, skin, 0, 1.22, 0, 0.37, 0.45, 0.35)
  ball(body, wood, 0, 1.53, -0.05, 0.4, 0.21, 0.38)
  for (let i = -3; i <= 3; i++) ball(body, wood, i * 0.091, 1.58 - i * 0.022, 0.18, 0.1, 0.15, 0.17).rotation.z = -0.55
  for (const s of [-1, 1]) {
    ball(body, skin, s * 0.36, 1.23, 0, 0.08, 0.105, 0.07)
    ball(body, dark, s * 0.15, 1.28, 0.322, shades ? 0.173 : 0.033, shades ? 0.11 : 0.055, 0.045)
    ball(body, ivory, s * 0.15 - 0.01, 1.31, 0.365, 0.013)
  }
  ball(body, skin, 0, 1.19, 0.36, 0.078, 0.073, 0.085)
  mesh(body, new T.TorusGeometry(0.117, 0.017, 12, 32, 2.4), dark, 0, 1.11, 0.335).rotation.z = 3.51
  const arm = group(body, 0.36, 0.77, 0)
  ball(arm, color, 0, 0.21, 0, 0.125, 0.31, 0.13)
  ball(arm, skin, 0, 0.56, 0, 0.105, 0.24, 0.1)
  for (let i = -2; i <= 2; i++) ball(arm, skin, i * 0.042, 0.78, 0.01, 0.024, 0.113, 0.035)
  arm.rotation.z = -0.55
  ball(body, color, -0.41, 0.51, 0, 0.14, 0.38, 0.16).rotation.z = -0.3
  return arm
}

function house(p, x, z, lit) {
  const h = group(p, x, 0, z)
  box(h, boards, 0, 2, 0, 6, 4, 5)
  for (const s of [-1, 1]) {
    box(h, dark, s * 1.6, 4.87, 0, 3.98, 0.24, 5.7).rotation.z = -s * 0.55
    box(h, ivory, s * 2.9, 2, 2.51, 0.18, 4, 0.13)
    box(h, ivory, s * 1.7, 2.1, 2.52, 1.25, 1.7, 0.1)
    box(h, lit ? glow(0xffad48, 1.65) : 0x253947, s * 1.7, 2.1, 2.6, 1, 1.44, 0.08)
    box(h, ivory, s * 1.7, 2.1, 2.66, 0.08, 1.46, 0.06)
    box(h, ivory, s * 1.7, 2.1, 2.66, 1, 0.08, 0.06)
  }
  const attic = group(h, 0, 4, 0)
  attic.scale.y = 0.61
  box(attic, boards, 0, 0, 0, 4.2, 4.2, 4.96).rotation.z = PI / 4
  box(h, wood, 0, 1.3, 2.55, 1.35, 2.6, 0.15)
  box(h, red, 2, 5, -1, 0.7, 2, 0.8)
}
function car(p, x, z, color, open) {
  const c = group(p, x, 0, z)
  box(c, color, 0, 0.83, 0, 5.4, 1.08, 2.5, 0.29)
  box(c, dark, 0, 1.33, 0, 3, 0.2, 2.26, 0.1)
  if (!open) box(c, 0x405265, -0.2, 1.65, 0, 3.1, 1, 2.2, 0.35)
  for (const s of [-1, 1]) {
    box(c, glow(ivory), 2.68, 0.92, s * 0.76, 0.08, 0.33, 0.61)
    box(c, red, -2.68, 0.94, s * 0.76, 0.08, 0.3, 0.63)
    for (const a of [-1, 1]) {
      drum(c, dark, s * 1.68, 0.53, a * 1.2, 0.53, 0.32).rotation.x = PI / 2
      drum(c, ivory, s * 1.68, 0.53, a * 1.37, 0.32, 0.04).rotation.x = PI / 2
    }
  }
  box(c, ivory, 0, 0.78, 1.254, 5, 0.06, 0.025)
  return c
}
export function stage(name) {
  const root = new T.Group()
  const is = (...names) => names.includes(name)
  const night = is('night', 'servers', 'chair', 'vote', 'contract')
  const gold = is('boat', 'catch', 'dusk', 'refinery', 'overtake', 'deal', 'stamp')
  const horizon = night ? 0x604470 : gold ? 0xff9958 : 0xffe6af
  const fog = new T.FogExp2(horizon, 0.012)
  const sky = paint((g) => {
    const grad = g.createLinearGradient(0, 0, 0, 540)
    grad.addColorStop(0, '#111639')
    grad.addColorStop(0.75, night ? '#191939' : gold ? '#894a78' : '#328fd6')
    grad.addColorStop(0.98, '#' + horizon.toString(16))
    g.fillStyle = grad
    g.fillRect(0, 0, 2048, 1024)
    for (let i = 0; i < 450; i++) {
      g.fillStyle = night ? '#ffffff99' : '#fff4e427'
      g.beginPath()
      g.ellipse((i * 379) % 2048, 420 + 64 * sin(i * 7), night ? 1 : 45, night ? 1 : 3, 0, 0, 7)
      g.fill()
    }
  })
  ball(root, new T.MeshBasicMaterial({ map: sky, side: T.BackSide, fog: false }), 0, 0, 0, 300)
  ball(root, new T.MeshBasicMaterial({ color: new T.Color(6, 4, 2), fog: false }), 18, 13, -100, 5)
  root.add(new T.HemisphereLight(night ? 0x7286dd : 0xfffaff, 0xffbc92, night ? 0.65 : 1.55))
  add(root, new T.DirectionalLight(gold ? 0xffb358 : 0xffebcc, night ? 0.4 : 2.1), 6, 9, 4)
  const sea = is(
    'river',
    'boat',
    'catch',
    'pier',
    'swim',
    'bridge',
    'friends',
    'refinery',
    'overtake',
    'dusk',
    'rails',
    'express',
    'wave',
    'summer',
    'title',
  )
  box(root, sea ? water : 0x91ad42, 0, -0.55, 0, 350, 1, 350, 0)
  for (let i = -25; i <= 25; i++) {
    const x = i * 3,
      z = -32 + 4 * cos(i)
    ball(root, 0x436433, x, 0, z, 4, 4 + 2 * sin(17 * i), 4)
  }
  let pose
  function view(cam, x, y, z, a = 0, b = 1, c = 0) {
    cam.position.set(x, y, z)
    cam.lookAt(a, b, c)
  }
  if (is('studio', 'village', 'pasture', 'river', 'night', 'title')) {
    for (let i = -6; i <= 6; i++) house(root, i * 8, -8 - 2 * cos(i), i === 0 && !sea)
    if (sea) box(root, oak, 0, 0, -12, 110, 1, 16)
    else for (let i = -10; i <= 10; i++) drum(root, 0xe5ae41, i * 4, 1, 6 + 6 * sin(i * 19), 1, 1.6).rotation.x = PI / 2
    pose = (cam, u) =>
      name === 'river'
        ? view(cam, -20 + 10 * u, 1.3, 3, 4, 1, -7)
        : name === 'pasture'
          ? view(cam, 12 - u * 24, 3, 14, 0, 2, -7)
          : view(
              cam,
              -6 + 12 * u,
              name === 'village' ? 17 - 14 * u : 2 + u,
              name === 'night' ? 7 - 8 * u : 22 - 9 * u,
              0,
              is('title', 'studio') ? 8 : 2,
              -7,
            )
  } else if (is('deal', 'stamp', 'contract', 'vote')) {
    box(root, oak, 0, 0, 0, 9, 0.4, 7)
    for (let i = -2; i <= 2; i++) person(root, i * 1.52, 0, -3.6, dark)
    add(root, new T.PointLight(0xffa646, 14), 0, 2, 0)
    const envelope = group(root, 0, 0.23, 0)
    box(envelope, 0xd9903e, 0, 0, 0, 2, 0.05, 1.2)
    drum(envelope, red, 0, 0.04, 0, 0.165, 0.025)
    for (const s of [-1, 1]) box(envelope, wood, s * 0.49, 0.028, -0.29, 1.15, 0.008, 0.015).rotation.y = -s * 0.54
    const stamp = group(root, 0, 0, 0)
    drum(stamp, dark, 0, 0, 0, 0.23, 0.14)
    drum(stamp, wood, 0, 0.23, 0, 0.095, 0.35)
    ball(stamp, red, 0, 0.48, 0, 0.21)
    pose = (cam, u) => {
      stamp.position.y = is('stamp', 'contract') ? 0.365 + Math.min(3, 14 * (u - 0.5) ** 2) : 10
      envelope.position.x = name === 'deal' ? -3 * (1 - u) ** 3 : 0
      if (name === 'vote') view(cam, 2 - 4 * u, 1.4, 3, 0, 1, -3)
      else view(cam, 1 - u, 1.7, 2.3 - u, envelope.position.x, 0.35, 0)
    }
  } else if (is('servers', 'chair')) {
    for (const s of [-1, 1])
      for (let i = 0; i < 24; i++) {
        box(root, dark, s * 2, 2, 9 - i * 2, 1.5, 4, 1.97, 0)
        for (let j = 0; j < 10; j++)
          box(root, glow(j % 3 ? 0x27cded : 0xff8711), s * 1.23, 0.4 + j * 0.34, 9 - i * 2, 0.05, 0.06, 0.38, 0)
      }
    box(root, dark, 0, 0, 0, 12, 0.2, 90)
    const chair = group(root, 0, 0, -12)
    drum(chair, dark, 0, 0.4, 0, 0.1, 0.8)
    box(chair, red, 0, 0.82, 0, 1, 0.2, 1, 0.09)
    box(chair, red, 0, 1.42, -0.45, 1, 1.2, 0.2, 0.1)
    add(root, new T.PointLight(0x49ccff, 20), 0, 3, -11)
    pose = (cam, u) => {
      chair.rotation.y = u * PI
      view(cam, 0, 1.5, (name === 'chair' ? -6 : 7) - 3 * u, 0, 1.15, -12)
    }
  } else if (is('cow', 'grill')) {
    if (name === 'cow') {
      ball(root, ivory, 0, 1.6, 0, 0.86, 1, 0.72)
      ball(root, dark, 0.32, 1.89, 0.52, 0.42, 0.49, 0.21)
      for (const s of [-1, 1]) {
        ball(root, dark, s * 0.85, 2, 0, 0.46, 0.21, 0.15)
        ball(root, ivory, s * 0.32, 1.89, 0.72, 0.18)
        ball(root, dark, s * 0.32, 1.89, 0.86, 0.084)
        ball(root, ivory, s * 0.34, 1.93, 0.93, 0.025)
      }
      ball(root, 0xff9191, 0, 1.24, 0.65, 0.76, 0.44, 0.44)
      for (const s of [-1, 1]) ball(root, dark, s * 0.31, 1.32, 1.06, 0.091, 0.068, 0.04)
      pose = (cam, u) => view(cam, 0.2 - u * 0.4, 1.71, 4.8 - 1.6 * u, 0, 1.68, 0)
    } else {
      drum(root, dark, 0, 0.6, 0, 2, 0.8)
      drum(root, glow(0xff4800), 0, 1, 0, 1.92, 0.05)
      for (let i = -9; i <= 9; i++) box(root, dark, i * 0.2, 1.08, 0, 0.07, 0.07, 2 * Math.sqrt(4 - i * i * 0.04))
      const sausage = group(root, 0, 0, 0)
      box(sausage, 0xbc4217, 0, 0, 0, 2, 0.42, 0.42, 0.21)
      for (let i = -3; i <= 3; i++) box(sausage, wood, i * 0.19, 0.19, 0, 0.055, 0.04, 0.16).rotation.y = 0.4
      pose = (cam, u) => {
        sausage.position.y = 1.33 + 4 * u * (1 - u)
        sausage.rotation.z = 2 * PI * u
        view(cam, 1 - u, 3, 4, 0, 1.86, 0)
      }
    }
  } else if (is('boat', 'catch', 'pier', 'swim')) {
    const pier = is('pier', 'swim')
    const deck = group(root, -1.6, 0, 0)
    if (pier) {
      for (let i = 0; i < 20; i++) box(deck, oak, -i * 0.42, 0.51, 0, 0.4, 0.15, 3)
      for (const s of [-1, 1]) drum(deck, wood, 0, 0.6, s * 1.35, 0.13, 1.3)
    } else {
      ball(deck, red, 0, 0.21, 0, 2.4, 0.6, 1)
      ball(deck, ivory, 0, 0.4, 0, 2.32, 0.49, 0.94)
      drum(deck, wood, 1.54, 1.9, 0, 0.036, 3.8).rotation.z = -0.74
    }
    const arm = person(deck, -0.48, 0.67, 0, 0x3377aa, true)
    person(deck, -1.55, 0.65, 0, red)
    const catchGroup = group(root, 1, 0, 0)
    if (pier) person(catchGroup, 0, 0, 0, skin)
    else {
      ball(catchGroup, 0x69ac92, 0, 0, 0, 0.59, 0.28, 0.22)
      ball(catchGroup, dark, 0.31, 0.06, 0.19, 0.05)
      for (const s of [-1, 1]) ball(catchGroup, 0x238283, -0.59, 0.1 * s, 0, 0.24, 0.1, 0.07).rotation.z = -s * 0.63
    }
    pose = (cam, u, t, beat) => {
      arm.rotation.z = -0.6 + 0.45 * sin(beat * PI)
      deck.position.y = pier ? 0 : 0.09 * sin(t * 3)
      catchGroup.position.y = pier
        ? -0.56 + 0.63 * Math.abs(sin((beat * PI) / 2))
        : name === 'catch'
          ? 2.55 * sin(u * PI)
          : -0.5
      catchGroup.rotation.z = pier ? 0.16 * sin(t * 5) : 1.2 - 2.4 * u
      if (is('catch', 'swim')) view(cam, 3 - u, 1.5, 6, 1, 1.48, 0)
      else view(cam, 4 - u * 6, 2.4, 11 - u * 3, -1, 1.4, 0)
    }
  } else {
    for (let i = 0; i < 14; i++) {
      const x = i * 3 - 19,
        h = 7 + 6 * cos(i * 7)
      drum(root, 0x797587, x, h / 2, -22, 0.69, h)
      for (let j = 1; j < h; j += 2) drum(root, red, x, j, -22, 0.73, 0.6)
      drum(root, ivory, x, 1.8, -18, 1.46, 4)
      box(root, wood, x, 3, -21, 4, 0.32, 0.4)
    }
    const flame = ball(root, glow(0xff7214, 6), -1, 14, -22, 0.55, 2, 0.6)
    const train = is('rails', 'express', 'wave')
    box(root, 0x464650, 0, 2, 0, 160, 0.6, 6)
    for (let i = -16; i <= 16; i++) {
      drum(root, 0x898581, i * 5, 1, 0, 0.5, 2)
      box(root, ivory, i * 5, 2.32, 1.97, 3, 0.04, 0.14)
      box(root, ivory, i * 5, 2.88, -2.8, 0.12, 1.2, 0.12)
    }
    box(root, ivory, 0, 3.46, -2.8, 160, 0.13, 0.14)
    const ride = group(root, 0, 2.31, 0)
    ball(
      ride,
      new T.MeshBasicMaterial({ color: 0x191521, transparent: true, opacity: 0.56 }),
      0,
      0.015,
      0,
      3,
      0.01,
      1.49,
    )
    if (train) for (const side of [-1, 1]) box(root, dark, 0, 2.39, side, 160, 0.13, 0.14)
    if (name === 'dusk') {
      const ship = group(root, 0, 0, -12)
      box(ship, dark, 0, 0.85, 0, 28, 2.8, 4, 1)
      box(ship, ivory, -10, 3, 0, 4, 4, 3)
      box(ship, dark, -10, 4.35, 0, 4.1, 0.55, 3.1)
      for (let i = 0; i < 5; i++) drum(ship, red, 4 * i - 6, 2, 0, 1.55, 1.44)
    }
    const arms = []
    if (train) {
      box(ride, dark, 5.93, 2.4, 0, 0.1, 1.42, 2.6, 0.05)
      for (const side of [-1, 1]) box(ride, glow(ivory), 5.95, 1, side, 0.12, 0.32, 0.5)
      for (let i = -4; i <= 0; i++) {
        for (const offset of [-4, 4]) drum(ride, dark, 12 * i + offset, 0.39, 0, 0.34, 2.8).rotation.x = PI / 2
        box(ride, ivory, 12 * i, 1.93, 0, 11.86, 3.5, 3, 0.38)
        box(ride, red, 12 * i, 1, 1.5, 11.74, 0.44, 0.03)
        for (let j = -2; j <= 2; j++) {
          box(ride, dark, 12 * i + j * 2, 2.35, 1.51, 1.72, 1.91, 0.1)
          arms.push(person(ride, 12 * i + j * 2, 1.51, 1.58, j % 2 ? red : 0x4689cb))
        }
      }
    } else if (name === 'queue') {
      for (let i = 1; i <= 40; i++) car(ride, -6 * i, 0, [red, ivory, 0x257795][i % 3])
      box(ride, red, 2, 1.4, 0, 2, 2.6, 2.6)
      drum(ride, ivory, -1, 1.72, 0, 1.28, 4).rotation.z = PI / 2
      for (const x of [-2, 0, 2]) drum(ride, dark, x, 0.54, 0, 0.54, 3).rotation.x = PI / 2
    } else {
      const c = car(ride, 0, 0, red, true)
      box(
        c,
        new T.MeshStandardMaterial({ color: 0x99ccdd, transparent: true, opacity: 0.38 }),
        1.51,
        1.68,
        0,
        0.06,
        0.83,
        2.25,
      ).rotation.z = 0.34
      for (const side of [-1, 1]) {
        box(c, ivory, 1.51, 1.68, side * 1.12, 0.06, 0.83, 0.06).rotation.z = 0.34
        box(c, red, 1.28, 1.48, side * 1.35, 0.24, 0.14, 0.3, 0.06)
      }
      box(c, ivory, 1.37, 2.08, 0, 0.07, 0.07, 2.31)
      mesh(c, new T.TorusGeometry(0.24, 0.037, 12, 48), dark, 1.13, 1.74, 0.61).rotation.y = PI / 2
      for (const [x, z, color] of [
        [0.67, 0.59, 0x269da2],
        [-0.69, 0.55, 0xebad26],
        [0, -0.65, ivory],
      ]) {
        const a = person(c, x, 1.32, z, color, true)
        a.parent.rotation.y = 0.65
        arms.push(a)
      }
    }
    pose = (cam, u, t, beat) => {
      flame.scale.y = 1.6 + 0.45 * sin(23 * t)
      arms.forEach((a, i) => (a.rotation.z = -0.61 + 0.52 * sin(PI * beat + i)))
      const x = (ride.position.x = (u - 0.5) * (train ? 43 : 32))
      if (name === 'queue') view(cam, x + 8, 8 + u * 5, 8, x - 9, 3, 0)
      else if (is('refinery', 'dusk'))
        view(cam, 15 - 26 * u, name === 'dusk' ? 5 : 10, name === 'dusk' ? -5 : 21, 0, name === 'dusk' ? 2 : 6, -19)
      else if (name === 'wave') view(cam, x - 4 + u * 6, 4.7, 6, x, 4.7, 1)
      else if (name === 'friends') view(cam, x + 2 - u * 3, 6.7, 5.4, x, 4.64, 0.4)
      else if (name === 'overtake') view(cam, x - 8 + 16 * u, 3.5, 7, x, 4.05, 0)
      else if (name === 'summer') view(cam, x - 3 - 9 * u, 5 + 15 * u * u, 6 + 6 * u, x, 4, 0)
      else if (name === 'express') view(cam, 12, 3, 9, Math.min(x, x * 0.45), 4, 0)
      else view(cam, x + 8, 6 + u * 6, 11 + u * 9, x, 4, 0)
    }
  }
  return { pose, root, fog }
}

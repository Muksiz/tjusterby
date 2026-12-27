// The rooms of the newsreel: the board's dinner, the government's sauna, the sea floor and Lager 5. The quay, the ship and
// the chart are arkivet-lib/voyage.js.
import { reef } from './reef.js'
import { cues } from './plan.js'
import * as T from 'three'
import { group, box, cyl, round, bar, steel, white, dark, lanterns } from '../arkivet-lib/model.js'
import { panel, sign } from '../arkivet-lib/fabrication.js'
import { actor, drums } from '../arkivet-lib/actors.js'
import { banquet, bathhouse, depot } from './interiors.js'
import { random } from '../arkivet-lib/print.js'
import { bather, drum, fish, glass, reach, skulls, telephone } from './props.js'

export function dinner(g) {
  banquet(g)
  box(g, 0x5c4033, 0, -0.1, 0, 16, 0.2, 12)
  box(g, 0x8c7c66, 0, 2.5, -2.6, 16, 5, 0.2)
  for (let i = -30; i <= 30; i++) box(g, 0x6b4a30, i * 0.265, 0.75, -2.46, 0.245, 1.5, 0.07)
  box(g, 0x4c3222, 0, 1.53, -2.43, 16, 0.07, 0.12)
  // drapes, and the founder's likeness: a drum in a gilt frame
  for (const x of [-3.5, 3.5])
    for (let i = -8; i <= 8; i++) cyl(g, i % 2 ? 0x7c2f2a : 0x64231f, x + i * 0.1, 2.5, -2.36, 0.07, 3.4)
  const picture = group(g, 0, 2.42, -2.42)
  box(picture, 0xc19a45, 0, 0, 0, 1.0, 1.2, 0.06)
  box(picture, 0x2b2620, 0, 0, 0.025, 0.84, 1.04, 0.04)
  const founder = drum(picture, 0, -0.42, 0.05)
  founder.scale.set(0.95, 0.95, 0.1)
  sign(g, 'NÄSTES STYRELSE', 0, 1.7, -2.36, 1.5, 0.17)
  // the table, with a cloth to the floor
  box(g, 0xf3eee0, 0, 0.76, 0, 6.4, 0.05, 0.92)
  box(g, 0xe6dfcd, 0, 0.38, 0.44, 6.4, 0.76, 0.03)
  for (let i = -31; i <= 31; i++) cyl(g, 0xeee8d8, i * 0.1, 0.37, 0.455, 0.028, 0.74)
  const Y = 0.785,
    men = [],
    glasses = []
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.84,
      man = actor(g, x, -0.62, i, 'office')
    man.g.position.y = -0.2
    men.push(man)
    glasses.push(glass(g, x + 0.24, Y, -0.16))
    glasses[i].g.scale.setScalar(1.45)
    cyl(g, white, x, Y + 0.008, 0.02, 0.135, 0.012)
    cyl(g, 0xd9d3c4, x, Y + 0.016, 0.02, 0.1, 0.006)
    // a roast of some sort
    round(g, 0x7a4526, x - 0.02, Y + 0.045, 0.02, 0.13, 0.075, 0.09)
    round(g, 0x52713b, x + 0.05, Y + 0.035, 0.05, 0.05, 0.04, 0.05)
  }
  for (const x of [-2.1, -1.26, 1.26, 2.1]) {
    cyl(g, 0xb79a55, x, Y + 0.015, 0.27, 0.05, 0.03)
    cyl(g, white, x, Y + 0.16, 0.27, 0.017, 0.28)
    round(g, 0xffd36a, x, Y + 0.33, 0.27, 0.022, 0.06, 0.022)
    lanterns(g, [[x, Y + 0.34, 0.27]], 0.42)
  }
  for (const x of [-0.62, 1.7]) {
    cyl(g, 0x1d2b20, x, Y + 0.11, 0.24, 0.043, 0.22)
    cyl(g, 0x1d2b20, x, Y + 0.27, 0.24, 0.016, 0.11)
    cyl(g, 0xe9dfc3, x, Y + 0.11, 0.24, 0.0445, 0.09)
  }
  const phone = telephone(g, 0, Y, 0.27)
  // ring: the bell, toast: 0..1
  return (t, ring, toast) => {
    phone.set.position.y = 0.14 + (ring ? 0.018 * Math.abs(Math.sin(t * 47)) : 0)
    phone.set.rotation.z = ring ? 0.07 * Math.sin(t * 61) : 0
    men.forEach((m, i) => {
      const side = i - 3,
        up = Math.min(1, Math.max(0, toast * 1.7 - 0.1 * Math.abs(side))),
        s = up * up * (3 - 2 * up),
        [hx, hy, hz] = [0.24 + 0.02 * s, 1.0 + 0.62 * s, 0.4 + 0.02 * s]
      // all look at the telephone, then at each other, then up at their glasses
      const look = t < cues.toast ? 1 : 0
      m.head.rotation.set(0.3 * look * (1 - s) - 0.22 * s, (1 - s) * (look ? -side * 0.2 : 0.55 * Math.sin(t * 1.7 + i * 2.4)), 0, 'YXZ')
      reach(m.arms[1], hx, hy, hz)
      reach(m.arms[0], -0.24, 1.0, 0.46)
      m.g.position.y = -0.2 + 0.07 * s
      glasses[i].g.position.set(side * 0.84 + hx, m.g.position.y + hy + 0.04, -0.62 + hz + 0.03)
      glasses[i].fill(0.75)
    })
  }
}

const cloud = (() => {
  let map
  return () => {
    if (map) return map
    const canvas = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }),
      c = canvas.getContext('2d'),
      g = c.createRadialGradient(64, 64, 4, 64, 64, 62)
    g.addColorStop(0, 'rgba(255,255,255,.55)')
    g.addColorStop(0.5, 'rgba(255,255,255,.2)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
    return (map = new T.CanvasTexture(canvas))
  }
})()
export function sauna(g) {
  bathhouse(g)
  // logs, benches in two rows
  for (let i = 0; i < 17; i++) {
    bar(g, i % 2 ? 0xb58450 : 0xa87848, [-4.4, 0.1 + i * 0.2, -1.9], [4.4, 0.1 + i * 0.2, -1.9], 0.105)
    for (const s of [-1, 1]) bar(g, i % 2 ? 0xa87848 : 0xb58450, [s * 3.5, 0.1 + i * 0.2, -2], [s * 3.5, 0.1 + i * 0.2, 2.6], 0.105)
  }
  box(g, 0x6d5137, 0, -0.06, 0, 9, 0.12, 7)
  const shelf = (y, z, d) => {
    for (let i = 0; i < 4; i++) box(g, 0xd0a56c, -0.35, y, z - d / 2 + ((i + 0.5) * d) / 4, 5.6, 0.05, d / 4 - 0.02)
    for (const x of [-3, -1, 1, 2.3]) box(g, 0x9a7044, x, y / 2, z, 0.08, y, d - 0.06)
  }
  shelf(0.5, -0.42, 0.62)
  shelf(1.12, -1.32, 0.66)
  const men = [
    ...[-2.3, -1.02, 0.28, 1.58].map((x, i) => bather(g, x, 1.14, -1.42, i, i === 2)),
    ...[-1.68, -0.38, 0.95].map((x, i) => bather(g, x, 0.52, -0.5, i + 4, i === 1)),
  ]
  sign(g, 'REGERINGEN', -0.35, 2.72, -1.77, 2.3, 0.36, 0, '#e9dcb8', '#1d1a17')
  // the stove, with drums' worth of stones, a pail and a birch whisk
  const stove = group(g, 2.95, 0, -0.75)
  box(stove, 0x2b2c2f, 0, 0.45, 0, 0.76, 0.9, 0.76)
  box(stove, 0x101010, 0, 0.36, 0.39, 0.34, 0.28, 0.02)
  box(stove, 0xffa03c, 0, 0.34, 0.402, 0.24, 0.12, 0.01)
  cyl(stove, 0x2b2c2f, 0.2, 2.3, -0.22, 0.08, 2.8)
  const rnd = random(35)
  for (let i = 0; i < 46; i++)
    round(stove, [0x77736c, 0x8b867c, 0x64615c][i % 3], rnd() * 0.66 - 0.33, 0.93 + rnd() * 0.16, rnd() * 0.66 - 0.33, 0.13 + rnd() * 0.08)
  cyl(g, 0xb07c46, 2.18, 0.17, 0.1, 0.17, 0.34)
  for (const y of [0.08, 0.27]) cyl(g, dark, 2.18, y, 0.1, 0.174, 0.02)
  // briefcases, left on the floor in a row
  for (const x of [-2.6, -1.0, 0.36]) {
    box(g, 0x3a271b, x, 0.17, 0.36, 0.44, 0.31, 0.11)
    bar(g, 0x1b130d, [x - 0.07, 0.35, 0.36], [x + 0.07, 0.35, 0.36], 0.015)
    box(g, 0xc9a85c, x, 0.27, 0.42, 0.06, 0.04, 0.01)
  }
  const steam = Array.from({ length: 34 }, (_, i) => {
    const s = new T.Sprite(new T.SpriteMaterial({ map: cloud(), transparent: true, depthWrite: false, opacity: 0 }))
    s.userData.seed = [rnd(), rnd(), rnd(), i / 34]
    g.add(s)
    return s
  })
  // t: the film's clock; hiss: seconds since the water was thrown; up 0..1: hands up; mine 0..1: each points at himself
  return (t, hiss, up, mine) => {
    men.forEach((m, i) => {
      const wait = [2, 5, 0, 6, 3, 1, 4][i],
        u = Math.min(1, Math.max(0, up * 2 - wait * 0.12)),
        k = Math.min(1, Math.max(0, mine * 4.6 - wait * 0.55)),
        lift = u * u * (3 - 2 * u),
        pt = k * k * (3 - 2 * k),
        lerp = (a, b, c) => a.map((v, j) => v + (b[j] - v) * lift + (c[j] - (v + (b[j] - v) * lift)) * pt)
      reach(m.arms[1], ...lerp([0.18, 0.16, 0.42], [0.34, 1.24, 0.1], [0.05, 0.46, 0.33]))
      reach(m.arms[0], -0.18, 0.16, 0.42)
      m.head.rotation.set(-0.12 * lift * (1 - pt), pt ? 0.5 * Math.sin(t * 2.6 + i * 1.9) * pt : 0.35 * Math.sin(t * 1.3 + i * 2.2), 0.05 * Math.sin(t + i))
      m.g.scale.y = 1 + 0.045 * pt
    })
    steam.forEach(s => {
      const [a, b, c, d] = s.userData.seed,
        age = (t * 0.16 + d) % 1,
        burst = Math.max(0, hiss) < 0.01 ? 0 : Math.exp(-Math.max(0, hiss - 0.5) * 0.9) * Math.min(1, hiss * 3)
      s.position.set(2.9 - age * (2.4 + 4.6 * a), 1.1 + age * 1.9 + 0.4 * b, -0.7 + age * 2 * (c - 0.3))
      s.scale.setScalar(0.5 + age * 2.4)
      s.material.opacity = Math.sin(Math.PI * age) * (0.045 + 0.27 * burst)
      s.material.rotation = a * 6 + age
    })
  }
}

export function seabed(g) {
  const back = new T.Mesh(
    new T.SphereGeometry(60, 24, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      vertexShader: 'varying float y;void main(){y=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying float y;void main(){
        gl_FragColor=vec4(mix(vec3(.02,.13,.18),vec3(.13,.62,.66),smoothstep(-.12,.62,y))*1.1,1.);}`,
    }),
  )
  back.userData.noShadow = true
  g.add(back)
  const rnd = random(1970)
  box(g, 0xc9ac74, 0, -0.5, -6, 90, 1, 60)
  for (let i = 0; i < 40; i++) round(g, 0xbd9f68, rnd() * 24 - 12, -0.02, rnd() * -16 + 1, 1 + rnd() * 3, 0.16 + rnd() * 0.2, 0.7 + rnd())
  for (let i = 0; i < 26; i++) round(g, [0x7d7668, 0x6a6a66, 0x8d8470][i % 3], rnd() * 20 - 10, 0.05, rnd() * -12 - 1.4, 0.2 + rnd() * 0.7, 0.2 + rnd() * 0.4, 0.3 + rnd() * 0.5)
  // weed that sways, coral that doesn't
  const weeds = Array.from({ length: 24 }, (_, i) => {
    const w = group(g, rnd() * 15 - 7.5, 0, -2 - rnd() * 6)
    for (let k = 0; k < 6; k++) round(w, i % 3 ? 0x3f7d48 : 0x67913f, 0.05 * Math.sin(k * 2 + i), 0.18 + k * 0.27, 0, 0.1, 0.36, 0.05)
    return w
  })
  for (const [x, z, tint] of [[-3.4, -2.2, 0xd8604e], [3.1, -2.6, 0xe08a9a], [4.6, -4, 0xd8a04e], [-5.2, -4.4, 0xb95a8a]])
    for (let k = 0; k < 9; k++) {
      const a = k * 2.4,
        l = 0.5 + rnd() * 0.6
      bar(g, tint, [x, 0, z], [x + Math.cos(a) * l * 0.5, l, z + Math.sin(a) * l * 0.4], 0.055)
      round(g, tint, x + Math.cos(a) * l * 0.5, l, z + Math.sin(a) * l * 0.4, 0.17)
    }
  // what already lies there
  for (const [x, z, a, b] of [[-2.1, -2.9, 0.2, 1.45], [2.2, -3.6, 0, 0.12], [-4.4, -5.4, 1, 1.3], [5.4, -6, 0.4, 0], [0.4, -5.8, 0, 1.5]]) {
    const d = drum(g, x, 0.02, z)
    d.rotation.set(b, a, 0, 'YXZ')
    if (b > 1) d.position.y = 0.26
  }
  const falling = Array.from({ length: 9 }, () => drum(g))
  const star = fish(g, 0.95),
    school = Array.from({ length: 9 }, (_, i) => fish(g, 0.42 + (i % 3) * 0.05, [0xe58a3a, 0x4f8fc4, 0xe0c24a][i % 3]))
  const bubbles = Array.from({ length: 60 }, () => {
    const b = group(g)
    round(b, 0xd8f4f6, 0, 0, 0, 0.055)
    b.userData.s = [rnd(), rnd(), rnd()]
    return b
  })
  // beats: since the reel began under water, in beats (a drum lands on each); masked: seconds since the mask was called for
  return { star, school, falling, bubbles, weeds, reef: reef(g) }
}

export function warehouse(g) {
  depot(g)
  const W = 11,
    L = 26,
    H = 8.5
  box(g, 0x6e6b64, 0, -0.1, -L / 2, 2 * W, 0.2, L)
  for (const s of [-1, 1])
    for (let i = 0; i < 30; i++) box(g, i % 2 ? 0x6d7877 : 0x7f8b8a, s * W, H / 2, -i * 0.88 - 0.4, 0.16 + (i % 2) * 0.1, H, 0.88)
  // the end wall, round a door 7 m wide and 5 m high
  for (let i = 0; i < 26; i++) {
    const x = -W + 0.44 + i * 0.86,
      over = Math.abs(x) < 3.5
    box(g, i % 2 ? 0x6d7877 : 0x7f8b8a, x, over ? (H + 5) / 2 : H / 2, -L, 0.86, over ? H - 5 : H, 0.16 + (i % 2) * 0.1)
  }
  for (let i = 0; i < 9; i++) {
    box(g, 0x4b4f50, 0, H - 0.2, -i * 3, 2 * W, 0.26, 0.2)
    for (const s of [-1, 1]) box(g, 0x4b4f50, s * (W - 0.25), H / 2, -i * 3, 0.24, H, 0.22)
  }
  box(g, 0x4b4f50, 0, H + 0.1, -L / 2, 2 * W, 0.2, L)
  sign(g, 'LAGER 5', 0, 6.55, -L + 0.2, 6.4, 1.6, 0, '#e2b526', '#16221d')
  // the day outside
  const day = panel(g, 0, 2.5, -L - 1.2, 9, 6, c => {
    const s = c.createLinearGradient(0, 0, 0, 640)
    s.addColorStop(0, '#ffffff')
    s.addColorStop(1, '#f1ead8')
    c.fillStyle = s
    c.fillRect(0, 0, 1024, 640)
  })
  day.material.emissive.set(0xffffff)
  day.material.emissiveIntensity = 1.3
  const leaves = [-1, 1].map(s => {
    const leaf = group(g, s * 5.3, 0, -L + 0.28)
    for (const y of [0.2, 4.9]) box(leaf, steel, 0, y, 0.1, 3.5, 0.14, 0.12)
    box(leaf, steel, 0, 2.55, 0.1, 0.13, 5.8, 0.1).rotation.z = s * 0.6
    bar(leaf, white, [-s * 1.49, 0.96, 0.21], [-s * 1.49, 1.68, 0.21], 0.048)
    for (let i = 0; i < 8; i++) box(leaf, i % 2 ? 0x47535a : 0x55636b, (i - 3.5) * 0.44, 2.55, 0, 0.44, 5.1, 0.1 + (i % 2) * 0.05)
    box(leaf, 0xd8b32a, 0, 1.2, 0.09, 3.5, 0.16, 0.03)
    return leaf
  })
  // drums on both sides of an aisle, stacked three high
  const front = []
  const aisle = [-1, 1].map(s => {
    const side = group(g)
    side.rotation.y = -s * Math.PI / 2
    return { side, labels: [] }
  })
  for (const s of [-1, 1])
    for (let y = 0; y < 3; y++) {
      const cols = 7 - y,
        x0 = s < 0 ? -9.2 : 3.1 + y * 0.72
      drums(g, x0, y * 0.9, -20.5, cols * 24, cols, 0.72)
      const edge = s < 0 ? x0 + (cols - 1) * 0.72 : x0
      for (let j = 0; j < 24; j++) aisle[s < 0 ? 0 : 1].labels.push([s * (-20.5 + j * 0.72), y * 0.9 + 0.46, -s * edge])
      for (let i = 0; i < cols; i++) front.push([x0 + i * 0.72, y * 0.9 + 0.46, -20.5 + 23 * 0.72])
    }
  skulls(g, front)
  for (const { side, labels } of aisle) skulls(side, labels)
  const men = [-1, 1].map((s, i) => actor(g, s * 2.6, -L + 1.1, i, 'plant'))
  return { leaves, men, day }
}

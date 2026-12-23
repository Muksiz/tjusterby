// The waiting room in the data center: rows of chairs with their backs to us. The light blinks, and they face us. It blinks
// once more, and they are nearer.
import { T, V, PI, tau, sin, cos, rng, range, slab, drum, rod, tube, bitmap, finish, light, E, mix } from '../../trailer/art/workshop.js'
import { stage, look, hand, spot, glassOfWater, form } from '../art/stage.js'
import { skin, wood, cloth } from '../art/skin.js'
import { mould } from '../art/many.js'

// when the light goes out, and for how long
export const BLINKS = [[2.35, 0.09], [2.52, 0.3], [4.45, 0.1], [4.62, 0.34]]
const TURN = 2.55, CLOSE = 4.65
const WIDE = 3.1, FAR = -12.6, BACK = 3.4, ROOF = 2.75

const steel = finish(0xc9cdcd, 0.22, 0.95)
const chairOf = (color) =>
  mould((g) => {
    const felt = cloth(color, { weave: 480, own: true }), oak = finish(0x8a5a30, 0.4)
    // it faces -z
    slab(g, felt, 0, 0.44, 0, 0.5, 0.075, 0.48, 0.03)
    slab(g, felt, 0, 0.78, 0.245, 0.48, 0.4, 0.06, 0.028).rotation.x = 0.14
    for (const s of [-1, 1]) {
      tube(g, steel, 0.0115, [s * 0.255, 0, -0.24], [s * 0.262, 0.3, -0.235], [s * 0.265, 0.62, -0.225], [s * 0.265, 0.645, -0.19], [s * 0.265, 0.645, 0.1], [s * 0.26, 0.64, 0.19])
      tube(g, steel, 0.0115, [s * 0.255, 0, 0.29], [s * 0.255, 0.4, 0.225], [s * 0.25, 0.7, 0.235], [s * 0.24, 0.97, 0.275])
      slab(g, oak, s * 0.265, 0.664, -0.03, 0.045, 0.02, 0.32, 0.009)
      rod(g, steel, 0.009, [s * 0.255, 0.4, -0.2], [s * 0.255, 0.4, 0.22])
      for (const z of [-0.24, 0.29]) drum(g, finish(0x161616, 0.7), s * 0.255, 0.008, z, 0.016, 0.016)
    }
    for (const z of [-0.2, 0.2]) drum(g, steel, 0, 0.4, z, 0.009, 0.5, 'x')
  })

export function vantrummet() {
  const set = stage(0xb9bdb0, 0.012)
  const { scene, world: p } = set
  Object.assign(set, { middle: V(0, 1.4, -4), ambient: 0.9, exposure: 0.95, bloom: 0.18, corners: 1, live: true })
  const long = BACK - FAR, mid = (BACK + FAR) / 2
  // linoleum, polished by feet; wall to the height of a chair back in teak, above it a green that calms
  slab(p, skin({ color: 0x8f8a74, rough: 0.16, fine: 0.002, high: 'float high(vec3 p,vec2 q){return .00012*fb(p*30.);}', paint: 'c*=.86+.22*fb(p*vec3(26.,1.,26.));vec2 k=abs(fract(p.xz/1.5)-.5);c*=1.-.35*step(.4985,max(k.x,k.y));r+=.22*fb(p*2.3)+.1*vn(p*40.);' }), 0, -0.03, mid, 2 * WIDE, 0.06, long)
  const teak = wood(0x8a552c, { along: 'y', across: 'z', width: 0.31, rough: 0.35, sheen: 0.15, gap: 0.003 }), calm = skin({ color: 0x9fb09a, rough: 0.85, high: 'float high(vec3 p,vec2 q){return .0006*fb(p*70.);}', fine: 0.003, paint: 'c*=.93+.1*fb(p*1.5);c*=1.-.2*smoothstep(.55,.8,fb(vec3(p.x,p.y*.5,p.z)*2.+4.))*smoothstep(1.6,1.,p.y);' })
  for (const s of [-1, 1]) {
    slab(p, teak, s * (WIDE + 0.02), 0.5, mid, 0.06, 1, long)
    slab(p, calm, s * (WIDE + 0.03), 1.9, mid, 0.04, 1.8, long)
    slab(p, finish(0x5a3418, 0.4), s * (WIDE - 0.02), 1.0, mid, 0.05, 0.05, long, 0.01)
    slab(p, finish(0x26231f, 0.6), s * (WIDE - 0.015), 0.05, mid, 0.02, 0.1, long)
  }
  const teak2 = wood(0x8a552c, { along: 'y', across: 'x', width: 0.31, rough: 0.35, sheen: 0.15, gap: 0.003 })
  slab(p, teak2, 0, 0.5, FAR, 2 * WIDE, 1, 0.06)
  slab(p, calm, 0, 1.9, FAR, 2 * WIDE, 1.8, 0.04)
  slab(p, calm, 0, 1.4, BACK, 2 * WIDE, 2.8, 0.04)
  // the ceiling: sound tiles with their holes, and light behind ribbed panes, one of them always a bit off
  slab(p, skin({ color: 0xdedccf, rough: 0.95, fine: 0.004, high: 'float high(vec3 p,vec2 q){return 0.;}', paint: 'vec2 k=abs(fract(p.xz/.6)-.5);c*=1.-.55*step(.488,max(k.x,k.y));vec2 h=fract(p.xz*50.)-.5;c*=1.-.45*step(length(h),.2)*step(h21(floor(p.xz*50.)),.6)*(1.-smoothstep(.002,.012,length(fwidth(p.xz))));c*=.95+.08*h21(floor(p.xz/.6+.5));' }), 0, ROOF + 0.02, mid, 2 * WIDE, 0.04, long)
  const panes = range(7, (i) => i).flatMap((i) => [-1.5, 1.5].map((x) => {
    const m = new T.MeshBasicMaterial({ color: 0xffffff })
    const o = slab(p, m, x, ROOF - 0.004, 2.1 - i * 2.1, 0.56, 0.02, 1.16)
    o.castShadow = false
    slab(p, steel, x, ROOF - 0.002, 2.1 - i * 2.1, 0.62, 0.014, 1.22)
    return { m, seed: i * 2 + (x > 0) }
  }))
  const lamps = [[0, 1], [0, -4.5], [0, -9.5]].map(([x, z]) => light(p, 0xf4ffe9, 9, x, ROOF - 0.35, z))
  const casts = [[-1.5, 0], [1.5, -2.1], [-1.5, -6.3], [1.5, -10.5]].map(([x, z]) => spot(p, 0xf4ffe9, 16, [x, ROOF - 0.05, z], [x * 0.6, 0, z], 1.15, { blur: 1, shadow: 2048 }))

  // the far wall: a hatch with its blind down, and over it the number that is being served
  slab(p, finish(0x5a3418, 0.4), 0, 1.45, FAR + 0.05, 1.7, 0.95, 0.08, 0.01)
  for (let i = 0; i < 18; i++) slab(p, finish(0xd9d5c6, 0.5), 0, 1.03 + i * 0.05, FAR + 0.1, 1.54, 0.044, 0.012).rotation.x = 0.35
  slab(p, finish(0x141414, 0.4), 0, 2.28, FAR + 0.12, 1.5, 0.5, 0.14, 0.02)
  const screens = ['411', '412', 'DIG'].map((words) => bitmap(768, 256, (c, w, h) => {
    c.fillStyle = '#100302'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#ff3a1c'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '600 34px Rubik'
    c.fillText('NU BETJÄNAS', w / 2, 40)
    c.font = '600 178px "Liberation Mono", monospace'
    c.fillText(words, w / 2, 160)
  }))
  const number = new T.MeshBasicMaterial({ map: screens[0], color: new T.Color(2.6, 2.2, 2.2) })
  form(p, new T.PlaneGeometry(1.38, 0.46), number, 0, 2.28, FAR + 0.195).castShadow = false
  const red = light(p, 0xff3418, 2.5, 0, 2.1, FAR + 0.8)
  // posters nobody has read, a rubber plant, a table with old papers and the glass
  const view = (a, b, words) => bitmap(400, 560, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, a)
    g.addColorStop(1, b)
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    c.fillStyle = 'rgba(255,250,230,.92)'
    c.fillRect(0, 430, w, 130)
    c.beginPath()
    c.arc(w * 0.68, 150, 44, 0, tau)
    c.fill()
    c.fillStyle = '#2a2a26'
    c.textAlign = 'center'
    c.font = '600 40px Rubik'
    words.forEach((t, i) => c.fillText(t, w / 2, 486 + i * 46))
  })
  for (const [s, z, a, b, words] of [[-1, -1.6, '#c96a3a', '#3a2a4a', ['VÄNTA', 'GÄRNA']], [1, -3.4, '#6a9ab0', '#2a4a40', ['SNART ÄR', 'DET DU']], [-1, -6.8, '#d9b25a', '#8a4a2a', ['TJUSTERBY', 'VÄNTAR']]]) {
    const o = form(p, new T.PlaneGeometry(0.62, 0.87), finish(0xffffff, 0.35, 0, { map: view(a, b, words) }), s * (WIDE - 0.012), 1.72, z)
    o.rotation.y = (-s * PI) / 2
    slab(p, steel, s * (WIDE - 0.004), 1.72, z, 0.014, 0.9, 0.65)
  }
  const tx = -1.3, tz = 0.12
  drum(p, wood(0x8a552c, { along: 'x', across: 'z', rough: 0.35 }), tx, 0.46, tz, 0.3, 0.024)
  for (let i = 0; i < 3; i++) rod(p, steel, 0.011, [tx + 0.1 * cos(i * 2.1), 0.45, tz + 0.1 * sin(i * 2.1)], [tx + 0.25 * cos(i * 2.1), 0, tz + 0.25 * sin(i * 2.1)])
  glassOfWater(p, tx + 0.13, 0.472, tz + 0.12)
  for (let i = 0; i < 4; i++) slab(p, finish([0xb04a30, 0xd9d0b4, 0x3a6a7a, 0xe0d8c4][i], 0.5), tx - 0.07, 0.476 + i * 0.006, tz - 0.05, 0.21, 0.005, 0.29).rotation.y = 0.2 + i * 0.35

  // where each chair stands: first with its back to us, then round, then all of them up close in a crescent
  const rows = range(8, (j) => range(8, (i) => [(i < 4 ? -1 : 1) * (0.62 + 0.6 * (i % 4)), -0.55 - j * 1.35])).flat()
  const rand = rng(4), odd = rows.map(() => [rand(), rand()])
  const near = rows.map(([x, z], n) => {
    const ring = Math.floor(n / 11), a = ((n % 11) - 5) * 0.225 * (1 - 0.06 * ring), r = 2.35 + ring * 0.86
    return ring < 7 ? [Math.max(-2.75, Math.min(2.75, r * sin(a) * 1.12)), 1.75 - r * cos(a)] : [x, z - 1.3]
  })
  // (one of them is red; at the end it is the one in the middle)
  const chosen = 5
  const make = (list, color) => [list, chairOf(color)(p, list.length, () => {})]
  const kinds = [make(rows.map((_, n) => n).filter((n) => n !== chosen && n % 3), 0x3f6e68), make(rows.map((_, n) => n).filter((n) => n !== chosen && !(n % 3)), 0xb98a2e), make([chosen], 0xa3180f)]
  set.pose = (cam, u, s) => {
    const dark = BLINKS.some(([t, d]) => s >= t && s < t + d), step = s < TURN ? 0 : s < CLOSE ? 1 : 2
    // a tremble in the current just before
    const weak = BLINKS.some(([t]) => s > t - 0.35 && s < t) ? 0.82 + 0.18 * sin(s * 140) : 1, k = dark ? 0 : weak
    scene.environmentIntensity = dark ? 0.012 : 0.9 * k
    for (const { m, seed } of panes) m.color.setRGB(3.1, 3.3, 2.9).multiplyScalar(dark ? 0.01 : k * (seed === 9 ? 0.35 + 0.25 * (sin(s * 31) > 0.2) : 1))
    for (const l of lamps) l.intensity = 9 * k
    for (const l of casts) l.intensity = 16 * k
    number.map = screens[step]
    red.intensity = 2.5
    for (const [list, place] of kinds)
      place((o, i) => {
        const n = list[i], [a, b] = odd[n]
        if (step < 2) {
          o.position.set(rows[n][0], 0, rows[n][1])
          o.rotation.y = 0.05 * (a - 0.5) + (step ? PI + 0.1 * (b - 0.5) - Math.atan2(rows[n][0], 3 - rows[n][1]) * -0.6 : 0)
        } else {
          o.position.set(near[n][0], 0, near[n][1])
          o.rotation.y = PI + Math.atan2(near[n][0] * -1, 1.75 - near[n][1]) * -1 + 0.12 * (a - 0.5)
        }
      })
    look(cam, [0.03 * sin(s * 0.5), mix(1.34, 1.26, u), mix(2.5, 1.75, E(u, -0.2, 1.2))], [0, mix(1.05, 0.86, u), -6], 47, { sharp: 4, aperture: 0.0003 })
    hand(cam, s, 0.8)
  }
  return set
}

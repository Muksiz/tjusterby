// The end: a lift going down. The counter over the doors falls past the lowest floor and goes on. The doors open on each of
// the four places in turn, and then on white.
import { T, V, sin, slab, drum, rod, tube, hoop, bitmap, finish, light, E, mix } from '../../trailer/art/workshop.js'
import { stage, look, hand, spot, glassOfWater, node, form } from '../art/stage.js'
import { skin, wood } from '../art/skin.js'

// when the lift stops, and when the doors open (and are shut again) on what
export const STOP = 3.05
export const DOORS = [[3.35, 4.2], [4.3, 5.1], [5.18, 5.95], [6.02, 6.75], [6.82, 99]]
const WHITE = DOORS[4][0], Z = -1.05, W = 1.05, H = 2.12
// the counter: slowly through the floors there are, then faster and faster through those there are not
export const floorAt = (s) => Math.round(s < 1.3 ? 2 - s * 3.9 : Math.max(-411, -3 - 11 * (s - 1.3) - 128 * Math.max(0, s - 1.6) ** 2))

export function hissen() {
  const set = stage(0x101010, 0)
  const { scene, world: p } = set
  Object.assign(set, { middle: V(0, 1.3, 0.1), ambient: 1, exposure: 1.05, bloom: 0.2, corners: 1, live: true, views: [['ringen', 0.93], ['strommen', 0.4], ['stugan', 0.95], ['gemet', 0.55]] })
  const car = node(p)
  const brushed = (o = {}) => skin({ color: 0xb4b8b8, rough: 0.36, metal: 0.55, fine: 0.0015, own: true, high: 'float high(vec3 p,vec2 q){return .00010*vn(vec3(p.x*1400.,p.y*9.,p.z*1400.));}', paint: 'float l=vn(vec3(p.x*900.,p.y*5.,p.z*900.));c*=.86+.2*l;r+=.13*l+.16*smoothstep(.5,.75,fb(p*5.));float s=smoothstep(.86,.9,vn(vec3(p.x*60.,p.y*400.+p.x*90.,3.)))*smoothstep(.6,.7,fb(p*4.));c*=1.-.25*s;', ...o })
  const steel = brushed(), teak = wood(0x8f6a45, { along: 'y', across: 'z', width: 0.4, rough: 0.3, sheen: 0.1, own: true, gap: 0.003 }), teak2 = wood(0x8f6a45, { along: 'y', across: 'x', width: 0.4, rough: 0.3, sheen: 0.1, own: true, gap: 0.003 }), dark = finish(0x151617, 0.5, 0.4)
  for (const s of [-1, 1]) {
    slab(car, teak, s * 1.12, 1.2, 0.15, 0.04, 2.5, 2.5)
    tube(car, steel, 0.018, [s * 1.03, 0.95, -0.8], [s * 1.03, 0.95, 0], [s * 1.03, 0.95, 1.2])
    for (const z of [-0.7, 0.2, 1.1]) rod(car, steel, 0.01, [s * 1.1, 0.95, z], [s * 1.03, 0.95, z])
    slab(car, steel, s * (W / 2 + 0.29), 1.2, Z + 0.09, 0.58, 2.5, 0.05)
    slab(car, dark, s * 1.09, 0.06, 0.15, 0.03, 0.12, 2.5)
  }
  slab(car, teak2, 0, 1.2, 1.42, 2.3, 2.5, 0.04)
  slab(car, steel, 0, 2.29, Z + 0.09, 2.3, 0.34, 0.05)
  slab(car, skin({ color: 0x5b1d18, rough: 0.98, own: true, fine: 0.003, high: 'float high(vec3 p,vec2 q){return .0025*vn(p*420.);}', paint: 'c*=.6+.7*vn(p*420.);float e=max(abs(p.x)-.93,abs(p.z-.13)-1.02);c=mix(c,vec3(.55,.4,.18),step(abs(e),.018));' }), 0, -0.02, 0.15, 2.3, 0.04, 2.5)
  slab(car, steel, 0, 0.004, Z + 0.06, 2.2, 0.014, 0.12)
  for (let i = -8; i <= 8; i++) slab(car, dark, i * 0.13, 0.012, Z + 0.06, 0.006, 0.004, 0.11)
  // the roof: a pane of light with a frame
  slab(car, finish(0x6a6a66, 0.6, 0.5), 0, 2.46, 0.15, 2.3, 0.04, 2.5)
  const pane = new T.MeshBasicMaterial({ color: 0xffffff })
  slab(car, pane, 0, 2.435, 0.2, 1.3, 0.02, 1.3).castShadow = false
  const lamp = spot(car, 0xffeccb, 9, [0, 2.4, 0.25], [0, 0, -0.1], 1.25, { blur: 1, shadow: 2048 }), all = light(car, 0xffeccb, 1.6, 0, 2.0, 0.4)

  // the counter: three figures and a minus, drawn out of bars
  slab(car, dark, 0, 2.29, Z + 0.125, 0.8, 0.29, 0.03, 0.01)
  const canvas = document.createElement('canvas')
  canvas.width = 640
  canvas.height = 224
  const c = canvas.getContext('2d'), map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const digits = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', ' ': '' }
  const bars = { a: [16, 0, 68, 14], b: [86, 14, 14, 66], c: [86, 94, 14, 66], d: [16, 160, 68, 14], e: [0, 94, 14, 66], f: [0, 14, 14, 66], g: [16, 80, 68, 14] }
  let shown
  const count = (words) => {
    if (words === shown) return
    shown = words
    c.fillStyle = '#0b0302'
    c.fillRect(0, 0, 640, 224)
    ;[...words.padStart(4, ' ')].forEach((ch, i) => {
      for (const [k, v] of Object.entries(bars)) {
        c.fillStyle = digits[ch].includes(k) ? '#ff5a22' : '#1d0906'
        c.fillRect(70 + i * 132 + v[0], 24 + v[1], v[2], v[3])
      }
    })
    map.needsUpdate = true
  }
  const face = form(car, new T.PlaneGeometry(0.74, 0.25), new T.MeshBasicMaterial({ map, color: new T.Color(2.4, 2.4, 2.4) }), 0, 2.29, Z + 0.142)
  face.castShadow = false
  // buttons, with the names of the floors one is meant to go to
  const board = node(car, W / 2 + 0.3, 1.25, Z + 0.118)
  slab(board, brushed({ color: 0xc2bfb4 }), 0, 0, 0, 0.26, 0.62, 0.012, 0.004)
  const plan = ['2', '1', '0', '-1', '-2', '-3', '-4', '-411'], buttons = plan.map((words, i) => {
    const y = 0.23 - i * 0.066
    const m = new T.MeshStandardMaterial({ color: 0xefe9d8, roughness: 0.35, emissive: 0xff7a2a, emissiveIntensity: 0 })
    hoop(board, steel, -0.06, y, 0.008, 0.022, 0.003)
    drum(board, m, -0.06, y, 0.01, 0.0195, 0.012, 'z')
    form(board, new T.PlaneGeometry(0.1, 0.04), finish(0xffffff, 0.5, 0, { transparent: true, map: bitmap(256, 102, (g, w, h) => {
      g.fillStyle = '#24221e'
      g.font = '600 74px Rubik'
      g.textAlign = 'left'
      g.textBaseline = 'middle'
      g.fillText(words, 16, h / 2 + 5)
    }) }), 0.035, y, 0.0075).castShadow = false
    return m
  })
  // a ledge that is there for the glass
  slab(car, steel, -0.8, 1.06, Z + 0.17, 0.2, 0.012, 0.13, 0.004)
  glassOfWater(car, -0.8, 1.066, Z + 0.17, 1)

  // the doors, and what is behind them
  const doors = [-1, 1].map((s) => {
    const d = slab(p, brushed({ color: 0xb6b7b3 }), 0, H / 2 + 0.01, Z + 0.02, W / 2 + 0.02, H, 0.045)
    d.userData.s = s
    return d
  })
  const jamb = finish(0x3a3b3c, 0.5, 0.6)
  for (const s of [-1, 1]) slab(p, jamb, s * (W / 2 + 0.05), H / 2, Z - 0.16, 0.1, H, 0.26)
  slab(p, jamb, 0, H + 0.05, Z - 0.16, W + 0.2, 0.1, 0.26)
  slab(p, jamb, 0, -0.03, Z - 0.16, W + 0.2, 0.06, 0.26)
  // (their light falls in over the floor: warm fire, water, evening, lamps, nothing at all)
  const tints = [0xff8a3c, 0x9fe8dc, 0xffa860, 0xe4dcc8, 0xffffff]
  const spill = spot(p, 0xffffff, 0, [0, 1.9, Z - 1.9], [0, 0.35, 0.9], 0.85, { blur: 0.7, shadow: 2048 }), wash = light(p, 0xffffff, 0, 0, 1.2, Z + 0.35)
  const beyond = form(p, new T.PlaneGeometry(5.6, 3.73), new T.MeshBasicMaterial({ color: 0x000000 }), 0, 1.3, Z - 2.1)
  beyond.receiveShadow = false
  set.show = (pictures) => (set.pictures = pictures)
  set.pose = (cam, u, s) => {
    const n = DOORS.findIndex(([a, b]) => s >= a - 0.05 && s < b + 0.05), white = E(s, WHITE + 0.1, WHITE + 1.5)
    let open = 0
    if (n >= 0) {
      const [a, b] = DOORS[n]
      open = E(s, a, a + (n === 4 ? 0.9 : 0.24)) * (1 - E(s, b - 0.18, b))
      beyond.material.map = n < 4 ? set.pictures?.[n] ?? null : null
      beyond.material.color.setScalar(n < 4 ? [1.5, 1.05, 1.5, 1.25][n] : 2 + 9 * white)
      beyond.material.needsUpdate = true
      spill.color.set(tints[n])
      wash.color.set(tints[n])
      // each place comes a little nearer while it is there
      beyond.scale.setScalar(1.18 + 0.1 * (s - a))
    }
    for (const d of doors) {
      const half = W / 4 + open * (W / 2 - 0.015)
      d.position.x = d.userData.s * half
    }
    const now = floorAt(s)
    count(s > WHITE ? '   ' : s > STOP ? '----' : String(now))
    buttons.forEach((m, i) => (m.emissiveIntensity = s < STOP ? (String(now) === plan[i] || (i === 7 && s > 1.3) ? 2.4 : 0) : i === 7 ? 2.4 : 0))
    spill.intensity = open * (n === 4 ? 30 + 160 * white : 34)
    wash.intensity = open * (n === 4 ? 2 + 16 * white : 1.5)
    // the lamp fails as it falls
    const fall = E(s, 1.3, 2.9) * (1 - E(s, STOP - 0.1, STOP)), k = s > STOP ? 0.42 : 1 - 0.55 * fall * (sin(s * 61) * sin(s * 23) > 0.1)
    pane.color.setRGB(2.6 * k, 2.3 * k, 1.85 * k)
    lamp.intensity = 9 * k
    all.intensity = 1.6 * k
    scene.environmentIntensity = 0.25 + 0.75 * k + white
    const jolt = 0.05 * Math.exp(-Math.abs(s - STOP) * 9) * sin(s * 70)
    look(cam, [0.05, 1.45, mix(1.22, 0.62, E(u, 0.1, 1))], [0, mix(1.62, 1.24, E(u, 0.3, 0.42)), Z], mix(58, 54, u), { sharp: 2, aperture: 0 })
    cam.position.x += 0.012 * fall * sin(s * 57)
    cam.position.y += 0.016 * fall * sin(s * 73) + jolt
    cam.rotateZ(0.008 * fall * sin(s * 41))
    hand(cam, s, 0.7)
  }
  return set
}

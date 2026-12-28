// The safety film's people: the archive's cut-paper staff with a face, two bending arms and
// whatever they hold. Nobody has a name, and only the narrator speaks.
import { at, blue, box, brown, clamp, gold, orange, oval, paper, red, shape } from '../arkivet-lib/print.js'

export const { sin, cos, min, max, PI, floor, abs } = Math
export const skin = '#c98f62', steel = '#81929b', night = '#2b4a5e', grass = '#97a46b', sand = '#bda578', sea = '#6398ac', wall = '#d8c79a', smoke = '#6b625a'
// 0 to 1 from a, in d seconds, softly
export const ease = (t, a, d = 0.4) => { const k = clamp((t - a) / d); return k * k * (3 - 2 * k) }
export const ground = (c, ink, y = 520) => box(c, ink, -8, y, 1296, 740 - y)
export function line(c, ink, w, ...p) {
  c.strokeStyle = ink; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'
  c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke()
}

// Keep the ridges and rolled brim on the helmets left outside the tank too.
export const helmet = (c, x, y, k = 1, ink = gold) => at(c, x, y, k, 0, () => {
  shape(c, ink, 'M-30 0A30 28 0 0 1 30 0H39V7H-30Z')
  shape(c, '#54290042', 'M11 -26Q21 -15 20 0H30Q29 -19 11 -26')
  shape(c, '#fff3c988', 'M-25 -9Q-19 -25 -7 -23Q-18 -16 -18 -9Z')
  box(c, '#fff2cebb', -3, -29, 6, 25)
  box(c, '#53311177', -30, -2, 60, 2)
  box(c, '#472c1b65', -30, 5, 69, 2)
})
const HATS = {
  helmet: (c, _hair, ink) => helmet(c, 0, -182, 1, ink),
  hat: c => { shape(c, brown, 'M-40 -183H-24L-20 -209H20L24 -183H40V-176H-40Z'); box(c, red, -24, -190, 48, 7) },
  none: (c, hair) => shape(c, hair, 'M-26 -168Q-30 -190 -9 -196Q7 -204 22 -191L28 -193Q27 -176 14 -180L-3 -185Q-11 -180 -21 -180L-22 -168Z'),
  bandage: c => { for (let i = 0; i < 4; i++) box(c, i % 2 ? '#d9ccb0' : paper, -26, -204 + i * 7, 52, 8); box(c, red, -3.5, -202, 7, 20); box(c, red, -10, -195, 20, 7) },
}
function boot(c, x, y) {
  shape(c, brown, `M${x-10} ${y-10}h18l2 5q9 0 9 9h-29Z`)
  box(c, '#251e1a', x - 11, y + 3, 31, 3)
  box(c, '#efbc8066', x + 5, y - 4, 6, 2)
}
// (x, y): the feet; h: how tall. l, r: the arm on the left and right of the picture, [from the shoulder, from the elbow] in
// radians, 0 hangs down and PI / 2 is straight out. holdL, holdR: draws what is in that hand, upright. look: -1 to 1, where
// the eyes go; mouth: flat, smile, sad, open, o. hat: one of HATS, or how much taller than a hat (a number). sit: on something
export function figure(c, x, y, h, { hat = 'helmet', helmetInk = gold, coat = blue, tilt = 0, nod = 0, l = [0.12, 0], r = [0.12, 0], holdL, holdR, look = 0, eyes = 'open', mouth = 'flat', sit = false, step = 0, vest = false, brow = 0, hair = brown, extra } = {}) {
  at(c, x, y, h / 200, tilt, () => {
    const shade = '#2c1e2140'
    if (!sit) oval(c, '#30251526', 4, 3, 42, 5)
    for (const s of [-1, 1]) at(c, s * (sit ? 23 : 13), sit ? -59 : -70, 1, sit ? -s * .08 : s * step, () => {
      if (sit) {
        line(c, coat, 22, -s * 15, -11, 0, 0)
        oval(c, '#fff2cc33', 0, -2, 9, 6)
        c.scale(1, .84)
      }
      box(c, coat, -10, 0, 19, 66)
      box(c, shade, 4, 0, 5, 66)
      box(c, shade, -10, 52, 19, 3)
      boot(c, 0, 66)
    })
    shape(c, coat, 'M-28 -121Q-28 -141 0 -141T28 -121L25 -62H-25Z')
    shape(c, shade, 'M17 -133L28 -121L25 -62H-25V-67H18Z')
    if (vest) {
      box(c, orange, -25, -118, 50, 48)
      for (const s of [-1, 1]) box(c, orange, s * 16 - 6, -132, 12, 24)
      for (const y of [-104, -87]) box(c, paper, -25, y, 50, 6)
      box(c, shade, 0, -118, 2, 48)
    } else {
      shape(c, paper, 'M-14 -137H14L0 -107Z')
      shape(c, '#ffffff40', 'M-14 -137L0 -109L-17 -121L-13 -125L-20 -126ZM14 -137L0 -109L17 -121L13 -125L20 -126Z')
      if (hat === 'hat' || typeof hat === 'number') shape(c, red, 'M-4 -136H4L2 -132L4 -114L0 -108L-4 -114L-2 -132Z')
      box(c, shade, -1, -110, 2, 42)
      for (const y of [-103, -90, -77]) oval(c, paper, -3, y, 1.6)
      box(c, shade, 7, -114, 13, 14)
      box(c, paper, 7, -114, 13, 5)
      box(c, orange, 8, -114, 4, 5)
    }
    for (const [s, [a, b], hold] of [[-1, l, holdL], [1, r, holdR]])
      at(c, s * 27, -119, 1, -s * a, () => {
        oval(c, coat, 0, 0, 9); box(c, coat, -9, 0, 18, 29)
        at(c, 0, 29, 1, -s * b, () => {
          oval(c, coat, 0, 0, 9); box(c, coat, -8, 0, 16, 25); box(c, shade, 4, 0, 4, 25)
          box(c, '#fff2cc69', -8, 19, 16, 3)
          oval(c, skin, 0, 31, 9, 10)
          oval(c, skin, s * 7, 27, 4, 6)
          if (hold) at(c, 0, 31, 1, s * (a + b), hold)
        })
      })
    at(c, 0, -146, 1, nod, () => { c.translate(0, 146)
      for (const s of [-1, 1]) {
        oval(c, skin, s * 25, -164, 5, 7)
        oval(c, '#a35b3f', s * 26, -164, 2, 3)
      }
      oval(c, skin, 0, -167, 26)
      shape(c, '#8e402537', 'M14 -187Q32 -164 8 -143Q37 -151 21 -185Z')
      oval(c, '#a2513777', look * 3, -160, 3, 2)
      for (const s of [-1, 1]) oval(c, '#b74b304d', s * 17, -158, 5, 3)
      for (const s of [-1, 1]) {
        if (eyes === 'open') { oval(c, paper, s * 10, -169, 6.5, 7.5); oval(c, brown, s * 10 + look * 3.4, -168, 3.2, 4) } else line(c, brown, 3, s * 10 - 6, -168, s * 10, eyes === 'happy' ? -173 : -165, s * 10 + 6, -168)
        if (brow) line(c, brown, 3.4, s * 4, -180 + brow * 4, s * 17, -180 - brow * 2)
      }
      const m = { flat: () => line(c, brown, 3, -8, -153, 8, -153), smile: () => { c.beginPath(); c.lineWidth = 3; c.strokeStyle = brown; c.arc(0, -160, 11, 0.4, PI - 0.4); c.stroke() }, sad: () => { c.beginPath(); c.lineWidth = 3; c.strokeStyle = brown; c.arc(0, -145, 10, PI + 0.4, -0.4); c.stroke() }, open: () => { shape(c, brown, 'M-13 -160H13Q11 -143 0 -143T-13 -160Z'); box(c, paper, -9, -160, 18, 4) }, o: () => oval(c, brown, 0, -152, 6, 7) }
      m[mouth]()
      if (typeof hat === 'number') { shape(c, brown, `M-40 -183H-24L-20 ${-209 - hat}H20L24 -183H40V-176H-40Z`); box(c, red, -24, -192, 48, 7) } else HATS[hat](c, hair, helmetInk)
      extra?.(c)
    })
  })
}
// the boss: a brown coat and a hat; the worker: whom everything happens to
export const boss = (c, x, y, h, o) => figure(c, x, y, h, { hat: 'hat', coat: brown, ...o })
// the narrator, whose words are the captions: grey hair, glasses and a bow tie. talk: seconds, or false while silent
export function narrator(c, x, y, h, t, o = {}) {
  const talk = o.talk ?? true
  figure(c, x, y, h, { coat: '#7d3b2e', mouth: talk && floor(t * 6) % 2 ? 'o' : 'smile', nod: talk ? sin(t * 3) * 0.05 : 0, ...o, hat: 'none', hair: '#a9a08f', extra: () => {
    for (const s of [-1, 1]) { c.strokeStyle = brown; c.lineWidth = 2.6; c.beginPath(); c.arc(s * 10, -168, 9.5, 0, 7); c.stroke() }
    line(c, brown, 2, -2, -168, 2, -168)
    shape(c, gold, 'M0 -138L-15 -146V-129ZM0 -138L15 -146V-129Z')
  } })
}
// flames of height h, standing on (x, y), w wide
export function fire(c, x, y, w, h, t, seed = 0) {
  for (const [ink, k] of [[red, 1], [orange, 0.74], [gold, 0.44]])
    for (let i = 0; i < 5; i++) { const u = (i - 2) / 2.3, f = h * k * (1 - 0.35 * u * u) * (0.82 + 0.18 * sin(t * 9 + i * 2.1 + seed)), X = x + u * w * 0.42 * k, b = w * 0.17 * k + 4, s = sin(t * 7 + i + seed) * b * 0.5; shape(c, ink, `M${X - b} ${y}Q${X - b * 1.2} ${y - f * 0.5} ${X + s} ${y - f}Q${X + b * 1.3} ${y - f * 0.45} ${X + b} ${y}Z`) }
}
export function puff(c, x, y, r, a = 1, ink = smoke) { c.save(); c.globalAlpha *= a; for (const [dx, dy, k] of [[-0.6, 0.1, 0.7], [0.55, 0.15, 0.75], [0, -0.35, 0.85], [0, 0.2, 0.8]]) oval(c, ink, x + dx * r, y + dy * r, r * k); c.restore() }
export function burst(c, x, y, r, ink, n = 11, spin = 0) {
  let d = ''; for (let i = 0; i < n * 2; i++) { const a = (i / n) * PI + spin, q = i % 2 ? r * 0.56 : r; d += `${i ? 'L' : 'M'}${x + cos(a) * q} ${y + sin(a) * q}` }
  shape(c, ink, d + 'Z')
}
export function pipe(c, ink, w, ...p) { line(c, ink, w, ...p); line(c, '#ffffff30', w * 0.22, ...p.map((v, i) => (i % 2 ? v - w * 0.24 : v))) }
export function table(c, x, y, w, ink = '#8a5a35') { box(c, ink, x - w / 2, y, w, 18); for (const s of [-1, 1]) box(c, brown, x + s * (w / 2 - 22) - 7, y + 18, 14, 520 - y) }
export function desk(c, x, y, w) { box(c, '#74492a', x - w / 2 + 24, y + 18, w - 48, 740 - y); box(c, '#8a5a35', x - w / 2, y, w, 22)
  box(c, '#c58a53', x - w / 2, y, w, 5)
  box(c, '#512f20', x - w / 2 + 24, y + 22, w - 48, 9)
  for (const s of [-1, 1]) {
    const drawer = x + s * (w / 2 - 100)
    for (const dy of [42, 108]) {
      box(c, '#624027', drawer - 58, y + dy, 116, 58)
      box(c, '#925d35', drawer - 57, y + dy, 114, 54)
      box(c, gold, drawer - 21, y + dy + 17, 42, 6)
    }
  }
}
export const stool = (c, x, y, k = 1) => at(c, x, y, k, 0, () => { box(c, brown, -50, -79, 100, 10); for (const s of [-1, 1]) line(c, brown, 7, s * 36, -74, s * 48, 0) })

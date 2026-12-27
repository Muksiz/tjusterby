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

const HATS = {
  helmet: c => { shape(c, gold, 'M-30 -182A30 27 0 0 1 30 -182H39V-175H-30Z'); box(c, paper, -3, -207, 6, 24) },
  hat: c => shape(c, brown, 'M-40 -183H-24L-20 -209H20L24 -183H40V-176H-40Z'),
  none: (c, hair) => shape(c, hair, 'M-26 -170A26 27 0 0 1 26 -170Q10 -186 -26 -170Z'),
  bandage: c => { for (let i = 0; i < 4; i++) box(c, i % 2 ? '#d9ccb0' : paper, -26, -204 + i * 7, 52, 8); box(c, red, -3.5, -202, 7, 20); box(c, red, -10, -195, 20, 7) },
}
// (x, y): the feet; h: how tall. l, r: the arm on the left and right of the picture, [from the shoulder, from the elbow] in
// radians, 0 hangs down and PI / 2 is straight out. holdL, holdR: draws what is in that hand, upright. look: -1 to 1, where
// the eyes go; mouth: flat, smile, sad, open, o. hat: one of HATS, or how much taller than a hat (a number). sit: on something
export function figure(c, x, y, h, { hat = 'helmet', coat = blue, tilt = 0, nod = 0, l = [0.12, 0], r = [0.12, 0], holdL, holdR, look = 0, eyes = 'open', mouth = 'flat', sit = false, step = 0, vest = false, brow = 0, hair = brown, extra } = {}) {
  at(c, x, y, h / 200, tilt, () => {
    if (sit) { for (const s of [-1, 1]) { box(c, coat, s * 15 - 9, -70, 18, 38); box(c, coat, s * 15 - 9, -36, 18, 34); oval(c, brown, s * 15 + 4, -3, 14, 6) } } else for (const s of [-1, 1]) at(c, s * 13, -70, 1, s * step, () => { box(c, coat, -10, 0, 19, 66); oval(c, brown, 3, 66, 14, 6) })
    shape(c, coat, 'M-28 -121Q-28 -141 0 -141T28 -121L25 -62H-25Z')
    if (vest) { box(c, orange, -25, -118, 50, 48); box(c, paper, -25, -98, 50, 7) } else { box(c, paper, -2, -134, 4, 60); box(c, paper, 9, -116, 10, 8) }
    for (const [s, [a, b], hold] of [[-1, l, holdL], [1, r, holdR]])
      at(c, s * 27, -119, 1, -s * a, () => {
        oval(c, coat, 0, 0, 9); box(c, coat, -9, 0, 18, 29)
        at(c, 0, 29, 1, -s * b, () => {
          oval(c, coat, 0, 0, 9); box(c, coat, -8, 0, 16, 25); oval(c, skin, 0, 31, 9, 10)
          if (hold) at(c, 0, 31, 1, s * (a + b), hold)
        })
      })
    at(c, 0, -146, 1, nod, () => { c.translate(0, 146)
      oval(c, skin, 0, -167, 26)
      for (const s of [-1, 1]) {
        if (eyes === 'open') { oval(c, paper, s * 10, -169, 6.5, 7.5); oval(c, brown, s * 10 + look * 3.4, -168, 3.2, 4) } else line(c, brown, 3, s * 10 - 6, -168, s * 10, eyes === 'happy' ? -173 : -165, s * 10 + 6, -168)
        if (brow) line(c, brown, 3.4, s * 4, -180 + brow * 4, s * 17, -180 - brow * 2)
      }
      const m = { flat: () => line(c, brown, 3, -8, -153, 8, -153), smile: () => { c.beginPath(); c.lineWidth = 3; c.strokeStyle = brown; c.arc(0, -160, 11, 0.4, PI - 0.4); c.stroke() }, sad: () => { c.beginPath(); c.lineWidth = 3; c.strokeStyle = brown; c.arc(0, -145, 10, PI + 0.4, -0.4); c.stroke() }, open: () => { shape(c, brown, 'M-13 -160H13Q11 -143 0 -143T-13 -160Z'); box(c, paper, -9, -160, 18, 4) }, o: () => oval(c, brown, 0, -152, 6, 7) }
      m[mouth]()
      if (typeof hat === 'number') { shape(c, brown, `M-40 -183H-24L-20 ${-209 - hat}H20L24 -183H40V-176H-40Z`); box(c, red, -24, -192, 48, 7) } else HATS[hat](c, hair)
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
export const helmet = (c, x, y, k = 1, ink = gold) => at(c, x, y, k, 0, () => { shape(c, ink, 'M-30 0A30 30 0 0 1 30 0H39V7H-30Z'); box(c, paper, -3, -27, 6, 24) })
export function pipe(c, ink, w, ...p) { line(c, ink, w, ...p); line(c, '#ffffff30', w * 0.22, ...p.map((v, i) => (i % 2 ? v - w * 0.24 : v))) }
export function table(c, x, y, w, ink = '#8a5a35') { box(c, ink, x - w / 2, y, w, 18); for (const s of [-1, 1]) box(c, brown, x + s * (w / 2 - 22) - 7, y + 18, 14, 520 - y) }
export function desk(c, x, y, w) { box(c, '#74492a', x - w / 2 + 24, y + 18, w - 48, 740 - y); box(c, '#8a5a35', x - w / 2, y, w, 22) }
export const stool = (c, x, y, k = 1) => at(c, x, y, k, 0, () => { box(c, brown, -34, -58, 68, 10); for (const s of [-1, 1]) line(c, brown, 7, s * 22, -52, s * 30, 0) })

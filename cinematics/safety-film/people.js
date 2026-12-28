// The safety film's lessons in well-being: the workers with each other, and the boss with everyone. As in work.js.
import { at, blue, box, brown, clamp, gold, oil, orange, oval, paper, red, shape, type } from '../arkivet-lib/print.js'
import { PI, boss, burst, desk, ease, figure, fire, floor, grass, ground, helmet, line, min, night, pipe, puff, sand, sin, steel, table, wall } from './cast.js'
import { panels, rivets, windowPane, works } from './scenery.js'
import { texts } from './plan.js'

const room = (c, floorInk = '#b98f5a') => { box(c, wall, -8, -8, 1296, 736); ground(c, floorInk); panels(c) }
const tag = (c, x, y, w, h, text, size, ink = blue, on = paper) => { box(c, brown, x - w / 2 - 6, y - h / 2 - 6, w + 12, h + 12); box(c, on, x - w / 2, y - h / 2, w, h); type(c, text, x, y + 3, size, ink, true, w - 24) }

export function skamt(c, t) {
  room(c); const sign = t > 4.2, up = ease(t, 4.2, 0.2), roar = t > 4.7
  windowPane(c, 790, 58, 350, 138, t)
  boss(c, 250, 524, 350, { look: 1, mouth: t < 2.7 ? (floor(t * 6) % 2 ? 'open' : 'smile') : 'flat', eyes: t > 2.7 && t < 3.6 ? 'happy' : 'open', l: [0.4, 1.5 + (t < 2.7 ? 0.3 * sin(t * 6) : 0)], r: sign ? [2.5, 0.1] : [0.5, t < 2.7 ? 1.4 + 0.3 * sin(t * 5) : 0.2], holdR: sign ? () => box(c, brown, -5, -60 * up, 10, 70) : null })
  if (sign) tag(c, 470, 130 + 60 * (1 - up), 380, 100, texts.skamt, 50, red)
  for (let i = 0; i < 6; i++) {
    const u = roar ? Math.abs(sin(t * 11 + i)) : 0
    figure(c, 560 + i * 128, 548 - u * 14, 262 + (i % 3) * 12, { look: sign ? -0.9 : t > 3 && i % 2 ? 0.9 : -0.9, eyes: roar ? 'happy' : t > 3.2 && t < 3.35 ? 'shut' : 'open', mouth: roar ? 'open' : 'flat', nod: roar ? -0.2 : 0, tilt: roar ? 0.09 * sin(t * 9 + i * 2) : 0, l: roar ? [0.5, 1.9] : [0.12, 0], r: roar && i % 2 ? [2.4, 0.4] : roar ? [0.5, 1.9] : [0.12, 0], coat: i === 4 ? '#5b6b46' : blue })
  }
}

export function skoj(c, t) {
  room(c, '#a08a62'); table(c, 640, 424, 760)
  const open = t > 4.3
  // the colleagues behind, who can hardly keep from laughing
  for (const s of [0, 1]) figure(c, 1050 + s * 120, 520, 300, { look: -1, mouth: open ? 'o' : 'smile', eyes: open ? 'open' : 'happy', l: [0.5, open ? 0.3 : 2.1], tilt: open ? 0 : 0.03 * sin(t * 16 + s) })
  const cut = t > 2.2 && !open
  figure(c, 400, 524, 330, { look: 1, mouth: open ? 'smile' : 'flat', eyes: open && t < 5.2 ? 'happy' : 'open', brow: t > 1 && !open ? 1 : 0, r: cut ? [1.25, 0.15] : open ? [1.2, 0.9] : [0.95, 0.3 + 0.1 * sin(t * 18) * (t > 0.8 && t < 1.8)], l: [0.3, 0.9], extra: cut ? () => { shape(c, steel, 'M-27 -184H27V-146H-27Z'); box(c, oil, -16, -172, 32, 13) } : null, holdR: cut ? () => line(c, steel, 10, -10, 8, 34, 0, 56, 14) : open ? () => { line(c, steel, 5, 0, 0, 12, -44); box(c, steel, 5, -60, 14, 20) } : null })
  // the lunchbox, its seams welded all round
  at(c, 700, 424, 1, cut ? 0.01 * sin(t * 60) : 0, () => {
    if (open) { at(c, 104, -84, 1, 1.1 * ease(t, 4.3, 0.3), () => box(c, steel, -206, -14, 208, 22)); oval(c, '#b5642c', 0, -100, 66, 38); for (const s of [-1, 1]) { at(c, s * 52, -112, 1, s * 0.7, () => { oval(c, '#b5642c', 0, 0, 17, 30); box(c, paper, -5, -50, 10, 24); oval(c, paper, 0, -51, 9, 7) }) } for (const x of [-26, 0, 26]) line(c, '#5c2413', 5, x - 9, -122, x + 9, -84); for (let i = 0; i < 4; i++) { const u = (t * 0.6 + i / 4) % 1; puff(c, -45 + i * 30, -150 - 130 * u, 12 + 16 * u, 0.5 * (1 - u), paper) } }
    box(c, '#5f707a', -106, -84, 212, 84); if (!open) { box(c, steel, -110, -98, 220, 20); line(c, brown, 7, -34, -100, -34, -118, 34, -118, 34, -100) }
    if (!open) for (let i = 0; i < 17; i++) oval(c, i % 3 ? '#3c464c' : '#a9b2b5', -102 + i * 12.7, -77 + (i % 2) * 3, 8, 6); type(c, 'LUNCH', 0, -36, 38, paper, true)
  })
  if (cut) { burst(c, 596, 348, 24 + 9 * sin(t * 39), gold, 9, t * 8); burst(c, 596, 348, 12, paper, 7, t); for (let i = 0; i < 14; i++) { const u = (t * 2 + i / 14) % 1; oval(c, i % 2 ? gold : orange, 596 - 130 * u * sin(i * 3), 348 - 60 * u + 160 * u * u, 4) } }
}

export function skvaller(c, t) {
  room(c); const at_ = min(6, floor((t - 0.7) / 0.62)) // (whose turn it is)
  if (t < 4.1) for (let i = 0; i < 7; i++) {
    const says = i === at_ && t > 0.7, hears = i === at_ + 1 && t > 0.7, x = 130 + i * 170
    figure(c, x, 530, 270 + (i % 3) * 10, { tilt: says ? 0.12 : hears ? -0.07 : 0, look: says ? 1 : hears ? -1 : i > at_ ? 0 : 0.7, mouth: says ? (floor(t * 9) % 2 ? 'o' : 'smile') : hears || i < at_ ? 'o' : 'flat', r: says ? [0.9, 2] : [0.12, 0], coat: i % 3 === 1 ? '#5b6b46' : i % 3 === 2 ? '#7d3b2e' : blue, hat: i % 2 ? 'none' : 'helmet' })
    // (it grows on the way)
    if (says) { const k = 0.35 + i * 0.13, X = x + 85, Y = 200 - i * 8; oval(c, paper, X, Y, 92 * k, 60 * k); shape(c, paper, `M${X - 22 * k} ${Y + 48 * k}L${X - 30 * k} ${Y + 96 * k}L${X + 20 * k} ${Y + 50 * k}Z`); for (let j = 0; j < 3 + i; j++) box(c, j % 2 ? red : brown, X - 55 * k + (j % 3) * 40 * k, Y - 26 * k + floor(j / 3) * 24 * k, 30 * k, 11 * k) }
  } else {
    box(c, night, -8, -8, 1296, 736); const k = ease(t, 4.1, 0.5)
    at(c, 640, 330, 0.15 + 0.85 * k, (1 - k) * 9 - 0.04, () => {
      box(c, '#00000040', -262, -292, 540, 610); box(c, paper, -270, -300, 540, 600); type(c, texts.tidning[0], 0, -252, 50, brown, true, 500); box(c, brown, -250, -218, 500, 5)
      type(c, texts.tidning[1], 0, -160, 78, red, true, 500)
      box(c, '#b9b19a', -240, -104, 260, 270); c.save(); c.beginPath(); c.rect(-240, -104, 260, 270); c.clip(); figure(c, -110, 330, 400, { mouth: 'sad', look: 0, eyes: t % 1.7 > 1.55 ? 'shut' : 'open' }); c.restore()
      for (let i = 0; i < 13; i++) box(c, '#7d7463', 42, -100 + i * 21, i % 5 === 4 ? 120 : 200, 9); for (let i = 0; i < 4; i++) box(c, '#7d7463', -240, 188 + i * 22, 482 - (i === 3) * 210, 9)
    })
  }
}

export function namn(c, t) {
  box(c, '#7d3b2e', -8, -8, 1296, 736); box(c, brown, 130, 40, 1020, 530); box(c, gold, 142, 52, 996, 506); box(c, '#a9bfae', 162, 72, 956, 466); box(c, grass, 162, 430, 956, 108)
  c.save(); c.beginPath(); c.rect(162, 72, 956, 466); c.clip()
  at(c, 150, 0, .8, 0, () => works(c, 0, 450, night, .23))
  const he = [1, 2], hx = 280 + he[1] * 164 + 80, slow = ease(t, 3, 1.3)
  for (const row of [0, 1]) for (let i = 0; i < 6 - row; i++) {
    const x = 230 + i * 164 + row * 82, me = row === 1 && i === he[1], side = Math.sign(hx - x)
    figure(c, x, (row ? 610 : 470) + 30, 300, { look: me ? (t > 4.4 ? 0.9 * sin(t * 5) : 0) : side * slow, nod: me ? 0 : side * 0.12 * slow, mouth: me ? (t > 4 ? 'sad' : 'smile') : t > 3.6 ? 'flat' : 'smile', hat: (i + row) % 3 === 1 ? 'none' : 'helmet', coat: (i + row) % 4 === 3 ? '#5b6b46' : blue })
    if (me && t > 4.2) oval(c, '#8fc0d4', x + 42, 322 + ((t * 0.8) % 1) * 50, 5, 9)
  }
  c.restore()
  // the narrator's pointer: it passes over them all, and stops
  const p = ease(t, 0.6, 1.5), tap = t > 2.1 && t < 2.8 ? Math.abs(sin((t - 2.1) * 13)) * 16 : 0
  line(c, brown, 13, 1010, 760, hx + 34 + (1 - p) * 420 + tap, 440 - (1 - p) * 200); oval(c, red, hx + 32 + (1 - p) * 420 + tap, 438 - (1 - p) * 200, 12)
}

export function baken(c, t) {
  room(c, '#a08a62'); box(c, '#a08a62', -8, 492, 1296, 40)
  const quiz = t > 3.1 && t < 6.2
  if (!quiz) {
    const hit = t > 6.75, back = 1 - ease(t, 6.35, 0.4), gone = hit ? ease(t, 6.75, 0.35) : 0
    for (const x of [98, 1024]) {
      box(c, '#7f8e84', x, 246, 158, 246)
      for (let i = 0; i < 2; i++) {
        const a = x + i * 78
        box(c, '#a3aba2', a + 5, 251, 70, 235)
        for (let j = 0; j < 4; j++) box(c, '#596c65', a + 18, 270 + j * 8, 44, 4)
        box(c, night, a + 54, 350, 8, 24)
        oval(c, gold, a + 58, 356, 4)
      }
    }
    // the colleague behind, up to no good
    at(c, 760 + 130 * gone, 500 - 12 * gone - 110 * sin(PI * gone), 1, 1.5 * gone, () => figure(c, 0, 0, 320, { look: hit ? 0 : -1, eyes: hit ? 'shut' : 'open', mouth: hit ? 'o' : 'smile', l: hit ? [2, 0.4] : [0.55 + 0.06 * sin(t * 6), 0.35], r: [0.2, 0.3], hat: hit ? 'none' : 'helmet', coat: '#5b6b46', extra: () => { shape(c, brown, 'M-15 -159Q0 -166 15 -159Q8 -153 0 -157Q-8 -153 -15 -159Z') } }))
    figure(c, 560, 500, 320, { look: t < 0.8 ? 0 : t > 6 ? 1 : 0.9, eyes: t > 1.2 && t < 1.35 ? 'shut' : 'open', brow: t > 1 ? 1 : 0, mouth: t < 1 ? 'smile' : 'flat', l: [0.3, 0.9], r: t < 6 ? [0.12, 0] : hit ? [1.5, 0.1] : [2.7 - (1 - back) * 1.2, 0.2 * back],
      holdR: t < 6 ? null : () => at(c, 0, 0, 1, hit ? 1.5 : 0.5 + (1 - back), () => { box(c, red, -8, -96, 16, 104); box(c, brown, -4, -85, 5, 60); oval(c, oil, 0, 0, 4); box(c, steel, -13, -122, 26, 30); shape(c, steel, 'M-13 -120H34V-138H-13ZM8 -100H34V-112H8Z') }) })
    if (t < 3) burst(c, 655, 372, 15 + 4 * sin(t * 12), red, 7, t)
    if (hit && t < 7.4) { burst(c, 720, 250, 150 * (1 - 0.5 * (t - 6.75)), gold, 11, 0.3); burst(c, 720, 250, 80, paper, 9, 0.1) }
    if (hit) helmet(c, 860 + 260 * gone, 160 + 326 * ease(t, 6.9, 0.5), 1.2)
    if (t > 7.7) { const on = floor(t * 5) % 2; for (const [x, y] of [[170, 150], [1110, 150]]) { oval(c, brown, x, y, 66); oval(c, on ? red : '#8d231a', x, y, 54); line(c, paper, 15, x - 22, y - 22, x + 22, y + 22); line(c, paper, 15, x + 22, y - 22, x - 22, y + 22) } }
    return
  }
  box(c, blue, -8, -8, 1296, 736); for (let i = 0; i < 14; i++) at(c, 640, 360, 1, i * PI / 7 + t * 0.1, () => shape(c, '#2a5dad', 'M0 0L-90 -900H90Z'))
  texts.svar.forEach((s, i) => { const k = ease(t, 3.2 + i * 0.75, 0.2); if (!k) return; at(c, 640, 150 + i * 150, 0.7 + 0.3 * k, 0, () => { box(c, brown, -384, -54, 780, 120); box(c, [gold, orange, paper][i], -390, -60, 780, 120); rivets(c, -372, -42, 744, 84); type(c, s, 0, 4, 62, brown, true, 720) }) })
}

export function chef(c, t) {
  room(c); const n = t < 2.4 ? 0 : t < 4.9 ? 1 : 2, u = t - [0, 2.4, 4.9][n]
  windowPane(c, 115, 64, 300, 128, t)
  // the same desk, the same man, a taller hat
  box(c, brown, 850, 60, 230, 460); box(c, '#8a5a35', 862, 72, 206, 448); box(c, '#704325', 886, 200, 156, 262)
  box(c, '#945f34', 892, 206, 144, 250)
  box(c, brown, 1032, 292, 24, 58)
  oval(c, gold, 1044, 308, 12)
  line(c, gold, 11, 1008, 308, 1044, 308)
  tag(c, 965, 132, 160, 50, ['CHEF', 'CHEFENS CHEF', 'HANS CHEF'][n], 28)
  const x = 640, H = [0, 95, 330][n]
  boss(c, x, 612, 380, { hat: H, look: -1, mouth: u > 0.8 ? 'smile' : 'flat', l: [0.45, 1.1], r: [0.45, 1.1], eyes: u > 1.4 && u < 1.55 ? 'shut' : 'open' })
  if (n === 2) { box(c, '#c4b182', -8, -8, 1296, 34); for (let i = 0; i < 5; i++) { const q = clamp(u * 1.1 - i * 0.06); shape(c, wall, `M${590 + i * 26} ${26 + 420 * q * q}l14 6l-4 12l-12 -5Z`) } }
  desk(c, x, 430, 470)
  for (let i = 0; i < 3 + n * 3; i++) box(c, i % 2 ? '#c1aa84' : paper, x + 90 + (i % 3) * 4, 424 - i * 6, 90, 6)
  box(c, brown, x - 190, 396, 60, 34)
  for (let i = 0; i < 3; i++) line(c, [red, blue, gold][i], 6, 462 + i * 18, 396, 450 + i * 30, 356 + i * 5)
  const w = ease(u, 0.1, 0.7), X = 40 + 200 * w
  figure(c, X, 540, 300, { look: 1, step: u < 0.8 ? sin(t * 12) * 0.3 : 0, mouth: u > 1 && floor(t * 6) % 2 ? 'o' : 'sad', nod: n === 2 ? -0.22 : n * -0.08, r: [0.7, 1.2], holdR: () => { box(c, paper, -4, -34, 42, 52); for (let i = 0; i < 3; i++) box(c, brown, 2, -26 + i * 13, 28, 4) } })
}

const complaintPipe = [610, 300, 760, 300, 760, 130, 1300, 130, 1300, 200, 1900, 200, 1900, 90, 2560, 90, 2560, 470, 2900, 470]
export function ladan(c, t) {
  // we follow the pipe to its end
  const go = ease(t, 1.6, 3.2), cam = go * 2300; box(c, '#8fb0b4', -8, -8, 1296, 736)
  c.save(); c.translate(-cam, 0)
  for (const x of [900, 2180, 3460]) at(c, x, 0, 1, 0, () => works(c, t))
  c.save(); c.beginPath(); c.rect(-8, -8, 900, 736); c.clip()
  room(c, sand)
  c.restore()
  ground(c, sand, 520); box(c, sand, 1200, 520, 2600, 230); box(c, brown, 885, -8, 26, 532)
  for (let i = 0; i < 4; i++) { const x = 1090 + i * 300; box(c, i % 2 ? '#cfd2c6' : steel, x, 250 + (i % 3) * 50, 190, 272 - (i % 3) * 50); oval(c, i % 2 ? '#b4b8ab' : '#5f707a', x + 95, 250 + (i % 3) * 50, 95, 22) }
  pipe(c, orange, 34, ...complaintPipe)
  box(c, brown, 380, 190, 240, 230); box(c, blue, 390, 200, 220, 210); type(c, texts.lada, 500, 249, 36, paper, true, 200); box(c, oil, 430, 300, 140, 13)
  rivets(c, 406, 216, 188, 178)
  box(c, '#5381b2', 430, 314, 140, 5)
  oval(c, gold, 500, 364, 15)
  line(c, brown, 4, 500, 361, 500, 369)
  const put = ease(t, .7, .6) - ease(t, 1.3, .3)
  figure(c, 250 + 49 * put, 524, 320, { look: 1, mouth: t > 1.3 ? 'smile' : 'flat', r: [1.05 + .69 * put, .6 * (1 - put) + .1], holdR: t < 1.3 ? () => {
    box(c, paper, 0, -30, 58, 40)
    line(c, brown, 3, 0, -30, 29, -7, 58, -30)
  } : null })
  // the flare
  box(c, steel, 2886, 200, 34, 324); line(c, brown, 7, 2780, 520, 2902, 230, 3024, 520); box(c, brown, 2874, 184, 58, 18)
  for (let i = 0; i < 4; i++) {
    const y = 282 + i * 52, dx = (y - 230) * .42
    line(c, brown, 5, 2902 - dx, y, 2902 + dx + 22, y + 52, 2902 - dx - 22, y + 52, 2902 + dx, y)
  }
  // The letter travels along the pipe, then up the flare stack.
  if (t >= 1.5 && t < 5.4) {
    const path = [...complaintPipe, 2900, 188]
    let distance = 0
    for (let i = 2; i < path.length; i++) distance += Math.abs(path[i] - path[i - 2])
    let left = distance * (t - 1.5) / 3.9
    for (let i = 0; i < path.length - 2; i += 2) {
      const dx = path[i + 2] - path[i], dy = path[i + 3] - path[i + 1], length = Math.abs(dx) + Math.abs(dy)
      if (left > length) { left -= length; continue }
      const x = path[i] + dx * left / length, y = path[i + 1] + dy * left / length
      oval(c, orange, x, y, 35)
      box(c, paper, x - 22, y - 15, 44, 30)
      line(c, brown, 3, x - 22, y - 15, x, y + 2, x + 22, y - 15)
      break
    }
  }
  const more = ease(t, 5.4, 0.25) * (1 - 0.5 * ease(t, 6.2, 0.6)); fire(c, 2903, 188, 70 + 90 * more, 85 + 110 * more, t)
  for (let i = 0; i < 5; i++) if (more) { const u = clamp((t - 5.4) * 0.8); box(c, i % 2 ? oil : paper, 2903 + (i - 2) * 80 * u, 120 - 90 * u + 60 * u * u + 20 * sin(t * 5 + i), 10, 7) }
  c.restore()
}

export function lyssnar(c, t) {
  room(c); 
  if (t < 2.6) {
    // whoever tells it, for a long time
    figure(c, 640, 640, 480, { look: 0.3, mouth: floor(t * 7) % 2 ? 'open' : 'o', brow: 1, l: [0.9 + 0.3 * sin(t * 7), 1.1], r: [1 + 0.35 * sin(t * 6 + 1), 1], nod: 0.05 * sin(t * 6) })
    for (let i = 0; i < 6; i++) { const k = clamp((t - 0.2 - i * 0.35) * 4); if (k) at(c, 640 + (i % 2 ? 1 : -1) * (280 + (i % 3) * 70), 110 + i * 62, k, 0, () => { oval(c, paper, 0, 0, 92, 34); for (let j = 0; j < 3; j++) box(c, j === i % 3 ? red : brown, -58 + j * 42, -6, 32, 11) }) }
    return
  }
  const nod = 0.12 * sin(t * 5); box(c, '#5b6b46', 180, 120, 110, 210); for (let i = 0; i < 4; i++) box(c, paper, 196, 140 + i * 46, 78, 32); tag(c, 1010, 180, 270, 92, 'VI LYSSNAR', 38)
  figure(c, 640, 650, 500, { coat: '#5b6b46', hat: 'none', nod, eyes: 'happy', mouth: 'smile', l: [0.45, 1.3], r: [0.45, 1.3], extra: () => { c.strokeStyle = gold; c.lineWidth = 8; c.beginPath(); c.arc(0, -170, 31, PI, 0); c.stroke(); for (const s of [-1, 1]) { oval(c, red, s * 30, -166, 12, 18); oval(c, '#8d231a', s * 35, -166, 7, 14) } } })
  desk(c, 640, 500, 700); box(c, paper, 560, 484, 150, 16)
}

export function avstand(c, t) {
  room(c, '#a08a62'); const shout = t > 3.7, k = ease(t, 0.5, 0.8), x = 880 + (shout ? 6 * sin(t * 50) : 0)
  boss(c, 330, 524, 350, { look: 1, mouth: shout ? 'open' : 'flat', brow: shout ? 1 : 0, r: t < 3 ? [1.5 * k, 0.05] : [1.35, 0.5], l: [0.3, 0.6], tilt: shout ? 0.06 : 0, holdR: t >= 3 ? () => { shape(c, paper, 'M-20 -26L70 -62V30L-20 2Z'); shape(c, red, 'M70 -62H84V30H70Z'); box(c, brown, -30, -24, 12, 24) } : null })
  if (t < 3) { const w = 436 * k; box(c, gold, 432, 302, w, 28); for (let i = 0; i * 21 < w; i++) box(c, brown, 434 + i * 21, 302, 3, i % 5 ? 10 : 19); if (k > 0.95) type(c, '1 m', 650, 262, 48, brown, true) }
  at(c, x, 524, 1, shout ? 0.17 : 0, () => figure(c, 0, 0, 330, { look: -1, hat: shout ? 'none' : 'helmet', eyes: shout ? 'shut' : 'open', mouth: shout ? 'o' : t > 2 ? 'smile' : 'flat', l: shout ? [1.9, 0.2] : [0.12, 0], r: shout ? [1.9, 0.2] : [0.12, 0], coat: blue }))
  if (shout) { helmet(c, 940 + 330 * (t - 3.7), 160 - 90 * sin((t - 3.7) * 2) + 80 * (t - 3.7), 1.3); for (let i = 0; i < 5; i++) { const r = 60 + ((t * 5 + i) % 5) * 68; c.strokeStyle = i % 2 ? red : orange; c.lineWidth = 11; c.beginPath(); c.arc(530, 260, r, -0.32, 0.32); c.stroke() } }
}

export function utredning(c, t) {
  // on both sides of the desk
  box(c, night, -8, -8, 1296, 736); ground(c, '#3a3f45'); shape(c, '#d9a62e40', 'M620 130L300 560H980L660 130Z'); box(c, brown, 634, -8, 12, 100); shape(c, brown, 'M600 130Q600 86 640 86T680 130Z'); oval(c, gold, 640, 132, 24, 10)
  oval(c, '#f2c85333', 640, 558, 340, 25)
  oval(c, '#ffe49426', 640, 135, 58, 32)
  for (let i = 0; i < 22; i++) {
    const u = (i / 22 + .06 * t) % 1
    oval(c, '#ffefc357', 640 + (35 + 195 * u) * sin(i * 19 + t * .38), 143 + 346 * u, 2)
  }
  const cry = t > 2.6 && t < 4.6, hug = t > 4.6, shake = t > 5.9, near = 170 * ease(t, 4.8, 0.7)
  if (hug) table(c, 640, 440, 360)
  boss(c, 330 + near, 540, 350, { look: 1, brow: t < 2.6 ? 1 : 0, mouth: t < 2.6 ? (floor(t * 6) % 2 ? 'open' : 'flat') : cry ? 'flat' : 'smile', nod: cry ? 0.1 : 0, r: t < 2.6 ? [1.3 + 0.15 * sin(t * 9), 0.2] : shake ? [1.02 + 0.12 * sin(t * 15), 0.25] : hug ? [1.5, 0.1 + 0.15 * sin(t * 7)] : [0.6, 1.1], l: [0.3, 0.8] })
  boss(c, 950 - near, 540, 350, { look: cry ? 0 : -1, eyes: cry ? 'shut' : hug && !shake ? 'happy' : 'open', mouth: cry ? 'sad' : hug ? 'smile' : 'flat', nod: cry ? 0.12 * sin(t * 11) : 0, l: shake ? [1.02 + 0.12 * sin(t * 15), 0.25] : cry ? [0.75, 2.1] : [0.5, 1], r: cry ? [0.75, 2.1] : [0.3, 0.8] })
  if (cry) for (let i = 0; i < 6; i++) { const u = (t * 1.6 + i / 6) % 1; oval(c, '#8fc0d4', 950 + (i % 2 ? 1 : -1) * (30 + 70 * u), 250 - 50 * u + 200 * u * u, 7, 11) }
  if (!hug) { table(c, 640, 440, 360); box(c, paper, 580, 424, 120, 16); if (cry) box(c, paper, 696, 398, 60, 42) }
  if (shake) { burst(c, 640, 330, 40 + 8 * sin(t * 12), gold, 12, t); at(c, 640, 108, ease(t, 6.4, 0.2), -0.05, () => { box(c, '#2f7a4a', -152, -38, 304, 76); type(c, 'FRIAD', 0, 4, 52, paper, true) }) }
}

export function ursakt(c, t) {
  room(c)
  windowPane(c, 822, 58, 320, 126, t)
  const n = floor(t / 1.25), u = t - n * 1.25, step = ease(u, .55, .6)
  const down = n && u < .17 ? 1 - ease(u, .08, .09) : ease(u, 1.08, .17)
  for (let i = -3; i < 5; i++) {
    const x = 640 + (i - step) * 190, done = i <= 0 && n > 0
    if (n + i < 1) continue
    figure(c, x, 540, 300, { look: i > 0 ? -1 : done ? 0 : 0.3, step: step > 0 && step < 1 ? sin(t * 14) * 0.25 : 0, hat: 'none', mouth: done ? (i % 2 ? 'sad' : 'flat') : 'smile', coat: (n + i) % 3 === 1 ? '#5b6b46' : blue, extra: () => { if (done) at(c, 0, -186, 1, 0, () => { box(c, paper, -27, -9, 54, 18); c.strokeStyle = red; c.lineWidth = 2; c.strokeRect(-26, -8, 52, 16); type(c, texts.forlat, 0, 1, 13, red, true, 48) }) } })
  }
  // the boss, on a box, looking elsewhere
  box(c, brown, 330, 440, 190, 100)
  for (let i = 0; i < 3; i++) box(c, '#8a5a35', 336, 445 + i * 31, 178, 28)
  line(c, '#b68046', 14, 346, 524, 504, 454)
  rivets(c, 348, 456, 154, 68)
  boss(c, 430, 442, 310, {
    look: -1, mouth: 'flat', l: [.5, 1.7], r: [2.28 - .45 * down, .15],
    holdL: () => box(c, paper, -34, -26, 40, 50),
    holdR: () => {
      c.scale(200 / 310, 200 / 310)
      line(c, brown, 16, 0, 0, 85, -18)
      box(c, '#8a5a35', 77, -34, 16, 52)
      oval(c, brown, 85, -36, 19, 14)
      box(c, red, 49, 18, 72, 18)
    },
  })
}

export function gava(c, t) {
  room(c); const open = t > 2.6, k = ease(t, 2.6, 0.35)
  boss(c, 330, 524, 350, { look: 1, mouth: 'smile', eyes: open ? 'happy' : 'open', r: t < 1.4 ? [1.2, 0.4] : [0.5, 1.6 + 0.2 * sin(t * 9) * (open ? 1 : 0)], l: open ? [0.5, 1.6 - 0.2 * sin(t * 9)] : [0.2, 0.3] })
  figure(c, 960, 524, 330, { look: t > 3.4 ? 0 : -1, mouth: t > 3.4 ? 'sad' : 'smile', l: [0.8, 0.5], r: [0.3, 0.8] })
  const x = 480 + 200 * ease(t, 0.5, 0.8); table(c, 590, 440, 410)
  oval(c, '#38241752', x + 6, 440, 94, 6)
  box(c, red, x - 80, 324, 160, 116)
  box(c, '#7d3b2e69', x + 50, 324, 30, 116)
  box(c, '#7d3b2e69', x - 80, 324, 160, 14)
  box(c, gold, x - 12, 324, 24, 116)
  at(c, x, 318 - 70 * k, 1, 0.9 * k, () => { box(c, '#a02c20', -90, -26, 180, 32); box(c, gold, -12, -26, 24, 32); for (const s of [-1, 1]) { c.strokeStyle = gold; c.lineWidth = 11; c.beginPath(); c.ellipse(s * 25, -40, 23, 13, s * -0.4, 0, 7); c.stroke() } })
  if (open) at(c, x, 330 - 170 * ease(t, 2.75, 0.5), 0.4 + 0.6 * k, -0.03, () => { box(c, brown, -226, -76, 452, 152); box(c, paper, -220, -70, 440, 140); type(c, texts.gava[0], 0, -26, 48, blue, true, 410); type(c, texts.gava[1], 0, 32, 38, brown, false, 410) })
}

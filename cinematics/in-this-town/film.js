// "I den här byn": a vertical short in the manner of the "In This Town" videos, made by GEM-1, who has only heard of Tjusterby.
// A sketch for the start of trailer 2. This file has the cut, the lines, the captions and the stickers; main.js draws them,
// mix.js sounds them.
export const duration = 15.5
export const cuts = [
  ['byn', 0], ['fingrar', 1.95], ['sexsju', 3.4], ['datacenter', 4.3], ['kon', 6.05], ['festen', 7.85], ['jag', 9.25], ['tranar', 10.4],
  ['huss1', 11.15], ['huss2', 12.13], ['huss3', 13.11], ['dig', 14.05],
].map(([id, start], i, all) => ({ id, start, end: all[i + 1]?.[1] ?? duration }))
export const at = (t) => cuts.findLast((c) => c.start <= t)
export const start = (id) => cuts.find((c) => c.id === id).start
// the game under the picture is there until the cow runs into something
export const split = (t) => t < start('dig')
// where the picture jumps: the cow's crash zoom, the crash and the last word
export const ZOOM = start('kon') + 0.9, DIG = 14.95
export const HITS = [[0, 0.4], [start('sexsju'), 0.5], [ZOOM, 1.3], [start('festen'), 0.7], [start('dig'), 1.2], [DIG, 0.9]]

// [voice file, start, how long it lasts, captions]; * marks the yellow one
export const LINES = [
  ['byn', 0.08, 1.75, ['I den här byn', 'är alla', '*lyckliga']],
  ['fingrar', 2.02, 1.28, ['Alla har', '*sex', '*sju', 'fingrar']],
  ['dc', 4.36, 1.61, ['Alla har', 'ett eget', '*datacenter']],
  ['kon', 6.12, 0.79, ['Till och med', '*kon']],
  ['festar', 7.9, 1.3, ['Alla går ut', 'och', '*festar']],
  ['jag', 9.38, 0.96, ['Alla utom', '*jag']],
  ['tranar', 10.45, 0.68, ['Jag', '*tränar']],
  ['dig', 14.72, 0.52, ['På', '*dig']],
]
// three breaths in each shot, as they fall in the recording of them
export const ROUNDS = ['huss1', 'huss2', 'huss3'].map(start)
export const HUSS = ROUNDS.flatMap((t) => [0.126, 0.34, 0.533].map((s) => t + s))
// the fingers pop up one by one
export const POPS = Array.from({ length: 7 }, (_, i) => 2.25 + i * 0.12)

const spoken = LINES.flatMap(([, from0, long, said]) => {
  const total = said.reduce((n, w) => n + w.length + 2, 0)
  let t = from0
  return said.map((w) => {
    const from = t
    t += (long * (w.length + 2)) / total
    return { from, to: t, text: w.replace('*', '').toUpperCase(), key: w[0] === '*' }
  }).map((w, i, all) => (i === all.length - 1 ? { ...w, to: w.to + 0.25 } : w))
})
const seesaw = [0, 1, 2, 3].map((i) => ({ from: start('sexsju') + 0.05 + i * 0.21, to: start('sexsju') + 0.26 + i * 0.21, text: i % 2 ? 'SJUUU' : 'SEEEX', key: i % 2 === 1 }))
const breaths = HUSS.map((from, i) => ({ from, to: Math.min(HUSS[i + 1] ?? 9e9, from + 0.42), text: ['HUSS!', 'HUSS!!', 'HUSS!!!'][i % 3], key: i % 3 === 2 }))
// (GEM-1 misspells its first yellow word, and corrects it)
export const caption = (t) => {
  const c = [...breaths, ...seesaw, ...spoken].find((w) => w.from <= t && t < w.to)
  return c?.text === 'LYCKLIGA' && t < c.from + 0.25 ? { ...c, text: 'LYKCLIGA' } : c
}

// [from, to, what, x, y, size, tilt], in a picture 1080 x 1920. ARROW and RING point at nothing in particular.
export const STICKERS = [
  [0.1, 1.9, 'VÄNTA TILL SLUTET 💀', 540, 120, 62, -0.04],
  [1.2, 1.95, '😂', 900, 380, 190, 0.2], [1.35, 1.95, '😂', 170, 560, 150, -0.2],
  [2.5, 3.4, 'ARROW', 330, 330, 260, 0.5], [2.85, 3.4, 'RING', 790, 420, 210, 0],
  [3.4, 4.3, '6', 170, 560, 330, -0.15], [3.5, 4.3, '7', 910, 560, 330, 0.15],
  [4.75, 6.05, '🤑', 170, 300, 190, -0.2], [5.1, 6.05, '🔥', 930, 930, 210, 0.15], [5.4, 6.05, '+1 DATACENTER', 540, 130, 84, 0.03],
  [ZOOM, 7.85, '🗿', 150, 980, 240, -0.1], [ZOOM + 0.15, 7.85, '🗿', 940, 980, 240, 0.1], [ZOOM + 0.3, 7.85, 'KONFIRMERAT', 540, 1080, 84, -0.05],
  [8, 9.25, '🕺', 150, 240, 190, 0.1], [8.2, 9.25, '🎉', 930, 260, 190, -0.1], [8.5, 9.25, 'W BY', 540, 130, 130, -0.05],
  [9.7, 10.4, '😭', 890, 300, 200, 0.15],
  ...HUSS.map((t, i) => [t, t + 0.34, i < 8 ? `+${(i + 1) * 1000} AURA` : '+∞ AURA', [420, 660, 540][i % 3], [130, 270, 200][i % 3], 80 + i * 4, [-0.12, 0.1, 0][i % 3]]),
  [start('huss2'), start('dig'), '🔥', 130, 1030, 230, -0.1], [start('huss2') + 0.1, start('dig'), '🔥', 950, 1030, 230, 0.1],
  [start('huss3'), start('dig'), '💀', 130, 520, 200, 0.2], [start('huss3') + 0.1, start('dig'), '🥶', 950, 520, 200, -0.2],
]

export default {
  duration,
  size: [1080, 1920],
  fps: 30,
  shots: Object.fromEntries(cuts.map((c) => [c.id, [c.start, c.end]])),
  beats: cuts.map((c) => [c.start, c.id]),
}

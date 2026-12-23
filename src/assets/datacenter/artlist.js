// Everything printed or shown on a screen in the data center: its size on the one sheet (art.js draws it). No DOM, no three.js.
export const SHEET = 2048
const A = {
  panorama: [1024, 192], logo: [512, 112], night: [512, 128], karta: [320, 320], valkommen: [320, 96],
  door1: [96, 208], door2: [96, 208], door3: [96, 208], win1: [96, 112], win2: [96, 112], win3: [96, 112], liftpanel: [96, 208], exit: [160, 64],
  code: [224, 144], graph: [224, 144], cams: [224, 144], gem: [224, 144], blue: [224, 144], snow: [224, 144], desk: [224, 144], prompt: [224, 168], load: [320, 80], missing: [128, 128], signal: [256, 144],
  photo: [96, 72], keys: [256, 88], phone: [64, 64], bricks: [96, 208], poster1: [144, 208], poster2: [144, 208], poster3: [144, 208], painting: [160, 128], paper: [96, 128], postit: [64, 64], bindrar: [256, 96], magazine: [80, 104], calendar: [96, 112],
  tjusterby: [288, 80], korv: [160, 128], buss: [96, 160], butik: [288, 64], clock13: [128, 128], clock: [96, 96], clockb: [96, 96], clockc: [96, 96], skola: [224, 56], kyrka: [128, 128], cow: [96, 64],
  anslag: [256, 176], telefon: [160, 32], automat: [144, 224], kaffe: [112, 96], halka: [80, 128], kartong: [112, 80], tidning: [112, 144], slack: [48, 96], uttag: [48, 48], barn: [128, 96], lapp1: [128, 96], lapp2: [128, 96], lapp3: [128, 96], brand: [64, 64], tavlor: [128, 96], etikett: [64, 48], psalm: [96, 128],
  drawer: [96, 48], drawer2: [96, 48], drawer3: [96, 48], card1: [192, 96], card2: [192, 96], card3: [192, 96], card4: [192, 96], arkiv: [288, 64],
  chip1: [256, 192], chip2: [256, 192], chip3: [192, 192], ohm: [160, 48], coin: [192, 192], silk: [256, 48],
  glas1: [96, 224], glas2: [96, 224], glas3: [96, 224], tavla: [256, 160], strax: [160, 80], ko: [256, 96], varning: [128, 112], plan0: [96, 96], plan1: [96, 96], plan2: [96, 96], plan3: [96, 96], plan4: [96, 96], gang13: [160, 64], trappa: [112, 112], urfunk: [128, 96], led: [128, 128], rackfront: [96, 256], switchfront: [192, 32], besok: [160, 112], tvatt: [128, 96],
}
export const ART_IDS = Object.keys(A)
// packed in shelves, tallest first, 4 px apart
const PLACED = (() => {
  const out = {}; let x = 4, y = 4, row = 0
  for (const id of [...ART_IDS].sort((a, b) => A[b][1] - A[a][1])) { const [w, h] = A[id]; if (x + w + 4 > SHEET) { x = 4; y += row + 6; row = 0 } out[id] = { x, y, w, h }; x += w + 6; row = Math.max(row, h) }
  out.height = y + row + 4
  return out
})()
export const ART_HEIGHT = PLACED.height
export const artRect = id => { const r = PLACED[id]; if (!r) throw new Error(`no art ${id}`); return r }
// [u0, v0, u1, v1], v up
export const artUv = id => { const r = artRect(id); return [r.x / SHEET, 1 - (r.y + r.h) / SHEET, (r.x + r.w) / SHEET, 1 - r.y / SHEET] }

// Everything printed, painted, woven or written in the cabin, on one sheet (art.js paints it): the names, their sizes in
// the sheet's pixels and where on it each lies. No DOM: the models are built with these before the sheet is painted.
export const SHEET = 4096
const PAD = 6
const names = (stem, n) => Array.from({ length: n }, (_, i) => stem + i)
const S = (w, h, ...list) => list.flat().map(n => [n, w, h])
const LIST = [
  ...S(48, 48, 'blank'),
  // rugs and cloth
  ...S(330, 760, names('rugA', 4)), ...S(512, 512, 'rugRound', 'quiltA', 'quiltB', 'quiltC'), ...S(520, 760, 'ryijy'), ...S(256, 256, 'checkRed', 'checkBlue', 'checkGreen', 'stripes', 'plaidA', 'plaidB', 'plaidC', 'cloth', 'lace', 'oilcloth'),
  ...S(256, 256, names('curtain', 5)), ...S(256, 256, names('cushion', 8)), ...S(384, 384, 'paperRose', 'paperBlue', 'paperGreen'), ...S(512, 200, 'sweater'), ...S(120, 240, names('towel', 4)), ...S(256, 256, 'floorCheck'),
  // pictures
  ...S(560, 400, 'havet', 'fyren', 'bjorkar', 'algen', 'segel', 'vinter', 'stilleben', 'haren'), ...S(300, 380, 'portrattA', 'portrattB'), ...S(170, 130, names('foto', 16)), ...S(200, 140, names('vykort', 8)), ...S(230, 170, names('barn', 5)),
  ...S(860, 600, 'sjokort'), ...S(420, 230, 'bonadA', 'bonadB'), ...S(380, 380, 'alfabet'),
  // papers
  ...S(400, 560, 'borgabladet', 'borgabladetB', 'almanacka'), ...S(300, 400, 'korsord', 'monster', 'noterA', 'noterB', 'brev'), ...S(200, 260, names('recept', 5)), ...S(400, 270, 'uppslagA', 'uppslagB', 'album'), ...S(260, 180, 'frimarken', 'lista', 'telefon'), ...S(110, 110, names('lapp', 6)),
  // books and records
  ...S(1920, 300, 'ryggar'), ...S(1920, 200, 'smaryggar'), ...S(190, 270, names('bok', 12)), ...S(256, 256, names('skiva', 8)), ...S(128, 128, 'etikett'), ...S(900, 220, 'tidningsryggar'),
  // packages and labels
  ...S(150, 100, names('sylt', 16)), ...S(80, 60, names('krydda', 16)), ...S(200, 280, 'kaffe', 'mjol', 'socker', 'havre', 'mannagryn', 'kakao', 'russin', 'salt', 'kaffeB', 'risgryn', 'artor', 'potatismjol'), ...S(240, 240, 'knacke'), ...S(150, 280, 'mjolk', 'fil', 'saft'), ...S(120, 70, 'tandstickor'), ...S(220, 90, 'sardiner', 'choklad', 'kaviar'), ...S(200, 150, 'teA', 'teB', 'teC'), ...S(180, 260, 'tvattmedel', 'sapa', 'gronsapa'), ...S(260, 120, 'ol', 'lemonad', 'krossade', 'arter', 'ananas', 'soppa'), ...S(200, 130, 'plaster', 'tval', 'tandkram'),
  // games, toys
  ...S(340, 240, names('spel', 8)), ...S(256, 256, 'schack', 'ludo'), ...S(300, 210, 'pussel'), ...S(100, 140, 'kortrygg', 'kortA', 'kortB', 'kortC', 'kortD'), ...S(120, 120, names('kloss', 6)), ...S(512, 256, 'jordglob'), ...S(256, 512, 'dockhus'), ...S(256, 128, 'tag'),
  // faces of clocks and instruments
  ...S(256, 256, 'urtavla', 'urtavlaB', 'barometer', 'kompass', 'taljare'), ...S(90, 330, 'termometer'), ...S(480, 160, 'radio'), ...S(420, 140, 'bandspelare'), ...S(1024, 110, 'klaviatur'), ...S(256, 200, 'teve'), ...S(256, 80, 'skrivmaskin'), ...S(200, 120, 'elmatare'), ...S(120, 200, 'spelkort'),
  // the puzzles' (cluepictures.js)
  ...S(120, 120, names('gronsak', 5)), ...S(420, 200, 'bikupeskylt'),
  // signs and boxes
  ...S(360, 120, 'bastu', 'valkommen', 'ladaJul', 'ladaFoto', 'ladaKlader', 'ladaBocker', 'ladaDiverse', 'ladaPappa', 'gerda', 'bryggeri', 'vagen', 'fisk'), ...S(120, 160, 'dass'), ...S(100, 60, names('lapplada', 12)), ...S(140, 90, 'skylt'), ...S(256, 170, 'flagga'), ...S(128, 256, 'mora'),
]
// laid out in rows, the tallest first
const placed = new Map()
{
  let x = 0, y = 0, row = 0
  for (const [n, w, h] of [...LIST].sort((a, b) => b[2] - a[2] || b[1] - a[1])) {
    if (placed.has(n)) throw new Error(`${n}: twice on the sheet`)
    if (x + w + PAD * 2 > SHEET) { x = 0; y += row; row = 0 }
    placed.set(n, { x: x + PAD, y: y + PAD, w, h })
    x += w + PAD * 2; row = Math.max(row, h + PAD * 2)
  }
  placed.bottom = y + row
}
// (as tall as it needs to be, in whole 64s)
export const SHEET_H = Math.ceil(placed.bottom / 64) * 64
export const ARTS = [...placed.keys()]
export const rectOf = n => placed.get(n)
// a printed thing's place on the sheet: u to the right, v up
export function artOf(n) {
  const r = placed.get(n)
  if (!r) throw new Error(`nothing printed called ${n}`)
  return { u0: (r.x + .5) / SHEET, u1: (r.x + r.w - .5) / SHEET, v0: 1 - (r.y + r.h - .5) / SHEET_H, v1: 1 - (r.y + .5) / SHEET_H, w: r.w, h: r.h }
}

// The list of the simhall's signs (issue #427), no DOM.
import { ROOMS, PORTALS, UP } from '../../world/bath/bathplan.js'
export const WIDE = 3072, HIGH = 1920, SHEET = {}, HANG = []
// Where things go on the sheet, and on the walls (signs.js). paint(g, w, h, inks) draws one in its own box

const FONT = '"Avenir Next", "Segoe UI", "Helvetica Neue", Arial, sans-serif'
const sign = (id, w, h, paint) => { SHEET[id] = { x: 0, y: 0, w, h, paint } }
// the tallest first, in columns: each goes under the last where there is room, else beside it
function pack() {
  const cols = []
  let x = 0
  for (const s of Object.values(SHEET).sort((a, b) => b.h - a.h || b.w - a.w)) {
    let c = cols.find(c => { if ((c.in ?? 0) + s.w > c.w) { c.y += c.row ?? 0; c.in = c.row = 0 } return c.w >= s.w && c.y + s.h <= HIGH })
    if (!c) { cols.push(c = { x, y: 0, w: s.w }); x += s.w; if (x > WIDE) throw new Error(`the sheet of signs is full at ${s.w} x ${s.h}, ${x}`) }
    s.x = c.x + (c.in ?? 0); s.y = c.y
    // (small ones side by side in a row)
    c.in = (c.in ?? 0) + s.w; c.row = Math.max(c.row ?? 0, s.h)
  }
}
const text = (g, t, x, y, size, color, { align = 'center', weight = 700, wide = 1e4 } = {}) => { g.font = `${weight} ${size}px ${FONT}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(t, x, y, wide) }
const plate = (t, bg, ink, size = 62) => (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); text(g, t, w / 2, h / 2 + 3, size, ink, { wide: w - 40 }) }

sign('harvia', 256, 56, (g, w, h) => { g.fillStyle = '#17191b'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a9b0b4'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8); text(g, 'HARVIA', w / 2, h / 2 + 2, 34, '#eef1f2') })
sign('meny', 512, 640, (g, w, h) => {
  g.fillStyle = '#1f3a3a'; g.fillRect(0, 0, w, h); text(g, 'KAFÉ KALLSUPEN', w / 2, 54, 44, '#fdf6e6')
  ;[['Munk', '2,50'], ['Munk och kaffe', '4,50'], ['Kaffe utan munk', '4,40'], ['Karelsk pirog', '2,80'], ['Korv, varm', '3,90'], ['Korv, kall', '3,90'], ['Glass (rinner)', '3,00'], ['Saft', '1,50'], ['Glas vatten ur bassängen', '0,00']].forEach(([a, b], i) => { const y = 152 + i * 48; text(g, a, 40, y, 27, '#fdf6e6', { align: 'left', weight: 600, wide: 340 }); text(g, b, w - 40, y, 27, '#f2c14e', { align: 'right' }) }); text(g, 'Vänta 30 minuter innan du badar.', w / 2, 604, 18, '#cfe0dc', { weight: 500 })
})
sign('priser', 512, 640, (g, w, h, { INK, TEAL }) => {
  g.fillStyle = '#fbf7ec'; g.fillRect(0, 0, w, h); g.fillStyle = TEAL; g.fillRect(0, 0, w, 92); text(g, 'INTRÄDE', w / 2, 48, 48, '#fff')
  ;[['Vuxen', '7,50 €'], ['Barn', '4,00 €'], ['Pensionär', '5,00 €'], ['Kommuninvånare', '7,50 €'], ['Sibbobo', '9,00 €'], ['Bara duscha', '6,90 €'], ['Årskort', '390 €'], ['Årskort som används', '390 €']].forEach(([a, b], i) => { const y = 142 + i * 52; text(g, a, 40, y, 29, INK, { align: 'left', weight: 600 }); text(g, b, w - 40, y, 29, TEAL, { align: 'right' }) }); text(g, 'Armbandet låser upp skåpet.', w / 2, 582, 21, INK, { weight: 500 })
})
sign('regler', 512, 640, (g, w, h, { INK }) => {
  g.fillStyle = '#e9f5f5'; g.fillRect(0, 0, w, h); g.fillStyle = '#17607a'; g.fillRect(0, 0, w, 92); text(g, 'ORDNINGSREGLER', w / 2, 48, 42, '#fff')
  ;['Duscha utan badkläder först.', 'Spring inte.', 'Ingen dykning i barnbassängen.', 'Långsamma i banan till höger.', 'Snabba i banan till vänster.', 'Vinterbadare får inte berätta', 'om det för mer än en person.'].forEach((t, i) => text(g, t, 44, 142 + i * 50, 27, INK, { align: 'left', weight: 600, wide: w - 80 })); text(g, 'Badmästaren', 44, 602, 21, '#17607a', { align: 'left', weight: 500 })
})
sign('klocka', 256, 256, (g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); g.fillStyle = '#17363f'; g.beginPath(); g.arc(128, 128, 122, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill(); for (let i = 0; i < 12; i++) text(g, String((i + 1) * 5), 128 + Math.sin((i + 1) / 6 * Math.PI) * 92, 130 - Math.cos((i + 1) / 6 * Math.PI) * 92, 24, '#17363f'); g.lineCap = 'round'; for (const [a, l, c, b] of [[1.1, 62, '#d9392f', 7], [4.2, 80, '#2a74b8', 7]]) { g.strokeStyle = c; g.lineWidth = b; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l); g.stroke() } })
sign('strax', 256, 128, (g, w, h) => { g.fillStyle = '#fff8e2'; g.fillRect(0, 0, w, h); text(g, 'Strax tillbaka', w / 2, 46, 31, '#17363f'); text(g, '(sedan 2019)', w / 2, 88, 22, '#d9392f', { weight: 500 }) })
for (let n = 1; n <= 8; n++) sign('n' + n, 128, 128, plate(String(n), '#1d5f8f', '#fff', 92))
sign('namn', 1024, 160, plate('BORGÅ SIMHALL', '#0f8a93', '#fbf7ec', 112))
const NAMES = { damer: 'DAMER', herrar: 'HERRAR', dusch: 'DUSCHAR', bastu: 'BASTU 85°', anga: 'ÅNGBASTU 45°', kassa: 'RECEPTION', omk: 'OMKLÄDNING  →', kafe: 'KAFÉ KALLSUPEN', hall: 'TILL BASSÄNGERNA' }
for (const [k, v] of Object.entries(NAMES)) sign(k, 512, 96, plate(v, k === 'damer' ? '#d98a6a' : k === 'herrar' ? '#4d8f98' : '#17363f', '#fbf7ec', 50))
for (const [id, r] of Object.entries(ROOMS)) if (PORTALS.some(p => p.a === 'hall' && p.b === id && !p.see && r.y < UP) || ['aero', 'djungel', 'lutande', 'labyrint', 'fot', 'kanal', 'strom', 'skymning', 'lykta', 'trapp'].includes(id)) sign('rum_' + id, 512, 96, plate(r.name.toUpperCase(), '#fbf7ec', '#17363f', 46))
for (const d of ['0,4', '1,1', '1,5', '2,0']) sign('djup' + d, 256, 96, plate(d + ' m', '#f2f6f4', '#123a66', 62))

pack()

const hang = (room, s, x, y, z, w, ry = 0, more = {}) => HANG.push({ room, sign: s, x, y, z, w, ry, ...more }), H = Math.PI / 2, N = 0, S = Math.PI, IN = .012
hang('aula', 'namn', 5, UP + 3.1, 21.66 + .012 - .3, 6.4, S, { lit: .5 }); hang('aula', 'namn', 5, UP + 3.1, 21.45 + .012, 6.4, N, { lit: .5 }); hang('aula', 'kassa', 5, UP + .55, 17.02, 1.9, S); hang('aula', 'strax', 6.2, UP + 1.18, 17.32, .3, S)
hang('aula', 'priser', 11.94, UP + 1.55, 20.2, .95, -H); hang('aula', 'omk', -6 + IN, UP + 3.05, 25.75, 2.2, H)
hang('aula', 'meny', 38.8, UP + 1.98, 26.02, 1.35, S); hang('aula', 'kafe', 33, UP + 3.5, 27.96, 3.4, S)
hang('gang', 'damer', -17, UP + 2.42, 23.5 + IN, 1.7); hang('gang', 'herrar', -39.5, UP + 2.42, 23.5 + IN, 1.7)
for (const [w, s] of [['d', 1], ['h', -1]]) {
  const X = o => (s > 0 ? -27.6 : -28.9) + s * o, side = s > 0 ? H : -H
  hang(w + 'Omk', 'dusch', s > 0 ? -14 : -42.5, UP + 2.42, 12 + IN, 1.5); hang(w + 'Omk', 'regler', X(14.9), UP + 1.6, 12 + IN, .8); hang(w + 'Dusch', 'hall', s > 0 ? -14 : -42.5, UP + 2.62, .6 + IN, 1.9)
  const wall = s > 0 ? -21.6 + IN : -34.9 - IN; hang(w + 'Bastu', 'harvia', (s > 0 ? -24.65 : -31.85) + s * .546, UP + .58, 8.4, .27, side); hang(w + 'Dusch', 'bastu', wall, UP + 2.42, 8.4, 1.35, side); hang(w + 'Dusch', 'anga', wall, UP + 2.42, 3, 1.35, side)
}
for (let i = 0; i < 8; i++) { const z = -57 + 21 / 16 * (2 * i + 1); hang('hall', 'n' + (i + 1), -4.5 - .272, .22, z, .26, -H); hang('hall', 'n' + (i + 1), 46.5 + .272, .22, z, .26, H) }
for (const p of PORTALS) if (!p.see && p.a === 'hall' && SHEET['rum_' + p.b]) { const y = Math.min(p.y + p.h + .42, 5.6); if (p.at === 'x') hang('hall', 'rum_' + p.b, p.low === 'hall' ? 50 - IN : -50 + IN, y, p.c, 2.6, p.low === 'hall' ? -H : H); else hang('hall', 'rum_' + p.b, p.c, p.low === 'hall' ? Math.min(y, 4.05) : y, p.low === 'hall' ? -IN : -62 + IN, 2.6, p.low === 'hall' ? S : N) }
hang('trapp', 'rum_djungel', -86 + IN, 3.75, -87.6, 2.6, H); hang('labyrint', 'rum_djungel', -107.5, 3.55, -62 + IN, 2.4, N); hang('dom', 'rum_labyrint', -86 + IN, 3.62, -47.7, 2.2, H); hang('dom', 'rum_labyrint', -86 + IN, 3.5, -35.9, 2.2, H); hang('dom', 'rum_trapp', -55, 3.85, -62 + IN, 2.2, N); hang('vinter', 'rum_kanal', -8 - IN, 3.9, -86, 2.4, -H); hang('aero', 'rum_kanal', 52 + IN, 3.9, -86.6, 2.4, H); hang('gron', 'rum_strom', 80 - IN, 3.7, -45.6, 2.4, -H); hang('spiral', 'rum_skymning', 74 - IN, 3.5, -29, 2.4, -H); hang('manet', 'rum_skymning', 80.6, 3.3, -16 + IN, 2.4, N); hang('kolonnad', 'rum_fot', -86 + IN, 3.0, -2.2, 1.8, H); hang('lutande', 'rum_fot', -86 + IN, 3.1, 2.9, 1.8, H); hang('labyrint', 'rum_fot', -97.5, 3.2, -27.2 - IN, 2, S)
hang('gron', 'rum_aero', 66, 3.95, -62 + IN, 2.6, N); hang('kolonnad', 'rum_lutande', -54.6, 3.75, -1 - IN, 2.4, S)
hang('hall', 'klocka', 49.98, 4.6, -52, 1.5, -H); hang('hall', 'klocka', -4, 4.25, -.02, .7, S)
for (const [d, x, z, a] of [['2,0', 2, -35.45, 0], ['2,0', 40, -35.45, 0], ['0,4', 16, -13.3, 0], ['1,5', -11.4, -37, H]]) hang('hall', 'djup' + d, x, .004, z, .55, a, { flat: true })

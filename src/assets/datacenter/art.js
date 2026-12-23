// The sheet of everything printed or shown on a screen in the data center (artlist.js), drawn at load.
import * as THREE from 'three/webgpu'
import { dice } from '../../world/dckit.js'
import { ART_IDS, SHEET, artRect } from './artlist.js'

const F = (g, px, weight = 600, fam = 'Rubik, sans-serif') => { g.font = `${weight} ${px}px ${fam}` }
const fill = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h) }
function say(g, t, x, y, px, c, { align = 'center', weight = 600, fam, lead = 1.2 } = {}) { F(g, px, weight, fam); g.fillStyle = c; g.textAlign = align; g.textBaseline = 'middle'; t.split('\n').forEach((l, i) => g.fillText(l, x, y + i * px * lead)) }
const disc = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
const line = (g, P, c, w = 2) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke() }
const fade = (g, x, y, w, h, ...cs) => { const k = g.createLinearGradient(0, y, 0, y + h); cs.forEach((c, i) => k.addColorStop(i / (cs.length - 1), c)); g.fillStyle = k; g.fillRect(x, y, w, h) }
const MONO = 'monospace'
const sign = (t, bg, fg, px) => (g, w, h) => { fill(g, bg, 0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10); const n = t.split('\n').length; say(g, t, w / 2, h / 2 - (n - 1) * px * .6, px, fg) }
const door = (c, dark, inner) => (g, w, h) => { fill(g, dark, 0, 0, w, h); fill(g, c, 5, 5, w - 10, h - 8); g.strokeStyle = dark; g.lineWidth = 3; for (const [y, k] of [[16, .4], [h * .52, .42]]) { g.strokeRect(18, y, w - 36, h * k - 12) } inner?.(g, w, h); disc(g, w - 14, h * .54, 4, '#d8b25a') }
const win = (glass, more) => (g, w, h) => { fill(g, '#f2eee2', 0, 0, w, h); glass(g, w, h); g.fillStyle = '#f2eee2'; g.fillRect(w / 2 - 3, 0, 6, h); g.fillRect(0, h * .38, w, 5); more?.(g, w, h) }
const screen = f => (g, w, h, R) => { fill(g, '#061016', 0, 0, w, h); f(g, w, h, R); g.fillStyle = 'rgba(0,0,0,.16)'; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1) }
const card = t => (g, w, h) => { fill(g, '#f3ead0', 0, 0, w, h); fill(g, '#c94f3d', 0, 18, w, 1.5); for (let y = 34; y < h; y += 14) fill(g, '#a9c2d4', 0, y, w, 1); say(g, t, 10, 32, 15, '#2b2b3a', { align: 'left', weight: 500, fam: MONO, lead: 1 }) }
const drawer = t => (g, w, h) => { fill(g, '#6f5a38', 0, 0, w, h); fill(g, '#8a7248', 3, 3, w - 6, h - 6); fill(g, '#efe6c8', 22, 9, w - 44, 15); say(g, t, w / 2, 17, 11, '#222', { fam: MONO }); disc(g, w / 2, 35, 5, '#d3b469'); disc(g, w / 2, 34, 3, '#f4dc99') }
const clock = (h0, m0, n = 12) => (g, w) => { const r = w / 2; disc(g, r, r, r, '#23272b'); disc(g, r, r, r * .9, '#f5f3ea'); for (let i = 1; i <= n; i++) { const a = i / n * 6.283 - 1.571; say(g, `${i}`, r + Math.cos(a) * r * .7, r + Math.sin(a) * r * .7, r * .24, '#222') } for (const [a, l, t] of [[h0 / n, .42, 5], [m0 / 60, .66, 3]]) line(g, [[r, r], [r + Math.sin(a * 6.283) * r * l, r - Math.cos(a * 6.283) * r * l]], '#1b1b1b', t); disc(g, r, r, 4, '#b52f24') }
const glas = (bg, cs) => (g, w, h, R) => { fill(g, bg, 0, 0, w, h); for (let y = 0; y < 28; y++) for (let x = 0; x < 12; x++) { const d = Math.hypot(x - 5.5, (y - 8) * .8), i = (Math.floor(d) + (R() > .8 ? 1 : 0)) % cs.length; g.globalAlpha = .45 + R() * .55; fill(g, cs[i], x * 8 + 1, y * 8 + 1, 6, 6) } g.globalAlpha = 1 }
const plan = (t, c) => (g, w, h) => { fill(g, '#15191d', 0, 0, w, h); disc(g, w / 2, h / 2, 42, c); say(g, t, w / 2, h / 2 + 3, 40, '#fff', { weight: 700 }) }
const chip = t => (g, w, h) => { fill(g, '#1a1b1d', 0, 0, w, h); disc(g, 22, h - 22, 9, '#111'); say(g, t, w / 2, h * .28, 24, '#a9aeb0', { weight: 500, fam: MONO, lead: 1.35 }) }

const DRAW = {
  // fields and woods round Tjusterby, nearly right
  panorama(g, w, h, R) { fade(g, 0, 0, w, h, '#ffb36b', '#ffd9a0', '#ffe9c4'); for (const [y, c, a] of [[92, '#8fa07a', 16], [112, '#6f8a55', 12], [136, '#c9a94e', 8], [160, '#a98d3a', 6]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x * 6.283 / w * 3 + y) * a + Math.sin(x * 6.283 / w * 7) * 3); g.lineTo(w, h); g.fill() } for (let i = 0; i < 150; i++) { const x = R() * w, y = 104 + R() * 10, s = 6 + R() * 12; g.fillStyle = '#3f5a3a'; g.beginPath(); g.moveTo(x - s * .4, y); g.lineTo(x, y - s * 1.6); g.lineTo(x + s * .4, y); g.fill() } for (let i = 0; i < 9; i++) { const x = i * w / 9 + 30; fill(g, '#9c3527', x, 116, 18, 11); fill(g, '#3a3330', x - 2, 111, 22, 6) } },
  logo(g, w, h) { fill(g, '#eef1f3', 0, 0, w, h); const c = ['#4285f4', '#ea4335', '#fbbc05', '#4285f4', '#34a853', '#ea4335']; [...'GOOGOL'].forEach((l, i) => say(g, l, 70 + i * 74, h / 2 + 4, 92, c[i], { weight: 700 })) },
  night(g, w, h, R) { fade(g, 0, 0, w, h, '#0a1024', '#1b2744', '#3c4660'); for (let i = 0; i < 90; i++) { g.globalAlpha = R(); fill(g, '#fff', R() * w, R() * h * .5, 1.4, 1.4) } g.globalAlpha = 1; disc(g, 390, 30, 13, '#e9ecd8'); g.fillStyle = '#080c14'; for (let x = 0; x < w; x += 9) { const s = 18 + R() * 34; g.beginPath(); g.moveTo(x - 9, h); g.lineTo(x, h - s); g.lineTo(x + 9, h); g.fill() } },
  karta(g, w, h, R) { fill(g, '#f7f8f5', 0, 0, w, h); say(g, 'DU ÄR HÄR', w / 2, 24, 22, '#d33'); g.strokeStyle = '#345'; for (let k = 0; k < 5; k++) for (let i = 0; i < 9; i++) { g.lineWidth = 2; g.strokeRect(20 + R() * 220, 46 + k * 52, 20 + R() * 50, 14 + R() * 26) } for (let i = 0; i < 14; i++) disc(g, 24 + R() * 270, 50 + R() * 250, 6, '#d33') },
  valkommen: sign('Välkommen, besökare 2', '#101418', '#dfe9f2', 26),
  door1: door('#2f6b4a', '#1c3a2a'), door2: door('#7a2f26', '#401712', (g, w) => { fill(g, '#f3d27a', w / 2 - 12, 30, 24, 40) }), door3: door('#c9a24a', '#5a4520', (g, w, h) => { disc(g, 14, h * .54, 4, '#d8b25a'); disc(g, w / 2, h * .54, 4, '#d8b25a') }),
  win1: win((g, w, h) => { fade(g, 6, 6, w - 12, h - 12, '#ffdf8f', '#ffb84d'); fill(g, 'rgba(160,60,40,.5)', 6, 6, 18, h - 12); fill(g, 'rgba(160,60,40,.5)', w - 24, 6, 18, h - 12) }),
  win2: win((g, w, h) => { fade(g, 6, 6, w - 12, h - 12, '#1d2b3a', '#40566a') }), win3: win((g, w, h) => { fade(g, 6, 6, w - 12, h - 12, '#ffdf8f', '#ff9f45') }, (g, w, h) => { fill(g, '#3d6b3a', 24, h - 34, 14, 22); fill(g, '#3d6b3a', 58, h - 34, 14, 22) }),
  liftpanel(g, w, h) { fade(g, 0, 0, w, h, '#c4c9cc', '#8e959a'); ['0', '−1', '−2', '−3', '−4', '−∞', '¿', '0'].forEach((t, i) => { const x = 28 + (i % 2) * 40, y = 34 + Math.floor(i / 2) * 44; disc(g, x, y, 15, '#e9edf0'); disc(g, x, y, 12, i === 5 ? '#ffd98a' : '#fafcfd'); say(g, t, x, y + 1, 13, '#223') }) },
  exit(g, w, h) { fill(g, '#0b8a48', 0, 0, w, h); say(g, 'UTGÅNG?', w / 2, h / 2 + 2, 30, '#eafff2') },
  code: screen((g, w, h, R) => { for (let y = 10; y < h; y += 10) { let x = 8 + Math.floor(R() * 4) * 10; while (x < w - 40 && R() > .2) { const l = 8 + R() * 34; fill(g, ['#5fd38a', '#7fb7ff', '#ffcf6b', '#c9d3da'][Math.floor(R() * 4)], x, y, l, 4); x += l + 6 } } }),
  graph: screen((g, w, h, R) => { for (let k = 0; k < 4; k++) { const P = []; let y = h * (.3 + k * .15); for (let x = 0; x < w; x += 6) P.push([x, y += (R() - .5) * 12]); line(g, P, ['#4fd1ff', '#ffb14f', '#7dff9a', '#ff6f91'][k], 2) } say(g, 'LAST 101 %', 60, 14, 13, '#cfe') }),
  cams: screen((g, w, h, R) => { for (let i = 0; i < 9; i++) { const x = i % 3 * 74 + 4, y = Math.floor(i / 3) * 46 + 4; fade(g, x, y, 68, 42, '#22303a', '#0c1318'); line(g, [[x, y + 42], [x + 28, y + 18], [x + 40, y + 18], [x + 68, y + 42]], '#5c7484', 1); say(g, i === 4 ? 'DU' : `K${1 + Math.floor(R() * 400)}`, x + 14, y + 8, 9, i === 4 ? '#ff6a5a' : '#9fc4d8') } }),
  gem: screen((g, w, h) => { disc(g, w / 2, h / 2 - 8, 36, '#123c4c'); disc(g, w / 2, h / 2 - 8, 27, '#2aa7c9'); disc(g, w / 2, h / 2 - 8, 13, '#e8fbff'); say(g, 'GEM-1 lyssnar', w / 2, h - 18, 16, '#9fe8ff') }),
  blue: (g, w, h) => { fill(g, '#1246b8', 0, 0, w, h); say(g, ':)', 34, 34, 44, '#fff'); say(g, 'Allt är som det ska.\nStäng inte av\nbyggnaden.', 16, 78, 17, '#fff', { align: 'left', weight: 500 }) },
  snow: (g, w, h, R) => { for (let y = 0; y < h; y += 3) for (let x = 0; x < w; x += 3) { const v = R() * 200 + 30 | 0; fill(g, `rgb(${v},${v},${v + 8})`, x, y, 3, 3) } },
  desk: (g, w, h) => { fade(g, 0, 0, w, h, '#77b7e8', '#cfe6c8'); g.fillStyle = '#6fa04c'; g.beginPath(); g.ellipse(80, h + 30, 190, 80, 0, 0, 7); g.fill(); fill(g, '#20303c', 0, h - 13, w, 13); for (let i = 0; i < 5; i++) fill(g, '#fff', 12, 12 + i * 22, 13, 13) },
  prompt: (g, w, h) => { fill(g, '#08130c', 0, 0, w, h); say(g, 'GEM-1 KLAR\n\nHEJ JOURNALIST\n\nFRÅGA MIG\nVAD SOM HELST\n> _', 18, 24, 17, '#6cff9a', { align: 'left', fam: MONO, lead: 1.25 }) },
  load: (g, w, h) => { fill(g, '#f4f5f6', 0, 0, w, h); say(g, 'LADDAR VÄRLDEN… 63 %', w / 2, 26, 21, '#333'); g.strokeStyle = '#555'; g.lineWidth = 2; g.strokeRect(20, 46, w - 40, 18); fill(g, '#4285f4', 23, 49, (w - 46) * .63, 12) },
  missing: (g, w) => { for (let i = 0; i < 64; i++) fill(g, (i + (i >> 3)) % 2 ? '#ff00dc' : '#090009', (i & 7) * w / 8, (i >> 3) * w / 8, w / 8, w / 8) },
  signal: (g, w, h) => { ['#c8c8c8', '#c8c800', '#00c8c8', '#00c800', '#c800c8', '#c80000', '#0000c8'].forEach((c, i) => fill(g, c, i * w / 7, 0, w / 7 + 1, h)); fill(g, '#000', 34, 50, w - 68, 44); say(g, 'INGEN HIMMEL', w / 2, 73, 24, '#fff') },
  photo: (g, w, h) => { fill(g, '#5c4426', 0, 0, w, h); fade(g, 5, 5, w - 10, h - 10, '#9fd0ef', '#8fb86a'); for (const [x, s, c] of [[30, 1, '#b33'], [48, 1.1, '#36c'], [66, .7, '#e9b93a']]) { fill(g, c, x - 7 * s, 40, 14 * s, 26); disc(g, x, 40 - 6 * s, 6 * s, '#e8bf9c') } },
  keys: (g, w, h) => { fill(g, '#24282c', 0, 0, w, h); for (let r = 0; r < 5; r++) for (let i = 0; i < 17; i++) fill(g, '#e4e7e8', 6 + i * 14.4, 6 + r * 16, 12, 13); fill(g, '#24282c', 60, 70, 112, 15); fill(g, '#e4e7e8', 62, 70, 106, 13) },
  phone: (g, w, h) => { fill(g, '#1b1e21', 0, 0, w, h); fill(g, '#9fd6a8', 10, 6, 44, 14); for (let i = 0; i < 12; i++) fill(g, '#dfe3e5', 11 + i % 3 * 15, 25 + Math.floor(i / 3) * 9, 12, 6) },
  bricks: (g, w, h, R) => { fill(g, '#b9b2a6', 0, 0, w, h); for (let y = 0; y < h; y += 13) for (let x = (y / 13 % 2) * -14; x < w; x += 29) fill(g, `hsl(${8 + R() * 10},45%,${32 + R() * 12}%)`, x + 1, y + 1, 26, 10) },
  poster1: (g, w, h) => { fade(g, 0, 0, w, h, '#3f8fd0', '#bfe3f2'); for (let i = 0; i < 6; i++) disc(g, 30 + i * 17, 84 + (i % 2) * 12, 24, '#fff'); say(g, 'MOLNET\nFINNS HÄR', w / 2, 146, 21, '#0b3350') },
  poster2: (g, w, h) => { fill(g, '#ffe9b8', 0, 0, w, h); disc(g, 52, 76, 30, '#ea4335'); disc(g, 92, 76, 30, '#4285f4'); g.globalAlpha = .7; disc(g, 72, 76, 17, '#34a853'); g.globalAlpha = 1; say(g, 'SAMARBETE\nmed dig själv', w / 2, 146, 18, '#352a17') },
  poster3: (g, w, h) => { fill(g, '#16202a', 0, 0, w, h); disc(g, w / 2, 84, 40, '#f5f3ea'); disc(g, w / 2, 84, 17, '#2aa7c9'); disc(g, w / 2, 84, 8, '#111'); say(g, 'VI SER VAD\nDU SÖKER', w / 2, 154, 19, '#f5f3ea') },
  painting: (g, w, h) => { fill(g, '#8a6a34', 0, 0, w, h); fade(g, 9, 9, w - 18, h - 18, '#d9c9a0', '#8d9a78'); fill(g, '#7a3a2c', 62, 50, 36, 28); g.fillStyle = '#42342c'; g.beginPath(); g.moveTo(56, 50); g.lineTo(80, 32); g.lineTo(104, 50); g.fill(); fill(g, '#f6d98a', 74, 60, 11, 18) },
  paper: (g, w, h, R) => { fill(g, '#fbfaf4', 0, 0, w, h); for (let y = 14; y < h - 10; y += 8) fill(g, '#878d92', 10, y, 40 + R() * 36, 2.4) },
  postit: (g, w, h) => { fill(g, '#ffe066', 0, 0, w, h); say(g, 'stäng\nINTE\nav', w / 2, 16, 15, '#443', { lead: 1.05 }) },
  bindrar: (g, w, h, R) => { for (let i = 0; i < 16; i++) { fill(g, ['#23415f', '#6b2c2a', '#2c5a40', '#40434a', '#8a6a2c'][Math.floor(R() * 5)], i * 16, 0, 15, h); fill(g, '#f1ece0', i * 16 + 3, 14, 9, 34); disc(g, i * 16 + 7.5, h - 18, 4, '#111') } },
  magazine: (g, w, h) => { fill(g, '#d94b6a', 0, 0, w, h); say(g, 'VÄNTA', w / 2, 16, 21, '#fff'); disc(g, w / 2, 60, 22, '#f5cfa8'); say(g, 'nr 4 294', w / 2, 96, 10, '#fff') },
  calendar: (g, w, h) => { fill(g, '#fff', 0, 0, w, h); fill(g, '#c33', 0, 0, w, 24); say(g, 'TORSDAG', w / 2, 13, 13, '#fff'); for (let i = 0; i < 28; i++) say(g, '14', 13 + i % 7 * 11.6, 38 + Math.floor(i / 7) * 18, 9, '#333') },
  tjusterby: (g, w, h) => { fill(g, '#fff', 0, 0, w, h); fill(g, '#1560b0', 5, 5, w - 10, h - 10); say(g, 'TJUSTREBY', w / 2, 32, 38, '#fff'); say(g, 'Tyyrstei', w / 2, 62, 18, '#fff') },
  korv: sign('KORV\nKORV 3,50\nKORVKORV', '#f7c52b', '#7a1f14', 27), buss: (g, w, h) => { fill(g, '#1560b0', 0, 0, w, h); say(g, 'BUSS', w / 2, 30, 28, '#fff'); fill(g, '#fff', 10, 54, w - 20, 96); say(g, '07.61\n07.61\n25.10\naldrig', w / 2, 70, 17, '#222') },
  butik: sign('MATAFFÄR & DÖRR', '#2b5a3c', '#fff3d0', 28), clock13: clock(6.5, 13, 13), clock: clock(3.2, 12), clockb: clock(9.8, 47), clockc: clock(0, 0), skola: sign('SKOLLA', '#e9e2c8', '#37302a', 32),
  kyrka: glas('#1b1420', ['#d9a62e', '#b8342a', '#3a6ea5', '#e6e3d9']), cow: (g, w, h, R) => { fill(g, '#f2eee6', 0, 0, w, h); for (let i = 0; i < 7; i++) { g.fillStyle = '#2a2320'; g.beginPath(); g.ellipse(R() * w, R() * h, 8 + R() * 12, 6 + R() * 8, R() * 3, 0, 7); g.fill() } },
  drawer: drawer('A–A'), drawer2: drawer('vad är'), drawer3: drawer('ont i'),
  card1: card('”varför hummar det\ni väggen”\n03.12 · 1 träff'), card2: card('”kan en byggnad\nminnas mig”\n03.13 · 1 träff'), card3: card('”tjusterby finns det”\n03.13 · 0 träffar'), card4: card('”hur stänger man av\nen dröm”\n03.14 · du'), arkiv: sign('ALLT DU HAR SÖKT', '#3a2c18', '#e8c983', 27),
  chip1: chip('GOOGOL\nGEM-1\n©1987 ?'), chip2: chip('TJUSTERBY\n68000\nSIDA UPP'), chip3: chip('MINNE\n(ditt)'), ohm: (g, w, h) => { fill(g, '#d8c49a', 0, 0, w, h); ['#7a4a1e', '#111', '#c33', '#c9a227'].forEach((c, i) => fill(g, c, 24 + i * 32, 0, 13, h)) },
  coin: (g, w) => { const r = w / 2; disc(g, r, r, r, '#b9a04a'); disc(g, r, r, r * .8, '#c9ccc8'); say(g, '1', r, r + 8, 110, '#8b9296'); say(g, 'EURO', r, r + 66, 20, '#8b9296') }, silk: (g, w, h) => { fill(g, '#14532f', 0, 0, w, h); say(g, 'R113 → TILL KYRKAN', w / 2, h / 2 + 2, 22, '#e8f2ea', { fam: MONO }) },
  glas1: glas('#050812', ['#ff4d5e', '#ffb347', '#ffe66d', '#7a1cff']), glas2: glas('#050812', ['#35c8ff', '#2a5bff', '#9ff3ff', '#5cffb0']), glas3: glas('#050812', ['#5cffb0', '#ffe66d', '#ff8f3f', '#35c8ff']),
  tavla: (g, w, h) => { fill(g, '#fafbfb', 0, 0, w, h); say(g, 'MÅL: mer', 60, 22, 20, '#1a4fb0'); say(g, 'mer → mer → mer', 128, 70, 24, '#c0392b'); say(g, 'dörren var här igår', 150, 134, 15, '#333', { weight: 400 }); line(g, [[20, 100], [70, 86], [120, 104], [230, 92]], '#1a7f3c', 3) },
  strax: sign('Strax\ntillbaka', '#fbf6e6', '#333', 24), ko: (g, w, h) => { fill(g, '#120404', 0, 0, w, h); say(g, '4294967295', w / 2, h / 2 + 4, 42, '#ff3a24', { fam: MONO, weight: 700 }) },
  varning: (g, w, h) => { fill(g, '#ffd21f', 0, 0, w, h); g.fillStyle = '#111'; g.beginPath(); g.moveTo(w / 2, 10); g.lineTo(w - 14, 78); g.lineTo(14, 78); g.fill(); say(g, '!', w / 2, 56, 40, '#ffd21f'); say(g, 'BLUNDA EJ', w / 2, 96, 17, '#111') },
  plan0: plan('0', '#4285f4'), plan1: plan('−1', '#fbbc05'), plan2: plan('−2', '#34a853'), plan3: plan('−3', '#ea4335'), plan4: plan('−4', '#8a4fd0'),
  gang13: sign('GÅNG 13', '#1c2024', '#ffcf6b', 28), trappa: (g, w, h) => { fill(g, '#0b6fb0', 0, 0, w, h); line(g, [[18, 92], [18, 74], [38, 74], [38, 56], [58, 56], [58, 38], [78, 38], [78, 20], [96, 20]], '#fff', 6); say(g, '↓↑', 82, 84, 28, '#fff') },
  urfunk: sign('UR\nFUNKTION', '#fff', '#c0392b', 20), led: (g, w, h, R) => { fill(g, '#04060a', 0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (R() > .45) disc(g, x * 8 + 4, y * 8 + 4, 2.6, ['#3cff8f', '#3cff8f', '#4fc3ff', '#ffb14f'][Math.floor(R() * 4)]) },
  // the front of a rack: its units, their vents, handles and labels
  rackfront: (g, w, h, R) => { fill(g, '#0e1012', 0, 0, w, h); for (let y = 6; y < h - 10;) { const u = R() > .6 ? 22 : 11; fade(g, 7, y, w - 14, u - 2, '#3b4147', '#22262a'); for (let x = 20; x < w - 30; x += 4) fill(g, '#0a0c0e', x, y + 3, 2, u - 8); fill(g, '#8d959b', 9, y + 2, 3, u - 6); fill(g, '#8d959b', w - 12, y + 2, 3, u - 6); fill(g, '#c9d0d4', w - 26, y + 3, 8, 3); y += u } },
  switchfront: (g, w, h) => { fill(g, '#2a3036', 0, 0, w, h); for (let r = 0; r < 2; r++) for (let i = 0; i < 20; i++) fill(g, '#090b0d', 8 + i * 9, 5 + r * 12, 7, 8) },
  besok: (g, w, h) => { fill(g, '#f7f1e0', 0, 0, w, h); say(g, 'BESÖK', w / 2, 14, 14, '#333'); for (let i = 0; i < 6; i++) { fill(g, '#9ab', 10, 38 + i * 13, w - 20, 1); say(g, 'Gupibladet', 14, 31 + i * 13, 11, '#223a8a', { align: 'left', weight: 400 }) } }, tvatt: sign('VI HAR\nALLTID ÖPPET\nFÖR DIG', '#0f3d2e', '#d7ffe9', 16),
}
export function* paintSheet(scale = 1, anisotropy = 4) {
  const cv = document.createElement('canvas'); cv.width = cv.height = SHEET * scale
  const g = cv.getContext('2d'); g.scale(scale, scale); g.fillStyle = '#888'; g.fillRect(0, 0, SHEET, SHEET)
  let n = 0
  for (const id of ART_IDS) {
    const r = artRect(id), draw = DRAW[id]
    if (!draw) throw new Error(`${id} isn't drawn`)
    g.save(); g.beginPath(); g.rect(r.x - 2, r.y - 2, r.w + 4, r.h + 4); g.clip(); g.translate(r.x, r.y); draw(g, r.w, r.h, dice(++n)); g.restore()
    if (n % 8 === 0) yield
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = anisotropy; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter
  return t
}
export const undrawn = () => ART_IDS.filter(id => !DRAW[id])

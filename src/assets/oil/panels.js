// The refinery's writing and glass: every sign painted into one picture, the control room's screens, gauges and mimic
// panels into another, and the panes.
import { NASTE_CSS } from '../../world/refineryplan.js'
import * as THREE from 'three/webgpu'
import { Fn, attribute, cameraPosition, float, max, mix, normalize, positionWorld, pow, sin, smoothstep, texture, uv, varying, vec3, vec4 } from 'three/tsl'
import { rng } from '../../world/geo.js'
import { paintSiteBoard } from '../../world/oil/oilboard.js'
import { COLOURS, PRODUCTS } from '../../world/oil/oilcrude.js'

export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
export const picture = cv => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
// faces: [{ x, y, z, w, h, a, lean, uv: [u0, v0, u1, v1], glow, room, on }]
// on: painted on what isn't flat: { cols: how far along (u) its corners are, at(u, v): how far out from the sign's own
// plane the surface is there }, u and v from its middle
export function faces(list) {
  const P = [], N = [], U = [], K = [], I = []
  for (const f of list) for (const back of f.double ? [0, 1] : [0]) {
    if (f.round) { // (a gauge's face: a disc, its picture's corners left out)
      const o = P.length / 3, c = Math.cos(f.a), s = Math.sin(f.a), n = 28
      for (let k = 0; k < n; k++) { const u = Math.cos(k / n * Math.PI * 2) / 2, v = Math.sin(k / n * Math.PI * 2) / 2; P.push(f.x + c * u * f.w, f.y + v * f.h, f.z - s * u * f.w); N.push(s, 0, c); U.push(f.uv[0] + (f.uv[2] - f.uv[0]) * (u + .5), f.uv[3] + (f.uv[1] - f.uv[3]) * (v + .5)); K.push(f.glow ?? 0, f.room ? 1 : 0); if (k > 1) I.push(o, o + k - 1, o + k) }
      continue
    }
    const a = f.a + back * Math.PI, c = Math.cos(a), s = Math.sin(a), l = f.lean ?? 0, uy = Math.cos(l), ub = Math.sin(l), o = P.length / 3, off = back ? .16 : 0
    const W = f.w / 2, cols = f.on ? [-W, ...f.on.cols.filter(u => Math.abs(u) < W - .01), W] : [-W, W]
    for (const x of cols) for (const y of [-f.h / 2, f.h / 2]) {
      const d = -y * ub + off + (f.on ? f.on.at(x, y) : 0), k = f.on ? (f.on.at(x - .2, y) - f.on.at(x + .2, y)) / .4 : 0, n = 1 / Math.hypot(1, k), t = (x + W) / f.w
      P.push(f.x + c * x + s * d, f.y + y * uy, f.z - s * x + c * d); N.push((s * uy + c * k) * n, ub * n, (c * uy - s * k) * n); U.push(f.uv[0] + (f.uv[2] - f.uv[0]) * t, y < 0 ? f.uv[3] : f.uv[1]); K.push(f.glow ?? 0, f.room ? 1 : 0)
    }
    for (let q = o; q < o + cols.length * 2 - 2; q += 2) I.push(q, q + 2, q + 3, q, q + 3, q + 1)
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2)); g.setAttribute('shine', new THREE.BufferAttribute(new Float32Array(K), 2)); g.setIndex(I)
  return g
}
function board(air, tex, { cut = false, live = false } = {}) {
  const m = air.material(); if (cut) m.alphaTest = .4
  m.colorNode = Fn(() => {
    const t = texture(tex, uv()), p = positionWorld, k = varying(attribute('shine', 'vec2')), n = normalize(varying(attribute('normal', 'vec3')))
    const beat = live ? float(1).add(sin(p.y.mul(90).sub(air.u.time.mul(7))).mul(.03)) : 1
    return vec4(air.veil(air.shade({ p, n, albedo: t.rgb, gloss: float(.3), room: k.y }).add(t.rgb.mul(air.day ? k.x.mul(k.y) : k.x).mul(1.5).mul(beat)), p), t.a)
  })()
  return m
}

// the placard on the arsenic, 1760 by 480 (the film's too, cinematics/nightfall/freight.js): a skull in a diamond, and the word
export function poison(g) {
  g.fillStyle = '#ffbf18'
  g.fillRect(0, 0, 1760, 480)
  g.fillStyle = g.strokeStyle = '#141719'
  g.lineWidth = 12
  g.strokeRect(21, 21, 1718, 438)
  g.font = 'bold 302px Rubik, sans-serif'
  g.fillText('ARSENIK', 422, 350, 1240)
  g.save()
  g.translate(246, 240)
  g.rotate(Math.PI / 4)
  g.fillStyle = '#fff5db'
  g.fillRect(-127, -127, 254, 254)
  g.strokeRect(-127, -127, 254, 254)
  g.restore()
  g.lineCap = 'round'
  g.lineWidth = 19
  for (const e of [-1, 1]) {
    g.beginPath()
    g.moveTo(246 + e * 71, 258)
    g.lineTo(246 - e * 71, 326)
    g.stroke()
  }
  g.beginPath()
  g.ellipse(246, 192, 69, 57, 0, 0, Math.PI * 2)
  g.fill()
  g.fillRect(212, 221, 68, 36)
  g.fillStyle = '#fff5db'
  for (const x of [219, 273]) {
    g.beginPath()
    g.arc(x, 202, 15, 0, Math.PI * 2)
    g.fill()
  }
}

// (signs that are drawn, by what their `art` says: [how, its width, its height])
const DRAWN = { poison: [poison, 1760, 480] }

export function buildSigns(air, signs) {
  const TALL = 3584, cv = canvas(2048, TALL), g = cv.getContext('2d'), list = []
  let x = 0, y = 0, row = 0
  // (signs that read and look alike share a place in the picture; laid in rows by height, so little is wasted)
  const seen = new Map(), size = s => { if (s.art) return 128; const n = s.text.split('\n').length; return s.h > 1 && n === 1 ? 128 : 58 * n }
  for (const s of [...signs].sort((a, b) => size(b) - size(a))) {
    const lines = s.text.split('\n'), h = size(s), w = Math.min(2040, Math.max(40, Math.round(h * s.w / s.h))), key = `${s.text}|${s.bg}|${s.fg}|${w}`, was = seen.get(key)
    if (was) { list.push({ ...s, uv: was }); continue }
    if (x + w > 2048) { x = 0; y += row + 2; row = 0 }
    if (y + h > TALL) { console.warn('oil signs: no room left for', s.text); break }
    const art = DRAWN[s.art]
    if (art) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.scale(w / art[1], h / art[2]); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; art[0](g); g.restore() } else if (s.bg) { g.fillStyle = s.bg; g.fillRect(x, y, w, h) }
    g.fillStyle = s.fg ?? '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'
    const lh = h / lines.length; let f = lh * .7; g.font = `700 ${f}px Rubik, "Arial Narrow", sans-serif`; const wide = Math.max(...lines.map(l => g.measureText(l).width)); if (wide > w * .92) { f *= w * .92 / wide; g.font = `700 ${f}px Rubik, "Arial Narrow", sans-serif` }
    if (!art) lines.forEach((l, i) => g.fillText(l, x + w / 2, y + lh * (i + .53)))
    list.push({ ...s, uv: [x / 2048, 1 - y / TALL, (x + w) / 2048, 1 - (y + h) / TALL] }); seen.set(key, list.at(-1).uv); x += w + 2; row = Math.max(row, h)
  }
  const tex = picture(cv), mesh = new THREE.Mesh(faces(list), board(air, tex, { cut: true })); mesh.matrixAutoUpdate = false
  return { mesh, dispose() { tex.dispose() } }
}

// ---------- the control room ----------
const LINE = ['#d8b52a', '#3f8f4f', '#b8443a', '#3a6fa8', '#6b7074']
// (a mimic panel: the plant drawn on it in coloured lines, with its vessels, valves, lamps and round and square gauges)
function mimic(g, w, h, r, n) {
  g.fillStyle = '#cfcbb8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a9a591'; g.lineWidth = 2; for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(w * k / 6, 0); g.lineTo(w * k / 6, h); g.stroke() }
  // the black row of warning tiles along the top
  g.fillStyle = '#1b1d1f'; g.fillRect(8, 8, w - 16, h * .17); for (let i = 0; i < 16; i++) for (let j = 0; j < 3; j++) { const a = r(); g.fillStyle = a < .05 ? '#ff4a2a' : a < .12 ? '#ffc23a' : a < .16 ? '#eef3f0' : '#34383a'; g.fillRect(12 + i * (w - 24) / 16, 12 + j * h * .052, (w - 24) / 16 - 3, h * .045) }
  const X = Array.from({ length: 6 }, (_, i) => w * (i + .5) / 6), Y = [.32, .46, .6, .74].map(v => v * h)
  for (let k = 0; k < 11; k++) { g.strokeStyle = LINE[(k + n) % 5]; g.lineWidth = k % 3 ? 4 : 7; let i = r() * 6 | 0, j = r() * 4 | 0; g.beginPath(); g.moveTo(X[i], Y[j]); for (let q = 0; q < 4; q++) { if (q % 2) j = r() * 4 | 0; else i = r() * 6 | 0; g.lineTo(X[i] + k * 3 - 14, Y[j] + k * 2 - 10) } g.stroke() }
  for (const x of X) for (const y of Y) { const a = r(); if (a < .2) { g.fillStyle = '#d8b52a'; g.strokeStyle = '#4b4524'; g.lineWidth = 3; g.beginPath(); g.roundRect(x - 13, y - 30, 26, 60, 13); g.fill(); g.stroke() } else if (a < .38) { g.fillStyle = '#e8e6da'; g.strokeStyle = '#3c4042'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 20, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x, y); const b = r.range(2.4, 7); g.lineTo(x + Math.cos(b) * 16, y + Math.sin(b) * 16); g.stroke() } else if (a < .7) { g.fillStyle = '#3c4042'; g.beginPath(); g.moveTo(x - 12, y - 8); g.lineTo(x + 12, y + 8); g.lineTo(x + 12, y - 8); g.lineTo(x - 12, y + 8); g.fill(); g.fillStyle = r() < .8 ? '#39e070' : '#ff4030'; g.beginPath(); g.arc(x, y - 16, 6, 0, 7); g.fill() } }
  if (n === 3) { const x = w / 2, y = h * .55, R = h * .29; g.fillStyle = '#24282a'; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) if (Math.hypot(i, j) < 8.2) { g.fillStyle = r() < .12 ? '#ffc23a' : r() < .85 ? '#e0402a' : '#5b2a24'; g.beginPath(); g.arc(x + i * R / 9, y + j * R / 9, R / 26, 0, 7); g.fill() } }
  for (let i = 0; i < 26; i++) { const x = 14 + i * (w - 28) / 26; g.fillStyle = '#2b2f31'; g.fillRect(x, h * .84, (w - 28) / 26 - 5, h * .13); g.fillStyle = '#efece0'; g.fillRect(x + 3, h * .85, (w - 28) / 26 - 11, h * .07); g.strokeStyle = '#c02a1a'; g.lineWidth = 2; g.beginPath(); const v = h * (.86 + r() * .05); g.moveTo(x + 3, v); g.lineTo(x + (w - 28) / 26 - 8, v); g.stroke() }
}
const PAINT = {
  mimic, gauges(g, w, h, r) { g.fillStyle = '#bdb9a6'; g.fillRect(0, 0, w, h); const n = 18; for (let i = 0; i < n; i++) { const x = 6 + i * (w - 12) / n, c = (w - 12) / n - 6; g.fillStyle = '#22262a'; g.fillRect(x, h * .08, c, h * .84); g.fillStyle = '#f2efe2'; g.fillRect(x + 3, h * .14, c - 6, h * .55); g.strokeStyle = '#1a1a1a'; g.lineWidth = 2; g.beginPath(); const a = r.range(-2.4, -.7); g.moveTo(x + c / 2, h * .66); g.lineTo(x + c / 2 + Math.cos(a) * c * .4, h * .66 + Math.sin(a) * h * .46); g.stroke(); g.fillStyle = r() < .8 ? '#39e070' : '#ffb52a'; g.fillRect(x + c * .35, h * .76, c * .3, h * .1) } },
  switches(g, w, h, r) { g.fillStyle = '#a9aca2'; g.fillRect(0, 0, w, h); for (let j = 0; j < 5; j++) for (let i = 0; i < 20; i++) { const x = w * (i + .5) / 20, y = h * (j + .5) / 5, a = r(); if (a < .15) continue; g.fillStyle = '#e8e5d8'; g.fillRect(x - 13, y - 22, 26, 8); g.fillStyle = a < .5 ? '#1f2325' : a < .7 ? '#8d2a20' : a < .85 ? '#2f7a3f' : '#d8d4c4'; g.beginPath(); g.arc(x, y + 3, 11, 0, 7); g.fill(); g.strokeStyle = '#f5f2e6'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y + 3); g.lineTo(x + r.range(-7, 7), y - 6); g.stroke(); if (r() < .4) { g.fillStyle = r() < .7 ? '#45ff80' : '#ff4a34'; g.beginPath(); g.arc(x + 17, y - 6, 4, 0, 7); g.fill() } } },
  trend(g, w, h, r) { g.fillStyle = '#0b1419'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1e3a40'; g.lineWidth = 1; for (let i = 1; i < 10; i++) { g.beginPath(); g.moveTo(w * i / 10, 0); g.lineTo(w * i / 10, h); g.moveTo(0, h * i / 10); g.lineTo(w, h * i / 10); g.stroke() } ['#39e0a0', '#ffc23a', '#4fb4ff', '#ff6a4a'].forEach((c, k) => { g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); let v = .2 + k * .18; for (let x = 0; x <= w; x += 6) { v += r.range(-.022, .022); g.lineTo(x, h * v) } g.stroke() }) },
  flow(g, w, h, r) { g.fillStyle = '#10181d'; g.fillRect(0, 0, w, h); for (let k = 0; k < 9; k++) { g.strokeStyle = ['#39b070', '#d8b52a', '#4f94c8'][k % 3]; g.lineWidth = 3; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let q = 0; q < 4; q++) { if (q % 2) y = r() * h; else x = r() * w; g.lineTo(x, y) } g.stroke() } for (let k = 0; k < 13; k++) { const x = r() * (w - 60), y = r() * (h - 50); g.fillStyle = '#2c4550'; g.strokeStyle = '#a9c4cc'; g.lineWidth = 2; g.beginPath(); g.roundRect(x, y, 24, 48, 10); g.fill(); g.stroke(); g.fillStyle = '#6fffb0'; g.font = '14px monospace'; g.fillText((r() * 400 | 0) + '°', x + 28, y + 20) } },
  alarm(g, w, h, r) { g.fillStyle = '#0d1012'; g.fillRect(0, 0, w, h); const T = ['PIAHH 4711 TRYCK HÖGT', 'TICA 223 UGN 2 VARM', 'FACKLA 1 TÄND', 'KAFFEKOKARE LÅG NIVÅ', 'LIA 88 CISTERN T-109', 'EAGLE S ANKARE: SAKNAS', 'ÄLG VID GRIND 3', 'PUMP P-12 VIBRERAR', 'SNIGELN 4 PÅ RÖRBRON', 'NATTSKIFT: VAKEN?']; T.forEach((t, i) => { g.fillStyle = i % 4 === 0 ? '#5a1510' : i % 4 === 1 ? '#54430c' : '#15262a'; g.fillRect(4, 4 + i * h / 10, w - 8, h / 10 - 4); g.fillStyle = '#f0f4ee'; g.font = `600 ${h / 15}px monospace`; g.fillText(`0${1 + i % 5}:${10 + (r() * 49 | 0)} ${t}`, 12, 4 + (i + .66) * h / 10) }) },
  text(g, w, h, r) { g.fillStyle = '#0a1210'; g.fillRect(0, 0, w, h); g.font = `${h / 20}px monospace`; for (let i = 0; i < 17; i++) { g.fillStyle = i ? '#4ce08a' : '#e8f4ea'; g.fillText(i ? `${'ABCDEF'[i % 6]}-${100 + i * 7}  ${(r() * 900 | 0) / 10} t/h  ${(r() * 400 | 0)} °C  ${r() < .9 ? 'OK' : '???'}` : 'NÄSTE SKÖLDVIK · SKIFTRAPPORT', 10, (i + 1.3) * h / 18) } },
  cam(g, w, h, r) { for (let k = 0; k < 4; k++) { const x = k % 2 * w / 2, y = (k >> 1) * h / 2, a = g.createLinearGradient(0, y, 0, y + h / 2); a.addColorStop(0, '#1a2426'); a.addColorStop(1, '#4a5a56'); g.fillStyle = a; g.fillRect(x + 2, y + 2, w / 2 - 4, h / 2 - 4); g.fillStyle = '#0d1415'; for (let q = 0; q < 6; q++) g.fillRect(x + 6 + r() * w * .42, y + h * .18 + r() * 40, 5 + r() * 16, h * .3 - r() * 30); g.fillStyle = '#eaffdc'; for (let q = 0; q < 12; q++) g.fillRect(x + r() * w * .48, y + r() * h * .4, 3, 3); g.font = `${h / 22}px monospace`; g.fillText(['GRIND 1', 'KAJ', 'FACKLA 2', 'PARKERING'][k], x + 8, y + h / 2 - 10) } },
}
// ----- the offices', the canteen's and the laboratory's -----
const fill = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h) }
const say = (g, t, x, y, px, c, { at = 'left', bold = 600 } = {}) => { g.fillStyle = c; g.font = `${bold} ${px}px Rubik, sans-serif`; g.textAlign = at; g.textBaseline = 'middle'; g.fillText(t, x, y); g.textAlign = 'left'; g.textBaseline = 'alphabetic' }
const pipes = (g, w, h, r, inks, n, lw) => { for (let k = 0; k < n; k++) { g.strokeStyle = inks[k % inks.length]; g.lineWidth = lw; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let q = 0; q < 5; q++) { if (q % 2) y = r() * h; else x = r() * w; g.lineTo(x, y) } g.stroke(); g.beginPath(); g.moveTo(x - 7, y - 5); g.lineTo(x + 7, y + 5); g.lineTo(x + 7, y - 5); g.lineTo(x - 7, y + 5); g.closePath(); g.stroke() } }
const drum = (g, x, y, w, h, c) => { g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.roundRect(x, y, w, h, w / 2); g.stroke(); for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(x, y + h * k / 6); g.lineTo(x + w, y + h * k / 6); g.stroke() } }
Object.assign(PAINT, {
  sheet(g, w, h, r) { fill(g, '#f4f6f4', 0, 0, w, h); fill(g, NASTE_CSS, 0, 0, w, h * .08); for (let j = 0; j < 15; j++) for (let i = 0; i < 8; i++) { const x = i * w / 8, y = h * (.1 + j * .06); g.strokeStyle = '#c4ccc6'; g.lineWidth = 1; g.strokeRect(x, y, w / 8, h * .06); if (!j || !i) fill(g, '#dfe7e1', x + 1, y + 1, w / 8 - 2, h * .06 - 2); else if (r() < .8) say(g, String(r() * 9000 | 0), x + w / 8 - 4, y + h * .032, h * .038, r() < .12 ? '#c02a1a' : '#2a3230', { at: 'right', bold: 400 }) } },
  mail(g, w, h, r) { fill(g, '#eef1f4', 0, 0, w, h); fill(g, '#24476b', 0, 0, w * .2, h); const T = ['Sv: Sv: Sv: Kaffet', 'Brandövning (skarp)', 'Vem tog min hjälm?', 'Älg på området IGEN', 'Bensinpriset upp', 'Bensinpriset ner', 'Mötet om mötet', 'Tårta i fikarummet', 'Tårtan är slut']; T.forEach((t, i) => { fill(g, i === 1 ? '#cfe0f2' : '#ffffff', w * .22, 6 + i * h * .11, w * .76, h * .1); say(g, t, w * .24, 6 + i * h * .11 + h * .05, h * .055, '#1d2833', { bold: r() < .5 ? 700 : 400 }) }) },
  cad(g, w, h, r) { fill(g, '#101a26', 0, 0, w, h); g.strokeStyle = '#1b2a3a'; g.lineWidth = 1; for (let k = 0; k < 24; k++) { g.beginPath(); g.moveTo(k * w / 24, 0); g.lineTo(k * w / 24, h); g.moveTo(0, k * h / 16); g.lineTo(w, k * h / 16); g.stroke() } drum(g, w * .2, h * .15, 34, h * .6, '#e8f0f4'); drum(g, w * .6, h * .3, 46, h * .45, '#e8f0f4'); pipes(g, w, h, r, ['#ffd23a', '#4fd0ff', '#ff6a5a', '#6fe08a'], 9, 2); fill(g, '#2a3442', 0, 0, w, h * .06) },
  cadwall(g, w, h, r) { fill(g, '#e9efe9', 0, 0, w, h); for (let k = 0; k < 7; k++) drum(g, w * (.06 + k * .13), h * (.2 + (k % 3) * .08), 26 + (k % 2) * 14, h * .45, '#24405a'); pipes(g, w, h * .92, r, ['#b8443a', '#24405a', '#2f7a46', '#c9952a'], 26, 2); g.strokeStyle = '#24405a'; g.lineWidth = 3; g.strokeRect(8, 8, w - 16, h - 16); fill(g, '#e9efe9', w * .74, h * .82, w * .24, h * .13); g.strokeRect(w * .74, h * .82, w * .24, h * .13); say(g, 'NÄSTE · RÖR 1–9 999', w * .75, h * .86, h * .04, '#24405a'); say(g, 'SKALA: UNGEFÄR', w * .75, h * .915, h * .035, '#24405a', { bold: 400 }) },
  plan(g, w, h, r, n) { fill(g, '#f7f8f6', 0, 0, w, h); const T = [['IDÉER', '1. Mer olja', '2. Mindre läckor?', '3. Se punkt 1'], ['PROJEKT TJUSTERBY', 'Rör till varje hem', 'Budget: ja', 'Risk: grannarna'], ['MÅL', 'Grönt 2035', '2045', '2055 (senast)']][n] ?? ['?']; T.forEach((t, i) => say(g, t, w * .05, h * (.14 + i * .2), h * (i ? .1 : .13), ['#1c4f9c', '#22262a', '#22262a', '#b8291f'][i % 4], { bold: i ? 500 : 700 })); g.strokeStyle = '#b8291f'; g.lineWidth = 4; g.beginPath(); for (let k = 0; k < 9; k++) g.lineTo(w * (.62 + k * .04), h * (.8 - k * .06 + (r() - .5) * .16)); g.stroke(); g.strokeStyle = '#22262a'; g.beginPath(); g.moveTo(w * .6, h * .12); g.lineTo(w * .6, h * .86); g.lineTo(w * .97, h * .86); g.stroke() },
  poster(g, w, h, r, n) { const [sky, land, ink] = [['#e8b04a', '#1f4b3a', '#fff6de'], ['#7db7c9', '#24405a', '#ffffff'], ['#d9583b', '#3a1f24', '#ffe9c8'], ['#cfd8c8', '#2f5a3a', '#1d3324']][n % 4]; fill(g, sky, 0, 0, w, h); g.fillStyle = ink; g.beginPath(); g.arc(w * .68, h * .3, w * .14, 0, 7); g.fill(); fill(g, land, 0, h * .66, w, h * .34); for (let k = 0; k < 9; k++) { const x = w * (.06 + k * .1), t = h * (.12 + r() * .3); fill(g, land, x, h * .67 - t, w * (.03 + r() * .03), t) } ;['SKÖLDVIK 1965', 'SÄKERHETEN FÖRST', 'OLJA ÄR LIVET', 'VÅR SKÄRGÅRD'].slice(n % 4, n % 4 + 1).forEach(t => say(g, t, w / 2, h * .78, w * .085, ink, { at: 'center', bold: 700 })); say(g, ['Framtiden rinner till', 'Sedan i tisdags', 'och livet är kort', 'Näste sponsrar fiskmåsen'][n % 4], w / 2, h * .87, w * .05, ink, { at: 'center', bold: 400 }) },
  slides(g, w, h, r, n) {
    fill(g, n === 2 ? '#0f2546' : '#ffffff', 0, 0, w, h); const c = n === 2 ? '#ffffff' : '#1a2a44'; fill(g, NASTE_CSS, 0, h * .93, w, h * .07)
    if (n === 2) { say(g, 'VÄLKOMMEN TILL', w / 2, h * .2, h * .07, '#a9c8ef', { at: 'center' }); say(g, 'ÅRSSTÄMMAN', w / 2, h * .36, h * .17, c, { at: 'center', bold: 800 }); say(g, 'Oljan tar aldrig slut', w / 2, h * .54, h * .06, c, { at: 'center', bold: 400 }); g.fillStyle = '#e8b04a'; g.beginPath(); g.moveTo(w / 2, h * .62); g.quadraticCurveTo(w / 2 + h * .13, h * .8, w / 2, h * .86); g.quadraticCurveTo(w / 2 - h * .13, h * .8, w / 2, h * .62); g.fill(); return }
    say(g, n ? 'RESULTAT PER FAT' : 'STRATEGI 2035', w * .06, h * .12, h * .1, c, { bold: 800 }); if (n) for (let k = 0; k < 8; k++) { const t = h * (.12 + k * .06 + r() * .05); fill(g, k === 7 ? '#e8b04a' : NASTE_CSS, w * (.08 + k * .11), h * .85 - t, w * .075, t) } else ['Sälj mer', 'Läck mindre', 'Måla cisternerna blå'].forEach((t, i) => { g.fillStyle = NASTE_CSS; g.beginPath(); g.arc(w * .1, h * (.34 + i * .18), h * .03, 0, 7); g.fill(); say(g, t, w * .15, h * (.34 + i * .18), h * .085, c, { bold: 500 }) })
  },
  menu(g, w, h) { fill(g, '#20262a', 0, 0, w, h); say(g, 'DAGENS', w * .03, h * .2, h * .2, '#ffc23a', { bold: 800 }); ['Raffinerad ärtsoppa   95', 'Tung köttgryta   98', 'Lättflyktig sallad   E10'].forEach((t, i) => say(g, t, w * .3, h * (.2 + i * .28), h * .17, '#f4f1e6', { bold: 500 })) },
  spec(g, w, h, r) { fill(g, '#08121a', 0, 0, w, h); g.strokeStyle = '#4fe0b0'; g.lineWidth = 3; g.beginPath(); const P = Array.from({ length: 7 }, () => [r() * w, r() * .7 + .1, r.range(3, 9)]); for (let x = 0; x < w; x += 2) { let v = .04; for (const [c, t, s] of P) v += t * Math.exp(-(((x - c) / s) ** 2)); g.lineTo(x, h * (.92 - Math.min(.85, v))) } g.stroke(); say(g, 'OKTAN 95,3', w * .04, h * .09, h * .08, '#d8f0e8') },
  micro(g, w, h, r) { fill(g, '#050807', 0, 0, w, h); g.fillStyle = '#c9dfae'; g.beginPath(); g.arc(w / 2, h / 2, h * .47, 0, 7); g.fill(); g.save(); g.clip(); for (let k = 0; k < 40; k++) { g.strokeStyle = r() < .5 ? '#3f7a3a' : '#8a6a2a'; g.fillStyle = 'rgba(80,140,60,.45)'; g.lineWidth = 2; g.beginPath(); g.ellipse(w * (.2 + r() * .6), r() * h, r.range(5, 22), r.range(4, 10), r() * 3, 0, 7); g.fill(); g.stroke() } g.restore() },
  periodic(g, w, h, r) { fill(g, '#f3f1e8', 0, 0, w, h); say(g, 'PERIODISKA SYSTEMET', w / 2, h * .07, h * .07, '#22262a', { at: 'center', bold: 700 }); const T = ['Ol', 'Gu', 'Kr', '€', 'Ns', 'By', 'H', 'C', 'S', 'Bz', 'Tj', 'Di']; for (let j = 0; j < 7; j++) for (let i = 0; i < 18; i++) { if (!j && i && i < 17 || j < 3 && i > 1 && i < 12) continue; const x = w * (.03 + i * .0525), y = h * (.14 + j * .115); fill(g, ['#e8b04a', '#8ec07c', '#7db7c9', '#d9583b', '#c9a2d8'][(i / 4 + j / 3 | 0) % 5], x, y, w * .049, h * .105); say(g, T[r() * 12 | 0], x + w * .024, y + h * .055, h * .05, '#22262a', { at: 'center' }) } },
})
// ----- what lies on the desks and hangs on the walls -----
const ART = [['#e9dcc0', '#c4673a', '#24405a', '#e2b04a'], ['#dfe6e4', '#5f8f86', '#1f3f46', '#e8c9a0'], ['#22303a', '#d9a441', '#8f3b2c', '#e8e2d2'], ['#f0ebe0', '#1f5a3c', '#a8b88a', '#24282c'], ['#c9d8e2', '#2f5a86', '#f3f1ea', '#d9702a'], ['#f2e6da', '#8a3f4a', '#d8a08a', '#33434a']]
Object.assign(PAINT, {
  keys(g, w, h) { fill(g, '#1b1e21', 0, 0, w, h); const c = w / 21, r = h / 6; for (let j = 0; j < 6; j++) for (let i = 0; i < 21; i++) { if (i === 15 || i === 16 && j > 1 || j === 5 && i > 3 && i < 10) continue; fill(g, i === 0 && !j ? '#9c3527' : (i + j) % 9 === 8 ? '#3f464c' : '#30353a', i * c + 1, j * r + 1.2, c - 2, r - 2.4); fill(g, '#aab2b6', i * c + c * .38, j * r + r * .36, c * .2, r * .2) } fill(g, '#30353a', 4 * c + 1, 5 * r + 1.2, 6 * c - 2, r - 2.4) },
  page(g, w, h, r, n) { fill(g, '#fbfaf5', 0, 0, w, h); fill(g, NASTE_CSS, w * .08, h * .05, w * .22, h * .035); fill(g, '#2a2f33', w * .08, h * .12, w * .6, h * .022); for (let k = 0; k < 22; k++) if (n !== 1 || k < 8 || k > 16) fill(g, '#9aa0a2', w * .08, h * (.18 + k * .034), w * (k % 6 === 5 ? .4 : .7 + r() * .14), h * .009); if (n === 1) for (let k = 0; k < 6; k++) { const t = r() * h * .2 + h * .04; fill(g, ['#1f7a46', '#e2b526', '#2f69a3'][k % 3], w * (.12 + k * .13), h * .72 - t, w * .09, t) } if (n === 2) { g.strokeStyle = '#1c4f9c'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(w * .55, h * .93); g.bezierCurveTo(w * .6, h * .84, w * .66, h * .98, w * .72, h * .88); g.bezierCurveTo(w * .76, h * .84, w * .78, h * .95, w * .9, h * .9); g.stroke(); g.strokeStyle = '#8a5a2a55'; g.lineWidth = 7; g.beginPath(); g.arc(w * .75, h * .2, w * .16, 0, 7); g.stroke() } },
  photo(g, w, h, r, n) { fill(g, n ? '#8fb8c8' : '#e8c48a', 0, 0, w, h); fill(g, n ? '#2f6a4a' : '#3a6f8a', 0, h * .62, w, h * .38); for (const [x, c, k] of n ? [[.5, '#a8743f', 1]] : [[.32, '#24405a', 1.1], [.56, '#b8443a', 1], [.75, '#e2b526', .66]]) { g.fillStyle = c; g.beginPath(); g.ellipse(w * x, h * .95, w * .14 * k, h * .34 * k, 0, 0, 7); g.fill(); g.fillStyle = n ? '#a8743f' : '#e8b48e'; g.beginPath(); g.arc(w * x, h * (.95 - .42 * k), w * .09 * k, 0, 7); g.fill() } },
  clock(g, w, h) { fill(g, '#f6f4ec', 0, 0, w, h); const c = w / 2, R = w * .46; g.strokeStyle = '#22262a'; for (let k = 0; k < 60; k++) { const a = k * Math.PI / 30, l = k % 5 ? .94 : .82; g.lineWidth = k % 5 ? 2 : 7; g.beginPath(); g.moveTo(c + Math.cos(a) * R * l, c + Math.sin(a) * R * l); g.lineTo(c + Math.cos(a) * R, c + Math.sin(a) * R); g.stroke() } for (const [a, l, t, col] of [[Math.PI * 2 * 3.2 / 12, .55, 12, '#22262a'], [Math.PI * 2 * 12 / 60, .8, 8, '#22262a'], [Math.PI * 1.4, .86, 3, '#b8291f']]) { g.strokeStyle = col; g.lineWidth = t; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.sin(a) * R * l, c - Math.cos(a) * R * l); g.stroke() } g.fillStyle = '#b8291f'; g.beginPath(); g.arc(c, c, 9, 0, 7); g.fill() },
  exit(g, w, h) { fill(g, '#0a7a3c', 0, 0, w, h); g.strokeStyle = g.fillStyle = '#f2fff6'; g.lineWidth = h * .11; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.arc(w * .33, h * .2, h * .09, 0, 7); g.fill(); g.beginPath(); g.moveTo(w * .3, h * .36); g.lineTo(w * .26, h * .6); g.lineTo(w * .34, h * .72); g.lineTo(w * .3, h * .9); g.moveTo(w * .26, h * .6); g.lineTo(w * .19, h * .76); g.lineTo(w * .1, h * .76); g.moveTo(w * .3, h * .38); g.lineTo(w * .39, h * .5); g.moveTo(w * .3, h * .38); g.lineTo(w * .19, h * .48); g.stroke(); g.lineWidth = h * .06; g.strokeRect(w * .47, h * .12, w * .16, h * .78); g.beginPath(); g.moveTo(w * .72, h * .5); g.lineTo(w * .92, h * .5); g.moveTo(w * .84, h * .3); g.lineTo(w * .93, h * .5); g.lineTo(w * .84, h * .7); g.stroke(); g.lineCap = g.lineJoin = 'butt' },
  evac(g, w, h) { fill(g, '#ffffff', 0, 0, w, h); fill(g, '#0a7a3c', 0, 0, w, h * .13); say(g, 'UTRYMNING', w / 2, h * .07, h * .08, '#fff', { at: 'center', bold: 800 }); g.strokeStyle = '#22262a'; g.lineWidth = 4; g.strokeRect(w * .1, h * .2, w * .8, h * .42); g.lineWidth = 2; for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(w * (.1 + k * .16), h * .2); g.lineTo(w * (.1 + k * .16), h * .36); g.moveTo(w * (.1 + k * .16), h * .62); g.lineTo(w * (.1 + k * .16), h * .46); g.stroke() } g.strokeStyle = '#0a9a4c'; g.lineWidth = 6; g.beginPath(); g.moveTo(w * .25, h * .41); g.lineTo(w * .93, h * .41); g.stroke(); g.fillStyle = '#b8291f'; g.beginPath(); g.arc(w * .25, h * .41, 9, 0, 7); g.fill(); ['1. Behåll lugnet', '2. Lämna kaffet', '3. Spring INTE mot facklan'].forEach((t, k) => say(g, t, w * .1, h * (.7 + k * .1), h * .05, '#22262a')) },
  coffee(g, w, h) { fill(g, '#101416', 0, 0, w, h); ['KAFFE', 'KAFFE SVART', 'KAFFE TJOCK', 'E85-LATTE', 'TE (UTGÅTT)', 'SKÖLJ'].forEach((t, k) => { const x = w * (.03 + (k % 2) * .485), y = h * (.06 + (k >> 1) * .31); fill(g, k === 5 ? '#24405a' : '#3a2a1e', x, y, w * .455, h * .27); say(g, t, x + w * .2275, y + h * .14, h * .11, '#ffe2b0', { at: 'center' }) }) },
  vending(g, w, h, r, n) { fill(g, n ? '#12283a' : '#5a1510', 0, 0, w, h); say(g, n ? 'NÄSTE KYLA' : 'NATTMAT', w * .4, h * .05, h * .05, '#fff', { at: 'center', bold: 800 }); fill(g, '#eaf2f2', w * .05, h * .1, w * .7, h * .7); for (let j = 0; j < 6; j++) { const y = h * (.1 + (j + 1) * .1165); fill(g, '#8b9296', w * .05, y - 5, w * .7, 5); for (let i = 0; i < 6; i++) { if (r() < .14) continue; const x = w * (.075 + i * .112), c = ['#b8291f', '#e2b526', '#1f7a46', '#2f69a3', '#d9702a', '#22262a'][(j * 2 + (i >> 1)) % 6], t = h * (n ? .085 : .07); g.fillStyle = c; g.beginPath(); g.roundRect(x, y - 5 - t, w * .085, t, n ? 5 : 2); g.fill(); fill(g, '#ffffffaa', x + 3, y - t * .75, w * .085 - 6, t * .22) } } fill(g, '#15181b', w * .8, h * .22, w * .15, h * .08); say(g, 'TOMT?', w * .875, h * .26, h * .022, '#4ce08a', { at: 'center' }); for (let k = 0; k < 12; k++) fill(g, '#c9ced0', w * (.805 + k % 3 * .05), h * (.33 + (k / 3 | 0) * .035), w * .04, h * .025); fill(g, '#0c0e10', w * .1, h * .85, w * .6, h * .1) },
  aquarium(g, w, h, r) { const a = g.createLinearGradient(0, 0, 0, h); a.addColorStop(0, '#5fb8c4'); a.addColorStop(1, '#123f52'); g.fillStyle = a; g.fillRect(0, 0, w, h); for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(20,${70 + r() * 60 | 0},50,.6)`; const x = r() * w; g.beginPath(); g.moveTo(x - 6, h); g.quadraticCurveTo(x + r.range(-20, 20), h * .6, x + r.range(-14, 14), h * r.range(.15, .6)); g.quadraticCurveTo(x + 10, h * .7, x + 7, h); g.fill() } for (let k = 0; k < 30; k++) { g.strokeStyle = '#dff6fa88'; g.beginPath(); g.arc(w * .82 + r.range(-12, 12), r() * h, r.range(1, 4), 0, 7); g.stroke() } },
  cork(g, w, h, r) { fill(g, '#b98a58', 0, 0, w, h); for (let k = 0; k < 900; k++) fill(g, r() < .5 ? '#a3743f' : '#cda06c', r() * w, r() * h, 2, 2); const T = ['BYTES: SKIFT', 'BORTTAPPAD: HJÄLM', 'INNEBANDY TIS', 'SÄLJES: BÅT', 'KATT BORTA', 'FIKALISTA', 'LUNCHLOTTERI', 'KÖR INTE PÅ ÄLGEN']; T.forEach((t, k) => { g.save(); g.translate(w * (.14 + (k % 4) * .24), h * (.27 + (k >> 2) * .46)); g.rotate(r.range(-.09, .09)); fill(g, ['#fff7d0', '#ffffff', '#cfe6d6', '#f6d2c4'][k * 3 % 4], -w * .1, -h * .18, w * .2, h * .36); say(g, t, 0, -h * .1, Math.min(h * .055, w * .33 / t.length), '#22262a', { at: 'center', bold: 700 }); for (let i = 0; i < 4; i++) fill(g, '#9aa0a2', -w * .08, h * (-.03 + i * .045), w * (.1 + r() * .06), 2); g.fillStyle = ['#b8291f', '#2f69a3'][k % 2]; g.beginPath(); g.arc(0, -h * .16, 5, 0, 7); g.fill(); g.restore() }) },
  art(g, w, h, r, n) {
    const [c0, c1, c2, c3] = ART[n % 6]; fill(g, c0, 0, 0, w, h)
    if (n % 3 === 0) { for (let k = 0; k < 5; k++) { g.fillStyle = [c1, c2, c3][k % 3]; g.globalAlpha = .88; g.beginPath(); g.arc(w * r.range(.2, .8), h * r.range(.25, .75), Math.min(w, h) * r.range(.12, .3), 0, 7); g.fill() } g.globalAlpha = 1; g.strokeStyle = c2; g.lineWidth = 5; g.beginPath(); g.moveTo(0, h * .7); g.bezierCurveTo(w * .3, h * .3, w * .6, h, w, h * .4); g.stroke() }
    else if (n % 3 === 1) { for (let k = 0; k < 5; k++) { g.fillStyle = [c1, c2, c1, c2, c3][k]; g.globalAlpha = .5 + k * .1; g.beginPath(); g.moveTo(0, h); const b = h * (.38 + k * .13); g.lineTo(0, b); for (let x = 0; x <= w; x += w / 9) g.lineTo(x, b - Math.sin(x / w * (5 + k * 2) + k * 2) * h * .06 - r() * h * .03); g.lineTo(w, h); g.fill() } g.globalAlpha = 1; g.fillStyle = c3; g.beginPath(); g.arc(w * .7, h * .2, Math.min(w, h) * .09, 0, 7); g.fill() }
    else for (let k = 0; k < 16; k++) { g.fillStyle = [c1, c2, c3, c0][r() * 4 | 0]; const x = (k % 4) * w / 4, y = (k >> 2) * h / 4; g.fillRect(x + 4, y + 4, w / 4 - 8, h / 4 - 8); g.fillStyle = [c1, c2, c3][r() * 3 | 0]; g.beginPath(); g.moveTo(x + 4, y + 4); if (r() < .5) g.arc(x + 4, y + 4, Math.min(w, h) / 4 - 8, 0, Math.PI / 2); else { g.lineTo(x + w / 4 - 4, y + 4); g.lineTo(x + 4, y + h / 4 - 4) } g.fill() }
  },
  sitemap: (g, w, h, r, n, one) => paintSiteBoard(g, w, h, one),
  rack(g, w, h, r) { fill(g, '#101315', 0, 0, w, h); for (let j = 0; j < 24; j++) { const y = j * h / 24; if (r() < .12) continue; fill(g, r() < .5 ? '#1d2225' : '#262c30', 4, y + 1, w - 8, h / 24 - 2); if (r() < .5) for (let i = 0; i < 12; i++) fill(g, '#0b0d0e', w * (.08 + i * .05), y + 4, w * .035, h / 24 - 8); for (let i = 0; i < 6; i++) if (r() < .75) fill(g, ['#38ff6a', '#38ff6a', '#ffc23a', '#9fd8ff', '#ff3018'][r() * 5 | 0], w * (.74 + i * .035), y + h / 60, 4, 4) } },
  schedule(g, w, h, r) { fill(g, '#fbfaf5', 0, 0, w, h); say(g, 'SKIFTSCHEMA', w * .04, h * .08, h * .08, '#1f4b7a', { bold: 800 }); for (let j = 0; j < 6; j++) for (let i = 0; i < 14; i++) fill(g, ['#1f7a46', '#2f69a3', '#e2b526', '#e6e6e0', '#e6e6e0'][(i + j * 2 + (r() < .1 ? 1 : 0)) % 5], w * (.16 + i * .058), h * (.2 + j * .125), w * .052, h * .105); 'ABCDEF'.split('').forEach((t, j) => say(g, `Skift ${t}`, w * .03, h * (.255 + j * .125), h * .06, '#22262a')) },
})
// ----- the distillation unit's (world/oil/oilcrude.js) -----
const INK = Object.fromEntries(Object.entries(COLOURS).map(([k, c]) => [k, `#${c.toString(16).padStart(6, '0')}`]))
Object.assign(PAINT, {
  // (one gauge's face; n: which of them, and how far its needle is out)
  dial(g, w, h, r, n) {
    const c = w / 2, at = v => Math.PI * (.75 + v * 1.5); fill(g, '#f6f3e8', 0, 0, w, h); g.lineWidth = w * .05; g.strokeStyle = '#c02a1a'; g.beginPath(); g.arc(c, c, w * .4, at(.82), at(1)); g.stroke(); g.strokeStyle = '#22262a'
    const hot = n < 4 || n === 7, top = hot ? 500 : [40, 16, 10][n - 4]
    for (let k = 0; k <= 50; k++) { const a = at(k / 50), l = k % 10 ? k % 5 ? .385 : .365 : .35; g.lineWidth = k % 10 ? 1.2 : 3.5; g.beginPath(); g.moveTo(c + Math.cos(a) * w * l, c + Math.sin(a) * w * l); g.lineTo(c + Math.cos(a) * w * .42, c + Math.sin(a) * w * .42); g.stroke() }
    for (let k = 0; k <= 5; k++) { const a = at(k / 5), t = k / 5 * top; say(g, String(t).replace('.', ','), c + Math.cos(a) * w * .27, c + Math.sin(a) * w * .27, h * .065, '#22262a', { at: 'center' }) }
    say(g, hot ? '°C' : 'bar', c, h * .7, h * .09, '#22262a', { at: 'center' }); say(g, 'NÄSTE', c, h * .36, h * .045, '#1f4b7a', { at: 'center' }); const a = at([PRODUCTS[0].t / 500, PRODUCTS[1].t / 500, PRODUCTS[2].t / 500, PRODUCTS[3].t / 500, .5, .62, .37, .3][n] ?? .5); g.lineWidth = w * .022; g.beginPath(); g.moveTo(c - Math.cos(a) * w * .1, c - Math.sin(a) * w * .1); g.lineTo(c + Math.cos(a) * w * .36, c + Math.sin(a) * w * .36); g.stroke(); g.fillStyle = '#22262a'; g.beginPath(); g.arc(c, c, w * .055, 0, 7); g.fill()
  },
  // the whole unit on one board, the oil's way through it from the left
  crude(g, w, h) {
    fill(g, '#f3ecd8', 0, 0, w, h); fill(g, NASTE_CSS, 0, 0, w, h * .13); say(g, 'SÅ BLIR RÅOLJA BENSIN', w * .025, h * .07, h * .085, '#ffffff', { bold: 800 }); say(g, 'koka · låt stiga · fånga', w * .975, h * .07, h * .05, '#dfeaf8', { at: 'right', bold: 500 })
    const X = v => v * w, Y = v => v * h, way = (c, l, ...p) => { g.lineJoin = 'round'; for (const [col, wide] of [['#22262a', l + 4], [c, l]]) { g.strokeStyle = col; g.lineWidth = wide; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); g.stroke() } }, body = (c, x, y, a, b, r = 6) => { g.fillStyle = c; g.strokeStyle = '#22262a'; g.lineWidth = 3; g.beginPath(); g.roundRect(X(x), Y(y), X(a), Y(b), r); g.fill(); g.stroke() }
    way(INK.crude, 9, [.08, .78], [.3, .78], [.3, .7], [.36, .7]); way('#e0561c', 9, [.4, .66], [.54, .66])
    body('#d8dcda', .03, .56, .1, .28); fill(g, INK.crude, X(.034), Y(.66), X(.092), Y(.17)); body('#ffffff', .165, .68, .1, .17, 20); fill(g, INK.water, X(.185), Y(.79), X(.06), Y(.05)); way(INK.water, 6, [.215, .85], [.215, .93])
    body('#8b9296', .335, .5, .085, .34); body('#5b5f62', .366, .28, .022, .22, 2); fill(g, '#3a1a10', X(.345), Y(.62), X(.065), Y(.16)); for (const [x, k] of [[.358, .8], [.378, 1], [.398, .75]]) for (const [c, q] of [['#f0641e', 1], ['#ffd23a', .55]]) { g.fillStyle = c; g.beginPath(); g.moveTo(X(x), Y(.78 - .15 * k * q)); g.quadraticCurveTo(X(x + .016 * q), Y(.72), X(x + .009 * q), Y(.78)); g.lineTo(X(x - .009 * q), Y(.78)); g.quadraticCurveTo(X(x - .016 * q), Y(.72), X(x), Y(.78 - .15 * k * q)); g.fill() }
    // the column, a floor for each product, and what comes out of it
    way(INK.gas, 7, [.59, .24], [.59, .19], [.7, .19]); say(g, 'GAS', X(.715), Y(.19), h * .055, '#22262a', { bold: 700 }); body('#d8dcda', .54, .22, .1, .66, 26)
    PRODUCTS.forEach((q, k) => { const y = .27 + k * .145; fill(g, INK[q.id], X(.545), Y(y), X(.09), Y(.12)); say(g, `${q.t}°`, X(.59), Y(y + .06), h * .055, q.fg, { at: 'center', bold: 700 }); way(INK[q.id], 8, [.64, y + .06], [.7, y + .06]); say(g, q.name, X(.715), Y(y + .062), h * .065, '#22262a', { bold: 800 }); say(g, ['till bilen', 'till planet', 'till långtradaren', 'för tung, så den delas'][k], X(.715), Y(y + .112), h * .04, '#5b5f62', { bold: 500 }) })
    way(INK.heavy, 8, [.7, .775], [.7, .9], [.76, .9]); body('#efe6cc', .76, .855, .035, .11, 12); way(INK.petrol, 6, [.795, .91], [.83, .91]); say(g, 'KRACKER', X(.84), Y(.913), h * .055, '#22262a', { bold: 700 })
    ;[['1 RÅOLJA', .1], ['2 TVÄTT', .215], ['4 UGN', .378], ['5 KOLONN', .59]].forEach(([t, x]) => say(g, t, X(x), Y(x === .215 ? .62 : .94), h * .055, '#22262a', { at: 'center', bold: 700 }))
    g.fillStyle = '#c02a1a'; g.beginPath(); g.arc(X(.47), Y(.82), h * .022, 0, 7); g.fill(); say(g, 'DU ÄR HÄR', X(.47), Y(.88), h * .044, '#c02a1a', { at: 'center', bold: 700 })
  },
})
// (what hangs in the open air has no room's light on it)
const outdoors = k => /^(dial|crude)/.test(k)
export function buildScreens(air, screens) {
  const kinds = [...new Set(screens.map(s => s.kind))], wide = k => /mimic|gauges|switches|cadwall|slides|sitemap|crude/.test(k), small = k => /^(dial|keys|page|photo|exit|coffee|clock|evac)/.test(k), paper = k => /mimic|gauges|switches|poster|plan|periodic|keys|page|photo|clock|evac|cork|art|sitemap|schedule|dial|crude/.test(k), W = 2752, at = new Map(), spots = []
  let x = 0, y = 0, row = 0
  const size = k => { const one = screens.find(s => s.kind === k), w = k.startsWith('sitemap') ? 914 : wide(k) ? 680 : small(k) ? 220 : 400; return [w, Math.round(Math.min(/^(vending|sitemap)/.test(k) ? 720 : 480, w * one.h / one.w))] }
  for (const [k, w, h] of kinds.map(k => [k, ...size(k)]).sort((a, b) => b[2] - a[2])) {
    const n = +(k.match(/\d+$/)?.[0] ?? 0), r = rng(k.charCodeAt(0) * 31 + n * 17 + k.length)
    if (x + w > W) { x = 0; y += row + 4; row = 0 }
    spots.push({ k, x, y, w, h, n, r }); x += w + 4; row = Math.max(row, h)
  }
  const H = Math.max(4, y + row), cv = canvas(W, H), g = cv.getContext('2d')
  for (const { k, x, y, w, h, n, r } of spots) {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); PAINT[k.replace(/\d+$/, '')](g, w, h, r, n, screens.find(s => s.kind === k)); g.restore()
    at.set(k, [x / W, 1 - y / H, (x + w) / W, 1 - (y + h) / H])
  }
  const tex = picture(cv), mesh = new THREE.Mesh(faces(screens.map(s => ({ ...s, uv: at.get(s.kind), room: outdoors(s.kind) ? 0 : 1, glow: outdoors(s.kind) ? .3 : paper(s.kind) ? .12 : /^(aquarium|vending|rack)/.test(s.kind) ? .6 : 1.1 }))), board(air, tex, { live: true })); mesh.matrixAutoUpdate = false
  return { mesh, dispose() { tex.dispose() } }
}

// the panes: near clear, a little of the night in them seen aslant
export function buildGlass(air, panes) {
  const P = [], I = []
  for (const p of panes) { const o = P.length / 3; for (const v of p) P.push(...v); I.push(o, o + 1, o + 2, o, o + 2, o + 3) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); g.computeVertexNormals()
  const m = air.material(THREE.DoubleSide); m.transparent = true; m.depthWrite = false
  m.colorNode = Fn(() => { const p = positionWorld, V = normalize(cameraPosition.sub(p)), n0 = normalize(varying(attribute('normal', 'vec3'))), n = mix(n0, n0.negate(), smoothstep(.01, -.01, n0.dot(V))), f = pow(float(1).sub(max(n.dot(V), 0)), 4).mul(.7).add(.04), R = V.negate().reflect(n); return vec4(air.haze(R).add(air.lampsAt(p.add(R.mul(9))).mul(.5)).add(vec3(.01, .014, .015)), f.add(.03)) })()
  const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 3; mesh.matrixAutoUpdate = false
  return mesh
}

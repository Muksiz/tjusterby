// The refinery's writing and glass: every sign painted into one picture, the control room's screens, gauges and mimic
// panels into another, and the panes.
import * as THREE from 'three/webgpu'
import { Fn, attribute, cameraPosition, float, max, mix, normalize, positionWorld, pow, sin, smoothstep, texture, uv, varying, vec3, vec4 } from 'three/tsl'
import { rng } from '../../world/geo.js'

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
const picture = cv => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
// faces: [{ x, y, z, w, h, a, lean, uv: [u0, v0, u1, v1], glow, room }]
function faces(list) {
  const P = [], N = [], U = [], K = [], I = []
  for (const f of list) for (const back of f.double ? [0, 1] : [0]) {
    const a = f.a + back * Math.PI, c = Math.cos(a), s = Math.sin(a), l = f.lean ?? 0, uy = Math.cos(l), ub = Math.sin(l), o = P.length / 3, off = back ? .16 : 0
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = sx * f.w / 2, y = sy * f.h / 2, d = -y * ub + off; P.push(f.x + c * x + s * d, f.y + y * uy, f.z - s * x + c * d); N.push(s * uy, ub, c * uy); U.push(sx < 0 ? f.uv[0] : f.uv[2], sy < 0 ? f.uv[3] : f.uv[1]); K.push(f.glow ?? 0, f.room ? 1 : 0) }
    I.push(o, o + 1, o + 2, o, o + 2, o + 3)
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2)); g.setAttribute('shine', new THREE.BufferAttribute(new Float32Array(K), 2)); g.setIndex(I)
  return g
}
function board(air, tex, { cut = false, live = false } = {}) {
  const m = air.material(); if (cut) m.alphaTest = .4
  m.colorNode = Fn(() => {
    const t = texture(tex, uv()), p = positionWorld, k = varying(attribute('shine', 'vec2')), n = normalize(varying(attribute('normal', 'vec3')))
    const beat = live ? float(1).add(sin(p.y.mul(90).sub(air.u.time.mul(7))).mul(.03)) : 1
    return vec4(air.veil(air.shade({ p, n, albedo: t.rgb, gloss: float(.3), room: k.y }).add(t.rgb.mul(k.x).mul(1.5).mul(beat)), p), t.a)
  })()
  return m
}

export function buildSigns(air, signs) {
  const cv = canvas(2048, 2048), g = cv.getContext('2d'), list = []
  let x = 0, y = 0, row = 0
  // (signs that read and look alike share a place in the picture; laid in rows by height, so little is wasted)
  const seen = new Map(), size = s => { const n = s.text.split('\n').length; return s.h > 1 && n === 1 ? 128 : 58 * n }
  for (const s of [...signs].sort((a, b) => size(b) - size(a))) {
    const lines = s.text.split('\n'), h = size(s), w = Math.min(2040, Math.max(40, Math.round(h * s.w / s.h))), key = `${s.text}|${s.bg}|${s.fg}|${w}`, was = seen.get(key)
    if (was) { list.push({ ...s, uv: was }); continue }
    if (x + w > 2048) { x = 0; y += row + 2; row = 0 }
    if (y + h > 2048) { console.warn('oil signs: no room left for', s.text); break }
    if (s.bg) { g.fillStyle = s.bg; g.fillRect(x, y, w, h) }
    g.fillStyle = s.fg ?? '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'
    const lh = h / lines.length; let f = lh * .7; g.font = `700 ${f}px Rubik, "Arial Narrow", sans-serif`; const wide = Math.max(...lines.map(l => g.measureText(l).width)); if (wide > w * .92) { f *= w * .92 / wide; g.font = `700 ${f}px Rubik, "Arial Narrow", sans-serif` }
    lines.forEach((l, i) => g.fillText(l, x + w / 2, y + lh * (i + .53)))
    list.push({ ...s, uv: [x / 2048, 1 - y / 2048, (x + w) / 2048, 1 - (y + h) / 2048] }); seen.set(key, list.at(-1).uv); x += w + 2; row = Math.max(row, h)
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
  sheet(g, w, h, r) { fill(g, '#f4f6f4', 0, 0, w, h); fill(g, '#1f7a46', 0, 0, w, h * .08); for (let j = 0; j < 15; j++) for (let i = 0; i < 8; i++) { const x = i * w / 8, y = h * (.1 + j * .06); g.strokeStyle = '#c4ccc6'; g.lineWidth = 1; g.strokeRect(x, y, w / 8, h * .06); if (!j || !i) fill(g, '#dfe7e1', x + 1, y + 1, w / 8 - 2, h * .06 - 2); else if (r() < .8) say(g, String(r() * 9000 | 0), x + w / 8 - 4, y + h * .032, h * .038, r() < .12 ? '#c02a1a' : '#2a3230', { at: 'right', bold: 400 }) } },
  mail(g, w, h, r) { fill(g, '#eef1f4', 0, 0, w, h); fill(g, '#24476b', 0, 0, w * .2, h); const T = ['Sv: Sv: Sv: Kaffet', 'Brandövning (skarp)', 'Vem tog min hjälm?', 'Älg på området IGEN', 'Bensinpriset upp', 'Bensinpriset ner', 'Mötet om mötet', 'Tårta i fikarummet', 'Tårtan är slut']; T.forEach((t, i) => { fill(g, i === 1 ? '#cfe0f2' : '#ffffff', w * .22, 6 + i * h * .11, w * .76, h * .1); say(g, t, w * .24, 6 + i * h * .11 + h * .05, h * .055, '#1d2833', { bold: r() < .5 ? 700 : 400 }) }) },
  cad(g, w, h, r) { fill(g, '#101a26', 0, 0, w, h); g.strokeStyle = '#1b2a3a'; g.lineWidth = 1; for (let k = 0; k < 24; k++) { g.beginPath(); g.moveTo(k * w / 24, 0); g.lineTo(k * w / 24, h); g.moveTo(0, k * h / 16); g.lineTo(w, k * h / 16); g.stroke() } drum(g, w * .2, h * .15, 34, h * .6, '#e8f0f4'); drum(g, w * .6, h * .3, 46, h * .45, '#e8f0f4'); pipes(g, w, h, r, ['#ffd23a', '#4fd0ff', '#ff6a5a', '#6fe08a'], 9, 2); fill(g, '#2a3442', 0, 0, w, h * .06) },
  cadwall(g, w, h, r) { fill(g, '#e9efe9', 0, 0, w, h); for (let k = 0; k < 7; k++) drum(g, w * (.06 + k * .13), h * (.2 + (k % 3) * .08), 26 + (k % 2) * 14, h * .45, '#24405a'); pipes(g, w, h * .92, r, ['#b8443a', '#24405a', '#2f7a46', '#c9952a'], 26, 2); g.strokeStyle = '#24405a'; g.lineWidth = 3; g.strokeRect(8, 8, w - 16, h - 16); fill(g, '#e9efe9', w * .74, h * .82, w * .24, h * .13); g.strokeRect(w * .74, h * .82, w * .24, h * .13); say(g, 'NÄSTE · RÖR 1–9 999', w * .75, h * .86, h * .04, '#24405a'); say(g, 'SKALA: UNGEFÄR', w * .75, h * .915, h * .035, '#24405a', { bold: 400 }) },
  plan(g, w, h, r, n) { fill(g, '#f7f8f6', 0, 0, w, h); const T = [['IDÉER', '1. Mer olja', '2. Mindre läckor?', '3. Se punkt 1'], ['PROJEKT TJUSTERBY', 'Rör till varje hem', 'Budget: ja', 'Risk: grannarna'], ['MÅL', 'Grönt 2035', '2045', '2055 (senast)']][n] ?? ['?']; T.forEach((t, i) => say(g, t, w * .05, h * (.14 + i * .2), h * (i ? .1 : .13), ['#1c4f9c', '#22262a', '#22262a', '#b8291f'][i % 4], { bold: i ? 500 : 700 })); g.strokeStyle = '#b8291f'; g.lineWidth = 4; g.beginPath(); for (let k = 0; k < 9; k++) g.lineTo(w * (.62 + k * .04), h * (.8 - k * .06 + (r() - .5) * .16)); g.stroke(); g.strokeStyle = '#22262a'; g.beginPath(); g.moveTo(w * .6, h * .12); g.lineTo(w * .6, h * .86); g.lineTo(w * .97, h * .86); g.stroke() },
  poster(g, w, h, r, n) { const [sky, land, ink] = [['#e8b04a', '#1f4b3a', '#fff6de'], ['#7db7c9', '#24405a', '#ffffff'], ['#d9583b', '#3a1f24', '#ffe9c8'], ['#cfd8c8', '#2f5a3a', '#1d3324']][n % 4]; fill(g, sky, 0, 0, w, h); g.fillStyle = ink; g.beginPath(); g.arc(w * .68, h * .3, w * .14, 0, 7); g.fill(); fill(g, land, 0, h * .66, w, h * .34); for (let k = 0; k < 9; k++) { const x = w * (.06 + k * .1), t = h * (.12 + r() * .3); fill(g, land, x, h * .67 - t, w * (.03 + r() * .03), t) } ;['SKÖLDVIK 1965', 'SÄKERHETEN FÖRST', 'OLJA ÄR LIVET', 'VÅR SKÄRGÅRD'].slice(n % 4, n % 4 + 1).forEach(t => say(g, t, w / 2, h * .78, w * .085, ink, { at: 'center', bold: 700 })); say(g, ['Framtiden rinner till', 'Sedan i tisdags', 'och livet är kort', 'Näste sponsrar fiskmåsen'][n % 4], w / 2, h * .87, w * .05, ink, { at: 'center', bold: 400 }) },
  slides(g, w, h, r, n) {
    fill(g, n === 2 ? '#0f3d28' : '#ffffff', 0, 0, w, h); const c = n === 2 ? '#ffffff' : '#1d3a2a'; fill(g, '#1f7a46', 0, h * .93, w, h * .07)
    if (n === 2) { say(g, 'VÄLKOMMEN TILL', w / 2, h * .2, h * .07, '#9fd8b4', { at: 'center' }); say(g, 'ÅRSSTÄMMAN', w / 2, h * .36, h * .17, c, { at: 'center', bold: 800 }); say(g, 'Oljan tar aldrig slut (bild 1 av 412)', w / 2, h * .54, h * .06, c, { at: 'center', bold: 400 }); g.fillStyle = '#e8b04a'; g.beginPath(); g.moveTo(w / 2, h * .62); g.quadraticCurveTo(w / 2 + h * .13, h * .8, w / 2, h * .86); g.quadraticCurveTo(w / 2 - h * .13, h * .8, w / 2, h * .62); g.fill(); return }
    say(g, n ? 'RESULTAT PER FAT' : 'STRATEGI 2035', w * .06, h * .12, h * .1, c, { bold: 800 }); if (n) for (let k = 0; k < 8; k++) { const t = h * (.12 + k * .06 + r() * .05); fill(g, k === 7 ? '#e8b04a' : '#1f7a46', w * (.08 + k * .11), h * .85 - t, w * .075, t) } else ['Sälj mer', 'Läck mindre', 'Måla cisternerna gröna'].forEach((t, i) => { g.fillStyle = '#1f7a46'; g.beginPath(); g.arc(w * .1, h * (.34 + i * .18), h * .03, 0, 7); g.fill(); say(g, t, w * .15, h * (.34 + i * .18), h * .085, c, { bold: 500 }) })
  },
  menu(g, w, h) { fill(g, '#20262a', 0, 0, w, h); say(g, 'DAGENS', w * .03, h * .2, h * .2, '#ffc23a', { bold: 800 }); ['Raffinerad ärtsoppa   95', 'Tung köttgryta   98', 'Lättflyktig sallad   E10'].forEach((t, i) => say(g, t, w * .3, h * (.2 + i * .28), h * .17, '#f4f1e6', { bold: 500 })) },
  spec(g, w, h, r) { fill(g, '#08121a', 0, 0, w, h); g.strokeStyle = '#4fe0b0'; g.lineWidth = 3; g.beginPath(); const P = Array.from({ length: 7 }, () => [r() * w, r() * .7 + .1, r.range(3, 9)]); for (let x = 0; x < w; x += 2) { let v = .04; for (const [c, t, s] of P) v += t * Math.exp(-(((x - c) / s) ** 2)); g.lineTo(x, h * (.92 - Math.min(.85, v))) } g.stroke(); say(g, 'OKTAN 95,3', w * .04, h * .09, h * .08, '#d8f0e8') },
  micro(g, w, h, r) { fill(g, '#050807', 0, 0, w, h); g.fillStyle = '#c9dfae'; g.beginPath(); g.arc(w / 2, h / 2, h * .47, 0, 7); g.fill(); g.save(); g.clip(); for (let k = 0; k < 40; k++) { g.strokeStyle = r() < .5 ? '#3f7a3a' : '#8a6a2a'; g.fillStyle = 'rgba(80,140,60,.45)'; g.lineWidth = 2; g.beginPath(); g.ellipse(w * (.2 + r() * .6), r() * h, r.range(5, 22), r.range(4, 10), r() * 3, 0, 7); g.fill(); g.stroke() } g.restore() },
  periodic(g, w, h, r) { fill(g, '#f3f1e8', 0, 0, w, h); say(g, 'PERIODISKA SYSTEMET', w / 2, h * .07, h * .07, '#22262a', { at: 'center', bold: 700 }); const T = ['Ol', 'Gu', 'Kr', '€', 'Ns', 'By', 'H', 'C', 'S', 'Bz', 'Tj', 'Di']; for (let j = 0; j < 7; j++) for (let i = 0; i < 18; i++) { if (!j && i && i < 17 || j < 3 && i > 1 && i < 12) continue; const x = w * (.03 + i * .0525), y = h * (.14 + j * .115); fill(g, ['#e8b04a', '#8ec07c', '#7db7c9', '#d9583b', '#c9a2d8'][(i / 4 + j / 3 | 0) % 5], x, y, w * .049, h * .105); say(g, T[r() * 12 | 0], x + w * .024, y + h * .055, h * .05, '#22262a', { at: 'center' }) } },
})
export function buildScreens(air, screens) {
  const kinds = [...new Set(screens.map(s => s.kind))], wide = k => /mimic|gauges|switches|cadwall|slides/.test(k), paper = k => /mimic|gauges|switches|poster|plan|periodic/.test(k), W = 2752, at = new Map(), spots = []
  let x = 0, y = 0, row = 0
  for (const k of kinds) {
    const one = screens.find(s => s.kind === k), w = wide(k) ? 680 : 400, h = Math.round(Math.min(480, w * one.h / one.w)), n = +(k.match(/\d+$/)?.[0] ?? 0), r = rng(k.charCodeAt(0) * 31 + n * 17 + k.length)
    if (x + w > W) { x = 0; y += row + 4; row = 0 }
    spots.push({ k, x, y, w, h, n, r }); x += w + 4; row = Math.max(row, h)
  }
  const H = Math.max(4, y + row), cv = canvas(W, H), g = cv.getContext('2d')
  for (const { k, x, y, w, h, n, r } of spots) {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); PAINT[k.replace(/\d+$/, '')](g, w, h, r, n); g.restore()
    at.set(k, [x / W, 1 - y / H, (x + w) / W, 1 - (y + h) / H])
  }
  const tex = picture(cv), mesh = new THREE.Mesh(faces(screens.map(s => ({ ...s, uv: at.get(s.kind), room: 1, glow: paper(s.kind) ? .12 : 1.1 }))), board(air, tex, { live: true })); mesh.matrixAutoUpdate = false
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

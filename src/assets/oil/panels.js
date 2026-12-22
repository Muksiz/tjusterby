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
  for (const s of signs) {
    const lines = s.text.split('\n'), h = s.h > 1 && lines.length === 1 ? 150 : 74 * lines.length, w = Math.min(2040, Math.max(40, Math.round(h * s.w / s.h)))
    if (x + w > 2048) { x = 0; y += row + 2; row = 0 }
    if (y + h > 2048) break
    if (s.bg) { g.fillStyle = s.bg; g.fillRect(x, y, w, h) }
    g.fillStyle = s.fg ?? '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'
    const lh = h / lines.length; let f = lh * .7; g.font = `700 ${f}px Rubik, "Arial Narrow", sans-serif`; const wide = Math.max(...lines.map(l => g.measureText(l).width)); if (wide > w * .92) { f *= w * .92 / wide; g.font = `700 ${f}px Rubik, "Arial Narrow", sans-serif` }
    lines.forEach((l, i) => g.fillText(l, x + w / 2, y + lh * (i + .53)))
    list.push({ ...s, uv: [x / 2048, 1 - y / 2048, (x + w) / 2048, 1 - (y + h) / 2048] }); x += w + 2; row = Math.max(row, h)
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
export function buildScreens(air, screens) {
  const kinds = [...new Set(screens.map(s => s.kind))], wide = k => /mimic|gauges|switches/.test(k), W = 2752, H = 2300, cv = canvas(W, H), g = cv.getContext('2d'), at = new Map()
  let x = 0, y = 0, row = 0
  for (const k of kinds) {
    const one = screens.find(s => s.kind === k), w = wide(k) ? 680 : 400, h = Math.round(Math.min(480, w * one.h / one.w)), n = +(k.match(/\d+$/)?.[0] ?? 0), r = rng(k.charCodeAt(0) * 31 + n * 17 + k.length)
    if (x + w > W) { x = 0; y += row + 4; row = 0 }
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); PAINT[k.replace(/\d+$/, '')](g, w, h, r, n); g.restore()
    at.set(k, [x / W, 1 - y / H, (x + w) / W, 1 - (y + h) / H]); x += w + 4; row = Math.max(row, h)
  }
  const tex = picture(cv), mesh = new THREE.Mesh(faces(screens.map(s => ({ ...s, uv: at.get(s.kind), room: 1, glow: wide(s.kind) ? .12 : 1.1 }))), board(air, tex, { live: true })); mesh.matrixAutoUpdate = false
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

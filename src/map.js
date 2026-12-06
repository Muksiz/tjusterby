import { SEA, ISL, RIVER, RAIL, E18, ROADS, BORGA, REF, AIR, LABELS } from './data.js'

const f = n => Math.round(n * 10) / 10
let seed = 11
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
const R = (a, b) => a + (b - a) * rnd()
const pick = a => a[Math.floor(rnd() * a.length)]

// Catmull-Rom spline through points -> cubic Bézier path
export function smooth(pts, closed = false) {
  const n = pts.length
  const get = i => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]
  let d = `M${pts[0][0]},${pts[0][1]}`
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2)
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)},${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)},${f(p2[1] - (p3[1] - p1[1]) / 6)} ${p2[0]},${p2[1]}`
  }
  return closed ? d + 'Z' : d
}

const inPoly = (x, y, P) => {
  let c = false
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, yi] = P[i], [xj, yj] = P[j]
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c
  }
  return c
}
const dSeg = (x, y, a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy
  const t = Math.max(0, Math.min(1, l ? ((x - a[0]) * dx + (y - a[1]) * dy) / l : 0))
  return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy)
}
const dLine = (x, y, P) => { let m = 1e9; for (let i = 1; i < P.length; i++) m = Math.min(m, dSeg(x, y, P[i - 1], P[i])); return m }
const inIsl = (x, y, pad = 0) => ISL.some(([cx, cy, rx, ry, r]) => {
  const c = Math.cos(-r), s = Math.sin(-r), u = (x - cx) * c - (y - cy) * s, v = (x - cx) * s + (y - cy) * c
  return u * u / (rx + pad) ** 2 + v * v / (ry + pad) ** 2 < 1
})
const water = (x, y) => (inPoly(x, y, SEA) && !inIsl(x, y, -3)) || dLine(x, y, RIVER) < 7
const wet = (x, y) => water(x, y) || water(x + 6, y) || water(x - 6, y) || water(x, y + 6) || water(x, y - 6)
const AR = -AIR.a * Math.PI / 180
const runwayLocal = (x, y) => {
  const c = Math.cos(AR), s = Math.sin(AR), dx = x - AIR.x, dy = y - AIR.y
  return [dx * c - dy * s, dx * s + dy * c]
}
const inAirport = (x, y, pad) => { const [u, v] = runwayLocal(x, y); return Math.abs(u) < AIR.len / 2 + pad && v > -70 - pad && v < 16 + pad }
const nearSite = (x, y, r) => [[440, 120], [395, 78], [482, 58], [105, 375], [160, 560], [95, 515]].some(([sx, sy]) => Math.hypot(x - sx, y - sy) < r)
const builtUp = (x, y) => inPoly(x, y, BORGA) || inPoly(x, y, REF) || (x > 278 && x < 372 && y > 178 && y < 236)
const lines = (x, y, k) => dLine(x, y, RAIL) < 9 * k || dLine(x, y, E18) < 8 * k || ROADS.some(r => dLine(x, y, r) < 5 * k)

// ---------- pictorial pieces ----------
const shadow = (x, y, w) => `<ellipse cx="${f(x + 2)}" cy="${f(y)}" rx="${f(w * .66)}" ry="2.3" fill="rgba(0,0,0,.2)"/>`
function house(x, y, w, h, wall, roof, trim) {
  const t = trim ? `<rect x="${f(x - w / 2)}" y="${f(y - h)}" width="1.3" height="${f(h)}" fill="${trim}"/><rect x="${f(x + w / 2 - 1.3)}" y="${f(y - h)}" width="1.3" height="${f(h)}" fill="${trim}"/>` : ''
  return shadow(x, y, w) +
    `<rect x="${f(x - w / 2)}" y="${f(y - h)}" width="${f(w)}" height="${f(h)}" fill="${wall}"/>${t}` +
    `<rect x="${f(x - 1)}" y="${f(y - h * .55)}" width="2" height="${f(h * .55)}" fill="rgba(0,0,0,.25)"/>` +
    `<path d="M${f(x - w / 2 - 1.2)} ${f(y - h)}L${f(x)} ${f(y - h - h * .8)}L${f(x + w / 2 + 1.2)} ${f(y - h)}Z" fill="${roof}"/>` +
    `<path d="M${f(x)} ${f(y - h - h * .8)}L${f(x + w / 2 + 1.2)} ${f(y - h)}H${f(x)}Z" fill="rgba(0,0,0,.15)"/>`
}
function tank(x, y, r) {
  return `<ellipse cx="${f(x + 3)}" cy="${f(y + 1)}" rx="${f(r + 1)}" ry="${f(r * .4)}" fill="rgba(0,0,0,.18)"/>` +
    `<rect x="${f(x - r)}" y="${f(y - r * .8)}" width="${f(r * 2)}" height="${f(r * .8)}" fill="#e3e7ea"/>` +
    `<rect x="${f(x + r * .3)}" y="${f(y - r * .8)}" width="${f(r * .7)}" height="${f(r * .8)}" fill="#c4cbd0"/>` +
    `<ellipse cx="${f(x)}" cy="${f(y - r * .8)}" rx="${f(r)}" ry="${f(r * .38)}" fill="#fbfcfd" stroke="#aab3b9" stroke-width=".6"/>`
}
const stroke = (P, w, c, extra = '') => `<path d="${smooth(P)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`

export function buildBase(svg) {
  seed = 11
  let h = `<rect y="-180" width="1000" height="1060" fill="#a9c67a"/>`
  // meadow variation
  for (let i = 0; i < 56; i++) h += `<ellipse cx="${f(R(0, 1000))}" cy="${f(R(-180, 880))}" rx="${f(R(40, 120))}" ry="${f(R(25, 70))}" fill="${pick(['#b6d088', '#9dbd6c', '#a3c472'])}" opacity=".55"/>`
  // field patchwork
  const zones = [[20, 300, 15, 150], [10, 270, 270, 360], [400, 520, 10, 110], [670, 980, 150, 320], [690, 990, 330, 540], [60, 230, 470, 680], [220, 420, 270, 440], [0, 1000, -170, 0], [0, 290, 690, 870]]
  let fields = ''
  for (const [x0, x1, y0, y1] of zones) for (let i = 0; i < 16; i++) {
    const x = R(x0, x1), y = R(y0, y1)
    if (wet(x, y) || builtUp(x, y)) continue
    const w = R(26, 64), hh = R(18, 40), a = R(-30, 30)
    const tr = `transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})"`
    fields += `<rect x="${f(-w / 2)}" y="${f(-hh / 2)}" width="${f(w)}" height="${f(hh)}" ${tr} fill="${pick(['#d9c77b', '#c8d77f', '#bcd26f', '#e2bf72', '#cfd98f'])}" stroke="rgba(255,255,240,.5)" stroke-width="1"/>`
    if (rnd() < .5) fields += `<rect x="${f(-w / 2)}" y="${f(-hh / 2)}" width="${f(w)}" height="${f(hh)}" ${tr} fill="url(#rows)"/>`
  }
  h += fields
  // built-up areas
  h += `<path d="${smooth(BORGA, true)}" fill="#d8d1c1" stroke="#c4baa6" stroke-width="1.5"/>`
  h += `<path d="${smooth(REF, true)}" fill="#cfd3cd" stroke="#b5bab3" stroke-width="1.5"/>`
  // sea, shore and islands
  const seaD = smooth(SEA, true)
  const islD = ISL.map(([cx, cy, rx, ry, r]) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${f(r * 180 / Math.PI)} ${cx} ${cy})"`)
  h += `<path d="${seaD}" fill="none" stroke="#e3dcae" stroke-width="9" stroke-linejoin="round"/>`
  h += `<path d="${seaD}" fill="url(#seaG)"/>`
  h += `<path d="${seaD}" fill="none" stroke="#8fd3df" stroke-width="2.5" opacity=".8"/>`
  h += islD.map(e => `${e} fill="#e3dcae"/>`).join('') + islD.map(e => `${e} fill="#a3c272" transform-origin="center" style="transform-box:fill-box;transform:scale(.86)"/>`).join('')
  // waves
  for (let i = 0, n = 0; i < 600 && n < 44; i++) {
    const x = R(330, 1000), y = R(250, 880)
    if (!inPoly(x, y, SEA) || inIsl(x, y, 10) || !inPoly(x + 20, y, SEA) || !inPoly(x - 10, y, SEA)) continue
    n++
    h += `<path d="M${f(x)} ${f(y)}q4 -3 8 0t8 0" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="1.4" stroke-linecap="round"/>`
  }
  // river
  h += stroke(RIVER, 10, '#8fd3df') + stroke(RIVER, 6.5, '#3e95b0')
  // forests
  const trees = []
  const cluster = (cx, cy, n, r, isl) => {
    for (let j = 0; j < n; j++) {
      const a = R(0, 6.283), d = Math.sqrt(rnd()) * r, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d
      if (x < -5 || x > 1005 || y < -185 || y > 885) continue
      if (isl ? !inIsl(x, y, -4) : (wet(x, y) || builtUp(x, y) || inAirport(x, y, 10) || nearSite(x, y, 42) || lines(x, y, 1))) continue
      trees.push([x, y, R(.75, 1.25), pick(['#2d5a33', '#356b3a', '#28502e', '#3d6f3c', '#30603a'])])
    }
  }
  for (let i = 0; i < 250; i++) cluster(R(-10, 1010), R(-190, 890), Math.floor(R(6, 15)), R(14, 32))
  for (const [cx, cy, rx] of ISL) if (rx > 12) cluster(cx, cy, Math.floor(rx / 2), rx)
  trees.sort((a, b) => a[1] - b[1])
  h += trees.map(([x, y, s, c]) => `<use href="#tr" transform="translate(${f(x)} ${f(y)}) scale(${f(s)})" color="${c}"/>`).join('')
  // roads
  for (const r of ROADS) h += stroke(r, 4.5, '#7d7564') + stroke(r, 2.6, '#efe9d8')
  h += stroke(E18, 9, '#6d5b1f') + stroke(E18, 6, '#f3d46a') + stroke(E18, .8, '#fff7d0', 'stroke-dasharray="6 6"')
  for (const [x, y] of [[150, 426], [430, 184]]) h += `<g transform="translate(${x} ${y})"><rect x="-13" y="-8" width="26" height="16" rx="3" fill="#127a3e" stroke="#fff" stroke-width="1.2"/><text y="4.5" text-anchor="middle" class="shield">E18</text></g>`
  // Borgå: town, old town, red storehouses, cathedral
  const town = []
  for (let i = 0; i < 260 && town.length < 95; i++) {
    const x = R(515, 700), y = R(55, 206)
    if (!inPoly(x, y, BORGA) || wet(x, y) || lines(x, y, .9) || (x > 588 && x < 650 && y > 90 && y < 172)) continue
    const w = R(7, 11), hh = R(5, 8), wall = pick(['#efe6d2', '#e8d9b0', '#f3f0ea', '#d9c39a', '#c7d3d8', '#e9b98d']), roof = pick(['#6b6f73', '#8a4b3c', '#5d6468', '#9a5a43'])
    town.push([() => house(x, y, w, hh, wall, roof, ''), y])
  }
  for (let i = 0; i < 60; i++) {
    const x = R(600, 648), y = R(112, 170)
    if (wet(x, y) || lines(x, y, .8)) continue
    const wall = pick(['#f1d36a', '#c9483a', '#7fa7c9', '#e8b04f', '#d96d4c', '#9cc28f']), roof = pick(['#5b3a30', '#3f4446', '#6e3326'])
    town.push([() => house(x, y, 7, 6, wall, roof, '#fff'), y])
  }
  const riverX = y => { for (let i = 1; i < RIVER.length; i++) if (y <= RIVER[i][1]) { const [a, b] = [RIVER[i - 1], RIVER[i]]; return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) } return RIVER.at(-1)[0] }
  for (let y = 108; y < 170; y += 7.4) town.push([() => house(riverX(y) + 7.5, y, 8, 7.5, '#b0302a', '#4a2a24', '#f3efe6'), y])
  town.push([() => {
    const x = 630, y = 104
    return shadow(x, y, 26) + `<rect x="${x - 13}" y="${y - 12}" width="26" height="12" fill="#f4f1ea"/><rect x="${x + 4}" y="${y - 12}" width="9" height="12" fill="#dcd8cf"/>` +
      `<path d="M${x - 15} ${y - 12}L${x - 9} ${y - 33}H${x + 9}L${x + 15} ${y - 12}Z" fill="#3d3f42"/><path d="M${x + 2} ${y - 33}H${x + 9}L${x + 15} ${y - 12}H${x + 6}Z" fill="#2a2b2e"/>` +
      `<rect x="${x - 8}" y="${y - 8}" width="3" height="5" fill="#6a5a4a"/><rect x="${x - 1}" y="${y - 8}" width="3" height="5" fill="#6a5a4a"/>` +
      shadow(x + 24, y + 2, 8) + `<rect x="${x + 20}" y="${y - 18}" width="8" height="20" fill="#f4f1ea"/><path d="M${x + 19} ${y - 18}L${x + 24} ${y - 34}L${x + 29} ${y - 18}Z" fill="#3d3f42"/><line x1="${x + 24}" y1="${y - 34}" x2="${x + 24}" y2="${y - 40}" stroke="#3d3f42" stroke-width="1.2"/>`
  }, 104])
  town.sort((a, b) => a[1] - b[1])
  h += town.map(([fn]) => fn()).join('')
  // Tjusterby: red farmhouses with white corners, a yellow manor, silage bales
  for (let i = 0, n = 0; i < 200 && n < 16; i++) {
    const x = R(225, 300), y = R(200, 236)
    if (lines(x, y, 1) || inAirport(x, y, 0)) continue
    n++; h += `<circle cx="${f(x)}" cy="${f(y)}" r="2.8" fill="#fbfbf7" stroke="#b7b9b0" stroke-width=".8"/>`
  }
  const tj = [[296, 212, '#a8322a'], [338, 210, '#a8322a'], [284, 228, '#a8322a'], [312, 232, '#e2bd4d'], [346, 228, '#a8322a'], [358, 214, '#a8322a']]
  h += tj.map(([x, y, c]) => house(x, y, 12, 8, c, '#3a3534', '#fff')).join('')
  // Sköldvik refinery
  const ref = []
  for (let x = 238; x < 336; x += 15) for (let y = 486; y < 570; y += 14) {
    const xx = x + R(-2, 2), yy = y + R(-2, 2)
    if (inPoly(xx, yy, REF) && inPoly(xx - 10, yy, REF) && inPoly(xx + 10, yy, REF) && rnd() > .22 && !(xx > 285 && xx < 318 && yy < 520)) ref.push([tank(xx, yy, R(5, 8)), yy])
  }
  ref.push([[[292, 516], [301, 512], [310, 518]].map(([x, y]) => `<rect x="${x - 2}" y="${y - 30}" width="4" height="30" fill="#c3c9cc"/><rect x="${x}" y="${y - 30}" width="2" height="30" fill="#a7afb3"/><rect x="${x - 2}" y="${y - 30}" width="4" height="3" fill="#d63f2e"/>`).join(''), 512])
  ref.sort((a, b) => a[1] - b[1])
  h += ref.map(r => r[0]).join('')
  h += `<line x1="242" y1="500" x2="242" y2="448" stroke="#555b60" stroke-width="2"/><g transform="translate(242 448)"><path class="flame" d="M0 0C-4 -3 -3 -9 0 -15C3 -9 4 -3 0 0Z" fill="#ff8a2b"/><path class="flame" d="M0 0C-2 -2 -1.5 -5 0 -8C1.5 -5 2 -2 0 0Z" fill="#ffd65c"/></g>`
  h += `<rect x="318" y="474" width="5" height="26" fill="#8d8f8c"/>` + [0, 1, 2].map(i => `<circle class="puff" style="animation-delay:${i}s" cx="321" cy="470" r="5" fill="#eef0ee"/>`).join('')
  h += `<line x1="342" y1="548" x2="382" y2="560" stroke="#b8b2a5" stroke-width="3"/>` +
    `<g transform="translate(398 576) rotate(16)"><path d="M-26 -5H20Q28 0 20 5H-26Z" fill="#8b2d2a"/><rect x="-22" y="-3" width="36" height="6" fill="#c9c2b5"/><rect x="-25" y="-4" width="7" height="8" fill="#f4f4f2"/></g>`
  svg.querySelector('#base').innerHTML = h
  // labels
  svg.querySelector('#labels').innerHTML = LABELS.map(([t, x, y, c, a]) => `<text x="${x}" y="${y}" class="lb ${c}" text-anchor="${a}">${t}</text>`).join('') +
    `<g transform="translate(948 652)" class="compass"><circle r="20" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1.2"/><path d="M0 -24L5 0L0 6L-5 0Z" fill="#fff"/><path d="M0 24L5 0L-5 0Z" fill="rgba(255,255,255,.45)"/><text y="-28" text-anchor="middle" class="lb sea">N</text></g>` +
    `<g transform="translate(620 676)"><rect width="175" height="5" fill="#fff"/><rect width="87" height="5" fill="#16221d"/><text x="180" y="6" class="lb sea">5 km</text></g>`
}

// ---------- dynamic layer: project sites ----------
const crane = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="30" ry="15" fill="#b08a5a"/><ellipse cx="${x - 6}" cy="${y - 2}" rx="16" ry="7" fill="#c49a66"/>` +
  `<rect x="${x - 22}" y="${y - 2}" width="8" height="5" fill="#e98b2a"/><rect x="${x + 16}" y="${y + 2}" width="7" height="4" fill="#5d6b78"/>` +
  `<line x1="${x + 12}" y1="${y}" x2="${x + 12}" y2="${y - 44}" stroke="#f2c230" stroke-width="2.6"/><line x1="${x - 16}" y1="${y - 42}" x2="${x + 34}" y2="${y - 42}" stroke="#f2c230" stroke-width="2.2"/>` +
  `<rect x="${x + 28}" y="${y - 44}" width="7" height="5" fill="#555"/><line x1="${x - 6}" y1="${y - 42}" x2="${x - 6}" y2="${y - 22}" stroke="#333" stroke-width=".8"/><rect x="${x - 9}" y="${y - 22}" width="6" height="4" fill="#d63f2e"/>`

function dataCentre(x, y) {
  const box = (bx, by, w, hgt) => `<path d="M${bx - w / 2 + 3} ${by + 3}h${w + 10}l-8 6h${-w - 8}Z" fill="rgba(0,0,0,.18)"/>` +
    `<rect x="${bx - w / 2}" y="${by - hgt}" width="${w}" height="${hgt}" fill="#cfd6db"/>` +
    `<path d="M${bx - w / 2} ${by - hgt}l8 -7h${w}l-8 7Z" fill="#eef2f4"/><path d="M${bx + w / 2} ${by - hgt}l8 -7v${hgt}l-8 7Z" fill="#a4afb7"/>` +
    [0, 1, 2, 3].map(i => `<circle cx="${bx - w / 2 + 9 + i * (w - 10) / 4}" cy="${by - hgt - 3.5}" r="2.2" fill="#8d99a2"/>`).join('') +
    Array.from({ length: Math.floor(w / 5) }, (_, i) => `<rect class="led" style="animation-delay:${(i * .37) % 1.2}s" x="${bx - w / 2 + 3 + i * 5}" y="${by - hgt / 2}" width="2.4" height="2.4" fill="${i % 3 ? '#3ee08f' : '#59b8ff'}"/>`).join('')
  return box(x + 9, y - 6, 34, 12) + box(x - 9, y + 8, 40, 14) +
    [0, 1, 2].map(i => `<circle class="puff" style="animation-delay:${i}s" cx="${x - 2 + i * 6}" cy="${y - 20}" r="4" fill="#fff"/>`).join('')
}

function airport(st, p, mo) {
  const L = AIR.len, open = `<g transform="translate(${AIR.x} ${AIR.y}) rotate(${AIR.a})">`
  if (st === 0) return `${open}<rect x="${-L / 2}" y="-13" width="${L}" height="26" fill="rgba(255,255,255,.18)" stroke="#fff" stroke-width="2" stroke-dasharray="7 6"/></g>`
  if (st === 1) {
    const w = L * p / mo
    return `${open}<rect x="${-L / 2 - 6}" y="-18" width="${L + 12}" height="36" rx="8" fill="#b08a5a"/><rect x="${-L / 2}" y="-11" width="${f(w)}" height="22" fill="#4a4e52"/></g>` + crane(AIR.x + 40, AIR.y - 4)
  }
  let h = `${open}<rect x="${-L / 2 - 10}" y="-74" width="${L + 20}" height="96" rx="8" fill="#c3d895"/>` +
    `<rect x="${-L / 2}" y="-11" width="${L}" height="22" fill="#45494d"/><line x1="${-L / 2 + 16}" x2="${L / 2 - 16}" stroke="#fff" stroke-width="1.4" stroke-dasharray="9 7"/>`
  for (let i = 0; i < 4; i++) h += `<rect x="${-L / 2 + 3}" y="${-8 + i * 4.4}" width="9" height="2" fill="#fff"/><rect x="${L / 2 - 12}" y="${-8 + i * 4.4}" width="9" height="2" fill="#fff"/>`
  h += `<rect x="${-L / 2 + 20}" y="-32" width="${L - 40}" height="6" fill="#64686b"/><rect x="${-L / 2 + 20}" y="-32" width="6" height="22" fill="#64686b"/><rect x="${L / 2 - 26}" y="-32" width="6" height="22" fill="#64686b"/>` +
    `<rect x="-46" y="-56" width="96" height="24" fill="#76797b"/><rect x="-40" y="-70" width="74" height="14" fill="#eef1f3"/><rect x="-38" y="-66" width="70" height="4" fill="#5aa9d6"/>` +
    `<rect x="44" y="-78" width="5" height="22" fill="#dfe3e6"/><rect x="40.5" y="-84" width="12" height="7" rx="2" fill="#5aa9d6"/>` +
    `<use href="#pl" transform="translate(-22 -44) rotate(180) scale(.85)" fill="#fff"/><use href="#pl" transform="translate(4 -44) rotate(180) scale(.85)" fill="#fff"/></g>`
  return h
}

function rail(st, p, mo, len) {
  const d = smooth(RAIL)
  const plan = `<path d="${d}" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="4.5"/><path d="${d}" fill="none" stroke="#fff" stroke-width="2.4" stroke-dasharray="8 6"/>`
  if (st === 0) return plan
  if (st === 1) {
    const w = f(len * p / mo)
    return plan + `<path d="${d}" fill="none" stroke="#9b917f" stroke-width="8" stroke-dasharray="${w} ${len}"/><path d="${d}" fill="none" stroke="#2d2d2d" stroke-width="2.4" stroke-dasharray="${w} ${len}"/>`
  }
  return `<path d="${d}" fill="none" stroke="#a69c89" stroke-width="9"/><path d="${d}" fill="none" stroke="#5a4632" stroke-width="7" stroke-dasharray="1.6 4"/>` +
    `<path d="${d}" fill="none" stroke="#2d2d2d" stroke-width="2.6"/><path d="${d}" fill="none" stroke="#9a9a9a" stroke-width=".7"/>` +
    `<rect x="316" y="250" width="34" height="5" fill="#e9e4d6" transform="rotate(-8 333 252)"/><text x="350" y="270" class="lb v">Tjusterby C</text>` +
    `<rect x="535" y="166" width="28" height="5" fill="#e9e4d6" transform="rotate(-20 549 168)"/>`
}

const PROTEST = [[262, 196], [272, 206], [258, 214], [384, 200], [394, 210], [380, 222], [270, 188], [398, 196], [252, 205], [390, 186]]
function protester(x, y, i) {
  const sign = i % 3 === 2
    ? `<line x1="${x + 3}" y1="${y - 6}" x2="${x + 3}" y2="${y - 19}" stroke="#6b4a2a" stroke-width="1"/><path d="M${x + 1} ${y - 19}v-3M${x + 3} ${y - 19}v-4M${x + 5} ${y - 19}v-3" stroke="#555" stroke-width=".9"/>`
    : `<line x1="${x + 3}" y1="${y - 6}" x2="${x + 3}" y2="${y - 16}" stroke="#6b4a2a" stroke-width="1"/><rect x="${x - 3}" y="${y - 23}" width="12" height="8" fill="#fff" stroke="#16221d" stroke-width=".7"/><path d="M${x} ${y - 21}l6 4M${x + 6} ${y - 21}l-6 4" stroke="#d63f2e" stroke-width="1.2"/>`
  return `<ellipse cx="${x}" cy="${y}" rx="3.5" ry="1.3" fill="rgba(0,0,0,.25)"/><path d="M${x - 2.4} ${y}L${x - 2} ${y - 7}H${x + 2}L${x + 2.4} ${y}Z" fill="${['#3c5a99', '#d6862e', '#7b3f8f', '#2f8a5a'][i % 4]}"/><circle cx="${x}" cy="${y - 9}" r="2.4" fill="#f0c6a4"/>${sign}`
}

export const ICON = {
  air: '<path d="M0-8C.9-8 1.3-6.8 1.3-5.5V-2L8 2V3.6L1.3 1.6V5.2L3.4 6.8V8L0 7.1-3.4 8V6.8L-1.3 5.2V1.6L-8 3.6V2L-1.3-2V-5.5C-1.3-6.8-.9-8 0-8Z" fill="currentColor"/>',
  rail: '<path fill="currentColor" fill-rule="evenodd" d="M-5-8.5h10a3 3 0 0 1 3 3V4a3 3 0 0 1-3 3H-5a3 3 0 0 1-3-3V-5.5a3 3 0 0 1 3-3ZM-5.5-5.5v4.5h11v-4.5ZM-5.3 3a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0-2.6 0ZM2.7 3a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0-2.6 0Z"/><path d="M-5 7.5l-2.5 2.5M5 7.5l2.5 2.5" stroke="currentColor" stroke-width="1.5"/>',
  dc: '<g fill="currentColor"><rect x="-8" y="-8.5" width="16" height="5" rx="1"/><rect x="-8" y="-2.5" width="16" height="5" rx="1"/><rect x="-8" y="3.5" width="16" height="5" rx="1"/></g><g fill="#3ee08f"><circle cx="5" cy="-6" r="1"/><circle cx="5" cy="0" r="1"/><circle cx="5" cy="6" r="1"/></g>',
}

// S.pj holds { st: 0 planned | 1 building | 2 done, p } for rail, air and dc1
// ---------- the world: buildings, vehicles, money pops ----------
export const DC_SPOTS = [[440, 120], [395, 78], [482, 58], [105, 375], [160, 560], [95, 515]]
const TRACTOR_SPOTS = [[240, 205], [262, 224], [205, 212], [228, 236], [382, 178], [252, 178], [400, 236], [190, 236], [282, 176], [362, 160], [214, 186], [420, 200]]
const PROTEST2 = [...PROTEST, [358, 238], [276, 238]]
const ROUTES = {
  lastbil: [[242, 498], [215, 488], [196, 450], [192, 400], [269, 320], [378, 221], [480, 147], [530, 80]],
  buss: [[318, 192], [322, 215], [352, 248], [378, 221], [480, 147], [540, 118], [578, 112]],
  tag: RAIL.slice(1, -1),
}
const PERIOD = { lastbil: 14000, buss: 18000, tag: 12000 }
const MAXV = { lastbil: 10, buss: 6, tag: 4 }

function tractor(i) {
  return `<g class="tractor" data-i="${i}"><ellipse cx="1" cy="4.5" rx="8" ry="2" fill="rgba(0,0,0,.25)"/>` +
    `<rect x="-6" y="-4" width="10" height="6" rx="1.5" fill="#c8312a"/><rect x="-1" y="-8" width="5" height="5" rx="1" fill="#8fd0e8" stroke="#c8312a" stroke-width="1.2"/>` +
    `<rect x="-9" y="-2" width="3" height="1.4" fill="#555"/><circle cx="2.5" cy="2.5" r="3.4" fill="#222"/><circle cx="2.5" cy="2.5" r="1.3" fill="#e4b45c"/><circle cx="-4" cy="3.2" r="2" fill="#222"/></g>`
}
const VEH = {
  lastbil: '<g><rect x="-9" y="-2.8" width="12" height="5.6" rx="1" fill="#f4f1ea" stroke="#333" stroke-width=".5"/><rect x="-8" y="-1" width="10" height="2" fill="#e98b2a"/><rect x="3.5" y="-2.6" width="5" height="5.2" rx="1.2" fill="#c8312a"/></g>',
  buss: '<g><rect x="-7.5" y="-3" width="15" height="6" rx="2" fill="#2f6fb3" stroke="#183a60" stroke-width=".5"/><rect x="-6" y="-1.6" width="12" height="3.2" rx="1" fill="#cfe9ff"/></g>',
  tag: '<g><rect x="-7.5" y="-2.8" width="15" height="5.6" rx="2.2" fill="#f4f4f2" stroke="#2b2b2b" stroke-width=".6"/><rect x="-7.5" y="-.6" width="15" height="1.2" fill="#d63f2e"/></g>',
}

// static-ish layer: redrawn when what is owned changes
export function renderWorld(svg, W) {
  const len = 1
  let h = W.rail ? rail(2, 0, 1, len) : ''
  if (W.air) h += airport(W.air === 'building' ? 1 : 2, 1, 2)
  DC_SPOTS.slice(0, W.dc).forEach(([x, y]) => { h += dataCentre(x, y) })
  const n = Math.min(PROTEST2.length, Math.round(W.ang / 8))
  for (let i = 0; i < n; i++) h += protester(PROTEST2[i][0], PROTEST2[i][1], i)
  svg.querySelector('#sites').innerHTML = h
}

// moving things: tractors, trucks, buses, trains, plane. Returns a per-frame update function.
export function vehicles(svg, onTrip) {
  const g = svg.querySelector('#anim')
  const paths = {}
  for (const [k, pts] of Object.entries(ROUTES)) {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    p.setAttribute('d', smooth(pts)); p.setAttribute('fill', 'none')
    svg.querySelector('#routes').appendChild(p)
    paths[k] = { el: p, len: p.getTotalLength() }
  }
  let counts = '', els = {}, tractors = [], plane = null, lastPop = {}
  function rebuild(W) {
    const key = JSON.stringify([W.traktor, W.lastbil, W.buss, W.tag, W.air])
    if (key === counts) return
    counts = key
    let h = ''
    TRACTOR_SPOTS.slice(0, Math.min(W.traktor, TRACTOR_SPOTS.length)).forEach((_, i) => { h += tractor(i) })
    for (const k of ['lastbil', 'buss', 'tag']) {
      const n = Math.min(W[k], MAXV[k])
      for (let i = 0; i < n; i++) h += `<g class="v" data-k="${k}" data-i="${i}" data-n="${n}">${k === 'tag' ? VEH.tag + VEH.tag + VEH.tag : VEH[k]}</g>`
    }
    if (W.air === 'done') h += `<g id="plane"><use href="#pl" fill="rgba(0,0,0,.25)"/><use href="#pl" fill="#fff" stroke="#16221d" stroke-width=".5"/></g>`
    g.innerHTML = h
    tractors = [...g.querySelectorAll('.tractor')]
    els = [...g.querySelectorAll('.v')]
    plane = g.querySelector('#plane')
  }
  const at = (k, s) => paths[k].el.getPointAtLength(Math.max(0, Math.min(paths[k].len, s)))
  const rad = AIR.a * Math.PI / 180, ux = Math.cos(rad), uy = Math.sin(rad)
  return function frame(t, W, still) {
    rebuild(W)
    tractors.forEach((el, i) => {
      const [x, y] = TRACTOR_SPOTS[i], ph = still ? 0 : Math.sin(t / 2600 + i * 1.7), dir = Math.cos(t / 2600 + i * 1.7) >= 0 ? 1 : -1
      el.setAttribute('transform', `translate(${f(x + ph * 9)} ${y}) scale(${still ? 1.3 : dir * 1.3} 1.3)`)
    })
    for (const el of els) {
      const k = el.dataset.k, i = +el.dataset.i, n = +el.dataset.n, L = paths[k].len
      const ph = still ? (i + .5) / n : ((t / PERIOD[k]) + i / n) % 2
      const fwd = ph < 1, u = fwd ? ph : 2 - ph, s0 = u * L
      // trip ends: pop money now and then
      if (!still && (u < .012 || u > .988) && (t - (lastPop[k] || 0)) > 1600) {
        lastPop[k] = t
        const p = at(k, u < .5 ? 0 : L)
        onTrip(k, p.x, p.y)
      }
      const cars = k === 'tag' ? [...el.children] : [el.firstElementChild]
      cars.forEach((c, j) => {
        const s = s0 - (fwd ? 1 : -1) * j * 21, p = at(k, s), q = at(k, s + (fwd ? 1 : -1))
        c.setAttribute('transform', `translate(${f(p.x)} ${f(p.y)}) rotate(${f(Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI)}) scale(1.35)`)
      })
    }
    if (plane) {
      const c = still ? .2 : (t / 11000) % 1
      let u, alt = 0, sc = 1, op = 1
      if (c < .5) { const e = c / .5; u = -AIR.len / 2 + 12 + e * e * (AIR.len - 30) }
      else { const e = (c - .5) / .5; u = AIR.len / 2 - 18 + e * 260; alt = e * 34; sc = 1 + e * .8; op = e > .8 ? (1 - e) * 5 : 1 }
      const x = AIR.x + ux * u, y = AIR.y + uy * u, rot = AIR.a + 90, [shd, body] = plane.children
      shd.setAttribute('transform', `translate(${f(x + alt * .4)} ${f(y + alt * .2)}) rotate(${rot})`)
      body.setAttribute('transform', `translate(${f(x - alt * .3)} ${f(y - alt)}) rotate(${rot}) scale(${f(sc)})`)
      plane.style.opacity = op
    }
  }
}

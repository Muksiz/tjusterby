// Draws the colour themes' pictures (src/tycoon/scenes/*.svg): what is behind the money in Tycoon's panel, behind the council and at the
// foot of the pause menu. One for each theme of src/tycoon/extras.js THEMES, and the panel's own look (original). All are 800 by 360: whoever
// shows one fills its box with it from the bottom right, so the top left is kept calm, for words.   bun scripts/themescenes.js
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'

const W = 800, H = 360, OUT = join(import.meta.dir, '../src/tycoon/scenes')
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647
const n = v => +v.toFixed(1)
const each = (k, f) => Array.from({ length: k }, (_, i) => f(i)).join('')
const P = (d, fill, more = '') => `<path d="${d}" fill="${fill}"${more}/>`
const L = (d, stroke, w = 2, more = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${more}/>`
const R = (x, y, w, h, fill, more = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}"${more}/>`
const C = (x, y, r, fill, more = '') => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}"${more}/>`
const E = (x, y, rx, ry, fill, more = '') => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}"${more}/>`
const op = v => ` opacity="${v}"`
// (stops: [offset, colour, opacity])
const stops = s => s.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')
const down = (id, ...s) => `<linearGradient id="${id}" x2="0" y2="1">${stops(s)}</linearGradient>`
const glow = (id, c, a = .6) => `<radialGradient id="${id}">${stops([[0, c, a], [.35, c, a * .35], [1, c, 0]])}</radialGradient>`
const save = (name, defs, body) => writeFileSync(join(OUT, name + '.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><defs>${defs}</defs>${body}</svg>\n`)
// a ridge of ground, from left to right through the heights given
function ridge(ys, fill) {
  const s = W / (ys.length - 1); let d = `M0 ${H}V${ys[0]}`
  for (let i = 1; i < ys.length; i++) d += `C${n((i - .5) * s)} ${ys[i - 1]} ${n((i - .5) * s)} ${ys[i]} ${n(i * s)} ${ys[i]}`
  return P(d + `V${H}z`, fill)
}
// a spruce in tiers, one side lighter; snow: on its branches
function spruce(x, y, h, dark, light, snow) {
  const k = 5; let a = '', b = '', s = ''
  for (let i = 0; i < k; i++) {
    const t = y - h + i * h * .17, w = h * (.09 + i * .047), e = t + h * .27
    a += `M${n(x)} ${n(t)}L${n(x + w)} ${n(e)}Q${n(x)} ${n(e - h * .05)} ${n(x - w)} ${n(e)}z`
    b += `M${n(x)} ${n(t)}L${n(x + w)} ${n(e)}Q${n(x + w * .5)} ${n(e - h * .03)} ${n(x + w * .15)} ${n(e - h * .03)}z`
    if (snow) s += `M${n(x)} ${n(t)}L${n(x + w * .8)} ${n(t + h * .2)}Q${n(x + w * .3)} ${n(t + h * .13)} ${n(x)} ${n(t + h * .17)}Q${n(x - w * .4)} ${n(t + h * .12)} ${n(x - w * .7)} ${n(t + h * .19)}z`
  }
  return R(x - h * .025, y - h * .1, h * .05, h * .11, dark) + P(a, dark) + P(b, light) + (snow ? P(s, snow) : '')
}
const wood = (r, k, x0, x1, y, lo, hi, dark, light, snow) => each(k, i => spruce(n(x0 + (i + r() * .7) * (x1 - x0) / k), y + r() * 5, lo + r() * (hi - lo), dark, light, snow))
const stars = (r, k, c, y = 190) => each(k, () => { const q = r(); return C(r() * W, r() * y, .6 + q * q * 1.5, c, op(n(.35 + r() * .6))) })
// a wooden house with its white corners, lit windows and a chimney
function house(x, y, w, h, roof, { wall, side, trim, top, lit, win = 2 }) {
  return R(x + w * .68, y - h - roof * .82, w * .1, roof * .6, side) + R(x, y - h, w, h, wall) + each(Math.round(w / 7), i => R(x + i * 7, y - h, 1, h, side))
    + P(`M${x - 6} ${y - h + 2}L${x + 8} ${y - h - roof}H${x + w - 8}L${x + w + 6} ${y - h + 2}z`, top) + each(4, i => L(`M${n(x + 6 - i * 3)} ${n(y - h - roof + 5 + i * roof / 4)}H${n(x + w - 6 + i * 3)}`, side, 1, op(.5)))
    + R(x - 1, y - h, 3, h, trim) + R(x + w - 2, y - h, 3, h, trim) + R(x - 6, y - h, w + 12, 3, trim)
    + each(win, i => { const q = x + w * (i + .5) / win - 7 + (win === 2 ? (i ? 5 : -5) : 0); return R(q - 2, y - h * .72, 18, h * .42, trim) + R(q, y - h * .72 + 2, 14, h * .42 - 4, lit) + L(`M${q + 7} ${n(y - h * .72 + 2)}v${n(h * .42 - 4)}M${q} ${n(y - h * .52)}h14`, trim, 1.4) })
}

// ---------- the panel's own: evening over Tjusterby's fields ----------
{
  const r = rng(11), bale = (x, y, q) => E(x, y + q * .95, q * 1.3, q * .22, '#0b0e0a', op(.6)) + P(`M${x - q * .9} ${y - q}h${q * 1.5}a${q} ${q} 0 0 1 0 ${q * 2}h${-q * 1.5}z`, '#8d7a47') + C(x - q * .8, y, q, '#c2a662') + each(3, i => C(x - q * .8, y, q * (.75 - i * .24), 'none', ` stroke="#8d7a47" stroke-width="${n(q * .09)}"`))
  const birch = (x, y, h) => L(`M${x} ${y}q${h * .03} ${-h * .5} 0 ${-h}M${x} ${n(y - h * .55)}l${h * .14} ${-h * .2}M${x + 1} ${n(y - h * .45)}l${-h * .13} ${-h * .2}`, '#c9c7b4', h * .03) + each(5, i => R(x - h * .012, y - h * (.1 + i * .13), h * .03, 1.5, '#2b2d25'))
    + each(26, () => { const a = r() * 6.3, d = Math.sqrt(r()) * h * .27; return E(x + Math.cos(a) * d * .8, y - h * .84 + Math.sin(a) * d * 1.1, h * .055, h * .04, r() < .4 ? '#a7c080' : r() < .5 ? '#7d9460' : '#5f7549') })
  save('original', down('s', [0, '#13170f'], [.45, '#1d2519'], [.72, '#3d4630'], [.82, '#6b6743']) + glow('m', '#dbbc7f', .5) + down('f', [0, '#4c5233'], [1, '#2a311f']),
    R(0, 0, W, H, 'url(#s)') + stars(r, 34, '#e9e4cd', 150) + C(470, 236, 120, 'url(#m)') + C(470, 240, 26, '#e8cf95')
    + each(5, i => L(`M${360 + i * 31} ${212 + (i % 2) * 14}h${60 + i * 9}`, '#8a8357', 2.4, op(.35)))
    + ridge([250, 238, 252, 240, 248, 236, 246], '#39452f') + wood(r, 46, -10, 810, 262, 18, 36, '#2a3524', '#35422c')
    + ridge([268, 262, 270, 262, 266, 258, 264], 'url(#f)')
    // (the swathes, towards the one who looks)
    + each(13, i => L(`M${420 + (i - 6) * 9} 272Q${n(400 + (i - 6) * 42)} 310 ${n(370 + (i - 6) * 100)} 362`, '#767244', 2, op(.5)))
    // the power line
    + each(5, i => L(`M${120 + i * 62} ${274 - i * 2}v-${52 - i * 5}m-${11 - i} 6h${22 - i * 2}`, '#1a2016', 2.6 - i * .25)) + L('M120 226Q152 238 182 230Q214 241 244 234Q276 243 306 238Q338 246 368 242', '#1a2016', 1)
    + wood(r, 5, 486, 560, 274, 50, 76, '#1f2a1b', '#2b3824')
    + house(560, 280, 76, 34, 26, { wall: '#7c3a2b', side: '#572619', trim: '#d9d0b4', top: '#2b2d2b', lit: '#f4cf7a' }) + C(584, 262, 26, 'url(#m)') + C(616, 262, 26, 'url(#m)')
    + house(650, 284, 92, 40, 36, { wall: '#6a3023', side: '#48200f', trim: '#a59c80', top: '#33332e', lit: '#2c1a12', win: 1 })
    + birch(540, 286, 72) + birch(760, 290, 96) + birch(782, 288, 78)
    + L('M0 300Q170 284 330 296T640 292T800 300', '#1f2618', 1.2) + each(34, i => L(`M${i * 24} ${n(300 - Math.sin(i / 5) * 5)}v-12`, '#1f2618', 2.2))
    // the tractor on its way home, with the lamps on
    + P('M402 306L300 292V326z', '#f4cf7a', op(.2)) + R(404, 292, 34, 15, '#a7493a') + R(426, 276, 22, 20, '#a7493a') + R(429, 279, 15, 11, '#9fb9a6') + R(408, 282, 2.5, 11, '#22261e') + C(436, 308, 12, '#171a13') + C(436, 308, 5, '#dbbc7f') + C(410, 312, 7.5, '#171a13') + C(410, 312, 3, '#dbbc7f') + C(404, 297, 2.5, '#fff2c8')
    + bale(210, 318, 12) + bale(520, 314, 13) + bale(640, 326, 18) + bale(742, 322, 15)
    + ridge([346, 340, 348, 342, 350, 343, 347], '#1b2215') + each(150, () => { const x = r() * W; return L(`M${n(x)} 360q${n(r() * 4 - 2)} -10 ${n(r() * 8 - 4)} -${n(12 + r() * 15)}`, r() < .3 ? '#a7c080' : '#485635', 1.3, op(.7)) }))
}

// ---------- Borgåfjärden: a night of moonlight among the islands ----------
{
  const r = rng(23), gull = (x, y, s) => L(`M${x} ${y}q${s * .5} ${-s * .6} ${s} 0q${s * .5} ${-s * .6} ${s} 0`, '#bcd4e8', 1.6)
  const wave = (y, a, l, fill, o = 0) => { let d = `M-60 ${H}V${y}`; for (let x = -60 + o; x < W + l; x += l) d += `Q${n(x + l / 4)} ${y - a} ${n(x + l / 2)} ${y}T${n(x + l)} ${y}`; return P(d + `V${H}z`, fill) }
  const rock = (x, y, w, h) => P(`M${x} ${y}q${w * .08} ${-h * .8} ${w * .32} ${-h}t${w * .36} ${h * .2}q${w * .2} ${h * .1} ${w * .32} ${h * .8}z`, '#3a5266') + P(`M${x + w * .2} ${n(y - h * .8)}q${w * .2} ${-h * .3} ${w * .45} 0q${-w * .2} ${-h * .02} ${-w * .45} 0z`, '#6c8aa0') + L(`M${x - 6} ${y + 1}h${w + 12}`, '#9fd0ef', 1.5, op(.6))
  save('blatt', down('s', [0, '#071523'], [.5, '#0d2a45'], [.68, '#1d5277'], [.74, '#3f83a5']) + down('w', [0, '#2a6a92'], [.4, '#154a70'], [1, '#0a2740']) + glow('m', '#cfeaff', .55) + glow('l', '#ffd98a', .9) + `<linearGradient id="b" x1="1" x2="0">${stops([[0, '#ffe7ae', .55], [1, '#ffe7ae', 0]])}</linearGradient>`,
    R(0, 0, W, H, 'url(#s)') + stars(r, 60, '#dff0ff', 190) + C(520, 150, 105, 'url(#m)') + C(520, 150, 24, '#eef7ff') + C(512, 144, 4.5, '#cfe2f1') + C(528, 156, 6, '#d5e6f3') + C(523, 139, 2.6, '#cfe2f1')
    + each(4, i => E(350 + i * 105, 196 + (i % 2) * 15, 66, 3.4, '#86b4d2', op(.25)))
    + ridge([262, 256, 262, 254, 258, 250, 256], '#153a55') + wood(r, 50, 0, 800, 264, 9, 20, '#123049', '#1a4260')
    + R(0, 263, W, 97, 'url(#w)')
    // the lighthouse on its skerry
    + P('M655 190L350 160V232z', 'url(#b)') + P('M611 272q12-16 40-17q36-3 62 17z', '#2c4457') + P('M644 258l4-60h16l4 60z', '#e9f1f6') + P('M646 240l1.4-15h17.2l1.4 15zM649 212l.7-10h12.6l.7 10z', '#c8503f') + R(645, 195, 22, 4, '#22384a') + R(649, 184, 14, 11, '#ffe9b4') + P('M646 185q10-15 20 0z', '#c8503f') + C(656, 190, 32, 'url(#l)') + R(654, 246, 5, 9, '#22384a')
    + wave(278, 2.5, 46, '#1b557d') + each(26, i => { const y = 268 + i * 3.4, w = 7 + r() * (10 + i * 1.5); return R(520 - w / 2 + (r() - .5) * (8 + i), y, w, 1.7, '#e3f4ff', ` rx=".8"${op(n(.85 - i * .022))}`) })
    + gull(430, 130, 9) + gull(456, 117, 7) + gull(405, 112, 6)
    // the boat, with its stays, battens and lantern, and its light in the water
    + P('M414 300L414 176Q462 232 470 290z', '#eaf3fa') + P('M414 300L414 176Q440 214 446 292z', '#cfe0ed') + L('M414 205l25 6M414 232l41 8M414 260l50 6', '#a9c3d6', 1.1) + P('M405 190Q398 250 368 294Q390 297 405 295z', '#dbe8f2') + L('M410 303V166M410 168L362 300M410 168L480 300', '#8fa9bc', 1.6) + P('M410 166l17 5-17 5z', '#62b3f5')
    + P('M356 301H486Q478 322 456 324H384Q364 320 356 301z', '#f2f7fa') + P('M360 308H483L479 314H363z', '#62b3f5') + R(425, 293, 34, 9, '#9c6a41', ' rx="2"') + C(474, 296, 14, 'url(#l)') + C(474, 296, 2, '#fff3cf')
    + each(9, i => R(392 + Math.sin(i * 1.9) * 12, 326 + i * 3.6, 58 - i * 5.5, 1.8, '#dfeefa', ` rx=".9"${op(n(.5 - i * .045))}`))
    + wave(318, 4, 84, '#154a70', -20) + each(30, () => L(`M${n(r() * 800)} ${n(284 + r() * 40)}h${n(8 + r() * 22)}`, '#7fc0e8', 1.2, op(.35)))
    // the shore: a boathouse on its jetty
    + P('M640 360Q664 314 720 309T800 300V360z', '#1d3547') + wood(r, 6, 716, 800, 312, 52, 84, '#10283a', '#1b3d55')
    + house(690, 320, 62, 28, 23, { wall: '#963f34', side: '#6a2922', trim: '#e6eef3', top: '#26333d', lit: '#ffd98a' }) + C(708, 306, 24, 'url(#l)') + C(740, 306, 24, 'url(#l)')
    + R(600, 322, 96, 5, '#8a6a4c') + each(6, i => R(604 + i * 17, 322, 3.6, 21, '#5d452f')) + C(604, 316, 14, 'url(#l)') + R(603, 313, 2.4, 9, '#33261a')
    + rock(214, 332, 62, 15) + rock(268, 335, 34, 8) + wave(338, 5, 104, '#0e3554', -40) + rock(548, 352, 62, 17) + wave(351, 4, 72, '#0a2943', -10))
}

// ---------- Norrsken: northern lights over a frozen lake ----------
{
  const r = rng(5)
  const band = (y, a, h, id, o) => { let p = ''; for (let x = -10; x <= 810; x += 5) { const q = y + Math.sin(x / 118 + a) * 30 + Math.sin(x / 47 + a * 2) * 10, t = h * (.62 + .24 * Math.sin(x / 31 + a) + .2 * Math.sin(x / 9 + a * 3)); p += R(x, q - t, 5.6, t, `url(#${id})`) } return `<g opacity="${o}" filter="url(#soft)">${p}</g>` }
  const sky = band(150, .4, 130, 'v', .75) + band(182, 2.4, 138, 'g', 1) + band(218, 4.1, 92, 'g', .7)
  save('norrsken', down('s', [0, '#0c0820'], [.5, '#171138'], [.72, '#27225a']) + down('g', [0, '#c8a6ff', 0], [.4, '#a98cf5', .28], [.8, '#4fe0b0', .6], [.95, '#b5ffdc', .9], [1, '#5fe3ad', 0]) + down('v', [0, '#ff9be0', 0], [.55, '#c079f2', .4], [.95, '#7fa8ff', .5], [1, '#7fa8ff', 0]) + down('i', [0, '#3b6f86'], [.5, '#2b3a70'], [1, '#191542']) + glow('l', '#ffcf7d', .9) + '<filter id="soft" x="-5%" y="-10%" width="110%" height="120%"><feGaussianBlur stdDeviation="2.6 1.1"/></filter>',
    R(0, 0, W, H, 'url(#s)') + stars(r, 120, '#f0edff', 215) + each(4, i => { const x = [610, 92, 333, 742][i], y = [64, 48, 88, 128][i]; return L(`M${x - 5} ${y}h10M${x} ${y - 5}v10`, '#fff', 1, op(.8)) }) + L('M250 42l-38 19', '#fff', 1.6, op(.75)) + sky
    // the fells, lit from above
    + P('M0 262L70 226L120 244L196 200L262 238L330 214L402 246L486 190L552 226L612 204L690 240L748 216L800 236V280H0z', '#2c2963') + P('M196 200L262 238L226 232L212 244L196 224L172 240L150 226zM486 190L552 226L520 224L500 240L484 216L458 234L440 218zM612 204L660 226L632 224L614 234L596 214zM70 226L102 237L78 240L58 234zM748 216L784 230L756 232L736 224z', '#8f9fd8', op(.75))
    + wood(r, 64, -5, 805, 270, 14, 30, '#141033', '#1f1a4a')
    + R(0, 268, W, 92, 'url(#i)') + `<g transform="translate(0 536) scale(1 -1)" opacity=".28"><g transform="translate(0 84) scale(1 .68)">${band(218, 4.1, 70, 'g', 1)}</g></g>` + each(26, () => L(`M${n(r() * 800)} ${n(274 + r() * 50)}h${n(20 + r() * 60)}`, '#a9e9dc', 1, op(.25)))
    + L('M180 292l60 14 34-7 52 20M240 306l-16 22M470 286l40 16 62-4M510 302l-12 26', '#bfe6ee', 1.1, op(.4))
    // the cabin on the shore, with smoke and its light on the snow
    + P('M430 360Q470 312 560 306T800 292V360z', '#8c93cf') + P('M430 360Q480 322 580 316T800 306V360z', '#6a6db3') + wood(r, 5, 486, 575, 318, 56, 92, '#171238', '#272160', '#b8bfee')
    + L('M655 236q-9-12 1-22t-3-22q-9-13 5-27', '#cfcaea', 6, op(.3)) + house(590, 314, 78, 34, 30, { wall: '#4a3352', side: '#33223e', trim: '#8376a8', top: '#dfe3fb', lit: '#ffd07f' }) + C(612, 294, 34, 'url(#l)') + C(648, 294, 34, 'url(#l)') + P('M598 318h26l14 22h-52zM636 318h24l22 20h-44z', '#ffcf7d', op(.28))
    + wood(r, 7, 686, 800, 322, 66, 124, '#171238', '#272160', '#b8bfee')
    + each(7, i => E(560 - i * 17, 326 + i * 4.4, 3.6, 1.6, '#4c4b92'))
    + P('M0 360V334Q120 314 240 338T470 350L480 360z', '#565aa6') + wood(r, 6, 0, 176, 344, 50, 98, '#120e30', '#211b52', '#a4addf')
    + each(40, () => C(r() * 800, 300 + r() * 58, .8 + r(), '#fff', op(.5))))
}

// ---------- Simhallen: the pool in the morning ----------
{
  const r = rng(31), water = 262
  const palm = (x, y, s) => P(`M${x - 11 * s} ${y - 20 * s}h${22 * s}l${-3.4 * s} ${20 * s}h${-15 * s}z`, '#d9704f') + R(x - 12.5 * s, y - 23 * s, 25 * s, 5 * s, '#e88a69') + L(`M${x} ${y - 22 * s}q${3 * s} ${-18 * s} 0 ${-36 * s}`, '#8a6b4d', 3.4 * s)
    + each(9, i => { const a = (-168 + i * 19.5) * Math.PI / 180, q = 31 * s, ex = x + Math.cos(a) * q, ey = y - 58 * s + Math.sin(a) * q * .8 + 11 * s; return P(`M${n(x)} ${n(y - 58 * s)}Q${n(x + Math.cos(a) * q * .6)} ${n(y - 76 * s + Math.sin(a) * q * .5)} ${n(ex)} ${n(ey)}Q${n(x + Math.cos(a) * q * .5)} ${n(y - 62 * s + Math.sin(a) * q * .4)} ${n(x)} ${n(y - 58 * s)}z`, i % 2 ? '#3d8f6a' : '#56a67c') })
  const arch = x => { const w = 66, t = 92, b = 218; return P(`M${x - 5} ${b + 4}V${t + 33}a${w / 2 + 5} ${w / 2 + 5} 0 0 1 ${w + 10} 0V${b + 4}z`, '#fff') + `<g clip-path="url(#a${x})">` + R(x, t - 10, w, 140, 'url(#d)') + C(x + 44, 142, 11, '#fff3cd', op(.9)) + each(4, i => spruce(x + 6 + i * 19, b + 2, 36 + (i * 37 + x) % 24, '#8fbdb4', '#a6cdc4')) + R(x, b - 8, w, 10, '#c5e0d3') + P(`M${x - 4} ${b}L${x + 34} ${t - 6}h12L${x + 10} ${b}z`, '#fff', op(.3)) + '</g>' + L(`M${x + w / 2} ${t}V${b}M${x} ${t + 42}h${w}M${x} ${t + 84}h${w}`, '#fff', 3) + R(x - 9, b + 2, w + 18, 5, '#d5dbe4') }
  const XS = [18, 114, 210, 306, 402, 498, 594, 690]
  const rope = (y, k, w) => { const x0 = 400 + k * 110, step = w + 3; let o = ''; for (let i = 0; x0 + i * step < W + 20; i++) o += R(-20 + i * step, y, w, w * .36, Math.floor(i / 2) % 2 ? '#fff' : '#e0485a', ` rx="${n(w * .18)}"`); return L(`M0 ${n(y + w * .36 + 2)}H800`, '#0d6f78', 2, op(.25)) + o }
  save('simhall', down('d', [0, '#bfe3ee'], [1, '#f3f7ea']) + down('w', [0, '#7fd3d2'], [.45, '#36aab0'], [1, '#128087']) + glow('l', '#fff6d6', .9) + XS.map(x => `<clipPath id="a${x}"><path d="M${x} 218V125a33 33 0 0 1 66 0V218z"/></clipPath>`).join(''),
    R(0, 0, W, H, '#e6e9f0') + each(5, i => R(0, 20 + i * 12, W, 1, '#d7dbe5')) + XS.map(arch).join('')
    // the tiled wall, with a band of colour
    + R(0, 226, W, 24, '#f6f8fb') + each(67, i => R(i * 12, 226, 1, 24, '#dfe4ec')) + R(0, 238, W, 1, '#dfe4ec') + each(67, i => R(i * 12 + 1, 230, 11, 5, ['#179299', '#5cc0bf', '#e0485a', '#5cc0bf'][i % 4], op(.75)))
    + each(4, i => { const x = 101 + i * 192; return L(`M${x} 0V58`, '#a3aabb', 1.6) + C(x, 74, 34, 'url(#l)') + P(`M${x - 15} 72q0-15 15-15t15 15z`, '#179299') + E(x, 72, 15, 3, '#fff6d6') })
    + C(677, 92, 13, '#fff', ' stroke="#4c4f69" stroke-width="2.4"') + L('M677 92v-8M677 92l6 3', '#4c4f69', 1.8)
    // the edge
    + R(0, 250, W, 13, '#fff') + R(0, 259, W, 4, '#c9d1dc') + R(0, water, W, H - water, 'url(#w)')
    + each(15, i => L(`M${400 + (i - 7) * 48} ${water}L${400 + (i - 7) * 125} 360`, '#e9ffff', 1, op(.2))) + each(5, i => L(`M0 ${n(water + 8 + i * i * 4.6)}H800`, '#e9ffff', 1, op(.2)))
    + each(4, i => P(`M${140 + i * 190} ${water}h42l-70 98h-76z`, '#f1ffff', op(.13)))
    + each(44, () => { const y = 268 + r() * 88, w = 6 + (y - 260) * .28; return L(`M${n(r() * 800)} ${n(y)}q${n(w / 2)} ${n(-w * .18)} ${n(w)} 0t${n(w)} 0`, '#e2ffff', 1.3, op(.55)) })
    + rope(274, 0, 9) + rope(300, 0, 14) + rope(338, 0, 21)
    // the slide, turning down into the water
    + L('M742 250V120M774 250V120', '#9aa2b4', 5) + each(9, i => L(`M742 ${134 + i * 13}h32`, '#9aa2b4', 2.4)) + R(728, 114, 60, 7, '#4c4f69', ' rx="2"') + L('M732 114V94H784V114', '#9aa2b4', 3)
    + L('M732 124C650 126 640 168 700 176S726 214 660 218S612 246 596 268', '#a62d3c', 19) + L('M732 121C650 123 640 165 700 173S726 211 660 215S612 243 596 265', '#e0485a', 16) + L('M732 118C652 120 644 161 700 169S722 207 658 211S608 240 594 261', '#ff8a92', 5) + each(6, i => C(583 + i * 5.5, 268 - (i % 3) * 5, 2.4 - (i % 2) * .7, '#fff'))
    // the diving boards
    + L('M432 252V150M456 252V150', '#7d869b', 5) + each(7, i => L(`M432 ${164 + i * 13}h24`, '#7d869b', 2.4)) + R(372, 146, 92, 6, '#179299', ' rx="3"') + R(372, 146, 20, 6, '#5cc0bf', ' rx="3"') + L('M420 146v-22h40v22', '#7d869b', 2.6) + R(360, 208, 76, 5, '#179299', ' rx="2.5"')
    // somebody about to jump
    + C(385, 109, 5.4, '#e7b492') + P('M379.6 108a5.4 5.4 0 0 1 10.8 0z', '#e0485a') + L('M385 116v14M385 117l-9 10M385 117l9 9', '#e7b492', 4.4) + L('M383 131l-1 13M387 131l1 13', '#e7b492', 3.8) + R(381, 126, 8, 7, '#4c4f69', ' rx="2"')
    + palm(338, 256, .95) + palm(506, 255, 1.05) + C(560, 238, 8, 'none', ' stroke="#e0485a" stroke-width="5"') + C(560, 238, 8, 'none', ' stroke="#fff" stroke-width="5" stroke-dasharray="6.3 6.3"')
    // the swimmers in their lanes
    + [[270, 322, 1.25, '#f3b63a'], [505, 291, .8, '#4c4f69'], [670, 324, 1.2, '#179299']].map(([x, y, s, c]) => E(x + 20 * s, y + 5 * s, 30 * s, 4 * s, '#e8ffff', op(.5)) + C(x, y, 7 * s, '#e7b492') + P(`M${n(x - 7 * s)} ${y}a${n(7 * s)} ${n(7 * s)} 0 0 1 ${n(14 * s)} 0z`, c) + L(`M${x + 10 * s} ${y + 3 * s}q${7 * s} ${-19 * s} ${17 * s} ${-10 * s}`, '#e7b492', 4.4 * s)).join(''))
}

// ---------- Guld: art deco, a city of gold ----------
{
  const cx = 560, base = 318, q = (a, d) => `${n(cx + Math.sin(a) * d)} ${n(base - Math.cos(a) * d)}`
  const ray = (i, k, d0, d1, w, f, o) => { const a = (i - (k - 1) / 2) / (k - 1) * Math.PI; return P(`M${q(a - w * .4, d0)}L${q(a - w, d1)}L${q(a + w, d1)}L${q(a + w * .4, d0)}z`, f, op(o)) }
  // (a tower in steps: [half its width, its height] from the widest)
  const tower = (x, steps, f = 'url(#t)') => steps.map(([w, h], i) => R(x - w, base - h, w * 2, h, f) + R(x - w, base - h, w * 2, 2.4, '#ffe9a8') + each(Math.floor(w * 2 / 9), j => R(x - w + 4 + j * 9, base - h + 8, 2.6, (i < steps.length - 1 ? h - steps[i + 1][1] : h) > 0 ? h - 12 : h - 16, '#3b2a08', op(.5)))).join('')
  const coins = (x, k, s = 1) => each(k, i => { const y = 344 - i * 7 * s, dx = Math.sin(i * 2.3 + x) * 2; return P(`M${n(x - 17 * s + dx)} ${n(y)}v${6 * s}a${17 * s} ${5 * s} 0 0 0 ${34 * s} 0v${-6 * s}z`, '#a87a1c') + each(7, j => R(x - 14 * s + dx + j * 4.5 * s, y + 3 * s, 1, 5 * s, '#6d4c0c')) + E(x + dx, y, 17 * s, 5 * s, '#ffd966') + E(x + dx, y, 12 * s, 3.2 * s, 'none', ' stroke="#b98a24" stroke-width="1.2"') })
  save('guld', down('s', [0, '#110b02'], [.6, '#241804'], [1, '#3b2807']) + `<linearGradient id="t">${stops([[0, '#8a6418'], [.4, '#f0c65a'], [.55, '#ffe9a8'], [.75, '#c99630'], [1, '#6d4c0c']])}</linearGradient><linearGradient id="u">${stops([[0, '#4a3409'], [.5, '#8a6618'], [1, '#3b2807']])}</linearGradient>` + glow('m', '#ffd966', .6),
    R(0, 0, W, H, 'url(#s)')
    // the pattern of scales
    + each(7, j => each(21, i => { const x = i * 40 + (j % 2) * 20, y = 26 + j * 20; return [18, 12, 6].map(d => C(x, y, d, 'none', ' stroke="#ffcf4a" stroke-width="1"' + op(n(.05 + j * .012)))).join('') }))
    + C(cx, base, 290, 'url(#m)') + each(25, i => ray(i, 25, 96, i % 2 ? 214 : 282, i % 2 ? .016 : .027, i % 2 ? '#c99630' : '#ffcf4a', i % 2 ? .5 : .62)) + each(24, i => { const a = (i - 11.5) / 24 * Math.PI; return `<circle cx="${q(a, 232).split(' ')[0]}" cy="${q(a, 232).split(' ')[1]}" r="2.6" fill="#ffe9a8" opacity=".75"/>` })
    + [96, 90, 78].map((d, i) => `<path d="M${cx - d} ${base}a${d} ${d} 0 0 1 ${d * 2} 0" fill="${i === 2 ? '#241804' : 'none'}" stroke="#ffcf4a" stroke-width="${[3, 1.2, 2][i]}"/>`).join('')
    // the towers behind, then those in front
    + [[322, 30, 96], [372, 22, 128], [448, 26, 112], [668, 24, 120], [716, 30, 98], [770, 26, 132], [270, 24, 66]].map(([x, w, h]) => tower(x, [[w, h * .7], [w * .66, h * .9], [w * .3, h]], 'url(#u)')).join('')
    + tower(560, [[40, 84], [31, 136], [21, 172], [11, 196]]) + P('M549 122h22L562 74h-4z', 'url(#t)') + L('M560 76V44', '#ffe9a8', 2.4) + C(560, 44, 3.6, '#fff3c9') + C(560, 44, 24, 'url(#m)')
    + [0, 1, 2].map(i => `<path d="M${542 + i * 6} 146a${18 - i * 6} ${18 - i * 6} 0 0 1 ${36 - i * 12} 0" fill="none" stroke="#3b2a08" stroke-width="1.6"/>`).join('')
    + tower(490, [[23, 92], [14, 118], [6, 136]]) + tower(630, [[23, 92], [14, 118], [6, 136]]) + tower(414, [[20, 66], [12, 84]]) + tower(708, [[20, 66], [12, 84]])
    + R(546, 284, 28, 34, '#2a1c05') + P('M546 284a14 14 0 0 1 28 0z', '#ffe9a8') + L('M560 284v34M560 284l-9-8M560 284l9-8', '#8a6418', 1.6)
    // the street, its frieze and the money
    + R(0, base, W, 42, '#1a1103') + R(0, base, W, 3, '#ffe9a8') + R(0, base + 6, W, 1.4, '#c99630') + each(41, i => P(`M${i * 20} ${base + 24}l10-13 10 13zM${i * 20 + 4} ${base + 24}l6-8 6 8z`, i % 2 ? '#c99630' : '#8a6418', op(.75))) + R(0, base + 26, W, 1.4, '#c99630') + R(0, H - 4, W, 4, '#ffcf4a')
    + coins(300, 4, .95) + coins(338, 7) + coins(376, 3, 1.05) + coins(742, 8) + coins(780, 5, 1.05) + coins(704, 3, .9))
}

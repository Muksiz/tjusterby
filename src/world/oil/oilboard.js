// The area map that hangs in Näste's houses (oilfurniture.js board 'sitemap0'...), drawn from the same areas as the pause
// menu's map (oilmap.js), so that it shows the refinery as it stands. East is up, so that the long site fills a wide board.
// What Näste keeps quiet about isn't on it. The layout needs no DOM; paintSiteBoard draws it on a canvas for
// assets/oil/panels.js.
import { placeNames, reach } from '../../story/mapsheet.js'
import { NASTE_CSS } from '../refineryplan.js'
import { storyIs } from './oilground.js'
import { AREAS, GROUND } from './oilmap.js'

// (never on it: what isn't on any drawing, and a tank that is something else, which stands among the rest as a tank)
const SECRET = ['under', 'sauna'], STORY = ['store', 'bridge']
// what the board shows of the world, in metres: the fence with a margin, and in the east the jetty and the ship
const VIEW = { x0: -240, x1: 400, z0: -470, z1: 472 }
// long names, with where they may be broken
const BROKEN = { park: 'Lastbils- parkeringen', lab: 'Forsknings- laboratoriet', shed8: 'Utrustnings- förrådet' }
export const HERE = 'DU ÄR HÄR'

// w by h: the board in px; at: where it hangs, { x, z }; wide(text, px): how wide a text is
// returns { shapes (in px, in the order they are drawn), names: placeNames' own, dot: [x, y], here: { x, y, px }, k }
export function siteBoard(w, h, at, wide) {
  const top = h * .1, k = Math.min(w / (VIEW.z1 - VIEW.z0), (h - top) / (VIEW.x1 - VIEW.x0)), left = (w - k * (VIEW.z1 - VIEW.z0)) / 2
  const to = ([x, z]) => [left + (z - VIEW.z0) * k, h - (x - VIEW.x0) * k]
  const put = q => q.c ? { ...q, c: [...to(q.c), q.c[2] * k] } : { ...q, p: q.p.map(to), ...(q.w ? { w: q.w * k } : {}) }
  const areas = AREAS.filter(a => !SECRET.includes(a.id) && (storyIs() || !STORY.includes(a.id))).sort((a, b) => !!a.high - !!b.high).map(a => ({ ...a, shapes: a.shapes.map(put) }))
  const dot = to([at.x, at.z]), px = h * .034, tw = wide(HERE, px), here = { x: dot[0], y: dot[1] + h * .045, px }
  // (several units and tank yards share a name: it is said once, and no other name stands on them)
  const once = (a, i) => a.id !== 'old' && areas.findIndex(b => b.name === a.name) === i, flat = areas.filter(a => !a.line)
  const names = placeNames(areas.filter((a, i) => !a.line && once(a, i)).map(a => ({ id: a.id, name: BROKEN[a.id] ?? a.name, box: reach(a.shapes) })), {
    wide, size: { w, h }, beside: true,
    taken: [[0, w, 0, top], [dot[0] - 12, dot[0] + 12, dot[1] - 12, dot[1] + 12], [here.x - tw / 2 - 4, here.x + tw / 2 + 4, here.y - px * .7, here.y + px * .7], ...flat.filter(a => a.id !== 'old' && !once(a, areas.indexOf(a))).map(a => reach(a.shapes))],
  }).map(n => ({ ...n, lines: n.lines.map(t => t.replace('- ', '')) }))
  return { shapes: [...GROUND.map(put), ...areas.flatMap(a => a.shapes)], names, dot, here, k }
}

const LOOK = { water: '#9cc3d6', yard: '#dcd9cb', road: '#ffffff', floor: '#c9c4b2', thing: '#f7f5ee', green: '#bcd0a6', way: '#e2c46a', wall: '#8b9296' }
const EDGE = { yard: '#8b9296', floor: '#9a9584', thing: '#7f8a86' }
export function paintSiteBoard(g, w, h, at) {
  const font = (px, bold) => { g.font = `${bold} ${px}px Rubik, sans-serif` }, wide = (t, px) => { font(px, 700); return g.measureText(t).width }
  const { shapes, names, dot, here, k } = siteBoard(w, h, at, wide)
  g.fillStyle = '#dfe8d8'; g.fillRect(0, 0, w, h); g.lineJoin = 'round'
  for (const q of shapes) {
    g.beginPath(); if (q.c) g.arc(...q.c, 0, 7); else q.p.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p))
    if (q.s === 'way' || q.s === 'wall') { g.strokeStyle = LOOK[q.s]; g.lineWidth = Math.max(1, q.w ?? 0); g.stroke(); continue }
    g.closePath(); g.fillStyle = LOOK[q.s]; g.fill(); if (EDGE[q.s]) { g.strokeStyle = EDGE[q.s]; g.lineWidth = q.s === 'yard' ? 2 : 1; g.stroke() }
  }
  const say = (t, x, y, px, c, bold, align = 'center') => { font(px, bold); g.textAlign = align; g.textBaseline = 'middle'; g.lineWidth = px * .28; g.strokeStyle = '#ffffffcc'; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y) }
  for (const n of names) { g.save(); g.translate(n.x, n.y); if (n.turned) g.rotate(-Math.PI / 2); n.lines.forEach((t, i) => say(t, 0, (i - (n.lines.length - 1) / 2) * n.px * 1.2, n.px, '#22262a', 700)); g.restore() }
  say('NÄSTE SKÖLDVIK · OMRÅDESKARTA', w * .03, h * .055, h * .045, NASTE_CSS, 800, 'left')
  // north is to the left
  const nx = w * .93, ny = h * .055, l = h * .035
  g.fillStyle = '#22262a'; g.beginPath(); g.moveTo(nx - l, ny); g.lineTo(nx, ny - l * .45); g.lineTo(nx, ny + l * .45); g.fill(); g.fillRect(nx - 1, ny - l * .1, l, l * .2); say('N', nx - l * 1.6, ny, h * .045, '#22262a', 800)
  // a scale of 100 metres
  g.fillRect(w * .76, ny + l * .3, 100 * k, 2); say('100 m', w * .76 + 50 * k, ny - l * .2, h * .03, '#22262a', 600)
  g.fillStyle = '#b8291f'; g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); g.arc(...dot, h * .017, 0, 7); g.fill(); g.stroke(); say(HERE, here.x, here.y, here.px, '#b8291f', 800)
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'
}

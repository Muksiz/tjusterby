// The map check's text (src/devtools/mapcheck.js), once its edits are in the map editor's file (scripts/takeedits.js): the same
// edits still lie in the browser they were made in, and must not be made twice. taken.json holds a stamp of each text
// taken in: how many edits of each kind it had, their sum, and its marks'. A browser whose edits begin with those drops
// them, and keeps what was done since. No DOM.
import { editsOf } from './mapedit.js'

const LISTS = ['roads', 'houses', 'lanes']
// (FNV-1a, 32 bits)
const sum = text => { let h = 0x811c9dc5; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0; return h.toString(16) }
export const markKey = (text, pts) => sum(JSON.stringify([text, pts]))
// text: the map check's, parsed
export function stampOf({ problem = [], ändringar = {} }) {
  const E = editsOf('main', ändringar)
  return { ...Object.fromEntries(LISTS.map(k => [k, E[k].length])), sum: sum(JSON.stringify(LISTS.map(k => E[k]))), marks: problem.map(p => markKey(p.text, p.punkter)) }
}
// the browser's edits less those taken in, one text after another
export function lessTaken(local, stamps) {
  for (const t of stamps) {
    const E = editsOf('main', local)
    if (!LISTS.some(k => t[k]) || LISTS.some(k => E[k].length < t[k]) || sum(JSON.stringify(LISTS.map(k => E[k].slice(0, t[k])))) !== t.sum) continue
    local = { ...local, main: Object.fromEntries(LISTS.map(k => [k, E[k].slice(t[k])])) }
  }
  return local
}
export const marksLeft = (marks, stamps) => { const gone = new Set(stamps.flatMap(t => t.marks)); return marks.filter(k => !gone.has(markKey(k.text, k.pts))) }

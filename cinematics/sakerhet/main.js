// The safety film the player watches in the changing room: one drawing for each joke, the narrator's words under it. The
// order, the lines and the sounds are plan.js's; frame(t) shows any moment by itself.
import { caption, rostrum } from '../arkivet-lib/print.js'
import * as people from './people.js'
import { cuts, scenes } from './plan.js'
import { soundtrack } from './sound.js'
import * as tanks from './tanks.js'
import * as work from './work.js'

const drawings = { ...work, ...people, ...tanks }
function draw(c, time) {
  const s = scenes.findLast(q => time >= q.start - 1e-6), t = time - s.start
  c.save(); drawings[s.id](c, t); c.restore()
  for (const [from, to, ...rows] of s.lines) if (t >= from && t < to) caption(c, rows)
}
export async function init(size) {
  return { ...(await rostrum(size, Object.values(cuts), draw)), audio: soundtrack }
}

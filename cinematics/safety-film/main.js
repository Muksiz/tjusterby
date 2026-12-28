// The changing-room film plays one drawing at a time, with the timing and sound cues in plan.js.
import { rostrum } from '../arkivet-lib/print.js'
import * as people from './people.js'
import { cuts, scenes } from './plan.js'
import { soundtrack } from './sound.js'
import * as tanks from './tanks.js'
import * as work from './work.js'

const drawings = { ...work, ...people, ...tanks }
function draw(c, time) {
  const s = scenes.findLast(q => time >= q.start - 1e-6), t = time - s.start
  c.save(); drawings[s.id](c, t); c.restore()
}
export async function init(size) {
  return { ...(await rostrum(size, Object.values(cuts), draw)), audio: soundtrack }
}

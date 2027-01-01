// A board's heights, ground colours and shores worked out from its files, a few seconds of plain array work: here, or in
// a worker while the game runs on (boardworker.js, issue #376). No DOM, no three.js.
import { makeGrid, unpackHeights, smoothShoreHeights, wetness } from './ground.js'
import { paintColours, KIND_ALPHA } from './paint.js'
import { ALPHA } from '../map/style.js'

// the height grid in hundredths of a unit (big), rough shorelines smoothed selectively
export function boardHeights(meta, height, wlev) {
  const H = meta.height
  return smoothShoreHeights(unpackHeights(height, H.w, H.d, false), H, { data: wlev, ...meta.water })
}
export const boardWetness = (idx, G) => wetness(k => KIND_ALPHA[idx[k]] === ALPHA.water, G.w, G.h)

// the colours and the shores alone, from the kinds as the game has changed them (the main map's) and the heights above
const painted = ({ meta: { height, ground: G }, heights, idx }) => {
  const at = makeGrid(height, heights, .01).at
  return { colours: paintColours(idx, G.w, G.h, G.x0, G.z0, (x, z) => Math.max(0, -at(x, z))), wet: boardWetness(idx, G) }
}
// one of a worker's jobs (boardworker.js): part 'heights' or 'paint' for a board the game changes in between, else all of it
export const boardJob = job => job.part === 'heights' ? { heights: boardHeights(job.meta, job.height, job.wlev) } : job.part === 'paint' ? painted(job) : boardData(job)

// all of it: { heights, colours, wet }, for a board whose ground nothing changes before it is painted (Lovisa's)
export function boardData({ meta, height, wlev, idx }) {
  const heights = boardHeights(meta, height, wlev)
  return { heights, ...painted({ meta, heights, idx }) }
}

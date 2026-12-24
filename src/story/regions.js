// The parts of the map the player explores one by one (docs/story-mode.md), in the map's units. They share their borders and
// cover the whole board. No DOM (tests/story.test.js).
import { MAPS } from '../world/scale.js'

const { x0, z0, x1, z1 } = MAPS.main
// the borders: from Hindhår's woods down west of Borgå and out between Sköldvik and Emsalö; round Borgå; down east of Emsalö
const WEST = [[1175, z0], [1190, 150], [1215, 330], [1190, 520], [1150, 700], [1120, 900], [1130, 1120]], FJORD = [[1125, 1400], [1105, 1700], [1090, 2000], [1040, 2250], [1000, z1]]
// between Tjusterby and Sköldvik: south of Kullo and Åminsby, and out through the bay
const BAY = [[x0, 1290], [100, 1240], [300, 1265], [520, 1240], [740, 1235], [930, 1215]]
const SOUTH = [[1330, 1230], [1560, 1130]], RIVER = [[1800, 900], [1960, 760], [2150, 600], [2250, z0]], SOUND = [[1600, 1400], [1640, 1600], [1720, 1900], [1750, z1]]
export const REGIONS = [
  { id: 'vast', name: 'Tjusterby', poly: [[x0, z0], ...WEST, ...[...BAY].reverse()] },
  { id: 'skoldvik', name: 'Sköldvik', poly: [...BAY, WEST.at(-1), ...FJORD, [x0, z1]] },
  { id: 'borga', name: 'Borgå', poly: [...WEST, ...SOUTH, ...RIVER] },
  { id: 'emsalo', name: 'Emsalö', poly: [WEST.at(-1), ...SOUTH, ...SOUND, ...[...FJORD].reverse()] },
  { id: 'ost', name: 'Östra skärgården', poly: [RIVER.at(-1), [x1, z0], [x1, z1], ...[...SOUND].reverse(), SOUTH.at(-1), ...RIVER.slice(0, -1)] },
]
export const RECT = { x0, z0, x1, z1 }

const within = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c }
export const regionAt = (x, z) => REGIONS.find(r => within(r.poly, x, z)) ?? null
export const explored = (open, x, z) => open.includes(regionAt(x, z)?.id)
// what the levels finished (state.js completedRegions) open of Tjusterby Tycoon: there is something to build once the first one is
export const tycoonOpen = clear => clear.includes('skoldvik')

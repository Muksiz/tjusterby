// A pool of scenes for trailer 2 (README.md): each stands on its own, with no song, no order and no motif between them. The film
// plays them one after another so that the review commands work. To cut one in elsewhere, take its set from main.js.
// Each row: shot, seconds, what it shows, and samples within one frame's exposure for shots that move fast (main.js).
const list = [
  // the road here, from the git history
  ['vagen', 12, 'The road from the first map to today', 4],
  ['staden', 8, 'A tower for each day, a window for each commit'],
  ['kartan', 8, 'The real map draws itself'],
  ['buggar', 7.5, 'Bugs on parade'],
  ['forradet', 7, 'Where removed things go'],
  // the game
  ['wheelie', 5, 'The S1000RR on one wheel', 5],
  ['avant', 5.5, 'The Avant sideways on snow', 4],
  ['garaget', 7.5, 'Everything one can drive'],
  ['borga', 7, 'Old Borgå from the river'],
  ['pressen', 6, 'Borgåbladet goes to press'],
  // drawn by the game's own renderer, in its own places
  ['parkour', 7.5, 'A run through the simhall'],
  ['karnan', 7, 'GEM-1 finds its core'],
  ['flykten', 7.5, 'Out from Emsalö by night'],
  // Four beats per 1.5 seconds before the Slam edit retimes the picture.
  ['balar', 3, 'Six bales on the beat'],
  ['skorden', 3, 'Five tractors in formation'],
  ['kon', 1.5, 'The cow watches the express'],
  ['ostbanan', 3, 'The first train to Lovisa', 2],
  ['signalen', 1.5, 'Red to green', 2],
  ['duellen', 3, 'The M5 catches the Supra', 6],
  ['fartkamera', 1.5, 'The police camera gets them both', 6],
  ['sedlar', 3, 'The Family money multiplies'],
  ['valet', 3, 'Two launch keys, one for each route'],
  ['serverhallen', 3, 'The servers sound the alarm', 2],
  ['masken', 10.5, 'Something moves under Box Schakt', 2],
  ['kuppen', 3, 'The 103 euro heist'],
  ['vittnet', 3, 'The fourth suspect'],
  ['festen', 4.5, 'The night shift afterparty'],
  ['historien', 12, 'Eight milestones from the December builds'],
  ['smallen', 4.5, 'The indestructible bollard', 2],
  ['omkorning', 3, 'Through the middle on one wheel', 6],
  ['brytning', 3, 'The tractor breaks through', 2],
  ['svall', 3, 'Across the wake of Eagle S', 2],
  ['varv', 2.25, 'Up to the shift light'],
  ['fikat', 3, 'Coffee break at Box Schakt', 3],
  ['bakhjul', 2.25, 'Alongside the rear tyre under the E18 bridge', 6],
]
let at = 0
export const cuts = list.map(([name, seconds, label, blur = 1]) => ({ name, label, blur, start: at, end: at += seconds }))
export const shotAt = t => cuts.find(c => t < c.end) ?? cuts.at(-1)

export default {
  duration: at,
  fps: 30,
  size: [1920, 1080],
  shots: Object.fromEntries(cuts.map(c => [c.name, [c.start, c.end]])),
  beats: cuts.flatMap(c => [.06, .35, .65, .94].map(k => [c.start + k * (c.end - c.start), c.label])),
}

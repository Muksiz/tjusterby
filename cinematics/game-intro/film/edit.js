// Picture lock at 30 fps. mix.js follows the same winter trim and instrumental edit.
import { FILMED } from '../../../src/world/glide.js'

export const DRIVE_IN = 48 / 30
// The last scene is the game's own map (glide.js): how long the film has it is the game's to say.
const GLIDE = 3130
export const END = GLIDE / 30 + FILMED
// In frames from the start of the film, then shot, label, optional scene and length and start within its move.
const cut = [
  [191, 'credit', 'Gupi Games Presenterar'],
  [273, 'running', 'Supra on the E18'],
  [328, 'rush', 'Past the tracking car'],
  [383, 'claude', 'Claude · Ett spel av', 'claudeHill'],
  [491, 'player', 'Passing Googol', 'player', .75 * 69 / 95, .75 * 12 / 95],
  [559, 'homestead', 'Back to the village'],
  [627, 'erik', 'Erik · Karta', 'diorama'],
  [708, 'snowplough', 'Snowplough on E18'],
  [776, 'station', 'Arrival in Borgå'],
  [844, 'snigel', 'Autumn morning at Snigel'],
  [913, 'depot', 'The convoy'],
  [981, 'edvin', 'Edvin · Fordon'],
  [1063, 'hax', 'Hax gravel road', 'hax', .667],
  [1146, 'quarry', 'Box Schakt'],
  [1228, 'island', 'Hammars under water'],
  [1282, 'radio', 'Radio Gupi on the air'],
  [1351, 'jerry', 'Jerry · Trafik', 'traffic'],
  [1432, 'cockpitHarbour', 'Sköldvik harbour cranes'],
  [1501, 'eagle', 'Eagle S at Sköldvik', 'eagle', .65],
  [1583, 'plant', 'Nightfall over Sköldvik'],
  [1678, 'jani', 'Jani · Berättelse', 'refinery'],
  [1790, 'paws', 'The alarm console', 'console', 111 / 126],
  [1888, 'gpt', 'GPT-6.3 · Film', 'abyss'],
  [1998, 'offer', 'The family makes an offer'],
  [2077, 'ringen', 'The night shift'],
  [2130, 'council', 'The family reconvenes'],
  [2182, 'styrelse', 'The boardroom'],
  [2236, 'dinner', 'Business lunch'],
  [2278, 'feast', 'The bill'],
  [2334, 'audience', 'The congregation turns', 'aulan', 0.77],
  [2431, 'winner', 'Årets företagare'],
  [2502, 'boat', 'The jetty on Emsalö'],
  [2571, 'kervoPrison', 'Kervo Fängelse'],
  [2641, 'ville', 'Ville overtakes'],
  [2697, 'jump', 'Over the tractors'],
  [2796, 'airliner', 'Takeoff from Hindhår'],
  [2852, 'gemini', 'Googol · Gemini'],
  [2949, 'homeDawn', 'Morning at home'],
  [3005, 'titles', 'Tjusterby Tycoon'],
  [GLIDE, 'glide', 'Down over Tjusterby'],
]
export const cuts = cut.map(([frame, name, label, scene = name, part = 1, offset = 0], i) => ({
  start: frame / 30, end: cut[i + 1] ? cut[i + 1][0] / 30 : END, name, label, scene, part, offset,
}))
export const MUSIC = cuts[0].start
// Where the game's map takes over from the titles.
export const LANDING = GLIDE / 30
// The repeated instrumental ends on the first frame of Erik's credit.
export const REPRISE = cuts.find(c => c.name === 'erik').start
export const SKIP = 218 / 30
// In Gemini's credit GEM-1 comes on the second beat and turns into Gemini on the third, in seconds from the cut.
export const GEM_AT = .93, GEMINI_AT = 1.385
const GEMINI = cuts.find(c => c.name === 'gemini')
export const GEMINI_SECONDS = GEMINI.end - GEMINI.start
// The jump's own clock, in seconds: full speed up the ramp, easing to about a third of it in the air.
export const HAX_SNAP = .667 / 2
export const LAUNCH = .935
const SLOW_AT = LAUNCH, EASE = .42, SLOW = .31
export const JUMP = cuts.find(c => c.name === 'jump')
export function jumpClock(u) {
  const t = u * (JUMP.end - JUMP.start), k = Math.min(EASE, Math.max(0, t - SLOW_AT))
  return Math.min(t, SLOW_AT) + k - (1 - SLOW) * k * k / (2 * EASE) + SLOW * Math.max(0, t - SLOW_AT - EASE)
}
export function shotAt(t) {
  return cuts.find(s => t < s.end) ?? cuts.at(-1)
}

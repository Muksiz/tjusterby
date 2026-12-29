// Source times on the uninterrupted Journey recording.
export const MUSIC = 8.76
export const FIRST = .51
const time = cue => MUSIC + cue - FIRST
export const END = Math.round(time(105.75) * 30) / 30
// The order tells a story: the drive in, Tjusterby by road and rail, out to sea, the night, the family's business and the escape.
// From the village on, every cut falls on a beat of the recording.
// Erik's, Edvin's, Jerry's and Jani's credits start 29 beats (13 s) apart.
// A fifth value plays only that first part of a scene's move, at its usual speed.
const cut = [
  [FIRST, 'credit', 'Gupi Games Presenterar'],
  [4.16, 'running', 'Supra on the E18'],
  [6, 'rush', 'Past the tracking car'],
  [7.82, 'claude', 'Claude · Ett spel av', 'claudeHill'],
  [11.43, 'player', 'Passing Googol', 'player', .75],
  [14.59, 'homestead', 'Back to the village'],
  [16.87, 'erik', 'Erik · Karta', 'diorama'],
  [20.05, 'snowplough', 'Snowplough on E18'],
  [22.31, 'station', 'Arrival in Borgå'],
  [25.02, 'snigel', 'Snigel midnight refuel'],
  [27.29, 'depot', 'The convoy'],
  [30.03, 'edvin', 'Edvin · Fordon'],
  [33.23, 'hax', 'Hax gravel road', 'hax', .667],
  [35.96, 'skerries', 'Out to sea', 'skerries', 0.60],
  [38.71, 'island', 'Hammars under water'],
  [40.47, 'radio', 'Radio Gupi on the air'],
  [43.24, 'jerry', 'Jerry · Trafik', 'traffic'],
  [46.90, 'cockpitHarbour', 'Sköldvik harbour cranes'],
  [49.63, 'eagle', 'Eagle S at Sköldvik', 'eagle', 0.65],
  [52.35, 'plant', 'Nightfall over Sköldvik'],
  [56.44, 'jani', 'Jani · Berättelse', 'refinery'],
  [60.18, 'paws', 'The alarm console', 'console'],
  [64.36, 'gpt', 'GPT · Film', 'abyss'],
  [68.08, 'offer', 'The family makes an offer', 'offer', 0.54],
  [70.73, 'ringen', 'The night shift'],
  [72.40, 'council', 'The family reconvenes'],
  [74.14, 'styrelse', 'The boardroom'],
  [75.94, 'dinner', 'Business lunch'],
  [77.34, 'feast', 'The bill'],
  [79.21, 'audience', 'The congregation turns', 'aulan', 0.77],
  [82.48, 'winner', 'Årets företagare'],
  [84.81, 'boat', 'The jetty on Emsalö'],
  [87.15, 'kervoPrison', 'Kervo Fängelse'],
  [89.48, 'ville', 'Ville overtakes'],
  [91.33, 'jump', 'Over the tractors'],
  [94.61, 'airliner', 'First flight to Tel Aviv'],
  [96.47, 'gemini', 'Gemini · Kod'],
  [99.72, 'homeDawn', 'Morning at home'],
  [101.57, 'titles', 'Tjusterby Tycoon'],
]
export const cuts = cut.map(([cue, name, label, scene = name, part = 1], i) => ({
  start: time(cue), end: cut[i + 1] ? time(cut[i + 1][0]) : END, name, label, scene, part,
}))
// In Gemini's credit GEM-1 comes on the second beat and turns into Gemini on the third, in seconds from the cut.
export const GEM_AT = .93, GEMINI_AT = 1.385
const GEMINI = cuts.find(c => c.name === 'gemini')
export const GEMINI_SECONDS = GEMINI.end - GEMINI.start
// The jump's own clock, in seconds: full speed up the ramp, easing to about a third of it in the air.
const SLOW_AT = 1, EASE = .5, SLOW = .35
export const JUMP = cuts.find(c => c.name === 'jump')
export function jumpClock(u) {
  const t = u * (JUMP.end - JUMP.start), k = Math.min(EASE, Math.max(0, t - SLOW_AT))
  return Math.min(t, SLOW_AT) + k - (1 - SLOW) * k * k / (2 * EASE) + SLOW * Math.max(0, t - SLOW_AT - EASE)
}
export function shotAt(t) {
  return cuts.find(s => t < s.end) ?? cuts.at(-1)
}

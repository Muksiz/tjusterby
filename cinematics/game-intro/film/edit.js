// Source times on the uninterrupted Journey recording.
export const MUSIC = 8.76
export const FIRST = .51
const time = cue => MUSIC + cue - FIRST
export const END = Math.round(time(118.6) * 30) / 30
// The order tells a story: the drive in, Tjusterby by road and rail, out to sea, the night, the family's business and the escape.
// From the village on, every cut falls on a beat of the recording.
// Erik's, Edvin's, Jerry's and Jani's credits start 33 beats (15 s) apart.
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
  [22.77, 'station', 'Arrival in Borgå'],
  [25.93, 'snigel', 'Snigel midnight refuel'],
  [29.11, 'depot', 'The convoy'],
  [31.86, 'edvin', 'Edvin · Fordon'],
  [35.51, 'hax', 'Hax gravel road', 'hax', .667],
  [38.25, 'skerries', 'Out to sea', 'skerries', 0.80],
  [41.88, 'island', 'Hammars under water'],
  [44.16, 'radio', 'Radio Gupi on the air'],
  [46.90, 'jerry', 'Jerry · Trafik', 'traffic'],
  [50.53, 'lighthouse', 'Finnish skerries lighthouse'],
  [52.83, 'cockpitHarbour', 'Sköldvik harbour cranes'],
  [55.55, 'eagle', 'Eagle S at Sköldvik', 'eagle', 0.77],
  [58.74, 'plant', 'Nightfall over Sköldvik'],
  [62.02, 'jani', 'Jani · Berättelse', 'refinery'],
  [65.69, 'bensa', 'Bensa wakes up'],
  [68.08, 'paws', 'The alarm console', 'console'],
  [71.14, 'phoneNeon', 'Neon night'],
  [75.00, 'gpt', 'GPT · Film', 'abyss'],
  [78.75, 'offer', 'The family makes an offer', 'offer', .755],
  [82.48, 'ringen', 'The night shift'],
  [83.87, 'council', 'The family reconvenes'],
  [85.28, 'styrelse', 'The boardroom'],
  [86.68, 'dinner', 'Business lunch'],
  [88.06, 'feast', 'The bill'],
  [89.48, 'audience', 'The congregation turns', 'aulan'],
  [93.67, 'winner', 'Årets företagare'],
  [95.54, 'boat', 'The jetty on Emsalö'],
  [97.40, 'jettyDeal', 'Pier briefcase handoff'],
  [99.28, 'kervoPrison', 'Kervo Fängelse'],
  [102.05, 'ville', 'Ville overtakes'],
  [103.94, 'jump', 'Over the tractors'],
  [107.60, 'airliner', 'First flight to Tel Aviv'],
  [109.42, 'homeDawn', 'Morning at home'],
  [111.23, 'gemini', 'Gemini · Kod', 'stugan'],
  [114.42, 'titles', 'Tjusterby Tycoon'],
]
export const cuts = cut.map(([cue, name, label, scene = name, part = 1], i) => ({
  start: time(cue), end: cut[i + 1] ? time(cut[i + 1][0]) : END, name, label, scene, part,
}))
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

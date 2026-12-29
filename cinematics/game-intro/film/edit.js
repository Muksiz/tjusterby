// Source times on the uninterrupted Journey recording.
export const MUSIC = 8.76
export const FIRST = .51
const time = cue => MUSIC + cue - FIRST
export const END = Math.round(time(118.6) * 30) / 30
// A fifth value plays only that first part of a scene's move, at its usual speed.
const cut = [
  [FIRST, 'credit', 'Gupi Games Presenterar'],
  [4.16, 'running', 'Supra on the E18'],
  [6, 'rush', 'Past the tracking car'],
  [7.82, 'claude', 'Claude · Ett spel av', 'claudeHill'],
  [11.43, 'player', 'Passing Googol'],
  [15.75, 'depot', 'The convoy'],
  [18.50, 'edvin', 'Edvin · Fordon'],
  [22.05, 'bensa', 'Bensa wakes up'],
  [24.50, 'paws', 'The alarm console', 'console'],
  [27.35, 'offer', 'The family makes an offer', 'offer', .755],
  [30.86, 'homestead', 'Back to the village'],
  [32.70, 'hax', 'Hax gravel road', 'hax', .667],
  [35.00, 'spring', 'Spring'],
  [36.84, 'summer', 'Summer'],
  [38.68, 'autumn', 'Autumn'],
  [40.06, 'snowplough', 'Snowplough on E18'],
  [43.00, 'station', 'Arrival in Borgå'],
  [46.20, 'eagle', 'Eagle S at Sköldvik'],
  [49.95, 'skerries', 'Out to sea'],
  [54.20, 'jerry', 'Jerry · Trafik', 'traffic'],
  [57.30, 'snigel', 'Snigel midnight refuel'],
  [59.00, 'phoneNeon', 'Neon night'],
  [61.65, 'cruise', 'Kreppelby'],
  [64.45, 'gpt', 'GPT · Film', 'abyss'],
  [67.40, 'ringen', 'The night shift'],
  [68.65, 'styrelse', 'The boardroom'],
  [69.85, 'council', 'The family reconvenes'],
  [71.10, 'dinner', 'Business lunch'],
  [72.15, 'feast', 'The bill'],
  [73.20, 'audience', 'The congregation turns', 'aulan'],
  [77.33, 'winner', 'Årets företagare'],
  [79.23, 'kervoPrison', 'Kervo Fängelse'],
  [81.78, 'ville', 'Ville overtakes'],
  [83.88, 'jump', 'Over the tractors'],
  [87.28, 'island', 'Hammars under water'],
  [88.73, 'radio', 'Radio Gupi on the air'],
  [90.48, 'plant', 'Nightfall over Sköldvik'],
  [93.63, 'jani', 'Jani · Berättelse', 'refinery'],
  [96.78, 'erik', 'Erik · Karta', 'diorama'],
  [100.08, 'boat', 'The jetty on Emsalö'],
  [101.83, 'jettyDeal', 'Pier briefcase handoff'],
  [103.78, 'cockpitHarbour', 'Sköldvik harbour cranes'],
  [105.93, 'airliner', 'First flight to Tel Aviv'],
  [107.68, 'lighthouse', 'Finnish skerries lighthouse'],
  [109.63, 'homeDawn', 'Morning at home'],
  [111.38, 'gemini', 'Gemini · Kod', 'stugan'],
  [114.53, 'titles', 'Tjusterby Tycoon', 'cruise'],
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

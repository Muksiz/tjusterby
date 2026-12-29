// Source times on the uninterrupted Journey recording. The council stamp lands on the chorus.
export const MUSIC = 8.76
export const FIRST = .51
const time = cue => MUSIC + cue - FIRST
export const END = Math.round(time(105.75) * 30) / 30
const cut = [
  [FIRST, 'credit', 'Gupi Games Presents'],
  [4.16, 'running', 'Supra on the E18'],
  [6, 'rush', 'Past the tracking car'],
  [7.82, 'claude', 'Claude', 'sprockets'],
  [11.43, 'player', 'Passing Googol'],
  [16.87, 'depot', 'The convoy'],
  [18.68, 'edvin', 'Edvin · Näste'],
  [22.32, 'bensa', 'The head of security wakes up'],
  [25.93, 'paws', 'The alarm goes off', 'console'],
  [29.56, 'offer', 'The family makes an offer'],
  [32.78, 'gift', 'A small donation'],
  [34.6, 'fleet', 'Four tractors'],
  [37.33, 'spring', 'Spring'],
  [38.24, 'summer', 'Summer'],
  [39.16, 'autumn', 'Autumn'],
  [40.07, 'snowbound', 'Winter'],
  [40.97, 'atlas', 'OpenStreetMap', 'drift'],
  [45.05, 'station', 'Arrival in Borgå'],
  [47.82, 'simhall', 'The pool after closing'],
  [51.45, 'fishladder', 'Against the current'],
  [54.18, 'record', 'Journey', 'chase'],
  [58.29, 'cruise', 'Kreppelby'],
  [60.39, 'escape', 'Against the traffic'],
  [62.24, 'gpt', 'GPT', 'spiral'],
  [64.82, 'council', 'The family reconvenes'],
  [67.83, 'dinner', 'Business lunch'],
  [70.15, 'feast', 'The bill'],
  [72.24, 'envelope', 'Under the table'],
  [74.91, 'approved', 'The vote'],
  [77.33, 'winner', 'Årets företagare'],
  [79.68, 'ville', 'Ville overtakes'],
  [82.48, 'blockade', 'Blocked'],
  [83.88, 'jump', 'Over the tractors'],
  [85.73, 'island', 'Hammars under water'],
  [88.06, 'jerry', 'Jerry · Gupiberget', 'coast'],
  [92.28, 'radio', 'Radio Gupi on the air'],
  [94.14, 'jani', 'Jani · Lager 5', 'refinery'],
  [97.42, 'express', 'Östbanan'],
  [98.83, 'gemini', 'Gemini', 'server'],
  [101.57, 'titles', 'Tjusterby Tycoon', 'cruise'],
]
export const cuts = cut.map(([cue, name, label, scene = name], i) => ({
  start: time(cue), end: cut[i + 1] ? time(cut[i + 1][0]) : END, name, label, scene,
}))
export const IMPACT = time(75.45)
export const fleetStart = cuts.find(s => s.name === 'fleet').start
export function shotAt(t) {
  return cuts.find(s => t < s.end) ?? cuts.at(-1)
}

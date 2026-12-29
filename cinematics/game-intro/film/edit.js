// Source times on the local Journey recording. Follow the band's slight changes
// of tempo and land the cut from the instrumental into the chorus on the vote.
export const MUSIC = 8.76
export const FIRST = .51
export const SPLICE = 30
export const CHORUS = 75.45
const time = cue => MUSIC + cue - FIRST - (cue >= CHORUS ? CHORUS - SPLICE : 0)
export const END = Math.round(time(105.75) * 30) / 30
const cut = [
  [FIRST, 'credit', 'Gupi Games Presents'],
  [4.16, 'running', 'Supra on the E18'],
  [6, 'rush', 'Past the tracking car'],
  [7.82, 'makers', 'Claude, GPT, Gemini', 'sprockets'],
  [11.43, 'player', 'Passing Googol'],
  [16.87, 'depot', 'The convoy'],
  [18.68, 'edvin', 'Edvin · Näste'],
  [22.32, 'bensa', 'Bensa at the gate'],
  [24.11, 'gift', 'A small donation'],
  [25.93, 'fleet', 'Four tractors'],
  [28.19, 'envelope', 'Under the table'],
  [29.56, 'approved', 'The vote'],
  [77.33, 'winner', 'Årets företagare'],
  [80.15, 'ville', 'Ville overtakes'],
  [82.02, 'blockade', 'Blocked'],
  [83.88, 'jump', 'Over the tractors'],
  [85.73, 'island', 'Hammars under water'],
  [88.06, 'jerry', 'Jerry · Gupiberget', 'coast'],
  [92.28, 'radio', 'Radio Gupi on the air'],
  [94.14, 'jani', 'Jani · Lager 5', 'refinery'],
  [97.88, 'express', 'Östbanan'],
  [99.74, 'server', 'Googol'],
  [101.57, 'titles', 'Tjusterby Tycoon', 'cruise'],
]
export const cuts = cut.map(([cue, name, label, scene = name], i) => ({
  start: time(cue), end: cut[i + 1] ? time(cut[i + 1][0]) : END, name, label, scene,
}))
export const IMPACT = time(CHORUS)
export const fleetStart = cuts.find(s => s.name === 'fleet').start
export function shotAt(t) {
  return cuts.find(s => t < s.end) ?? cuts.at(-1)
}

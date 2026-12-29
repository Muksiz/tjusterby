// Source times on the uninterrupted Journey recording. The council stamp lands on the chorus.
export const MUSIC = 8.76
export const FIRST = .51
const time = cue => MUSIC + cue - FIRST
export const END = Math.round(time(118.6) * 30) / 30
const cut = [
  [FIRST, 'credit', 'Gupi Games Presenterar'],
  [4.16, 'running', 'Supra on the E18'],
  [6, 'rush', 'Past the tracking car'],
  [7.82, 'claude', 'Claude · Ett spel av', 'claudeHill'],
  [11.43, 'player', 'Passing Googol'],
  [14.85, 'biltema', 'Biltema dawn pit stop'],
  [16.70, 'depot', 'The convoy'],
  [18.50, 'edvin', 'Edvin · Fordon'],
  [22.05, 'bensa', 'Bensa wakes up'],
  [23.90, 'bensaPorch', 'Bensa on the porch'],
  [26.05, 'paws', 'The alarm console', 'console'],
  [28.05, 'offer', 'The family makes an offer'],
  [30.10, 'gift', 'A small donation'],
  [32.00, 'fleet', 'Four tractors'],
  [33.85, 'hax', 'Hax gravel road'],
  [35.65, 'boxschakt', 'Box Schakt quarry'],
  [37.30, 'spring', 'Spring'],
  [38.22, 'summer', 'Summer'],
  [39.14, 'autumn', 'Autumn'],
  [40.06, 'snowplough', 'Snowplough on E18'],
  [41.70, 'erik', 'Erik · Karta', 'diorama'],
  [45.00, 'station', 'Arrival in Borgå'],
  [46.70, 'eagle', 'Eagle S at Sköldvik'],
  [48.45, 'fishladder', 'Against the current'],
  [50.20, 'elk', 'Moose on the road'],
  [51.95, 'couchBanter', 'Sofa banter'],
  [54.20, 'record', 'Journey', 'chase'],
  [57.30, 'snigel', 'Snigel midnight refuel'],
  [59.00, 'phoneNeon', 'Neon night'],
  [61.65, 'cruise', 'Kreppelby'],
  [63.05, 'escape', 'Against the traffic'],
  [64.45, 'gpt', 'GPT · Film', 'abyss'],
  [67.40, 'ringen', 'The night shift'],
  [68.65, 'styrelse', 'The boardroom'],
  [69.85, 'council', 'The family reconvenes'],
  [71.10, 'dinner', 'Business lunch'],
  [72.15, 'feast', 'The bill'],
  [73.20, 'envelope', 'Under the table'],
  [74.91, 'approved', 'The vote'],
  [77.33, 'winner', 'Årets företagare'],
  [79.23, 'kervoPrison', 'Kervo Fängelse'],
  [81.78, 'ville', 'Ville overtakes'],
  [83.88, 'blockade', 'Blocked'],
  [85.43, 'jump', 'Over the tractors'],
  [87.28, 'island', 'Hammars under water'],
  [88.73, 'sunkenSupra', 'Supra on the riverbed'],
  [90.48, 'jerry', 'Jerry · Trafik', 'traffic'],
  [93.63, 'radio', 'Radio Gupi on the air'],
  [95.13, 'redRefinery', 'Crimson Sköldvik sunset'],
  [97.08, 'jani', 'Jani · Berättelse', 'refinery'],
  [100.08, 'albert', 'Hästholmen sabotage'],
  [101.83, 'jettyDeal', 'Pier briefcase handoff'],
  [103.78, 'cockpitHarbour', 'Sköldvik harbour cranes'],
  [105.93, 'airliner', 'First flight to Tel Aviv'],
  [107.68, 'lighthouse', 'Finnish skerries lighthouse'],
  [109.63, 'homeDawn', 'Morning at home'],
  [111.38, 'gemini', 'Gemini · Kod', 'stugan'],
  [114.53, 'titles', 'Tjusterby Tycoon', 'cruise'],
]
export const cuts = cut.map(([cue, name, label, scene = name], i) => ({
  start: time(cue), end: cut[i + 1] ? time(cut[i + 1][0]) : END, name, label, scene,
}))
export const IMPACT = time(75.45)
export const fleetStart = cuts.find(s => s.name === 'fleet').start
export function shotAt(t) {
  return cuts.find(s => t < s.end) ?? cuts.at(-1)
}

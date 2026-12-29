// The roll in the 745's glovebox. Times are seconds from startup, on half seconds
// from the first downbeat. The cuts also place the shutter, Foley and storyboard.
export const MUSIC = 7 + 16 / 30
export const END = 62.5
export const THROUGH = 7.4
export const FULL = 8.5
export const IMPACT = 30.23
const cut = [
  // Start, shot, storyboard caption, physical cue (if any).
  [THROUGH, 'sign', 'Through the sign', 'rush'],
  [FULL, 'credit', 'Gupi Games Presents'],
  [10.5, 'tailLights', 'TJU-745', 'skid'],
  [12, 'sprockets', 'The road is a strip of film'],
  [14, 'negative', 'Through the film gate', 'rush'],
  [15.5, 'fence', 'Three men at the gap', 'shutter'],
  [16.5, 'warehouse', 'No coffee on the drums', 'shutter'],
  [17.5, 'quay', 'The second photograph', 'horn'],
  [18.5, 'thief', 'A new photographer', 'shutter'],
  [20, 'gift', 'A small donation', 'paper'],
  [22, 'fleet', 'Four tractors', 'coins'],
  [25, 'depot', 'The first freight contract', 'horn'],
  [27, 'dinner', 'Council dinner'],
  [29, 'envelope', 'A closer look at the paperwork', 'paper'],
  [30, 'approved', 'The vote', 'stamp'],
  [31, 'paper', 'Borgåbladet extra', 'paper'],
  [33, 'blockade', 'The E18 at a standstill', 'horn'],
  [35, 'jump', 'No way through', 'rush'],
  [37, 'island', 'Hammars under water', 'splash'],
  [39.5, 'radio', 'Radio Gupi on the air', 'tune'],
  [41.5, 'express', 'Östbanan', 'horn'],
  [44, 'server', 'The other fork', 'tune'],
  [47, 'chase', 'A rare night', 'rush'],
  [49, 'cruise', 'Kreppelby', 'skid'],
  [51, 'contacts', 'The whole roll', 'wind'],
  [53, 'driver', 'Who has the camera?', 'shutter'],
  [54, 'escape', 'Against the traffic', 'skid'],
  [56, 'home', 'One last pass', 'rush'],
  [58, 'titles', 'Tjusterby Tycoon', 'clang'],
]
export const cuts = cut.map(([start, name, label, cue], i) => ({ start, name, label, cue, end: cut[i + 1]?.[0] ?? END }))
export function shotAt(t) {
  return cuts.find(s => t < s.end) ?? cuts.at(-1)
}

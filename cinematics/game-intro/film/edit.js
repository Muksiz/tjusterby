// The roll in the 745's glovebox. Times are seconds from startup, on half seconds
// from the first downbeat. The cuts also place the shutter, Foley and storyboard.
export const MUSIC = 7 + 16 / 30
export const END = 62.5
export const THROUGH = 7.4
export const FULL = 8.5
export const cut = [
  // Start, shot, storyboard caption, physical cue (if any).
  [THROUGH, 'sign', 'Through the sign', 'rush'],
  [FULL, 'credit', 'Gupi Games Presents'],
  [10.5, 'mirror', 'Eyes in the mirror', 'shutter'],
  [11.5, 'slide', 'The maroon estate', 'skid'],
  [13, 'negative', 'Through the film gate', 'rush'],
  [15.5, 'fence', 'Three men at the gap', 'shutter'],
  [17, 'mug', 'No coffee on the drums'],
  [18, 'warehouse', 'Lager 5', 'shutter'],
  [19.5, 'bow', 'A name on the hull', 'horn'],
  [20.5, 'quay', 'The second photograph', 'shutter'],
  [22, 'thief', 'A new photographer', 'shutter'],
  [23.5, 'tail', 'The giveaway', 'clang'],
  [25, 'paws', 'Two paws on the wheel', 'skid'],
  [27, 'below', 'Below the control room', 'rush'],
  [29, 'dinner', 'Council dinner'],
  [30, 'envelope', 'Under the table', 'shutter'],
  [31, 'paper', 'Borgåbladet extra', 'paper'],
  [33, 'blockade', 'The E18 at a standstill', 'horn'],
  [35, 'jump', 'The express', 'rush'],
  [37, 'island', 'Radio Gupi on the air', 'tune'],
  [39, 'clock', 'Always 06.10', 'tick'],
  [40, 'swim', 'Above the pool', 'splash'],
  [42, 'office', 'The night shift', 'tune'],
  [44, 'moon', 'Blood moon'],
  [45, 'cruise', 'Kreppelby', 'skid'],
  [47, 'chase', 'The pictures catch up', 'rush'],
  [51, 'contacts', 'The whole roll', 'wind'],
  [53, 'driver', 'Who has the wheel?', 'shutter'],
  [54, 'escape', 'Back through the snow', 'skid'],
  [55.5, 'home', 'One last pass', 'rush'],
  [58, 'titles', 'Tjusterby Tycoon', 'clang'],
]
export const cuts = cut.map(([start, name, label, cue], i) => ({ start, name, label, cue, end: cut[i + 1]?.[0] ?? END }))
export function shotAt(t) {
  return cuts.find(s => t < s.end) ?? cuts.at(-1)
}

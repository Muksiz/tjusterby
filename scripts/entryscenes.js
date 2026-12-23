// The loading screens' scenes: where scripts/look.js stands for each (its arguments, scripts/entryart.js), who is in front
// of it (scripts/entryfigures.js), rim: the light along the figure's edge, and paint: what the picture is painted with.
// Which scene is shown when, and on which side its character stands: src/entry.js.

const map = (...look) => ['--in', 'map', '--board', 'main', '--built', '--season', 'summer', '--weather', 'clear', ...look]
const evening = { dark: [44, 12, 84], light: [255, 186, 128] }, night = { dark: [38, 52, 150], light: [255, 214, 150], con: 1.1, mix: .34, gamma: .72 }
export const SCENES = {
  // ---------- the game's own start ----------
  marknad: { who: 'kuvert', rim: '#ffb07c', paint: evening, look: map('market', '--dist', '62', '--heading', '20', '--pitch', '-9', '--time', 'evening') },
  station: { who: 'resenar', rim: '#ff9fa0', paint: evening, look: map('borgaSt', '--dist', '45', '--heading', '240', '--pitch', '-8', '--time', 'evening') },
  aker: { who: 'bonde', rim: '#ffe9a6', paint: { dark: [20, 36, 84], light: [255, 226, 150] }, look: map('960,480', '--dist', '45', '--heading', '330', '--pitch', '-5', '--time', 'morning') },
  skog: { who: 'jagare', rim: '#ffa98a', paint: evening, look: map('1300,1900', '--dist', '90', '--heading', '250', '--pitch', '-5', '--time', 'evening') },
  skoldvik: { who: 'skift', rim: '#ffd89a', paint: night, look: map('784,1480', '--dist', '130', '--heading', '340', '--pitch', '-12', '--time', 'night') },
  // ---------- the ways into other places ----------
  lovisa: { who: 'resenar', rim: '#ffa9a0', paint: evening, look: ['--in', 'map', '--board', 'lovisa', '--built', '--season', 'summer', '--weather', 'clear', 'Lovisa', '--dist', '160', '--heading', '330', '--pitch', '-8', '--time', 'evening'] },
  hem: { who: 'journalist', rim: '#ffbf8a', paint: evening, look: ['--board', 'main', '--in', 'home', 'living room', '--time', 'evening'] },
  simhall: { who: 'badvakt', rim: '#c9f4ff', paint: { dark: [6, 40, 84], light: [255, 240, 206], con: 1.16 }, look: ['--board', 'main', '--in', 'simhall', 'hall-lagoon', '--time', 'day'] },
  raffinaderi: { who: 'skift', rim: '#ffcf8f', paint: night, look: ['--board', 'main', '--in', 'raffinaderi', 'gate', '--time', 'night'] },
  // ---------- the story's ----------
  emsalo: { who: 'journalist', rim: '#ffb884', paint: evening, look: ['--software', '--in', 'emsalo', 'yard', '--time', 'evening'] },
  datacenter: { who: 'journalist', rim: '#9fe8ff', paint: { dark: [10, 20, 74], light: [196, 244, 255] }, look: ['--in', 'datacenter', 'hall', '--time', 'night'] },
}

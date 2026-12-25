// The loading screens' scenes: where scripts/look.js stands for each (look: its arguments, scripts/entryart.js) and what
// the picture is painted with (paint). With a car, it is parked on the road nearest [x, z] first and the camera looks at
// it: along the road (dir 1 or -1), from: the camera's heading less the car's (0: from behind, 180: from the front), dist,
// up, pitch and fov as look.js has them. empty: Borgå's market without its people, only the stands. When each scene is shown: src/entry.js.

const map = (season, time, ...look) => ['--in', 'map', '--board', 'main', '--built', '--season', season, '--weather', 'clear', '--time', time, ...look]
const evening = { dark: [44, 12, 84], light: [255, 186, 128] }, night = { dark: [38, 52, 150], light: [255, 214, 150], con: 1.1, mix: .34, gamma: .72 }
const day = { dark: [20, 36, 84], light: [255, 226, 150], gamma: 1.12, glow: .2 }, snow = { dark: [28, 40, 110], light: [255, 238, 226], sat: 1.25, gamma: 1.2, glow: .15 }, gold = { dark: [70, 16, 44], light: [255, 206, 120], sat: 1.25 }
export const SCENES = {
  // ---------- the cars one can drive ----------
  'm5-borga': { car: { kind: 'm5', near: [1746, 300], dir: 1, from: 150 }, paint: { ...evening, crop: [.5, .4, 1.25] }, look: map('summer', 'evening', '--dist', '6', '--up', '.5', '--pitch', '-4', '--fov', '48') },
  'm5-host': { car: { kind: 'm5', near: [960, 620], dir: 1, from: 28 }, paint: { ...gold, crop: [.62, .4, 1.25] }, look: map('autumn', 'day', '--dist', '7', '--up', '.6', '--pitch', '-5', '--fov', '48') },
  'm5-vinter': { car: { kind: 'm5', near: [1746, 300], dir: 1, from: 30 }, paint: { ...snow, gamma: 1, crop: [.5, .42, 1.2] }, look: map('winter', 'evening', '--dist', '6.5', '--up', '.5', '--pitch', '-5', '--fov', '50') },
  'supra-e18': { car: { kind: 'supra', near: [1330, 450], dir: 1, from: 205 }, paint: { ...night, gamma: .9, mix: .2, crop: [.6, .42, 1.2] }, look: map('summer', 'night', '--dist', '6', '--up', '.45', '--pitch', '-4', '--fov', '48') },
  'supra-vinter': { car: { kind: 'supra', near: [1106, 169], dir: 1, from: 152 }, paint: { ...snow, crop: [.5, .42, 1.2] }, look: map('winter', 'morning', '--dist', '6.5', '--up', '.5', '--pitch', '-5', '--fov', '48') },
  'supra-var': { car: { kind: 'supra', near: [1850, 494], dir: 1, from: 30 }, paint: { ...day, crop: [.6, .42, 1.2] }, look: map('spring', 'day', '--dist', '7', '--up', '.6', '--pitch', '-5', '--fov', '48') },
  // ---------- the map, all the year round ----------
  marknad: { empty: true, paint: evening, look: map('summer', 'evening', '1806.7,324.4', '--dist', '34', '--heading', '270', '--pitch', '-7') },
  station: { paint: evening, look: map('summer', 'evening', 'borgaSt', '--dist', '60', '--heading', '270', '--pitch', '-10') },
  aker: { paint: day, look: map('summer', 'morning', '960,480', '--dist', '40', '--heading', '315', '--pitch', '-6') },
  skog: { paint: evening, look: map('summer', 'evening', '1300,1900', '--dist', '90', '--heading', '250', '--pitch', '-5') },
  skoldvik: { paint: night, look: map('summer', 'night', '784,1480', '--dist', '130', '--heading', '340', '--pitch', '-12') },
  'borga-vinter': { paint: snow, look: map('winter', 'morning', '1746,330', '--dist', '170', '--heading', '300', '--pitch', '-9') },
  'tjusterby-host': { paint: gold, look: map('autumn', 'evening', '936,505', '--dist', '110', '--heading', '320', '--pitch', '-9') },
  'aker-var': { paint: { ...day, gamma: 1.5, crop: [.62, .45, 1.2] }, look: map('spring', 'day', '960,480', '--dist', '45', '--heading', '330', '--pitch', '-5') },
  'skoldvik-vinter': { paint: { ...night, mix: .24 }, look: map('winter', 'night', '784,1480', '--dist', '130', '--heading', '340', '--pitch', '-12') },
  // ---------- the house and the levels, and Lovisa ----------
  hem: { paint: { ...evening, crop: [.4, .52, 1.18] }, look: ['--board', 'main', '--in', 'home', 'living room', '--time', 'evening', '--season', 'summer'] },
  'hem-vinter': { paint: evening, look: ['--board', 'main', '--in', 'home', '3.7,15.2', '--heading', '330', '--pitch', '3', '--time', 'evening', '--season', 'winter'] },
  simhall: { paint: { dark: [6, 40, 84], light: [255, 240, 206], con: 1.16 }, look: ['--board', 'main', '--in', 'simhall', 'hall-lagoon', '--time', 'day', '--season', 'summer'] },
  raffinaderi: { paint: night, look: ['--board', 'main', '--in', 'raffinaderi', 'furnace', '--heading', '160', '--pitch', '5', '--time', 'night', '--season', 'summer'] },
  'raffinaderi-topp': { paint: night, look: ['--board', 'main', '--in', 'raffinaderi', 'stack top', '--time', 'night', '--season', 'summer'] },
  emsalo: { paint: evening, look: ['--software', '--in', 'emsalo', 'yard', '--time', 'evening'] },
  datacenter: { paint: { dark: [10, 20, 74], light: [196, 244, 255] }, look: ['--in', 'datacenter', 'hall', '--time', 'night'] },
  lovisa: { paint: evening, look: ['--in', 'map', '--board', 'lovisa', '--built', '--season', 'summer', '--weather', 'clear', 'Lovisa', '--dist', '160', '--heading', '330', '--pitch', '-8', '--time', 'evening'] },
}

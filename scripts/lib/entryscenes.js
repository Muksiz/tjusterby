// The loading screens' scenes: where scripts/look.js stands for each (look: its arguments, scripts/entryart.js) and what
// the picture is finished with (finish). With a car, it is parked on the road nearest [x, z] first and the camera looks at
// it: along the road (dir 1 or -1), from: the camera's heading less the car's (0: from behind, 180: from the front), dist,
// up, pitch and fov as look.js has them. gamma, lift and glow: scripts/entryart.js. When each scene is shown: src/entry.js.

const map = (season, time, ...look) => ['--in', 'map', '--board', 'main', '--built', '--season', season, '--weather', 'clear', '--rare', 'none', '--time', time, ...look]
// (the trees near the camera are made as one comes there: time for them all)
const settle = ['--wait', '12']
const night = { gamma: .72, glow: .35 }
export const SCENES = {
  // ---------- the car ----------
  'supra-e18': { car: { kind: 'supra', near: [353, 1282], dir: 1, from: 28 }, finish: { ...night, crop: [.6, .42, 1.2] }, look: map('summer', 'night', '--dist', '6', '--up', '.45', '--pitch', '-4', '--fov', '48') },
  'supra-vinter': { car: { kind: 'supra', near: [1106, 169], dir: 1, from: 152 }, finish: { crop: [.5, .42, 1.2] }, look: map('winter', 'morning', '--dist', '6.5', '--up', '.5', '--pitch', '-5', '--fov', '48') },
  'supra-var': { car: { kind: 'supra', near: [1850, 494], dir: 1, from: 30 }, finish: { gamma: 1, crop: [.6, .42, 1.2] }, look: map('spring', 'day', '--dist', '7', '--up', '.6', '--pitch', '-5', '--fov', '48') },
  // ---------- the map, all the year round ----------
  skog: { look: map('summer', 'evening', '1300,1900', '--dist', '90', '--heading', '250', '--pitch', '-5', ...settle) },
  'borga-vinter': { finish: { gamma: 1 }, look: map('winter', 'morning', '1748,290', '--dist', '95', '--heading', '300', '--pitch', '-9', ...settle) },
  'tjusterby-host': { look: map('autumn', 'evening', '936,505', '--dist', '110', '--heading', '320', '--pitch', '-9') },
  'skoldvik-vinter': { finish: night, look: map('winter', 'night', '784,1480', '--dist', '130', '--heading', '340', '--pitch', '-12') },
  domkyrkan: { finish: { gamma: 1 }, look: map('summer', 'day', '1734,282', '--dist', '42', '--heading', '60', '--pitch', '-13', ...settle) },
  strandbodar: { look: map('summer', 'evening', '1717,336', '--dist', '44', '--heading', '4', '--pitch', '-9') },
  'borga-natt': { finish: night, look: map('winter', 'night', '1734,284', '--dist', '74', '--heading', '186', '--pitch', '-12', ...settle) },
  'borga-blodmane': { finish: night, look: map('winter', 'night', '1734,284', '--dist', '74', '--heading', '186', '--pitch', '-12', ...settle, '--rare', 'bloodmoon') },
  'borga-regn': { finish: { gamma: .78 }, look: [...map('autumn', 'evening', '1734,282', '--dist', '48', '--heading', '35', '--pitch', '-13', ...settle), '--weather', 'rain'] },
  skargard: { look: map('summer', 'evening', '1365,1635', '--dist', '140', '--heading', '350', '--pitch', '-10', ...settle) },
  // ---------- the house and the levels ----------
  hem: { finish: { crop: [.4, .52, 1.18] }, look: ['--board', 'main', '--in', 'home', 'living room', '--time', 'evening', '--season', 'summer'] },
  'hem-vinter': { look: ['--board', 'main', '--in', 'home', '3.7,15.2', '--heading', '330', '--pitch', '3', '--time', 'evening', '--season', 'winter'] },
  simhall: { look: ['--board', 'main', '--in', 'simhall', 'hall-lagoon', '--time', 'day', '--season', 'summer'] },
  raffinaderi: { finish: night, look: ['--board', 'main', '--in', 'raffinaderi', 'furnace', '--heading', '160', '--pitch', '5', '--time', 'night', '--season', 'summer'] },
  'raffinaderi-topp': { finish: night, look: ['--board', 'main', '--in', 'raffinaderi', 'stack top', '--time', 'night', '--season', 'summer'] },
  'hem-tradgard': { look: ['--board', 'main', '--in', 'home', 'jacuzzi', '--time', 'evening', '--season', 'summer'] },
  'hem-morgon': { look: ['--board', 'main', '--in', 'home', 'bed', '--time', 'morning', '--season', 'summer'] },
  'simhall-kupol': { look: ['--board', 'main', '--in', 'simhall', 'Kupolen', '--time', 'day', '--season', 'summer'] },
  'emsalo-hav': { look: ['--software', '--in', 'emsalo', 'from the sea', '--time', 'evening'] },
  'emsalo-brygga': { look: ['--software', '--in', 'emsalo', 'shore', '--time', 'evening'] },
  'emsalo-stuga': { finish: { crop: [.65, .5, 1.33] }, look: ['--software', '--in', 'emsalo', 'stuga', '--time', 'evening'] },
}

// What hangs on the walls of the player's home (the catalogue on the nightstand): one oil painting over the bed, and any
// of the smaller pictures on the wall across from it. The choice is kept in main.js's prefs. No DOM, no three.js.
//
// Each has its full picture (file) and a small one for the catalogue (small), under public/art/; aspect: width / height.
const painting = (id, title, file = `home/${id}.webp`) => ({ id, title, file: 'art/' + file, small: `art/home/${id}-s.webp`, aspect: 1.5 })
export const PAINTINGS = [
  painting('supra', 'Supra i höstregn', 'bluesupra.jpg'),
  painting('gamlaborga', 'Strandbodarna i Borgå'),
  painting('m5', 'M5 i soluppgången'),
  painting('yank', 'Jänkare vid grillen'),
  painting('volvo', 'Volvo vid båthuset'),
  painting('golf', 'Golf på vinterväg'),
  painting('lada', 'Lada bland syrenerna'),
  painting('busaru', 'Busaru i höstleran'),
  painting('bassat', 'Bassat på motorvägen'),
  painting('oktania', 'Oktania i Gamla stan'),
  painting('dumper', 'Gruslass i oktober'),
  painting('harvest', 'Höbalar i Tjusterby'),
  painting('refinery', 'Sköldvik i skymningen'),
  painting('aurora', 'Norrsken över ån'),
]
const print = (id, title, aspect) => ({ id, title, file: `art/home/${id}.webp`, small: `art/home/${id}-s.webp`, aspect })
export const PRINTS = [
  print('costofliving', 'The cost of living', 930 / 673),
  print('kcola', 'K-cola', 960 / 651),
  print('underclass', 'The last summer', 1789 / 1753),
  print('world', 'All beauty in the world', 1179 / 666),
]
// Where each of the smaller ones hangs, over the desk on the bedroom's side of the sauna's wall, clear of the computer's
// screen: its middle (y, z), and its height
export const PRINT_SPOTS = { costofliving: { y: 2.38, z: -4.7, h: .44 }, kcola: { y: 2.38, z: -3.93, h: .44 }, underclass: { y: 1.82, z: -4.87, h: .5 }, world: { y: 1.82, z: -4.07, h: .46 } }

// a kept choice made whole: { bed: a painting's id, prints: the smaller ones' ids, in the catalogue's order }
export function homeArt(kept) {
  const prints = Array.isArray(kept?.prints) ? kept.prints : []
  return { bed: PAINTINGS.some(p => p.id === kept?.bed) ? kept.bed : PAINTINGS[0].id, prints: PRINTS.map(p => p.id).filter(id => prints.includes(id)) }
}
export const togglePrint = (art, id) => homeArt({ bed: art.bed, prints: art.prints.includes(id) ? art.prints.filter(p => p !== id) : [...art.prints, id] })

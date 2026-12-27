// The film's clock, its lines and its products. The music goes at 120 beats a minute, so a beat is half a second and a bar two.
export const duration = 60
export const cuts = { title: 0, ship: 4, pipe: 10, bath: 12, furnace: 18, pot: 24, tower: 27, crack: 41, sulphur: 47, road: 51, end: 55 }

// Every line on the screen: [from, to, text]
export const lines = [
  [4.3, 6.1, 'Det här är råolja.'],
  [6.3, 9.7, 'Den har väntat på dig i miljoner år.'],
  [12.8, 15.9, 'Först ett bad. Vattnet tar med sig saltet.'],
  [18.7, 22.6, 'Sedan bastu. Ungefär 350 grader.'],
  [24.2, 26.9, 'På ett svalt lock blir ånga till droppar.'],
  [28, 31.8, 'En del av oljan förångas. Ångan stiger.'],
  [32, 35.6, 'Ju högre upp, desto svalare.'],
  [37.4, 41, 'Lätta ämnen kondenserar högre upp.'],
  [41.5, 44, 'Tung olja har långa molekyler.'],
  [44.2, 46.7, 'Vi knäcker dem till kortare bitar.'],
  [47.4, 50.8, 'Med vätgas får vi bort svavel.'],
  [51.4, 54.4, 'Vi blandar till bensin. Dags att tanka!'],
  [54.8, 56.9, 'Den väntade i miljoner år.'],
  [57.2, 58.9, 'Nu är den slut.'],
]
export const title = [0.5, 3.4, 'SÅ FUNKAR ETT RAFFINADERI', 'Näste förklarar på en minut']
export const finis = [59, 'SLUT']

// Same colours as on the pipes of the distillation unit in the game
export const ink = { crude: 0x17130f, gas: 0xe8dcc0, petrol: 0xe8b23a, jet: 0x6fb7c9, diesel: 0xd9702a, heavy: 0x5a2f22, water: 0x4f86b8, sulphur: 0xf2d21b }
// The tower's floors from the bottom up. y: the floor; at: when its product comes to rest there; label's temperature: about
// where that product is drawn off in a real one (SCRIPT.md, Facts)
export const floors = [
  { id: 'heavy', name: 'Återstod', temp: 'ca 350°', y: 1.4, at: 30 },
  { id: 'diesel', name: 'Gasolja', temp: 'ca 300°', y: 6.6, at: 31.5 },
  { id: 'jet', name: 'Fotogen', temp: 'ca 200°', y: 11.4, at: 33 },
  { id: 'petrol', name: 'Nafta', temp: 'ca 120°', y: 16.2, at: 34.5 },
  { id: 'gas', name: 'Gas', temp: 'ut i toppen', y: 21, at: 36 },
]

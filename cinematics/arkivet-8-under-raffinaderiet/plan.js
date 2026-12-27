// Shot timing, blackout fade curve, and Swedish cards/subtitles for Arkivet 1975, Film 8: Under raffinaderiet.
// Goes with film.js, main.js, sets.js, hall.js, abyss.js, cult.js, and sound.js.

export const offset = 0.0
export const duration = 95.0

export const cuts = {
  corridor: 0.0,
  buttons: 4.5,
  shaft: 8.0,
  gallery: 12.0,
  launch: 17.5,
  doorway: 20.5,
  hall: 26.0,
  handover: 31.5,
  flames: 36.5,
  board: 42.0,
  eagles: 46.8,
  curtain: 50.0,
  abyss: 55.5,
  upsidedown: 61.5,
  breathe: 68.0,
  retire: 74.0,
  empty: 78.5,
  offer: 82.5,
  sign: 87.0,
  close: 91.2,
}

// Expected scene brightness for storyboard assessment (accounts for Beat 7's intentional candle blackout).
export function fade(t) {
  if (t >= 76.4 && t < 78.7) {
    if (t < 77.0) return 1 - ((t - 76.4) / 0.6) * 0.92
    if (t < 78.3) return 0.08
    return 0.08 + ((t - 78.3) / 0.4) * 0.92
  }
  return 1
}

export const lines = [
  [0.0, 3.8, 'NÄSTE INFORMERAR', 'Nr 8: Finns inte'],
  [12.0, 26.0, '1966', 'date'],
  [21.2, 23.1, '"Vår olja!"', 'speech'],
  [23.7, 25.8, '"Oleum nostrum."', 'speech'],
  [26.5, 30.8, 'En god arbetsplats har en kommitté.'],
  [74.0, 80.5, '2009', 'date'],
  [84.0, 86.9, '"Du skriver ju ändå."', 'speech'],
  [92.0, 95.0, 'Näste. Välkommen till familjen.'],
]

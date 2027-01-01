// The rhythm of each room in courses.js. Spans use room-local landing numbers, inclusive
// at takeoff and exclusive at the far end. One path throughout, including each green gate.
const spans = {
  gron: ['vault', 5, 6],
  kanal: ['surf', 5, 10, 'surf', 14, 19, 'rail', 22, 27],
  vinter: ['rope', 5, 6, 'rope', 10, 11, 'rope', 15, 16],
  aula: ['vault', 3, 5, 'rail', 8, 11, 'vault', 17, 19],
  gang: ['slide', 4, 9, 'slide', 14, 18],
  fot: ['wall', 2, 6, 'kick', 6, 7, 'wall', 7, 11, 'kick', 11, 12],
  neon: ['rail', 4, 7, 'wall', 14, 18, 'kick', 18, 19],
  rosa: ['vault', 1, 2],
  vita: ['kick', 2, 5, 'surf', 8, 11],
  blakalla: ['skim', 3, 5, 'skim', 10, 12],
  grotta: ['wall', 3, 5, 'kick', 5, 6, 'vault', 12, 14],
  dOmk: ['vault', 3, 5, 'vault', 11, 13],
  dDusch: ['slide', 5, 8],
  dBastu: ['slide', 2, 3],
  dAnga: ['slide', 1, 2],
  dom: ['wall', 4, 10, 'kick', 10, 11, 'wall', 12, 15, 'kick', 15, 16, 'wall', 20, 23, 'kick', 23, 24, 'rail', 27, 30],
  spiral: ['surf', 7, 25, 'rail', 28, 32],
  lykta: ['rope', 3, 4, 'rope', 9, 10, 'rope', 12, 13],
  trapp: ['kick', 3, 6, 'surf', 8, 12],
  lutande: ['surf', 2, 6, 'surf', 11, 15],
  kolonnad: ['wall', 3, 6, 'kick', 6, 7, 'rope', 12, 13, 'rope', 18, 19],
  labyrint: ['rail', 3, 7, 'slide', 11, 15, 'vault', 19, 20],
  hOmk: ['vault', 4, 6, 'slide', 9, 11],
  hDusch: ['slide', 4, 7, 'vault', 9, 10],
  hBastu: ['slide', 2, 3],
  hAnga: ['slide', 2, 3],
  is: ['ice', 2, 5, 'ice', 7, 9, 'ice', 13, 16, 'ice', 17, 21],
  skymning: ['rail', 7, 12, 'rope', 15, 16],
  djungel: ['rope', 4, 5, 'rope', 6, 7, 'wall', 9, 12, 'kick', 12, 13, 'rope', 17, 18, 'rope', 21, 22, 'rope', 27, 28, 'rail', 31, 33, 'rope', 36, 37],
  manet: ['surf', 5, 9, 'surf', 13, 17, 'skim', 19, 21, 'surf', 27, 32],
  strom: ['current', 7, 13, 'skim', 18, 22, 'current', 29, 34],
  aero: ['rope', 6, 7, 'kick', 12, 15, 'surf', 19, 26, 'rail', 29, 32],
  hall: ['wall', 4, 8, 'kick', 8, 9, 'rope', 13, 14, 'vault', 16, 17, 'rail', 19, 23, 'surf', 27, 34, 'skim', 40, 45, 'current', 47, 53, 'wall', 58, 61, 'kick', 61, 62, 'surf', 64, 70],
}

// Extra height in expanded metres. Leave the low rooms, door heads and passage ends alone.
const hills = {
  gron: [1,0, 4,.9, 8,0],
  kanal: [2,0, 5,1.8, 9,-.35, 10,.3, 14,2, 18,-.3, 19,.45, 22,1.5, 27,0],
  vinter: [2,0, 6,1.6, 9,.5, 13,2.4, 18,.4, 21,0],
  aula: [4,0, 9,1.7, 13,0],
  fot: [2,0, 7,1.55, 11,.25, 14,0],
  neon: [2,0, 5,1.5, 10,0, 14,1.6, 19,0],
  vita: [1,0, 5,1.85, 8,1.7, 11,0],
  dom: [2,0, 9,2.4, 13,.5, 20,2.8, 25,.2, 28,1.6, 33,0],
  spiral: [1,0, 7,4.2, 25,0, 28,1.55, 33,0],
  lykta: [1,0, 6,1.7, 11,.5, 16,0],
  trapp: [1,0, 7,4.6, 8,6.1, 12,0, 15,1.2, 19,0],
  lutande: [1,0, 2,.65, 5,-.35, 6,.2, 11,3.8, 14,-.2, 15,.6, 18,0],
  kolonnad: [2,0, 6,2.3, 11,0, 16,2.2, 20,0],
  is: [2,0, 7,1.5, 10,0, 13,1.8, 16,0],
  skymning: [2,0, 7,2.7, 13,0, 16,1.45, 19,0],
  djungel: [2,0, 7,3.3, 13,.25, 20,4.1, 25,.2, 30,2.6, 36,1.2, 39,0],
  manet: [2,0, 5,3.1, 8,-.25, 9,.65, 13,4.3, 16,0, 17,.55, 19,0, 22,0, 27,4.5, 31,-.25, 32,.55, 35,0],
  aero: [2,0, 9,4.7, 10,6, 14,1.2, 19,5.6, 25,-.2, 26,.8, 31,3.55, 36,0],
  hall: [1,0, 7,3.4, 12,.35, 17,3.5, 21,.4, 27,5.5, 33,0, 34,.75, 38,0, 53,0, 59,3.5, 64,6, 69,0, 70,.8, 74,0],
}

export function obstacles(track, section) {
  const { first, room } = section, heights = hills[room] ?? [], moves = spans[room]
  for (let j = 2; j < heights.length; j += 2) {
    const a = heights[j-2], b = heights[j], low = heights[j-1]
    for (let i = a+1; i <= b; i++) track[first+i].y += low + (heights[j+1] - low) * (i-a) / (b-a)
  }
  let side = 1
  for (let j = 0; j < moves.length; j += 3) {
    const type = moves[j], a = first + moves[j+1], b = first + moves[j+2]
    for (let i = a; i < b; i++) {
      const p = track[i], q = track[i+1]
      // Only a fixed landing can support a ramp, grab or wall.
      if (p.kind !== '+') p.kind = '.'
      if (q.kind === '~' || q.kind === '!') q.kind = '.'
      p.move = type
      p.side = side
      if (type === 'kick') side *= -1
      if (type === 'skim' || type === 'current') {
        if (i !== a) p.y = .07
        if (type === 'current') q.y = i+1 === b ? .65 : .07
      }
    }
  }
}

export const moves = {
  surf: ['Surf', 0x13cde9, 'Styr upp på kanten för höjd, ned för fart'],
  ice: ['Is', 0x9fe5ff, 'Sväng tidigt på isen'],
  current: ['Medström', 0x228dff, 'Följ strömmen mellan bojarna'],
  skim: ['Vattenstuds', 0x38afff, 'Håll hopp och farten uppe över vattnet'],
  rail: ['Räcke', 0xffbf36, 'Håll balansen längs räcket'],
  rope: ['Repsving', 0xe9a33c, 'Håll hopp för att svinga, släpp för att flyga'],
  wall: ['Vägglöpning', 0xca83ff, 'Spring längs den randiga väggen'],
  kick: ['Vägghopp', 0xb791ff, 'Hoppa från väggen mot ringen'],
  slide: ['Glidning', 0xff6688, 'Glid under bommen för extra fart'],
  vault: ['Över bommen', 0x84e97c, 'Håll framåt för att ta dig över bommen'],
}

// Fade the bank into the flat entry, exit and checkpoint decks.
export function surface(p, q, t, across) {
  const base = p.y + (q.y - p.y) * t
  if (p.move !== 'surf') return base
  const bank = Math.min(p.banked ? 1 : t * 2, q.banked ? 1 : (1 - t) * 2)
  return base + .46 * across * across * bank - .11 * Math.sin(Math.PI * t) ** 2
}

// A fixed length pendulum. Height is relative to the line joining the two platforms.
export function swingHeight(p, t) {
  const radius = p.distance * .84, x = (t - .5) * p.distance
  return Math.sqrt(radius ** 2 - (p.distance / 2) ** 2) - Math.sqrt(radius ** 2 - x * x)
}

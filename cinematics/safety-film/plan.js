// The safety film, joke by joke. To cut one, delete its row; to move one, move its row: everything else follows.
// Each row gives the drawing, its duration, the sound cues [second, name] and an optional music level.
const jokes = [
  ['kort', 2.5, []],
  ['valkommen', 4.25, []],
  ['stege', 4, [[2.75, 'pling']]],
  // fire
  ['brandvakt', 4.25, [[0, 'eld'], [2, 'eld']]],
  ['samling', 4.25, [[0, 'eld'], [2, 'eld']]],
  ['aska', 4.25, [[2, 'tick'], [3, 'tick']], 0.35],
  // well-being
  ['skamt', 7, [[4.25, 'tavla'], [4.75, 'skratt']], 0.12],
  ['skvaller', 6.25, [[0.75, 'viska'], [1.33, 'viska'], [2, 'viska'], [2.58, 'viska'], [3.25, 'viska'], [3.83, 'viska'], [4.1, 'tavla']]],
  ['namn', 5.25, [[2.25, 'knack'], [2.5, 'knack']]],
  ['baken', 10, [[3.25, 'pling'], [4, 'pling'], [4.75, 'pling'], [6.75, 'klong'], [7.75, 'fel']]],
  ['chef', 6.75, [[2.5, 'knack'], [5, 'knack']]],
  ['ladan', 6.75, [[1.5, 'svisch'], [5.5, 'eld']]],
  ['utredning', 8, [[2.75, 'snyft'], [3.75, 'snyft'], [6, 'pling']]],
  ['gava', 5.5, [[2.75, 'pling']]],
  // The transfer leads straight to tank 35.
  ['vakt', 8, [[1, 'duns'], [3, 'duns'], [5, 'duns'], [7, 'duns']]],
  ['fylls', 4, [[0.25, 'klong'], [1, 'fyll'], [2.75, 'bank'], [3, 'bank']], 0.3],
  // the end
  ['slut', 3, [], 0],
]

export const texts = {
  kort: ['NÄSTE INFORMERAR', 'Säkerhet på arbetsplatsen'], slut: 'SÄKERHET',
  welcome: 'Välkommen till Näste.', samling: 'SAMLINGSPLATS', skamt: 'LÖNESAMTAL', tidning: ['BORGÅBLADET', 'ALLA VET NU'],
  svar: ['A: Ler.', 'B: Ler mer.', 'C: Byter bransch.'], lada: 'KLAGOMÅL', gava: ['OMPLACERING', 'Botten av tank 35'],
}

let start = 0
export const scenes = jokes.map(([id, secs, sounds, music = 1]) => {
  const s = { id, start, secs, sounds, music }
  start += secs
  return s
})
export const duration = start
export const cuts = Object.fromEntries(scenes.map(s => [s.id, s.start]))

// The safety film, joke by joke. To cut one, delete its row; to move one, move its row: everything else follows.
// [id, seconds, the narrator's lines, sounds, how loud the music is, [when, how loud it is from then on]]. id: its drawing (work.js, people.js, tanks.js).
// lines: [from, to, text…], in seconds from the joke's start (more than one text: rows on top of each other).
// sounds: [when, what] (sound.js).
const jokes = [
  ['kort', 2.5, [], []],
  ['valkommen', 4.25, [[0.5, 3.75, 'Välkommen till Näste. Här kommer alla hem.']], []],
  // heights
  ['stege', 4, [[0.25, 4, 'Stegen ska stå på fast mark.']], [[2.75, 'pling']]],
  ['nat', 4.75, [[0.25, 4.75, 'Vid fall räddas du av skyddsnätet.']], [[2.25, 'fall'], [3.25, 'duns']]],
  // fire
  ['rokning', 6, [[0.25, 2.5, 'Rökning dödar.']], [[3.5, 'svets'], [5.25, 'svisch']]],
  ['brandvakt', 4.25, [[0.25, 4.25, 'Vid heta arbeten ska det finnas en brandvakt.']], [[0, 'eld'], [2, 'eld']]],
  ['samling', 4.25, [[0.25, 4.25, 'Vid brand, gå lugnt till samlingsplatsen.']], [[0, 'eld'], [2, 'eld']]],
  ['aska', 4.25, [[0.25, 4.25, 'Brandvakten stannar en timme efter arbetet.']], [[2, 'tick'], [3, 'tick']], 0.35],
  // well-being
  ['skamt', 7, [[0.25, 2.75, 'Ett skämt är bara roligt om alla skrattar.']], [[4.25, 'tavla'], [4.75, 'skratt']], 0.12],
  ['skvaller', 6.25, [[0.25, 4, 'Skvaller skadar.']], [[0.75, 'viska'], [1.33, 'viska'], [2, 'viska'], [2.58, 'viska'], [3.25, 'viska'], [3.83, 'viska'], [4.1, 'tavla']]],
  ['namn', 5.25, [[0.25, 5.25, 'Vi nämner inga namn.']], [[2.25, 'knack'], [2.5, 'knack']]],
  ['baken', 10, [[0.25, 3.25, 'Din kollega tar dig på baken. Vad gör du?'], [8, 10, 'Fel. Verktyg ska användas.']], [[3.25, 'pling'], [4, 'pling'], [4.75, 'pling'], [6.75, 'klong'], [7.75, 'fel']]],
  ['chef', 6.75, [[0.25, 2.25, 'Prata med din chef.']], [[2.5, 'knack'], [5, 'knack']]],
  ['ladan', 6.75, [[0.25, 4.5, 'Alla klagomål hamnar på rätt plats.']], [[1.5, 'svisch'], [5.5, 'eld']]],
  ['utredning', 8, [[0.25, 8, 'Alla klagomål utreds opartiskt.']], [[2.75, 'snyft'], [3.75, 'snyft'], [6, 'pling']]],
  ['ursakt', 4.75, [[0.25, 4.75, 'En ursäkt ska vara uppriktig.']], [[1.25, 'stampel'], [2.5, 'stampel'], [3.75, 'stampel']]],
  ['gava', 5.5, [[0.25, 5.5, 'Den som säger ifrån belönas.']], [[2.75, 'pling']]],
  // tanks and gas (the gift leads into them)
  ['gas', 5.5, [[0.25, 2.5, 'Mät alltid gasen först.']], [[0.75, 'pip'], [1.25, 'pip'], [1.75, 'pip'], [2.25, 'pip'], [2.5, 'pip'], [2.75, 'pip'], [3, 'pip'], [3.25, 'pip'], [3.75, 'klick']], 0.4],
  ['vakt', 8, [[0.25, 8, 'Gå aldrig in i en tank utan vakt utanför.']], [[1, 'duns'], [3, 'duns'], [5, 'duns'], [7, 'duns']]],
  ['fylls', 6.75, [], [[0.25, 'klong'], [1, 'fyll'], [2.75, 'bank'], [3, 'bank'], [5.75, 'bank'], [6, 'bank']], 0.3, [4, 1.7]],
  // the end
  ['buller', 4.5, [[0.25, 2.25, 'Buller kan skada hörseln.']], [[2.25, 'buller']], 0.5, [2.25, 0]],
  ['paus', 5.75, [[0.25, 5, 'Och ta regelbundna pauser.']], [[4.5, 'klick'], [5.25, 'small']], 1, [4.5, 0]],
  ['slut', 3, [], [], 0],
]

export const texts = {
  kort: ['NÄSTE INFORMERAR', 'Säkerhet på arbetsplatsen'], slut: 'SÄKERHET',
  nat: 'Får ej användas', samling: 'SAMLINGSPLATS', skamt: 'LÖNESAMTAL', tidning: ['MORGONBLADET', 'ALLA VET NU'],
  svar: ['A: Ler.', 'B: Ler mer.', 'C: Byter bransch.'], lada: 'KLAGOMÅL', forlat: 'FÖRLÅT', gava: ['OMPLACERING', 'Botten av tank 35'], volym: 'MUSIK',
}

let start = 0
// scenes: { id, start, secs, lines, sounds, music, change: [when, how loud] }
export const scenes = jokes.map(([id, secs, lines, sounds, music = 1, change]) => {
  const s = { id, start, secs, lines, sounds, music, change }
  start += secs
  return s
})
export const duration = start
export const cuts = Object.fromEntries(scenes.map(s => [s.id, s.start]))

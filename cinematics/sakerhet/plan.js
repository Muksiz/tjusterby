// The safety film, joke by joke. To cut one, delete its row; to move one, move its row: everything else follows.
// [id, seconds, the narrator's lines, sounds, how loud the music is, [when, how loud it is from then on]]. id: its drawing (work.js, people.js, tanks.js).
// lines: [from, to, text…], in seconds from the joke's start (more than one text: rows on top of each other).
// sounds: [when, what] (sound.js).
const jokes = [
  ['kort', 2.75, [], []],
  ['valkommen', 6, [[0.5, 3.75, 'Välkommen till Näste. Här kommer alla hem.'], [4, 6, 'Förr eller senare.']], []],
  // heights
  ['stege', 5, [[0.25, 5, 'Stegen ska stå på fast mark.']], [[2.75, 'pling']]],
  ['nat', 5.75, [[0.25, 5.75, 'Vid fall räddas du av skyddsnätet.']], [[2.25, 'fall'], [3.25, 'duns']]],
  // fire
  ['rokning', 6, [[0.25, 2.5, 'Rökning dödar.']], [[3.5, 'svets'], [5.25, 'svisch']]],
  ['brandvakt', 5.25, [[0.25, 5.25, 'Vid heta arbeten ska det finnas en brandvakt.']], [[0, 'eld'], [2.5, 'eld']]],
  ['samling', 5.5, [[0.25, 5.5, 'Vid brand, gå lugnt till samlingsplatsen.']], [[0, 'eld'], [2.5, 'eld']]],
  ['aska', 5.5, [[0.25, 5.5, 'Brandvakten stannar en timme efter arbetet.']], [[2, 'tick'], [3, 'tick'], [4, 'tick'], [5, 'tick']], 0.35],
  // well-being
  ['skamt', 7, [[0.25, 2.75, 'Ett skämt är bara roligt om alla skrattar.']], [[4.25, 'tavla'], [4.75, 'skratt']], 0.12],
  ['skoj', 6.5, [[0.25, 3, 'Lite skoj måste man tåla.']], [[2.25, 'svets'], [4.5, 'pling']]],
  ['skvaller', 6.75, [[0.25, 4, 'Skvaller skadar.']], [[0.75, 'viska'], [1.5, 'viska'], [2.25, 'viska'], [3, 'viska'], [4, 'tavla']]],
  ['namn', 6, [[0.25, 6, 'Vi nämner inga namn.']], [[2.25, 'knack'], [2.5, 'knack']]],
  ['baken', 11, [[0.25, 3.25, 'Din kollega tar dig på baken. Vad gör du?'], [8, 11, 'Fel. Verktyg ska användas', 'med skyddshandskar.']], [[3.25, 'pling'], [4, 'pling'], [4.75, 'pling'], [6.75, 'klong'], [7.75, 'fel']]],
  ['chef', 7.5, [[0.25, 2.25, 'Prata med din chef.'], [2.5, 7.5, 'Gäller det din chef, prata med hans chef.']], [[2.5, 'knack'], [5, 'knack']]],
  ['ladan', 7, [[0.25, 4.5, 'Alla klagomål hamnar på rätt plats.']], [[1.5, 'svisch'], [5.5, 'eld']]],
  ['lyssnar', 6, [[0.25, 6, 'Vår handläggare lyssnar alltid.']], []],
  ['avstand', 6, [[0.25, 6, 'Respektera kollegans personliga utrymme.']], [[1.75, 'knack'], [3.75, 'tuta']]],
  ['utredning', 8, [[0.25, 8, 'Alla klagomål utreds opartiskt.']], [[2.75, 'snyft'], [3.75, 'snyft'], [6, 'pling']]],
  ['ursakt', 5.5, [[0.25, 5.5, 'En ursäkt ska vara uppriktig.']], [[1, 'stampel'], [2.25, 'stampel'], [3.5, 'stampel'], [4.75, 'stampel']]],
  ['gava', 6, [[0.25, 6, 'Den som säger ifrån belönas.']], [[2.75, 'pling']]],
  // tanks and gas (the gift leads into them)
  ['gas', 7, [[0.25, 2.5, 'Mät alltid gasen först.'], [4.75, 7, 'Utmärkt. Nu är det säkert.']], [[0.75, 'pip'], [1.25, 'pip'], [1.75, 'pip'], [2.25, 'pip'], [2.5, 'pip'], [2.75, 'pip'], [3, 'pip'], [3.25, 'pip'], [3.75, 'klick']], 0.4],
  ['svavel', 9, [[0.25, 2.75, 'Svavelväte luktar ruttna ägg.'], [3, 9, 'Känner du inte lukten längre är det', 'antingen ofarligt eller för sent.']], [[7.25, 'duns']]],
  ['vakt', 8, [[0.25, 8, 'Gå aldrig in i en tank utan vakt utanför.']], [[1, 'duns'], [3, 'duns'], [5, 'duns'], [7, 'duns']]],
  ['fylls', 7, [], [[0.25, 'klong'], [1, 'fyll'], [2.75, 'bank'], [3, 'bank'], [5.75, 'bank'], [6, 'bank']], 0.3, [4, 1.7]],
  // the end
  ['buller', 6, [[0.25, 2.25, 'Buller kan skada hörseln.']], [[2.25, 'buller']], 0.5, [2.25, 0]],
  ['paus', 6.5, [[0.25, 5, 'Och ta regelbundna pauser.']], [[4.5, 'klick'], [5.25, 'small']], 1, [4.5, 0]],
  ['slut', 4.5, [], [], 0],
]

export const texts = {
  kort: ['NÄSTE INFORMERAR', 'Säkerhet på arbetsplatsen'], slut: ['SÄKERHET', 'Det är ditt eget fel.'],
  nat: ['Får ej användas,', 'nytt'], samling: 'SAMLINGSPLATS', skamt: 'LÖNESAMTAL', tidning: ['MORGONBLADET', 'ALLA VET NU'],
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

// The newsreel's cut clock and every line in it. Africa runs at 92.4 bpm: its refrain begins on LEAD beats after the card,
// and from there a drum hits the water on each beat.
export const AFRICA = 20.4,
  LEAD = 8,
  // where in the recording the refrain begins (s): the one number to change if the first splash comes beside the beat
  REFRAIN = 70.25
export const beat = i => AFRICA + (i * 60) / 92.4
export const duration = 59
export const cuts = {
  leader: 0,
  title: 1.8,
  quay: 4.6,
  label: 9.4,
  board: 14.2,
  card: AFRICA,
  dawn: beat(4),
  line: beat(8),
  masks: beat(18),
  fish: beat(23),
  sauna: beat(32),
  turn: 49.6,
  store: 53,
  end: 55.2,
}
// the smiling label is on, the toast is raised, the fish has its mask, the hands go up, the door is shut
export const rings = [[14.45, 15.35], [15.85, 16.75]]
export const cues = { slap: 12.2, toast: 17.6, mask: beat(27), school: beat(29), steam: 41.9, vote: 43.9, mine: 46.7, slam: 55 }
// [from, to, text, how]: a caption without how; 'title' is the newsreel's own card, 'card' an intertitle
export const lines = [
  [cuts.title, cuts.quay, 'NÄSTE-JOURNALEN|1975|Näste städar!', 'title'],
  [4.9, 9.1, 'Vårstädning i Sköldvik! 690 fat arsenik ska till havs.'],
  [9.8, 12.1, 'Är det farligt?'],
  [14.4, 17.3, 'Tidningen ringer.'],
  [17.6, 20.3, 'Beslutet är enhälligt.'],
  [cuts.card, cuts.dawn, 'Man hade ju|gjort det förr.', 'card'],
  [cuts.line + 0.6, cuts.line + 5.2, '400 fat.'],
  [cuts.masks + 0.1, cuts.fish, 'Näste har alltid tänkt på havet.'],
  [41.5, 43.8, '1975 håller regeringen krismöte.'],
  [44, 46.6, 'Alla röstar nej till dumpningen.'],
  [49.8, 52.9, 'Enskeri vänder.'],
]

// Radio Gupi 104,2 (once its mast on Teleberget is up, setStation; a cassette in the cruise's cars before): plays while the camera follows a vehicle (main.js: followChip). Like every sound in the game it
// is synthesised (sound.js gives the audio context and the radio's bus): a little band plays made-up songs in the style
// of the vehicle (dansband for tractors and trucks, synth covers for Kreppelby's cruising cars, coffee-table jazz on the bus and the train, disco on the plane),
// through a filter that makes it sound like a car radio, with a station jingle between songs. radioNews(text) breaks in
// with the news; a Swedish voice reads it if the browser has one on the device (never a network voice), else the
// headline just shows. A Jokerit truck's radio is a wreck (radioPoor): thin, crackling, out of tune, cutting out.
// Songs, artists and the station are invented, except at Kreppelby's night cruise (style 'cruise'): there the station
// plays synth covers of old tunes that are long out of copyright (COVERS: Grieg, Beethoven, Stephen Foster), arranged
// here note by note from the originals. Never add a tune that is still under copyright (a cover needs a licence,
// however it is played): only the public domain, or invented songs.
import { audio, radioLevel, duckAmb } from './sound.js'

// There is no radio station until Radio Gupi's mast on Teleberget is built (p_gupi): until then a followed vehicle plays
// its worn cassette (main.js followChip), and so do the night cruise's old cars (tape: no jingle, no news, and a far worse
// sound than the radio's: muffled, hissing, saturated, the pitch wobbling and the level sagging; R.tape, setPoor).
// Radio Gupi has its own name, slogan (in English, always) and jingle, and the newsreader says the slogan
const STATIONS = {
  tape: { name: 'Kassettbandspelaren', icon: '📼', tape: true },
  gupi: { name: 'Radio Gupi 104,2', icon: '📻', slogan: 'your local gupi dealer', say: 'Radio Gupi, your local gupi dealer' },
}
let station = STATIONS.tape
export const stationName = () => `${station.icon} ${station.name}` + (station.slogan ? ` · ${station.slogan}` : '')
export function setStation(gupi) { station = gupi ? STATIONS.gupi : STATIONS.tape }
const STYLE_OF = { traktor: 'dans', bonde: 'dans', lastbil: 'dans', dumper: 'dans', buss: 'lugn', tag: 'lugn', gods: 'lugn', lovisaGods: 'lugn', sopbil: 'dans', flyg: 'disco', cruise: 'cruise', ville: 'dans' }
const SONGS = {
  dans: ['Grusvägens ros', 'Dumpern och jag', 'Diesel i blodet', 'Kärlek vid Kullo', 'Måndag i Box', 'Höbalsvalsen', 'Tankbil till Sköldvik', 'Gropig väg till Hax', 'Raggarvals på Jackarbyvägen', 'Fenor i natt'],
  lugn: ['Sista tåget från Tjusterby', 'Regn över Borgå å', 'Pendeln hem', 'Kaffe på Biltema', 'Stilla kväll i Saxby', 'Perrong 2'],
  disco: ['Tel Aviv i natt', 'Landningsljus', 'Flygplatsfeber', 'Höjdskräck', 'Gate 7'],
}
const ARTISTS = {
  dans: ['Dansbandet Rostfritt', 'Kullberts kapell', 'Hindhår-Hasse & Grusgänget'],
  lugn: ['Duo Tyysteri', 'Borgå å-trion', 'Fröken Saxby'],
  disco: ['DJ Kreppelby', 'Saxby Sound System', 'Tjusterby Air Force'],
  cruise: ['Synthraggarna', 'Kreppelby Kromfenor', 'Fenor & Frekvenser'],
}
// ---------- the night cruise's synth covers ----------
// Each bar: notes, one a step ('A3', 'D#4', 'Bb3'; '-' holds the note before, '.' is a rest), and one chord, or two
// (one each half). beat: steps a beat (the drum machine), e: seconds a step for each round (Bergakungens sal speeds up).
const COVERS = [
  { t: 'I Bergakungens sal', by: 'Grieg', beat: 2, e: [.22, .17, .13], bars: [
    ['A3 B3 C4 D4 E4 C4 E4 -', 'Am'], ['D#4 B3 D#4 - D4 A#3 D4 -', 'E'], ['A3 B3 C4 D4 E4 C4 E4 A4', 'Am'], ['G4 E4 C4 E4 G4 - - -', 'C'],
    ['E4 F#4 G4 A4 B4 G4 B4 -', 'Em'], ['A#4 F#4 A#4 - A4 F4 A4 -', 'B'], ['E4 F#4 G4 A4 B4 G4 B4 E5', 'Em'], ['D5 B4 G4 B4 D5 - - -', 'G']] },
  { t: 'Ode till glädjen', by: 'Beethoven', beat: 2, e: [.19, .19], bars: [
    ['E4 - E4 - F4 - G4 -', 'C'], ['G4 - F4 - E4 - D4 -', 'G'], ['C4 - C4 - D4 - E4 -', 'C'], ['E4 - - D4 D4 - - -', 'G'],
    ['E4 - E4 - F4 - G4 -', 'C'], ['G4 - F4 - E4 - D4 -', 'G'], ['C4 - C4 - D4 - E4 -', 'C'], ['D4 - - C4 C4 - - -', 'G C'],
    ['D4 - D4 - E4 - C4 -', 'G'], ['D4 - E4 F4 E4 - C4 -', 'G C'], ['D4 - E4 F4 E4 - D4 -', 'G C'], ['C4 - D4 - G3 - - -', 'C G'],
    ['E4 - E4 - F4 - G4 -', 'C'], ['G4 - F4 - E4 - D4 -', 'G'], ['C4 - C4 - D4 - E4 -', 'C'], ['D4 - - C4 C4 - - -', 'G C']] },
  { t: 'För Elise', by: 'Beethoven', beat: 2, e: [.13, .13, .13], bars: [
    ['E5 D#5 E5 B4 D5 C5', 'Am'], ['A4 - - C4 E4 A4', 'Am'], ['B4 - - E4 G#4 B4', 'E'], ['C5 - - E4 E5 D#5', 'Am'],
    ['E5 D#5 E5 B4 D5 C5', 'Am'], ['A4 - - C4 E4 A4', 'Am'], ['B4 - - E4 C5 B4', 'E'], ['A4 - - . E5 D#5', 'Am']] },
  { t: 'Oh! Susanna', by: 'Foster', beat: 2, e: [.15, .15, .15], bars: [
    ['C4 D4 E4 G4 G4 A4 G4 E4', 'C'], ['C4 D4 E4 E4 D4 C4 D4 -', 'C G'], ['C4 D4 E4 G4 G4 A4 G4 E4', 'C'], ['C4 D4 E4 E4 D4 D4 C4 -', 'G C'],
    ['F4 - F4 - A4 - - -', 'F'], ['A4 - G4 G4 E4 C4 D4 -', 'C G'], ['C4 D4 E4 G4 G4 A4 G4 E4', 'C'], ['C4 D4 E4 E4 D4 D4 C4 -', 'G C']] },
  { t: 'Morgonstämning', by: 'Grieg', beat: 3, e: [.19, .19, .19, .19], bars: [
    ['G4 E4 D4 C4 D4 E4', 'C'], ['G4 E4 D4 C4 D4 E4', 'C'], ['D4 E4 G4 E4 G4 A4', 'G'], ['E4 A4 G4 E4 D4 C4', 'Am C']] },
]
const HOLD = -1, PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const noteOf = n => n === '-' ? HOLD : n === '.' ? null : (+n.at(-1) + 1) * 12 + PC[n[0]] + (n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0)
const chordOf = c => { const pc = PC[c[0]] + (c[1] === '#' ? 1 : c[1] === 'b' ? -1 : 0); return { root: 48 + pc, minor: c.endsWith('m') } }
for (const c of COVERS) c.bars = c.bars.map(([n, ch]) => ({ n: n.split(' ').map(noteOf), c: ch.split(' ').map(chordOf) }))
let coverOrder = []
// tempo (quarter notes a minute), the bars' chords (degrees of the major scale) and how many times the song goes round
const STYLES = {
  dans: { bpm: 184, prog: [[0, 0, 4, 4, 0, 0, 4, 0], [0, 3, 0, 4, 0, 3, 4, 0]], rounds: 4 },
  lugn: { bpm: 84, prog: [[0, 5, 1, 4, 0, 5, 1, 4], [0, 3, 2, 5, 1, 4, 0, 0]], rounds: 2 },
  disco: { bpm: 118, prog: [[5, 3, 0, 4, 5, 3, 0, 4], [0, 4, 5, 3, 0, 4, 5, 3]], rounds: 3 },
}
const SCALE = [0, 2, 4, 5, 7, 9, 11]
const pick = a => a[Math.floor(Math.random() * a.length)]
const hz = m => 440 * 2 ** ((m - 69) / 12)

// ---------- instruments: each plays one note at time t into out ----------
function voice(A, out, t, f, { type = 'sine', a = .01, d = .3, vol = .1, lp = 0, detune = 0, release = .08 }) {
  const { ctx } = A, o = ctx.createOscillator(), g = ctx.createGain()
  // the Jokerit truck's radio: every note a bit out of tune
  o.type = type; o.frequency.value = f; o.detune.value = detune + (R?.poor ? (Math.random() - .5) * 60 : 0)
  // a worn cassette: the pitch wobbles (wow and flutter, one shared wobble for every note)
  const wow = R?.tape && R.nodes?.wow
  if (wow) { wow.connect(o.detune); o.onended = () => wow.disconnect(o.detune) }
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a)
  g.gain.setValueAtTime(vol, t + Math.max(a, d - release)); g.gain.exponentialRampToValueAtTime(.0001, t + d + release)
  if (lp) { const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = lp; o.connect(l).connect(g) } else o.connect(g)
  g.connect(out); o.start(t); o.stop(t + d + release + .05)
}
function hit(A, out, t, { f = 7000, type = 'highpass', d = .04, vol = .04 }) {
  const { ctx } = A, s = ctx.createBufferSource(), l = ctx.createBiquadFilter(), g = ctx.createGain()
  s.buffer = A.noise; l.type = type; l.frequency.value = f
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d)
  s.connect(l).connect(g).connect(out); s.start(t, Math.random() * 5); s.stop(t + d + .02)
}
function kick(A, out, t) {
  const { ctx } = A, o = ctx.createOscillator(), g = ctx.createGain()
  o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + .12)
  g.gain.setValueAtTime(.32, t); g.gain.exponentialRampToValueAtTime(.0001, t + .25)
  o.connect(g).connect(out); o.start(t); o.stop(t + .3)
}
const accordion = (A, out, t, f, d) => { for (const dt of [-8, 8]) voice(A, out, t, f, { type: 'sawtooth', a: .02, d, vol: .035, lp: 2600, detune: dt }) }
const bell = (A, out, t, f, vol = .07) => { voice(A, out, t, f, { a: .003, d: .7, vol, release: .5 }); voice(A, out, t, f * 2.76, { a: .003, d: .25, vol: vol * .3, release: .2 }) }

// ---------- a song: a key, a chord progression, and a tune made of two phrases (A A B A) ----------
function makeSong(style) {
  if (style === 'cruise') {
    // every cover once, in a shuffled order, before any comes round again
    if (!coverOrder.length) coverOrder = [...COVERS].sort(() => Math.random() - .5)
    const c = coverOrder.pop(), n = c.bars.length
    return { style, cover: c, title: `${c.t} (${c.by})`, artist: pick(ARTISTS.cruise), bars: n * c.e.length, e: bar => c.e[Math.floor(bar / n)], len: bar => c.bars[bar % n].n.length }
  }
  const S = STYLES[style], key = 55 + Math.floor(Math.random() * 7), prog = pick(S.prog)
  const phrase = () => {
    const notes = []
    let deg = pick([0, 2, 4])
    for (let i = 0; i < 16; i++) {
      // longer notes in the slow songs, more rests in the disco
      const rest = Math.random() < (style === 'disco' ? .35 : style === 'lugn' ? .3 : .15)
      if (i % 2 && style === 'lugn' && Math.random() < .6) { notes.push(null); continue }
      if (rest) { notes.push(null); continue }
      deg = Math.max(-2, Math.min(9, deg + pick([-2, -1, -1, 1, 1, 2, 0])))
      notes.push(deg)
    }
    return notes
  }
  const a = phrase(), b = phrase()
  return { style, key, prog, tune: [a, a, b, a], title: pick(SONGS[style]), artist: pick(ARTISTS[style]), bars: 8 * S.rounds }
}
const scaleNote = (key, deg) => key + 12 * Math.floor(deg / 7) + SCALE[((deg % 7) + 7) % 7]
// the chord on a degree: root, third, fifth (in the scale, so minor where the scale says so)
const chord = (key, deg) => [0, 2, 4].map(k => scaleNote(key, deg + k))

// one eighth note of the song
function play(A, out, song, bar, step, t, e) {
  if (song.cover) return playCover(A, out, song, bar, step, t, e)
  const deg = song.prog[bar % 8], ch = chord(song.key, deg), root = ch[0] - 12
  const ph = song.tune[Math.floor((bar % 8) / 2)], m = ph[(bar % 2) * 8 + step]
  if (song.style === 'dans') {
    // oom-pah: bass on the beats (root, then fifth), the chord on the off-beats
    if (step % 2 === 0) voice(A, out, t, hz(step % 4 ? ch[2] - 12 : root), { type: 'triangle', d: e * .9, vol: .16 })
    else { for (const n of ch) voice(A, out, t, hz(n), { type: 'square', d: e * .5, vol: .018, lp: 1800 }); hit(A, out, t, { d: .03, vol: .025 }) }
    if (m != null) accordion(A, out, t, hz(scaleNote(song.key, m) + 12), e * .95)
  } else if (song.style === 'lugn') {
    // brushes, a soft piano on the one and the and-of-two, a walking bass
    if (step === 0 || step === 3) for (const n of ch) voice(A, out, t, hz(n), { a: .01, d: e * 3, vol: .03, release: .4 })
    if (step % 2 === 0) voice(A, out, t, hz(step === 6 ? scaleNote(song.key, deg + 1) - 12 : root + (step === 4 ? 7 : 0)), { type: 'triangle', d: e * 1.6, vol: .12 })
    // brushes: soft swishes (short loud bursts sound like a crackling radio on a phone)
    hit(A, out, t, { type: 'bandpass', f: 3200, d: .18, vol: step % 2 ? .005 : .009 })
    if (m != null) voice(A, out, t, hz(scaleNote(song.key, m) + 12), { type: 'triangle', a: .05, d: e * 1.8, vol: .06, release: .2 })
  } else {
    // four on the floor, open hi-hats on the off-beats, an octave bass and a pad
    if (step % 2 === 0) kick(A, out, t); else hit(A, out, t, { d: .09, vol: .03 })
    voice(A, out, t, hz(root + (step % 2 ? 12 : 0)), { type: 'sawtooth', d: e * .6, vol: .05, lp: 900 })
    if (step === 0) for (const n of ch) voice(A, out, t, hz(n), { type: 'sawtooth', a: .3, d: e * 7, vol: .012, lp: 1200, release: .3 })
    if (m != null) voice(A, out, t, hz(scaleNote(song.key, m) + 24), { type: 'square', d: e * .7, vol: .03, lp: 3000 })
  }
}

// one step of a synth cover: a drum machine, a pulsing bass, a pad on each chord and a lead with an echo
function snare(A, out, t) { hit(A, out, t, { type: 'bandpass', f: 1800, d: .14, vol: .09 }); voice(A, out, t, 190, { type: 'triangle', a: .002, d: .06, vol: .06 }) }
function playCover(A, out, song, bar, step, t, e) {
  const B = song.cover.bars[bar % song.cover.bars.length], len = B.n.length, half = B.c.length > 1 && step >= len / 2
  const c = B.c[half ? 1 : 0], beat = song.cover.beat
  if (step % beat === 0) ((step / beat) % 2 ? snare : kick)(A, out, t)
  hit(A, out, t, { d: .03, vol: step % beat ? .03 : .015 })
  voice(A, out, t, hz(c.root + (step % 2 ? 12 : 0)), { type: 'sawtooth', d: e * .7, vol: .05, lp: 750 })
  if (step === 0 || (B.c.length > 1 && step === len / 2)) {
    const d = e * len / B.c.length
    for (const k of [0, c.minor ? 3 : 4, 7]) voice(A, out, t, hz(c.root + 12 + k), { type: 'sawtooth', a: .08, d, vol: .012, lp: 1500, release: .2 })
  }
  const m = B.n[step]
  if (m == null || m === HOLD) return
  let d = 1
  while (B.n[step + d] === HOLD) d++
  for (const [type, detune, vol] of [['square', 0, .028], ['sawtooth', 9, .02]]) voice(A, out, t, hz(m), { type, detune, d: e * d * .92, vol, lp: 3200 })
  voice(A, out, t + e * 1.5, hz(m), { type: 'square', d: e * d * .8, vol: .009, lp: 2200 })
}

// ---------- the station ----------
let R = null, onNow = null, readingUntil = 0
// fn({ title, artist } or { news } or null): what the radio is playing now, for the follow chip
export function radioListener(fn) { onNow = fn }
function build(A) {
  const { ctx } = A
  // a car radio: no deep bass, no shine, a bit of hiss
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 100
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4800
  const pk = ctx.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 1400; pk.gain.value = 4
  const all = ctx.createGain(); all.gain.value = .0001
  // the bad radio's distortion (a clipping curve, or none) and its dropouts (drop dips)
  const ws = ctx.createWaveShaper(), drop = ctx.createGain()
  // the bad radio's crackles go through crk, shut the moment the radio is good again (some are queued ahead)
  const crk = ctx.createGain(); crk.connect(hp)
  hp.connect(pk).connect(lp).connect(ws).connect(drop).connect(all).connect(A.out)
  const music = ctx.createGain(); music.connect(hp)
  const hiss = ctx.createBufferSource(), hf = ctx.createBiquadFilter(), hg = ctx.createGain()
  hiss.buffer = A.noise; hiss.loop = true; hf.type = 'bandpass'; hf.frequency.value = 3000; hg.gain.value = .006
  hiss.connect(hf).connect(hg).connect(hp); hiss.start()
  // tuning in: a sweep of static (a cassette: the deck's clunk as it starts)
  const t = ctx.currentTime
  if (R.tape) { hit(A, hp, t, { type: 'lowpass', f: 900, d: .06, vol: .25 }); hit(A, hp, t + .09, { type: 'lowpass', f: 600, d: .05, vol: .15 }) }
  else hit(A, hp, t, { type: 'bandpass', f: 2500, d: .5, vol: .08 })
  all.gain.setTargetAtTime(1, t + .2, .3)
  // the cassette's wow (a slow drift) and flutter (a fast tremble), in cents, into each note's detune (voice)
  const wow = ctx.createGain(), sway = []; wow.gain.value = 1
  for (const [f, c] of [[.55, 22], [7.3, 7]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.value = c; o.connect(g).connect(wow); o.start(); sway.push(o) }
  const nodes = { ctx, music, all, hiss, sway, hp, lp, hg, ws, drop, crk, wow }
  setPoor(nodes, R.poor)
  return nodes
}
// overdriven: quiet notes pushed up into a crunchy ceiling
const CLIP = (() => { const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) c[i] = Math.tanh((i / 511.5 - 1) * 12) * .15; return c })()
// a tired tape head: soft saturation
const SAT = (() => { const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) c[i] = Math.tanh((i / 511.5 - 1) * 3) * .4; return c })()
// the sound: a Jokerit truck's wrecked radio (poor), a worn cassette (R.tape, before Radio Gupi's mast) or the radio
function setPoor(n, poor) {
  const t = n.ctx.currentTime, tape = R?.tape
  n.hp.frequency.setTargetAtTime(poor ? 450 : tape ? 230 : 100, t, .1); n.lp.frequency.setTargetAtTime(poor ? 2200 : tape ? 1900 : 4800, t, .1)
  n.hg.gain.setTargetAtTime(poor ? .035 : tape ? .05 : .006, t, .1); n.ws.curve = poor ? CLIP : tape ? SAT : null
  // a good radio again: no dropouts or crackles left over from those already queued
  n.crk.gain.cancelScheduledValues(t); n.crk.gain.setValueAtTime(poor ? 1 : 0, t)
  if (!poor && !tape) { n.drop.gain.cancelScheduledValues(t); n.drop.gain.setTargetAtTime(1, t, .05) }
}
// the followed truck's radio is Jokerit's (bad) or not; its sticker can change while it is followed
export function radioPoor(poor) {
  if (!R || !!R.poor === !!poor) return
  R.poor = !!poor
  if (R.nodes) setPoor(R.nodes, R.poor)
  if (R.song && !R.reading) onNow?.({ title: R.song.title, artist: R.song.artist, poor: R.poor, tape: R.tape })
}
function jingle(A, out, t) {
  // (a cassette: only the hiss between songs)
  if (station.tape) return 1.2
  // Radio Gupi's call sign: "Gu-pi", two notes down and up on a square lead, then a chord
  if (station === STATIONS.gupi) {
    voice(A, out, t, hz(76), { type: 'square', a: .01, d: .22, vol: .045, lp: 2400 }); voice(A, out, t + .26, hz(83), { type: 'square', a: .01, d: .34, vol: .045, lp: 2400 })
    for (const n of [59, 63, 66]) voice(A, out, t + .66, hz(n), { type: 'triangle', a: .02, d: .9, vol: .05, release: .4 })
    return 1.9
  }
  // the station's call sign: a bell arpeggio over a chord
  ;[72, 76, 79, 84].forEach((n, i) => bell(A, out, t + i * .14, hz(n)))
  for (const n of [60, 64, 67]) voice(A, out, t + .56, hz(n), { type: 'triangle', a: .02, d: .9, vol: .05, release: .4 })
  return 1.8
}
function nextSong() {
  R.song = makeSong(R.style); R.bar = 0; R.step = 0
  if (!R.reading) onNow?.({ title: R.song.title, artist: R.song.artist, poor: R.poor, tape: R.tape })
}
setInterval(() => {
  const A = audio()
  if (!R || !A) return
  if (!R.nodes) { R.nodes = build(A); R.t = A.ctx.currentTime + .5; R.t += jingle(A, R.nodes.music, R.t); nextSong() }
  const ctx = A.ctx
  if (R.t < ctx.currentTime) R.t = ctx.currentTime + .05 // after a long stall: start again from now
  // notes are queued 1.2 s ahead, so a busy frame or two doesn't leave a gap
  while (R.t < ctx.currentTime + 1.2) {
    const e = R.song.e ? R.song.e(Math.min(R.bar, R.song.bars - 1)) : 30 / STYLES[R.style].bpm
    if (R.bar >= R.song.bars) { R.t += jingle(A, R.nodes.music, R.t + e); nextSong(); continue }
    play(A, R.nodes.music, R.song, R.bar, R.step, R.t, e)
    if (R.poor) {
      // crackles, and now and then the signal all but goes
      if (Math.random() < .35) hit(A, R.nodes.crk, R.t + Math.random() * e, { f: 2500, d: .012, vol: .12 })
      if (Math.random() < .02) { const g = R.nodes.drop.gain, d = .2 + Math.random() * .6; g.setTargetAtTime(.08, R.t, .02); g.setTargetAtTime(1, R.t + d, .05) }
    } else if (R.tape && Math.random() < .03) {
      // the worn tape's dropouts: the sound sags and comes back muffled
      const g = R.nodes.drop.gain, d = .08 + Math.random() * .3; g.setTargetAtTime(.3, R.t, .03); g.setTargetAtTime(1, R.t + d, .08)
    }
    R.t += e
    if (++R.step === (R.song.len ? R.song.len(R.bar) : 8)) { R.step = 0; R.bar++ }
  }
  if (R.reading && performance.now() > readingUntil) endNews()
}, 60)

// kind: the followed vehicle's kind, or null to switch off. A vehicle of the same style keeps the song going.
// poor: the vehicle's radio is a Jokerit truck's (see radioPoor)
export function radio(kind, poor = false) {
  const style = kind && STYLE_OF[kind], tape = !!station.tape
  if (R && R.style === style && R.tape === tape) { radioPoor(poor); return }
  if (R?.nodes) {
    const { ctx, all, hiss, sway } = R.nodes
    all.gain.setTargetAtTime(.0001, ctx.currentTime, .15); for (const o of [hiss, ...sway]) o.stop(ctx.currentTime + 1)
    setTimeout(() => all.disconnect(), 1200)
  }
  clearTimeout(newsTimer)
  if (R?.reading) { window.speechSynthesis?.cancel(); R.reading = false }
  R = style ? { style, poor: !!poor, tape } : null
  duckAmb(!!R)
  if (!R) onNow?.(null)
}

// ---------- the news ----------
let voices = [], newsTimer = 0
const loadVoices = () => { voices = (window.speechSynthesis?.getVoices() || []).filter(v => /^sv/i.test(v.lang) && v.localService) }
if (window.speechSynthesis) { loadVoices(); speechSynthesis.addEventListener?.('voiceschanged', loadVoices) }
function endNews() {
  if (!R?.reading) return
  R.reading = false
  if (R.nodes) R.nodes.music.gain.setTargetAtTime(1, R.nodes.ctx.currentTime, .4)
  if (R.song) onNow?.({ title: R.song.title, artist: R.song.artist, poor: R.poor, tape: R.tape })
}
// text: a headline (plain text). Returns false if the radio is off or already reading.
export function radioNews(text) {
  const A = audio()
  if (!R?.nodes || !A || R.reading || station.tape) return false
  R.reading = true
  const ctx = A.ctx, t = ctx.currentTime
  R.nodes.music.gain.setTargetAtTime(.12, t, .3)
  // the news signature: two pips
  bell(A, R.nodes.all, t + .1, hz(88), .05); bell(A, R.nodes.all, t + .35, hz(88), .05)
  onNow?.({ news: text, poor: R.poor })
  const level = radioLevel()
  readingUntil = performance.now() + 7000
  if (voices.length && level > .01) {
    const u = new SpeechSynthesisUtterance(`${station.say}. Nyheter. ${text}`)
    u.voice = voices[0]; u.lang = voices[0].lang; u.rate = 1.05; u.volume = Math.min(1, level * 1.4)
    const mine = R
    u.onend = u.onerror = () => { if (R === mine) readingUntil = performance.now() + 600 }
    readingUntil = performance.now() + 30000
    newsTimer = setTimeout(() => speechSynthesis.speak(u), 700)
  }
  return true
}

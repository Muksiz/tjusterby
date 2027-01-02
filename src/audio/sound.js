// Sound: Web Audio effects and ambience. The M5 also loads local recordings when driven.
// sfx(name) plays an effect. ambient(state, dt) is called by the game loop with what the camera hears
// (world/listen.js): beds of sea, leaves, crickets, road and data-centre hum that never start or stop, only
// glide up and down, and buses that gulls, birdsong, owls and passing cars play into, which glide the same
// way. So moving the camera crossfades the soundscape. Three volumes (master, effects, ambience) come from
// the settings. Nothing plays until the player has clicked or pressed a key (browsers require that), and
// nothing at all while master volume is zero.
import { createTrafficSound } from './trafficsound.js'
import { createCrashSound } from './crashsound.js'

let ctx = null, master = null, sfxBus = null, ambBus = null, ambDuck = null, ambShut = null, radioBus = null, noiseBuf = null, brownBuf = null
let engineBus = null, levelBus = null, paused = false
const vol = { master: 1, sfx: 1, amb: 1, radio: .7 }
const MASTER = .55
// the ambience's top note out in the open, and inside a car with its windows up
const OPEN = 20000, SHUT = 900
// sliders are linear, ears are not
const curve = v => v * v
const now = () => ctx.currentTime

function init() {
  if (ctx) return true
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return false
  ctx = new AC()
  master = ctx.createGain()
  master.gain.value = MASTER * curve(vol.master)
  // a gentle limiter so stacked effects never clip
  const comp = ctx.createDynamicsCompressor()
  comp.threshold.value = -14; comp.ratio.value = 6
  master.connect(comp).connect(ctx.destination)
  sfxBus = ctx.createGain(); sfxBus.gain.value = curve(vol.sfx); sfxBus.connect(master)
  // the ambience goes down a little while the radio plays (duckAmb)
  ambDuck = ctx.createGain(); ambDuck.connect(master)
  ambBus = ctx.createGain(); ambBus.gain.value = curve(vol.amb); 
  // (and through the car's body when one sits in it: cabin)
  ambShut = ctx.createBiquadFilter(); ambShut.type = 'lowpass'; ambShut.frequency.value = OPEN; ambShut.Q.value = .3
  ambBus.connect(ambShut).connect(ambDuck)
  radioBus = ctx.createGain(); radioBus.gain.value = curve(vol.radio); radioBus.connect(master)
  // white noise, and brown noise (white, integrated) for the deep rumbles; long enough not to be heard looping
  const n = ctx.sampleRate * 7
  noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate); brownBuf = ctx.createBuffer(1, n, ctx.sampleRate)
  engineBus = { ctx, out: sfxBus, noise: noiseBuf, brown: brownBuf }
  levelBus = { ctx, sfx: sfxBus, amb: ambBus, noise: noiseBuf, brown: brownBuf }
  const d = noiseBuf.getChannelData(0), b = brownBuf.getChannelData(0)
  let y = 0
  for (let i = 0; i < n; i++) { d[i] = Math.random() * 2 - 1; y = (y + .02 * d[i]) / 1.02; b[i] = y * 3.5 }
  return true
}
// the first click or key press unlocks audio
const unlock = () => { if (!paused && init() && ctx.state === 'suspended') ctx.resume() }
addEventListener('pointerdown', unlock, { capture: true })
addEventListener('keydown', unlock, { capture: true })
document.addEventListener('visibilitychange', () => { if (!ctx) return; if (paused || document.hidden) ctx.suspend(); else if (vol.master > 0) ctx.resume() })

// v: any of { master, sfx, amb, radio }, each 0 to 1
export function setVolume(v) {
  Object.assign(vol, v)
  if (!ctx) return
  master.gain.setTargetAtTime(MASTER * curve(vol.master), now(), .05)
  sfxBus.gain.setTargetAtTime(curve(vol.sfx), now(), .05)
  ambBus.gain.setTargetAtTime(curve(vol.amb), now(), .05)
  radioBus.gain.setTargetAtTime(curve(vol.radio), now(), .05)
  if (!paused && vol.master > 0 && ctx.state === 'suspended' && !document.hidden) ctx.resume()
}
// Freeze the audio clock too, so scheduled effects continue at the same point.
export function pauseAudio(on) {
  paused = on
  if (!ctx) return
  if (on) ctx.suspend()
  else if (!document.hidden && vol.master > 0) ctx.resume()
}
const ready = () => !paused && vol.master > 0 && ctx && ctx.state === 'running'
// for the radio (radio.js): the context, its bus and white noise while sound can play, else null; how loud the radio is
// overall (for the newsreader's voice, which does not go through Web Audio); and the ambience ducked or not
export const audio = () => ready() ? { ctx, out: radioBus, noise: noiseBuf } : null
// for the player's engine (enginesound.js) and the van's (vansound.js): the effects' bus, while sound can play
export const engineAudio = () => ready() ? engineBus : null
// for a level with its own audio engine (audio/oilsound.js): both buses and noise buffers while sound can play
export const levelAudio = () => ready() ? levelBus : null
const crashAudio = createCrashSound(() => ready() ? { ctx, out: sfxBus } : null)
export const preloadCrashAudio = () => crashAudio.preload()
export const radioLevel = () => curve(vol.master) * curve(vol.radio)
export function duckAmb(d) { if (ctx) ambDuck.gain.setTargetAtTime(d ? .45 : 1, now(), .6) }

// ---------- building blocks ----------
function env(g, t, a, peak, d, end = .0001) {
  g.gain.setValueAtTime(.0001, t)
  g.gain.exponentialRampToValueAtTime(peak, t + a)
  g.gain.exponentialRampToValueAtTime(end, t + a + d)
}
function tone(freq, { type = 'sine', t = now(), a = .005, d = .3, vol = .3, to = null, glide = d, out = sfxBus, detune = 0 } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain()
  o.type = type; o.frequency.setValueAtTime(freq, t); o.detune.value = detune
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + glide)
  env(g, t, a, vol, d)
  o.connect(g).connect(out)
  o.start(t); o.stop(t + a + d + .05)
  return o
}
function noise({ t = now(), a = .005, d = .2, vol = .3, type = 'bandpass', f = 2000, q = 1, to = null, out = sfxBus } = {}) {
  const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain()
  s.buffer = noiseBuf; s.loop = true
  fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q
  if (to) fl.frequency.exponentialRampToValueAtTime(to, t + a + d)
  env(g, t, a, vol, d)
  s.connect(fl).connect(g).connect(out)
  s.start(t, Math.random()); s.stop(t + a + d + .05)
}
function lowpass(f, out = sfxBus) { const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = f; l.connect(out); return l }

// ---------- effects ----------
const FX = {
  // the till
  buy() { const t = now(); noise({ type: 'highpass', f: 5000, d: .05, vol: .12, t }); tone(1320, { type: 'triangle', d: .18, vol: .16, t: t + .03 }); tone(1760, { type: 'triangle', d: .4, vol: .16, t: t + .1 }) },
  // a project goes through: a small major chord
  project() { const t = now();[523, 659, 784, 1047].forEach((f, i) => tone(f, { type: 'triangle', t: t + i * .07, d: .6, vol: .1 })) },
  // a brown envelope changes hands
  kuvert() { const t = now(); for (let i = 0; i < 4; i++) noise({ f: 3200 + Math.random() * 1500, q: 1.5, t: t + i * .06, d: .07, vol: .09 }); tone(220, { t: t + .28, d: .08, vol: .1 }) },
  // the newspaper lands on the doormat
  paper() { const t = now(); noise({ type: 'lowpass', f: 1800, to: 300, d: .22, vol: .3, t }); noise({ f: 4000, q: 1, d: .12, vol: .06, t: t + .02 }) },
  // a new number of the newspaper is out: it lands, and a little bell
  edition() { FX.paper(); const t = now() + .16;[[1175, 0], [1568, .16], [2349, .16]].forEach(([f, w], i) => tone(f, { t: t + w, d: i === 2 ? .9 : .75, vol: i === 2 ? .035 : .1 })) },
  // the presses stop: the exposé
  expose() { FX.paper(); const t = now() + .15, l = lowpass(900);[98, 117, 147].forEach(f => tone(f, { type: 'sawtooth', t, a: .02, d: 1.4, vol: .09, out: l })) },
  golden() { const t = now();[1568, 2093, 2637, 3136, 4186].forEach((f, i) => tone(f, { t: t + i * .06, d: .5, vol: .07 })) },
  // lobster dinner: glasses clink
  dinner() { const t = now(); tone(2900, { t, d: .6, vol: .07 }); tone(3480, { t: t + .12, d: .7, vol: .06 }) },
  // the Laxfest: the grill sizzles
  party() { noise({ type: 'highpass', f: 3500, a: .1, d: 1.6, vol: .05 }) },
  // the riots in Lovisa: horns from every street
  honk() {
    const t = now(), l = lowpass(1400)
    for (let i = 0; i < 3; i++) { tone(330, { type: 'square', t: t + i * .32, d: .2, vol: .07, out: l }); tone(415, { type: 'square', t: t + i * .32, d: .2, vol: .05, out: l }) }
    for (let i = 0; i < 2; i++) tone(262, { type: 'square', t: t + 1.2 + i * .45, d: .3, vol: .06, out: l })
  },
  // a train horn in the distance
  train(out = sfxBus) {
    const t = now(), l = lowpass(1300, out);[311, 370, 466].forEach(f => tone(f, { type: 'sawtooth', t, a: .08, d: 1.1, vol: .05, out: l }))
    ;[311, 370, 466].forEach(f => tone(f * .89, { type: 'sawtooth', t: t + 1.35, a: .06, d: .8, vol: .045, out: l }))
  },
  // the sea comes in over Hammars
  flood() {
    const t = now()
    noise({ type: 'lowpass', f: 300, to: 900, a: 2.5, d: 5, vol: .22, t })
    for (let i = 0; i < 14; i++) { const s = t + 1 + Math.random() * 5, f = 300 + Math.random() * 500; tone(f, { t: s, d: .08, vol: .05, to: f * 1.8, glide: .08 }) }
  },
  // the police arrive
  siren() {
    const t = now(), l = lowpass(2200)
    for (let i = 0; i < 4; i++) { tone(650, { type: 'triangle', t: t + i * .9, d: .42, vol: .08, out: l }); tone(870, { type: 'triangle', t: t + i * .9 + .45, d: .42, vol: .08, out: l }) }
  },
  // the cell door
  clang() {
    const t = now()
    noise({ type: 'lowpass', f: 2500, d: .08, vol: .3, t });[180, 461, 757, 1103, 1520].forEach((f, i) => tone(f, { t, d: 2.4 - i * .3, vol: .12 / (i + 1) }))
    noise({ f: 5000, q: 3, d: .03, vol: .1, t: t + 1.1 }); noise({ f: 4200, q: 3, d: .03, vol: .1, t: t + 1.25 })
  },
  // a dump truck in the ditch: a thud, scraping metal and gravel
  crash() {
    if (crashAudio.play('bump', .85)) return
    const t = now(); tone(70, { to: 35, d: .5, vol: .5, t }); noise({ type: 'lowpass', f: 900, to: 200, d: .9, vol: .35, t }); noise({ f: 2600, q: 2, d: .4, vol: .08, t: t + .05 })
  },
  // player car collision scaled by intensity (0..1)
  carBump(k = .5) {
    if (crashAudio.play('bump', k)) return
    const t = now(), s = Math.max(.1, Math.min(1, k))
    tone(110 + 40 * s, { to: 32, d: .18 + .25 * s, vol: .16 + .42 * s, t })
    noise({ type: 'bandpass', f: 1400 + 800 * s, q: 1.3, to: 320, d: .12 + .26 * s, vol: .12 + .34 * s, t })
    if (s > .45) noise({ f: 4200, q: 2.5, d: .14, vol: .1 * s, t: t + .03 })
  },
  // the player's car into the water: the smack, the wash over the bonnet, the engine coughing out and air bubbling up
  carSplash(k = .5) {
    const t = now(), s = Math.max(.25, Math.min(1, k))
    tone(120, { to: 34, d: .4, vol: .2 + .35 * s, t })
    noise({ type: 'lowpass', f: 2400, to: 300, a: .01, d: .8 + .8 * s, vol: .2 + .3 * s, t }); noise({ f: 3400, q: .6, a: .06, d: 1.6, vol: .1 * s, t: t + .1 })
    for (let i = 0; i < 4; i++) tone(74 - i * 9, { type: 'sawtooth', to: 40, d: .13, vol: .09 - i * .018, t: t + .25 + i * .2 + i * i * .04 })
    for (let i = 0; i < 26; i++) { const f = rand(170, 420); tone(f, { to: f * 1.7, d: .09, vol: .045 * (1 - i / 32), t: t + 1.1 + i * .2 + Math.random() * .15 }) }
  },
  // fatal player car crash: real crunching metal, shattering glass, and heavy chassis slam
  carCrash(k = 1) {
    if (crashAudio.play('fatal', k)) return
    const t = now(), l = lowpass(420)
    tone(88, { to: 26, d: .95, vol: .65, t })
    noise({ type: 'lowpass', f: 2000, to: 180, d: 1.15, vol: .52, t })
    for (let i = 0; i < 4; i++) noise({ f: 3800 + Math.random() * 2400, q: 3.2, d: .14 + Math.random() * .1, vol: .14, t: t + .03 + i * .06 })
    tone(132, { type: 'sawtooth', to: 38, a: .08, d: 1.9, vol: .16, t: t + .06, out: l })
  },
  // authentic Finnish sauna steam hiss (löyly) when throwing water on the hot kiuas stones
  loyly() {
    const t = now()
    noise({ type: 'bandpass', f: 3200, to: 1100, q: 0.7, a: 0.04, d: 1.45, vol: 0.24, t })
    noise({ type: 'highpass', f: 4800, a: 0.02, d: 0.65, vol: 0.12, t: t + 0.05 })
  },
  // a wooden door on its hinges and into its frame; a blind running on its cords
  // the handle pressed down, the latch drawn out of its plate with a knock in the wood, a little air and a dry hinge as it
  // swings, and the handle let go of
  doorOpen() {
    const t = now(), k = rand(.94, 1.06)
    const click = (at, vol, f) => { noise({ f: f * k, q: 1.4, a: .001, d: .016, vol, t: at }); tone(f * .83 * k, { a: .001, d: .028, vol: vol * .16, t: at }) }
    click(t, .1, 2100); noise({ f: 1300, q: .8, a: .02, d: .07, vol: .022, t: t + .015 })
    const u = t + .12
    click(u, .24, 2700); click(u + .021, .12, 1900)
    noise({ type: 'lowpass', f: 520, a: .002, d: .07, vol: .3, t: u })
    for (const [f, d, v] of [[94, .13, .2], [171, .1, .11], [288, .07, .06], [455, .045, .03]]) tone(f * k, { a: .002, d, vol: v, t: u })
    noise({ type: 'lowpass', f: 260, to: 480, a: .2, d: .5, vol: .07, t: u + .04 })
    // (the hinge sticks and slips: small knocks, unevenly apart, that the door leaf rings to)
    for (let s = u + .16, gap = rand(.03, .04); s < u + .62; s += gap * rand(.7, 1.35), gap *= 1.035) noise({ f: rand(620, 760) * k, q: 7, a: .001, d: .018, vol: rand(.015, .05), t: s })
    click(u + .5, .05, 1700)
  },
  doorShut() { const t = now(); noise({ type: 'lowpass', f: 420, a: .1, d: .4, vol: .06, t }); tone(105, { to: 55, d: .16, vol: .34, t: t + .42 }); noise({ type: 'lowpass', f: 1300, d: .07, vol: .22, t: t + .42 }); noise({ f: 2300, q: 4, d: .03, vol: .1, t: t + .47 }) },
  blinds() { const t = now(); for (let i = 0; i < 14; i++) noise({ f: rand(2600, 4200), q: 2.5, d: .025, vol: rand(.025, .06), t: t + i * .042 }); noise({ f: 1500, q: 2, d: .05, vol: .1, t: t + .62 }) },
  // ----- the swimming hall (world/bath/bathworld.js): everything rings a little off its tiles -----
  splash() {
    const t = now()
    noise({ type: 'lowpass', f: 2600, to: 420, a: .01, d: .55, vol: .34, t }); noise({ f: 3600, q: .6, a: .03, d: .9, vol: .08, t: t + .05 })
    tone(150, { to: 62, d: .22, vol: .2, t }); drops(t + .18, 7, .035)
  },
  // an arm through the water; a leg in the shallows
  stroke() { const t = now(); noise({ f: rand(620, 900), to: 1500, q: .8, a: .09, d: .36, vol: .085, t }); drops(t + .2, 2, .014) },
  wade() { const t = now(); noise({ f: rand(480, 700), to: 1100, q: .9, a: .05, d: .24, vol: .075, t }); drops(t + .1, 2, .014) },
  drip() { drops(now(), 6, .03) },
  // shoes on stone, and bare feet on wet tiles
  step() { const t = now(); tone(rand(150, 185), { to: 80, d: .06, vol: .06, t }); noise({ f: rand(1700, 2300), q: 1.4, d: .04, vol: .03, t }) },
  perfect() { tone(650, { to: 975, d: .085, vol: .034 }); noise({ f: 1050, to: 500, d: .065, vol: .04 }) },
  skip() { noise({ f: 1350, to: 3800, q: .7, d: .14, vol: .09 }); drops(now()+.055, 3, .022) },
  grind() { noise({ f: 3900, to: 1450, q: 2, d: .32, vol: .06 }); tone(835, { to: 580, d: .09, vol: .018 }) },
  skate() { noise({ type: 'highpass', f: 2300, to: 5100, a: .045, d: .29, vol: .037 }) },
  swing() { noise({ f: 300, to: 1600, a: .065, d: .25, q: .7, vol: .08 }) },
  gate() { tone(820, { to: 1230, d: .14, vol: .047 }); tone(1640, { t: now()+.08, d: .22, vol: .032 }) },
  spring() { tone(190, { to: 630, d: .21, vol: .055 }); noise({ f: 610, to: 2100, d: .17, vol: .07 }) },
  wetstep() { const t = now(), f = rand(900, 1300); noise({ type: 'lowpass', f, to: 300, d: .07, vol: .06, t }); noise({ f: f * 2.6, q: 1.6, a: .01, d: .05, vol: .018, t: t + .045 }) },
  shower() { const t = now(); noise({ type: 'highpass', f: 2400, a: .25, d: 6.4, vol: .06, t }); noise({ f: 900, q: .5, a: .25, d: 6.4, vol: .05, t }) },
  slide() { const t = now(); noise({ f: 500, to: 1900, q: .7, a: .5, d: 6.5, vol: .13, t }); noise({ type: 'lowpass', f: 380, a: .4, d: 6.5, vol: .12, t }) },
  locker() { const t = now(); noise({ type: 'lowpass', f: 1500, d: .06, vol: .16, t }); for (const [f, v] of [[420, .05], [910, .03], [1630, .02]]) tone(f, { t, d: .22, vol: v }); noise({ f: 3900, q: 4, d: .03, vol: .05, t: t + .1 }) },
  grass() { const t = now(); noise({ f: rand(2600, 3800), q: .8, a: .02, d: .1, vol: .028, t }); noise({ type: 'lowpass', f: 320, d: .07, vol: .05, t }) },
  // ----- the story (story/main.js): the computer's mail and keys, a text message, a hall getting up -----
  mail() { const t = now(); tone(784, { type: 'triangle', d: .22, vol: .1, t }); tone(1175, { type: 'triangle', d: .5, vol: .1, t: t + .13 }) },
  // a white key of the cabin's piano (n: 0..7, C to C; .5 between two: the black one there)
  piano(n = 0) {
    const t = now(), at = [0, 2, 4, 5, 7, 9, 11, 12], semi = n % 1 ? at[Math.floor(n)] + 1 : at[n], f = 261.63 * 2 ** (semi / 12)
    for (const [k, v, d] of [[1, .2, 1.5], [2, .07, 1], [3, .035, .6], [4.02, .015, .35]]) tone(f * k, { type: k === 1 ? 'triangle' : 'sine', d, vol: v, t, detune: k === 1 ? 4 : 0 })
    noise({ f: 1800, q: 1.2, d: .02, vol: .05, t })
  },
  // the boat's outboard motor is pulled going, and runs as it puts out
  outboard() {
    const t = now()
    for (const k of [0, .55]) noise({ f: 900, to: 2600, q: .9, a: .04, d: .22, vol: .11, t: t + k })
    const l = lowpass(700); tone(46, { type: 'sawtooth', t: t + .8, a: .15, d: 4.2, to: 92, glide: 2.6, vol: .3, out: l }); tone(69, { type: 'square', t: t + .8, a: .2, d: 4.2, to: 138, glide: 2.6, vol: .09, out: l })
    noise({ type: 'lowpass', f: 500, to: 900, a: .6, d: 3.8, vol: .16, t: t + .8 })
  },
  key() { noise({ f: rand(2300, 3100), q: 2, d: .025, vol: .06 }) },
  page() { const t = now(); noise({ f: 3200, q: .7, d: .09, vol: .09, t }); noise({ f: 4600, q: .8, d: .12, vol: .07, t: t + .08 }) },
  sms() { const t = now(); for (const k of [0, .16]) tone(1480, { type: 'square', d: .07, vol: .025, t: t + k }) },
  rise() { const t = now(); noise({ type: 'lowpass', f: 300, to: 900, a: .25, d: .9, vol: .5, t }); for (let i = 0; i < 90; i++) noise({ f: rand(900, 2300), q: 1.2, d: .035, vol: rand(.03, .09), t: t + 1.6 + i * .06 + Math.random() * .05 }) },
  // ----- shared mechanical / UI accents (datacenter, tycoon, simhall) -----
  bell() { const t = now(); for (let i = 0; i < 7; i++) { tone(2210, { t: t + i * .055, d: .5, vol: .02 }); tone(3680, { t: t + i * .055, d: .3, vol: .012 }) } },
  bump(k = 1) { const t = now(); noise({ type: 'lowpass', f: 380, d: .16, vol: .14 + .3 * k, t }); tone(70, { to: 40, d: .2, vol: .1 + .2 * k, t }); if (k > .3) noise({ f: 1700, q: .8, d: .12, vol: .16 * k, t }) },
  // a die on a board, and a piece set down on it
  dice() { const t = now();[0, .17, .31, .42, .5, .56].forEach((at, i) => { noise({ f: rand(1500, 2300), q: 2.2, d: .03, vol: .2 - i * .025, t: t + .15 + at }); tone(rand(330, 420), { to: 190, d: .04, vol: .08 - i * .01, t: t + .15 + at }) }) },
  tap() { const t = now(); noise({ f: rand(1100, 1500), q: 1.8, d: .025, vol: .11, t }); tone(rand(240, 280), { to: 150, d: .045, vol: .07, t }) },
  tick() { noise({ f: 3900, q: 5, d: .012, vol: .03 }) },
  // ----- the council's votes (tycoon/voteroom.js) -----
  // the lamp goes back and forth, higher the nearer it is to the answer (k 0 to 1); the heart, harder when it all hangs on one (n 2)
  voteTick(k = 0) { const t = now(); tone(520 + 420 * k, { type: 'triangle', d: .035, vol: .07, t }); noise({ f: 2600, q: 3, d: .012, vol: .05, t }) },
  voteHeart(n = 1) { const t = now(); for (const [at, v] of [[0, 1], [.17, .7]]) { tone(74, { to: 42, d: .16, vol: .22 * n * v, t: t + at }); tone(148, { to: 70, d: .06, vol: .05 * n * v, t: t + at }) } },
  // a yes, each one higher than the last (n: how many there are now), and a no
  voteYes(n = 1) { const t = now(), f = [523, 659, 784, 988, 1175][n - 1] ?? 523; tone(f, { type: 'triangle', d: .5, vol: .2, t }); tone(f * 2, { d: .35, vol: .07, t: t + .02 }); noise({ type: 'lowpass', f: 900, d: .05, vol: .2, t }) },
  voteNo() { const t = now(), l = lowpass(620); tone(139, { type: 'square', d: .38, vol: .16, t, out: l }); tone(131, { type: 'square', d: .38, vol: .14, t, out: l }); noise({ type: 'lowpass', f: 500, d: .07, vol: .25, t }) },
  voteGavel() { const t = now(); for (const at of [0, .22]) { noise({ f: 1100, q: 1.2, d: .05, vol: .4, t: t + at }); tone(210, { to: 120, d: .12, vol: .3, t: t + at }) } },
  // it goes through: the gavel, a fanfare and, against the odds (big 1), coins
  voteWin(big = 0) {
    FX.voteGavel(); const t = now() + .2
    for (const [f, at, d] of [[523, 0, .16], [659, .12, .16], [784, .24, .16], [1047, .36, 1.3], [784, .36, 1.3], [659, .36, 1.3]]) { tone(f, { type: 'triangle', t: t + at, d, vol: .13 }); tone(f, { type: 'sawtooth', t: t + at, d: d * .7, vol: .025, detune: 7 }) }
    tone(131, { t: t + .36, d: 1, vol: .2 })
    if (big) for (let i = 0; i < 22; i++) tone(rand(1900, 3600), { type: 'triangle', t: t + .5 + i * .06 + Math.random() * .03, d: .16, vol: .05 })
  },
  voteLose() { const t = now(), l = lowpass(800);[[311, 0], [294, .26], [277, .52], [233, .78]].forEach(([f, at], i) => tone(f, { type: 'sawtooth', t: t + at, d: i === 3 ? 1 : .24, to: i === 3 ? 208 : null, vol: .11, out: l })) },
  // the reporter's camera
  voteFlash() { const t = now(); noise({ f: 4200, q: 2, d: .025, vol: .22, t }); noise({ f: 2600, q: 2, d: .03, vol: .16, t: t + .06 }); tone(5200, { to: 9000, a: .05, d: .5, vol: .012, t: t + .09 }) },
  win() { const t = now();[523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, { type: 'triangle', t: t + i * .14, d: i === 5 ? 1.2 : .25, vol: .12 })) },
}
// n drops falling on water, over a second or so
function drops(t, n, vol) { for (let i = 0; i < n; i++) { const f = rand(620, 1500); tone(f, { t: t + Math.random() * .12 * n, a: .003, d: .07, vol: vol * rand(.4, 1), to: f * 1.7, glide: .05 }) } }
export function sfx(name, ...args) { if (ready() && FX[name]) FX[name](...args) }

// ---------- ambience ----------
const rand = (a, b) => a + Math.random() * (b - a)
function filter(type, f, q = .7) { const l = ctx.createBiquadFilter(); l.type = type; l.frequency.value = f; l.Q.value = q; return l }
function gain(v) { const g = ctx.createGain(); g.gain.value = v; return g }
// a looping noise source that never stops
function loop(buf) { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(0, Math.random() * 6); return s }
// a slow wobble added to a parameter (around the value the parameter has)
function wobble(param, rate, depth, type = 'sine') { const o = ctx.createOscillator(), g = gain(depth); o.type = type; o.frequency.value = rate; o.connect(g).connect(param); o.start(); return o }
// a bed: a gain that starts silent and a stereo pan, into the ambience bus; fill(input) wires its sources
function bed(fill) {
  const g = gain(0), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null
  if (p) g.connect(p).connect(ambBus); else g.connect(ambBus)
  fill?.(g)
  return { g, p, v: 0, pan: 0 }
}
const panner = (v, out) => { if (!ctx.createStereoPanner) return out; const p = ctx.createStereoPanner(); p.pan.value = v; p.connect(out); return p }

let B = null
function buildBeds() {
  B = {
    // waves: a deep swell and a brighter wash on the shore, each rising and falling on its own slow cycle
    sea: bed(g => {
      const swell = gain(.6), wash = gain(.22)
      wobble(swell.gain, .085, .4); wobble(wash.gain, .13, .2)
      loop(brownBuf).connect(filter('lowpass', 480)).connect(swell).connect(g)
      const bp = filter('bandpass', 950, .5); wobble(bp.frequency, .13, 350)
      loop(noiseBuf).connect(bp).connect(wash).connect(g)
    }),
    // wind in the leaves
    leaves: bed(g => {
      const bp = filter('bandpass', 2600, .45), k = gain(.5)
      wobble(bp.frequency, .05, 700); wobble(k.gain, .07, .35)
      loop(noiseBuf).connect(bp).connect(k).connect(g)
    }),
    // crickets in the fields on a summer night: two of them, pulsing, slightly out of step
    crickets: bed(g => {
      for (const [f, r, pan] of [[4300, 15.5, -.4], [4720, 17.2, .4]]) {
        const o = ctx.createOscillator(), chirp = gain(.5), group = gain(.5)
        o.frequency.value = f; o.start()
        wobble(chirp.gain, r, .5, 'square'); wobble(group.gain, rand(.6, .9), .5)
        o.connect(chirp).connect(group).connect(filter('lowpass', 6000)).connect(panner(pan, g))
      }
    }),
    // the E18: a low rumble under the cars that pass (passing cars play into this bus as well)
    road: bed(g => { loop(brownBuf).connect(filter('lowpass', 200)).connect(gain(.35)).connect(g) }),
    // a data centre: mains hum and cooling fans
    dc: bed(g => {
      const l = filter('lowpass', 260), a = ctx.createOscillator(), b = ctx.createOscillator()
      a.type = 'sawtooth'; a.frequency.value = 50; b.type = 'sawtooth'; b.frequency.value = 100.6
      a.connect(l); b.connect(l); a.start(); b.start(); l.connect(g)
      const fan = filter('bandpass', 1400, 1.2); loop(noiseBuf).connect(fan).connect(gain(.35)).connect(g)
    }),
    // wind over the whole board: a breath from far away, and a cold wind in winter
    wind: bed(g => {
      const lp = filter('lowpass', 650), k = gain(.6)
      wobble(lp.frequency, .045, 300); wobble(k.gain, .06, .4)
      loop(noiseBuf).connect(lp).connect(k).connect(g)
    }),
    // the air down on the ground: a breeze in the grass that comes and goes
    breeze: bed(g => {
      const bp = filter('bandpass', 520, .35), k = gain(.55)
      wobble(bp.frequency, .037, 180); wobble(k.gain, .053, .3); wobble(k.gain, .021, .2)
      loop(noiseBuf).connect(bp).connect(k).connect(g)
    }),
    // the meadows on a summer's day: insects by the thousand, thin and high, and grass
    meadow: bed(g => {
      const hum = filter('bandpass', 5200, 2.2), k = gain(.3), grass = filter('bandpass', 1900, .5)
      wobble(k.gain, .09, .16); wobble(k.gain, 7.3, .05)
      loop(noiseBuf).connect(hum).connect(k).connect(g); loop(noiseBuf).connect(grass).connect(gain(.22)).connect(g)
    }),
    // a town: the hum of traffic and fans streets away
    town: bed(g => {
      const k = gain(.7); wobble(k.gain, .041, .18)
      loop(brownBuf).connect(filter('lowpass', 330)).connect(k).connect(g)
      const far = filter('bandpass', 620, .5); wobble(far.frequency, .06, 160)
      loop(noiseBuf).connect(far).connect(gain(.09)).connect(g)
    }),
    // the refinery's units: pumps, fans and what runs in the pipes, over a flare's roar
    plant: bed(g => {
      const throb = gain(.7); wobble(throb.gain, 11.5, .12); wobble(throb.gain, .13, .12)
      loop(brownBuf).connect(filter('lowpass', 260)).connect(throb).connect(g)
      const flow = filter('bandpass', 1050, .5); wobble(flow.frequency, .08, 260)
      loop(noiseBuf).connect(flow).connect(gain(.16)).connect(g)
      const hum = filter('lowpass', 240), a = ctx.createOscillator(); a.type = 'triangle'; a.frequency.value = 99; a.start(); a.connect(hum).connect(gain(.07)).connect(g)
    }),
    // a yard at work: a loader somewhere, its engine up and down
    works: bed(g => {
      const lp = filter('lowpass', 190), k = gain(.4), a = ctx.createOscillator()
      a.type = 'sawtooth'; a.frequency.value = 41; wobble(a.frequency, .11, 7); wobble(k.gain, .11, .16); a.start(); a.connect(lp).connect(k).connect(g)
      loop(brownBuf).connect(filter('lowpass', 420)).connect(gain(.5)).connect(g)
    }),
    // water over stones
    rapids: bed(g => {
      const w = filter('bandpass', 1400, .4); wobble(w.frequency, .17, 260)
      loop(noiseBuf).connect(w).connect(gain(.5)).connect(g); loop(brownBuf).connect(filter('lowpass', 500)).connect(gain(.4)).connect(g)
    }),
    // buses for single calls
    gulls: bed(), birds: bed(), owls: bed(), horns: bed(), towns: bed(), fields: bed(), yards: bed(),
  }
}
// glide a bed towards a level and a pan; never a jump
function set(b, v, pan = 0) {
  const t = now()
  if (Math.abs(v - b.v) > 1e-4) { b.g.gain.setTargetAtTime(v, t, .7); b.v = v }
  if (b.p && Math.abs(pan - b.pan) > .01) { b.p.pan.setTargetAtTime(pan, t, .5); b.pan = pan }
}

// ----- the calls -----
function gull(out) {
  const t = now(), n = 2 + Math.floor(Math.random() * 3), base = 1500 + Math.random() * 400, p = panner(rand(-.5, .5), out)
  for (let i = 0; i < n; i++) {
    const s = t + i * (.28 + Math.random() * .1), o = tone(base, { t: s, a: .02, d: .24, vol: .05, to: base * .62, glide: .24, out: p })
    const lfo = ctx.createOscillator(), lg = gain(70)
    lfo.frequency.value = 38; lfo.connect(lg).connect(o.frequency); lfo.start(s); lfo.stop(s + .3)
  }
}
function owl(out) { const t = now(), p = panner(rand(-.5, .5), out); tone(385, { t, a: .06, d: .35, vol: .06, to: 360, out: p }); tone(385, { t: t + .55, a: .08, d: .7, vol: .07, to: 350, out: p }) }
// three songbirds: a tit's "ti-tu", a finch's falling trill with a flourish, and a thrush's fluting
function bird(out) {
  const t = now() + .02, k = Math.floor(Math.random() * 3), q = rand(.88, 1.12), p = panner(rand(-.6, .6), out)
  if (k === 0) {
    const n = 2 + Math.floor(Math.random() * 3)
    for (let i = 0; i < n; i++) {
      tone(5200 * q, { t: t + i * .32, a: .01, d: .09, vol: .03, to: 4900 * q, glide: .08, out: p })
      tone(3600 * q, { t: t + i * .32 + .13, a: .01, d: .11, vol: .026, out: p })
    }
  } else if (k === 1) {
    const n = 8 + Math.floor(Math.random() * 5)
    for (let i = 0; i < n; i++) { const f = (4800 - i * 120) * q; tone(f, { t: t + i * .075, a: .005, d: .05, vol: .022, to: f * .8, glide: .05, out: p }) }
    tone(3200 * q, { t: t + n * .075 + .04, a: .01, d: .25, vol: .026, to: 4400 * q, glide: .12, out: p })
  } else {
    let s = t
    for (let i = 0, n = 3 + Math.floor(Math.random() * 3); i < n; i++) {
      const f = rand(1800, 3200) * q, d = rand(.12, .32)
      tone(f, { t: s, a: .03, d, vol: .028, to: f * rand(.8, 1.3), glide: d, out: p }); s += d + .05
    }
  }
}
// winter birds, fewer and quieter: a tit's thin "si-si-si", a bullfinch's soft piping, a hooded crow's caw
function winterBird(out) {
  const t = now() + .02, k = Math.floor(Math.random() * 3), q = rand(.9, 1.1), p = panner(rand(-.6, .6), out)
  if (k === 0) {
    for (let i = 0, n = 3 + Math.floor(Math.random() * 3); i < n; i++) tone(7400 * q, { t: t + i * .16, a: .005, d: .06, vol: .016, to: 7000 * q, glide: .05, out: p })
  } else if (k === 1) {
    for (let i = 0, n = 1 + Math.floor(Math.random() * 2); i < n; i++) tone(1050 * q, { t: t + i * .9, a: .05, d: .35, vol: .03, to: 920 * q, glide: .35, out: p })
  } else {
    const bp = filter('bandpass', 1300, 1.4); bp.connect(gain(.6)).connect(p)
    for (let i = 0, n = 2 + Math.floor(Math.random() * 3); i < n; i++) tone(560 * q, { type: 'sawtooth', t: t + i * .55, a: .02, d: .3, vol: .05, to: 430 * q, glide: .3, out: bp })
  }
}
// a town's calls: a dog a few gardens off, jackdaws over the roofs, somebody hammering, a door
function dog(out) {
  const t = now(), p = panner(rand(-.7, .7), out), f = rand(300, 460), bp = filter('bandpass', f * 2.4, 1.1); bp.connect(p)
  for (let i = 0, n = 2 + Math.floor(Math.random() * 4), s = t; i < n; i++, s += rand(.28, .62)) { tone(f, { type: 'sawtooth', t: s, a: .012, d: .11, vol: .12, to: f * .62, glide: .1, out: bp }); noise({ t: s, f: f * 3, q: 1, a: .008, d: .07, vol: .03, out: bp }) }
}
function jackdaw(out) {
  const t = now(), p = panner(rand(-.7, .7), out)
  for (let i = 0, n = 2 + Math.floor(Math.random() * 4); i < n; i++) { const s = t + i * rand(.24, .42), f = rand(1150, 1500); tone(f, { type: 'triangle', t: s, a: .01, d: .1, vol: .05, to: f * .7, glide: .1, out: p }); noise({ t: s, f: f * 1.6, q: 2, a: .01, d: .08, vol: .025, out: p }) }
}
function hammer(out) { const t = now(), p = panner(rand(-.8, .8), out), f = rand(520, 760), gap = rand(.36, .52); for (let i = 0, n = 4 + Math.floor(Math.random() * 5); i < n; i++) { const s = t + i * gap; tone(f, { t: s, a: .002, d: .07, vol: .06, out: p }); noise({ t: s, f: f * 3, q: 1.2, a: .001, d: .035, vol: .06, out: p }); noise({ t: s + .19, f: f * 2.4, q: 1.2, a: .001, d: .035, vol: .018, out: p }) } }
// a lawnmower two streets away: up, back and forth, and off
function mower(out) {
  const t = now(), d = rand(14, 26), p = panner(rand(-.8, .8), out), g = gain(.0001), lp = filter('lowpass', 900), f = rand(88, 104)
  const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t)
  for (let s = 2; s < d; s += rand(2.5, 5)) o.frequency.linearRampToValueAtTime(f * rand(.9, 1.06), t + s)
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.05, t + 1.8); g.gain.setValueAtTime(.05, t + d - 1.4); g.gain.linearRampToValueAtTime(.0001, t + d)
  o.connect(lp).connect(g).connect(p); o.start(t); o.stop(t + d + .1)
}
// a church bell, over the roofs
function bells(out) { const t = now(), p = panner(rand(-.4, .4), out); for (let i = 0, n = 3 + Math.floor(Math.random() * 4); i < n; i++) for (const [k, v, d] of [[1, .05, 3.4], [2, .03, 2.4], [2.42, .02, 1.8], [3.02, .012, 1.2]]) tone(196 * k, { t: t + i * 1.9, a: .004, d, vol: v, out: p }) }
// the woods': a cuckoo, a woodpecker, and wood pigeons
function wood(out) {
  const t = now(), p = panner(rand(-.7, .7), out), k = Math.random()
  if (k < .4) for (let i = 0, n = 3 + Math.floor(Math.random() * 4); i < n; i++) { tone(660, { t: t + i * 1.25, a: .03, d: .18, vol: .05, out: p }); tone(524, { t: t + i * 1.25 + .32, a: .03, d: .26, vol: .05, out: p }) }
  else if (k < .7) for (let i = 0; i < 14; i++) noise({ t: t + i * .052, f: 1250, q: 5, a: .001, d: .026, vol: .14 * Math.sin((i + 1) / 15 * Math.PI), out: p })
  else for (let i = 0, s = t; i < 5; i++) { const d = [.3, .5, .32, .2, .22][i]; tone([430, 470, 425, 420, 415][i], { t: s, a: .06, d, vol: .045, to: 400, glide: d, out: p }); s += d + .14 }
}
// a lark high over the fields, going on and on
function lark(out) { const t = now(), p = panner(rand(-.7, .7), out); for (let s = 0, d = rand(3, 7); s < d; s += rand(.055, .12)) { const f = rand(2700, 5200); tone(f, { t: t + s, a: .008, d: .05, vol: .011, to: f * rand(.8, 1.25), glide: .05, out: p }) } }
// a yard's: a bucket set down, a truck backing
function clank(out) { const t = now(), p = panner(rand(-.7, .7), out); if (Math.random() < .45) { for (let i = 0; i < 6; i++) tone(1150, { type: 'triangle', t: t + i * .62, a: .01, d: .26, vol: .022, out: p }); return } const f = rand(240, 420); for (const [k, v] of [[1, .07], [2.32, .045], [4.1, .025]]) tone(f * k, { t, a: .002, d: .7 / k + .15, vol: v, out: p }); noise({ t, type: 'lowpass', f: 900, d: .12, vol: .16, out: p }) }
// and steam let off
function puff(out) { noise({ f: 2400, to: 1500, q: .5, a: .25, d: rand(1, 2.6), vol: .06, out: panner(rand(-.7, .7), out) }) }
// state: { night, winter (both 0 to 1, eased), trains,
// scape (what the camera hears, from world.hear: near, sea, forest, field, road, dc and their pans; null without the map) }
// cars: trafficear.js's slots, busy: how much traffic there is there (0 to 1), cabin: whether one sits in a car (0 to 1); town, plant, works, rapids: listen.js
const NOTHING = { near: 0, sea: 0, forest: 0, field: 0, road: 0, dc: 0, pan: {} }
let lastThunder = 0
let traffic = null, flow = 0, shut = 0, townIn = 5, woodIn = 14, larkIn = 6, mowIn = 25, bellIn = 60, yardIn = 6, puffIn = 9
let gullIn = 3, birdIn = 1, owlIn = 6, trainIn = 15, dripIn = 2
export function ambient(st, dt) {
  if (!ctx || vol.master <= 0 || document.hidden) return
  if (ctx.state !== 'running') return
  if (!B) buildBeds()
  const S = st.scape || NOTHING, P = S.pan, night = st.night, day = 1 - night, winter = st.winter, summer = 1 - winter
  const far = 1 - S.near
  // Distant thunder arrives after the light. Use the ambience bus, including
  // its mute and radio ducking. Only build the rain bed for the first shower.
  const rain = S.rain || 0
  if (rain && !B.rain) B.rain = bed(g => {
    loop(noiseBuf).connect(filter('bandpass', 2400, .45)).connect(g)
    loop(brownBuf).connect(filter('lowpass', 550)).connect(g)
  })
  if (B.rain) set(B.rain, .09 * rain)
  if (S.thunder != null && S.thunder !== lastThunder) {
    lastThunder = S.thunder
    if (rain) {
      const t = now() + rand(1.6, 3.4), out = panner(rand(-.55, .55), ambBus)
      for (let i = 0; i < 4; i++) noise({ t: t + i * .43, type: 'lowpass', f: 320 - i * 57,
        to: 62, q: 1.3, a: .07 + i * .12, d: 3 + i * .5, vol: .65 / (1 + i * .4), out })
    }
  }
  // the swimming hall: its big wet din, the falls, and what is left of both with the ears under water
  if (S.inside && !B.pool) {
    B.pool = bed(g => {
      const wash = gain(.5), air = filter('bandpass', 700, .5); wobble(wash.gain, .11, .16); wobble(air.frequency, .07, 160)
      loop(noiseBuf).connect(air).connect(wash).connect(g)
      loop(brownBuf).connect(filter('lowpass', 210)).connect(gain(.8)).connect(g)
    })
    B.fall = bed(g => { loop(noiseBuf).connect(filter('lowpass', 2900)).connect(gain(.5)).connect(g); loop(brownBuf).connect(filter('bandpass', 260, .5)).connect(gain(.7)).connect(g) })
    B.under = bed(g => { const l = filter('lowpass', 170, 2); wobble(l.frequency, .19, 45); loop(brownBuf).connect(l).connect(g) })
  }
  if (B.pool) {
    const dry = 1 - (S.under || 0)
    set(B.pool, .045 * (S.pool || 0) * dry); set(B.fall, .1 * (S.fall || 0) * (.12 + .88 * dry)); set(B.under, .4 * (S.under || 0))
    if (S.pool > .25 && dry && (dripIn -= dt) <= 0) { dripIn = rand(1.2, 5); drops(now(), 1, .02 * S.pool) }
  }
  // the cars and trucks that pass, each its own voice, softer where there are few; the hum of roads and towns follows how
  // much really drives there, slowly, so that it does not rise and fall with each car
  flow += ((S.busy || 0) - flow) * (1 - Math.exp(-dt / 5))
  if (S.cars) (traffic ??= createTrafficSound({ ctx, out: ambBus, noise: noiseBuf, brown: brownBuf })).update(S.cars, .45 + .55 * flow); else traffic?.quiet()
  const cab = S.cabin || 0
  if (cab !== shut) { shut = cab; ambShut.frequency.setTargetAtTime(cab ? SHUT : OPEN, now(), .12) }
  const v = k => S[k] || 0, awake = 1 - .75 * night, dry = 1 - .7 * rain
  // the sea freezes in winter
  set(B.sea, .3 * S.sea * summer, P.sea)
  set(B.gulls, Math.min(1.6, S.sea * 2.6) * day * summer, P.sea)
  set(B.leaves, .17 * S.forest * (.8 * summer + .35 * winter), P.forest)
  set(B.birds, Math.min(1.8, S.forest * 2.2 + .7 * v('town') + .5 * S.field) * day * (summer + .5 * winter), P.forest)
  set(B.owls, Math.min(1.8, S.forest * 2.4) * night, P.forest)
  set(B.crickets, .03 * S.field * night * summer * (1 - (S.autumn || 0)) * (1 - rain), P.field)
  set(B.road, .13 * S.road * flow * (1 - .6 * night), P.road)
  set(B.dc, .15 * S.dc, P.dc)
  set(B.wind, S.inside ? .23 * (S.rush || 0) : .06 * far + winter * (.03 + .06 * far), 0)
  set(B.breeze, S.inside || S.town == null ? 0 : .1 * S.near * (1 - .45 * v('town')), 0)
  set(B.meadow, .09 * S.field * day * summer * (1 - (S.autumn || 0)) * dry, P.field)
  set(B.town, .2 * v('town') * (.25 + .75 * flow) * (1 - .55 * night), P.town)
  set(B.plant, .32 * v('plant'), P.plant); set(B.works, .22 * v('works') * awake, P.works); set(B.rapids, .22 * v('rapids'), P.rapids)
  set(B.towns, Math.min(1.5, 2 * v('town')) * S.near, 0); set(B.fields, Math.min(1.5, 2 * S.field) * S.near, P.field); set(B.yards, Math.min(1.5, 1.8 * Math.max(v('plant'), v('works'))) * S.near, P.works)
  set(B.horns, 1)
  // single calls, more often the louder their bus; none while it is near silent
  const every = (lvl, a, b) => rand(a, b) / (.3 + lvl)
  if (B.gulls.v > .03 && (gullIn -= dt) <= 0) { gullIn = every(B.gulls.v, 3, 10); gull(B.gulls.g) }
  if (B.birds.v > .03 && (birdIn -= dt) <= 0) { birdIn = every(B.birds.v, .5, 2.6) * (1 + 2 * winter); (Math.random() < winter ? winterBird : bird)(B.birds.g) }
  if (B.owls.v > .03 && (owlIn -= dt) <= 0) { owlIn = every(B.owls.v, 7, 18); owl(B.owls.g) }
  if (S.forest > .2 && B.birds.v > .2 && (woodIn -= dt) <= 0) { woodIn = rand(16, 40) * (1 + 3 * winter); wood(B.birds.g) }
  if (B.fields.v > .3 && day * summer * dry > .6 && (larkIn -= dt) <= 0) { larkIn = rand(7, 20); lark(B.fields.g) }
  if (B.towns.v > .15) {
    if ((townIn -= dt) <= 0) { townIn = every(B.towns.v, 7, 18) * (1 + 2 * night); (Math.random() < .4 || night > .6 ? dog : Math.random() < .7 ? jackdaw : hammer)(B.towns.g) }
    if (day * summer * (1 - rain) > .7 && (mowIn -= dt) <= 0) { mowIn = rand(50, 110); mower(B.towns.g) }
    if (S.town > .4 && (bellIn -= dt) <= 0) { bellIn = rand(150, 280); bells(B.towns.g) }
  }
  if (B.yards.v > .1) {
    if ((yardIn -= dt) <= 0) { yardIn = every(B.yards.v, 6, 16) * (1 + night); clank(B.yards.g) }
    if (v('plant') > .1 && (puffIn -= dt) <= 0) { puffIn = rand(6, 18); puff(B.yards.g) }
  }
  if (st.trains && (trainIn -= dt) <= 0) { trainIn = 30 + Math.random() * 40; FX.train(B.horns.g) }
}
// fade every shared bed down when entering a level that runs its own soundscape (audio/oilsound.js)
export function silenceAmbient() {
  if (!B || !ctx) return
  traffic?.quiet()
  for (const b of Object.values(B)) if (b?.g) set(b, 0, 0)
}

// for checking the mix from the console on the dev server (window.__sound): each bed's gain right now
export const bedLevels = () => B && Object.fromEntries(Object.entries(B).filter(([, b]) => b.g).map(([k, b]) => [k, +b.g.gain.value.toFixed(4)]))

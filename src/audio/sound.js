// Sound: Web Audio effects and ambience. The M5 also loads local recordings when driven.
// sfx(name) plays an effect. ambient(state, dt) is called by the game loop with what the camera hears
// (world/listen.js): beds of sea, leaves, crickets, road and data-centre hum that never start or stop, only
// glide up and down, and buses that gulls, birdsong, owls and passing cars play into, which glide the same
// way. So moving the camera crossfades the soundscape. Three volumes (master, effects, ambience) come from
// the settings. Nothing plays until the player has clicked or pressed a key (browsers require that), and
// nothing at all while master volume is zero.
let ctx = null, master = null, sfxBus = null, ambBus = null, ambDuck = null, radioBus = null, noiseBuf = null, brownBuf = null
let engineBus = null, paused = false
const vol = { master: 1, sfx: 1, amb: 1, radio: .7 }
const MASTER = .55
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
  ambBus = ctx.createGain(); ambBus.gain.value = curve(vol.amb); ambBus.connect(ambDuck)
  radioBus = ctx.createGain(); radioBus.gain.value = curve(vol.radio); radioBus.connect(master)
  // white noise, and brown noise (white, integrated) for the deep rumbles; long enough not to be heard looping
  const n = ctx.sampleRate * 7
  noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate); brownBuf = ctx.createBuffer(1, n, ctx.sampleRate)
  engineBus = { ctx, out: sfxBus, noise: noiseBuf }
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
// for the player's engine (enginesound.js): the effects' bus, while sound can play
export const engineAudio = () => ready() ? engineBus : null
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
  // a hay bale thrown on the pile
  bale() { tone(140, { to: 55, d: .14, vol: .5 }); noise({ f: 2400, q: .8, d: .09, vol: .12 }) },
  // the till
  buy() { const t = now(); noise({ type: 'highpass', f: 5000, d: .05, vol: .12, t }); tone(1320, { type: 'triangle', d: .18, vol: .16, t: t + .03 }); tone(1760, { type: 'triangle', d: .4, vol: .16, t: t + .1 }) },
  // a project goes through: a small major chord
  project() { const t = now();[523, 659, 784, 1047].forEach((f, i) => tone(f, { type: 'triangle', t: t + i * .07, d: .6, vol: .1 })) },
  // a brown envelope changes hands
  kuvert() { const t = now(); for (let i = 0; i < 4; i++) noise({ f: 3200 + Math.random() * 1500, q: 1.5, t: t + i * .06, d: .07, vol: .09 }); tone(220, { t: t + .28, d: .08, vol: .1 }) },
  // the newspaper lands on the doormat
  paper() { const t = now(); noise({ type: 'lowpass', f: 1800, to: 300, d: .22, vol: .3, t }); noise({ f: 4000, q: 1, d: .12, vol: .06, t: t + .02 }) },
  // the presses stop: the exposé
  expose() { FX.paper(); const t = now() + .15, l = lowpass(900);[98, 117, 147].forEach(f => tone(f, { type: 'sawtooth', t, a: .02, d: 1.4, vol: .09, out: l })) },
  golden() { const t = now();[1568, 2093, 2637, 3136, 4186].forEach((f, i) => tone(f, { t: t + i * .06, d: .5, vol: .07 })) },
  // lobster dinner: glasses clink
  dinner() { const t = now(); tone(2900, { t, d: .6, vol: .07 }); tone(3480, { t: t + .12, d: .7, vol: .06 }) },
  // sausage party: the grill sizzles
  party() { noise({ type: 'highpass', f: 3500, a: .1, d: 1.6, vol: .05 }) },
  // tractors honk at the blockade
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
  crash() { const t = now(); tone(70, { to: 35, d: .5, vol: .5, t }); noise({ type: 'lowpass', f: 900, to: 200, d: .9, vol: .35, t }); noise({ f: 2600, q: 2, d: .4, vol: .08, t: t + .05 }) },
  // player car collision scaled by intensity (0..1)
  carBump(k = .5) {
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
  // fatal player car crash: heavy crunch, shattering glass, and GTA-style slow-mo bass drop
  carCrash() {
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
  doorOpen() { const t = now(); noise({ f: 1900, q: 3, d: .03, vol: .1, t }); tone(rand(230, 270), { type: 'sawtooth', to: 330, a: .06, d: .34, vol: .012, t: t + .05 }); noise({ type: 'lowpass', f: 500, a: .08, d: .4, vol: .07, t: t + .04 }) },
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
  wetstep() { const t = now(), f = rand(900, 1300); noise({ type: 'lowpass', f, to: 300, d: .07, vol: .06, t }); noise({ f: f * 2.6, q: 1.6, a: .01, d: .05, vol: .018, t: t + .045 }) },
  shower() { const t = now(); noise({ type: 'highpass', f: 2400, a: .25, d: 6.4, vol: .06, t }); noise({ f: 900, q: .5, a: .25, d: 6.4, vol: .05, t }) },
  slide() { const t = now(); noise({ f: 500, to: 1900, q: .7, a: .5, d: 6.5, vol: .13, t }); noise({ type: 'lowpass', f: 380, a: .4, d: 6.5, vol: .12, t }) },
  locker() { const t = now(); noise({ type: 'lowpass', f: 1500, d: .06, vol: .16, t }); for (const [f, v] of [[420, .05], [910, .03], [1630, .02]]) tone(f, { t, d: .22, vol: v }); noise({ f: 3900, q: 4, d: .03, vol: .05, t: t + .1 }) },
  // ----- the refinery (world/oil/oilworld.js): shoes on steel grating, hands on rungs, a flare let loose, a truck's patience -----
  grating() { const t = now(), f = rand(330, 470); tone(f, { to: f * .8, d: .09, vol: .03, t }); tone(f * 2.76, { d: .13, vol: .014, t }); noise({ f: rand(2300, 3300), q: 2.4, d: .05, vol: .04, t }) },
  // (two steel doors, seven metres high, and the hall behind them)
  slam() { const t = now(); noise({ type: 'lowpass', f: 260, d: .5, vol: .8, t }); tone(52, { to: 30, d: .9, vol: .5, t }); noise({ f: 900, q: .7, d: .16, vol: .3, t }); for (let i = 1; i < 6; i++) { noise({ type: 'lowpass', f: 220, d: .5, vol: .34 * .62 ** i, t: t + i * .21 }); tone(140 - i * 6, { d: .5, vol: .05 * .7 ** i, t: t + i * .21 }) } },
  // (stone on stone far below; every candle at once; and what stands a step nearer)
  grind() { const t = now(); noise({ type: 'lowpass', f: 150, to: 95, q: 2, a: .5, d: 3.4, vol: .5, t }); noise({ f: 420, to: 260, q: 1.4, a: .4, d: 3, vol: .07, t: t + .1 }); tone(44, { to: 34, a: .2, d: 3, vol: .22, t }); tone(58, { to: 30, d: .5, vol: .4, t: t + 3.3 }) },
  blowOut() { const t = now(); noise({ f: 900, to: 200, q: .5, a: .03, d: 1.1, vol: .3, t }); noise({ type: 'lowpass', f: 90, a: .1, d: 2.6, vol: .5, t: t + .2 }) },
  nearer() { const t = now(); tone(41, { d: 1.2, vol: .5, t: t + .05 }); tone(43.5, { d: 1.2, vol: .4, t: t + .05 }); noise({ f: 1400, to: 3000, q: 1.8, a: .5, d: .7, vol: .035, t: t + .2 }); for (const f of [311, 329, 466]) tone(f, { type: 'sawtooth', a: .02, d: .5, vol: .02, t }) },
  rung() { const t = now(), f = rand(520, 700); tone(f, { d: .16, vol: .035, t }); tone(f * 2.4, { d: .1, vol: .014, t }); noise({ type: 'lowpass', f: 900, d: .05, vol: .06, t }) },
  grass() { const t = now(); noise({ f: rand(2600, 3800), q: .8, a: .02, d: .1, vol: .028, t }); noise({ type: 'lowpass', f: 320, d: .07, vol: .05, t }) },
  flareUp() { const t = now(); noise({ type: 'lowpass', f: 130, to: 700, q: .8, a: 1.1, d: 8, vol: .5, t }); noise({ f: 900, to: 1600, q: .5, a: .8, d: 6, vol: .1, t }); for (let i = 0; i < 6; i++) tone(i % 2 ? 620 : 830, { type: 'square', t: t + i * .28, d: .24, vol: .022 }) },
  coffee() { const t = now(); tone(110, { d: .5, vol: .06, t }); noise({ f: 1300, to: 700, q: 1.2, a: .3, d: 2.2, vol: .06, t: t + .5 }); drops(t + 2.6, 4, .02) },
  // ----- the story (story/main.js): the computer's mail and keys, a text message, the camera, loudspeakers, a hall getting up -----
  mail() { const t = now(); tone(784, { type: 'triangle', d: .22, vol: .1, t }); tone(1175, { type: 'triangle', d: .5, vol: .1, t: t + .13 }) },
  key() { noise({ f: rand(2300, 3100), q: 2, d: .025, vol: .06 }) },
  sms() { const t = now(); for (const k of [0, .16]) tone(1480, { type: 'square', d: .07, vol: .025, t: t + k }) },
  shutter() { const t = now(); noise({ f: 3400, q: 1.5, d: .03, vol: .22, t }); noise({ f: 1900, q: 1.5, d: .05, vol: .18, t: t + .09 }) },
  chime() { const t = now(), l = lowpass(1500);[659, 523, 587, 392].forEach((f, i) => tone(f, { type: 'triangle', d: 1.1, vol: .13, t: t + i * .42, out: l })) },
  rise() { const t = now(); noise({ type: 'lowpass', f: 300, to: 900, a: .25, d: .9, vol: .5, t }); for (let i = 0; i < 90; i++) noise({ f: rand(900, 2300), q: 1.2, d: .035, vol: rand(.03, .09), t: t + 1.6 + i * .06 + Math.random() * .05 }) },
  // ----- Sista simmaren (story/swimgames.js): a note of the scale (0 the lowest), voices of jellyfish, ducks, frogs and a whale -----
  swimNote(i = 0) { const f = degree(i), t = now(); tone(f, { type: 'triangle', d: .9, vol: .11, t }); tone(f * 2, { d: 1.3, vol: .035, t }) },
  hum(i = 0) { const f = degree(i) / 2, t = now(), l = lowpass(1200); for (const k of [-6, 6]) tone(f, { type: 'triangle', a: .18, d: 1.5, vol: .09, detune: k, t, out: l }); tone(f * 2, { a: .3, d: 1.5, vol: .03, t }) },
  choir() { const t = now(), l = lowpass(1500);[0, 2, 4, 7, 9].forEach((k, i) => { for (const q of [-7, 7]) tone(degree(k) / 2, { type: 'triangle', a: .9, d: 4.6, vol: .045, detune: q, t: t + i * .3, out: l }) }) },
  pling() { const t = now(), l = lowpass(1800); tone(659, { type: 'triangle', d: .7, vol: .08, t, out: l }); tone(523, { type: 'triangle', d: 1, vol: .08, t: t + .26, out: l }) },
  knock(k = 1) { const t = now(); noise({ type: 'lowpass', f: 700, d: .05, vol: .34 * k, t }); tone(240, { to: 150, d: .07, vol: .16 * k, t }) },
  quack() { const t = now(), l = lowpass(2100); for (const k of [0, .17]) tone(430, { type: 'sawtooth', to: 260, a: .01, d: .11, vol: .1, t: t + k, out: l }) },
  croak() { const t = now(), l = lowpass(1300); for (let i = 0; i < 7; i++) tone(rand(170, 200), { type: 'square', d: .025, vol: .06, t: t + i * .035, out: l }) },
  whale() { const t = now(); tone(92, { to: 210, glide: 1.6, a: .5, d: 2.1, vol: .2, t }); tone(210, { to: 78, glide: 2, a: .4, d: 2.4, vol: .16, t: t + 1.9 }) },
  sighOut() { noise({ type: 'lowpass', f: 900, to: 260, a: .7, d: 2.6, vol: .16 }) },
  sighIn() { noise({ type: 'lowpass', f: 260, to: 900, a: 2, d: .9, vol: .12 }) },
  flame() { noise({ f: 1500, to: 500, q: .7, a: .03, d: .5, vol: .16 }) },
  float() { const t = now(), l = lowpass(1600);[0, 4, 7, 11].forEach((k, i) => tone(degree(k), { a: .4, d: 2.6, vol: .045, t: t + i * .16, out: l })) },
  truckHorn() { const t = now(); for (const f of [185, 233]) tone(f, { type: 'sawtooth', a: .03, d: .7, vol: .05, t }) },
  // the refinery's side missions (story/sideworld.js): paper, a lift, a valve, a pipe to slide on, barrels and cones
  page() { const t = now(); noise({ f: 3200, q: .7, d: .09, vol: .09, t }); noise({ f: 4600, q: .8, d: .12, vol: .07, t: t + .08 }) },
  liftOn() { const t = now(); noise({ type: 'lowpass', f: 420, d: .16, vol: .3, t }); tone(58, { type: 'sawtooth', a: .4, d: 3.2, vol: .05, t: t + .1, out: lowpass(320) }) },
  ding() { tone(1175, { d: .9, vol: .09 }); tone(2350, { d: .5, vol: .03 }) },
  valve() { const t = now(); for (let k = 0; k < 4; k++) { tone(520 - k * 40, { type: 'sawtooth', to: 380 - k * 20, d: .22, a: .05, vol: .025, t: t + k * .28, out: lowpass(1500) }); noise({ f: 1800, q: 5, d: .16, vol: .06, t: t + k * .28 }) } },
  hissDown() { noise({ type: 'highpass', f: 3800, to: 900, a: .05, d: 1.8, vol: .13 }) },
  dong(f = 140, vol = .5) { const t = now(); for (const [m, d] of [[1, 1.1], [2.32, .8], [3.9, .5], [5.4, .3]]) tone(f * m, { d, vol: vol * .2 / Math.sqrt(m), t }); noise({ f: 2400, d: .04, vol: vol * .3, t }) },
  whoosh(k = 1) { noise({ f: 500, to: 1700, q: .8, a: .06, d: .26, vol: .16 * k }) },
  thud() { tone(82, { to: 38, d: .3, vol: .5 }); noise({ type: 'lowpass', f: 700, d: .35, vol: .3 }) },
  rollBarrel(v = 9) { const t = now(), n = 26 / v; noise({ type: 'lowpass', f: 210, to: 330, a: .15, d: n, vol: .42, t }); for (let k = 0; k < n * 5; k++) tone(74, { d: .07, vol: .07, t: t + k * .2 }) },
  pins(k = 1) { const t = now(); for (let i = 0; i < 2 + k * 3; i++) { tone(240 + i * 70, { to: 130, d: .09, vol: .14 * k, t: t + i * .035 }); noise({ f: 1100 + i * 260, d: .06, vol: .14 * k, t: t + i * .035 }) } },
  // a tank struck, deep and long; the same note out of a loudspeaker on a post
  tank(f, vol = 1) { const t = now(); for (const [m, d, v] of [[1, 3.4, .3], [2, 2.2, .14], [2.76, 1.4, .07], [5.4, .5, .04]]) tone(f * m, { d, vol: v * vol, t, a: .004 }); noise({ type: 'lowpass', f: 900, d: .07, vol: .22 * vol, t }) },
  speaker(f) { const l = ctx.createBiquadFilter(); l.type = 'bandpass'; l.frequency.value = 1300; l.Q.value = 1.1; l.connect(sfxBus); tone(f * 2, { type: 'square', a: .02, d: .42, vol: .07, out: l }); tone(f * 4, { type: 'triangle', a: .02, d: .3, vol: .05, out: l }) },
  // Bensa
  meow(k = 1) { const t = now(), l = lowpass(2600); tone(520, { type: 'sawtooth', to: 760, glide: .16, a: .05, d: .2, vol: .07 * k, t, out: l }); tone(760, { type: 'sawtooth', to: 430, glide: .42, a: .04, d: .44, vol: .08 * k, t: t + .17, out: l }) },
  purr(k = 1) { const t = now(), l = lowpass(420); for (let i = 0; i < 44; i++) tone(27 + (i % 22 < 11 ? 0 : 4), { type: 'sawtooth', d: .035, vol: .16 * k, t: t + i * .045, out: l }) },
  hiss() { noise({ type: 'highpass', f: 4200, a: .03, d: .5, vol: .16 }) },
  spill() { const t = now(); noise({ f: 1500, to: 700, q: 1.2, d: .16, vol: .13, t }); tone(420, { to: 880, d: .07, vol: .05, t: t + .05 }) },
  stamp() { const t = now(); tone(120, { to: 60, d: .1, vol: .4, t }); noise({ f: 900, d: .06, vol: .25, t }) },
  zip() { noise({ f: 1500, to: 4200, q: 6, a: .02, d: .38, vol: .16 }) },
  tick2() { const t = now(); tone(988, { type: 'triangle', d: .12, vol: .1, t }); tone(1480, { type: 'triangle', d: .22, vol: .1, t: t + .07 }) },
  // the birds: how near, how big (a small owl's is higher)
  flap(k = 1) { const t = now(); for (let i = 0; i < 6; i++) noise({ type: 'lowpass', f: 700, d: .1, vol: .2 * k, t: t + i * .2 }) },
  hoot(k = 1, p = 1.5) { const t = now(), f = 215 + 130 * p; for (const [at, d] of [[0, .22], [.62, .12], [.86, .5]]) tone(f, { to: f * .9, a: .05, d, vol: .16 * k, t: t + at, out: lowpass(900) }) },
  eagle(k = 1) { const t = now(); for (let i = 0; i < 6; i++) tone(2300 - i * 90, { type: 'triangle', to: 1700 - i * 70, a: .02, d: .13, vol: .07 * k, t: t + i * .17 }) },
  // Näste's vans and bicycles: a door, a horn, the bell, a bump, a freewheel's tick
  carDoor() { const t = now(); noise({ type: 'lowpass', f: 700, d: .05, vol: .16, t }); tone(88, { to: 58, d: .16, vol: .2, t: t + .16 }); noise({ type: 'lowpass', f: 420, d: .12, vol: .3, t: t + .16 }); noise({ f: 2400, q: 2, d: .03, vol: .06, t: t + .19 }) },
  vanHorn() { const t = now(); for (const f of [392, 494]) tone(f, { type: 'square', a: .01, d: .42, vol: .028, t }) },
  bell() { const t = now(); for (let i = 0; i < 7; i++) { tone(2210, { t: t + i * .055, d: .5, vol: .02 }); tone(3680, { t: t + i * .055, d: .3, vol: .012 }) } },
  bump(k = 1) { const t = now(); noise({ type: 'lowpass', f: 380, d: .16, vol: .14 + .3 * k, t }); tone(70, { to: 40, d: .2, vol: .1 + .2 * k, t }); if (k > .3) noise({ f: 1700, q: .8, d: .12, vol: .16 * k, t }) },
  tick() { noise({ f: 3900, q: 5, d: .012, vol: .03 }) },
  win() { const t = now();[523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, { type: 'triangle', t: t + i * .14, d: i === 5 ? 1.2 : .25, vol: .12 })) },
}
// the i:th note of a calm scale (five to the octave) from C
const degree = i => 261.6 * 2 ** ((Math.floor(i / 5) * 12 + [0, 2, 4, 7, 9][(i % 5 + 5) % 5]) / 12)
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
    // buses for single calls
    gulls: bed(), birds: bed(), owls: bed(), horns: bed(),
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
// a car on the E18: it swells and fades as it passes from one side to the other, its pitch rising and falling
function car(out) {
  const t = now(), d = rand(2.2, 4), dir = Math.random() < .5 ? -1 : 1
  const s = ctx.createBufferSource(), f = filter('bandpass', 350, .8), g = gain(.0001), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null
  s.buffer = brownBuf; s.loop = true
  f.frequency.setValueAtTime(320, t); f.frequency.linearRampToValueAtTime(rand(600, 760), t + d * .5); f.frequency.linearRampToValueAtTime(300, t + d)
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(rand(.5, .9), t + d * .5); g.gain.exponentialRampToValueAtTime(.0001, t + d)
  s.connect(f).connect(g)
  if (p) { p.pan.setValueAtTime(-.8 * dir, t); p.pan.linearRampToValueAtTime(.8 * dir, t + d); g.connect(p).connect(out) } else g.connect(out)
  s.start(t, Math.random() * 6); s.stop(t + d + .05)
}

// state: { night, winter (both 0 to 1, eased), trains,
// scape (what the camera hears, from world.hear: near, sea, forest, field, road, dc and their pans; null without the map) }
const NOTHING = { near: 0, sea: 0, forest: 0, field: 0, road: 0, dc: 0, pan: {} }
let lastThunder = 0
let gullIn = 3, birdIn = 1, owlIn = 6, carIn = 2, trainIn = 15, dripIn = 2, chantIn = 4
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
  // the refinery: pumps and compressors humming through everything, the flares' torn roar, steam close by
  if (S.plant && !B.plant) {
    B.plant = bed(g => { const hum = gain(.5); wobble(hum.gain, .07, .12); for (const [f, v] of [[49.6, .5], [99.1, .3], [148, .12], [297, .03]]) { const o = ctx.createOscillator(); o.frequency.value = f; o.connect(gain(v)).connect(hum); o.start() } hum.connect(g); loop(brownBuf).connect(filter('lowpass', 260)).connect(gain(.9)).connect(g); loop(noiseBuf).connect(filter('bandpass', 1150, .6)).connect(gain(.1)).connect(g) })
    B.flare = bed(g => { const roar = gain(.8), l = filter('lowpass', 300, .8); wobble(roar.gain, .7, .22); wobble(roar.gain, 2.3, .12); wobble(l.frequency, .31, 90); loop(brownBuf).connect(l).connect(roar).connect(g) })
    B.hiss = bed(g => { loop(noiseBuf).connect(filter('highpass', 3200)).connect(gain(.6)).connect(g); loop(noiseBuf).connect(filter('bandpass', 1900, .8)).connect(gain(.3)).connect(g) })
  }
  if (B.plant) { set(B.plant, .075 * (S.plant || 0)); set(B.flare, .5 * (S.flare || 0)); set(B.hiss, .07 * (S.hiss || 0)) }
  // men's voices far down under the ground, on one note and then the one below it
  if (S.chant && !B.chant) {
    B.chant = bed(g => {
      const mouth = gain(1), hall = ctx.createDelay(1), back = gain(.55); hall.delayTime.value = .31; mouth.connect(g); mouth.connect(hall); hall.connect(back); back.connect(hall); back.connect(filter('lowpass', 900)).connect(g)
      const vowel = [[320, 5, .9], [640, 7, .6], [2300, 9, .05]].map(([f, q, v]) => { const b = filter('bandpass', f, q); b.connect(gain(v)).connect(mouth); return b }), swell = gain(.6); wobble(swell.gain, .13, .3); for (const b of vowel) swell.connect(b)
      wobble(vowel[0].frequency, .21, 60); wobble(vowel[1].frequency, .17, 170)
      B.monks = [73.4, 73.9, 72.8, 110, 110.7, 146.8].map((f, i) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const v = gain(i < 3 ? .5 : .3); o.connect(v).connect(swell); wobble(o.detune ?? o.frequency, 4.1 + i * .37, 9); o.start(); return [f, o] })
    })
  }
  if (B.chant) {
    set(B.chant, .34 * (S.chant || 0))
    if (S.chant > .02 && (chantIn -= dt) <= 0) { chantIn = rand(3.4, 6); const k = [1, .891, 1, 1.059, .749][Math.random() * 5 | 0]; for (const [f, o] of B.monks) o.frequency.setTargetAtTime(f * k, ctx.currentTime, .22) }
  }
  // the van one drives: a diesel's knock and drone, its pitch with the revs, the tyres under it; and a bicycle's tyres
  if ((S.van || S.bike) && !B.motor) {
    B.motor = bed(g => { const l = filter('lowpass', 300, .9), k = gain(.6); B.revs = { l: l.frequency, k: k.gain, o: [[1, .5, 'sawtooth'], [2, .3, 'square'], [4.02, .12, 'triangle'], [.5, .25, 'sine']].map(([m, v, type]) => { const o = ctx.createOscillator(); o.type = type; o.connect(gain(v)).connect(l); o.start(); return [m, o.frequency] }) }; loop(noiseBuf).connect(filter('bandpass', 900, .7)).connect(k).connect(l); l.connect(g) })
    B.tyres = bed(g => { loop(brownBuf).connect(filter('lowpass', 420)).connect(gain(1)).connect(g); loop(noiseBuf).connect(filter('bandpass', 1300, .5)).connect(gain(.16)).connect(g) })
  }
  if (B.motor) {
    const v = S.van, f = 20 + 58 * (v?.rpm ?? .17), t = ctx.currentTime
    for (const [m, o] of B.revs.o) o.setTargetAtTime(f * m, t, .05)
    B.revs.l.setTargetAtTime(170 + 340 * (v?.rpm ?? 0) + 420 * (v?.load ?? 0), t, .08); B.revs.k.setTargetAtTime(.12 + .3 * (v?.load ?? 0), t, .08)
    set(B.motor, v ? .1 + .08 * v.load + .05 * v.rpm : 0); set(B.tyres, v ? .5 * Math.min(1, v.speed) : .16 * (S.bike || 0))
  }
  // the sea freezes in winter
  set(B.sea, .12 * S.sea * summer, P.sea)
  set(B.gulls, Math.min(1, S.sea * 1.6) * day * summer, P.sea)
  set(B.leaves, .05 * S.forest * (.8 * summer + .35 * winter), P.forest)
  set(B.birds, Math.min(1, S.forest * 1.4) * day * (summer + .5 * winter), P.forest)
  set(B.owls, Math.min(1, S.forest * 1.4) * night, P.forest)
  set(B.crickets, .012 * S.field * night * summer * (1 - (S.autumn || 0)) * (1 - rain), P.field)
  set(B.road, .06 * S.road * (1 - .6 * night), P.road)
  set(B.dc, .09 * S.dc, P.dc)
  set(B.wind, S.inside ? 0 : .02 * far + winter * (.012 + .03 * far), 0)
  set(B.horns, 1)
  // single calls, more often the louder their bus; none while it is near silent
  const every = (lvl, a, b) => rand(a, b) / (.3 + lvl)
  if (B.gulls.v > .03 && (gullIn -= dt) <= 0) { gullIn = every(B.gulls.v, 3, 10); gull(B.gulls.g) }
  if (B.birds.v > .03 && (birdIn -= dt) <= 0) { birdIn = every(B.birds.v, .5, 2.6) * (1 + 2 * winter); (Math.random() < winter ? winterBird : bird)(B.birds.g) }
  if (B.owls.v > .03 && (owlIn -= dt) <= 0) { owlIn = every(B.owls.v, 7, 18); owl(B.owls.g) }
  if (B.road.v > .003 && (carIn -= dt) <= 0) { carIn = every(B.road.v * 15, 1.2, 5) * (1 + 2 * night); car(B.road.g) }
  if (st.trains && (trainIn -= dt) <= 0) { trainIn = 30 + Math.random() * 40; FX.train(B.horns.g) }
}

// for checking the mix from the console on the dev server (window.__sound): each bed's gain right now
export const bedLevels = () => B && Object.fromEntries(Object.entries(B).filter(([, b]) => b.g).map(([k, b]) => [k, +b.g.gain.value.toFixed(4)]))

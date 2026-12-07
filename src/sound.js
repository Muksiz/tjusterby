// Sound: everything is synthesised with the Web Audio API (no audio files, no external requests).
// sfx(name) plays an effect; ambient(state) is called by the game loop and now and then lets a gull cry,
// an owl hoot or a train sound its horn, and keeps the data centres humming. Nothing plays until the
// player has clicked or pressed a key (browsers require that), and nothing at all while muted.
let ctx = null, master = null, noiseBuf = null, on = true
let hum = null, sea = null
const now = () => ctx.currentTime

function init() {
  if (ctx) return true
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return false
  ctx = new AC()
  master = ctx.createGain()
  master.gain.value = on ? .55 : 0
  // a gentle limiter so stacked effects never clip
  const comp = ctx.createDynamicsCompressor()
  comp.threshold.value = -14; comp.ratio.value = 6
  master.connect(comp).connect(ctx.destination)
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const d = noiseBuf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  return true
}
// the first click or key press unlocks audio
const unlock = () => { if (init() && ctx.state === 'suspended') ctx.resume() }
addEventListener('pointerdown', unlock, { capture: true })
addEventListener('keydown', unlock, { capture: true })
document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (on) ctx.resume() })

export function setSound(v) {
  on = !!v
  if (!ctx) return
  master.gain.setTargetAtTime(on ? .55 : 0, now(), .05)
  if (on && ctx.state === 'suspended' && !document.hidden) ctx.resume()
}
const ready = () => on && ctx && ctx.state === 'running'

// ---------- building blocks ----------
function env(g, t, a, peak, d, end = .0001) {
  g.gain.setValueAtTime(.0001, t)
  g.gain.exponentialRampToValueAtTime(peak, t + a)
  g.gain.exponentialRampToValueAtTime(end, t + a + d)
}
function tone(freq, { type = 'sine', t = now(), a = .005, d = .3, vol = .3, to = null, glide = d, out = master, detune = 0 } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain()
  o.type = type; o.frequency.setValueAtTime(freq, t); o.detune.value = detune
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + glide)
  env(g, t, a, vol, d)
  o.connect(g).connect(out)
  o.start(t); o.stop(t + a + d + .05)
  return o
}
function noise({ t = now(), a = .005, d = .2, vol = .3, type = 'bandpass', f = 2000, q = 1, to = null, out = master } = {}) {
  const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain()
  s.buffer = noiseBuf; s.loop = true
  fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q
  if (to) fl.frequency.exponentialRampToValueAtTime(to, t + a + d)
  env(g, t, a, vol, d)
  s.connect(fl).connect(g).connect(out)
  s.start(t, Math.random()); s.stop(t + a + d + .05)
}
function lowpass(f) { const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = f; l.connect(master); return l }

// ---------- effects ----------
const FX = {
  // a hay bale thrown on the pile
  bale() { tone(140, { to: 55, d: .14, vol: .5 }); noise({ f: 2400, q: .8, d: .09, vol: .12 }) },
  // a paperclip bent into shape
  clip() { const t = now(); tone(2600 + Math.random() * 300, { d: .12, vol: .08, t }); tone(3700, { d: .07, vol: .05, t: t + .01 }) },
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
  train() {
    const t = now(), l = lowpass(1300);[311, 370, 466].forEach(f => tone(f, { type: 'sawtooth', t, a: .08, d: 1.1, vol: .05, out: l }))
    ;[311, 370, 466].forEach(f => tone(f * .89, { type: 'sawtooth', t: t + 1.35, a: .06, d: .8, vol: .045, out: l }))
  },
  gull() {
    const t = now(), n = 2 + Math.floor(Math.random() * 3), base = 1500 + Math.random() * 400
    for (let i = 0; i < n; i++) {
      const s = t + i * (.28 + Math.random() * .1), o = tone(base, { t: s, a: .02, d: .24, vol: .05, to: base * .62, glide: .24 })
      const lfo = ctx.createOscillator(), lg = ctx.createGain()
      lfo.frequency.value = 38; lg.gain.value = 70; lfo.connect(lg).connect(o.frequency); lfo.start(s); lfo.stop(s + .3)
    }
  },
  owl() { const t = now(); tone(385, { t, a: .06, d: .35, vol: .06, to: 360 }); tone(385, { t: t + .55, a: .08, d: .7, vol: .07, to: 350 }) },
  // the sea comes in over Hammars
  flood() {
    const t = now()
    noise({ type: 'lowpass', f: 300, to: 900, a: 2.5, d: 5, vol: .22, t })
    for (let i = 0; i < 14; i++) { const s = t + 1 + Math.random() * 5, f = 300 + Math.random() * 500; tone(f, { t: s, d: .08, vol: .05, to: f * 1.8, glide: .08 }) }
  },
  // GEM-1 wakes up
  gem() { const t = now(), l = lowpass(2500);[880, 660, 990, 440, 1320, 220].forEach((f, i) => tone(f, { type: 'square', t: t + i * .09, d: .08, vol: .05, out: l })) },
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
  win() { const t = now();[523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, { type: 'triangle', t: t + i * .14, d: i === 5 ? 1.2 : .25, vol: .12 })) },
}
export function sfx(name) { if (ready() && FX[name]) FX[name]() }

// ---------- ambience ----------
// state: { night, trains, dc, gem, still }, called every tick by the game loop
let gullIn = 6, owlIn = 20, trainIn = 15
export function ambient(st, dt) {
  if (!ctx || !on || document.hidden) return
  if (ctx.state !== 'running') return
  // the data centres hum, louder the more there are; GEM-1 makes them whine
  const want = st.dc ? Math.min(.05, .006 + st.dc * .0018) : 0
  if (want && !hum) {
    const l = ctx.createBiquadFilter(), g = ctx.createGain()
    l.type = 'lowpass'; l.frequency.value = 260; g.gain.value = 0
    const a = ctx.createOscillator(), b = ctx.createOscillator()
    a.type = 'sawtooth'; a.frequency.value = 50; b.type = 'sawtooth'; b.frequency.value = 100.6
    a.connect(l); b.connect(l); l.connect(g).connect(master); a.start(); b.start()
    hum = { g, l, a, b }
  }
  if (hum) {
    hum.g.gain.setTargetAtTime(want, now(), .8)
    hum.l.frequency.setTargetAtTime(st.gem ? 900 : 260, now(), 2)
  }
  // the sea against the shore, very softly
  if (!sea) {
    const s = ctx.createBufferSource(), l = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain()
    s.buffer = noiseBuf; s.loop = true; l.type = 'lowpass'; l.frequency.value = 420; g.gain.value = .012
    lfo.frequency.value = .12; lg.gain.value = .008; lfo.connect(lg).connect(g.gain)
    s.connect(l).connect(g).connect(master); s.start(); lfo.start()
    sea = g
  }
  sea.gain.setTargetAtTime(st.gem ? 0 : .012, now(), 1)
  if (st.gem) return
  if (!st.night && (gullIn -= dt) <= 0) { gullIn = 9 + Math.random() * 16; FX.gull() }
  if (st.night && (owlIn -= dt) <= 0) { owlIn = 18 + Math.random() * 25; FX.owl() }
  if (st.trains && (trainIn -= dt) <= 0) { trainIn = 30 + Math.random() * 40; FX.train() }
}

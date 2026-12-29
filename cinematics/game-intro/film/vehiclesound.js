// Offline background vehicle engine sounds for the intro montage.
// Reuses the game's recorded Supra, M5 and Volvo D24 (van/truck) loop banks
// from public/audio/, mixed subtly underneath the music so they enrich the
// cuts without ever drowning out the song.
import supraLayout from '../../../src/audio/suprabank.json'
import vanLayout from '../../../src/audio/vanbank.json'
import m5Layout from '../../../src/audio/m5bank.json'
import { parseBank } from '../../../src/audio/enginebank.js'
import { cuts } from './edit.js'

const BANKS = {
  supra: parseBank(supraLayout),
  van: parseBank(vanLayout),
  m5: parseBank(m5Layout),
}

async function fetchBank(ctx, name) {
  const res = await fetch(`/audio/${name}-exterior.wav`)
  if (!res.ok) return null
  return ctx.decodeAudioData(await res.arrayBuffer())
}

function makeNoise(ctx, seconds = 2) {
  const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  return buf
}

// Schedule a recorded engine bank offline across [start, end] with smooth crossfades
// between adjacent RPM loops, low-pass warmth, stereo panning and optional Doppler.
function playBank(ctx, out, buffer, bank, start, end, opts) {
  if (!buffer) return
  const dur = end - start
  if (dur <= .05) return
  const {
    rpm,
    load = () => .75,
    gain = .14,
    pitch = 1,
    cutoff = 2800,
    pan = () => 0,
    doppler = () => 1,
    fadeIn = .1,
    fadeOut = .14,
    pops = [],
  } = opts

  const master = ctx.createGain()
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = cutoff
  lp.Q.value = .6
  const panner = ctx.createStereoPanner()
  lp.connect(panner).connect(master).connect(out)

  const fi = Math.min(fadeIn, dur * .35), fo = Math.min(fadeOut, dur * .4)
  master.gain.setValueAtTime(0, start)
  master.gain.linearRampToValueAtTime(1, start + fi)
  master.gain.setValueAtTime(1, end - fo)
  master.gain.linearRampToValueAtTime(0, end)

  // Pre-build one looped source per power band that gets touched during this shot.
  const layers = bank.power
  const steps = Math.max(8, Math.ceil(dur * 36))
  const samples = Array.from({ length: steps + 1 }, (_, i) => {
    const u = i / steps, t = start + u * dur
    const r = rpm(u), ld = load(u), g = typeof gain === 'function' ? gain(u) : gain
    const dp = doppler(u), p = pan(u)
    return { t, r, ld, g, dp, p }
  })

  // Find active layer indices so we only create AudioBufferSourceNodes we need.
  const used = new Set()
  for (const s of samples) {
    let idx = 0
    while (idx + 1 < layers.length && s.r >= layers[idx + 1].rpm) idx++
    used.add(idx)
    if (idx + 1 < layers.length) used.add(idx + 1)
  }

  const voices = new Map()
  for (const idx of used) {
    const clip = layers[idx]
    const src = ctx.createBufferSource()
    const g = ctx.createGain()
    src.buffer = buffer
    src.loop = true
    src.loopStart = clip.start
    src.loopEnd = clip.end
    g.gain.setValueAtTime(0, start)
    src.connect(g).connect(lp)
    src.start(start, clip.start)
    src.stop(end + .05)
    voices.set(idx, { clip, src, g })
  }

  for (let si = 0; si < samples.length; si++) {
    const s = samples[si]
    panner.pan.setValueAtTime(Math.max(-1, Math.min(1, s.p)), s.t)
    let idx = 0
    while (idx + 1 < layers.length && s.r >= layers[idx + 1].rpm) idx++
    const a = layers[idx], b = layers[idx + 1]
    const angle = b ? Math.max(0, Math.min(1, (s.r - a.rpm) / Math.max(1, b.rpm - a.rpm))) * Math.PI / 2 : 0
    const amp = s.g * (.55 + .45 * s.ld)
    for (const [vi, v] of voices) {
      const w = vi === idx ? Math.cos(angle) : vi === idx + 1 ? Math.sin(angle) : 0
      const rate = Math.max(.25, Math.min(4, (s.r / v.clip.rpm) * pitch * s.dp))
      if (si === 0) {
        v.src.playbackRate.setValueAtTime(rate, s.t)
        v.g.gain.setValueAtTime(amp * w, s.t)
      } else {
        v.src.playbackRate.linearRampToValueAtTime(rate, s.t)
        v.g.gain.linearRampToValueAtTime(amp * w, s.t)
      }
    }
  }

  // Schedule Supra exhaust shift pops from the bank's pop table.
  if (pops.length && bank.layout.pops) {
    const popFilter = ctx.createBiquadFilter()
    popFilter.type = 'lowpass'
    popFilter.frequency.value = 1350
    popFilter.connect(master)
    pops.forEach(([uAt, level], k) => {
      const at = start + uAt * dur
      if (at <= start || at >= end - .05) return
      const src = ctx.createBufferSource(), pg = ctx.createGain()
      src.buffer = buffer
      src.playbackRate.value = .92 + (k % 3) * .06
      pg.gain.value = level
      src.connect(pg).connect(popFilter)
      const popIdx = (k * 5 + 2) % bank.layout.pops
      src.start(at, bank.popStart + popIdx * bank.layout.popSeconds, bank.layout.popSeconds)
    })
  }
}

// Subtle bandpass noise for turbo rush, road wash, traffic hum or electric train pass.
function playBand(ctx, out, noise, start, end, { f0, f1 = f0, q = 1.2, gain = .05, pan0 = 0, pan1 = pan0 }) {
  const dur = end - start
  if (dur <= .05) return
  const src = ctx.createBufferSource()
  src.buffer = noise
  src.loop = true
  const bp = ctx.createBiquadFilter()
  bp.type = 'bandpass'
  bp.Q.value = q
  bp.frequency.setValueAtTime(f0, start)
  bp.frequency.linearRampToValueAtTime(f1, end)
  const panner = ctx.createStereoPanner()
  panner.pan.setValueAtTime(pan0, start)
  panner.pan.linearRampToValueAtTime(pan1, end)
  const g = ctx.createGain()
  const f = Math.min(.14, dur * .35)
  g.gain.setValueAtTime(0, start)
  g.gain.linearRampToValueAtTime(gain, start + f)
  g.gain.setValueAtTime(gain, end - f)
  g.gain.linearRampToValueAtTime(0, end)
  src.connect(bp).connect(panner).connect(g).connect(out)
  src.start(start)
  src.stop(end + .05)
}

// Synthesised peppy 4-cylinder hatch (Ville's Peugeot 206) overtaking with Doppler sweep.
function playHatchPass(ctx, out, start, end, gain = .11) {
  const dur = end - start
  if (dur <= .1) return
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 1400
  const panner = ctx.createStereoPanner()
  panner.pan.setValueAtTime(-.55, start)
  panner.pan.linearRampToValueAtTime(.55, end)
  const g = ctx.createGain()
  g.gain.setValueAtTime(0, start)
  g.gain.linearRampToValueAtTime(gain, start + dur * .42)
  g.gain.linearRampToValueAtTime(gain * .45, end - .12)
  g.gain.linearRampToValueAtTime(0, end)
  lp.connect(panner).connect(g).connect(out)

  for (const [mult, amp, type] of [[1, .55, 'sawtooth'], [2, .35, 'triangle'], [.5, .3, 'sine']]) {
    const osc = ctx.createOscillator(), og = ctx.createGain()
    osc.type = type
    og.gain.value = amp
    osc.frequency.setValueAtTime(118 * mult, start)
    osc.frequency.linearRampToValueAtTime(175 * mult, start + dur * .46)
    osc.frequency.linearRampToValueAtTime(142 * mult, end)
    osc.connect(og).connect(lp)
    osc.start(start)
    osc.stop(end + .05)
  }
}

// Synthesised electric train traction hum + aerodynamic rail whoosh (TR Sm3 / Östbanan).
function playTrain(ctx, out, noise, start, end, gain = .09) {
  const dur = end - start
  playBand(ctx, out, noise, start, end, { f0: 420, f1: 280, q: .9, gain: gain * .7, pan0: .45, pan1: -.45 })
  const osc = ctx.createOscillator(), g = ctx.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(290, start)
  osc.frequency.linearRampToValueAtTime(215, end)
  const f = Math.min(.15, dur * .3)
  g.gain.setValueAtTime(0, start)
  g.gain.linearRampToValueAtTime(gain * .24, start + f)
  g.gain.setValueAtTime(gain * .24, end - f)
  g.gain.linearRampToValueAtTime(0, end)
  osc.connect(g).connect(out)
  osc.start(start)
  osc.stop(end + .05)
}

export async function addVehicleAudio(ctx, destination) {
  const [supraBuf, vanBuf, m5Buf] = await Promise.all([
    fetchBank(ctx, 'supra'),
    fetchBank(ctx, 'van'),
    fetchBank(ctx, 'm5'),
  ])
  const noise = makeNoise(ctx, 2)

  // Shared vehicle SFX bus gently tamed in the treble so engines never fight vocals or synths.
  const shelf = ctx.createBiquadFilter()
  shelf.type = 'highshelf'
  shelf.frequency.value = 3000
  shelf.gain.value = -4
  const bus = ctx.createGain()
  bus.gain.value = .88
  shelf.connect(bus).connect(destination)

  const byName = name => cuts.find(c => c.name === name)

  // 1. Supra on the snowy E18 (`running` & `rush`): real Supra bank + shift pop + turbo.
  const run = byName('running'), rush = byName('rush')
  if (run) {
    playBank(ctx, shelf, supraBuf, BANKS.supra, run.start, run.end, {
      rpm: u => 3700 + 2550 * u,
      load: () => .92,
      gain: .17,
      cutoff: 3400,
      pan: u => -.18 + .26 * u,
    })
    playBand(ctx, shelf, noise, run.start, run.end, { f0: 1500, f1: 2600, q: 2.2, gain: .024 })
    playBand(ctx, shelf, noise, run.start, run.end, { f0: 360, f1: 420, q: .7, gain: .035 })
  }
  if (rush) {
    // Hard shift from 3rd to 4th right after entering the tracking pass, with an exhaust pop and Doppler dip.
    playBank(ctx, shelf, supraBuf, BANKS.supra, rush.start, rush.end, {
      rpm: u => (u < .24 ? 6150 + 450 * (u / .24) : 4750 + 1950 * ((u - .24) / .76)),
      load: u => (u > .21 && u < .27 ? .25 : .98),
      gain: u => .19 * (1 - .28 * u),
      cutoff: 3800,
      pan: u => -.32 + .52 * u,
      doppler: u => 1.04 - .11 * u,
      pops: [[.24, .22]],
    })
    playBand(ctx, shelf, noise, rush.start, rush.end, { f0: 2100, f1: 3100, q: 2.0, gain: .028, pan0: -.25, pan1: .25 })
  }

  // 2. Claude Code mascot climbing the hill: petrol revving up, fading cleanly as it becomes the drawn dot.
  const claude = byName('claude')
  if (claude) {
    playBank(ctx, shelf, supraBuf, BANKS.supra, claude.start, claude.start + (claude.end - claude.start) * .62, {
      rpm: u => 2500 + 3400 * u ** 1.15,
      load: () => .85,
      gain: u => .125 * (1 - Math.max(0, (u - .68) / .32)),
      pitch: .86,
      cutoff: 2400,
      fadeOut: .22,
    })
  }

  // 3. Passing Googol datacenter: subtle cruising engine hum.
  const player = byName('player')
  if (player) {
    playBank(ctx, shelf, m5Buf ?? supraBuf, m5Buf ? BANKS.m5 : BANKS.supra, player.start, player.end, {
      rpm: u => 2300 + 350 * u,
      load: () => .45,
      gain: .09,
      cutoff: 1200,
    })
  }

  // 4. Näste tanker convoy (`depot` and `edvin` cutout): heavy pitched-down Volvo D24 truck diesel.
  for (const [name, vol] of [['depot', .15], ['edvin', .11]]) {
    const s = byName(name)
    if (!s) continue
    playBank(ctx, shelf, vanBuf, BANKS.van, s.start, s.end, {
      rpm: u => 1700 + 520 * u,
      load: () => .82,
      gain: vol,
      pitch: .54,
      cutoff: 1700,
      pan: u => -.25 + .5 * u,
    })
  }

  // 5. Seasons Volvo 745 (`spring`..`autumn`) + snowplough (`snowplough`): D24 cruise then heavy winter plough!
  const sp = byName('spring'), au = byName('autumn')
  if (sp && au) {
    playBank(ctx, shelf, vanBuf, BANKS.van, sp.start, au.end, {
      rpm: u => 2100 + 420 * Math.sin(u * Math.PI),
      load: () => .6,
      gain: .105,
      pitch: 1.0,
      cutoff: 1900,
    })
  }
  const plough = byName('snowplough')
  if (plough) {
    playBank(ctx, shelf, vanBuf, BANKS.van, plough.start, plough.end, {
      rpm: u => 2150 + 380 * u,
      load: () => .92,
      gain: .145,
      pitch: .52,
      cutoff: 1750,
    })
    playBand(ctx, shelf, noise, plough.start, plough.end, { f0: 620, f1: 920, q: .75, gain: .058, pan0: -.2, pan1: .45 })
  }

  // 6. Borgå station & Östbanan express trains.
  for (const name of ['station', 'express']) {
    const s = byName(name)
    if (s) playTrain(ctx, shelf, noise, s.start, s.end, name === 'express' ? .12 : .085)
  }

  // 7. Kreppelby night cruise (`cruise`, `escape`, `titles`): Volvo 745 diesel cruising.
  for (const [name, vol, r0, r1] of [['cruise', .12, 2350, 2950], ['escape', .13, 2950, 3450], ['titles', .09, 2300, 2750]]) {
    const s = byName(name)
    if (!s) continue
    playBank(ctx, shelf, vanBuf, BANKS.van, s.start, s.end, {
      rpm: u => r0 + (r1 - r0) * u,
      load: () => .72,
      gain: vol,
      pitch: .98,
      cutoff: 2100,
    })
  }

  // 8. Ville overtaking the Näste convoy: heavy truck diesel underneath + peppy 206 hatch pass!
  const ville = byName('ville')
  if (ville) {
    playBank(ctx, shelf, vanBuf, BANKS.van, ville.start, ville.end, {
      rpm: u => 1850 + 250 * u,
      load: () => .75,
      gain: .095,
      pitch: .54,
      cutoff: 1450,
    })
    playHatchPass(ctx, shelf, ville.start, ville.end, .115)
  }

  // 9. Tractors blocking the E18: heavy low agricultural diesel chug.
  const block = byName('blockade')
  if (block) {
    playBank(ctx, shelf, vanBuf, BANKS.van, block.start, block.end, {
      rpm: u => 960 + 80 * Math.sin(u * 10),
      load: () => .5,
      gain: .11,
      pitch: .44,
      cutoff: 1150,
    })
  }

  // 10. Volvo 745 ramp jump over the tractors: roaring up the ramp + midair rev flare!
  const jump = byName('jump')
  if (jump) {
    playBank(ctx, shelf, vanBuf, BANKS.van, jump.start, jump.end, {
      rpm: u => (u < .35 ? 2700 + 1000 * (u / .35) : 3700 + 380 * Math.sin(((u - .35) / .65) * Math.PI)),
      load: u => (u < .45 ? .95 : .55),
      gain: .165,
      pitch: 1.04,
      cutoff: 2600,
      pan: u => -.3 + .6 * u,
    })
  }

  // 11. Jerry: Trafik — gentle highway traffic flow hum.
  const jerry = byName('jerry')
  if (jerry) {
    playBand(ctx, shelf, noise, jerry.start, jerry.end, { f0: 460, f1: 580, q: .8, gain: .05 })
  }

  // 12. BMW M5 under the northern lights: real M5 V8 deep purr.
  const aurora = byName('aurora')
  if (aurora) {
    playBank(ctx, shelf, m5Buf, BANKS.m5, aurora.start, aurora.end, {
      rpm: u => 1150 + 950 * Math.sin(u * Math.PI),
      load: () => .55,
      gain: .135,
      cutoff: 2200,
    })
  }

  // 13. Box Schakt dump truck tipping at golden hour: deep heavy quarry diesel.
  const box = byName('boxschakt')
  if (box) {
    playBank(ctx, shelf, vanBuf, BANKS.van, box.start, box.end, {
      rpm: u => 1250 + 750 * u,
      load: () => .8,
      gain: .13,
      pitch: .48,
      cutoff: 1450,
    })
  }

  // 14. Hindhår International airliner takeoff: jet turbine spool + rushing afterburner pass!
  const jet = byName('airliner')
  if (jet) {
    playBand(ctx, shelf, noise, jet.start, jet.end, { f0: 260, f1: 720, q: .65, gain: .14, pan0: -.45, pan1: .55 })
    const whine = ctx.createOscillator(), wg = ctx.createGain()
    whine.type = 'sine'
    whine.frequency.setValueAtTime(920, jet.start)
    whine.frequency.linearRampToValueAtTime(1650, jet.start + (jet.end - jet.start) * .55)
    whine.frequency.linearRampToValueAtTime(780, jet.end)
    wg.gain.setValueAtTime(0, jet.start)
    wg.gain.linearRampToValueAtTime(.028, jet.start + .22)
    wg.gain.linearRampToValueAtTime(0, jet.end)
    whine.connect(wg).connect(shelf)
    whine.start(jet.start)
    whine.stop(jet.end + .05)
  }

  // 16. Biltema dawn coffee pit stop: gentle multi-truck heavy diesel idle.
  const coffee = byName('biltema')
  if (coffee) {
    playBank(ctx, shelf, vanBuf, BANKS.van, coffee.start, coffee.end, {
      rpm: () => 860,
      load: () => .3,
      gain: .09,
      pitch: .48,
      cutoff: 1050,
    })
  }

  // 17. Hax gravel road axle snap: bumpy heavy diesel + sharp metallic clunk right on the wheel pop!
  const haxShot = byName('hax')
  if (haxShot) {
    playBank(ctx, shelf, vanBuf, BANKS.van, haxShot.start, haxShot.end, {
      rpm: u => (u < .34 ? 1950 + 220 * Math.sin(u * 25) : 1350 - 300 * u),
      load: u => (u < .34 ? .82 : .25),
      gain: .13,
      pitch: .52,
      cutoff: 1650,
    })
    const snapAt = haxShot.start + (haxShot.end - haxShot.start) * .34
    const clunk = ctx.createOscillator(), cg = ctx.createGain()
    clunk.type = 'triangle'
    clunk.frequency.setValueAtTime(240, snapAt)
    clunk.frequency.exponentialRampToValueAtTime(52, snapAt + .18)
    cg.gain.setValueAtTime(.22, snapAt)
    cg.gain.exponentialRampToValueAtTime(.001, snapAt + .2)
    clunk.connect(cg).connect(shelf)
    clunk.start(snapAt)
    clunk.stop(snapAt + .22)
  }

  // 18. Snigel midnight refuel: Volvo 745 pulling away rolling coal.
  const snig = byName('snigel')
  if (snig) {
    playBank(ctx, shelf, vanBuf, BANKS.van, snig.start, snig.end, {
      rpm: u => 1200 + 1850 * u,
      load: () => .85,
      gain: .125,
      pitch: 1.0,
      cutoff: 2000,
    })
  }

  // 19. Albert's sabotage at Hästholmen: DV12 diesel locomotive rumble + subtle distant klaxon!
  const alb = byName('albert')
  if (alb) {
    playBank(ctx, shelf, vanBuf, BANKS.van, alb.start, alb.end, {
      rpm: u => 1450 + 350 * u,
      load: () => .82,
      gain: .12,
      pitch: .42,
      cutoff: 1250,
    })
    const klax = ctx.createOscillator(), kg = ctx.createGain()
    klax.type = 'sawtooth'
    const klp = ctx.createBiquadFilter()
    klp.type = 'lowpass'; klp.frequency.value = 900
    klax.frequency.setValueAtTime(420, alb.start)
    klax.frequency.linearRampToValueAtTime(520, alb.start + .55)
    klax.frequency.setValueAtTime(420, alb.start + .72)
    klax.frequency.linearRampToValueAtTime(520, alb.end)
    kg.gain.setValueAtTime(0, alb.start)
    kg.gain.linearRampToValueAtTime(.026, alb.start + .12)
    kg.gain.setValueAtTime(.026, alb.end - .15)
    kg.gain.linearRampToValueAtTime(0, alb.end)
    klax.connect(klp).connect(kg).connect(shelf)
    klax.start(alb.start)
    klax.stop(alb.end + .05)
  }

  // 20. Submerged Supra on Borgå å's riverbed: gentle underwater bubble hum.
  const sunk = byName('sunkenSupra')
  if (sunk) {
    playBand(ctx, shelf, noise, sunk.start, sunk.end, { f0: 210, f1: 290, q: 2.5, gain: .05 })
  }

  // 21. Crimson Sköldvik sunset: subtle low industrial plant rumble.
  const red = byName('redRefinery')
  if (red) {
    const hum = ctx.createOscillator(), hg = ctx.createGain()
    hum.type = 'triangle'
    hum.frequency.value = 74
    hg.gain.setValueAtTime(0, red.start)
    hg.gain.linearRampToValueAtTime(.06, red.start + .2)
    hg.gain.setValueAtTime(.06, red.end - .2)
    hg.gain.linearRampToValueAtTime(0, red.end)
    hum.connect(hg).connect(shelf)
    hum.start(red.start)
    hum.stop(red.end + .05)
  }

  // 25. Cockpit flyby over Sköldvik harbour cranes: warm twin-prop hum + air rush.
  const prop = byName('cockpitHarbour')
  if (prop) {
    playBand(ctx, shelf, noise, prop.start, prop.end, { f0: 290, f1: 420, q: .8, gain: .048 })
    const p1 = ctx.createOscillator(), pg = ctx.createGain(), plp = ctx.createBiquadFilter()
    p1.type = 'sawtooth'
    plp.type = 'lowpass'; plp.frequency.value = 460
    p1.frequency.setValueAtTime(106, prop.start)
    p1.frequency.linearRampToValueAtTime(118, prop.end)
    pg.gain.setValueAtTime(0, prop.start)
    pg.gain.linearRampToValueAtTime(.065, prop.start + .18)
    pg.gain.setValueAtTime(.065, prop.end - .18)
    pg.gain.linearRampToValueAtTime(0, prop.end)
    p1.connect(plp).connect(pg).connect(shelf)
    p1.start(prop.start)
    p1.stop(prop.end + .05)
  }

  // 26. Finnish skerries lighthouse & Kervo Fängelse closing stinger: gentle coastal / evening breeze.
  for (const name of ['lighthouse', 'kervoPrison']) {
    const s = byName(name)
    if (s) playBand(ctx, shelf, noise, s.start, s.end, { f0: 260, f1: 440, q: 1.1, gain: .032 })
  }
}

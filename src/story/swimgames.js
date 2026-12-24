// Sista simmaren (docs/story-mode.md): what there is to do in each room of the simhall while the clock stands still. Every
// room has a game of its own. No DOM, no three.js (tests/swim.test.js); swim.js runs them, swimworld.js draws them.
//
// A game: { id, room, name, how, far (it goes on outside its room), make(w) }. make returns what is there while one is in the
// room, made anew each time: { things, spots, tick(dt, p), used(spot), rode(), leave(), status() }, all but things optional.
//   things: { k (its kind, swimworld.js KINDS), x, y, z, c (colour), s (size), on (0..1: how much it shines), ry, rx, rz, off }
//   spots:  { id, x, y, z, r, label, use(), off(), aim (the one looked at, of several) }
//   p, the player: { x, y, z (feet), ex, ey, ez (eyes), dx, dy, dz (the way they look), yaw, speed, turn (how fast the view
//           turns), f, s, run, jump, crouch, swim, under, wade, dive, pool, room, sitting }
//   w: { say(text, who), sound(name, ...), note(i) (a tone, 0 the lowest), win(), ask(question, answers, then), note card(title,
//        text), warp(at), lift(dy), ride(points, then), rnd(), kept (the game's own, saved), all (the mission's), fx }
//   fx, what the game does to the world: { roll, eye (the eyes' height, 1 as usual), mist, dark, night, drift, pace, after, hour, winter }
import { MAZE, SLIDE_LINE, SPIRAL, UP, poolAt } from '../world/bath/bathplan.js'

const { PI, sin, cos, hypot, abs, min, max, atan2, floor } = Math
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t
const near = (p, x, z, r) => hypot(p.x - x, p.z - z) < r
const row = (n, f) => Array.from({ length: n }, (_, i) => f(i))
// how nearly the player looks at a point, 1 straight at it
const gaze = (p, x, y, z) => { const a = x - p.ex, b = y - p.ey, c = z - p.ez; return (a * p.dx + b * p.dy + c * p.dz) / (hypot(a, b, c) || 1) }
const shuffled = (list, rnd) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
const wrap = a => atan2(sin(a), cos(a))
const PALE = 0xdfe8ea, GOLD = 0xffc24a, RED = 0xff5a4a, PINK = 0xff7ec0, BLUE = 0x58b8ff, GREEN = 0x6fdc8a, VIOLET = 0xb08cff

// ---------- upstairs ----------
const LOST = [{ id: 'glasögon', k: 'goggles', x: -24, y: -1.5, z: -53, c: 0x1c4f8a, where: 'Simglasögonen ligger i lagunen' }, { id: 'anka', k: 'duck', x: 16, y: -.1, z: -22, c: 0xffd23a, where: 'Badankan är i barnbassängen' }, { id: 'ring', k: 'ring', x: -69, y: -1.2, z: -45, c: GOLD, where: 'Vigselringen ligger mitt i Kupolens bassäng' }]
function hittegods(w) {
  const have = new Set(w.kept.have ?? []), things = LOST.map(l => ({ ...l, on: .8, s: l.id === 'anka' ? 1.4 : 2.4, off: have.has(l.id) }))
  return {
    things,
    spots: [{ id: 'hittegods', x: 5, y: UP, z: 16.4, r: 2.2, label: 'Fråga efter hittegodset', use() {
      if (have.size === LOST.length) { w.say('Tack så mycket. Strax tillbaka.', 'Receptionen'); have.clear(); w.kept.have = []; for (const t of things) t.off = false; w.win() } else w.card('Hittegods', `Efterlyses: ${LOST.filter(l => !have.has(l.id)).map(l => l.where).join('. ')}. Lämnas här. Ägaren är underrättad och är du.`)
    } }],
    tick(dt, p) { for (const t of things) { t.ry = (t.ry ?? 0) + dt; if (!t.off && near(p, t.x, t.z, 1.5) && p.y < 1) { t.off = true; have.add(t.id); w.kept.have = [...have]; w.sound('golden'); w.say(`${LOST.find(l => l.id === t.id).id === 'anka' ? 'Du har en badanka.' : t.id === 'ring' ? 'En vigselring. Den passar.' : 'Ett par simglasögon. De är inställda för ditt huvud.'}`, 'Du') } } },
    status: () => `${have.size} av 3 upphittade`,
  }
}
const MENU = [
  ['Munken', 'Den smakar lite klor och mycket socker.'], ['Kaffe utan munk', 'Du går fortare nu. Klockan gör det inte.', { pace: 1.35 }], ['Korv, kall', 'Den är varm.'], ['Glassen', 'Den rinner uppåt.'],
  ['Glaset vatten ur bassängen', 'Det smakar som när du var sju år.'],
]
function kafe(w) {
  let n = 0, wait = 0
  const plate = { k: 'plate', x: 33.6, y: UP + 1.08, z: 20.9, c: 0xffffff, s: 1, on: .3 }, food = { k: 'orb', x: 33.6, y: UP + 1.2, z: 20.9, c: 0xc98a4a, s: .16, on: .2 }
  return {
    things: [plate, food],
    spots: [{ id: 'bestall', x: 33.6, y: UP, z: 19.9, r: 3, label: 'Ta din beställning', off: () => wait > 0, use() {
      const [name, text, fx] = MENU[n % MENU.length]
      w.sound('dinner'); w.card(name, text); Object.assign(w.fx, fx); n++; wait = 1.6
      if (n === MENU.length) { w.say('Notan är 0,00. Du betalade i går.', 'Kafé Kallsupen'); w.win() }
    } }],
    tick(dt) { wait = max(0, wait - dt); food.off = wait > 0; food.c = [0xc98a4a, 0x3a241a, 0xc2543a, 0xffd9ea, 0x7fd8f0][n % 5] },
    status: () => n < 5 ? `Klart: ${MENU[n][0]}` : 'Du har ätit allt',
  }
}
function gang(w) {
  let said = 0, at = null, t = 0, ran = 0
  const A = -10, B = -46.5, strips = [A, B].map(x => ({ k: 'strip', x, y: UP + .02, z: 25.75, c: GOLD, s: 1, on: .1 }))
  return {
    things: strips,
    tick(dt, p) {
      if (said < 2) { ran = p.speed > 5 && p.run ? ran + dt : 0; if (ran > .7) { ran = -2.5; w.say(['Spring inte i korridoren.', 'Okej. Spring då. Du har åtta sekunder, från strecket till strecket.'][said++]); if (said === 2) for (const s of strips) s.on = 1 } return }
      const end = p.x > A ? A : p.x < B ? B : null
      if (end !== null) { if (at !== null && at !== end && t < 8) { w.say('Du sprang. Vi såg ingenting.'); w.win() } else if (at !== null && at !== end) w.say(`${t.toFixed(1).replace('.', ',')} sekunder. Gå fort i stället.`); at = end; t = 0 } else if (at !== null) t += dt
    },
    status: () => said < 2 ? '' : at !== null && t ? `${max(0, 8 - t).toFixed(1).replace('.', ',')} s kvar` : 'Ställ dig bakom ett av strecken',
  }
}
function knack(w) {
  const doors = [-24, -20.4, -11.2].flatMap(x => [-1, 1].flatMap(e => [13.8, 15.3, 16.8, 18.3, 19.8].map(z => ({ x: x + e * .56, z, e }))))
  let found = 0, t = 0, d = 9, target = null
  const pick = p => { const far = doors.filter(q => q !== target && (!p || hypot(q.x - p.x, q.z - p.z) > 4)); target = far[floor(w.rnd() * far.length)] }
  pick(null)
  const lamp = { k: 'orb', x: 0, y: UP + 1.5, z: 0, c: GOLD, s: .12, on: 1, off: true }
  return {
    things: [lamp],
    get target() { return target },
    spots: doors.map((q, i) => ({ id: `knack${i}`, x: q.x + q.e * .3, y: UP, z: q.z, r: 1, label: 'Öppna skåpet', use() {
      w.sound('locker')
      if (q !== target) { w.say('Tomt. Någon knackar på ett annat ställe.', 'Skåpet'); return }
      Object.assign(lamp, { x: q.x, z: q.z, off: false })
      if (++found < 3) { w.say(['Det var fel sida av dörren. Knackningen flyttar.', 'Nästan. En gång till.'][found - 1], 'Skåpet'); pick(q) } else { w.say('Det hänger en handduk här. Det är din. Den är redan våt.', 'Du'); w.win(); found = 0; pick(q) }
    } })),
    tick(dt, p) { d = hypot(p.x - target.x, p.z - target.z); t -= dt; if (t <= 0) { t = .22 + d * .12; w.sound('knock', clamp(1.15 - d / 14, .12, 1)) } },
    status: () => `${found} av 3 · ${d < 1.6 ? 'Det knackar precis här' : d < 5 ? 'Det knackar nära' : 'Det knackar långt bort'}`,
  }
}
function memory(w) {
  const at = [-33.1, -35.5].flatMap((x, i) => [14, 15.9, 17.8, 19.7].map(z => ({ x, z, e: i ? 1 : -1 }))), TINT = [RED, GOLD, BLUE, GREEN]
  const cards = shuffled([0, 1, 2, 3, 0, 1, 2, 3], w.rnd).map((v, i) => ({ v, ...at[i], done: false, up: false })), things = cards.map(c => ({ k: 'orb', x: c.x, y: UP + 1.45, z: c.z, c: PALE, s: .13, on: .15 }))
  let open = [], shut = 0
  const show = () => cards.forEach((c, i) => { const on = c.up || c.done; things[i].c = on ? TINT[c.v] : PALE; things[i].on = on ? 1 : .15 })
  return {
    things, cards,
    spots: cards.map((c, i) => ({ id: `par${i}`, x: c.x + c.e * .3, y: UP, z: c.z, r: 1.05, label: 'Öppna skåpet', off: () => c.up || c.done || shut > 0, use() {
      c.up = true; open.push(c); w.sound('locker'); w.note(c.v * 2)
      if (open.length === 2) { if (open[0].v === open[1].v) { for (const q of open) { q.done = true; q.up = false } open = []; w.sound('buy'); if (cards.every(q => q.done)) { w.say('Alla nycklar är hemma.', 'Skåpen'); w.win() } } else shut = 1.1 }
      show()
    } })),
    tick(dt) { if (shut > 0 && (shut -= dt) <= 0) { for (const q of open) q.up = false; open = []; show() } },
    status: () => `${cards.filter(c => c.done).length / 2} av 4 par`,
  }
}
function orgel(w) {
  const X = [-20.2, -18.6, -17], TINT = [BLUE, GOLD, PINK], things = X.map((x, i) => ({ k: 'orb', x, y: UP + 2.45, z: .9, c: TINT[i], s: .16, on: .15 }))
  let len = 3, song = [], at = 0, play = 0, i = -1, glow = [0, 0, 0]
  const ring = k => { w.note([0, 2, 4][k]); glow[k] = .5 }
  const next = () => { song = row(len, () => floor(w.rnd() * 3)); play = 1.2; i = -1; at = 0 }
  next()
  return {
    things, get song() { return song }, get listening() { return i >= song.length },
    used(s) {
      if (s.kind !== 'shower' || i < song.length) return
      const k = X.findIndex(x => abs(s.x - x) < .5)
      if (k < 0) return
      ring(k)
      if (k !== song[at]) { w.say('Fel ton. Vi tar den från början.', 'Duscharna'); play = 1.8; i = -1; at = 0; return }
      if (++at === song.length) { if (len === 5) { w.say('Vackert. Och du blev ren.', 'Duscharna'); w.win(); len = 3 } else len++; next(); play = 2 }
    },
    tick(dt) { if (i < song.length && (play -= dt) <= 0) { i++; play = .62; if (i < song.length) ring(song[i]) } glow = glow.map(g => max(0, g - dt)); things.forEach((t, k) => { t.on = .15 + min(1, glow[k] * 3) }) },
    status: () => i < song.length ? 'Lyssna' : `Spela efter på de tre duscharna vid väggen: ${at} av ${song.length}`,
  }
}
function lagom(w) {
  let n = 0, t = 0
  const RATE = [.9, 1.15, 1.4], heat = () => 37 + 25 * sin(t), orb = { k: 'orb', x: -37.9, y: UP + 2.45, z: .9, c: BLUE, s: .18, on: .8 }
  return {
    things: [orb], heat,
    spots: [{ id: 'lagom', x: -37.9, y: UP, z: 1.2, r: 1.4, label: 'Stanna temperaturen', use() {
      const h = Math.round(heat())
      if (abs(heat() - 37) < 5) { n++; w.sound('buy'); if (n === 3) { w.say('Trettiosju. Du känner inte längre var du slutar och vattnet börjar.', 'Du'); w.win(); n = 0 } } else { n = 0; w.sound('shower'); w.say(h > 37 ? `${h} grader. Aj.` : `${h} grader. Huj.`, 'Du') }
    } }],
    tick(dt) { t += dt * RATE[n]; const h = heat(); orb.c = h < 32 ? BLUE : h < 42 ? GREEN : RED },
    status: () => `${Math.round(heat())}° · ${n} av 3 på 37°`,
  }
}
const ASKED = [
  ['Vilken färg har tystnaden?', ['Blå', 'Gul', 'Rosa'], (w, i) => { w.all.tint = i }, 'Så blir det.'],
  ['Är vägen tillbaka lika lång?', ['Ja', 'Nej, kortare'], (w, i) => { w.fx.pace = i ? 1.3 : 1 }, 'Prova.'],
  ['Vem simmar när du vilar?', ['Jag', 'Vattnet', 'Någon annan'], (w, i) => { w.all.who = i }, 'Vi hälsar.'],
]
const bastu = w => {
  let n = 0, hot = 0
  return {
    things: [],
    used(s) { if (s.kind !== 'loyly' || hot > 0) return; hot = 1; const [q, a, does, then] = ASKED[n]; w.ask(q, a, i => { does(w, i); hot = 0; n = (n + 1) % ASKED.length; w.say(then, 'Bastun'); if (!n) w.win() }, () => { hot = 0 }) },
    status: () => n ? `${n} av 3 frågor` : 'Kasta bad',
  }
}
function still(w) {
  let t = 0, n = 0
  const GONE = ['Rauno gick ut.', 'Bitte gick ut.', 'Badmästaren gick ut.']
  return {
    things: [],
    tick(dt, p) {
      if (!p.sitting?.startsWith('hbastu')) { t = n = 0; w.fx.mist = 0; return }
      if (t > 1.5 && p.turn > .12) { t = n = 0; w.say('Någon rörde sig. Vi börjar om.', 'Laven'); return }
      t += dt; w.fx.mist = clamp(t / 60, 0, .4)
      if (n < 3 && t > (n + 1) * 7) w.say(GONE[n++], 'Laven')
      if (t > 26) { w.say('Sist kvar. Det var aldrig någon annan här.', 'Laven'); w.win(); t = n = 0 }
    },
    status: () => t ? `${Math.round(85 + t)}° · sitt stilla` : 'Sätt dig på laven',
  }
}
function flytt(w) {
  const spots = [[-26.9, 1.2], [-26.4, 4.1], [-24.9, 4.3], [-23.4, 1.2], [-22.8, 3.9]], things = spots.map(([x, z], i) => ({ k: 'duck', x, y: UP + 1.25, z, c: [0xffd23a, 0xff7ec0, 0x58b8ff, 0x6fdc8a, 0xf4f1e6][i], s: 1, on: .25, ry: i }))
  let phase = 'look', t = 0, moved = -1, n = 0
  const change = () => { const was = moved; do moved = floor(w.rnd() * 5); while (moved === was); const q = things[moved]; if (w.rnd() < .5) q.y = q.y > UP + 1.4 ? UP + 1.05 : UP + 1.65; else q.ry += PI }
  return {
    things, get moved() { return moved },
    spots: things.map((q, i) => ({ id: `anka${i}`, x: q.x, get y() { return UP }, h: q, z: q.z, r: 6, aim: true, label: 'Det var den ankan', off: () => phase !== 'pick', use() {
      if (i === moved) { n++; w.sound('quack'); if (n === 3) { w.say('Ankorna är imponerade.', 'Ångan'); w.win(); n = 0 } else w.say('Rätt. Titta noga nu.', 'Ångan') } else { n = 0; w.say('Nej. Den stod där hela tiden.', 'Ångan') }
      phase = 'look'; t = 0
    } })),
    tick(dt) { t += dt; if (phase === 'look' && t > 5) { phase = 'mist'; t = 0 } if (phase === 'mist') { w.fx.mist = clamp(sin(t / 2.6 * PI) * 1.8, 0, 1); if (t > 1.3 && t - dt <= 1.3) change(); if (t > 2.6) { phase = 'pick'; w.fx.mist = 0 } } },
    status: () => `${n} av 3 · ${{ look: 'Lägg ankorna på minnet', mist: 'Ångan tätnar', pick: 'Vilken flyttade på sig? Titta på den' }[phase]}`,
  }
}
function andas(w) {
  let t = 0, good = 0, n = 0
  return {
    things: [],
    tick(dt, p) {
      if (p.sitting !== 'hanga') { t = good = n = 0; w.fx.mist = 0; return }
      const inn = t % 7 < 3.5
      if (p.jump === inn) good += dt
      const was = floor(t / 7); t += dt; w.fx.mist = .35 - .35 * cos(t / 7 * PI * 2)
      if (floor(t / 7) > was) { if (good > 5.2) { n++; if (n === 4) { w.say('Nu andas rummet själv.', 'Ångan'); w.win(); n = 0 } } else w.say('I otakt. Följ ångan.', 'Ångan'); good = 0 }
    },
    status: () => t ? `${n} av 4 · ${t % 7 < 3.5 ? 'Andas in: håll mellanslag' : 'Andas ut: släpp'}` : 'Sätt dig i ångan',
  }
}

// ---------- the great hall ----------
export const LANE_Z = -57 + 21 / 16 * 7
function kapp(w) {
  let phase = 'wait', t = 0, beep = 0
  const you = { k: 'swimmer', x: -2, y: -.16, z: LANE_Z + 2.6, c: 0xffffff, s: 1, on: .1, ry: PI / 2, off: true }, best = () => w.kept.best ?? 19
  return {
    things: [you, { k: 'orb', x: -4.5, y: 1, z: LANE_Z, c: GOLD, s: .14, on: 1 }],
    spots: [{ id: 'pall', x: -5.3, y: 0, z: LANE_Z, r: 1.5, label: 'Tävla mot dig själv', off: () => phase !== 'wait', use() { phase = 'ready'; t = 0; beep = 0; you.off = false; you.x = -2; w.say('På era platser. Bana fyra: du. Bana fem: också du.') } }],
    tick(dt, p) {
      if (phase === 'wait') return
      t += dt
      if (phase === 'ready') { if (t > beep + 1) { beep++; w.note(beep < 3 ? 0 : 7) } if (beep >= 3) { phase = 'race'; t = 0 } return }
      you.x = min(46, -2 + 48 * t / best()); you.stroke = t
      if (p.x > 44.4 && p.pool === 'tavling') { phase = 'wait'; you.off = true; if (t < best()) { w.kept.best = t; w.say('Du vann över dig. Tid: 0,00 sekunder.'); w.win() } else w.say('Du vann. Alltså den andra du.') } else if (t > 60) { phase = 'wait'; you.off = true }
    },
    status: () => phase === 'race' ? 'Till andra sidan! Håll Shift för att crawla' : phase === 'ready' ? 'Klara' : 'Ställ dig vid startpall 4',
  }
}

// ---------- the rooms round it ----------
// a swimmer among the stars: x across, y up
const STARS = [[-1, .1], [-.62, .22], [-.3, .02], [0, .16], [.3, .3], [.62, .16], [.9, .36], [.55, .56], [.24, .5]].map(([u, v]) => { const a = .55 + v * .9, b = u * .9 - PI / 2; return { x: -69 + cos(b) * cos(a) * 9.5, y: 3.4 + sin(a) * 7.2, z: -45 + sin(b) * cos(a) * 9.5 } })
function stjarnor(w) {
  let n = 0, t = 0
  const things = STARS.map(s => ({ k: 'star', ...s, c: 0xfff2c8, s: 1, on: .25 })), lines = row(STARS.length - 1, i => { const a = STARS[i], b = STARS[i + 1]; return { k: 'line', x: a.x, y: a.y, z: a.z, to: b, c: BLUE, s: 1, on: .8, off: true } })
  return {
    things: [...things, ...lines],
    tick(dt, p) {
      const wet = p.pool === 'kupol'; w.fx.night = wet || n ? 1 : .4
      things.forEach((q, i) => { q.on = i < n ? 1 : i === n && wet ? .7 + .3 * sin(performance_(dt)) : .2; q.s = i === n && wet ? 1.7 : 1 })
      if (!wet || n >= STARS.length) return
      const s = STARS[n]; t = gaze(p, s.x, s.y, s.z) > .991 ? t + dt : 0
      if (t > .35) { w.note(n); if (n) lines[n - 1].off = false; n++; t = 0; if (n === STARS.length) { w.say('Simmaren, en stjärnbild. Syns bara när man ligger på rygg.', 'Kupolen'); w.win() } }
    },
    status: () => n < STARS.length ? `${n} av ${STARS.length} · Lägg dig i vattnet och titta upp på stjärnan som blinkar` : 'Simmaren',
  }
}
let beat = 0
const performance_ = dt => beat += dt * 5
function solen(w) {
  let from = false
  return {
    things: [{ k: 'orb', x: -63.4, y: 4.6, z: -86, c: GOLD, s: .5, on: 1 }],
    tick(dt, p) {
      const on = p.x > -67 && p.x < -60 && p.z < -73 && p.z > -92, k = on ? clamp((p.y + 1) / 3.5, 0, 1) : from ? w.fx.sun ?? 0 : 0
      if (on && k < .15) from = true
      if (from) { w.fx.sun = k; w.fx.hour = mix(.985, 1.34, k) % 1 }
      if (from && on && k > .97) { from = false; w.say('En ny dag. Klockan är 06.10.', 'Solstegen'); w.win() }
    },
    status: () => from ? 'Bär upp solen till översta steget' : 'Börja nere i vattnet vid trappan',
  }
}
const SEASONS = [['Vår', 0xffc4de], ['Sommar', 0x9be070], ['Höst', 0xff9a3c], ['Vinter', 0xffffff]]
function arstider(w) {
  let n = 0, side = 0, t = 0
  const leaves = row(40, i => ({ k: 'petal', x: -48 + w.rnd() * 38, y: w.rnd() * 6, z: -90 + w.rnd() * 26, c: SEASONS[0][1], s: 1, on: .35, p: i * 1.7 }))
  return {
    things: leaves,
    tick(dt, p) {
      t += dt
      for (const q of leaves) { q.y -= dt * .55; if (q.y < .02) q.y = 6; q.ry = t + q.p; q.rx = sin(t + q.p) * 1.2; q.x += sin(t * .8 + q.p) * dt * .3; q.c = SEASONS[n % 4][1] }
      w.fx.winter = n % 4 === 3 ? 1 : 0
      const end = p.pool !== 'vinter' ? 0 : p.x < -39.5 ? -1 : p.x > -18.5 ? 1 : 0
      if (end && end !== side) { if (side) { n++; w.note(n * 2); w.say(`${SEASONS[n % 4][0]}. Klockan är 06.10.`, 'Vinterträdgården'); if (n === 4) w.win() } side = end }
    },
    status: () => `${SEASONS[n % 4][0]} · ${n % 4} av 4 längder`,
  }
}
export const POSTS = [[-73.6, -19.6], [-64.6, -17.4], [-79.8, -18.2], [-71.2, -10.6], [-55.4, -20.8], [-63.6, -4]]
function kurra(w) {
  let i = 1, a = 0, n = 0, wait = 0
  const duck = { k: 'duck', x: 0, y: 0, z: 0, c: 0xffd23a, s: 3.4, on: .25 }
  return {
    things: [duck],
    tick(dt, p) {
      const [x, z] = POSTS[i], to = atan2(z - p.z, x - p.x), off = wrap(to - a); a += clamp(off, -1.5 * dt, 1.5 * dt)
      duck.x = x + cos(a) * 1.35; duck.z = z + sin(a) * 1.35; duck.y = -.06; duck.ry = -a + PI / 2; wait = max(0, wait - dt)
      if (!wait && near(p, duck.x, duck.z, 1.15)) { n++; w.sound('quack'); wait = 1; if (n === 5) { w.say('Ankan ger upp. Hon har räknat till hundra hela tiden.', 'Pelarsalen'); w.win(); n = 0 } let far = 0; POSTS.forEach(([u, v], k) => { const d = hypot(u - p.x, v - p.z); if (d > far && k !== i) { far = d; i = k } }) }
    },
    status: () => `${n} av 5 · Hon smiter runt pelaren. Spring`,
  }
}
export const NICHES = [-82, -75.5, -69, -62.5]
function lutning(w) {
  const been = new Set(), things = NICHES.map(x => ({ k: 'orb', x, y: 2.2, z: 18.9, c: VIOLET, s: .2, on: .9 }))
  return {
    things,
    tick(dt, p) { w.fx.roll = been.size * PI / 2; NICHES.forEach((x, i) => { if (!been.has(i) && abs(p.x - x) < 1.6 && p.z > 15.4) { been.add(i); things[i].on = .1; w.note(been.size * 2); if (been.size === 4) { w.say('Rakt igen. Eller så har du vant dig.', 'Snedseglet'); w.win() } else w.say(['Rummet lutar lite.', 'Nu är taket golv.', 'En vägg kvar.'][been.size - 1], 'Snedseglet') } }) },
    status: () => `${been.size} av 4 nischer`,
  }
}
function grodor(w) {
  const SEAT = [[55.2, -56], [55.2, -51.5], [60, -48.7], [69, -48.7], [73.8, -52], [73.8, -57.5], [66, -60.1], [58.5, -60.1], [76, -47]], frogs = row(5, i => ({ k: 'frog', at: i, x: SEAT[i][0], y: 0, z: SEAT[i][1], c: 0x58b84a, s: 1.5, on: .2, ry: 0, hop: 0 }))
  let n = 0
  return {
    things: frogs,
    tick(dt, p) {
      for (const q of frogs) {
        if (q.off) continue
        q.hop = max(0, q.hop - dt * 1.6)
        if (q.hop > 0) { const k = 1 - q.hop; q.x = mix(q.x0, SEAT[q.at][0], k); q.z = mix(q.z0, SEAT[q.at][1], k); q.y = sin(k * PI) * 1.4; continue }
        q.y = 0; q.ry = atan2(p.x - q.x, p.z - q.z)
        const d = hypot(p.x - q.x, p.z - q.z)
        if (d < 1.25) { q.off = true; n++; w.sound('croak'); if (n === 5) { w.say('Alla fem på handen. De kväker i dur.', 'Gröna salen'); w.win() } } else if (d < 4 && p.speed > 2.3) { const free = SEAT.map((_, i) => i).filter(i => !frogs.some(f => !f.off && f.at === i) && hypot(SEAT[i][0] - p.x, SEAT[i][1] - p.z) > 4.5); if (free.length) { q.x0 = q.x; q.z0 = q.z; q.at = free[floor(w.rnd() * free.length)]; q.hop = 1; w.sound('croak') } }
      }
    },
    status: () => `${n} av 5 · Smyg: håll C`,
  }
}
function bubblor(w) {
  let n = 0, t = 0
  const spot = b => { do { b.x = 57 + w.rnd() * 27; b.z = -89 + w.rnd() * 18 } while (poolAt(b.x, b.z)?.id !== 'aero'); b.y = .5 + w.rnd() * .9; b.p = w.rnd() * 9 }
  const things = row(18, i => { const b = { k: 'bubble', c: [0x9be8ff, 0xc8ffb0, 0xffd0f0][i % 3], s: .75, on: .5 }; spot(b); return b })
  return {
    things,
    tick(dt, p) {
      beat += dt
      if (n) { t += dt; if (t > 45) { w.say(`${n} bubblor. Försök igen, sa datorn.`, 'Aerobadet'); n = t = 0 } }
      for (const b of things) { b.y += sin(beat * .9 + b.p) * dt * .12; if (hypot(b.x - p.ex, b.z - p.ez) < 1.1 && abs(b.y - p.ey) < 1.5) { spot(b); n++; w.note(n % 8); if (n === 20) { w.say('Operationen är slutförd.', 'Aerobadet'); w.win(); n = t = 0; break } } }
    },
    status: () => n ? `${n} av 20 · ${Math.ceil(45 - t)} s` : 'Spräck 20 bubblor på 45 sekunder',
  }
}
export const COIL = (SPIRAL.y1 - SPIRAL.y0) / SPIRAL.turn * PI * 2
function trappan(w) {
  let loops = 0
  return {
    things: [],
    tick(dt, p) {
      if (p.y > 5.3 || !near(p, SPIRAL.x, SPIRAL.z, SPIRAL.r1 + .2)) { if (p.y > 5.3 && loops) { loops = 0; w.say('Så där. Den som backar kommer fram.', 'Spiralen'); w.win() } else if (p.y < 1) loops = 0; return }
      if (w.done || loops < 0 || p.y < SPIRAL.y0 + COIL + .12 || p.y > 5.3) return
      // (one whole turn down: the stair looks the same there)
      if (p.f >= 0 && p.speed > .1) { w.lift(-COIL); loops++; if (loops === 2) w.say('Den här trappan tar inte emot folk som ser vart de går.', 'Spiralen') } else if (!loops) loops = 1
    },
    status: () => loops > 1 ? `Varv ${loops} · Den som backar kommer fram` : 'Gå upp till Lanternan',
  }
}
function fyren(w) {
  const lamp = { k: 'star', x: 104, y: 12.5, z: -29, c: 0xfff0b0, s: 9, on: 0 }, here = { k: 'orb', x: 73.2, y: 7.4, z: -26.6, c: GOLD, s: .22, on: .1 }
  let want = 0, sent = 0, gap = 1, phase = 'show', mine = 0, idle = 0, n = 0, flash = 0
  const next = () => { want = 2 + floor(w.rnd() * 5); sent = 0; gap = 1.4; phase = 'show'; mine = 0; idle = 0 }
  next()
  return {
    things: [lamp, here], get want() { return want }, get phase() { return phase },
    spots: [{ id: 'blinka', x: 71.4, y: 5.6, z: -29, r: 3.6, label: 'Blinka med lampan', off: () => phase !== 'answer', use() { mine++; idle = 0; flash = .3; w.sound('key') } }],
    tick(dt) {
      w.fx.night = .8; flash = max(0, flash - dt); here.on = flash > 0 ? 1 : .1
      if (phase === 'show') { gap -= dt; lamp.on = gap > 0 && gap < .32 && sent <= want ? 1 : 0; lamp.off = !lamp.on; if (gap <= 0) { gap = .8; if (++sent > want) { phase = 'answer'; lamp.on = 0; lamp.off = true } } } else { idle += dt; if (mine && idle > 1.5) { if (mine === want) { n++; if (n === 3) { w.say('Någon i Borgå blinkar tillbaka: god morgon.', 'Du'); w.win(); n = 0 } else w.sound('buy') } else w.say(`Det var ${want}. Inte ${mine}.`, 'Du'); next() } }
    },
    status: () => `${n} av 3 · ${phase === 'show' ? 'Räkna blinkningarna i mörkret utanför' : `Svara med lika många${mine ? `: ${mine}` : ''}`}`,
  }
}
export const CHOIR = [[73, 8.2, -7], [61, 8.4, 0], [70, 10.2, 4], [66, 9.6, 14], [78, 9.4, 15]]
function koren(w) {
  const pitch = shuffled([0, 2, 4, 5, 7], w.rnd), things = CHOIR.flatMap(([x, y, z]) => [{ k: 'orb', x, y: y + .2, z, c: VIOLET, s: .75, on: .1 }, { k: 'hoop', x, y: -.08, z, c: VIOLET, s: 1.6, on: .3, flat: true }])
  const order = [...pitch].sort((a, b) => a - b)
  let lit = 0, inside = -1, t = 0, won = false
  return {
    things, pitch,
    tick(dt, p) {
      t += dt
      const i = p.pool === 'manet' ? CHOIR.findIndex(([x, , z]) => near(p, x, z, 1.9)) : -1
      if (i !== inside) { inside = i; if (i >= 0 && !won) { w.sound('hum', pitch[i]); const k = order.indexOf(pitch[i]); if (k === lit) { lit++; if (lit === 5) { won = true; w.sound('choir'); w.say('Så ja. Hela hallen håller tonen.', 'Manetkören'); w.win() } } else if (k > lit) lit = 0 } }
      CHOIR.forEach((_, k) => { const on = won ? .7 + .3 * sin(t * 2 + k) : order.indexOf(pitch[k]) < lit ? 1 : k === i ? .7 : .1; things[k * 2].on = on; things[k * 2 + 1].on = .25 + on * .7 })
    },
    status: () => won ? 'De sjunger' : `${lit} av 5 · Simma in under dem, från den mörkaste rösten till den ljusaste`,
  }
}
// where the longer rides go: through the hall, the dome, the forest and the bright future, and home
const TOUR = [[20, 8, -46], [-30, 9, -40], [-69, 7, -45], [-105, 6.5, -78], [-30, 6, -78], [70, 6.5, -81]]
export function rideLine(n) {
  const line = SLIDE_LINE.map(p => [...p])
  if (n < 2) return line
  const cut = floor(line.length * .55), out = line.slice(0, cut), stops = TOUR.slice(0, [0, 0, 1, 2, 4, 6][min(5, n)]), P = [out.at(-1), ...stops, [66, 9, 14], [65.2, .3, 9.6]]
  for (let i = 0; i + 1 < P.length; i++) { const a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(P.length - 1, i + 2)], m = max(8, Math.ceil(hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]))); for (let k = 1; k <= m; k++) { const t = k / m; out.push([0, 1, 2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))) } }
  for (const p of out) p[1] = max(.25, p[1])
  return out
}
function aket(w) {
  let n = 0
  const go = () => { n++; w.sound('slide'); w.ride(rideLine(n), () => { w.sound('splash'); if (n < 5) { w.say(['En gång till.', 'Den kändes längre.', 'Gick den inte genom Kupolen?', 'Den sista. Sen är det sista.'][n - 1], 'Du'); w.warp({ x: 85.6, y: 7.6, z: 6.7, yaw: PI / 2 }) } else { n = 0; w.say('Det där var inte på kartan.', 'Du'); w.warp({ x: 65.2, y: 0, z: 9.6, yaw: 0, wet: true }); w.win() } }) }
  return { things: [], takes: s => s.kind === 'slide' && (go(), true), status: () => `Rutschkanan: ${n} av 5 åk`, get n() { return n } }
}
const FLAMES = [[-48.4, 2.4], [-31.4, 6.4], [-31.2, 18.6], [-40.4, 19.2], [-48.4, 18.8]]
function lyktor(w) {
  let on = row(5, () => true)
  const press = i => { for (const k of [i, (i + 1) % 5, (i + 4) % 5]) on[k] = !on[k] }
  do { on.fill(true); for (let i = 0; i < 5; i++) if (w.rnd() < .5) press(i) } while (on.every(Boolean))
  const things = FLAMES.map(([x, z]) => ({ k: 'orb', x, y: 1.25, z, c: 0xff9a3c, s: .28, on: 0 }))
  const show = () => things.forEach((t, i) => { t.on = on[i] ? 1 : .05; t.c = on[i] ? 0xff9a3c : 0x3a2a22 })
  show()
  return {
    things, lit: () => on,
    spots: FLAMES.map(([x, z], i) => ({ id: `lykta${i}`, x, y: 0, z, r: 1.7, label: 'Rör vid lyktan', use() { press(i); w.note(i); show(); if (on.every(Boolean)) { w.say('Alla fem. Servrarna i väggen drar en suck av lättnad.', 'Värmegrottan'); w.win() } } })),
    status: () => `${on.filter(Boolean).length} av 5 lyktor brinner · Varje lykta ändrar sina grannar`,
  }
}
function valen(w) {
  let t = 0, a = 0
  const whale = { k: 'whale', x: -18, y: -1.1, z: 12, c: 0x1f4f86, s: 1, on: .25, ry: 0, off: true }
  return {
    things: [whale],
    tick(dt, p) {
      const wet = p.pool === 'kalla' && p.under
      if (wet) { if (!t) w.sound('whale'); const was = t; t += dt; if (floor(t / 6) > floor(was / 6)) w.sound('whale') } else { if (t > 3) w.say('Den väntar till nästa andetag.', 'Blå källan'); t = 0 }
      a += dt * .42; whale.off = t < 1.5; whale.x = -18 + cos(a) * 5; whale.z = 12.6 + sin(a) * 4.6; whale.ry = -a + PI; whale.y = -1.15 + sin(a * 2) * .12
      if (t > 20) { w.say('Den hade tid. Det har den alltid.', 'Blå källan'); w.win(); t = 0 }
    },
    status: () => t ? `Håll andan: ${Math.ceil(20 - t)} s` : 'Dyk (C) och stanna under i 20 sekunder',
  }
}
function litet(w) {
  let from = 1, side = null, size = 1, n = 0
  const door = { k: 'door', x: 2.75, y: 2, z: 26.8, c: 0xf28a3c, s: .3, on: .3, ry: PI }, kids = [[-2.4, 23.35], [3.4, 23.3], [8.8, 24.6]].map(([x, z], i) => ({ k: 'duck', x, y: 2, z, c: 0xffd23a, s: .32, on: .3, ry: i }))
  return {
    things: [door, ...kids], get size() { return size },
    spots: [{ id: 'dorr', x: 2.75, y: 2, z: 26.3, r: 1.3, label: 'Knacka på den lilla dörren', off: () => size > .45, use() { if (n < 3) w.say('Är alla ungarna med?', 'Bakom dörren'); else { w.say('Kom in. Vi har väntat med frukosten.', 'Bakom dörren'); w.win(); n = 0; for (const k of kids) k.off = false } } }],
    tick(dt, p) {
      const on = p.z > 19 && p.z < 23.05 ? p.x < .4 ? 'v' : p.x > 5.1 ? 'h' : null : null
      if (on !== side) { from = size; side = on; if (on) this.low = p.y < 1 }
      if (on) { const k = clamp(p.y / 2, 0, 1), up = this.low ? k : 1 - k, to = on === 'v' && this.low ? .16 : 1; size = mix(from, to, up) } else if (p.y < .1 && p.z < 18) size = min(1, size + dt * .5)
      w.fx.eye = size
      for (const q of kids) if (!q.off && size < .45 && p.y > 1.4 && near(p, q.x, q.z, .85)) { q.off = true; n++; w.sound('quack') }
    },
    status: () => size < .45 ? `${n} av 3 ankungar · Sen: den lilla dörren` : 'Gå upp för den vänstra trappan',
  }
}
function neon(w) {
  const at = [-1, 1].flatMap(e => [8, 12, 16, 20].map(z => ({ x: 20 + e * 3.7, z, px: 20 + e * 6.35 }))), things = at.map(q => ({ k: 'tube', x: q.px, y: .2, z: q.z, c: 0x68e0ff, s: 1, on: .08 }))
  let k = 0, t = 0, n = 0
  const next = () => { const c = at.map((_, i) => i).filter(i => i !== k && hypot(at[i].x - at[k].x, at[i].z - at[k].z) < 9.5); k = c[floor(w.rnd() * c.length)]; t = 5 - n * .12 }
  return {
    things, get at() { return at[k] },
    tick(dt, p) {
      if (n && (t -= dt) < 0) { n = 0; w.say('Mörkt. Från början.', 'Rosa porten') }
      if (p.pool === 'neon' && near(p, at[k].x, at[k].z, 1.5)) { n++; w.note(n % 8); if (n === 10) { w.say('Stammisarna applåderar. Det finns inga stammisar.', 'Rosa porten'); w.win(); n = 0 } next() }
      things.forEach((q, i) => { q.on = i === k ? 1 : .08; q.c = n % 2 ? PINK : 0x68e0ff })
    },
    status: () => n ? `${n} av 10 · ${max(0, t).toFixed(1).replace('.', ',')} s` : 'Simma till pelaren som lyser',
  }
}
function stirra(w) {
  let t = 0, after = 0
  const dot = { k: 'orb', x: 20, y: 1.5, z: 27.2, c: 0x111111, s: .07, on: 0 }
  return {
    things: [dot],
    tick(dt, p) {
      if (after > 0) { after -= dt; w.fx.after = clamp(after / 6, 0, 1); return }
      t = p.room === 'rosa' && gaze(p, dot.x, dot.y, dot.z) > .986 ? t + dt : max(0, t - dt * 2)
      if (t > 14) { t = 0; after = 22; w.say('Titta bort nu.', 'Rosa rummet'); w.win() }
    },
    status: () => after > 0 ? 'Titta på något vitt' : `Titta på den svarta pricken och ingenting annat${t > .5 ? ` · ${Math.ceil(14 - t)} s` : ''}`,
  }
}
export const WRONG = { x: -107.5, z: -36 }
function karta(w) {
  const things = [[-113.3, -61.94, 0], [-121.94, -47.5, PI / 2], [-87.26, -53.3, -PI / 2], [-113.3, -27.26, PI]].map(([x, z, ry]) => ({ k: 'map', x, y: 1.75, z, c: 0xffffff, s: 1, on: .4, ry }))
  let away = true
  // (back in the maze one stands on the spot still: it is there again once one has left it)
  return { things, tick(dt, p) { if (!near(p, WRONG.x, WRONG.z, 2.2)) away = true; else if (away && near(p, WRONG.x, WRONG.z, 1.3)) { away = false; w.say('Kartan hade rätt.', 'Du'); w.void(); w.win() } }, status: () => 'Kartorna säger att du är någon annanstans. Gå dit' }
}
export const HATCH = { x: -102.5, y: -1.72, z: -84.6 }
function sjon(w) {
  let t = 0, told = 0
  const door = { k: 'hatch', ...HATCH, c: 0xfff3c0, s: 1, on: 0 }
  return {
    things: [door], get open() { return t % 9 < 4.5 },
    tick(dt, p) {
      const was = t; t += dt; told = max(0, told - dt)
      if (floor(t / 4.5) > floor(was / 4.5) && p.pool === 'sjo') w.sound(t % 9 < 4.5 ? 'sighOut' : 'sighIn')
      const k = clamp(sin(t / 9 * PI * 2) * 2, 0, 1); door.on = .05 + k; door.rx = -k * 1.9
      w.fx.breath = p.pool === 'sjo' ? sin(t / 9 * PI * 2) * .05 : 0
      if (p.under && near(p, HATCH.x, HATCH.z, 1.3)) { if (k > .4) { w.sound('golden'); w.warp({ x: -41, y: UP, z: -18, yaw: 0, wet: true }); w.say('Dagsljus. Du kom upp ur en annan sjö.', 'Du'); w.win() } else if (!told) { told = 4; w.say('Luckan är stängd så länge sjön andas in.', 'Du') } }
    },
    status: () => t % 9 < 4.5 ? 'Sjön andas ut: luckan på botten är öppen' : 'Sjön andas in: luckan är stängd',
  }
}
export const PRINTS = row(14, i => ({ x: -98.75 + (i % 2 ? .42 : -.42), z: 3 - i * 1.95 }))
function fotspar(w) {
  let n = 0, t = 0
  const things = PRINTS.map((q, i) => ({ k: 'foot', x: q.x, y: -.09, z: q.z, c: GOLD, s: i % 2 ? 1 : -1, on: 0 }))
  return {
    things,
    tick(dt, p) {
      if (n && (t += dt) > 2.2) { n = t = 0; w.say('Spåren torkade.', 'Fotgången') }
      if (n < 14 && near(p, PRINTS[n].x, PRINTS[n].z, .5)) { n++; t = 0; w.note(n % 8); if (n === 14) { w.say('Den som gick här före dig hade precis dina fötter.', 'Fotgången'); w.win(); n = 0 } }
      things.forEach((q, i) => { q.on = i === n ? 1 : i < n ? 0 : max(0, .5 - (i - n) * .18); q.off = q.on <= 0 })
    },
    status: () => `${n} av 14 fotspår · Börja vid det som lyser och tappa inte takten`,
  }
}
export const HOOPS = row(8, i => ({ x: 4 + i * 5.4, z: -87.3 + [0, .8, -.6, .5, -.8, .7, -.3, 0][i] }))
function kanalen(w) {
  let air = 14, on = false, got = new Set(), said = 0
  const things = HOOPS.map(q => ({ k: 'hoop', x: q.x, y: -.72, z: q.z, c: BLUE, s: .8, on: .7, ry: PI / 2 }))
  return {
    things,
    tick(dt, p) {
      said = max(0, said - dt)
      if (!on) { if (p.pool === 'kanal' && p.under && p.x < 3.4) { on = true; air = 14; got = new Set() } } else {
        air -= dt
        HOOPS.forEach((q, i) => { if (!got.has(i) && abs(p.x - q.x) < .6 && abs(p.z - q.z) < 1) { got.add(i); air = min(14, air + 3.5); w.note(got.size) } })
        if (p.x > 44) { on = false; if (got.size >= 6) { w.say('En hel kanal i ett andetag.', 'Långa kanalen'); w.win() } else w.say(`Framme, men bara ${got.size} ringar.`, 'Långa kanalen') } else if (!p.under || air <= 0) { on = false; if (!said) w.say('Luft! Börja om vid första ringen.', 'Långa kanalen'); said = 3 }
      }
      things.forEach((q, i) => { q.on = on && got.has(i) ? .05 : .7 })
    },
    status: () => on ? `${got.size} ringar · luft ${Math.ceil(air)} s` : 'Dyk före första ringen. Hela vägen under vattnet, minst sex ringar',
  }
}
function strommen(w) {
  let a = null, gone = 0, told = 0
  return {
    things: [],
    tick(dt, p) {
      told = max(0, told - dt)
      if (p.pool !== 'strom') { a = null; gone = 0; w.fx.drift = 1; return }
      const b = atan2(p.z + 51.2, p.x - 96.6), busy = p.f || p.s || p.jump || p.crouch
      if (busy) { if (gone > .8 && !told) { w.say('Du styrde. Det var därför du kom fram till samma ställe.', 'Strömmen'); told = 5 } gone = 0; a = b; w.fx.drift = 1; return }
      if (a !== null) gone += max(0, wrap(b - a)); a = b; w.fx.drift = 1 + min(1.8, gone * .9)
      if (gone > PI * 2) { gone = 0; a = null; w.say('Hit kommer man bara om man inte försöker.', 'Strömmen'); w.fx.drift = 1; w.warp({ x: 56.7, y: 5.6, z: -29, yaw: -PI / 2, wet: true }); w.win() }
    },
    status: () => gone > .1 ? `Gör ingenting · ${Math.round(gone / PI / 2 * 100)} %` : 'Lägg dig i strömmen, släpp allt och gör ingenting',
  }
}
const TORCH = [[76.6, -38], [110.6, -37.6], [97.4, -18.6], [76.4, -18.6], [96.6, -30.4]], BOATS = [[85, -33], [90.5, -30], [84.5, -24], [89.5, -25], [101.8, -28.2], [105, -25.6]]
function flytljus(w) {
  let fire = 0, up = 0
  const things = BOATS.map(([x, z]) => ({ k: 'lantern', x, y: -.1, z, c: 0x8a7a80, s: 1, on: .05, lit: false })), flame = { k: 'orb', x: 0, y: 0, z: 0, c: 0xffa040, s: .06, on: 1, off: true }
  return {
    things: [...things, flame],
    spots: TORCH.map(([x, z], i) => ({ id: `eld${i}`, x, y: 0, z, r: 1.7, label: 'Ta eld', off: () => fire > 12, use() { fire = 16; w.sound('flame') } })),
    tick(dt, p) {
      if (fire > 0) { fire -= dt; if (p.under) { fire = 0; w.say('Slocknad. Håll dig över ytan.', 'Du') } else if (fire <= 0) w.say('Lågan dog. Ta ny eld.', 'Du') }
      flame.off = fire <= 0; flame.x = p.ex + p.dx * .7 + p.dz * -.28; flame.y = p.ey - .22; flame.z = p.ez + p.dz * .7 + p.dx * .28; flame.s = .03 + fire * .002
      if (fire > 0) for (const b of things) if (!b.lit && near(p, b.x, b.z, 1.7)) { b.lit = true; b.on = 1; b.c = 0xffa85a; w.note(things.filter(q => q.lit).length) }
      if (things.every(b => b.lit)) { if (!up) { w.say('Sex ljus. De går hem nu.', 'Skymningsbadet'); w.win() } up += dt; for (const b of things) b.y = min(3.6, -.1 + max(0, up - 1) * .4) }
    },
    status: () => up ? 'De stiger' : `${things.filter(b => b.lit).length} av 6 ljus · ${fire > 0 ? `lågan räcker ${Math.ceil(fire)} s` : 'Ta eld vid en av lyktorna'}`,
  }
}
export const COLD = [['is3', 46, 8.6, 'Kall'], ['is2', 34.4, 8.4, 'Kallare'], ['is1', 40.5, 17.6, 'Kallast']]
function kallt(w) {
  let n = 0, t = 0
  const things = COLD.map(([, x, z]) => ({ k: 'hoop', x, y: -.05, z, c: 0xc8f0ff, s: 1.4, on: .2, flat: true }))
  return {
    things,
    tick(dt, p) {
      if (n && (t += dt) > 25) { n = t = 0; w.say('Du hann bli varm. Börja om.', 'Kallkällan') }
      w.fx.frost = n ? n * .3 : 0
      if (p.pool === COLD[n][0] && p.wade > .4) { w.say(`${COLD[n][3]}.`, 'Kallkällan'); w.note(5 - n); if (++n === 3) { w.say('Nu känner du ingenting. Det är meningen.', 'Kallkällan'); w.win(); n = t = 0; w.fx.frost = 0 } }
      things.forEach((q, i) => { q.on = i === n ? 1 : .15 })
    },
    status: () => n ? `${n} av 3 · ${Math.ceil(25 - t)} s` : 'Doppa dig i alla tre på 25 sekunder. Börja i den som lyser',
  }
}

const G = (id, room, name, how, make, far = false) => ({ id, room, name, how, make, far })
export const GAMES = [
  G('kapp', 'hall', 'Kapplöpningen', 'Slå dig själv på femtio meter.', kapp),
  G('hittegods', 'aula', 'Hittegods', 'Leta upp det som saknas och lämna det i receptionen.', hittegods, true),
  G('kafe', 'aula', 'Kafé Kallsupen', 'Ät dig igenom menyn. Allt är redan beställt.', kafe),
  G('gang', 'gang', 'Spring inte', 'Gå lugnt genom korridoren. Eller inte.', gang),
  G('knack', 'dOmk', 'Knackningen', 'Något knackar i ett skåp. Tätare ju närmare du är.', knack),
  G('memory', 'hOmk', 'Skåpmemory', 'Hitta skåpen som låter lika.', memory),
  G('orgel', 'dDusch', 'Duschorgeln', 'Lyssna på duscharna och spela efter.', orgel),
  G('lagom', 'hDusch', 'Lagom', 'Stanna vattnet på 37 grader, tre gånger i rad.', lagom),
  G('bastu', 'dBastu', 'Bastun undrar', 'Kasta bad och svara på det den frågar.', bastu),
  G('still', 'hBastu', 'Sist kvar', 'Sitt på laven och rör inte ens på huvudet.', still),
  G('flytt', 'dAnga', 'Vem flyttade sig?', 'Fem ankor i ångan. En av dem står inte still.', flytt),
  G('andas', 'hAnga', 'Andas med rummet', 'Håll mellanslag när ångan andas in, släpp när den andas ut.', andas),
  G('stjarnor', 'dom', 'Stjärnbilden', 'Ligg i vattnet och följ stjärnorna med blicken.', stjarnor),
  G('solen', 'trapp', 'Bär upp solen', 'Solen följer med dig uppför trappan.', solen),
  G('arstider', 'vinter', 'Fyra årstider', 'Varje längd är en årstid.', arstider),
  G('kurra', 'kolonnad', 'Kurragömma', 'En stor anka gömmer sig bakom pelarna.', kurra),
  G('lutning', 'lutande', 'Snett', 'Besök alla fyra nischerna.', lutning),
  G('grodor', 'gron', 'Grodorna', 'Fånga fem grodor. De hör snabba steg.', grodor),
  G('bubblor', 'aero', 'Såpbubblor', 'Spräck dem innan tiden är ute.', bubblor),
  G('trappan', 'spiral', 'Trappan utan slut', 'Gå upp till Lanternan, om du kan.', trappan, true),
  G('fyren', 'lykta', 'Fyren', 'Någon i Borgå blinkar åt dig. Blinka tillbaka lika många gånger.', fyren),
  G('koren', 'manet', 'Manetkören', 'Maneterna sjunger när du simmar under dem.', koren),
  G('aket', 'manet', 'Det perfekta åket', 'Åk rutschkanan fem gånger.', aket),
  G('lyktor', 'grotta', 'De fem lyktorna', 'Få alla att brinna samtidigt.', lyktor),
  G('valen', 'blakalla', 'Håll andan', 'Under ytan finns någon som inte har bråttom.', valen),
  G('litet', 'vita', 'Den lilla dörren', 'En av trapporna gör dig mindre.', litet),
  G('neon', 'neon', 'Ljusjakten', 'Hinn fram till pelaren innan den slocknar.', neon),
  G('stirra', 'rosa', 'Efterbilden', 'Stirra på pricken.', stirra),
  G('karta', 'labyrint', 'Fel karta', '”Du är här” sitter på fel ställe. Lita på det.', karta),
  G('sjon', 'djungel', 'Sjön andas', 'Det finns en lucka på botten, med ljus bakom.', sjon),
  G('fotspar', 'fot', 'Någons fotspår', 'Kliv i spåren innan de torkar.', fotspar),
  G('kanalen', 'kanal', 'Ett andetag', 'Simma hela kanalen under vattnet.', kanalen),
  G('strommen', 'strom', 'Följ strömmen', 'Det enda sättet är att inte göra någonting.', strommen),
  G('flytljus', 'skymning', 'Sex ljus', 'Bär eld till ljusen på vattnet.', flytljus),
  G('kallt', 'is', 'Kall, kallare, kallast', 'Tre dopp i rätt ordning.', kallt),
]
export const gameOf = id => GAMES.find(g => g.id === id)
export { gaze, clamp, near, wrap, MAZE }

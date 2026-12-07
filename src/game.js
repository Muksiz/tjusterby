// Pure game rules: no DOM here, so the economy can be simulated (see sim.js).

export const BUILD = [
  { id: 'traktor', n: 'Traktor', d: 'Pressar hö åt dig', cost: 15, rate: 0.5, ang: 0 },
  { id: 'lastbil', n: 'Lastbil', d: 'Kör Sköldvik–Borgå på E18', cost: 110, rate: 4, ang: 1.5, req: 'p_lastbil' },
  { id: 'buss', n: 'Buss', d: 'Tjusterby–Borgå', cost: 900, rate: 24, ang: 0.5, req: 'p_buss' },
  { id: 'dc', n: 'Datacenter', d: 'Servrar i granskogen', cost: 7000, rate: 210, ang: 7, req: 'p_dc' },
  { id: 'tag', n: 'Tåg', d: 'Östbanan till Helsingfors', cost: 60000, rate: 1100, ang: 4, req: 'p_ostbanan' },
]
const B = Object.fromEntries(BUILD.map(b => [b.id, b]))

// fx: mul = income multiplier per building, click = click multiplier, ang = anger change
export const PROJECTS = [
  { id: 'p_press', n: 'Hydraulisk höpress', d: 'Dubbelt så mycket per klick', m: 40, when: S => S.clicks >= 12, fx: { click: 2 } },
  { id: 'p_lastbil', n: 'Åkeri i Kullo', d: 'Låser upp lastbilar', m: 90, when: S => S.earned >= 50 },
  { id: 'p_turbo', n: 'Turbotraktorer', d: 'Traktorer ger dubbelt', m: 450, when: S => S.own.traktor >= 5, fx: { mul: ['traktor', 2] } },
  { id: 'p_buss', n: 'Busstillstånd', d: 'Låser upp bussar', m: 500, i: 2, when: S => S.own.lastbil >= 2 },
  { id: 'p_kuvert', n: 'Tjockare kuvert', d: 'Varje kuvert ger 2 inflytande', m: 1200, when: S => S.kuvert >= 3, fx: { kuvert: 2 } },
  { id: 'p_diesel', n: 'Billig diesel från Sköldvik', d: 'Lastbilar ger dubbelt', m: 2200, when: S => S.own.lastbil >= 5, fx: { mul: ['lastbil', 2] } },
  { id: 'p_hockey', n: 'Sponsra hockeylaget', d: 'Ilskan sjunker med 25', m: 2500, when: S => S.ang >= 25, fx: { ang: -25 } },
  { id: 'p_dc', n: 'Bygglov för datacenter', d: 'Låser upp datacenter', m: 4000, i: 5, when: S => S.own.buss >= 2 },
  { id: 'p_kaffe', n: 'Gratis kaffe på bussen', d: 'Bussar ger dubbelt, ilskan −10', m: 9000, when: S => S.own.buss >= 4, fx: { mul: ['buss', 2], ang: -10 } },
  { id: 'p_klickai', n: 'Klick-AI', d: 'Varje klick ger också 3 % av €/s', m: 14000, when: S => S.own.dc >= 1, fx: { ai: 0.03 } },
  { id: 'p_varme', n: 'Spillvärme till simhallen', d: 'Datacenter ger dubbelt, ilskan −20', m: 45000, when: S => S.own.dc >= 3, fx: { mul: ['dc', 2], ang: -20 } },
  { id: 'p_ostbanan', n: 'Östbanan', d: 'Bygg järnvägen. Låser upp tåg', m: 70000, i: 12, when: S => S.own.dc >= 2, fx: { ang: 15 } },
  { id: 'p_station', n: 'Tjusterby C', d: 'Egen station. Tåg ger dubbelt, ilskan −15', m: 180000, when: S => S.own.tag >= 2, fx: { mul: ['tag', 2], ang: -15 } },
  { id: 'p_flyg', n: 'Helsingfors-Tjusterby flygplats', d: 'Bygg flygplatsen och vinn', m: 600000, i: 25, when: S => !!S.done.p_ostbanan, win: true },
]

export const POLITICIANS = ['Bengt Brännvinsson', 'Pirjo Pykälä', 'Ulf Ulfsson', 'Rauno Rahakas', 'Greta Grönkvist']

export const fresh = () => ({
  money: 0, earned: 0, clicks: 0, infl: 0, ang: 0, kuvert: 0, fest: 0, golden: 0, t: 0, won: false,
  own: Object.fromEntries(BUILD.map(b => [b.id, 0])), done: {},
})

export const buildCost = (S, id) => Math.ceil(B[id].cost * 1.15 ** S.own[id])
export const kuvertCost = S => Math.ceil(40 * 1.26 ** S.kuvert)
export const festCost = S => Math.ceil(30 * 1.45 ** S.fest)
export const unlocked = (S, id) => !B[id].req || !!S.done[B[id].req]

function mulFor(S, id) {
  let m = 1
  for (const p of PROJECTS) if (S.done[p.id] && p.fx?.mul?.[0] === id) m *= p.fx.mul[1]
  return m
}
export const angerFactor = S => 1 - S.ang / 200
export const unitRate = (S, id) => B[id].rate * mulFor(S, id)
export const rate = S => BUILD.reduce((a, b) => a + S.own[b.id] * unitRate(S, b.id), 0) * angerFactor(S)
export function clickValue(S) {
  let v = S.done.p_press ? 2 : 1
  if (S.done.p_klickai) v += rate(S) * 0.03
  return v
}

const earn = (S, v) => { S.money += v; S.earned += v }

export function tick(S, dt) {
  earn(S, rate(S) * dt)
  S.ang = Math.max(0, S.ang - 0.05 * dt)
  S.t += dt
}
export function click(S) { const v = clickValue(S); S.clicks++; earn(S, v); return v }
// golden bales show up on the 3D map now and then: about 25 seconds of income
export const bonusValue = S => Math.max(40, Math.round(rate(S) * 25 + clickValue(S) * 15))
export function bonus(S) { const v = bonusValue(S); S.golden = (S.golden || 0) + 1; earn(S, v); return v }
export function buy(S, id) {
  const c = buildCost(S, id)
  if (!unlocked(S, id) || S.money < c) return false
  S.money -= c; S.own[id]++; S.ang = Math.min(100, S.ang + B[id].ang)
  return true
}
export const canProject = (S, p) => !S.done[p.id] && S.money >= p.m && S.infl >= (p.i || 0)
export function project(S, id) {
  const p = PROJECTS.find(p => p.id === id)
  if (!canProject(S, p)) return false
  S.money -= p.m; S.infl -= p.i || 0; S.done[id] = true
  if (p.fx?.ang) S.ang = Math.max(0, Math.min(100, S.ang + p.fx.ang))
  if (p.win) S.won = true
  return true
}
export function bribe(S) {
  const c = kuvertCost(S)
  if (S.money < c) return 0
  S.money -= c; S.kuvert++
  const g = S.done.p_kuvert ? 2 : 1
  S.infl += g
  return g
}
export function party(S) {
  const c = festCost(S)
  if (S.money < c || S.ang <= 0) return false
  S.money -= c; S.fest++; S.ang = Math.max(0, S.ang - 20)
  return true
}
export const visibleProjects = S => PROJECTS.filter(p => !S.done[p.id] && p.when(S))

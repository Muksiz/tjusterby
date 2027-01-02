// The council's votes: the big projects (PROJECTS with vote, game.js) and the permits for Googol's data centres each need three
// of five councillors. A motion can always be put to the vote once for nothing; voted down, it takes a revote, which costs, and more
// each time. Each councillor votes by chance, and what the player has given them makes a yes likelier: an envelope to one, a
// dinner for all. Every gift can end up in Borgåbladet, and the third time it does, the player ends up in prison.
// No DOM: the chamber is drawn by voteroom.js. Tested in tests/votes.test.js, and played by scripts/lib/simplayer.js.
import { PROJECTS, rate, stopped, unlocked, visibleProjects } from './game.js'

// rail, dc: how much more or less likely a yes is when the vote is about that (TOPIC). kuvert: how much an envelope
// gives (0: takes none), price: what it costs compared with the others', risk: how easily it is found out
export const COUNCIL = [
  { n: 'Bengt Brännvinsson', t: 'Billig', base: .32, kuvert: 1, price: .7, risk: 1 },
  { n: 'Pirjo Pykälä', t: 'Älskar hummer', base: .28, kuvert: 1, price: 1, risk: 1, dinner: 2.5 },
  { n: 'Ulf Ulfsson', t: 'Tågvän, hatar datacenter', base: .28, kuvert: 1, price: 1, risk: 1, rail: .2, dc: -.18 },
  { n: 'Rauno Rahakas', t: 'Dubbel verkan, dubbel risk', base: .22, kuvert: 2, price: 1.8, risk: 2 },
  { n: 'Greta Grönkvist', t: 'Tar inte emot kuvert', base: .22, kuvert: 0, price: 0, risk: 0, rail: .2, dc: -.1 },
]
export const POLITICIANS = COUNCIL.map(c => c.n)
export const MAJORITY = 3
const TOPIC = { p_ostbanan: 'rail', p_dubbel: 'rail', p_lovisa: 'rail', p_googol: 'dc', dc: 'dc', p_karn: 'dc' }

// LEFT: what is left of the doubt after one envelope, so that each gives less than the one before. MOST, LEAST: nobody is ever
// quite sure. TIRED: how much likelier everybody is to give in for each time they have voted the motion down.
// LEAN: how far a councillor's view of a new motion is from their usual one, at most. KEEP: what they remember of the envelopes
// once a motion has gone through
export const LEFT = .6, MOST = .95, LEAST = .04, TIRED = .04, LEAN = .08, KEEP = .5, DINNER = .08, GOOD_MAX = .2
// RISK: the chance that a gift is found out, told at the vote. JAIL: the exposé that ends in prison
export const RISK = .015, DINNER_RISK = .01, JAIL = 3
// a yes from all five: this much off the project's price, or one data centre more
export const ALL_OFF = .2
// data centres in a permit, and the seconds before the council takes up the next one (S.permitT counts down)
export const LOT = 3, PERMIT_REST = 60

// inf: what each councillor has been given and remembers. good: how pleased they all are, until something has gone through.
// heat: the chance that the gifts since the last vote are found out. motions: those that have been looked at and not gone through yet,
// { lean, lost, gifts, dinner }. passed: the projects that have gone through (2: with all five). permits: data centres left to build, permitT: the wait for another.
// held, last: votes held, and the last one's ayes
export const freshVotes = () => ({ inf: COUNCIL.map(() => 0), good: 0, heat: 0, motions: {}, passed: {}, permits: 0, permitT: 0, held: 0, last: null, exposed: 0, ads: 0, kuvert: 0, dinner: 0 })

const P = id => PROJECTS.find(p => p.id === id)
const fxOf = (S, key) => PROJECTS.filter(p => p.fx?.[key] != null && S.done[p.id]).map(p => p.fx[key])
const sum = a => a.reduce((x, y) => x + y, 0), times = a => a.reduce((x, y) => x * y, 1)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

// does id (a project, or 'dc') wait for the council now?
export const needsVote = (S, id) => id === 'dc' ? !(S.permits > 0) : !!P(id)?.vote && !S.passed[id]
export const canMove = (S, id) => !S.jailed && !S.won && needsVote(S, id) && (id === 'dc' ? unlocked(S, 'dc') && !stopped(S, 'dc') && !(S.permitT > 0) : visibleProjects(S).includes(P(id)))
// the motion as it stands; made the first time it is looked at
export function motion(S, id, rnd = Math.random) {
  return S.motions[id] ??= { lean: COUNCIL.map(() => (rnd() * 2 - 1) * LEAN), lost: 0, gifts: COUNCIL.map(() => 0), dinner: false }
}

// ---------- the odds ----------
export function chance(S, id, i, more = 0) {
  const c = COUNCIL[i], m = motion(S, id), a = clamp(c.base + m.lean[i] + (c[TOPIC[id]] || 0) + S.good + m.lost * TIRED
    + (m.dinner ? DINNER * (c.dinner || 1) : 0) + sum(fxOf(S, 'yes')) + sum(fxOf(S, 'fan').map(([who, v]) => who === i ? v : 0)), LEAST, MOST)
  return Math.min(MOST, 1 - (1 - a) * LEFT ** (S.inf[i] + more))
}
// the chance of a majority, when yes have said so already and these chances are left
export function majority(chances, yes = 0) {
  let at = [1]
  for (const p of chances) at = Array.from({ length: at.length + 1 }, (_, n) => (at[n] || 0) * (1 - p) + (at[n - 1] || 0) * p)
  return sum(at.slice(Math.max(0, MAJORITY - yes)))
}
export const chances = (S, id) => COUNCIL.map((_, i) => chance(S, id, i))
export const odds = (S, id) => majority(chances(S, id))

// ---------- what it costs: some seconds of income, in round figures so that the prices don't flicker ----------
const round = v => { const k = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 1); return Math.ceil(v / k) * k }
const income = (S, seconds, least) => Math.max(least, rate(S) * seconds)
const KUVERT = 5, MIDDAG = 16, REVOTE = 14, AD = 50
export const kuvertCost = (S, id, i) => round(income(S, KUVERT, 20) * COUNCIL[i].price * 1.35 ** motion(S, id).gifts[i])
export const dinnerCost = S => round(income(S, MIDDAG, 80))
// (nothing the first time)
export const voteCost = (S, id) => { const { lost } = motion(S, id); return lost ? round(income(S, REVOTE, 60) * 1.35 ** (lost - 1)) : 0 }
export const adCost = S => round(income(S, AD, 400))

// ---------- gifts ----------
const kuvertGain = (S, i) => COUNCIL[i].kuvert * times(fxOf(S, 'kuvert'))
// how much likelier a yes an envelope makes
export const kuvertWorth = (S, id, i) => chance(S, id, i, kuvertGain(S, i)) - chance(S, id, i)
const warm = (S, v) => { S.heat = Math.min(1, S.heat + v * times(fxOf(S, 'hush'))) }
export const canBribe = (S, id, i) => canMove(S, id) && COUNCIL[i].kuvert > 0 && chance(S, id, i) < MOST && S.money >= kuvertCost(S, id, i)
export function bribe(S, id, i) {
  if (!canBribe(S, id, i)) return false
  S.money -= kuvertCost(S, id, i); S.kuvert++
  S.inf[i] += kuvertGain(S, i); motion(S, id).gifts[i]++
  warm(S, RISK * COUNCIL[i].risk)
  return true
}
// a lobster dinner for all five, once for each motion
export const canDine = (S, id) => canMove(S, id) && !motion(S, id).dinner && S.money >= dinnerCost(S)
export function dine(S, id) {
  if (!canDine(S, id)) return false
  S.money -= dinnerCost(S); S.dinner++
  motion(S, id).dinner = true; warm(S, DINNER_RISK)
  return true
}
// something the whole council likes: everybody a little likelier to say yes, until something has gone through
export const please = (S, v) => { S.good = clamp(S.good + v, 0, GOOD_MAX) }
// n envelopes' worth for each who takes them, which nobody finds out about (under 0: they want nothing to do with the player)
export function favour(S, n) { S.inf = S.inf.map((v, i) => COUNCIL[i].kuvert ? Math.max(0, v + n) : v) }

// ---------- the vote ----------
export const canVote = (S, id) => canMove(S, id) && S.money >= voteCost(S, id)
// the order they vote in: the surest first, so that it is still open as long as it can be. It is set by the odds alone, never
// by how they will vote, so the chance shown between two votes is the true one
export const order = ps => ps.map((_, i) => i).sort((a, b) => Math.abs(ps[b] - .5) - Math.abs(ps[a] - .5))
// Holds it, and all that follows from it, at once: the chamber only shows it afterwards, so a reload changes nothing.
// → { ps, order, votes, yes, passed, all, leaked, jailed, odds }, or null
export function vote(S, id, rnd = Math.random) {
  if (!canVote(S, id)) return null
  S.money -= voteCost(S, id)
  const ps = chances(S, id), votes = ps.map(p => rnd() < p), yes = votes.filter(Boolean).length
  const passed = yes >= MAJORITY, all = yes === COUNCIL.length, leaked = rnd() < S.heat
  S.held++; S.last = yes; S.heat = 0
  if (passed) {
    if (id === 'dc') { S.permits += lot(S) + (all ? 1 : 0); S.permitT = PERMIT_REST }
    else S.passed[id] = all ? 2 : 1
    delete S.motions[id]
    const keep = Math.max(KEEP, ...fxOf(S, 'keep'))
    S.inf = S.inf.map(v => v * keep); S.good = 0
  } else S.motions[id].lost++
  if (leaked) {
    S.exposed++; S.inf = S.inf.map(() => 0)
    // (S.noEnd: game.js, debug mode)
    if (S.exposed >= JAIL && !S.noEnd) S.jailed = true
  }
  return { ps, order: order(ps), votes, yes, passed, all, leaked, jailed: leaked && S.jailed, odds: majority(ps) }
}
export const lot = S => LOT + sum(fxOf(S, 'lot'))
// what a project costs: less when all five wanted it
export const priceOf = (S, p) => S.passed[p.id] === 2 ? Math.round(p.m * (1 - ALL_OFF)) : p.m

// A full-page ad in Borgåbladet, once a game: its editor forgets one exposé
export const adOpen = S => S.exposed > 0 && !S.ads && !S.jailed && !S.won
export const canAd = S => adOpen(S) && S.money >= adCost(S)
export function advertise(S) {
  if (!canAd(S)) return false
  S.money -= adCost(S); S.ads++; S.exposed--
  return true
}

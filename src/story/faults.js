// The refinery's safety violations (docs/story-mode.md, Tokigheterna): nobody asks for them and nothing starts them. Whoever comes upon
// one and photographs it gets a line about it, and whoever finds them all an achievement. The rules, what is said, and what
// the few people among them do, as poses; kept in the side missions' state (side.js, faults). faultsworld.js draws them,
// world/oil/oilfaults.js is where they are. No DOM, no three.js (tests/faults.test.js).
import { FAULTS } from '../world/oil/oilfaults.js'

const { sin, abs, PI } = Math

// what is said of each as it is photographed: its name and a word about it
export const FAULT_SAYS = {
  slackare: ['Branddörren', 'Den hålls stängd av en brandsläckare. Släckaren hålls uppe av dörren.'], nodutgang: ['Nödutgången', 'Målad på väggen. Med handtag.'], grill: ['Brandvakten', 'Han vaktar elden. Och korven.'],
  studsmatta: ['Fallskyddet', 'Han testar det. Det har han gjort sedan klockan åtta.'], stege: ['Stegen', 'Den står stadigt. Kollegan säger att det går bra.'], badring: ['Badplatsen', 'En oljepöl med badring och anka.'],
  brodrost: ['Brödrosten', 'Står på gasledningen. Sladden ligger i en pöl.'], hangmatta: ['Hängmattan', 'Mellan två ventiler. Skylten säger att de stänger sig själva.'], dagar: ['Tavlan', 'Dagar utan olycka: 0. Rekordet: 1.'],
  domino: ['Rastplatsen', 'En stol, högst upp på nio fat. Han ska bara dricka upp.'], svets: ['Gasläckan', 'Den svetsas igen. Röka här gör han inte, det är farligt.'], knapp: ['Nödstoppet', 'Han har suttit på det sedan fikat. Ingen vet vad som har stannat.'],
}
export const PRIZE = { title: 'Årets skyddsinspektör', text: 'Alla tokigheter fotograferade. Antal rapporterade: 0.' }
export const allFound = K => K.faults.length >= FAULTS.length
// a picture of one: what is said of it, whether it is new, and whether it was the last. K: side.js's
export function found(K, id) {
  const first = !K.faults.includes(id); if (first) K.faults.push(id)
  const [name, about] = FAULT_SAYS[id]
  return { first, last: first && allFound(K), text: `${name}, ${K.faults.length} av ${FAULTS.length}. ${first ? about : 'Redan noterad.'}` }
}

// ---------- what they do ----------
// how long a jump on the trampoline takes (s) and how high it goes (m)
export const BOUNCE = 1.25, HIGH = 1.35
export const bounce = t => { const u = t % BOUNCE / BOUNCE; return 4 * u * (1 - u) }
const DANGLE = 1.5
// { legs: [left, right], arms: [left, right], low, lean, up }: assets/people/walker.js limbs, and up: how high off the ground. t: the clock.
// wave: 0..1, how far the free arm is up, to whoever has just taken a picture
export const POSES = {
  hoppar: t => { const h = bounce(t), out = .5 + h * 1.5; return { up: h * HIGH, legs: [[.15 + h * .9, h * 1.5], [.15 + h * .9, h * 1.5]], arms: [[.2 + h * .5, .3, out], [.2 + h * .5, .3, out]], low: -(1 - h) * .05 } },
  // (his forearm along his chest, so that the thumb points up)
  ligger: t => ({ legs: [[.03, .02], [.03, .02]], arms: [[1.45 + sin(t * 1.1) * .04, 1.6, .25], [.05, .1, .3]] }),
  byter: t => ({ legs: [[.12, .2], [.75, 1.15]], arms: [[1.9, .5, .02], [2.75, .2 + sin(t * 3) * .12, .02]] }),
  grillar: t => ({ legs: [[0, 0], [0, 0]], arms: [[.1, .3, .12], [.75, .55 + sin(t * .9) * .06, 0]], lean: .05, nod: .3 }),
  rastar: t => { const sip = Math.max(0, sin(t * .5)) ** 6; return { legs: [[1.45, 1.35 + sin(t * 1.6) * .22], [1.45, 1.35 - sin(t * 1.6) * .22]], arms: [[.45, .8, .06], [.75 + sip * .45, 1.15 + sip * .75, -.05]], low: SEATED, nod: -sip * .25 } },
  svetsar: t => ({ legs: [[.1, .12], [-.12, .1]], arms: [[.75, .65, -.22], [.72 + sin(t * .7) * .02, .72, -.2]], lean: .16, nod: .35 }),
  sitter: t => { const bite = Math.max(0, sin(t * .7)) ** 8; return { legs: [[DANGLE, 1.4], [DANGLE, 1.5]], arms: [[.9 + bite * .3, 1.3 + bite * .55, -.12], [.9 + bite * .3, 1.3 + bite * .55, -.12]], low: SEATED, lean: .04 } },
}
// (sitting on something .45 high: assets/people/walker.js 'sit')
const SEATED = .5 - .84
// which arm each can wave with, if any
export const FREE = { hoppar: 1, byter: null, ligger: null, grillar: 0, rastar: 0, svetsar: null, sitter: null }
export const WAVES = 2.2
// the pose of one (does: a key of POSES), waving since `waved` seconds
export function poseOf(does, t, waved = WAVES) {
  const p = POSES[does](t), arm = FREE[does]
  if (arm !== null && waved < WAVES) { const k = Math.min(1, waved / .3, (WAVES - waved) / .3), a = p.arms[arm]; p.arms[arm] = [a[0] + (2.7 - a[0]) * k, a[1] + (.35 + .3 * sin(waved * 11) - a[1]) * k, a[2] + (.25 - a[2]) * k] }
  return p
}
// how far a head turns to look at somebody: to: the angle there from the way the body faces, d: how near they are
export const LOOKS = 9
export function glance(to, d) { const a = Math.atan2(sin(to), Math.cos(to)); return d > LOOKS || abs(a) > PI * .7 ? 0 : Math.max(-1.1, Math.min(1.1, a)) }

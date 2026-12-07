// Simulates a reasonably active player to tune pacing: bun run sim [clicksPerSecond] [ostbanan|googol]
import {
  fresh, tick, click, buy, project, bribe, party, dinner, aiStep, gemProject, BUILD, buildCost, unitRate, unlocked,
  visibleProjects, visibleGem, canGem, rate, gemRate, dcInfl, projInfl, blocked, councilOn, GEM_PROJECTS,
} from '../src/game.js'

const cps = +(process.argv[2] ?? 4), route = process.argv[3] === 'googol' ? 'googol' : 'ostbanan'
const S = fresh(), log = []
let acc = 0, maxAng = 0, gemAt = 0, approveIn = 0, minMood = 100, boycott = 0, electedAt = 0
const fmt = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`
const big = n => n >= 1e6 ? n.toExponential(2) : Math.round(n)
for (let step = 0; step < 36000 && !S.won && !S.lost; step++) {
  tick(S, 0.1)
  acc += cps * 0.1
  while (acc >= 1) { click(S); acc-- }
  maxAng = Math.max(maxAng, S.ang)
  if (S.council && !electedAt) { electedAt = S.t; log.push(`${fmt(S.t)} == Kommunalvalet: fullmäktige tar över`) }
  if (councilOn(S) && !S.gemOn) { minMood = Math.min(minMood, S.mood); if (blocked(S)) boycott += 0.1 }
  if (S.gemOn) {
    // the player approves GEM-1's proposals a few seconds after they become affordable
    const { built, did } = aiStep(S, 0.1)
    if (did) log.push(`${fmt(S.t)} [AI] ${GEM_PROJECTS.find(p => p.id === did).n}  (${big(gemRate(S))} gem/s, ${S.own.dc} dc)`)
    if (built && step % 50 === 0) log.push(`${fmt(S.t)}   AI built data centres: ${S.own.dc}`)
    const g = visibleGem(S)[0]
    if (g && canGem(S, g)) {
      approveIn += 0.1
      if (approveIn > 3 && gemProject(S, g.id)) { approveIn = 0; log.push(`${fmt(S.t)} ${g.n}  (${big(gemRate(S))} gem/s, ${S.own.dc} dc)`) }
    } else approveIn = 0
    continue
  }
  if (step % 5) continue
  const vis = visibleProjects(S).filter(p => !p.fork || p.fork === route).sort((a, b) => a.m - b.m)
  for (const p of vis) if (project(S, p.id)) {
    log.push(`${fmt(S.t)} ${p.n}  (${Math.round(rate(S))} €/s, infl ${Math.floor(S.infl)}, humör ${Math.round(S.mood)})`)
    if (p.gem) gemAt = S.t
  }
  const target = visibleProjects(S).filter(p => !p.fork || p.fork === route).sort((a, b) => a.m - b.m)[0]
  // influence: for the next project, and on the Googol route for the next data centre
  const needInfl = Math.max(target ? projInfl(S, target) : 0, unlocked(S, 'dc') ? dcInfl(S) : 0)
  if (S.infl < needInfl) bribe(S)
  // after the election: keep the council in a good enough mood not to cost income
  if (councilOn(S) && S.mood < 50) dinner(S)
  if (unlocked(S, 'dc')) while (buy(S, 'dc')) log.push(`${fmt(S.t)}   datacenter ${S.own.dc}`)
  if (S.ang > 40) party(S)
  // save up for a project that costs under ~5 minutes of income
  if (target && target.m > S.money && target.m < rate(S) * 300) continue
  for (;;) {
    const best = BUILD.filter(b => unlocked(S, b.id) && b.cost).sort((a, b) => buildCost(S, a.id) / unitRate(S, a.id) - buildCost(S, b.id) / unitRate(S, b.id))[0]
    if (!buy(S, best.id)) break
  }
}
console.log(log.join('\n'))
const end = S.won ? 'WON (airport)' : S.lost ? `LOST (paperclips: GEM-1 phase took ${fmt(S.t - gemAt)})` : 'not finished'
console.log(`\n${route}: ${end} at ${fmt(S.t)} · owned ${JSON.stringify(S.own)} · kuvert ${S.kuvert} · fester ${S.fest} · middagar ${S.dinner} · ilska max ${Math.round(maxAng)} · val ${fmt(electedAt)} · humör min ${Math.round(minMood)}, bojkott ${Math.round(boycott)} s`)

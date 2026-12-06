// Simulates a reasonably active player to tune pacing: bun run sim [clicksPerSecond]
import { fresh, tick, click, buy, project, bribe, party, BUILD, buildCost, unitRate, unlocked, visibleProjects, rate } from '../src/game.js'

const cps = +(process.argv[2] ?? 4)
const S = fresh(), log = []
let acc = 0, maxAng = 0
const fmt = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`
for (let step = 0; step < 36000 && !S.won; step++) {
  tick(S, 0.1)
  acc += cps * 0.1
  while (acc >= 1) { click(S); acc-- }
  maxAng = Math.max(maxAng, S.ang)
  if (step % 5) continue
  const vis = visibleProjects(S).sort((a, b) => a.m - b.m)
  for (const p of vis) if (project(S, p.id)) log.push(`${fmt(S.t)} ${p.n}  (${Math.round(rate(S))} €/s)`)
  const target = visibleProjects(S).sort((a, b) => a.m - b.m)[0]
  if (target && S.infl < (target.i || 0)) bribe(S)
  if (S.ang > 40) party(S)
  // save up for a project that costs under ~2.5 minutes of income
  if (target && target.m > S.money && target.m < rate(S) * 150) continue
  for (;;) {
    const best = BUILD.filter(b => unlocked(S, b.id)).sort((a, b) => buildCost(S, a.id) / unitRate(S, a.id) - buildCost(S, b.id) / unitRate(S, b.id))[0]
    if (!buy(S, best.id)) break
  }
}
console.log(log.join('\n'))
console.log(`\n${S.won ? 'WON' : 'not won'} at ${fmt(S.t)} · owned ${JSON.stringify(S.own)} · kuvert ${S.kuvert} · fester ${S.fest} · ilska max ${Math.round(maxAng)}`)

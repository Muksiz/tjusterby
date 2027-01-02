// The simulated player (bun run sim, tests/balance.test.js): a reasonably active, careful player, to tune pacing.
// play() runs one playthrough of the rules in src/tycoon/game.js on route (ostbanan|googol), with
// Neste's contracts taken unless contracts is false (each: called with the state every half second). Before a vote in the council it
// buys the yeses that cost the least until the odds are goal (0: it never gives anything, and takes its chances), and returns the end state, the timeline and a few counts.
// It also buys one at a time of what the menu's locked row asks for, when that is cheap.
// The Googol route has no ending for now: its playthrough stops once the route has nothing left to buy (no project on
// offer for OPEN_QUIET seconds), and openAt is when its last project was bought (0 on a playthrough that ended)
import {
  fresh, donate, nasteDue, tick, buy, project, BUILD, buildCost, unitRate, unlocked, visibleProjects, nextStep, stopped, rate, contractStep, acceptOffer, digShort,
  haulShort, jokeritStep, laxfest, gravelStep, acceptGravel, cruise, cruiseCost, lfest, albertStep, RIOT, klagStep, cleanUp, sopStep, acceptSop,
} from '../../src/tycoon/game.js'
import { COUNCIL, JAIL, advertise, bribe, canBribe, canDine, canMove, dine, dinnerCost, kuvertCost, kuvertWorth, needsVote, odds, priceOf, vote, voteCost } from '../../src/tycoon/votes.js'

const OPEN_QUIET = 120
export const fmt = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`
export function play({ route = 'ostbanan', contracts = true, goal = .7, each } = {}) {
  const S = fresh(), log = []
  let contractsPaid = 0
  let lastProj = 0, openAt = 0, spent = 0
  const votes = []
  for (let step = 0; step < 36000 && !S.won && !S.jailed && !openAt; step++) {
    if (albertStep(S)) log.push(`${fmt(S.t)} !! Albert saboterar kärnkraftverket i Lovisa`)
    // Lovisa: a crayfish party on the square before the town riots
    if (S.lang > RIOT - 25 && lfest(S)) log.push(`${fmt(S.t)}   kräftskiva i Lovisa (${S.lfests})`)
    S.idle = 0 // (at work all the time)
    tick(S, 0.1)
    // Neste's contracts: taken a few seconds after they are offered
    const jc = jokeritStep(S, 0.1).crash
    if (jc) log.push(`${fmt(S.t)} !! Pedro saboterar en Jokerit-dumper (−1 dumper). Jokerit går i konkurs.`)
    const hx = gravelStep(S, 0.1)
    if (hx.broke) log.push(`${fmt(S.t)}   dumpern blev skrot på Haxvägen`)
    if (S.gravel.offer) acceptGravel(S)
    klagStep(S, 0.1)
    // rubbish contracts: taken while Lovisa is calm enough to stand more trucks through town
    if (sopStep(S, 0.1).paid) log.push(`${fmt(S.t)}   sopkontrakt levererat (${S.sop.jobs})`)
    if (S.sop.offer && S.lang < RIOT - 35) acceptSop(S)
    if (S.klag.offer && S.klag.offer.left < 20 && cleanUp(S)) log.push(`${fmt(S.t)}   städar efter klagomål i Lovisa (${S.klag.cleaned})`)
    const cs = contractStep(S, 0.1)
    if (cs.paid) contractsPaid = (contractsPaid || 0) + cs.paid
    if (S.offer && S.offer.left < 26 && contracts) acceptOffer(S)
    if (step % 5) continue
    // (the story's first mission takes no time here)
    if (nasteDue(S)) { S.naste = true; donate(S); log.push(`${fmt(S.t)} == Näste`) }
    each?.(S)
    const vis = visibleProjects(S).filter(p => !p.fork || p.fork === route).filter(p => !p.useless).sort((a, b) => a.m - b.m)
    // the big projects need excavators: buy the ones missing for the next of them, once it is in reach
    const dig = vis.filter(p => digShort(S, p)).sort((a, b) => a.m - b.m)[0]
    if (dig && dig.m < rate(S) * 400 + S.money) while (digShort(S, dig) && buy(S, 'grav')) {}
    const haul = vis.filter(p => haulShort(S, p)).sort((a, b) => a.m - b.m)[0]
    if (haul && haul.m < rate(S) * 400 + S.money) while (haulShort(S, haul) && buy(S, 'dumper')) {}
    for (const p of vis) if (project(S, p.id)) {
      log.push(`${fmt(S.t)} ${p.n}  (${Math.round(rate(S))} €/s, inflytande ${S.inf.map(v => v.toFixed(1)).join('/')})`)
      lastProj = S.t
    }
    const target = visibleProjects(S).filter(p => !p.fork || p.fork === route).filter(p => !p.useless).sort((a, b) => a.m - b.m)[0]
    if (route === 'googol' && S.route === route && !target && S.t - lastProj > OPEN_QUIET) { openAt = lastProj; break }
    // the council: what waits for it is put to the vote as soon as its turn comes
    advertise(S)
    const ask = target && needsVote(S, target.id) ? target.id : unlocked(S, 'dc') && needsVote(S, 'dc') ? 'dc' : null
    if (ask && canMove(S, ask)) {
      // (with an exposé to go to prison, nothing is given to anybody)
      const had = S.money, daring = S.exposed < JAIL - 1 && odds(S, ask) < goal
      if (daring) {
        if (canDine(S, ask) && dinnerCost(S) < S.money / 2) dine(S, ask)
        for (;;) {
          const to = COUNCIL.map((_, i) => i).filter(i => COUNCIL[i].kuvert).sort((a, b) => kuvertWorth(S, ask, b) / kuvertCost(S, ask, b) - kuvertWorth(S, ask, a) / kuvertCost(S, ask, a))[0]
          if (odds(S, ask) >= goal || !canBribe(S, ask, to) || !bribe(S, ask, to)) break
        }
      }
      // (it waits for the money rather than vote with poor odds and pay for it)
      if (S.exposed >= JAIL - 1 || odds(S, ask) >= goal || !voteCost(S, ask)) {
        const o = vote(S, ask)
        if (o) {
          votes.push(o)
          log.push(`${fmt(S.t)}   omröstning om ${ask}: ${o.yes}–${5 - o.yes} (chans ${Math.round(o.odds * 100)} %)${o.leaked ? ' !! Borgåbladet avslöjar kuverten' : ''}`)
        }
      }
      spent += had - S.money
    }
    // data centres, as long as there is a permit
    if (unlocked(S, 'dc')) while (buy(S, 'dc')) log.push(`${fmt(S.t)}   datacenter ${S.own.dc}`)
    if (laxfest(S)) log.push(`${fmt(S.t)}   Laxfest i Saxby (${Math.floor(S.lax)} laxar)`)
    // Kreppelby's night cruise, when it is cheap next to income
    if (cruiseCost(S) < rate(S) * 15 && cruise(S)) log.push(`${fmt(S.t)}   nattcruising i Kreppelby (${S.cruises})`)
    // save up for a project that costs under ~5 minutes of income
    // (and keeps it while the project waits on the council: what is saved is not spent on buildings)
    // (and a little for the council, while it has something to vote about)
    const keep = ask && canMove(S, ask) ? Math.max(rate(S) * 40, voteCost(S, ask)) : target && target.m < rate(S) * 300 ? priceOf(S, target) : 0
    if (keep > S.money) continue
    // what the menu's locked row asks for, as long as it is no big buy
    const need = nextStep(S)?.need?.[0]
    if (need && unlocked(S, need) && !stopped(S, need) && buildCost(S, need) < rate(S) * 60 && S.money - buildCost(S, need) >= keep) buy(S, need)
    for (;;) {
      const best = BUILD.filter(b => unlocked(S, b.id) && !stopped(S, b.id) && b.cost).sort((a, b) => buildCost(S, a.id) / unitRate(S, a.id) - buildCost(S, b.id) / unitRate(S, b.id))[0]
      if (!best || S.money - buildCost(S, best.id) < keep || !buy(S, best.id)) break
    }
  }
  return { S, log, contractsPaid, openAt, votes, spent }
}

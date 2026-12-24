// Simulates a reasonably active player to tune pacing: bun run sim [clicksPerSecond] [ostbanan|googol] [nocontracts]
// (the player: scripts/lib/simplayer.js)
import { play, fmt } from './lib/simplayer.js'

const cps = +(process.argv[2] ?? 4), route = process.argv[3] === 'googol' ? 'googol' : 'ostbanan'
const { S, log, contractsPaid, maxAng, maxSusp, openAt, minMood, boycott, electedAt } = play({ cps, route, contracts: process.argv[4] !== 'nocontracts' })
console.log(log.join('\n'))
// (the Googol route has no ending for now: its playthrough is over once there is nothing left to buy, simplayer.js)
const end = S.albert ? 'LOST (Albert sabotaged Lovisa)' : S.jailed ? 'JAILED (second exposé)' : S.won ? 'WON (airport)' : openAt ? 'OPEN (no ending yet: last project bought)' : 'not finished'
console.log(`\n${route}: ${end} at ${fmt(openAt || S.t)} · owned ${JSON.stringify(S.own)} · kuvert ${S.kuvert} · fester ${S.fest} · middagar ${S.dinner} · annonser ${S.ads} · avslöjanden ${S.exposed} · granskning max ${Math.round(maxSusp)} · ilska max ${Math.round(maxAng)} · grus ${S.gravel.jobs}/${S.gravel.broke} · sopor ${S.sop.jobs} · kontrakt ${S.contracts} (${Math.round(contractsPaid / 1000)}k €) · val ${fmt(electedAt)} · humör min ${Math.round(minMood)}, bojkott ${Math.round(boycott)} s`)

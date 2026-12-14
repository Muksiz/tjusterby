// Simulates a reasonably active player to tune pacing: bun run sim [clicksPerSecond] [ostbanan|googol] [nocontracts]
// (the player: scripts/simplayer.js)
import { play, fmt } from './simplayer.js'

const cps = +(process.argv[2] ?? 4), route = process.argv[3] === 'googol' ? 'googol' : 'ostbanan'
const { S, log, contractsPaid, maxAng, maxSusp, gemAt, minMood, boycott, electedAt } = play({ cps, route, contracts: process.argv[4] !== 'nocontracts' })
console.log(log.join('\n'))
const end = S.albert ? 'LOST (Albert sabotaged Lovisa)' : S.jailed ? 'JAILED (second exposé)' : S.won ? 'WON (airport)' : S.lost ? `LOST (paperclips: GEM-1 phase took ${fmt(S.t - gemAt)})` : 'not finished'
console.log(`\n${route}: ${end} at ${fmt(S.t)} · owned ${JSON.stringify(S.own)} · kuvert ${S.kuvert} · fester ${S.fest} · middagar ${S.dinner} · annonser ${S.ads} · avslöjanden ${S.exposed} · granskning max ${Math.round(maxSusp)} · ilska max ${Math.round(maxAng)} · grus ${S.gravel.jobs}/${S.gravel.broke} · sopor ${S.sop.jobs} · kontrakt ${S.contracts} (${Math.round(contractsPaid / 1000)}k €) · val ${fmt(electedAt)} · humör min ${Math.round(minMood)}, bojkott ${Math.round(boycott)} s`)

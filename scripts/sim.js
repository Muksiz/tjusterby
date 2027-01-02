// Simulates a reasonably active player to tune pacing: bun run sim [ostbanan|googol] [nocontracts]
// (the player: scripts/lib/simplayer.js)
import { play, fmt } from './lib/simplayer.js'

const args = process.argv.slice(2), route = args[0] === 'googol' ? 'googol' : 'ostbanan'
const { S, log, contractsPaid, openAt, votes } = play({ route, contracts: !args.includes('nocontracts') })
console.log(log.join('\n'))
// (the Googol route has no ending for now: its playthrough is over once there is nothing left to buy, simplayer.js)
const end = S.albert ? 'LOST (Albert sabotaged Lovisa)' : S.jailed ? 'JAILED (third exposé)' : S.won ? 'WON (airport)' : openAt ? 'OPEN (no ending yet: last project bought)' : 'not finished'
console.log(`\n${route}: ${end} at ${fmt(openAt || S.t)} · owned ${JSON.stringify(S.own)} · kuvert ${S.kuvert} · middagar ${S.dinner} · omröstningar ${votes.length} (${votes.filter(v => v.passed).length} ja) · avslöjanden ${votes.filter(v => v.leaked).length} · grus ${S.gravel.jobs}/${S.gravel.broke} · sopor ${S.sop.jobs} · kontrakt ${S.contracts} (${Math.round(contractsPaid / 1000)}k €)`)

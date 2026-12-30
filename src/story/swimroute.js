// The walk out of Borgå simhall. Only the connections change, so bathworld.js can use the original rooms and light.
import { floorAt, PORTALS, ROOM_IDS, SPIRAL, TOP } from '../world/bath/bathplan.js'

const doors = PORTALS.filter(p => !p.see)
// A raised deck can cover the floor just inside an opening (Solstegen).
const entrances = Object.fromEntries(ROOM_IDS.map(id => [id, doors.filter(p => {
  if (p.low !== id && p.high !== id || id === 'hall' && p.y) return false
  const at = arrival(id, p)
  return Number.isFinite(floorAt(at.x, at.z, at.y))
})]))
const rooms = ROOM_IDS.filter(id => !['aula', 'gang', 'hall'].includes(id))
const showers = ['hDusch', 'dDusch']
const changing = ['hOmk', 'dOmk']

// Stand just inside the destination, looking away from its door. Lanternan has only a spiral stair.
function arrival(id, door) {
  if (id === 'lykta') return { x: SPIRAL.x + 4, y: TOP, z: SPIRAL.z, yaw: Math.PI / 2 }
  const high = door.high === id, along = high ? door.hi + .85 : door.lo - .85
  return door.at === 'x'
    ? { x: along, y: door.y, z: door.c, yaw: high ? -Math.PI / 2 : Math.PI / 2 }
    : { x: door.c, y: door.y, z: along, yaw: high ? Math.PI : 0 }
}

export function createSwimRoute(rnd = Math.random) {
  let active = false, left = 0, last = null
  const unseen = new Set(rooms)
  const pick = items => items[Math.floor(rnd() * items.length)]
  function visit(id) {
    if (id === 'hall') {
      active = true
      left = 4 + Math.floor(rnd() * 4)
    } else if (active && unseen.delete(id)) left--
  }
  function next(from, to) {
    // Let both familiar routes lead through the showers and lockers. The corridor beyond is the first wrong turn.
    if (!active || from === 'hall' && showers.includes(to) || showers.includes(from) && changing.includes(to)) {
      visit(to)
      return null
    }
    // Even after the last room, neither locker room leads out. A poolside door finally opens into the lobby.
    if (!unseen.size && from === 'hall') {
      active = false
      return arrival('aula', entrances.aula[0])
    }
    const id = !unseen.size || left <= 0 ? 'hall' : pick([...unseen])
    const door = id === 'hall' ? pick(entrances.hall.filter(p => p !== last)) : pick(entrances[id])
    if (id === 'hall') last = door
    visit(id)
    return arrival(id, door)
  }
  return {
    get goal() {
      if (!unseen.size) return active ? 'Gå ut genom en dörr vid bassängerna i stora hallen' : 'Lämna simhallen'
      return active ? 'Hitta ut ur simhallen' : 'Gå till stora hallen'
    },
    keep: () => ({ active, left, last: last?.i, unseen: [...unseen] }),
    back(k) {
      if (!Array.isArray(k?.unseen)) return
      active = !!k.active
      left = Number.isInteger(k.left) ? k.left : 0
      last = PORTALS[k.last] ?? null
      unseen.clear()
      for (const id of k.unseen) if (rooms.includes(id)) unseen.add(id)
    },
    // Test the plane halfway through each opening, including the wet passage. The showers and pools overlap in plan.
    cross(x, z, y, me) {
      if (active && y >= TOP - 1 && me.y < TOP - 1 && Math.hypot(me.x - SPIRAL.x, me.z - SPIRAL.z) < SPIRAL.hole) return next('lykta', 'spiral')
      if (x === me.x && z === me.z) return null
      const feet = me.y + (me.dive || 0) * 1.1 // a diver lies flat, as in stepBather
      for (const p of doors) {
        if (feet < p.floor - .5 || feet > p.y + .6) continue
        const east = p.at === 'x', mid = (p.lo + p.hi) / 2, high = (east ? me.x : me.z) >= mid
        if (high === ((east ? x : z) >= mid) || Math.abs((east ? me.z : me.x) - p.c) > p.w / 2) continue
        return high ? next(p.low, p.high) : next(p.high, p.low)
      }
      return null
    },
  }
}

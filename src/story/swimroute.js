// The changing floor plan of Borgå simhall. A room has a rigid placement in the player's continuous walking space.
// Its original coordinates still serve its collision grid, water, furniture and baked light (bathworld.js).
import { lastSwimmer } from './lastswimmer.js'
import { BATHER, PORTALS, ROOM_IDS, SPIRAL, TOP, floorAt } from '../world/bath/bathplan.js'

const half = Math.PI / 2
export const DOOR_HEIGHT = 2.12
export const wings = { spiral: 'lykta', neon: 'rosa' }
const doors = PORTALS.filter(p => !p.see && !p.wet)
const exits = Object.fromEntries(ROOM_IDS.map(id => [id, doors.filter(p => p.low === id || p.high === id)]))
const tour = ROOM_IDS.filter(id => !['aula', 'gang', 'hall'].includes(id))
const axis = (p, at) => p.at === 'x' ? at.x : at.z
const side = (p, at) => (p.at === 'x' ? at.z : at.x) - p.c
const depth = (p, id, at) => id === p.low ? axis(p, at) - p.lo : p.hi - axis(p, at)
const middle = p => (p.hi + p.lo) / 2
const halfLength = p => (p.hi - p.lo) / 2
const outward = (p, id) => (p.at === 'x' ? 1 : 0) + (p.low === id ? 0 : 2)
const centreX = p => p.at === 'x' ? middle(p) : p.c
const centreZ = p => p.at === 'z' ? middle(p) : p.c

// Only attach an opening one can walk through. A bench blocks the entrance from Snedseglet
// into Värmegrottan and a raised deck blocks one side of Solstegen.
const entries = Object.fromEntries(ROOM_IDS.map(id => [id, exits[id].filter(p => {
  if (id === 'grotta' && p.low === 'lutande') return false
  const d = id === p.low ? p.lo - .7 : p.hi + .7
  return Number.isFinite(floorAt(p.at === 'x' ? d : p.c, p.at === 'z' ? d : p.c, p.y))
})]))

// Quarter turns have exact inverses, even hundreds of doors from the lobby.
function frame(x = 0, y = 0, z = 0, turns = 0) {
  const c = [1, 0, -1, 0][turns & 3], s = [0, 1, 0, -1][turns & 3]
  return { x, y, z, turns, c, s, yaw: turns * half }
}
function attach(base, id, p, next, q) {
  const to = frame(0, base.y + p.y - q.y, 0, base.turns + outward(p, id) - outward(q, next) + 2)
  to.x = base.x + base.c * centreX(p) + base.s * centreZ(p) - to.c * centreX(q) - to.s * centreZ(q)
  to.z = base.z - base.s * centreX(p) + base.c * centreZ(p) + to.s * centreX(q) - to.c * centreZ(q)
  return to
}

export function createSwimRoute(rnd = Math.random, line) {
  const story = line && lastSwimmer(line)
  let here = null, base = frame(), link = null, left = 0, last = null, finished = false
  const unseen = new Set(tour), pick = a => a[Math.floor(rnd() * a.length)]
  // The walker is never moved by a change of rooms. Only the local axes used by stepBather change.
  function local(walker) {
    return Object.defineProperties({ ...walker }, {
      x: { get() { return base.c * (walker.x - base.x) - base.s * (walker.z - base.z) },
        set(x) { const d = x - this.x; walker.x += base.c * d; walker.z -= base.s * d } },
      z: { get() { return base.s * (walker.x - base.x) + base.c * (walker.z - base.z) },
        set(z) { const d = z - this.z; walker.x += base.s * d; walker.z += base.c * d } },
      y: { get() { return walker.y - base.y }, set(y) { walker.y = y + base.y } },
      yaw: { get() { return walker.yaw - base.yaw }, set(yaw) { walker.yaw = yaw + base.yaw } },
    })
  }
  function visit(id) {
    story?.visit(id)
    here = id
    if (id === 'hall') left = 4 + Math.floor(rnd() * 4)
    else if (unseen.delete(id)) left--
  }
  function destination(p) {
    // While the builder waits, the pool doors still offer the rest of the tour, one room at a time.
    if (story && !story.done) {
      if (story.phase !== 3 || here !== 'hall') return story.next(pick)
      const rest = tour.filter(id => entries[id].length && (unseen.has(id) || unseen.has(wings[id])))
      return rest.length ? pick(rest) : 'dom'
    }
    if (here === 'hall' && (story?.done || !unseen.size)) return p.y ? pick(['dOmk', 'hOmk']) : 'aula'
    if (here !== 'hall' && (story?.done || left <= 0 || !unseen.size)) return 'hall'
    const choices = tour.filter(id => id !== here && entries[id].length && (unseen.has(id) || unseen.has(wings[id])))
    // Prefer a different neighbour from the one in the original plan.
    const other = choices.filter(id => id !== p.low && id !== p.high)
    return pick(other.length ? other : choices) ?? 'hall'
  }
  function connect(p) {
    const id = destination(p), choices = entries[id].filter(q => id !== 'hall' || q !== last)
    const q = pick(choices)
    return { p, q, id, other: attach(base, here, p, id, q), open: 0, behind: false }
  }
  function reverse() {
    const { p, q, id, other, open } = link
    link = { p: q, q: p, id: here, other: base, open, behind: true }
    base = other
    if (id === 'hall') last = q
    visit(id)
  }
  // An approaching doorway opens onto a room already fitted to the far end. Hold the joint while either foot
  // is in it. The doors behind close once clear, so a return can lead somewhere else even in a one-door sauna.
  function approach(me, dt) {
    if (!here || finished) return
    if (here === 'aula' && link && depth(link.p, here, me) < -.8) {
      finished = true
      link = null
      return
    }
    let best = null, distance = 5
    for (const p of exits[here]) {
      if (Math.abs(me.y - p.y) > 1.5) continue
      const d = Math.hypot(Math.min(0, depth(p, here, me)), side(p, me))
      if (d < distance) { best = p; distance = d }
    }
    if (link) {
      const along = depth(link.p, here, me)
      const clear = along < -.4 || Math.abs(side(link.p, me)) > link.p.w / 2 + .4 || Math.abs(me.y - link.p.y) > 2
      const close = clear && (best !== link.p || link.behind && along < -.75)
      link.open = Math.min(1, Math.max(0, link.open + (close ? -1 : 1) * dt * 4))
      if (close && !link.open) link = null
    }
    if (!link && best) link = connect(best)
  }
  // Resolve the opening's two jambs in the same space as the ordinary wall collision.
  function constrain(at, y) {
    if (!here || finished) return
    for (const p of exits[here]) {
      if (Math.abs(y - p.y) > 1.6) continue
      const d = depth(p, here, at), u = side(p, at), r = BATHER.r
      if (d < -r || Math.abs(u) > p.w / 2 + r) continue
      const gap = link?.p === p ? width(link) * link.open / 2 : 0
      if (Math.abs(u) + r <= gap) continue
      if (d > 0 && gap >= r) {
        const v = p.c + Math.sign(u) * (gap - r)
        if (p.at === 'x') at.z = v; else at.x = v
      } else {
        const v = here === p.low ? p.lo - r : p.hi + r
        if (p.at === 'x') at.x = v; else at.z = v
      }
    }
  }
  function walked(me) {
    if (finished) return
    if (!here) {
      for (const p of exits.hall) if (p.y && Math.abs(me.y - p.y) < .6 && Math.abs(side(p, me)) < p.w / 2 && depth(p, 'hall', me) <= 0 && depth(p, 'hall', me) > -1) {
        visit('hall')
        link = { p, q: p, id: p.high, other: base, open: 1, behind: true }
        break
      }
      return
    }
    if (here === 'spiral' && me.y >= TOP - .2 && Math.hypot(me.x - SPIRAL.x, me.z - SPIRAL.z) > SPIRAL.hole) unseen.delete('lykta')
    if (here === 'neon' && me.z >= wet.hi && Math.abs(side(wet, me)) < wet.w / 2) unseen.delete('rosa')
    if (link && depth(link.p, here, me) > halfLength(link.p) + 1e-6 && Math.abs(side(link.p, me)) < link.p.w / 2 && Math.abs(me.y - link.p.y) < 1.5) reverse()
  }
  function walking(env, me) {
    const { push, ceilingAt } = env
    env.push = (x, z, r, o, y, up, less) => {
      push(x, z, r, o, y, up, less)
      constrain(o, me.y)
      return o
    }
    env.ceilingAt = (x, z, y) => {
      const h = ceilingAt(x, z, y), p = link?.p
      if (p && Math.abs(y - p.y) < 1.6 && Math.abs(side(p, me)) < p.w / 2 && depth(p, here, me) > -BATHER.r) return Math.min(h, p.y + DOOR_HEIGHT)
      return h
    }
    return env
  }
  return {
    local, approach, walking, walked, story,
    // At the seam both rooms use their baked light. Ease directional shadows and reflections back in
    // over the first two metres. The distance is identical on either side, including wide doorways.
    daylight(me) {
      if (!link || finished) return 1
      const p = link.p, d = Math.abs(axis(p, me) - middle(p)), edge = Math.max(0, Math.abs(side(p, me)) - width(link) / 2)
      const t = Math.min(1, Math.max(0, (Math.hypot(d, edge) - .35) / 2))
      return t * t * (3 - 2 * t)
    },
    get room() { return finished ? null : here }, get base() { return base }, get link() { return finished ? null : link },
    get goal() {
      if (finished || here === 'aula') return 'Lämna simhallen'
      if (!here) return 'Gå till stora hallen'
      if (story) return story.goal
      if (here === 'spiral' && unseen.has('lykta')) return 'Gå upp till Lanternan'
      if (here === 'neon' && unseen.has('rosa')) return 'Simma till den inre bassängen'
      return unseen.size ? 'Hitta ut ur simhallen' : 'Gå ut genom en dörr vid bassängerna i stora hallen'
    },
    keep: () => ({ story: story?.keep(), here, base, finished, left, last: last?.i, unseen: [...unseen], link: link && { ...link, p: link.p.i, q: link.q.i } }),
    back(k) {
      const valid = f => f && [f.x, f.y, f.z].every(Number.isFinite) && Number.isInteger(f.turns)
      if (!Array.isArray(k?.unseen) || !ROOM_IDS.includes(k.here) || !valid(k.base)) return
      const a = k.link
      if (a && (!valid(a.other) || !exits[k.here].includes(PORTALS[a.p]) || !exits[a.id]?.includes(PORTALS[a.q]) || !Number.isFinite(a.open))) return
      here = k.here; finished = !!k.finished; base = frame(k.base.x, k.base.y, k.base.z, k.base.turns); left = Number.isInteger(k.left) ? k.left : 0; last = PORTALS[k.last]
      story?.back(here, k.story)
      unseen.clear()
      for (const id of k.unseen) if (tour.includes(id)) unseen.add(id)
      link = a && { ...a, p: PORTALS[a.p], q: PORTALS[a.q], other: frame(a.other.x, a.other.y, a.other.z, a.other.turns) }
    },
  }
}
const wet = PORTALS.find(p => p.wet)
export const width = link => Math.min(link.p.w, link.q.w, 2.8)

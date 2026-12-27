// What isn't right in the data center (docs/story-mode.md): the lifts that go where they like, the corridor that comes back
// to itself, the stairs that only go round, the walls of racks that move when one looks away. Every trick is a move from
// one place to another that looks the same, made where nothing gives it away. No DOM, no three.js (tests/datacenter.test.js).
import { CAR, PITCH, ROOMS } from './dcrooms.js'
import { WALK } from './dcwalk.js'

const ease = t => t * t * (3 - 2 * t), clamp = v => v < 0 ? 0 : v > 1 ? 1 : v
// ---------- the lifts ----------
export const DOORS = 1.3 // seconds for the doors
export function createLifts(plan, G) {
  const stops = []
  for (const l of plan.lifts) l.stops.forEach((s, n) => stops.push({ lift: l, n, s, open: 0 }))
  const solid = ({ s }) => { const e = CAR.r + CAR.gap, c = Math.cos(s.ry), d = Math.sin(s.ry), p = [[-CAR.door / 2 - .05, CAR.r - .02], [CAR.door / 2 + .05, e]].map(([u, v]) => [s.x + u * c + v * d, s.z - u * d + v * c]); return { x0: Math.min(p[0][0], p[1][0]), x1: Math.max(p[0][0], p[1][0]), z0: Math.min(p[0][1], p[1][1]), z1: Math.max(p[0][1], p[1][1]), y0: s.y, y1: s.y + CAR.dh, top: s.y + CAR.dh, slick: true, shut: true } }
  for (const p of stops) p.solid = solid(p)
  const at = (l, n) => stops.find(p => p.lift === l && p.n === n)
  const L = {
    stops, ride: null, shown: '', roll: 0, sway: 0, dark: 0, count: 0,
    openAt(id) { for (const p of stops) if (p.s.id === id) return p.open; return 1 },
    // the car one stands in with its doors open, or null
    aboard(me) { return L.ride ? null : stops.find(p => p.s.id === me.room && p.open > .8) ?? null },
    go(me) { const p = L.aboard(me); if (!p) return false; const l = p.lift, to = l.stops.length > 1 ? 1 - p.n : 0; L.ride = { lift: l, from: p, to: at(l, to), t: 0, moved: false }; L.count++; return true },
    // one frame; returns what happened: 'start', 'moved' (one is now in the other car), 'arrive', or null
    step(me, dt) {
      let did = null
      const R = L.ride
      for (const p of stops) {
        const near = Math.hypot(me.x - p.s.x, me.z - p.s.z) < 3.4 && Math.abs(me.y - p.s.y) < 1.5 && (me.room === p.s.room || me.room === p.s.id)
        const want = R ? 0 : near ? 1 : 0, was = p.open
        // (never on somebody in the doorway)
        const inside = me.x > p.solid.x0 - WALK.r && me.x < p.solid.x1 + WALK.r && me.z > p.solid.z0 - WALK.r && me.z < p.solid.z1 + WALK.r && Math.abs(me.y - p.s.y) < 1.5
        if (want < p.open && inside && !R) continue
        p.open = want > was ? Math.min(1, was + dt / DOORS) : Math.max(0, was - dt / DOORS)
      }
      L.roll = L.sway = L.dark = 0
      if (R) {
        const was = R.t, T = R.lift.ride, a = DOORS, b = DOORS + T; R.t += dt
        // (whoever stood in the doorway is taken in)
        if (R.t < a) { const c = R.from.s, k = Math.min(1, 3 * (1 - Math.exp(-dt * 5))), s = Math.sin(c.ry), q = Math.cos(c.ry), v = (me.x - c.x) * s + (me.z - c.z) * q; if (v > CAR.r - WALK.r - .05) { me.x -= s * (v - CAR.r + WALK.r + .06) * k; me.z -= q * (v - CAR.r + WALK.r + .06) * k } }
        if (was < a && R.t >= a) did = 'start'
        const t = clamp((R.t - a) / T), run = Math.min(1, t * 5) * Math.min(1, (1 - t) * 5)
        L.sway = run; L.shown = shown(R.lift, R.from.n, t)
        if (R.lift.turn === 'over') { L.roll = t < .5 ? ease(clamp(t / .46)) * Math.PI : 0; L.dark = t > .42 && t < .62 ? 1 : 0 }
        if (R.lift.turn === 'deep') L.dark = -t
        if (!R.moved && t >= .5) { R.moved = true; carry(me, R.from.s, R.to.s); did = 'moved' }
        if (R.t >= b) { L.ride = null; L.last = R.lift.id; did = 'arrive' }
      }
      for (const id in G.live) if (plan.rooms[id].car || G.live[id].lifts) G.live[id] = G.live[id].filter(s => !s.shut)
      for (const p of stops) if (p.open < .8) { const l = G.live[p.s.id] ??= []; l.push(p.solid); l.lifts = true }
      return did
    },
  }
  return L
}
// from one car to its twin: as one stood, and looked, in it
export function carry(me, a, b) {
  const d = b.ry - a.ry, c = Math.cos(d), s = Math.sin(d), x = me.x - a.x, z = me.z - a.z
  me.x = b.x + x * c + z * s; me.z = b.z - x * s + z * c; me.y += b.y - a.y; me.yaw += d; me.room = b.id
}
// what the display in the car says on the way
export function shown(l, from, t) {
  const a = l.stops[from]?.label ?? '', b = (l.stops[1 - from] ?? l.stops[0]).label
  if (l.turn === 'deep') { const k = from ? 1 - t : t; return k > .93 ? '−∞' : k < .04 ? '−4' : `−${Math.round(4 + (10 ** (k * 6.4) - 1))}` }
  if (l.turn === 'side') return t < .12 ? '−1' : ['←', '→', '↔', '¿', '−1½', '←', '−1'][Math.min(6, Math.floor(t * 7))]
  if (l.turn === 'over') return t < .3 ? a : t < .7 ? '⇅' : b
  return t < .15 ? a : t > .85 ? b : t < .5 ? '▼' : '▲'
}

// ---------- the corridor ----------
export const GANG = { loops: 3, jump: 12, unit: 6 }
// Gång 13 is as long as one goes on: northwards it comes back to where one was, until one turns round. Then the door that
// wasn't there is just ahead. Returns true when the place was changed
export function gangStep(st, me) {
  if (me.room !== 'gang') { if (me.room === 'hall') st.loops = 0; return false }
  const south = Math.cos(me.yaw) < -.35
  if (!south && me.z < 0 && me.z > -14 && st.loops < 9 && !st.found) { me.z += GANG.jump; st.loops++; return true }
  if (south && st.loops >= GANG.loops && !st.found && me.z > -14 && me.z < 16) { const n = Math.ceil((me.z + 46) / GANG.unit); me.z -= n * GANG.unit; st.found = true; return true }
  // (from the control room and back it is no longer than it ought to be)
  if (st.found && me.z > -26 && me.z < -14 && south) { me.z += 54; st.found = false; st.loops = 0; return true }
  return false
}
// ---------- the stairs ----------
export const STORY = 4.8
const Y1 = ROOMS.trapp1.y, Y4 = ROOMS.trapp4.y
// Down the one by the office one only comes to its own door again. Up it, to the lowest level of all
export function stairStep(me) {
  if (me.room !== 'trapp1' && me.room !== 'trapp4') return null
  const one = me.room === 'trapp1', d = me.y - (one ? Y1 : Y4)
  if (d < -STORY / 2) { if (one) { me.y += STORY; return 'round' } me.y += STORY + Y1 - Y4; me.room = 'trapp1'; return 'other' }
  if (d > STORY / 2) { if (!one) { me.y -= STORY; return 'round' } me.y += Y4 - Y1 - STORY; me.room = 'trapp4'; return 'other' }
  return null
}
// ---------- the white room ----------
export const VIT = { x: 27, z0: -26, z1: 34 }
export function whiteStep(me) {
  if (me.room !== 'vit') return false
  const x = me.x, z = me.z
  if (me.x > VIT.x) me.x -= VIT.x * 2; else if (me.x < -VIT.x) me.x += VIT.x * 2
  if (me.z > VIT.z1) me.z -= VIT.z1 - VIT.z0; else if (me.z < VIT.z0) me.z += VIT.z1 - VIT.z0
  return x !== me.x || z !== me.z
}
// ---------- the racks that move ----------
export function createMovers(plan, G) {
  const M = plan.rooms.hall.movers.map(m => ({ x: m.x, z: m.z, at: m.at, k: m.at, wait: 4 + (m.i * 7 + m.j * 3) % 9 }))
  const solid = m => ({ x0: m.x + m.k * PITCH - 1.4, x1: m.x + m.k * PITCH + 1.4, z0: m.z - .55, z1: m.z + .55, y0: 0, y1: 2.2, top: Infinity })
  const set = () => { G.live.hall = [...(G.live.hall ?? []).filter(s => s.shut), ...M.map(solid)] }
  set()
  return {
    all: M,
    // one that isn't looked at, with nobody near, slides over to its other place. Returns the one that began to, for its sound
    step(me, dt) {
      if (me.room !== 'hall') return null
      let began = null, moved = false
      for (const m of M) {
        const x = m.x + (m.k + (m.at - m.k) / 2) * PITCH, d = Math.hypot(me.x - x, me.z - m.z), away = -Math.sin(me.yaw) * (x - me.x) - Math.cos(me.yaw) * (m.z - me.z) < -d * .1
        if (m.k !== m.at) { if (d > 2.6) { m.k += Math.sign(m.at - m.k) * Math.min(Math.abs(m.at - m.k), dt / 2.4); moved = true } continue }
        m.wait -= dt
        if (m.wait < 0 && away && d > 3.6 && d < 22) { m.at = 1 - m.at; m.wait = 14 + (m.x * 3 + m.z) % 9; began = m }
      }
      if (moved) set()
      return began
    },
  }
}

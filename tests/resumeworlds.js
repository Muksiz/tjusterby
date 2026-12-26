// The first-person worlds built without a renderer, left and put back (tests/resume.test.js, tests/resumeoil.test.js: a file
// of its own for the refinery, which is slow to build, so that they run at the same time).
import '../scripts/lib/canvas-stub.js'
import { expect } from 'bun:test'
import * as THREE from 'three/webgpu'
import { daylight } from '../src/world/sky.js'

export const noop = () => {}, json = o => JSON.parse(JSON.stringify(o))
globalThis.addEventListener ??= noop; globalThis.removeEventListener ??= noop
globalThis.requestAnimationFrame ??= fn => setTimeout(fn, 0)
globalThis.document ??= { pointerLockElement: null }
const day = daylight(.5), cond = { tod: .5, night: day.night, twilight: day.twilight, sun: day.dir, winterK: 0, weather: { mode: 'clear', cloud: 0 }, snowFall: 0, autumn: 0, spring: 0 }
export const run = (w, n = 4) => { const cam = new THREE.PerspectiveCamera(66, 1.8, .06, 900); for (let i = 0; i < n; i++) w.update(i / 30, 1 / 30, cam, cond) }
export const make = async (file, fn, more = {}) => (await import(file))[fn]({ ...more, el: new EventTarget(), keys: { held: new Set(), fast: false }, quality: 'low', onState: noop, onSound: noop })
export const near = (a, b, by = .1) => { for (const k of ['x', 'y', 'z', 'yaw', 'pitch']) expect([k, Math.abs(a[k] - b[k]) < by]).toEqual([k, true]) }
// a world left somewhere (leave), then back where it began, then put back there: every place tells all of it anew in back(), so
// one world will do (they take seconds to build)
export function over(w, leave) {
  run(w)
  const start = json(w.keep()), first = w.state()
  leave(w); run(w)
  const at = json(w.keep()), was = w.state()
  w.back(start); run(w); near(w.state(), first)
  w.back(at); run(w); near(w.state(), was)
  return { was, at }
}

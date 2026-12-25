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
export const make = async (file, fn) => (await import(file))[fn]({ el: new EventTarget(), keys: { held: new Set(), fast: false }, quality: 'low', onState: noop, onSound: noop })
export const near = (a, b, by = .1) => { for (const k of ['x', 'y', 'z', 'yaw', 'pitch']) expect([k, Math.abs(a[k] - b[k]) < by]).toEqual([k, true]) }
// one world left somewhere, another put back there
export async function over(file, fn, leave) {
  const a = await make(file, fn)
  run(a); leave(a); run(a)
  const at = json(a.keep()), was = a.state()
  a.dispose()
  const b = await make(file, fn)
  b.back(at); run(b)
  near(b.state(), was)
  return { b, was, at }
}

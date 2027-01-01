// What the scenes in the game's own places (main.js guests) share: its renderer as the game sets it up, and time in even steps, so
// that a frame looks the same whether it is drawn by itself or after the one before it.
import * as THREE from 'three/webgpu'
import { seed } from '../lib/readback.js'

export const STEP = 1 / 60
export async function gameRenderer({ width, height }, n = 41) {
  seed(n)
  const renderer = new THREE.WebGPURenderer({ forceWebGL: true, antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(width, height)
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  await renderer.init()
  return renderer
}
// run(step) for each step up to s seconds; start() when time goes back to before what has been run
export function clockwork(start, run) {
  let at = Infinity
  return async s => {
    const to = Math.round(s / STEP)
    if (to < at) { at = 0; await start() }
    for (; at < to; at++) await run(at * STEP)
  }
}

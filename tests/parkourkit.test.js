// Sweep the instanced fittings and flume geometry through the same visibility window as bathworld.
import { test, expect } from 'bun:test'
import * as T from 'three/webgpu'
import { track, SCALE } from '../src/world/bath/courses.js'
import { surface } from '../src/world/bath/obstacles.js'
import { pontoons } from '../src/assets/bath/pontoons.js'
import { createParkour } from '../src/story/parkour.js'

test('all course batches fit, with finite transforms and the banks at the runner’s height', () => {
  const scene = new T.Scene()
  const race = { pads: createParkour({}, () => {}).pads, feet: track[0], spray: 1, elapsed: 2, flash: 0 }
  const course = pontoons(scene, race, {})
  let banks = 0
  for (const [at,p] of track.entries()) {
    race.at = at
    race.section = p.section
    course.update()
    for (const part of scene.children) {
      if (part.isInstancedMesh) {
        expect(part.count <= part.instanceMatrix.count).toBe(true)
        const data = part.instanceMatrix.array
        for (let j = 0; j < part.count*16; j++) if (!Number.isFinite(data[j])) throw Error('Bad instance at '+at)
      } else {
        const { attributes, drawRange } = part.geometry
        expect(drawRange.count <= attributes.position.count).toBe(true)
        const data = attributes.position.array
        for (let j = 0; j < drawRange.count*3; j++) if (!Number.isFinite(data[j])) throw Error('Bad flume at '+at)
        if (p.move === 'surf' && !banks) {
          const y = attributes.position.getY(4 * 8 * 6)
          expect((y-p.section.y)*SCALE).toBeCloseTo(surface(p,track[at+1],.5,-1.6))
          banks++
        }
      }
    }
  }
  expect(banks).toBe(1)
  course.dispose()
})

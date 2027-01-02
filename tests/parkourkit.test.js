// Sweep the instanced tiles, the passages and the ramps through the same visibility window as bathworld.
import { test, expect } from 'bun:test'
import * as T from 'three/webgpu'
import { ROOMS } from '../src/world/bath/bathplan.js'
import { track, ramps, SCALE, sections, PASSAGE, HALF_WIDTH } from '../src/world/bath/courses.js'
import { pontoons } from '../src/assets/bath/pontoons.js'
import { createParkour } from '../src/story/parkour.js'

const fake = more => ({ sections, ramps, frame: sections[0], ...more })
test('all course batches fit, with finite transforms, and the ramps of the room are in view', () => {
  const scene = new T.Scene(), race = fake({ pads: createParkour({}, () => {}).pads, feet: track[0], spray: 1, elapsed: 2, flash: 0 })
  const course = pontoons(scene, race, {}), ridges = scene.children.find(c => c.isGroup)
  for (const [at, p] of track.entries()) {
    Object.assign(race, { at, next: Math.min(at + 1, track.length - 1), frame: p.section })
    course.update()
    for (const part of scene.children) {
      if (!part.isInstancedMesh) continue
      expect(part.count <= part.instanceMatrix.count).toBe(true)
      const data = part.instanceMatrix.array
      for (let j = 0; j < part.count*16; j++) if (!Number.isFinite(data[j])) throw Error('Bad instance at '+at)
    }
    if (p.kind === '^') expect(ridges.children.filter(m => m.visible && m.userData.section === p.section).length).toBe(ramps.filter(r => r.from === at).length)
  }
  course.dispose()
})

test('the lawn reaches all three active rooms and both sides of each passage, including after a restart', () => {
  const race = fake(), seen = new Set()
  const rooms = Object.fromEntries(sections.map(s => [s.room, { group: new T.Group() }]))
  const course = pontoons(new T.Scene(), race, rooms)
  const indoors = (x, z) => course.footprints.some(b => Math.abs(x-b.x) < b.z && Math.abs(z-b.y) < b.w)
  for (const origin of [...sections, sections[0], sections[1]]) {
    race.frame = origin
    course.show(seen, {}, () => {})
    expect(course.footprints.filter(b => b.z > 0).length).toBe(2*seen.size - 1)
    for (const id of seen) {
      const [west, east, north, south] = ROOMS[id].box, { x, z } = rooms[id].group.position
      const mid = x + (west + east)/2
      expect(indoors(mid, z+north+.01)).toBe(true)
      expect(indoors(mid, z+south-.01)).toBe(true)
      expect(indoors(mid, z+north-.01)).toBe(false)
      expect(indoors(mid, z+south+.01)).toBe(false)
      const r = sections.find(s => s.room === id)
      if (r.index <= origin.index && r.exit !== null) {
        const path = x + east + PASSAGE/2
        expect(indoors(path, z+r.exit)).toBe(true)
        for (const sign of [-1, 1]) expect(indoors(path, z+r.exit + sign*(HALF_WIDTH+.1))).toBe(false)
      }
    }
  }
  // Old pool and lawn visible across the canal in the first surf section.
  expect(indoors(10, -70)).toBe(false)
  expect(indoors(10, -50)).toBe(false)
  course.dispose()
})

test('the next room stands on its own site from the middle of the passage, and the runner sees no jump at the doorway', () => {
  const run = createParkour({}, () => {}), me = {}
  me.legs = {}; run.attach(me)
  for (const r of sections.slice(0, -1)) {
    const east = (ROOMS[r.room].box[1] + r.dx) * SCALE
    me.x = east + 1; expect(run.frame).toBe(r)
    me.x = east + PASSAGE * SCALE - 1; expect(run.frame).toBe(sections[r.index + 1])
    me.x = east + PASSAGE * SCALE + 1; expect(run.frame).toBe(sections[r.index + 1])
  }
})

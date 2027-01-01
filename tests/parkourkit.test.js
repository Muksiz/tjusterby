// Sweep the instanced fittings and flume geometry through the same visibility window as bathworld.
import { test, expect } from 'bun:test'
import * as T from 'three/webgpu'
import { ROOMS } from '../src/world/bath/bathplan.js'
import { track, SCALE, sections, PASSAGE, HALF_WIDTH } from '../src/world/bath/courses.js'
import { surface } from '../src/world/bath/obstacles.js'
import { pontoons } from '../src/assets/bath/pontoons.js'
import { createParkour } from '../src/story/parkour.js'

test('all course batches fit, with finite transforms and the banks at the runner’s height', () => {
  const scene = new T.Scene()
  const race = { sections, pads: createParkour({}, () => {}).pads, feet: track[0], spray: 1, elapsed: 2, flash: 0 }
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

test('the lawn reaches all three active rooms and both sides of each passage, including after a restart', () => {
  const race = { sections }, seen = new Set()
  const rooms = Object.fromEntries(sections.map(s => [s.room, { group: new T.Group() }]))
  const course = pontoons(new T.Scene(), race, rooms)
  const indoors = (x, z) => course.footprints.some(b => Math.abs(x-b.x) < b.z && Math.abs(z-b.y) < b.w)
  for (const origin of [...sections, sections[0], sections[1]]) {
    race.section = origin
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

test('the town changes frame inside the tunnel and holds steady through the next doorway', () => {
  const race = { sections }, course = pontoons(new T.Scene(), race, {})
  for (const [i, r] of sections.entries()) {
    race.section = r
    race.at = r.end - 2
    expect(course.frame).toBe(r)
    race.at++
    expect(course.frame).toBe(sections[i+1] ?? r)
    if (r.exit === null) break
    const through = course.frame
    const distance = ROOMS[through.room].box[0] - (track[race.at].x / SCALE - through.dx)
    expect(distance).toBeGreaterThan(1)
    expect(distance).toBeLessThan(PASSAGE - 1)
    race.at++
    race.section = track[race.at].section
    expect(course.frame).toBe(through)
  }
  course.dispose()
})

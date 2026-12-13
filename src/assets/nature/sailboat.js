// Cruising yacht, bow along +x, waterline at y = 0.
import * as THREE from 'three/webgpu'
import { standardMat } from '../../world/material.js'
import { part, merge, box, cyl, mesh } from '../../world/kit.js'
import { hull, panels, rod } from './hull.js'

export const HULLS = [0xf4f1ea, 0x2b5d8a, 0xc8312a, 0x1f3a2e]

// Horizontal cloth panels narrow towards the head. Both sails fill to the same side.
function sail(foot, clew, top, height) {
  function point(u, v) {
    const x = foot + (clew - foot) * u
    return [x + (top - x) * v, 2 + height * v, .54 * Math.sin(Math.PI * u) * (1 - v)]
  }
  const parts = []
  let bottom = 0
  for (const [upper, color] of [[.13, 0xfffcf2], [.17, 0x235384], [.19, 0xfffcf2], [.21, 0xf05e32], [1, 0xfffcf2]]) {
    const faces = []
    for (let i = 0; i < 6; i++) {
      const a = i / 6, b = (i + 1) / 6
      faces.push(...point(a, bottom), ...point(b, bottom), ...point(a, upper))
      if (upper < 1) faces.push(...point(b, bottom), ...point(b, upper), ...point(a, upper))
    }
    parts.push(panels(faces, color))
    bottom = upper
  }
  return parts
}

export function sailboat(color) {
  const cream = 0xfffaf0, navy = 0x193953, steel = 0xabbac1
  const parts = hull(-3.5, 4.7, color, color === HULLS[0] ? navy : cream)
  parts.push(
    part(box(3, .35, 1.65), cream, { x: -.39, y: .8 }),
    part(box(2.78, .29, 1.56), navy, { x: -.45, y: 1.15 }),
    part(box(2.94, .12, 1.71), cream, { x: -.45, y: 1.44 }),
    part(box(.72, .08, .74), 0x93603c, { x: -.9, y: 1.56 }),
    part(cyl(.064, .105, 10.44, 8), steel, { x: .8, y: 1.56 }),
    rod([.8, 1.91, 0], [-2.9, 1.91, 0], .09, navy),
    rod([.8, 11.55, 0], [4.52, .8, 0], .021, steel),
    rod([.8, 11.55, 0], [-3.36, .8, 0], .021, steel),
  )
  for (const s of [-1, 1]) {
    for (const x of [-1.8, -.92, -.04, .9]) parts.push(part(box(.1, .3, .09), cream, { x, y: 1.15, z: s * .77 }))
    parts.push(rod([.8, 7.6, 0], [.45, .8, s * 1.08], .022, steel))
  }
  const cloth = merge([
    ...sail(.73, -2.82, .73, 9.4),
    ...sail(1.02, 4.06, 1.02, 8.55),
    panels([.8, 11.94, 0, -.54, 11.74, .14, .8, 11.54, 0], 0xf14829),
  ])
  const grp = new THREE.Group()
  grp.add(mesh(merge(parts)), mesh(cloth, standardMat({ vertexColors: true, side: THREE.DoubleSide, roughness: .8 })))
  return grp
}

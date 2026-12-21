// The game's models use node materials, which WebGL cannot draw: give every part a plain one that looks the same.
import { T } from './workshop.js'

const PLAIN = ['map', 'alphaMap', 'vertexColors', 'transparent', 'opacity', 'side', 'depthWrite', 'flatShading', 'roughness', 'metalness']
export function forFilm(group, { shadows = false } = {}) {
  const cache = new Map()
  group.traverse((o) => {
    if (!o.material?.isNodeMaterial) return
    if (!cache.has(o.material)) {
      const from = o.material,
        m = new T.MeshStandardMaterial()
      m.color.copy(from.color)
      for (const k of PLAIN) if (from[k] !== undefined && from[k] !== null) m[k] = from[k]
      if (from.emissive) m.emissive.copy(from.emissive)
      m.emissiveIntensity = from.emissive?.getHex() ? 0.7 : 0
      cache.set(from, m)
    }
    o.material = cache.get(o.material)
    o.castShadow = shadows
  })
  return group
}

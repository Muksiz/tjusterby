// The simhall's water (issue #427), one mesh a room. The pools at one height share a mirrored picture (bathworld.js picks
// the height that matters most and draws it from under the surface, looking up); the rest mirror the room's own picture.
// What lies in the water shows through a copy of the frame,
// bent by the waves; the slant decides how much is mirror and how much is window. From below the same surface is a round
// window to the room above, and a mirror of the pool outside it, as it is for a diver.
import * as THREE from 'three/webgpu'
import { attribute, cameraPosition, cameraViewMatrix, float, frontFacing, mix, positionWorld, screenUV, smoothstep, texture, uniform, renderGroup, varying, vec2, vec3, vec4, viewportSharedTexture, select } from 'three/tsl'
import { RIPPLE_N, RIPPLE_SPAN } from '../../world/ripples.js'
import { BathMaterial, WATERS } from './surfaces.js'
import { MURK } from './skins.js'
import { triangulate } from './kit.js'

export function createWater(S, { ripples = null, mirror = null, bent = true } = {}) {
  const map = new THREE.DataTexture(ripples?.slopes ?? new Uint8Array(RIPPLE_N * RIPPLE_N * 4).fill(128), RIPPLE_N, RIPPLE_N, THREE.RGBAFormat)
  map.magFilter = map.minFilter = THREE.LinearFilter
  map.needsUpdate = true
  const origin = uniform(new THREE.Vector2()).setGroup(renderGroup), { time } = S.uniforms
  const way = varying(attribute('still', 'vec4')) // calm, bubbles, the pool's colour's density, -
  const mk = varying(attribute('murk', 'vec4'))
  const p = positionWorld.xz, off = positionWorld.sub(cameraPosition), dist = off.length()
  const slope = (k, vx, vz) => texture(S.waveTex, p.mul(k).add(vec2(time.mul(vx), time.mul(vz)))).rg.sub(.5).mul(2)
  // long swells, small waves, and the boil of a bubble pool; far off they are finer than a pixel and lie down
  const boil = way.y.mul(2)
  const waves = slope(.071, .006, .004).mul(.05).add(slope(.19, -.013, .017).mul(.05)).add(slope(.53, .031, -.022).mul(.03)).mul(way.x.mul(2))
    .add(slope(.42, .13, .21).add(slope(.61, -.19, .11)).mul(boil).mul(.32))
  const at = p.sub(origin).div(RIPPLE_SPAN), rings = texture(map, at).rg.sub(.502).mul(select(at.x.greaterThan(0).and(at.x.lessThan(1)).and(at.y.greaterThan(0)).and(at.y.lessThan(1)), 1, 0))
  const tilt = waves.add(rings.mul(1.5)).toVar(), n = vec3(tilt.x.negate(), 1, tilt.y.negate()).normalize().toVar()
  const m = new BathMaterial({ color: 0, roughness: .075, metalness: 0, side: THREE.DoubleSide, transparent: true, depthWrite: false })
  m.forceSinglePass = true
  const v = off.div(dist), up = select(frontFacing, 1, -1), cos = v.dot(n).abs().toVar()
  m.normalNode = cameraViewMatrix.mul(vec4(n.mul(up), 0)).xyz.normalize()
  // (the farther off, the less of the picture a wave shifts)
  const near = float(1).div(dist.mul(.55).add(1)), bend = tilt.mul(near)
  const seen = bent ? viewportSharedTexture(screenUV.add(vec2(bend.x, bend.y).mul(.42)).clamp(.001, .999)).rgb : null
  const soft = S.mirrored(v.reflect(n), .1)
  // (the mirror fades in and out as it moves between the heights: never a blink)
  const mirrored = mirror ? select(positionWorld.y.sub(S.uniforms.mirrorY).abs().lessThan(.05), mix(soft, texture(mirror, vec2(screenUV.x, screenUV.y.oneMinus()).add(vec2(tilt.x, tilt.y).mul(near.mul(.5).add(.12))).clamp(.001, .999)).level(way.y.mul(2)).rgb, S.uniforms.mirror), soft) : soft
  const F = cos.oneMinus().max(0).pow(5).mul(.95).add(.045)
  // from under: past 48 degrees off straight up all of it is mirror, and what it mirrors is the pool
  const window = smoothstep(.6, .72, cos), pool = mk.rgb.mul(mk.rgb).mul(S.irradiance).mul(.5).add(S.net(p.mul(1.4)).mul(.05).mul(S.irradiance))
  const foam = smoothstep(.62, .95, texture(S.waveTex, p.mul(.9).add(vec2(time.mul(.24), time.mul(-.17)))).r.add(texture(S.waveTex, p.mul(1.7).sub(vec2(time.mul(.2), time.mul(.31)))).g).mul(.62)).mul(way.y)
  const lit = S.irradiance.mul(.33)
  if (bent) {
    const above = mix(mix(seen, mirrored, F), lit, foam.mul(.75)), below = mix(pool, seen, window)
    m.emissiveNode = select(frontFacing, above, below)
    m.opacityNode = float(1)
  } else {
    m.emissiveNode = select(frontFacing, mix(mirrored, lit, foam.mul(.75)), pool)
    m.opacityNode = select(frontFacing, F.max(foam.mul(.75)), window.oneMinus().mul(.9))
    m.premultipliedAlpha = false
  }
  m.colorNode = vec4(0, 0, 0, 1)
  m.lightsNode = S.lights
  return {
    material: m, map,
    // the surfaces of a room's pools
    mesh(pools, probe) {
      const pos = [], still = [], murk = [], col = []
      for (const q of pools) {
        const [r, g, b, a] = MURK[q.murk]
        for (const [x, z] of triangulate(q.outline, q.holes)) { pos.push(x, q.level, z); col.push(0, 0, 0, 2184); still.push(Math.min(255, q.calm * 127), (q.bubbles ?? 0) * 255, 0, 255); murk.push(r * 255, g * 255, b * 255, a * 510) }
      }
      const g = new THREE.BufferGeometry(), count = pos.length / 3, nor = new Float32Array(pos.length)
      for (let i = 1; i < nor.length; i += 3) nor[i] = 1
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2))
      g.setAttribute('still', new THREE.BufferAttribute(Uint8Array.from(still), 4, true)); g.setAttribute('murk', new THREE.BufferAttribute(Uint8Array.from(murk), 4, true))
      // (its own fourth colour: that it lies in no water, as kit.js weld has it)
      g.setAttribute('color', new THREE.BufferAttribute(Uint16Array.from(col), 4, true))
      g.computeBoundingSphere()
      probe(g)
      const mesh = new THREE.Mesh(g, m)
      mesh.name = 'water'; mesh.renderOrder = 5; mesh.receiveShadow = true; mesh.layers.set(WATERS)
      return mesh
    },
    // the rings round the swimmer, sent when they have moved
    send() { map.needsUpdate = true; origin.value.set(ripples.ox, ripples.oz).multiplyScalar(RIPPLE_SPAN / RIPPLE_N) },
    dispose() { map.dispose(); m.dispose() },
  }
}

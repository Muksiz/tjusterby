// Rain and mist use world-space geometry so terrain and scenery occlude them.
import * as THREE from 'three/webgpu'
import { uniform, renderGroup, attribute, float, vec3, uv, positionGeometry, varying,
  fract, length, smoothstep, sin, cameraPosition, distance, abs, max, dot } from 'three/tsl'
import { rng, clamp } from './geo.js'
import { mistBanks } from './weather.js'

const U = v => uniform(v).setGroup(renderGroup)
function instances(points, shape, side = THREE.DoubleSide) {
  const geo = new THREE.InstancedBufferGeometry()
  geo.index = shape.index
  geo.attributes = shape.attributes
  geo.setAttribute('origin', points)
  geo.instanceCount = points.count
  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, side })
  mat.forceSinglePass = true
  const mesh = new THREE.Mesh(geo, mat)
  mesh.frustumCulled = false
  mesh.renderOrder = 5
  return { mesh, mat, p: attribute('origin', 'vec4') }
}

// Each drop knows where it lands. Reuse its position and clock for the expanding
// ring. Replant at the top of the next fall, in phase order so only the few
// landing this frame need new ground samples.
export function rainField() {
  const count = 5200, rand = rng(7613)
  const data = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4)
  const drops = instances(data, new THREE.PlaneGeometry()), rings = instances(data, new THREE.PlaneGeometry())
  const phase = U(0), span = U(100), right = U(new THREE.Vector3()), strength = U(0), brightness = U(1)
  const p = drops.p, age = fract(phase.sub(p.w)), fall = max(0, float(.9).sub(age))
  const d = distance(p.xyz, cameraPosition)
  const size = d.mul(.001).add(.012)
  const alpha = smoothstep(.015, .12, age).mul(strength)
  const tail = positionGeometry.y.add(.5)
  drops.mat.positionNode = p.xyz.add(vec3(-.14, 1, .035).mul(fall.mul(span).add(tail.mul(size).mul(14))))
    .add(right.mul(positionGeometry.x.mul(size)))
  drops.mat.colorNode = vec3(.64, .79, .96).mul(brightness)
  drops.mat.opacityNode = varying(alpha.mul(float(1).sub(smoothstep(.88, .91, age)))).mul(uv().y.mul(-.69).add(.79))
  const ripple = fract(phase.sub(rings.p.w)).sub(.9).mul(10)
  const radius = max(0, ripple.mul(.37).add(.06))
  rings.mat.positionNode = rings.p.xyz.add(vec3(positionGeometry.x, 0, positionGeometry.y).mul(radius.mul(2)))
  rings.mat.colorNode = drops.mat.colorNode
  const circle = abs(length(uv().sub(.5)).sub(.39))
  rings.mat.opacityNode = varying(smoothstep(0, .08, ripple).mul(float(1).sub(ripple)).mul(strength))
    .mul(float(1).sub(smoothstep(.015, .1, circle)))
  const centre = new THREE.Vector3(), previous = new THREE.Vector3()
  let cursor = 0, n = 0, extent = 0
  function plant(i) {
    const x = centre.x + rand.range(-.5, .5) * extent
    const z = centre.z + rand.range(-.5, .5) * extent
    data.setXYZW(i, x, landing(x, z) + .075, z, i / n)
  }
  let landing
  function update(dt, eye, at, dist, ground, rain, night, low) {
    const num = low ? 1450 : count
    centre.copy(eye).lerp(at, .63)
    const width = clamp(dist * 1.24, 42, 6400)
    const reset = n !== num || previous.distanceToSquared(centre) > width * width * .09 ||
      landing !== ground || Math.abs(width - extent) > width * .3
    previous.copy(centre)
    landing = ground
    extent = width
    right.value.set(eye.z - at.z, 0, at.x - eye.x).normalize()
    span.value = Math.max(width * .86, eye.y * 1.24)
    strength.value = rain * (low ? .65 : .41)
    brightness.value = 1 - .8 * night
    phase.value = (phase.value + dt * .79) % 1
    const end = Math.floor(phase.value * num)
    if (reset) {
      n = drops.mesh.geometry.instanceCount = rings.mesh.geometry.instanceCount = num
      for (let i = 0; i < n; i++) plant(i)
    } else {
      // Recycle in batches. The first 1.5% of each fall is invisible.
      if ((end - cursor + n) % n < n * .012) return
      do { cursor = (cursor + 1) % n; plant(cursor) } while (cursor !== end)
    }
    cursor = end
    data.needsUpdate = true
  }
  return { drops: drops.mesh, rings: rings.mesh, update }
}

export function mistField(rect, ground, morning) {
  const banks = mistBanks(rect, ground, morning)
  const origins = new THREE.InstancedBufferAttribute(new Float32Array(banks.length * 4), 4)
  const heights = new THREE.InstancedBufferAttribute(new Float32Array(banks.length), 1)
  banks.forEach((b, i) => { origins.setXYZW(i, b.x, b.y, b.z, b.width); heights.setX(i, b.height) })
  // A low ellipsoid per wisp. Both the footprint and the slow breeze are in map
  // coordinates, so even a steep tilt leaves the bank over the same ground.
  const { mesh, mat, p } = instances(origins, new THREE.IcosahedronGeometry(1, 1), THREE.FrontSide)
  mesh.geometry.setAttribute('thickness', heights)
  const time = U(0), amount = U(0), height = attribute('thickness')
  const radii = vec3(p.w.mul(.5), height.mul(.5), height.mul(2))
  const drift = sin(time.mul(.17).add(p.x)).mul(6)
  const centre = p.xyz.add(vec3(drift, 0, drift.mul(.28)))
  mat.positionNode = centre.add(positionGeometry.mul(radii))

  // In unit-sphere space the closest approach of the sight line to the
  // centre gives a soft density profile, without sampling a volume texture.
  const local = varying(positionGeometry)
  const ray = local.sub(varying(cameraPosition.sub(centre).div(radii))).normalize()
  const closest = local.sub(ray.mul(dot(local, ray)))
  const density = max(0, float(1).sub(dot(closest, closest)))
  const fade = varying(smoothstep(30, 115, distance(p.xyz, cameraPosition)))
  mat.colorNode = vec3(.94, .81, .78)
  mat.opacityNode = density.pow(4).mul(fade).mul(amount)
  return {
    mesh,
    update(clock, mist, low) {
      time.value = clock
      amount.value = mist * (low ? .63 : .42)
      mesh.geometry.instanceCount = low ? Math.ceil(banks.length * .55) : banks.length
    },
  }
}

export function precipitation(group) {
  let rain, fog, lastMorning, lastBoard
  return (weather, dt, clock, eye, at, dist, rect, ground, night, low, reduce) => {
    const raining = !reduce && weather.rain > .001
    if (raining && !rain) {
      rain = rainField()
      group.add(rain.drops, rain.rings)
    }
    if (rain) {
      rain.drops.visible = raining
      rain.rings.visible = raining && dist < 450
      if (raining) rain.update(dt, eye, at, dist, ground, weather.rain, night, low)
    }
    if (weather.mist > .001 && (lastMorning !== weather.morning || lastBoard !== rect)) {
      if (fog) {
        group.remove(fog.mesh)
        fog.mesh.geometry.dispose()
        fog.mesh.material.dispose()
      }
      lastMorning = weather.morning
      lastBoard = rect
      fog = mistField(rect, ground, lastMorning)
      group.add(fog.mesh)
    }
    if (fog) {
      fog.mesh.visible = weather.mist > .001
      if (fog.mesh.visible) fog.update(clock, weather.mist, low)
    }
  }
}

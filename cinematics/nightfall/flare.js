// Nightfall's two flare stacks. Integrate the luminous gas and the soot in front of it along each camera ray.
import * as T from 'three/webgpu'
import { Fn, Loop, cameraPosition, exp, float, mix, normalize, positionWorld, smoothstep, texture3D, vec3, vec4 } from 'three/tsl'
import { rng } from '../../src/world/geo.js'

export function flares({ air, scene, stacks }) {
  const rand = rng(5149), size = 64
  const volume = new T.Data3DTexture(Uint8Array.from({ length: 4 * size ** 3 }, () => rand() * 256), size, size, size)
  volume.wrapS = volume.wrapT = volume.wrapR = T.RepeatWrapping
  volume.minFilter = volume.magFilter = T.LinearFilter
  volume.needsUpdate = true
  const noise = p => texture3D(volume, p.div(size)).level(0).xyz.sub(.5)
  stacks.forEach(({ x, y, z }, i) => {
    const m = air.material()
    m.transparent = true
    m.depthWrite = false
    m.premultipliedAlpha = true
    m.colorNode = Fn(() => {
      const flow = air.u.time.add(i * 19).mul(10), ray = normalize(positionWorld.sub(cameraPosition))
      const p = positionWorld.sub(vec3(x, y - .35, z)).toVar()
      const light = vec3(0).toVar(), through = float(1).toVar()
      // A jet rises vertically from the nozzle, then rolls over in the wind. Successively finer eddies
      // travel at different speeds, shearing off tongues of flame at the outside of the plume.
      Loop(72, () => {
        const h = p.y.max(0), bend = h.mul(h).mul(.023)
        const axis = p.sub(vec3(bend, 0, bend.mul(-.61)))
        const advect = axis.sub(vec3(0, flow, 0))
        const billow = noise(advect.mul(.22))
        const fold = noise(advect.mul(.53).add(billow.mul(1.5)).add(vec3(0, flow.mul(.09), 0)))
        const curl = noise(advect.mul(1.21).add(fold.mul(1.4))).x
        const fine = noise(advect.mul(2.46).add(curl.mul(1.7)))
        const rough = billow.mul(1.05).add(fold.mul(.66)).add(curl.mul(.38)).add(fine.mul(.24))
        const spread = smoothstep(0, 7, h)
        const radius = spread.mul(2.7).add(.84)
        const radial = axis.xz.div(radius).add(rough.xz.mul(spread.add(.24))).length()
        const density = radial.oneMinus().add(rough.y.mul(.44).mul(spread.add(.3))).sub(h.mul(.042))
        const mask = smoothstep(0, .45, p.y).mul(smoothstep(23, 16, h))
        const flame = smoothstep(.015, .225, density).mul(mask)
        const heat = smoothstep(.01, .78, density.add(.11).sub(h.mul(.014)))
        const hot = mix(vec3(2.8, .23, .008), vec3(5, 2.45, .47), heat.mul(heat))
        const gas = mix(vec3(.23, .56, 2.2), hot, smoothstep(.1, 1.65, h))
        const soot = smoothstep(.1, .6, radial.oneMinus().add(rough.z)).mul(mask).mul(smoothstep(5, 17, h)).mul(.22)
        const transmission = exp(flame.mul(-.49).sub(soot))
        light.addAssign(gas.mul(flame).add(vec3(.16, .075, .042).mul(soot)).mul(through))
        through.mulAssign(transmission)
        p.addAssign(ray.mul(.49))
      })
      return vec4(light, through.oneMinus())
    })()
    const jet = new T.Mesh(new T.BoxGeometry(25, 24, 21), m)
    jet.position.set(x + 5.5, y + 11.5, z - 3.2)
    jet.renderOrder = 7
    scene.add(jet)
  })
}

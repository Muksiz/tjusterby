// Per-pass values shared by the static trees, terrain and roads on both boards.
import { uniform, renderGroup, If, smoothstep, mix, vec3, diffuseColor, roughness } from 'three/tsl'

export const spring = uniform(0).setGroup(renderGroup)
export const autumn = uniform(0).setGroup(renderGroup)
export const wet = uniform(0).setGroup(renderGroup)

// Both the airport instances and all three forest LODs use LEAVES. In linear
// colour only birches have red above .14 and green well above red. Their four
// existing swatches keep each tree the same colour at every viewing distance.
export function foliage() {
  If(autumn.add(spring).greaterThan(.001), () => {
    const c = diffuseColor.rgb
    const birch = smoothstep(.13, .15, c.r).mul(smoothstep(.04, .11, c.g.sub(c.r)))
    const amber = mix(vec3(.64, .074, .015), vec3(1, .40, .018), smoothstep(.15, .235, c.r))
    const yellow = mix(amber, vec3(.91, .68, .065), smoothstep(.235, .34, c.r))
    const buds = mix(vec3(.24, .61, .095), vec3(.79, .93, .38), smoothstep(.14, .34, c.r))
    diffuseColor.rgb.assign(mix(mix(c, yellow, autumn.mul(birch)), buds, spring.mul(birch)))
  })
}

export function seasonalGround(terrain) {
  if (terrain) If(autumn.add(spring).greaterThan(.001), () => {
    const c = diffuseColor.rgb
    const grass = smoothstep(.025, .13, c.g.sub(c.b)).mul(smoothstep(-.075, .05, c.g.sub(c.r)))
    const straw = vec3(c.g.mul(1.09), c.g.mul(.69), c.b.mul(.68))
    const meadow = c.mul(vec3(.73, 1.19, 1.52))
    diffuseColor.rgb.assign(mix(mix(c, straw, grass.mul(autumn).mul(.9)), meadow, grass.mul(spring)))
  })
  diffuseColor.rgb.mulAssign(wet.mul(terrain ? -.3 : -.43).add(1))
}

export function wetSurface(terrain) {
  roughness.assign(mix(roughness, terrain ? .53 : .22, wet))
}

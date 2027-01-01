// What the cars and the bus are made of besides their paint: window glass that mirrors the sky, dull rubber and bright
// rims, all in one material, told apart by their colours (so no more meshes are drawn). Their models have windows and
// tyres in one black (DARK): glazed() gives the windows a black of their own first. Used by kit.js MAT.vcCar.
import * as THREE from 'three/webgpu'
import { attribute, diffuseColor, diffuseContribution, float, mix, roughness, specularColorBlended, step, varying, vec3 } from 'three/tsl'

export const DARK = 0x2b2e31, PANE = 0x1d2b38, RIMS = [0xa7adb1, 0xbfc7cc]

const rgb = hex => new THREE.Color(hex)
const same = (c, hex) => { const k = rgb(hex); return step(c.sub(vec3(k.r, k.g, k.b)).length(), .004) }

export function coated(m) {
  m.fx.coat = {
    key: 'coat',
    variants() {
      const c = varying(attribute('color', 'vec3')), glass = same(c, PANE), rubber = same(c, DARK), metal = same(c, RIMS[0]).add(same(c, RIMS[1]))
      const plain = float(1).sub(glass).sub(rubber).sub(metal)
      // (bright metal keeps part of its own grey, or a dull sky would turn it black)
      roughness.assign(roughness.mul(plain).add(glass.mul(.06)).add(rubber.mul(.9)).add(metal.mul(.3)))
      specularColorBlended.assign(mix(mix(mix(specularColorBlended, diffuseColor.rgb.mul(.9), metal), vec3(.09, .1, .11), glass), vec3(.03), rubber))
      diffuseContribution.assign(diffuseContribution.mul(plain.add(rubber.mul(1.3)).add(glass).add(metal.mul(.6))))
    },
  }
  return m
}

// A model's windows: what is DARK in it between two heights (its own units) gets PANE. Changes geo and returns it
export function glazed(geo, from, to = Infinity) {
  const { position, color } = geo.attributes, dark = rgb(DARK), pane = rgb(PANE), at = geo.index ? i => geo.index.getX(i) : i => i
  for (let t = 0, n = (geo.index ?? position).count; t < n; t += 3) {
    const v = [at(t), at(t + 1), at(t + 2)], y = (position.getY(v[0]) + position.getY(v[1]) + position.getY(v[2])) / 3
    if (y < from || y > to || v.some(i => Math.abs(color.getX(i) - dark.r) + Math.abs(color.getY(i) - dark.g) + Math.abs(color.getZ(i) - dark.b) > 1e-4)) continue
    for (const i of v) color.setXYZ(i, pane.r, pane.g, pane.b)
  }
  return geo
}

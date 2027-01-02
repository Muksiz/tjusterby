// The cabin's handful of materials, one for each of the Builder's lists (kit.js), indoors and out.
import { attribute, diffuseColor, mix, normalView, positionViewDirection, renderGroup, uniform, vec3 } from 'three/tsl'
import * as THREE from 'three/webgpu'

export function cabinMaterials(S) {
  const lit = uniform(1).setGroup(renderGroup), fire = uniform(1).setGroup(renderGroup), made = new Map(), kept = (k, f) => { if (!made.has(k)) made.set(k, f()); return made.get(k) }
  const color = attribute('color', 'vec4').rgb, finish = attribute('finish', 'vec4')
  const MAKE = {
    // (both sides throw shadows: the walls are single sheets, and through the outer ones, seen from behind, the sun lit the inner)
    solid: outside => S.mat({ outside, shadowSide: THREE.DoubleSide }),
    leaf: outside => S.mat({ leafy: true, relief: false, outside }),
    // thin glass: clear but where one looks along it, coloured as deep as its colour
    glass(outside) {
      const m = S.plain({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexColors: true, roughness: .06 }), deep = color.r.max(color.g).max(color.b).sub(color.r.min(color.g).min(color.b)), edge = normalView.dot(positionViewDirection).abs().oneMinus()
      m.forceSinglePass = true; m.surfaceRough = finish.y.max(.05); m.roughnessNode = m.surfaceRough
      m.opacityNode = deep.mul(.75).add(.07).add(edge.pow(3).mul(.5)).add(finish.y.sub(.06).max(0)).clamp(0, .92)
      return S.light(m, outside)
    },
    // shines by itself: its colour, as strong as its finish says (over a half: the lamps'; the embers glow with the fire)
    glow() { const m = new THREE.MeshBasicNodeMaterial({ fog: false }); m.colorNode = color.mul(finish.y).mul(mix(lit, fire, finish.y.lessThan(.85).select(1, 0))).mul(3); return m },
    // a lampshade: cloth or paper lit from within
    shade(outside) { const m = S.mat({ leafy: true, outside }); m.emissiveNode = diffuseColor.rgb.mul(vec3(1, .66, .34)).mul(lit).mul(1.5); return m },
  }
  MAKE.small = MAKE.solid
  return {
    lit, fire, shot: 0,
    of: (list, outside) => kept((list === 'small' ? 'solid' : list) + (list === 'glow' ? '' : +outside), () => MAKE[list](outside)),
    get trees() { return { solid: this.of('solid', true), leaf: this.of('leaf', true) } },
  }
}

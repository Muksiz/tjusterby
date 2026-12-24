// The parts of the map that aren't open yet, black in the view from above (story/regions.js darkness() says where).
// Not a sheet over the map but part of the scene's fog, so it goes by where each thing stands: a house in the light is whole
// though the land behind it is dark, and a chimney in the dark doesn't stick up into the light. One sample of a small
// texture, no draw call, no pass; with nothing dark from the start (developer mode, tools) not even that. And what stands
// wholly in the dark isn't drawn at all (darkcull.js). index.js
import * as THREE from 'three/webgpu'
import { Fn, float, mix, output, positionWorld, reference, renderGroup, smoothstep, texture, uniform, vec2, vec4, positionView } from 'three/tsl'
import { RECT, allDark, darkAt } from '../story/regions.js'
import { createDarkCull } from './darkcull.js'

// (the materials that take no fog ask for it too: there is one map)
const on = uniform(0).setGroup(renderGroup), map = texture(new THREE.DataTexture(new Uint8Array(1), 1, 1, THREE.RedFormat, THREE.UnsignedByteType))
const uvAt = positionWorld.xz.sub(vec2(RECT.x0, RECT.z0)).div(vec2(RECT.x1 - RECT.x0, RECT.z1 - RECT.z0))
let used = false
// how much of a fragment is seen, 1..0: for what shines without fog
export const lit = () => used ? float(1).sub(map.sample(uvAt).r.mul(on)) : float(1)

// dark: darkness() as the map is built (null: this scene never has any). Before the materials that ask lit()
export function createUnseen(scene, dark = null) {
  let shown = false
  const all = allDark(dark), cull = dark && createDarkCull(scene, all, dark)
  used = !!dark
  on.value = 0
  if (used) {
    map.value.dispose()
    map.value = new THREE.DataTexture(dark.data, dark.w, dark.h, THREE.RedFormat, THREE.UnsignedByteType)
    map.value.magFilter = map.value.minFilter = THREE.LinearFilter // (past its edges as at them)
    map.value.needsUpdate = true
    const own = (name, type) => reference(name, type, scene.fog).setGroup(renderGroup)
    const haze = smoothstep(own('near', 'float'), own('far', 'float'), positionView.z.negate())
    scene.fogNode = Fn(() => vec4(mix(output.rgb, own('color', 'color'), haze).mul(lit()), output.a))()
  }
  return {
    // each frame; whether it was turned on or off just now
    show(yes) {
      yes &&= used
      const turned = yes !== shown
      shown = yes; on.value = +shown
      if (shown) cull.step(); else if (turned) cull.clear()
      return turned
    },
    // whether a place is in the dark now
    at: (x, z) => shown && darkAt(dark, x, z) > .6,
    // whether it is all black there now
    black: (x, z) => shown && darkAt(dark, x, z) > .99,
    // whether all of a box is black now
    all: (x0, z0, x1, z1) => shown && all(x0, z0, x1, z1),
  }
}

// The parts of the map the player hasn't found yet, black in the view from above (story/regions.js darkness() says where).
// Not a sheet over the map but part of the scene's fog, so it goes by where each thing stands: a house in the light is whole
// though the land behind it is dark, and a chimney in the dark doesn't stick up into the light. One sample of a small
// texture, no draw call, no pass; with nothing dark from the start (developer mode, tools) not even that. index.js
import * as THREE from 'three/webgpu'
import { Fn, float, mix, output, positionWorld, reference, renderGroup, smoothstep, texture, uniform, vec2, vec4, positionView } from 'three/tsl'
import { RECT, darkAt } from '../story/regions.js'

// (the materials that take no fog ask for it too: there is one map)
const on = uniform(0).setGroup(renderGroup), map = texture(new THREE.DataTexture(new Uint8Array(1), 1, 1, THREE.RedFormat, THREE.UnsignedByteType))
const uvAt = positionWorld.xz.sub(vec2(RECT.x0, RECT.z0)).div(vec2(RECT.x1 - RECT.x0, RECT.z1 - RECT.z0))
let used = false
// how much of a fragment is seen, 1..0: for what shines without fog
export const lit = () => used ? float(1).sub(map.sample(uvAt).r.mul(on)) : float(1)

// dark: darkness() as the map is built (null: this scene never has any). Before the materials that ask lit()
export function createUnseen(scene, dark = null) {
  let shown = false
  used = !!dark
  on.value = 0
  // (always as many squares, so the same texture)
  const set = d => {
    dark = d
    if (!used) return
    if (d) map.value.image.data.set(d.data); else map.value.image.data.fill(0)
    map.value.needsUpdate = true
  }
  if (used) {
    map.value.dispose()
    map.value = new THREE.DataTexture(new Uint8Array(dark.data), dark.w, dark.h, THREE.RedFormat, THREE.UnsignedByteType)
    map.value.magFilter = map.value.minFilter = THREE.LinearFilter // (past its edges as at them)
    map.value.needsUpdate = true
    const own = (name, type) => reference(name, type, scene.fog).setGroup(renderGroup)
    const haze = smoothstep(own('near', 'float'), own('far', 'float'), positionView.z.negate())
    scene.fogNode = Fn(() => vec4(mix(output.rgb, own('color', 'color'), haze).mul(lit()), output.a))()
  }
  return {
    set,
    show(yes) { shown = used && yes; on.value = +shown },
    // whether a place is in the dark now
    at: (x, z) => shown && darkAt(dark, x, z) > .6,
  }
}

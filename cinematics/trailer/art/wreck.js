// Faded paint, empty windows and a film of silt on the submerged houses.
import { finish } from './workshop.js'

const dark = finish(0x1c211d, 0.95)
const faded = new Map()
function fade(m) {
  if (faded.has(m)) return faded.get(m)
  const c = m.clone()
  c.roughness = 0.97
  c.metalness = 0
  c.envMapIntensity = 0.2
  c.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSea;').replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      vec4 sea = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        sea = instanceMatrix * sea;
      #endif
      vSea = (modelMatrix * sea).xyz;`,
    )
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vSea;
        float h3(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
          return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 sp = vSea + 20.;
        float blot = .55 * n3(sp * .8) + .3 * n3(sp * 2.7) + .15 * n3(sp * 9.);
        float runs = n3(vec3(sp.x * 5., sp.y * .5, sp.z * 5.));
        float bare = dot(diffuseColor.rgb, vec3(.3, .6, .1));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(bare), .2) * (.72 + .28 * runs);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.035, .06, .03), smoothstep(.55, .75, blot + .14 * (1. - smoothstep(0., 3., vSea.y))) * .14);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.1, .055, .025), smoothstep(.72, .86, runs) * .28);`,
      )
  }
  c.customProgramCacheKey = () => 'sunk'
  faded.set(m, c)
  return c
}

export function wreck(h) {
  h.traverse((o) => {
    if (o.name === 'beds' || o.name === 'aerial') o.visible = false
    if (o.name === 'pane') o.children.slice(o.userData.bare).forEach((c) => (c.visible = false))
    if (o.isMesh) o.material = o.material.isMeshBasicMaterial ? dark : fade(o.material)
  })
  return h
}

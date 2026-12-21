// A house some years on the sea bed: algae and silt in patches, dark windows, a sheet or two gone from the roof. Still a
// home that went under, not a ruin.
import { T, PI, node, slab, rod, oval, instances, finish, rng, sin, cos } from './workshop.js'

const rot = finish(0x1c211d, 0.95),
  timber = finish(0x3b3a30, 0.95),
  hole = finish(0x050a0b, 1),
  shell = finish(0xa9ab9a, 0.9),
  weed = finish(0x2f4a2c, 0.9, 0, { side: T.DoubleSide })
const overgrown = new Map()
// The same material under a growth that is thickest low down and where silt can settle.
function grow(m) {
  if (overgrown.has(m)) return overgrown.get(m)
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
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.035, .06, .03), smoothstep(.55, .75, blot + .14 * (1. - smoothstep(0., 3., vSea.y))) * .6);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.1, .055, .025), smoothstep(.72, .86, runs) * .28);`,
      )
  }
  c.customProgramCacheKey = () => 'sunk'
  overgrown.set(m, c)
  return c
}

export function wreck(h, seed) {
  const rand = rng(900 + seed * 31)
  h.traverse((o) => {
    if (o.name === 'beds') o.visible = false
    if (o.name !== 'pane') return
    // what hung and stood in the windows is gone, and some frames hang by a nail
    o.children.slice(o.userData.bare).forEach((c) => (c.visible = false))
    if (rand() < 0.15) o.children[2].rotation.z = 0.12 - 0.24 * rand()
    if (rand() < 0.1) for (const a of [0.14, -0.2]) slab(o, timber, 0, a * 1.6, 0.08, 1.7, 0.17, 0.03).rotation.z = a
  })
  h.traverse((o) => {
    if (!o.isMesh) return
    o.material = o.material.isMeshBasicMaterial ? rot : grow(o.material)
  })
  // a sheet torn off the roof, the rafters showing, on one side only
  const slope = Math.atan2(4.1, 3.6)
  for (const s of [seed % 2 ? 1 : -1])
    for (let k = 0; k < 1; k++) {
      const a = 1.1 + 1.3 * rand(),
        z = (k ? 1 : -1) * (1 + 1.9 * rand())
      const gap = node(h, s * a, 7.6 - a * Math.tan(slope) + 0.19, z)
      gap.rotation.z = -s * slope
      const edge = new T.Shape()
      const n = 11
      for (let i = 0; i < n; i++) {
        const q = (i / n) * 2 * PI,
          r = 0.62 + 0.38 * rand()
        edge[i ? 'lineTo' : 'moveTo'](1.15 * r * cos(q), 0.95 * r * sin(q))
      }
      const m = new T.Mesh(new T.ShapeGeometry(edge).rotateX(-PI / 2), hole)
      gap.add(m)
      for (const t of [-0.45, 0.1, 0.6]) slab(gap, timber, 0, 0.02, t, 1.5, 0.04, 0.09)
      // one loose sheet slid down beside it
      slab(gap, grow(finish(0x3b4042)), 1.25 * s, 0.09, 0.5, 1.1, 0.03, 0.55).rotation.y = 0.5 - rand()
    }
  // a fallen gutter, sand drifted up against the walls, shells and weed
  rod(h, timber, 0.06, [3.9, 3.1, 4], [4.5, 0.1, 1.2])
  const sand = finish(0xa9a287, 1)
  for (let i = 0; i < 9; i++) {
    const q = (i / 9) * 2 * PI + rand()
    oval(h, sand, 4 * cos(q), -0.1, 4.4 * sin(q), 1.3 + rand(), 0.4 + 0.35 * rand(), 1.1 + 0.6 * rand())
  }
  instances(h, new T.SphereGeometry(1, 8, 6), shell, 150, (o, i) => {
    const front = i % 2
    o.position.set(front ? (rand() - 0.5) * 7 : 3.62 * (i % 4 ? 1 : -1), 0.3 + 2.8 * rand() ** 2, front ? 4.03 : (rand() - 0.5) * 7.8)
    o.scale.setScalar(0.025 + 0.045 * rand())
  })
  // blades that taper and bend over in the current
  const blade = new T.PlaneGeometry(0.13, 1, 2, 7).translate(0, 0.5, 0)
  const at = blade.attributes.position
  for (let i = 0; i < at.count; i++) {
    const y = at.getY(i)
    at.setXYZ(i, at.getX(i) * (1 - 0.85 * y * y) + 0.09 * sin(y * 5), y * (1 - 0.3 * y), 0.5 * y * y)
  }
  blade.computeVertexNormals()
  instances(h, blade, weed, 80, (o, i) => {
    const ridge = i < 20
    const x = ridge ? (rand() - 0.5) * 3 : (rand() - 0.5) * 7.4
    o.position.set(x, ridge ? 7.6 - Math.abs(x) * Math.tan(slope) + 0.1 : 0.2, ridge ? (rand() - 0.5) * 8.4 : 4.15)
    o.rotation.set(0.25 * (rand() - 0.5), 0.6 + 0.9 * rand(), 0.4 * (rand() - 0.5))
    o.scale.set(1, 0.25 + 0.5 * rand(), 1)
  })
  return h
}

// Steel that puts itself together. Every part (a beam, a tank's shell, a length of pipe) gets its own moment: small ones are lowered
// into place, tall ones rise from their foot and long ones are laid from end to end, in fresh primer until the paint has dried.
// refinery.js and decay.js say when; the shaders below do the rest, so any film time can be drawn in any order.
import * as T from 'three'

export const clock = { value: 0 }, frost = { value: 0 }
const RISES = 3.2, RUNS = 14, LATELY = 400

// Which part each vertex belongs to. The kits write a part's triangles in a row, and its faces share corners but not
// vertices, so a triangle belongs with the ones just before it that touch the same place.
function partsOf(pos, idx) {
  const owner = new Int32Array(pos.length / 3).fill(-1), parent = [], seen = new Map()
  const find = a => { while (parent[a] !== a) a = parent[a] = parent[parent[a]]; return a }
  for (let i = 0, n = 0; i < idx.length; i += 3, n++) {
    let mine = -1
    const join = o => { o = find(o); if (mine < 0) mine = o; else parent[Math.max(mine, o)] = mine = Math.min(mine, o) }
    const keys = [0, 1, 2].map(k => {
      const v = idx[i + k], j = 3 * v
      if (owner[v] >= 0) join(owner[v])
      const key = (Math.round((pos[j] + 640) * 100) * 32768 + Math.round((pos[j + 1] + 60) * 100)) * 131072 + Math.round((pos[j + 2] + 640) * 100)
      const near = seen.get(key)
      if (near && n - near[1] < LATELY) join(near[0])
      return key
    })
    if (mine < 0) parent.push(mine = parent.length)
    for (let k = 0; k < 3; k++) { owner[idx[i + k]] = mine; seen.set(keys[k], [mine, n]) }
  }
  return owner.map(o => o < 0 ? 0 : find(o))
}

// Give a geometry its moments between from and to. sweep: the ground is covered along this [x, z] while it rises
// (none: from the ground up only). base, top: the heights the whole piece of work spans
export function moments(geo, from, to, { sweep = null, base = null, top = null } = {}) {
  const pos = geo.attributes.position.array, idx = geo.index.array, owner = partsOf(pos, idx), boxes = new Map()
  let low = Infinity, high = -Infinity, first = Infinity, last = -Infinity
  const along = (x, z) => sweep ? x * sweep[0] + z * sweep[1] : 0
  for (let i = 0; i < owner.length; i++) {
    const x = pos[3 * i], y = pos[3 * i + 1], z = pos[3 * i + 2]
    let b = boxes.get(owner[i])
    if (!b) boxes.set(owner[i], b = { x0: x, x1: x, y0: y, y1: y, z0: z, z1: z, a: i, b: i })
    b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y)
    b.z0 = Math.min(b.z0, z); b.z1 = Math.max(b.z1, z); b.b = i
    low = Math.min(low, y); high = Math.max(high, y)
    first = Math.min(first, along(x, z)); last = Math.max(last, along(x, z))
  }
  low = base ?? low; high = top ?? high
  const born = new Float32Array(owner.length * 4), span = to - from
  let n = 0
  for (const b of boxes.values()) {
    const tall = b.y1 - b.y0, wide = Math.hypot(b.x1 - b.x0, b.z1 - b.z0)
    const u = Math.min(1, Math.max(0, (b.y0 - low) / Math.max(1, high - low))), v = sweep ? (along((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2) - first) / Math.max(1, last - first) : 0
    const loose = (Math.sin(++n * 12.9898) * 43758.5453 % 1 + 1) % 1
    const f = (sweep ? .6 * v + .32 * u : .92 * u) + .08 * loose
    b.kind = tall > RISES && tall > wide * .35 ? 1 : wide > RUNS ? 2 : 0
    b.start = from + f * span * (b.kind ? .62 : .86)
    b.takes = b.kind ? Math.max(.3, span * (b.kind === 1 ? .1 + .28 * Math.min(1, tall / Math.max(1, high - low)) : .36)) : Math.max(.16, span * .1)
  }
  for (let i = 0; i < owner.length; i++) {
    const b = boxes.get(owner[i]), o = 4 * i
    born[o] = b.start; born[o + 1] = b.takes
    born[o + 2] = b.kind === 1 ? (pos[3 * i + 1] - b.y0) / (b.y1 - b.y0) : b.kind === 2 ? (i - b.a) / Math.max(1, b.b - b.a) : 0
    // (only what rises shows the welders' light)
    born[o + 3] = b.kind === 1 ? 0 : b.kind ? .002 : 5 + 4 * ((b.x1 * 7.3 + b.z1 * 3.1) % 1 + 1) / 2
  }
  geo.setAttribute('born', new T.BufferAttribute(born, 4))
  // (what hangs in the air on its way down is drawn too)
  geo.computeBoundingSphere()
  geo.boundingSphere.radius += 9
  return geo
}

// ---------- the shaders ----------
const VERTEX = `attribute vec4 born; uniform float clock; varying vec3 made;
`
const PLACE = `#include <begin_vertex>
  float made01 = clamp((clock-born.x)/max(born.y,.001),0.,1.);
  made = vec3(made01-born.z, clock-born.x-born.y, 1.-step(.001,abs(born.w)));
  if (born.w < 0.) transformed *= smoothstep(0.,1.,made01);
  else transformed.y += born.w*(1.-made01)*(1.-made01);
  if (clock <= born.x) { transformed = vec3(0.,-900.,0.); made.x = -1.; }
`
const CUT = `#include <clipping_planes_fragment>
  if (made.x < 0.) discard;
`
// Fresh red lead, and the welders' light where a part is growing just now
const FRESH = `
  { float dry = smoothstep(.1,1.5,made.y);
    float grey = dot(diffuseColor.rgb, vec3(.3,.6,.1));
    diffuseColor.rgb = mix(mix(vec3(.36,.115,.062),diffuseColor.rgb,.34)*(.55+.9*grey), diffuseColor.rgb, dry); }
`
const WELD = `#include <emissivemap_fragment>
  if (made.y < 0. && made.z > .5) totalEmissiveRadiance += vec3(5.,3.1,1.3)*(1.-smoothstep(0.,.02,made.x));
`
let kinds = 0
// Any standard material, now able to wait for its moment. snow: lies on what faces up
export function growing(material, { snow = false, fresh = true } = {}) {
  const before = material.onBeforeCompile, key = 'growing' + ++kinds
  material.onBeforeCompile = (shader, renderer) => {
    before?.call(material, shader, renderer)
    Object.assign(shader.uniforms, { clock, frost })
    shader.vertexShader = VERTEX + (snow ? 'varying vec3 upward;\n' : '') + shader.vertexShader.replace('#include <begin_vertex>', PLACE + (snow ? 'upward = normal;\n' : ''))
    shader.fragmentShader = 'varying vec3 made;\n' + (snow ? 'varying vec3 upward; uniform float frost;\n' : '') + shader.fragmentShader
      .replace('#include <clipping_planes_fragment>', CUT)
      .replace('#include <roughnessmap_fragment>', (fresh ? FRESH : '') + (snow ? 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.76,.83,.9), frost*.8*smoothstep(.4,.85,upward.y));\n' : '') + '#include <roughnessmap_fragment>')
      .replace('#include <emissivemap_fragment>', WELD)
  }
  material.customProgramCacheKey = () => key
  return material
}
export const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide })
depth.onBeforeCompile = shader => {
  shader.uniforms.clock = clock
  shader.vertexShader = VERTEX + shader.vertexShader.replace('#include <begin_vertex>', PLACE)
  shader.fragmentShader = 'varying vec3 made;\n' + shader.fragmentShader.replace('#include <clipping_planes_fragment>', CUT)
}
depth.customProgramCacheKey = () => 'growing-depth'

// Rigid pieces (model.js, batched): each swells into place, from the foot of its group up
function instances(mesh, from, to) {
  const n = mesh.count, born = new Float32Array(4 * n), m = mesh.instanceMatrix.array, ys = Array.from({ length: n }, (_, i) => m[16 * i + 13])
  const low = Math.min(...ys), high = Math.max(...ys, low + 1)
  ys.forEach((y, i) => born.set([from + (to - from) * .8 * (.7 * (y - low) / (high - low) + .3 * (i / n)), Math.max(.12, (to - from) * .18), 0, -1], 4 * i))
  mesh.geometry = mesh.geometry.clone()
  mesh.geometry.setAttribute('born', new T.InstancedBufferAttribute(born, 4))
}
// Everything under g is built in its own time: g.userData.born [from, to], or its nearest parent's; without one it
// has always stood. Materials are made able to wait as they are met.
const ready = new Map()
export function raise(g, born = [-20, -19]) {
  born = g.userData.born ?? born
  for (const o of g.children) {
    if (!o.isMesh || o.userData.own) { raise(o, born); continue }
    if (o.geometry.attributes.born) continue
    if (o.isInstancedMesh) instances(o, ...born); else if (o.geometry.index && o.geometry.attributes.color) moments(o.geometry, ...born)
    else {
      const n = o.geometry.attributes.position.count, a = new Float32Array(4 * n)
      for (let i = 0; i < n; i++) a.set([born[1] - .3, .3, 0, 0], 4 * i)
      o.geometry.setAttribute('born', new T.BufferAttribute(a, 4))
    }
    if (!ready.has(o.material)) ready.set(o.material, growing(o.material, { fresh: o.material.vertexColors }))
    o.customDepthMaterial = depth
    raise(o, born)
  }
  return g
}
// Mark a group to be built between a and b
export const when = (g, a, b) => { g.userData.born = [a, b]; return g }

// What several of the scenes share: chance by number, lettering on things, pictures, and a floor that mirrors.
import { Reflector } from 'three/addons/objects/Reflector.js'
import { forFilm } from '../trailer/art/gameModel.js'
import { T, bitmap, finish, form, node, slab } from '../trailer/art/workshop.js'
export { contact } from '../game-intro/film/shadow.js'

export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
export const mix = (a, b, k) => a + (b - a) * k
// 0 to 1 as x goes from a to b, slow at both ends
export const ease = (x, a = 0, b = 1) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k) }
// 0 to 1 as x goes from a to b, a little past and back: something put up or popping out
export const pop = (x, a, b) => { const k = clamp((x - a) / (b - a)) - 1; return 1 + 2.4 * k ** 3 + 1.4 * k * k }
// the same number in 0 to 1 for the same i and k, whichever frame is drawn
export const hash = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s) }

export const SLAB = '"Alfa Slab One"'
// lines: [words, size, colour, font] from the top, centred, each fitted to the width
export function lettered(w, h, lines, { bg = '#f4ecd8', border = null, pad = .08, align = 'center', paint = null } = {}) {
  return bitmap(w, h, (g, W, H) => {
    g.fillStyle = bg
    g.fillRect(0, 0, W, H)
    paint?.(g, W, H)
    if (border) { g.strokeStyle = border; g.lineWidth = H * .035; g.strokeRect(H * .05, H * .05, W - H * .1, H - H * .1) }
    const total = lines.reduce((s, l) => s + l[1] * 1.22, 0)
    let y = H / 2 - total / 2
    g.textAlign = align
    g.textBaseline = 'middle'
    for (const [words, size, color = '#1d2320', font = 'Rubik', weight = 600] of lines) {
      g.font = `${font === SLAB ? 400 : weight} ${size}px ${font}`
      g.fillStyle = color
      g.fillText(words, align === 'center' ? W / 2 : W * pad, y + size * .64, W * (1 - 2 * pad))
      y += size * 1.22
    }
  })
}
export async function photo(url) {
  const map = await new T.TextureLoader().loadAsync(url)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 16
  return map
}
// A picture or sign that stands out of the light a little, as a lit board does.
export function face(p, map, x, y, z, w, h, glow = 0, rough = .6) {
  const m = finish(0xffffff, rough, 0, { map })
  if (glow) { m.emissiveMap = map; m.emissive.setScalar(glow) }
  return form(p, new T.PlaneGeometry(w, h), m, x, y, z)
}
// A glossy floor: what stands on it mirrored under a see-through coat.
export function gloss(scene, { onDrop, renderer }, w, d, coat, { y = 0, x = 0, z = 0, color = 0x9aa0a8 } = {}) {
  const size = renderer.getDrawingBufferSize(new T.Vector2())
  const mirror = new Reflector(new T.PlaneGeometry(w, d), { textureWidth: size.x / 2, textureHeight: size.y / 2, color, multisample: 4 })
  mirror.rotation.x = -Math.PI / 2
  mirror.position.set(x, y - .004, z)
  const top = form(scene, new T.PlaneGeometry(w, d), coat, x, y, z)
  top.rotation.x = -Math.PI / 2
  top.castShadow = false
  top.receiveShadow = true
  scene.add(mirror)
  onDrop(() => { mirror.getRenderTarget().dispose(); mirror.dispose() })
  return top
}
// A wooden sign on two posts, its words facing +z
export function signboard(p, map, x, z, turn, w, h, { y = 1.5, post = finish(0x6b4b30, .85) } = {}) {
  const g = node(p, x, 0, z)
  g.rotation.y = turn
  for (const s of [-1, 1]) slab(g, post, s * (w / 2 - .12), y / 2 + h / 4, -.05, .09, y + h / 2, .09)
  slab(g, post, 0, y, -.015, w + .1, h + .1, .05)
  face(g, map, 0, y, .014, w, h)
  return g
}
// Smoke, dust or thrown snow: n soft puffs, lit by nothing. at(i, t) gives [x, y, z, how wide (m), how dense], or null when it is not there.
export function puffs(p, n, color, at) {
  const geo = new T.BufferGeometry(), pos = new T.BufferAttribute(new Float32Array(n * 3), 3), look = new T.BufferAttribute(new Float32Array(n * 2), 2)
  geo.setAttribute('position', pos); geo.setAttribute('look', look)
  const m = new T.ShaderMaterial({
    uniforms: { color: { value: new T.Color(color) } }, transparent: true, depthWrite: false,
    vertexShader: `attribute vec2 look; varying float k;
      void main(){ k=look.y; vec4 q=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*q; gl_PointSize=min(900.,look.x*projectionMatrix[1][1]*HIGH*.5/max(.1,-q.z)); }`,
    fragmentShader: `uniform vec3 color; varying float k;
      void main(){ float d=1.-length(gl_PointCoord-.5)*2.; if(d<=0.||k<=0.) discard; gl_FragColor=vec4(color,k*d*d*(3.-2.*d));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const cloud = new T.Points(geo, m)
  cloud.frustumCulled = false
  p.add(cloud)
  // (a point's size is in pixels: how high the picture is comes from whoever draws it)
  cloud.onBeforeRender = r => { const high = r.getDrawingBufferSize(size).y.toFixed(1); if (m.defines?.HIGH !== high) { m.defines = { HIGH: high }; m.needsUpdate = true } }
  m.defines = { HIGH: '1080.0' }
  return t => {
    for (let i = 0; i < n; i++) {
      const q = at(i, t)
      if (q) { pos.setXYZ(i, q[0], q[1], q[2]); look.setXY(i, q[3], q[4]) } else look.setXY(i, 0, 0)
    }
    pos.needsUpdate = look.needsUpdate = true
  }
}
const size = new T.Vector2()
// One of the player's vehicles (src/assets/vehicles/) as a film can draw it: without the game's own beams, glare and exhaust flames.
export function gameCar(p, make) {
  const car = make(), u = car.userData
  for (const o of [...(u.flare ?? []), ...(u.beam ?? []), ...(u.glow ?? []), u.flames]) o?.removeFromParent()
  p.add(forFilm(car, { shadows: true }))
  return car
}

// The shadows on the ground outside a first-person place's windows: one picture from above, drawn when the sun has moved
import * as THREE from 'three/webgpu'
import { Discard, Fn, If, attribute, max, positionGeometry, smoothstep, texture, uniform, varying, vec2, vec4 } from 'three/tsl'
import { many } from '../oil/geometry.js'

// ---------- the shadows ----------
// What stands, laid flat along the sun's rays and seen from above: white where it shades the ground. draw(renderer, sun)
// when the sun has moved. blocks: [{ x, z, w, d, h, a }], crowns: [{ x, z, r, h }]
// mid: the middle of the ground it covers, half: how far out it reaches
export function groundShadows(n, { mid: MID, half: SHADE }) {
  const rt = new THREE.RenderTarget(n, n, { depthBuffer: false, format: THREE.RedFormat, generateMipmaps: false }), scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), way = uniform(new THREE.Vector2())
  scene.background = new THREE.Color(0)
  const flat = (x, y, z) => vec4(x.sub(way.x.mul(y)).sub(MID[0]).div(SHADE), z.sub(way.y.mul(y)).sub(MID[1]).div(SHADE).negate(), .5, 1)
  const add = (shape, at, big, build) => { if (!at.length) return; const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, depthTest: false, depthWrite: false }); m.colorNode = vec4(1); m.vertexNode = build(attribute('iAt', 'vec4'), attribute('iBig', 'vec4'), positionGeometry); const q = new THREE.Mesh(many(shape, at.length / 4, { iAt: [new Float32Array(at), 4], iBig: [new Float32Array(big), 4] }), m); q.frustumCulled = false; scene.add(q) }
  const fill = (blocks, crowns, whole) => {
    // (the square's stalls, parasols and people as they are, its paving left out)
    if (whole) { const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, depthTest: false, depthWrite: false }), P = positionGeometry, up = attribute('up', 'float'); m.vertexNode = flat(P.x, up.max(0), P.z); m.colorNode = Fn(() => { If(varying(up).lessThan(1.5), () => { Discard() }); return vec4(1) })(); const q = new THREE.Mesh(whole, m); q.frustumCulled = false; scene.add(q) }
    add(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), blocks.flatMap(b => [b.x, b.z, Math.cos(b.a), Math.sin(b.a)]), blocks.flatMap(b => [b.w, b.h, b.d, 0]), (at, big, P) => { const u = P.x.mul(big.x), v = P.z.mul(big.z); return flat(at.x.add(u.mul(at.z)).add(v.mul(at.w)), P.y.mul(big.y), at.y.sub(u.mul(at.w)).add(v.mul(at.z))) })
    add(new THREE.IcosahedronGeometry(1, 1), crowns.flatMap(c => [c.x, c.z, 0, 0]), crowns.flatMap(c => [c.r, c.h, 0, 0]), (at, big, P) => flat(at.x.add(P.x.mul(big.x)), big.y.mul(P.y.mul(.42).add(.58)), at.y.add(P.z.mul(big.x))))
  }
  // how much of the ground at p (x and z) lies in the shade, its edge softened
  const at = p => { const q = p.sub(vec2(...MID)).div(SHADE * 2).add(.5), e = 1.1 / SHADE / 2, tap = (x, y) => texture(rt.texture, q.add(vec2(x * e, y * e))).x; return tap(0, 0).mul(.32).add(tap(1, .4).add(tap(-.4, 1)).add(tap(-1, -.4)).add(tap(.4, -1)).mul(.17)).mul(smoothstep(.5, .47, max(q.x.sub(.5).abs(), q.y.sub(.5).abs()))) }
  return {
    fill, at,
    draw(renderer, sun) { const k = Math.min(1, 4.5 * sun.y / (Math.hypot(sun.x, sun.z) || 1)) / Math.max(sun.y, .05); way.value.set(sun.x * k, sun.z * k); const was = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(was) },
    dispose() { rt.dispose(); scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.() }) },
  }
}

// The meeting under the control building as it is seen (rules: cult.js, place: world/oil/oilcult.js): its stone and its people
// in a light of their own, a few flames' worth of it worked out where it falls, that can be blown out at once.
import * as THREE from 'three/webgpu'
import { Fn, cameraPosition, exp, float, instanceIndex, max, mix, normalize, positionLocal, positionWorld, pow, sin, smoothstep, texture, uniform, uv, vec3, vec4 } from 'three/tsl'
import { bufGeometry } from '../assets/oil/geometry.js'
import { buildPoints } from '../assets/oil/glows.js'
import { robeGeometry } from '../assets/people/robe.js'
import { HALL, LIGHTS } from '../world/oil/oilcult.js'
import { CONTROL } from '../world/oil/oilground.js'
import { buildAbyssWorld } from './abyssworld.js'
import { drawMark } from './papers.js'

// the mark they gather under (papers.js), before the great drop outside (abyssworld.js)
function mark() {
  const c = document.createElement('canvas'), n = c.width = c.height = 1024, g = c.getContext('2d')
  g.scale(n / 512, n / 512); g.translate(256, 256); drawMark(g, '#d2a64c')
  // (its rays: what of it hangs before the glass is gold wire, seen through)
  g.lineCap = 'round'; for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2, r = i % 6 ? i % 2 ? 152 : 140 : 118; g.lineWidth = i % 6 ? 2.4 : 5; g.beginPath(); g.moveTo(Math.cos(a) * 168, Math.sin(a) * 168); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.stroke() }
  for (let i = 0; i < 60; i++) { const a = (i + .5) / 60 * Math.PI * 2; g.beginPath(); g.arc(Math.cos(a) * 246, Math.sin(a) * 246, 2.6, 0, 7); g.fill() }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  return t
}

export function buildCult({ scene, air, site, reduce }, cult) {
  const group = new THREE.Group(); group.name = 'cult'; scene.add(group) // (seen until the first frame, so that its shaders are compiled behind the veil)
  const power = uniform(1), lit = uniform(0), eye = uniform(new THREE.Vector3()), ahead = uniform(new THREE.Vector3(0, 0, -1)), waver = LIGHTS.map(() => uniform(1)), throws = []
  // ----- the light: every flame where it is, and the camera's flash from the eye -----
  const shine = ({ p, n, albedo, gloss }) => {
    const V = normalize(cameraPosition.sub(p)), E = vec3(.03, .024, .019).mul(power.mul(.97).add(.03)).toVar(), spec = vec3(0).toVar()
    LIGHTS.forEach((l, i) => {
      const v = vec3(l.x, l.y, l.z).sub(p), r2 = v.dot(v), D = v.div(r2.sqrt()), e = vec3(...l.c).mul(waver[i]).mul(l.k * .95).div(r2.add(.7)).mul(power)
      E.addAssign(e.mul(max(n.dot(D).add(.25).div(1.25), 0).mul(.92).add(.08))); spec.addAssign(e.mul(pow(max(n.dot(normalize(V.add(D))), 0), 38)))
    })
    const v = eye.sub(p), r2 = v.dot(v), D = v.div(r2.sqrt())
    E.addAssign(vec3(.94, .97, 1).mul(lit).mul(58).div(r2.add(7)).mul(smoothstep(.45, .95, D.dot(ahead).negate())).mul(max(n.dot(D), 0).mul(.9).add(.1)))
    return albedo.mul(E).add(spec.mul(gloss.mul(gloss)).mul(1.4)).mul(exp(cameraPosition.distance(p).mul(-1 / 45)))
  }
  const stone = air.material()
  stone.colorNode = Fn(() => {
    const p = positionWorld, n = air.worldNormal(), k = air.paints(), flat = n.y.abs().greaterThan(.6), at = flat.select(p.xz, p.xy.add(vec3(p.z, 0, 0).xy)), a = texture(air.noise, at.mul(.23)), b = texture(air.noise, at.mul(1.7))
    // (damp stone, darkest along the floor)
    const c = k.albedo.mul(a.x.mul(.9).add(b.z.mul(.5)).add(.25))
    return vec4(shine({ p, n: normalize(n.add(vec3(b.x.sub(.5), b.y.sub(.5), a.y.sub(.5)).mul(.35))), albedo: c, gloss: k.gloss.mul(a.w.mul(1.2)) }).add(k.albedo.mul(k.glow).mul(2.6).mul(power)), 1)
  })()
  const cloth = air.material(THREE.DoubleSide)
  cloth.colorNode = Fn(() => {
    const p = positionWorld, n0 = air.worldNormal(), V = normalize(cameraPosition.sub(p)), n = n0.dot(V).lessThan(0).select(n0.negate(), n0), k = air.paints(), weave = texture(air.noise, p.xy.add(p.z).mul(3.1)).z
    return vec4(shine({ p, n, albedo: k.albedo.mul(weave.mul(.7).add(.6)), gloss: k.gloss }).add(k.albedo.mul(k.glow).mul(power)), 1)
  })()
  throws.push(stone, cloth)
  for (const c of site.under.chunks.values()) for (const k of ['main', 'fine', 'grate']) if (c[k].m) { const m = new THREE.Mesh(bufGeometry(c[k]), stone); m.matrixAutoUpdate = false; group.add(m) }
  // ----- those who are there -----
  const plain = robeGeometry(), first = robeGeometry({ leader: true }), people = cult.figures.map((f, i) => { const m = new THREE.Mesh(i ? plain : first, cloth); m.scale.setScalar(i ? .96 + i * 5 % 4 * .025 : 1.06); m.rotation.order = 'YXZ'; group.add(m); return m })
  // ----- the flames: small tongues that never stand quite still, and their glow -----
  const F = site.under.flames, tongue = new THREE.LatheGeometry([[0, -.03], [.011, -.018], [.0135, 0], [.009, .022], [.0035, .042], [0, .056]].map(p => new THREE.Vector2(...p)), 6), fire = air.material()
  fire.positionNode = Fn(() => { const i = float(instanceIndex), t = air.u.time, up = max(positionLocal.y.add(.02), 0); return positionLocal.add(vec3(sin(t.mul(5.3).add(i.mul(2.1))).mul(up).mul(.16), up.mul(sin(t.mul(9.1).add(i)).mul(.12)), sin(t.mul(4.1).add(i.mul(1.3))).mul(up).mul(.16))) })()
  fire.colorNode = vec4(mix(vec3(.25, .4, 1.3), vec3(3.4, 1.75, .5), smoothstep(-.02, .012, positionLocal.y)), 1)
  const flames = new THREE.InstancedMesh(tongue, fire, F.length), M = new THREE.Matrix4(); F.forEach(([x, y, z, s], i) => flames.setMatrixAt(i, M.makeScale(s, s * 1.1, s).setPosition(x, y, z))); flames.frustumCulled = false; group.add(flames)
  const halos = buildPoints(air, F.length); F.forEach(([x, y, z], i) => halos.set(i, x, y, z, .17, .5, .24, .07)); halos.send(); group.add(halos.mesh); throws.push(fire, halos.mesh.material)
  // ----- what is outside the windows, a world of its own -----
  const abyss = buildAbyssWorld(air, { low: air.low, reduce }); scene.add(abyss.group); throws.push(abyss)
  // ----- the mark behind the leader, hanging before the glass -----
  const tex = mark(), sign = air.material(); sign.transparent = true; sign.depthWrite = false // (drawn after all there is outside, of which the great drop would else be laid over it; and before the candles' glow)
  sign.colorNode = Fn(() => { const t = texture(tex, uv()); return vec4(shine({ p: positionWorld, n: vec3(0, 0, -1), albedo: t.rgb.mul(1.5), gloss: float(.6) }), t.a) })()
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(5, 5).rotateY(Math.PI), sign); disc.position.set(HALL.x, HALL.y + 4.3, HALL.z + HALL.r - .5); disc.name = 'sigil'; disc.renderOrder = 9; halos.mesh.renderOrder = 10; group.add(disc); throws.push(tex, sign)

  return {
    // what is seen down there: nothing else in the scene is (nasteworld.js below)
    group, abyss: abyss.group,
    // the people's meshes, and what they are drawn with (the film dresses its own in it: cinematics/under-the-refinery/location.js)
    people, cloth,
    update(dt, clock, eyes, camera, under) {
      group.visible = under || cult.open && Math.abs(eyes.x - CONTROL.x) < 40 && Math.abs(eyes.z - CONTROL.z) < 40
      // (from the passage on: up the stairs one sees none of it)
      abyss.group.visible = under && eyes.z > CONTROL.z - 2; abyss.update(dt, cult.power < .02 ? 0 : cult.power, eyes)
      if (!group.visible) return
      power.value = cult.power; lit.value = cult.lit; eye.value.copy(eyes); camera.getWorldDirection(ahead.value)
      waver.forEach((w, i) => { w.value = LIGHTS[i].still ? 1 + .12 * Math.sin(clock * 1.7 + i) : reduce ? 1 : 1 + .09 * Math.sin(clock * 7.1 + i * 2) + .07 * Math.sin(clock * 12.7 + i * 5) + .05 * Math.sin(clock * 2.3 + i) })
      flames.visible = halos.mesh.visible = cult.power > .03; if (halos.mesh.visible && cult.power < .99) { F.forEach(([x, y, z], i) => halos.set(i, x, y, z, .17 * cult.power, .5, .24, .07)); halos.send() }
      // (they sway together, slowly, and bow on the low note)
      const { bow } = cult
      people.forEach((m, i) => { const f = cult.figures[i], s = reduce || cult.dark ? 0 : 1; m.position.set(f.x, f.y, f.z); m.rotation.y = f.a; m.rotation.z = s * .022 * Math.sin(clock * .8); m.rotation.x = s * (i ? .03 + .035 * Math.sin(clock * .4 + 1) : 0) + (i ? .2 : .06) * bow; m.visible = f.y > -50 })
    },
    dispose() { for (const t of throws) t.dispose?.() },
  }
}

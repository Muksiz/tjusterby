// What the refinery's vans and bicycles are painted with: grime where it lies on them (not where they are), a mirror in the
// lacquer, glass one sees through from both sides, and pictures (the livery, the dials' screen).
import * as THREE from 'three/webgpu'
import { Fn, attribute, cameraPosition, float, max, mix, normalize, positionGeometry, positionWorld, pow, smoothstep, texture, uv, varying, vec2, vec3, vec4 } from 'three/tsl'

export function rideMaterials(air) {
  const paint = air.material()
  paint.colorNode = Fn(() => {
    const p = positionWorld, n = air.worldNormal(), k = air.paints(), l = varying(positionGeometry), a = texture(air.noise, vec2(l.x.add(l.z).mul(.31), l.y.mul(.23))), b = texture(air.noise, vec2(l.x.mul(1.3).add(l.z), l.y.mul(1.7)))
    // (road dirt thrown up along the sills, none in the cab)
    const out1 = float(1).sub(smoothstep(.1, .2, k.room)), low = smoothstep(.95, .3, l.y), dirt = smoothstep(.45, .95, a.x.mul(.55).add(b.y.mul(.25)).add(low.mul(.42))).mul(low.mul(.38).add(.1)).mul(out1)
    const col = mix(k.albedo, vec3(.09, .075, .06), dirt), gloss = k.gloss.mul(float(1).sub(dirt.mul(.8)))
    const lit = air.shade({ p, n, albedo: col, gloss, glow: k.glow, room: k.room, trace: smoothstep(.55, .85, gloss).mul(.85).mul(out1) })
    // (the mirrors: nothing but what they show)
    const R = normalize(p.sub(cameraPosition)).reflect(n), seen = air.haze(R).mul(2.2).add(air.lampsAt(p.add(R.mul(7))).mul(.04)).add(air.lampsAt(p.add(R.mul(18))).mul(.05)).toVar(); seen.assign(seen.div(seen.dot(vec3(.3, .6, .1)).mul(1.6).add(1)))
    return vec4(air.veil(mix(lit, seen, smoothstep(.985, .995, k.gloss)), p), 1)
  })()
  const glass = air.material(THREE.DoubleSide); glass.transparent = true; glass.depthWrite = false
  glass.colorNode = Fn(() => {
    const p = positionWorld, V = normalize(cameraPosition.sub(p)), n0 = air.worldNormal(), n = mix(n0, n0.negate(), smoothstep(.01, -.01, n0.dot(V))), f = pow(float(1).sub(max(n.dot(V), 0)), 4).mul(.75).add(.06), R = V.negate().reflect(n)
    // (from inside, clear; from outside, the lamps and the sky lie in it)
    const outer = smoothstep(-.02, .02, n0.dot(V)), a = mix(f.mul(.35), f.add(.2), outer)
    return vec4(air.haze(R).mul(1.4).add(air.lampsAt(p.add(R.mul(6))).mul(.55)).add(vec3(.008, .012, .013)), a)
  })()
  // a picture stuck on: cut out by its alpha, or (screen) shining by itself
  const picture = (tex, { glow = 0, gloss = .7, room = 0 } = {}) => {
    const m = air.material(); if (!glow) { m.alphaTest = .5; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4 }
    m.colorNode = Fn(() => { const t = texture(tex, uv()), p = positionWorld, n = normalize(varying(attribute("normal", "vec3"))); return vec4(air.veil(air.shade({ p, n, albedo: t.rgb, gloss: float(gloss), room: float(room) }).add(t.rgb.mul(glow)), p), t.a) })()
    return m
  }
  return { paint, glass, picture, dispose() { paint.dispose(); glass.dispose() } }
}

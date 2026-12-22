// The refinery's night (world/oilworld.js): what everything there is lit by, and the materials that read it. No three.js
// lights: the lamps are worked out into a volume (world/oillight.js), the two flares are summed in the shader, and the sky
// and the haze are one function of the direction, so the far land fades into exactly the sky behind it.
import * as THREE from 'three/webgpu'
import { Fn, If, Discard, attribute, cameraPosition, cos, exp, float, floor, fract, max, mix, modelWorldMatrix, normalize, positionWorld, pow, select, sin, smoothstep, texture, texture3D, uniform, varying, vec2, vec3, vec4 } from 'three/tsl'
import { rng } from '../../world/geo.js'

export const MOON_AT = new THREE.Vector3(.62, .46, .64).normalize()
// four tiling noises in one small picture: soft, softer still, grain, and blotches
function noisePicture(n = 256) {
  const r = rng(71), px = new Uint8Array(n * n * 4), val = (cells, oct) => {
    const out = new Float32Array(n * n)
    let amp = 1, sum = 0
    for (let o = 0; o < oct; o++, cells *= 2, amp *= .5) {
      sum += amp
      const g = Float32Array.from({ length: cells * cells }, () => r())
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const u = x / n * cells, v = y / n * cells, i = u | 0, j = v | 0, a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), i1 = (i + 1) % cells, j1 = (j + 1) % cells
        out[y * n + x] += amp * ((g[j * cells + i] * (1 - s) + g[j * cells + i1] * s) * (1 - t) + (g[j1 * cells + i] * (1 - s) + g[j1 * cells + i1] * s) * t)
      }
    }
    return out.map(v => v / sum)
  }
  const a = val(4, 6), b = val(8, 3), c = val(64, 2), d = val(6, 5)
  for (let i = 0; i < n * n; i++) { px[i * 4] = a[i] * 255; px[i * 4 + 1] = b[i] * 255; px[i * 4 + 2] = c[i] * 255; px[i * 4 + 3] = d[i] * 255 }
  const t = new THREE.DataTexture(px, n, n)
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true
  return t
}
function volume(data, w, h, d, type) {
  const t = new THREE.Data3DTexture(data, w, h, d)
  t.format = THREE.RGBAFormat; t.type = type; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true
  return t
}

// light: lightSteps()'s; flares: [{ x, y, z }, ...] (two); shade: { data, w, h, x0, z0, step } the ground's soot and shadow
export function createAir({ light, flares, low = false }) {
  const { w, h, d, box } = light, half = new Uint16Array(light.light.length)
  for (let i = 0; i < half.length; i++) { const v = light.light[i]; half[i] = v ? THREE.DataUtils.toHalfFloat(Math.min(v, 6e4)) : 0 }
  const lit = volume(half, w, h, d, THREE.HalfFloatType), way = volume(light.way, w, h, d, THREE.UnsignedByteType), noise = noisePicture()
  const u = { time: uniform(0), fire: [uniform(1), uniform(1)], winter: uniform(0), wet: uniform(.6), gleam: uniform(1), px: uniform(.002), lamps: uniform(1) }
  const b0 = vec3(box.x0, box.y0, box.z0), bs = vec3(box.x1 - box.x0, box.y1 - box.y0, box.z1 - box.z0)
  const at = p => p.sub(b0).div(bs)
  const lampsAt = p => texture3D(lit, at(p)).rgb.mul(u.lamps), wayAt = p => texture3D(way, at(p))
  // (in a vertex shader)
  const lampsAtV = p => texture3D(lit, at(p)).level(0).rgb.mul(u.lamps)
  const MOON = vec3(MOON_AT.x, MOON_AT.y, MOON_AT.z), FLARE = vec3(1, .47, .16), fires = flares.map(f => vec3(f.x, f.y + 6, f.z))

  // the sky without its clouds and stars: midnight blue overhead, the summer night's green-blue glow low in the north-west,
  // and the plant's own orange on whatever hangs low
  const haze = Fn(([dir]) => {
    const y = max(dir.y, 0), low1 = exp(y.mul(-5.5)), nw = dir.x.mul(-.55).add(dir.z.mul(-.835)).mul(.5).add(.5)
    const c = mix(vec3(.0035, .0075, .021), vec3(.013, .028, .05), low1).toVar()
    c.addAssign(vec3(.045, .1, .115).mul(pow(nw, 3)).mul(exp(y.mul(-7))))
    c.addAssign(vec3(.13, .085, .035).mul(pow(nw, 7)).mul(exp(y.mul(-19))))
    c.addAssign(vec3(.03, .015, .005).mul(exp(y.mul(-3.2))))
    return c
  })
  // how much of the air one looks through; far: metres
  const veil = (col, p) => { const v = p.sub(cameraPosition), l = v.length(); return mix(haze(v.div(l)), col, exp(l.mul(-1 / 2900))) }

  // the light on a surface: p, n in the world; albedo linear; gloss 0..1; glow 0..1; room 0..1
  const shade = ({ p, n, albedo, gloss = float(0), glow = float(0), room = float(0), wrap = .15, trace = false, thin = 0 }) => {
    const V = normalize(cameraPosition.sub(p)), q = p.add(n.mul(1.1)), L = lampsAt(q), W = wayAt(q), dir = W.xyz.mul(2).sub(1), one = W.w
    const out1 = float(1).sub(room)
    const nl = max(n.dot(dir), -.3).add(.3).div(1.3)
    // (what comes from one side falls on what faces it; the rest comes from everywhere)
    const E = L.mul(mix(float(.5), nl.mul(1.45).add(.05), one.mul(.85).add(.15))).toVar()
    // (right under a lamp the eye closes a little: strong light is eased, dim light left alone)
    E.assign(E.div(E.dot(vec3(.3, .6, .1)).mul(.75).add(1)))
    E.addAssign(mix(vec3(.021, .019, .018), vec3(.038, .054, .08), n.y.mul(.5).add(.5)).mul(out1))
    // (the moon: cold and faint, but it draws the edge of everything the lamps leave out)
    E.addAssign(vec3(.125, .16, .215).mul(max(n.dot(MOON).add(wrap).div(1 + wrap), thin)).mul(out1))
    E.addAssign(vec3(.46, .42, .35).mul(room).mul(n.y.mul(.2).add(n.x.mul(.13)).add(n.z.mul(.07)).add(.76)))
    const spec = vec3(0).toVar(), sharp = mix(float(7), float(110), gloss.mul(gloss)), bright = gloss.mul(gloss).mul(1.6)
    spec.addAssign(L.div(L.dot(vec3(.3, .6, .1)).mul(.3).add(1)).mul(one).mul(pow(max(n.dot(normalize(V.add(dir))), 0), sharp)))
    fires.forEach((f, i) => {
      const v = f.sub(p), r2 = v.dot(v), D = v.div(r2.sqrt()), e = FLARE.mul(u.fire[i].mul(7600)).div(r2.add(900)).mul(out1)
      E.addAssign(e.mul(max(n.dot(D).add(wrap).div(1 + wrap), thin)))
      spec.addAssign(e.mul(pow(max(n.dot(normalize(V.add(D))), 0), sharp)))
    })
    const c = albedo.mul(E).add(spec.mul(bright)).toVar()
    if (trace) {
      // (what shines shows the lit air it mirrors: two looks into the volume along the mirrored ray)
      const R = V.negate().reflect(n), f = pow(float(1).sub(max(n.dot(V), 0)), 4).mul(.85).add(.05).mul(trace)
      const M = lampsAt(p.add(R.mul(5))).mul(.5).add(lampsAt(p.add(R.mul(15))).mul(.5)).toVar()
      M.assign(M.div(M.dot(vec3(.3, .6, .1)).mul(.6).add(1)))
      c.addAssign(M.add(haze(R).mul(.8)).mul(f))
    }
    return c.add(albedo.mul(glow.mul(glow)).mul(3.4))
  }

  // the same light, without the shine, worked out in a vertex shader: for leaves, which lie dozens deep before the eye.
  // What it falls on is multiplied by it; hazeV is the air before that: its colour, and how much comes through
  const leafLight = ({ p, n, wrap = .7, thin = .22 }) => Fn(() => {
    const q = p.add(n.mul(1.1)), L = lampsAtV(q), W = texture3D(way, at(q)).level(0), dir = W.xyz.mul(2).sub(1), nl = max(n.dot(dir), -.3).add(.3).div(1.3)
    const E = L.mul(mix(float(.5), nl.mul(1.45).add(.05), W.w.mul(.85).add(.15))).toVar()
    E.assign(E.div(E.dot(vec3(.3, .6, .1)).mul(.75).add(1)))
    E.addAssign(mix(vec3(.021, .019, .018), vec3(.038, .054, .08), n.y.mul(.5).add(.5)))
    E.addAssign(vec3(.125, .16, .215).mul(max(n.dot(MOON).add(wrap).div(1 + wrap), thin)))
    fires.forEach((f, i) => { const v = f.sub(p), r2 = v.dot(v); E.addAssign(FLARE.mul(u.fire[i].mul(7600)).div(r2.add(900)).mul(max(n.dot(v.div(r2.sqrt())).add(wrap).div(1 + wrap), thin))) })
    return E
  })()
  const hazeV = p => Fn(() => { const v = p.sub(cameraPosition), l = v.length(); return vec4(haze(v.div(l)), exp(l.mul(-1 / 2900))) })()

  // paint as the years leave it: grime in streaks down the walls, blotches of rust where there is any, snow on top
  const weather = ({ p, n, albedo, rust = float(0), gloss, room = float(0) }) => {
    const side = p.x.mul(n.z.abs()).add(p.z.mul(n.x.abs())), wallUv = vec2(side.mul(.23).add(p.x.add(p.z).mul(.03)), p.y.mul(.045)), flat = smoothstep(.6, .8, n.y.abs())
    const a = texture(noise, mix(wallUv, p.xz.mul(.11), flat)), b = texture(noise, mix(vec2(side.mul(.61), p.y.mul(.57)), p.xz.mul(.53), flat))
    const out1 = float(1).sub(room), dirt = smoothstep(.42, .78, a.x.mul(.7).add(b.x.mul(.3))).mul(mix(float(.5), float(.2), flat)).mul(out1)
    const spots = smoothstep(rust.oneMinus().mul(.62).add(.12), rust.oneMinus().mul(.62).add(.34), a.w.mul(.55).add(b.y.mul(.45))).mul(smoothstep(0, .1, rust))
    const iron = mix(vec3(.06, .031, .02), vec3(.36, .165, .07), b.x.mul(.75).add(a.x.mul(.35))).mul(b.z.mul(.5).add(.72))
    const col = mix(albedo.mul(float(1).sub(dirt)), iron, spots).toVar(), snow = smoothstep(.5, .8, n.y.add(b.x.mul(.25).sub(.1))).mul(u.winter).mul(out1)
    // (concrete is cast in slabs, floors indoors are laid with tiles: their joints)
    const step = mix(float(4.5), float(1.2), room), j = fract(p.xz.div(step)).sub(.5).abs().mul(step), joint = smoothstep(float(.014).add(p.distance(cameraPosition).mul(u.px)), .004, step.mul(.5).sub(max(j.x, j.y))).mul(smoothstep(.95, .99, n.y)).mul(select(gloss.lessThan(.14).or(room.greaterThan(.5).and(gloss.greaterThan(.45))), .4, 0)).mul(smoothstep(50, 10, p.distance(cameraPosition)))
    col.mulAssign(float(1).sub(joint))
    col.assign(mix(col, vec3(.7, .74, .8), snow))
    return { col, gloss: gloss.mul(float(1).sub(spots.mul(.85))).mul(float(1).sub(dirt.mul(.5))).mul(float(1).sub(snow)) }
  }

  const material = (side = THREE.FrontSide) => { const m = new THREE.MeshBasicNodeMaterial({ side }); m.fog = false; return m }
  const worldNormal = () => normalize(varying(modelWorldMatrix.mul(vec4(attribute('nrm', 'vec4').xyz, 0)).xyz))
  const paints = () => { const c = varying(attribute('col', 'vec4')), a = varying(attribute('aux', 'vec4')); return { albedo: c.rgb.mul(c.rgb), gloss: c.a, glow: a.x, rust: a.y, room: a.z } }

  // ----- steel, concrete, paint -----
  const solid = material()
  solid.colorNode = Fn(() => {
    const p = positionWorld, n = worldNormal(), k = paints(), w1 = weather({ p, n, ...k })
    return vec4(veil(shade({ p, n, albedo: w1.col, gloss: w1.gloss, glow: k.glow, room: k.room }), p), 1)
  })()
  // ----- grating and mesh: seen through from near, closing up with the distance -----
  const grate = material(THREE.DoubleSide)
  grate.colorNode = Fn(() => {
    const p = positionWorld, n = worldNormal(), k = paints(), l = p.distance(cameraPosition), flat = n.y.abs().greaterThan(.5)
    const wide = l.mul(u.px).mul(.75)
    const bars = (x, pitch, t) => { const f = fract(x.div(pitch)).sub(.5).abs().mul(pitch); return smoothstep(float(t).add(wide), float(t).sub(wide.mul(.2)), f) }
    const deck = max(bars(p.x, .042, .005), bars(p.z, .13, .007)), along = p.x.mul(n.z).sub(p.z.mul(n.x)), net = max(bars(along.add(p.y), .1, .0045), bars(along.sub(p.y), .1, .0045))
    // (far off it is part steel, part air: a fine screen of holes stands for that)
    const dither = fract(sin(floor(p.x.div(wide.mul(2.4))).mul(12.9898).add(floor(p.z.div(wide.mul(2.4))).mul(78.233)).add(floor(p.y.div(wide.mul(2.4))).mul(37.7))).mul(43758.5453)), far = smoothstep(6, 15, l)
    const cover = select(flat, mix(deck, float(1), far), mix(net, select(dither.lessThan(.24), 1, 0), smoothstep(14, 22, l)))
    If(cover.lessThan(.5), () => { Discard() })
    const w1 = weather({ p, n, ...k }), up = select(flat, vec3(0, n.y.sign(), 0), n)
    return vec4(veil(shade({ p, n: up, albedo: w1.col.mul(select(flat, mix(float(1), .55, far), 1)), gloss: w1.gloss, room: k.room }), p), 1)
  })()

  return {
    u, noise, haze, veil, shade, leafLight, hazeV, weather, solid, grate, material, lampsAt, lampsAtV, wayAt, worldNormal, paints, fires, FLARE, low,
    dispose() { lit.dispose(); way.dispose(); noise.dispose(); solid.dispose(); grate.dispose() },
  }
}
// a turn about y, in a shader
export const turned = (v, a) => { const c = cos(a), s = sin(a); return vec3(v.x.mul(c).add(v.z.mul(s)), v.y, v.z.mul(c).sub(v.x.mul(s))) }

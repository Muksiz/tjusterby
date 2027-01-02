// The refinery's night (world/oil/oilworld.js): what everything there is lit by, and the materials that read it. No three.js
// lights: the lamps are worked out into a volume (world/oil/oillight.js), the two flares are summed in the shader, and the sky
// and the haze are one function of the direction, so the far land fades into exactly the sky behind it. With `day` the sun and
// the sky light it instead (day.js), and lamps only the rooms.
import * as THREE from 'three/webgpu'
import { Fn, If, Discard, attribute, cameraPosition, cos, cross, dFdx, dFdy, exp, float, floor, fract, max, mix, modelWorldMatrix, normalize, positionWorld, pow, select, sin, smoothstep, texture, texture3D, uniform, varying, vec2, vec3, vec4 } from 'three/tsl'
import { rng } from '../../world/geo.js'
import { TEX } from '../../world/oil/oilkit.js'
import { DAY_CLEAR, createDay } from './day.js'

export const MOON_AT = new THREE.Vector3(.62, .46, .64).normalize()
// four tiling noises in one small picture: soft, softer still, grain, and blotches
export function noisePicture(n = 256) {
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

// light: lightSteps()'s; flares: [{ x, y, z }, ...] (two); day: it is day there; renderer: what it is drawn with (day.js)
export function createAir({ light, flares, low = false, day = false, renderer = null }) {
  const { w, h, d, box } = light, half = new Uint16Array(light.light.length)
  for (let i = 0; i < half.length; i++) { const v = light.light[i]; half[i] = v ? THREE.DataUtils.toHalfFloat(Math.min(v, 6e4)) : 0 }
  const lit = volume(half, w, h, d, THREE.HalfFloatType), way = volume(light.way, w, h, d, THREE.UnsignedByteType), noise = noisePicture()
  const u = { time: uniform(0), fire: [uniform(1), uniform(1)], winter: uniform(0), wet: uniform(.6), gleam: uniform(1), px: uniform(.002), lamps: uniform(1), beam: uniform(0), beamAt: uniform(new THREE.Vector3()), beamTo: uniform(new THREE.Vector3(1, 0, 0)) }
  const sun = day ? createDay(u, { box, low }) : null
  sun?.use(renderer)
  const b0 = vec3(box.x0, box.y0, box.z0), bs = vec3(box.x1 - box.x0, box.y1 - box.y0, box.z1 - box.z0)
  const at = p => p.sub(b0).div(bs)
  const lampsAt = p => texture3D(lit, at(p)).rgb.mul(u.lamps), wayAt = p => texture3D(way, at(p))
  // (in a vertex shader)
  const lampsAtV = p => texture3D(lit, at(p)).level(0).rgb.mul(u.lamps)
  const MOON = vec3(MOON_AT.x, MOON_AT.y, MOON_AT.z), FLARE = vec3(1, .47, .16), fires = flares.map(f => vec3(f.x, f.y + 6, f.z))

  // the sky without its clouds and stars: midnight blue overhead, the summer night's green-blue glow low in the north-west,
  // and the plant's own orange on whatever hangs low
  const haze = sun?.haze ?? Fn(([dir]) => {
    const y = max(dir.y, 0), low1 = exp(y.mul(-5.5)), nw = dir.x.mul(-.55).add(dir.z.mul(-.835)).mul(.5).add(.5)
    const c = mix(vec3(.0035, .0075, .021), vec3(.013, .028, .05), low1).toVar()
    c.addAssign(vec3(.045, .1, .115).mul(pow(nw, 3)).mul(exp(y.mul(-7))))
    c.addAssign(vec3(.13, .085, .035).mul(pow(nw, 7)).mul(exp(y.mul(-19))))
    c.addAssign(vec3(.03, .015, .005).mul(exp(y.mul(-3.2))))
    return c
  })
  // how much of the air one looks through
  const CLEAR = -1 / (day ? DAY_CLEAR : 2900)
  const veil = (col, p) => { const v = p.sub(cameraPosition), l = v.length(); return mix(haze(v.div(l)), col, exp(l.mul(CLEAR))) }

  // the lamps of the car or the bicycle one rides: a flat cone ahead of it, brightest low down
  const beam = (p, n) => {
    const v = p.sub(u.beamAt), r2 = v.dot(v), D = v.div(r2.sqrt()), ahead = D.dot(u.beamTo), lie = D.y.sub(u.beamTo.y)
    return vec3(1, .95, .84).mul(u.beam).mul(smoothstep(.8, .985, ahead)).mul(smoothstep(.09, -.03, lie).mul(.92).add(.08)).mul(max(n.dot(D).negate(), 0).mul(.8).add(.2)).mul(float(day ? 40 : 260).div(r2.add(34)))
  }
  // what lies in the direction R as seen from p, mirrored in something so glossy (0..1): the sky or the ground under it, or
  // the room, and the lit air the lamps hang in
  const mirrored = (p, R, gloss, room, one) => {
    const wide = gloss.oneMinus().mul(.55).add(.04), up = smoothstep(wide.negate(), wide, R.y), sky = haze(R)
    const out = mix(sun ? sky.mul(.34) : vec3(.016, .014, .013), sky, up), M = lampsAtV(p.add(R.mul(4))).mul(one.mul(.5).add(.5)).toVar()
    M.assign(M.div(M.dot(vec3(.3, .6, .1)).mul(.6).add(1)))
    return mix(out, vec3(.4, .37, .31).mul(up.mul(.5).add(.6)), room).add(M)
  }
  // the light on a surface: p, n in the world; albedo linear; gloss 0..1; glow 0..1; room 0..1. metal: 0..1, how much of it is bare
  // metal, which mirrors in its own colour (null: nothing mirrors its surroundings, as on Låg)
  const shade = ({ p, n, albedo, gloss = float(0), glow = float(0), room = float(0), wrap = .15, trace = false, thin = 0, metal = null }) => {
    const V = normalize(cameraPosition.sub(p)), q = p.add(n.mul(1.1)), L = lampsAt(q), W = wayAt(q), dir = W.xyz.mul(2).sub(1), one = W.w
    const out1 = float(1).sub(room)
    const nl = max(n.dot(dir), -.3).add(.3).div(1.3)
    // (what comes from one side falls on what faces it; the rest comes from everywhere)
    const E = L.mul(mix(float(.5), nl.mul(1.45).add(.05), one.mul(.85).add(.15))).toVar()
    // (right under a lamp the eye closes a little: strong light is eased, dim light left alone)
    E.assign(E.div(E.dot(vec3(.3, .6, .1)).mul(.75).add(1)))
    // (by day the sun falls in through the windows too)
    const direct = sun ? sun.SUNLIGHT.mul(u.direct).mul(sun.sunAt(p, n)).toVar() : null
    if (sun) E.addAssign(sun.skyOn(n).mul(out1).add(direct.mul(max(n.dot(sun.SUN).add(wrap).div(1 + wrap), thin))))
    else {
      E.addAssign(mix(vec3(.021, .019, .018), vec3(.038, .054, .08), n.y.mul(.5).add(.5)).mul(out1))
      // (the moon: cold and faint, but it draws the edge of everything the lamps leave out)
      E.addAssign(vec3(.125, .16, .215).mul(max(n.dot(MOON).add(wrap).div(1 + wrap), thin)).mul(out1))
    }
    E.addAssign(vec3(.46, .42, .35).mul(room).mul(n.y.mul(.2).add(n.x.mul(.13)).add(n.z.mul(.07)).add(.76)))
    E.addAssign(beam(p, n))
    // (7 to 110, written out: where the gloss is one number for the whole material, a mix() here would have only numbers in it, which
    // Firefox's WebGPU can't work out: it refuses the shader and what is painted with it isn't drawn)
    const spec = vec3(0).toVar(), sharp = gloss.mul(gloss).mul(103).add(7), bright = gloss.mul(gloss).mul(1.6)
    spec.addAssign(L.div(L.dot(vec3(.3, .6, .1)).mul(.3).add(1)).mul(one).mul(pow(max(n.dot(normalize(V.add(dir))), 0), sharp)))
    if (sun) spec.addAssign(direct.mul(pow(max(n.dot(normalize(V.add(sun.SUN))), 0), sharp)))
    else fires.forEach((f, i) => {
      const v = f.sub(p), r2 = v.dot(v), D = v.div(r2.sqrt()), e = FLARE.mul(u.fire[i].mul(7600)).div(r2.add(900)).mul(out1)
      E.addAssign(e.mul(max(n.dot(D).add(wrap).div(1 + wrap), thin)))
      spec.addAssign(e.mul(pow(max(n.dot(normalize(V.add(D))), 0), sharp)))
    })
    const c = (metal ? albedo.mul(E).mul(metal.mul(.8).oneMinus()).add(spec.mul(mix(vec3(bright), albedo.mul(sharp.mul(.045).add(.5)), metal))) : albedo.mul(E).add(spec.mul(bright))).toVar()
    // (rough paint and concrete mirror next to nothing: not worked out)
    if (metal) If(max(metal, gloss).greaterThan(.2), () => {
      const F0 = mix(vec3(.04), albedo, metal), F = F0.add(max(vec3(gloss), F0).sub(F0).mul(pow(float(1).sub(max(n.dot(V), 0)), 4)))
      c.addAssign(mirrored(p, V.negate().reflect(n), gloss, room, one).mul(F).mul(mix(gloss, float(1), metal)))
    })
    if (trace) {
      // (what shines shows the lit air it mirrors: two looks into the volume along the mirrored ray)
      const R = V.negate().reflect(n), f = pow(float(1).sub(max(n.dot(V), 0)), 4).mul(.85).add(.05).mul(trace)
      const M = lampsAt(p.add(R.mul(5))).mul(.5).add(lampsAt(p.add(R.mul(15))).mul(.5)).toVar()
      M.assign(M.div(M.dot(vec3(.3, .6, .1)).mul(.6).add(1)))
      c.addAssign(M.add(haze(R).mul(.8)).mul(f))
    }
    const shines = sun ? sun.glowing(glow, albedo, room) : glow
    return c.add(albedo.mul(shines.mul(shines)).mul(3.4))
  }

  // the same light, without the shine, worked out in a vertex shader: for leaves, which lie dozens deep before the eye.
  // What it falls on is multiplied by it; hazeV is the air before that: its colour, and how much comes through
  const leafLight = ({ p, n, wrap = .7, thin = .22, sun: reach = float(1) }) => Fn(() => {
    if (sun) return sun.skyOn(n).mul(reach.mul(.55).add(.45)).add(sun.sunOn(n, wrap, thin).mul(reach).mul(.8)).add(beam(p, n))
    const q = p.add(n.mul(1.1)), L = lampsAtV(q), W = texture3D(way, at(q)).level(0), dir = W.xyz.mul(2).sub(1), nl = max(n.dot(dir), -.3).add(.3).div(1.3)
    const E = L.mul(mix(float(.5), nl.mul(1.45).add(.05), W.w.mul(.85).add(.15))).toVar()
    E.assign(E.div(E.dot(vec3(.3, .6, .1)).mul(.75).add(1)))
    E.addAssign(mix(vec3(.021, .019, .018), vec3(.038, .054, .08), n.y.mul(.5).add(.5)))
    E.addAssign(vec3(.125, .16, .215).mul(max(n.dot(MOON).add(wrap).div(1 + wrap), thin)))
    E.addAssign(beam(p, n))
    fires.forEach((f, i) => { const v = f.sub(p), r2 = v.dot(v); E.addAssign(FLARE.mul(u.fire[i].mul(7600)).div(r2.add(900)).mul(max(n.dot(v.div(r2.sqrt())).add(wrap).div(1 + wrap), thin))) })
    return E
  })()
  const hazeV = p => Fn(() => { const v = p.sub(cameraPosition), l = v.length(); return vec4(haze(v.div(l)), exp(l.mul(CLEAR))) })()

  // paint as the years leave it: grime in streaks down the walls, blotches of rust where there is any, snow on top. Indoors
  // the same two looks at the noise give what a floor, a wall or a chair is made of its grain (tex: oilkit.js TEX)
  const hash = v => fract(sin(v.dot(vec2(12.9898, 78.233))).mul(43758.5453))
  // deep: also its relief (the normal it has with it, near the eye) and how much of it is bare metal (not on Låg)
  const weather = ({ p, n, albedo, rust = float(0), gloss, room = float(0), tex = null, deep = false }) => {
    const side = p.x.mul(n.z.abs()).add(p.z.mul(n.x.abs())), N = n.abs()
    // (the grime and the rust are laid on from the one side a surface faces most: blended between two, as `side` is, they would
    // be drawn out into long streaks round a pipe or a tank)
    const face = select(N.x.greaterThan(N.z), p.z, p.x), lies = select(N.y.greaterThan(.7), 1, 0)
    const wallUv = vec2(face.mul(.23).add(p.x.add(p.z).mul(.03)), p.y.mul(.045)), flat = smoothstep(.6, .8, n.y.abs())
    const far = p.distance(cameraPosition), id = tex === null ? null : floor(tex.mul(25.5).add(.5)).toVar(), made = id === null ? null : id.lessThan(24.5).and(room.greaterThan(.4)), is = k => id.equal(k), on = mix(vec2(side, p.y), p.xz, flat)
    let ua = mix(wallUv, p.xz.mul(.11), lies), ub = mix(vec2(face.mul(.61), p.y.mul(.57)), p.xz.mul(.53), lies)
    if (made) {
      // (along the grain of a board, or the grain of what is not wood)
      const grainA = select(is(1), p.xz.mul(vec2(.16, 1.9)), select(is(2), p.zx.mul(vec2(.16, 1.9)), select(is(5), vec2(p.x.add(p.z.mul(.2)).mul(.45), p.z.sub(p.x.mul(.2)).add(p.y).mul(3.1)), select(is(13), on.mul(vec2(.3, 9)), select(is(6), on.mul(1.7), on.mul(.31))))))
      const grainB = select(is(1).or(is(2)).or(is(5)), grainA.mul(vec2(2.3, 3.1)), select(is(6), on.mul(4.3), on.mul(3.7)))
      ua = select(made, grainA, ua); ub = select(made, grainB, ub)
    }
    const a = texture(noise, ua).toVar(), b = texture(noise, ub).toVar()
    const out1 = float(1).sub(room), dirt = smoothstep(.42, .78, a.x.mul(.7).add(b.x.mul(.3))).mul(mix(float(.5), float(.2), flat)).mul(out1)
    const spots = smoothstep(rust.oneMinus().mul(.62).add(.12), rust.oneMinus().mul(.62).add(.34), a.w.mul(.55).add(b.y.mul(.45))).mul(smoothstep(0, .1, rust))
    const iron = mix(vec3(.06, .031, .02), vec3(.36, .165, .07), b.x.mul(.75).add(a.x.mul(.35))).mul(b.z.mul(.5).add(.72))
    const col = mix(albedo.mul(float(1).sub(dirt)), iron, spots).toVar(), snow = smoothstep(.5, .8, n.y.add(b.x.mul(.25).sub(.1))).mul(u.winter).mul(out1), shiny = gloss.toVar()
    // (concrete is cast in slabs, floors indoors are laid with tiles: their joints)
    const plain = select(gloss.lessThan(.14).or(room.greaterThan(.5).and(gloss.greaterThan(.45))), .4, 0)
    const step = mix(float(4.5), float(1.2), room), j = fract(p.xz.div(step)).sub(.5).abs().mul(step), joint = smoothstep(float(.014).add(far.mul(u.px)), .004, step.mul(.5).sub(max(j.x, j.y))).mul(smoothstep(.95, .99, n.y)).mul(made ? select(made, 0, plain) : plain).mul(smoothstep(50, 10, far))
    col.mulAssign(float(1).sub(joint))
    // (the relief, in metres: the joints and seams, which lie deep, and how high each of the noises in b stands)
    const high = deep ? joint.mul(-.006).toVar() : null, rough = deep ? vec3(0).toVar() : null
    const deepens = h => { if (deep) high.subAssign(h) }, grainy = h => { if (deep) rough.assign(vec3(0, 0, h)) }
    if (deep) {
      // (rust flakes off in scabs and pits; cast concrete is grainy; a metal sheet is never quite flat)
      const cast = smoothstep(.16, .12, gloss)
      rough.assign(vec3(.016, 0, .011).mul(spots).add(vec3(.008, 0, .007).mul(cast)).add(vec3(0, select(is(TEX.sheet), .016, select(is(TEX.zinc), .009, .0025)), 0)).mul(out1))
    }
    if (made) {
      const near = smoothstep(26, 5, far), px = far.mul(u.px)
      // the seams of a pattern `w` wide: 1 in the seam, t half as wide as it is
      const seam = (x, w, t) => smoothstep(float(t).add(px), float(t).mul(.4), float(w * .5).sub(fract(x.div(w)).sub(.5).abs().mul(w)))
      If(made, () => {
        If(is(1).or(is(2)), () => {
          const q = select(is(1), p.xz, p.zx), row = floor(q.y.div(.145)), l = q.x.add(hash(vec2(row, 3)).mul(1.9)), one = hash(vec2(row, floor(l.div(1.9))))
          col.mulAssign(one.mul(.34).add(.8).mul(a.x.mul(.34).add(b.z.mul(.2)).add(.72)).mul(float(1).sub(max(seam(q.y, .145, .0022), seam(l, 1.9, .002)).mul(.62).mul(near))))
          shiny.mulAssign(a.x.mul(.35).add(.82)); deepens(max(seam(q.y, .145, .0022), seam(l, 1.9, .002)).mul(.004))
        }).ElseIf(is(3), () => {
          const c = floor(p.xz.div(.5)), odd = fract(c.x.add(c.y).mul(.5)).mul(2)
          col.mulAssign(odd.mul(.09).add(.9).mul(b.z.mul(.55).add(.72)).mul(sin(select(odd.greaterThan(.5), p.x, p.z).mul(420)).mul(.07).mul(smoothstep(7, 1.5, far)).add(1))); grainy(.0025)
        }).ElseIf(is(4), () => {
          const bar = max(seam(p.x, .6, .013), seam(p.z, .6, .013)), shade2 = max(seam(p.x, .6, .024), seam(p.z, .6, .024))
          col.mulAssign(float(1).sub(shade2.mul(.24)).add(bar.mul(.3)).mul(float(1).sub(smoothstep(.62, .75, b.z).mul(.22).mul(smoothstep(9, 2, far)))).mul(b.x.mul(.08).add(.94))); deepens(shade2.mul(.004)); grainy(.0008)
        }).ElseIf(is(5), () => { col.mulAssign(a.x.mul(.55).add(b.z.mul(.16)).add(.62)); shiny.mulAssign(a.x.mul(.3).add(.84)) })
          .ElseIf(is(6), () => {
            const chip = smoothstep(.6, .66, a.z), chip2 = smoothstep(.63, .69, b.z), l = max(seam(p.x, 1.8, .004), seam(p.z, 1.8, .004))
            col.assign(mix(mix(col.mul(b.y.mul(.12).add(.92)), col.mul(.48), chip.mul(.75)), vec3(.78, .72, .6), chip2.mul(.5)).mul(float(1).sub(l.mul(near).mul(.45))))
          }).ElseIf(is(7), () => { col.mulAssign(a.x.mul(.12).add(b.z.mul(.07)).add(.905)); grainy(.0006) })
          .ElseIf(is(8), () => {
            const g = max(seam(on.x, .15, .0022), seam(on.y, .15, .0022)), one = hash(floor(on.div(.15)))
            col.mulAssign(one.mul(.1).add(.93).mul(float(1).sub(g.mul(.4).mul(near)))); shiny.mulAssign(float(1).sub(g.mul(.8))); deepens(g.mul(.003))
          }).ElseIf(is(9), () => { col.mulAssign(b.z.mul(.6).add(.68).mul(sin(on.x.mul(900)).mul(sin(on.y.mul(900))).mul(.16).mul(smoothstep(3, .6, far)).add(1))); grainy(.002) })
          .ElseIf(is(10), () => { const g = max(seam(p.x, 3, .004), seam(p.z, 3, .004)); col.mulAssign(a.x.mul(.3).add(b.x.mul(.14)).add(.76).mul(float(1).sub(g.mul(.5).mul(near)))); shiny.mulAssign(a.w.mul(.7).add(.55)); deepens(g.mul(.004)); grainy(.0008) })
          .ElseIf(is(11), () => {
            const c = floor(p.xz.div(.6)), g = max(seam(p.x, .6, .003), seam(p.z, .6, .003)), air1 = smoothstep(.9, .91, hash(c)), d = fract(p.xz.div(.04)).sub(.5).length()
            col.mulAssign(hash(c.add(7)).mul(.07).add(.94).mul(b.z.mul(.2).add(.88)).mul(float(1).sub(g.mul(.55).mul(near))).mul(float(1).sub(air1.mul(smoothstep(.34, .26, d)).mul(.8).mul(smoothstep(9, 3, far))))); deepens(g.mul(.002))
          }).ElseIf(is(12), () => { const f = fract(side.div(.07)), k = smoothstep(0, .1, f).mul(smoothstep(.72, .62, f)), one = hash(vec2(floor(side.div(.07)), 1)); col.mulAssign(mix(k.mul(.82).add(.18).mul(one.mul(.3).add(.8)), float(.62), smoothstep(4, 12, far)).mul(a.x.mul(.3).add(.8))); deepens(k.mul(-.01)) })
          .ElseIf(is(13), () => { col.mulAssign(a.z.mul(.3).add(.84)) })
          .ElseIf(is(14), () => { col.mulAssign(b.z.mul(.3).add(.84)); shiny.mulAssign(b.z.mul(.6).add(.6)); grainy(.0015) })
      })
    }
    col.assign(mix(col, vec3(.7, .74, .8), snow))
    const made1 = { col, gloss: shiny.mul(float(1).sub(spots.mul(.85))).mul(float(1).sub(dirt.mul(.5))).mul(float(1).sub(snow)) }
    if (!deep) return made1
    // the normal leans with the relief. The noises' slope is taken from their picture a little to either side, along the two ways
    // it lies on the surface; the seams', sharp lines, from how the height changes from pixel to pixel
    const near1 = smoothstep(mix(float(6), float(3), room), mix(float(34), float(12), room), far).oneMinus().mul(snow.oneMinus()).toVar(), e = 1.5 / 256
    const gx = dFdx(ub).toVar(), gy = dFdy(ub).toVar(), px1 = dFdx(p).toVar(), py1 = dFdy(p).toVar(), hx = dFdx(high).toVar(), hy = dFdy(high).toVar(), lean = vec3(0).toVar()
    // (past where it shows, as most of the plant is, nothing of it is worked out; nor on the line up a round shell where the picture
    // starts being laid from another side: a jump there is no relief)
    If(near1.greaterThan(.01).and(gx.abs().add(gy.abs()).dot(vec2(1)).lessThan(.5)), () => {
      const slope = d => texture(noise, ub.add(d)).grad(gx, gy).xyz.sub(b.xyz).dot(rough).div(e)
      const per = select(made, vec2(select(is(6), 4.3, 3.7)), mix(vec2(.61, .57), vec2(.53), lies)).toVar()
      const su = slope(vec2(e, 0)).mul(per.x).toVar(), sv = slope(vec2(0, e)).mul(per.y).toVar(), wall = select(N.x.greaterThan(N.z), vec3(0, sv, su), vec3(su, sv, 0))
      const r1 = cross(py1, n).toVar(), r2 = cross(n, px1), det = px1.dot(r1).toVar()
      lean.assign(r1.mul(hx).add(r2.mul(hy)).mul(det.sign()).div(det.abs().max(1e-9)).add(select(lies.greaterThan(.5), vec3(su, 0, sv), wall)).mul(near1))
    })
    lean.subAssign(n.mul(n.dot(lean)))
    const bare = select(is(TEX.sheet), .85, select(is(TEX.zinc), .5, select(is(TEX.brushed), .6, 0)))
    // (no steeper than 45 degrees, where the surface is seen from its edge)
    return { ...made1, n: normalize(n.sub(lean.div(max(lean.length(), 1)))), metal: bare.mul(spots.oneMinus()).mul(dirt.mul(.5).oneMinus()).mul(snow.oneMinus()) }
  }

  const material = (side = THREE.FrontSide) => { const m = new THREE.MeshBasicNodeMaterial({ side }); m.fog = false; return m }
  const worldNormal = () => normalize(varying(modelWorldMatrix.mul(vec4(attribute('nrm', 'vec4').xyz, 0)).xyz))
  const paints = () => { const c = varying(attribute('col', 'vec4')), a = varying(attribute('aux', 'vec4')); return { albedo: c.rgb.mul(c.rgb), gloss: c.a, glow: a.x, rust: a.y, room: a.z, tex: a.w } }

  // ----- steel, concrete, paint -----
  const solid = material(), painted = normal => Fn(() => {
    const p = positionWorld, n = normal(), k = paints(), w1 = weather({ p, n, ...k, deep: !low })
    // (a painted window that shines at night, oilkit.js PAINT.window, is dark glass by day)
    const albedo = sun ? w1.col.mul(mix(vec3(1), vec3(.05, .09, .16), smoothstep(.285, .3, k.glow).mul(smoothstep(.36, .34, k.glow)).mul(k.room.oneMinus()))) : w1.col
    return vec4(veil(shade({ p, n: w1.n ?? n, albedo, gloss: w1.gloss, glow: k.glow, room: k.room, metal: w1.metal ?? null }), p), 1)
  })()
  solid.colorNode = painted(worldNormal)
  // the same for a model that stands in many places (parts.js): iX, iY and iZ are its axes in the world, iAt its middle
  const placed = material(), axes = v => attribute('iX', 'vec3').mul(v.x).add(attribute('iY', 'vec3').mul(v.y)).add(attribute('iZ', 'vec3').mul(v.z))
  placed.positionNode = axes(attribute('position', 'vec3')).add(attribute('iAt', 'vec3'))
  // (one stretched along an axis has its slopes turned the other way: by the square of that axis' length)
  const less = k => attribute(k, 'vec3').div(attribute(k, 'vec3').dot(attribute(k, 'vec3')))
  placed.colorNode = painted(() => { const v = attribute('nrm', 'vec4'); return normalize(varying(less('iX').mul(v.x).add(less('iY').mul(v.y)).add(less('iZ').mul(v.z)))) })
  // ----- the soft dark under things, and the light pools: patches laid on what is built (oilkit.js soft, fade) -----
  const soft = material(THREE.DoubleSide); soft.transparent = true; soft.depthWrite = false; soft.polygonOffset = true; soft.polygonOffsetFactor = -1; soft.polygonOffsetUnits = -2; soft.premultipliedAlpha = true; soft.blending = THREE.CustomBlending; soft.blendSrc = THREE.OneFactor; soft.blendDst = THREE.OneMinusSrcAlphaFactor
  soft.colorNode = Fn(() => {
    const s = varying(attribute('at', 'vec4')), k = varying(attribute('how', 'vec3'))
    const d = s.zw.sub(s.xy.abs()), e = max(k.y, .001), r = e.sub(d.x).max(0).mul(e.sub(d.x).max(0)).add(e.sub(d.y).max(0).mul(e.sub(d.y).max(0))).sqrt().div(e)
    const patch = smoothstep(1, 0, r), up = s.y.oneMinus().mul(s.y.oneMinus()), a = select(k.y.lessThan(0), up, patch).mul(k.x)
    // (no pools of lamplight by day)
    return vec4(vec3(1, .86, .62).mul(a).mul(sun ? 0 : k.z), a.mul(select(k.z.greaterThan(0), 0, 1)))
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
    const w1 = weather({ p, n, ...k, tex: null }), up = select(flat, vec3(0, n.y.sign(), 0), n)
    return vec4(veil(shade({ p, n: up, albedo: w1.col.mul(select(flat, mix(float(1), .55, far), 1)), gloss: w1.gloss, room: k.room }), p), 1)
  })()

  return {
    // (by day the windows out there are dark, and the houses' paint and the woods stand in the sun: land.js)
    ...(sun ? { lit: 0, paint: .62, needles: vec3(.03, .052, .022), crown: vec3(.075, .115, .032) } : {}),
    day: sun, u, noise, haze, veil, shade, leafLight, hazeV, weather, solid, placed, grate, soft, material, lampsAt, lampsAtV, wayAt, worldNormal, paints, fires, FLARE, low,
    dispose() { lit.dispose(); way.dispose(); noise.dispose(); sun?.dispose(); solid.dispose(); placed.dispose(); grate.dispose(); soft.dispose() },
  }
}
// a turn about y, in a shader
export const turned = (v, a) => { const c = cos(a), s = sin(a); return vec3(v.x.mul(c).add(v.z.mul(s)), v.y, v.z.mul(c).sub(v.x.mul(s))) }

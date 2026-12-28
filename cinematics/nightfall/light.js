// The exposure over Sköldvik. A moving sun, a polar star field and an HDR lens for the mission's night shaders.
import * as T from 'three/webgpu'
import { Fn, attribute, cameraPosition, cos, exp, float, fract, max, mix, normalize, positionWorld, select, sin, smoothstep, texture, uniform, uv, varying, vec2, vec3, vec4 } from 'three/tsl'
import { rng } from '../../src/world/geo.js'
import { daylight, ease, fadeAt, lapse } from './plan.js'

// Each line keeps its own radius and follows the same celestial pole. The shutter opens, then catches up with the stars.
function trails(scene) {
  const r = rng(955), a = [], indices = [], turn = uniform(0), arc = uniform(0), gain = uniform(0)
  for (let i = 0; i < 970; i++) {
    const radius = Math.sqrt(r()) * 1.16, angle = r() * 6.283, power = .07 + r() ** 5 * .95
    for (let j = 0; j <= 56; j++) {
      const n = a.length / 4
      a.push(radius, angle, power, j / 56)
      if (j) indices.push(n - 1, n)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(a.length / 4 * 3), 3))
  geo.setAttribute('orbit', new T.Float32BufferAttribute(a, 4))
  geo.setIndex(indices)
  const m = new T.LineBasicNodeMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending })
  const o = attribute('orbit', 'vec4'), phase = o.y.add(turn).sub(o.w.mul(arc))
  const pole = vec3(-.085, .551, -.83), right = vec3(.995, 0, -.102), up = right.cross(pole)
  const dir = pole.add(right.mul(cos(phase).mul(o.x))).add(up.mul(sin(phase).mul(o.x)))
  m.positionNode = cameraPosition.add(dir.mul(3500))
  m.colorNode = vec4(vec3(.58, .81, 1).mul(varying(o.z.mul(o.w.oneMinus()).mul(smoothstep(.04, .26, dir.y)))).mul(gain), 1)
  const lines = new T.LineSegments(geo, m)
  lines.frustumCulled = false
  scene.add(lines)
  return u => {
    lines.visible = u > 0 && u < 1
    turn.value = ease(u) * 2.64
    arc.value = .009 + Math.min(ease(u), 2 * (1 - ease(u)), .49) * 2.64
    gain.value = ease(u * 5) * ease((1 - u) * 7) * 1.45
  }
}

export function light({ air, scene }) {
  const day = uniform(1), dusk = uniform(0), sun = uniform(new T.Vector3())
  const stars = trails(scene)
  const shade = air.shade, leaf = air.leafLight
  const sunlight = n => day.mul(n.dot(sun).max(0).mul(1.05).add(.46)).add(vec3(.48, .18, .07).mul(dusk))
  air.shade = surface => shade(surface).add(surface.albedo.mul(sunlight(surface.n)))
  air.leafLight = leafSet => leaf(leafSet).add(sunlight(leafSet.n).mul(leafSet.sun))
  // Draw over the level's sky during the lapse. Cloud bands move faster than the steam below.
  const sky = air.material(T.BackSide)
  sky.depthTest = sky.depthWrite = false
  sky.colorNode = Fn(() => {
    const ray = normalize(positionWorld.sub(cameraPosition)), h = ray.y.max(0)
    const p = ray.xz.div(h.add(.12)).mul(.08).add(air.u.time.mul(vec2(.012, .002)))
    const aloft = texture(air.noise, p).x.mul(.66).add(texture(air.noise, p.mul(2.9)).w.mul(.34))
    const fall = exp(h.mul(-4)), glare = ray.dot(sun).sub(1)
    const blue = mix(vec3(.045, .28, .81), vec3(.6, .84, 1.17), fall)
    const pink = mix(vec3(.085, .035, .17), vec3(1.7, .26, .047), exp(h.mul(-7)))
    const clouds = smoothstep(.38, .67, aloft).mul(smoothstep(.002, .12, h))
    const c = mix(blue.mul(day), pink, dusk).mul(clouds.mul(-.5).add(1))
    const disc = smoothstep(-.00029, -.00024, glare).mul(7).add(exp(glare.mul(25)).mul(1.2)).add(exp(glare.mul(420)).mul(2.2))
    return vec4(c.add(vec3(1, .52, .16).mul(disc).mul(clouds.oneMinus()).mul(day.add(dusk))).add(air.haze(ray)), 1)
  })()
  const dome = new T.Mesh(new T.SphereGeometry(80, 48, 24), sky)
  dome.frustumCulled = false
  dome.renderOrder = -19
  scene.add(dome)
  const base = air.solid.colorNode
  air.solid.colorNode = Fn(() => {
    const { albedo, gloss, room } = air.paints(), n = air.worldNormal()
    const v = normalize(cameraPosition.sub(positionWorld)), rim = max(n.dot(v), 0).oneMinus().pow(4)
    const paint = albedo.mul(n.y.mul(.18).add(.33).add(max(n.dot(sun), 0).mul(1.25)))
    const edge = vec3(.08, .27, .49).mul(rim.mul(gloss)).mul(room.oneMinus())
    const light = paint.mul(day.mul(.72).add(vec3(1, .32, .12).mul(dusk))).mul(room.mul(-.88).add(1))
    return vec4(base.rgb.add(light).add(edge), 1)
  })()
  return (t, shot) => {
    const u = shot.lapse ?? lapse(t)
    dome.visible = u < .6
    dome.position.set(...shot.eye)
    day.value = shot.daylight ?? daylight(t)
    dusk.value = ease(u / .31) * (1 - ease((u - .31) / .29))
    sun.value.set(.31 - .4 * u, .48 - 1.47 * u, -.9).normalize()
    air.u.lamps.value = .17 + .83 * ease((u - .18) / .31)
    stars(ease((u - .39) / .61))
  }
}

// Focus with the camera. Soft halos and horizontal glints sample the unclipped highlights before tone mapping.
export function lens(renderer, width, height) {
  const sceneTarget = new T.RenderTarget(width, height, {
    type: T.HalfFloatType, samples: 4, depthTexture: new T.DepthTexture(width, height),
  })
  // Resolve MSAA first. An invalid HDR sample can otherwise light up an entire block of the
  // bloom pyramid, particularly over the distant tree line in the plant flyover.
  const target = new T.RenderTarget(width, height, {
    type: T.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter,
  })
  const resolve = new T.NodeMaterial()
  resolve.fragmentNode = Fn(() => {
    const c = texture(sceneTarget.texture, uv()).rgb
    return vec4(select(c.abs().dot(vec3(1)).lessThan(192), c, vec3(0)), 1)
  })()
  const clean = new T.QuadMesh(resolve)
  const exposure = uniform(1), visibility = uniform(1), focus = uniform(1), iris = uniform(0), mist = uniform(0), haze = uniform(1), plain = uniform(0), clock = uniform(0)
  const material = new T.NodeMaterial()
  material.fragmentNode = Fn(() => {
    const st = uv(), offset = st.sub(.5)
    const picture = texture(target.texture, st)
    const depth = p => float(.08).div(texture(sceneTarget.depthTexture, p).r.mul(-.99999111).add(1))
    const distance = depth(st)
    // Paired depth samples darken inside corners. Reject silhouettes across large depth jumps.
    const shade = float(0).toVar()
    for (let i = 0; i < 7; i++) {
      const r = .0016 + i * .002, a = i * 2.4
      const step = vec2(Math.cos(a) * r, Math.sin(a) * r * width / height)
      const delta = depth(st.add(step)).add(depth(st.sub(step))).mul(.5).div(distance)
      shade.addAssign(smoothstep(1 - r * .4, 1 - r * 2.8, delta).mul(smoothstep(.72, .89, delta)))
    }
    const blur = distance.reciprocal().sub(focus).abs().mul(iris).min(3.8)
    const detail = picture.level(blur).rgb.mul(shade.mul(-.073).add(1))
    const light = picture.level(3).rgb.mul(.54).add(picture.level(5).rgb.mul(.46))
    const beam = vec3(0).toVar()
    for (let i = -8; i <= 8; i++) {
      const tap = texture(target.texture, st.add(vec2(i * .0032, 0))).level(3.2).rgb
      beam.addAssign(tap.sub(.64).clamp(0, 3).mul(.019 * (1 - Math.abs(i) / 9)))
    }
    const fog = vec3(.095, .18, .32).add(vec3(.39, .15, .046).mul(mist))
    const glow = light.min(4).mul(.12).add(light.sub(.35).clamp(0, 3).mul(.22))
    const rgb = detail.add(glow).add(beam.mul(vec3(.7, .88, 1.25))).add(fog.mul(smoothstep(30, 610, distance)).mul(haze.mul(.18)))
    const y = rgb.dot(vec3(.21, .71, .08))
    const tint = mix(vec3(.72, .96, 1.27), vec3(1.12, .95, .82), smoothstep(.02, .44, y))
    const grain = fract(sin(st.dot(vec2(1653.2, 369.71)).add(clock)).mul(43758.5)).sub(.5)
    const c = rgb.mul(tint).mul(offset.dot(offset).mul(-1.22).add(1)).mul(grain.mul(.036).add(.94))
    // (plain: as the game itself draws it, without the lens; 1.41: the refinery's exposure at night, oilworld.js)
    return vec4(mix(c.mul(exposure), picture.rgb.mul(1.41), plain).mul(visibility), 1)
  })()
  const quad = new T.QuadMesh(material)
  return (scene, cam, t, shot) => {
    const [x, y, z] = shot.target
    const distance = Math.hypot(x - cam.position.x, y - cam.position.y, z - cam.position.z)
    focus.value = 1 / (distance - (shot.name === 'sleep' ? .07 : shot.name === 'fox' ? .12 : 0))
    iris.value = shot.iris ?? ({ fox: 2, sleep: 1, bensa: 3, sample: 3, cad: 2, director: 3, smoke: 3, van: 13, bikes: 6, gauges: 2, cargo: .55, car: 9, return: 9, model: 1.3 })[shot.name] ?? 0
    mist.value = shot.daylight ?? daylight(t)
    exposure.value = shot.exposure ?? ({ flare: .51, aerial: .72, drums: .68, bensa: 1.24, control: .76, cargo: .73, fox: .95, sleep: .95, cad: .72, meeting: .78, director: .85, sample: .75 })[shot.name] ?? 1
    haze.value = shot.haze ?? 1
    plain.value = shot.plain ?? 0
    clock.value = t * 57
    visibility.value = shot.visibility ?? fadeAt(t) ** 2
    renderer.setRenderTarget(sceneTarget)
    renderer.render(scene, cam)
    renderer.setRenderTarget(target)
    clean.render(renderer)
    renderer.setRenderTarget(null)
    quad.render(renderer)
  }
}

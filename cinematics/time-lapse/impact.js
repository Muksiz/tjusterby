// Column 7 in decay.js. All movement is sampled in seconds from ground contact, even on a seek.
import * as T from 'three'
import { group } from '../arkivet-lib/model.js'
import { random } from '../arkivet-lib/print.js'
import { ease } from '../arkivet-lib/reel.js'

// Roll over the downwind edge of the skirt. A gradual loss of support gives way to a gravity-driven fall.
// The galleries fold under the shell. Only the torn head and loose iron have enough travel to bounce.
export function topple(shell, crown, ladder, feed, inlet) {
  const x = shell.position.x
  const spray = blowout(group(shell.parent, x, 0, shell.position.z))
  return dt => {
    const t = Math.max(0, dt), falling = Math.max(0, Math.min(4.2, dt + 4.2))
    const angle = Math.PI / 2 * (Math.cosh(.56 * falling) - 1) / (Math.cosh(.56 * 4.2) - 1)
    const crush = 1 - Math.exp(-t * 13)
    const buckle = ease((dt + .055) / .16)
    shell.rotation.z = -angle + .009 * Math.sin(24 * t) * Math.exp(-7 * t)
    shell.position.x = x + 2.3 * (1 - Math.cos(angle)) - .44 * crush
    shell.position.y = 2.3 * Math.sin(angle) - .55 * crush
    inlet.scale.y = 1 - .68 * ease(angle / .8)
    feed.scale.x = 1 - .51 * buckle
    feed.position.x = .55 * buckle
    feed.rotation.y = .14 * buckle
    ladder.position.set(1.48 * buckle, 0, .8 * buckle)
    const tear = 1 - Math.exp(-t * 4.6)
    crown.rotation.set(1.18 * tear, 0, .44 * tear)
    crown.position.set(.9 * tear - Math.max(0, t * (2.1 - 4.9 * t)), 42 + 1.75 * tear, 3.6 * tear)
    spray(dt)
  }
}

// Translucent, turbulent sheets of soil and water ejected from both sides of the cylinder.
// Give each sheet a different patch of noise and let finer spray hang above the heavy dirt.
function mist(parent, rnd) {
  const geometry = new T.PlaneGeometry()
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `
      varying vec2 uv0;
      varying vec3 plume;
      void main() {
        vec4 centre = modelViewMatrix * instanceMatrix[3];
        centre.xy += position.xy * vec2(instanceMatrix[0].x, instanceMatrix[1].y);
        gl_Position = projectionMatrix * centre;
        uv0 = uv;
        plume = instanceColor;
      }`,
    fragmentShader: `
      varying vec2 uv0;
      varying vec3 plume;
      float hash(vec2 p) {
        vec3 q = fract(p.xyx * vec3(.1031,.1030,.0973));
        q += dot(q, q.yzx + 33.33);
        return fract((q.x + q.y) * q.z);
      }
      float noise(vec2 p) {
        vec2 i = floor(p), f = smoothstep(0.,1.,fract(p));
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main() {
        vec2 p = uv0 * 2. - 1.;
        vec2 q = p * 2.6 + vec2(plume.x,plume.y);
        float n = .54*noise(q) + .27*noise(q*2.15) + .13*noise(q*4.6) + .06*noise(q*10.);
        float density = 1. - smoothstep(.05,1.,dot(p,p) + .96*(n-.46));
        vec3 tint = mix(vec3(.026,.015,.008), vec3(.34,.34,.36), clamp(.02+.39*p.y+.62*n+.27*plume.y,0.,1.));
        gl_FragColor = vec4(tint, plume.z * density * (1.-smoothstep(.72,1.,dot(p,p))));
      }`,
  })
  const clouds = new T.InstancedMesh(geometry, material, 170)
  const pose = new T.Matrix4(), tint = new T.Color()
  parent.add(clouds)
  clouds.setColorAt(0, tint)
  clouds.userData.own = true
  clouds.frustumCulled = false
  const puffs = Array.from({ length: clouds.count }, (_, i) => {
    const side = i % 2 ? 1 : -1, u = i % 5 ? Math.sqrt(rnd()) : rnd()
    const fine = rnd() < .38
    return { side, x: 2 + 42 * u, start: .075 * (1 - u) + rnd() * .08 - .025,
      span: (fine ? 2.05 : .96) * (.8 + .6 * rnd()), speed: (2 + 5 * rnd()) * (.55 + .45 * u),
      lift: (fine ? 3.4 : 1.24) * (.4 + rnd()), size: 2.8 + 5 * rnd(), seed: rnd() * 300,
      opacity: (fine ? .27 : .65) * (.6 + .4 * u) }
  }).sort((a, b) => a.side - b.side)
  return dt => {
    clouds.visible = dt > 0 && dt < 2.9
    if (!clouds.visible) return
    let count = 0
    for (const p of puffs) {
      const t = dt - p.start, age = t / p.span
      if (age <= 0 || age >= 1) continue
      const spread = 1 - Math.exp(-4.6 * t)
      const size = p.size * (.16 + .64 * spread + age)
      pose.makeScale(size * 1.26, size * .83, 1)
      pose.setPosition(p.x + .9 * t, .2 + p.lift * spread, p.side * (1.3 + p.speed * spread))
      clouds.setMatrixAt(count, pose)
      clouds.setColorAt(count++, tint.setRGB(p.seed, age, p.opacity * ease(t / .095) * (1 - ease(age))))
    }
    clouds.count = count
    clouds.instanceMatrix.needsUpdate = true
    if (count) clouds.instanceColor.needsUpdate = true
  }
}

function blowout(parent) {
  const rnd = random(348), billow = mist(parent, rnd)
  const mesh = new T.InstancedMesh(new T.DodecahedronGeometry(1), new T.MeshStandardMaterial({ roughness: .94 }), 340)
  mesh.userData.own = true
  mesh.frustumCulled = false
  parent.add(mesh)
  const pose = new T.Object3D(), color = new T.Color()
  const pieces = Array.from({ length: mesh.count }, (_, i) => {
    const u = Math.sqrt(rnd()), side = i % 2 ? -1 : 1, iron = i % 11 === 0
    const radius = .045 + rnd() ** 2 * .21, speed = 1.5 + u * rnd() * (i % 4 ? 7 : 10.5)
    mesh.setColorAt(i, color.set(iron ? 0xa06037 : i % 3 ? 0x302018 : 0x887568))
    return { x: 2 + 42 * u, side, radius, length: iron ? .53 + rnd() : radius * 1.42,
      start: .085 * (1 - u) + .09 * rnd(), vx: rnd() * 5 - 2, vz: side * (1 + rnd() * 6),
      speed, spin: rnd() * 18 - 9 }
  })
  let settled = false
  return dt => {
    parent.visible = dt > 0
    if (!parent.visible) return
    billow(dt)
    if (settled && dt > 3.2) return
    settled = dt > 3.2
    for (let i = 0; i < pieces.length; i++) {
      const p = pieces[i]
      // A low second skip then a short skid, with a different resting angle for every shard.
      const t = Math.max(0, dt - p.start), flight = p.speed / 4.905
      const skip = Math.max(0, Math.min(t - flight, flight * .22))
      const air = Math.min(t, flight), travel = air + .53 * skip + .05 * (1 - Math.exp(-9 * Math.max(0, t - flight - skip)))
      const y = 4.905 * (air * (flight - air) + skip * (flight * .22 - skip))
      pose.position.set(p.x + p.vx * travel, .7 * p.radius + y, p.side * 2.25 + p.vz * travel)
      pose.rotation.set(0, p.spin * travel, p.spin * y)
      pose.scale.set(p.length, p.radius * .7, p.radius)
      pose.updateMatrix()
      mesh.setMatrixAt(i, pose.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }
}

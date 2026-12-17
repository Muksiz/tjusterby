// Movie-grade WebGL blizzard snowfall, low drifting spindrift mist, and subtle first-person cold breath vapor.
// Pure functions of time `t` so seeking to any frame produces identical deterministic particles.
import { T, PI, sin, cos, rng, range } from './workshop.js'

// Wispy, organic cloud-puff texture for cold breath & spindrift (never looks like a hard glowing orb).
function wispTex(seed = 31) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')
  const r = rng(seed)
  for (let i = 0; i < 18; i++) {
    const a = r() * PI * 2,
      d = r() * 26
    const x = 64 + cos(a) * d,
      y = 64 + sin(a) * d * 0.72
    const rad = 18 + r() * 26
    const gr = g.createRadialGradient(x, y, 0, x, y, rad)
    gr.addColorStop(0, 'rgba(205,224,248,0.16)')
    gr.addColorStop(0.55, 'rgba(170,196,232,0.06)')
    gr.addColorStop(1, 'rgba(130,160,205,0)')
    g.fillStyle = gr
    g.fillRect(0, 0, 128, 128)
  }
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  return t
}

// Three nested volumes keep fine flakes in the close-up and blowing snow
// across the full path. The whole storm is one instanced draw.
export function buildBlizzard() {
  const count = 48000
  const r = rng(4242)
  const seeds = new Float32Array(count * 4)
  for (let i = 0; i < seeds.length; i++) seeds[i] = r()
  const g = new T.InstancedBufferGeometry()
  // Zero-area base keeps the shared depth-of-field pass from seeing the quads.
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(12), 3))
  g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2))
  g.setAttribute('aSeed', new T.InstancedBufferAttribute(seeds, 4))
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.instanceCount = count

  const uniforms = {
    uTime: { value: 0 },
    uDrift: { value: 0 },
    uGust: { value: 0 },
    uAlarmPos: { value: new T.Vector3() },
    uAlarmGlow: { value: 0 },
  }
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec4 aSeed;
      uniform float uTime, uGust, uDrift, uAlarmGlow;
      uniform vec3 uAlarmPos;
      varying vec3 vCol;
      varying vec2 vUV;
      varying float vA;

      void main() {
        float t = uTime;
        bool nearLens = gl_InstanceID < 1900;
        bool middle = gl_InstanceID < 13800;
        float range = nearLens ? 1.65 : middle ? 5.2 : 15.;
        vec3 box = vec3(2., 1.52, 2.) * range;
        float fall = 1.4 + 2.4 * aSeed.x;
        float speed = mix(3.2, 8.8, aSeed.w);
        vec3 dir = vec3(-.94, 0., .39);
        vec3 flutter = vec3(t * (2.1 + aSeed.y), t * 3.8, t * 3.1) + aSeed.zxy * 40.;
        vec3 p = box * aSeed.xyz + dir * (speed * uDrift) + vec3(0., -fall * t, 0.);
        p += vec3(.44, .21, .53) * sin(flutter);
        vec3 rel = mod(p - cameraPosition + box * .5, box) - box * .5;
        vec3 world = cameraPosition + rel;
        float dist = length(rel);
        float edge = 1. - smoothstep(range * .66, range, dist);
        vec3 mv = mat3(viewMatrix) * rel;
        float z = max(.08, -mv.z);
        vec3 wind = dir * (speed * uGust) + vec3(0., -fall, 0.)
                    + vec3(.44 * (2.1 + aSeed.y), .798, 1.643) * cos(flutter);
        vec3 vel = mat3(viewMatrix) * wind;
        // Project both ends of a short exposure into the camera plane.
        vec2 streak = vel.xy + vel.z * mv.xy / z;
        float blur = 1. - smoothstep(.18, 1.6, z);
        float size = (.0031 + .0098 * aSeed.y * aSeed.y) * (nearLens ? .54 : 1.);
        float radius = size * (.96 + 1.33 * blur) + .00055 * z;
        float halfLen = radius + min(length(streak) * (.0037 + .0045 * aSeed.x), .037 * z);
        vec2 axis = normalize(streak + vec2(.0001));
        vUV = uv * 2. - 1.;
        mv.xy += axis * halfLen * vUV.x + vec2(-axis.y, axis.x) * radius * vUV.y;
        gl_Position = projectionMatrix * vec4(mv, 1.);
        float fade = smoothstep(.18, .78, z) * (1. - smoothstep(5., 16., dist));
        float density = .81 + .19 * sin(1.6 * world.z + world.x + 5. * uDrift);
        vA = edge * fade * density * (.31 + .39 * aSeed.z) * (1. - .61 * blur);
        vec3 ad = world - uAlarmPos;
        float flash = min(1.7, 3.6 * uAlarmGlow / (1. + dot(ad, ad) * .32));
        vCol = vec3(.43, .57, .78) + vec3(1., .42, .05) * flash;
      }
    `,
    fragmentShader: `
      varying vec3 vCol;
      varying vec2 vUV;
      varying float vA;
      void main() {
        float alpha = vA * (1. - smoothstep(.01, 1., dot(vUV, vUV)));
        if (alpha < .008) discard;
        gl_FragColor = vec4(vCol, alpha);
      }
    `,
  })
  const mesh = new T.Mesh(g, mat)
  mesh.frustumCulled = false
  mesh.renderOrder = 8
  return { mesh, uniforms }
}

// Subtle, wispy exhaled cold breath vapor drifting out from the bottom-center of the first-person lens.
export function buildColdBreath(scene) {
  const puffTex = wispTex(77)
  const puffs = range(7, () => {
    const mat = new T.SpriteMaterial({
      map: puffTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
    const sp = new T.Sprite(mat)
    sp.renderOrder = 10
    scene.add(sp)
    return { sp, mat }
  })

  const fwd = new T.Vector3()
  const right = new T.Vector3()
  const up = new T.Vector3()

  function update(cam, t, exhalePhase, intensity = 1) {
    if (exhalePhase <= 0.001 || exhalePhase >= 0.999 || intensity <= 0.01) {
      for (const p of puffs) p.sp.visible = false
      return
    }
    cam.getWorldDirection(fwd)
    right.set(1, 0, 0).applyQuaternion(cam.quaternion)
    up.set(0, 1, 0).applyQuaternion(cam.quaternion)

    for (let i = 0; i < puffs.length; i++) {
      const delay = i * 0.075
      const age = (exhalePhase - delay) / (1 - delay * 0.55)
      const { sp, mat } = puffs[i]
      if (age <= 0 || age >= 1) {
        sp.visible = false
        continue
      }
      sp.visible = true
      const dist = 0.34 + age * 0.85
      const driftSide = -0.04 - age * 0.34 + 0.06 * sin(i * 2.7 + t * 2.4)
      const driftUp = -0.18 + age * 0.16 + 0.035 * cos(i * 2.1 + t * 1.9)
      sp.position
        .copy(cam.position)
        .addScaledVector(fwd, dist)
        .addScaledVector(right, driftSide)
        .addScaledVector(up, driftUp)
      sp.scale.set(0.36 + age * 0.56, 0.22 + age * 0.36, 1)
      mat.opacity = sin(PI * age) * (1 - age * 0.55) * 0.19 * intensity
    }
  }

  return { update }
}

// Low swirling ground spindrift mist drifting horizontally across the snowdrifts & road.
export function buildSpindrift(parent, count = 42, area = 38) {
  const tex = wispTex(419)
  const rand = rng(8821)
  const items = range(count, () => {
    const mat = new T.SpriteMaterial({
      map: tex,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    })
    const sp = new T.Sprite(mat)
    parent.add(sp)
    return {
      sp,
      mat,
      ox: (rand() - 0.5) * area,
      oz: (rand() - 0.5) * area,
      h: 0.18 + rand() ** 2 * 0.62,
      sx: 3.4 + rand() * 3.2,
      sy: 0.35 + rand() ** 2 * 1.05,
      spd: 0.7 + rand() * 0.7,
    }
  })

  function update(anchorX, anchorY, anchorZ, t, windAmount = 1, colorHex = 0x8ea6cc) {
    const half = area * 0.5
    for (const it of items) {
      const rx = ((((it.ox - t * 4.8 * it.spd) - anchorX + half) % area) + area) % area - half
      const rz = ((((it.oz + t * 2.05 * it.spd) - anchorZ + half) % area) + area) % area - half
      it.sp.position.set(anchorX + rx, anchorY + it.h, anchorZ + rz)
      it.sp.scale.set(it.sx, it.sy, 1)
      const edge = 1 - Math.min(1, Math.hypot(rx, rz) / half)
      it.mat.color.setHex(colorHex)
      // Keep spindrift whisper-soft and low to the snow so billboard planes never slice visibly through solid objects.
      it.mat.opacity = 0.16 * windAmount * edge * Math.min(1, (rx * rx + rz * rz) / 28)
      it.sp.visible = it.mat.opacity > 0.008
    }
  }

  return { update }
}

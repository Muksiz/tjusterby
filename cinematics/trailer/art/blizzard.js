// Movie-grade WebGL blizzard snowfall, low drifting spindrift mist, and subtle first-person cold breath vapor.
// Pure functions of time `t` so seeking to any frame produces identical deterministic particles.
import { T, PI, sin, cos, rng, range } from './workshop.js'
import { radialGlowTex } from './introProps.js'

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

// 32,000-particle GPU-shader blizzard: fine, realistic wind-whipped snow catching BOTH BMW laser headlights
// AND pulsing amber car-alarm lights, cleanly excluded from inside the BMW M5 cabin and windshield glass.
export function buildBlizzard(count = 32000) {
  const r = rng(4242)
  const seed = new Float32Array(count * 4)
  for (let i = 0; i < count * 4; i++) seed[i] = r()

  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(count * 3), 3))
  g.setAttribute('aSeed', new T.BufferAttribute(seed, 4))

  const uniforms = {
    uTime: { value: 0 },
    uBox: { value: new T.Vector3(46, 20, 46) },
    uAmount: { value: 1 },
    uWind: { value: new T.Vector3(-8.5, -2.4, 5.2) },
    uAmb: { value: new T.Color(0x3a4e72) },
    uPx: { value: 1080 },
    uCarInv: { value: new T.Matrix4() },
    uCarMask: { value: 0 },
    uHL0: { value: new T.Vector3() },
    uHL1: { value: new T.Vector3() },
    uHLDir: { value: new T.Vector3(1, 0, 0) },
    uHLOn: { value: 0 },
    uAlarmPos: { value: new T.Vector3() },
    uAlarmGlow: { value: 0 },
    uNearFade: { value: 1.2 },
  }

  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec4 aSeed;
      uniform float uTime, uAmount, uPx, uCarMask, uHLOn, uAlarmGlow, uNearFade;
      uniform vec3 uBox, uWind, uAmb, uHL0, uHL1, uHLDir, uAlarmPos;
      uniform mat4 uCarInv;
      varying vec3 vCol;
      varying float vA;

      float beam(vec3 p, vec3 hl) {
        vec3 v = p - hl;
        float d = max(1.2, length(v));
        float c = dot(v / d, uHLDir);
        return smoothstep(0.80, 0.96, c) * (8.5 / (1.0 + d * d * 0.032)) * step(1.0, d);
      }

      void main() {
        float gust = 0.72 + aSeed.w * 0.62;
        vec3 p = aSeed.xyz * uBox + uWind * uTime * gust;
        p.x += sin(uTime * (2.1 + aSeed.x * 2.8) + aSeed.z * 28.0) * 0.45;
        p.z += cos(uTime * (1.8 + aSeed.z * 2.6) + aSeed.x * 28.0) * 0.45;
        p.y += sin(uTime * 1.5 + aSeed.y * 22.0) * 0.22;

        vec3 rel = mod(p - cameraPosition + uBox * 0.5, uBox) - uBox * 0.5;
        vec3 w = cameraPosition + rel;

        // Exclude snow from inside the BMW M5 cabin & immediate windshield hood zone when driving.
        vec3 lc = (uCarInv * vec4(w, 1.0)).xyz;
        float inside = step(abs(lc.x - 0.35), 2.85) * step(abs(lc.y - 0.8), 1.05) * step(abs(lc.z), 1.22) * uCarMask;
        float show = step(aSeed.w, uAmount) * (1.0 - inside);

        vec4 mv = viewMatrix * vec4(w, 1.0);
        gl_Position = projectionMatrix * mv;

        float negZ = max(0.25, -mv.z);
        float size = 0.0085 + aSeed.y * 0.0125;
        float px = size * projectionMatrix[1][1] * uPx * 0.5 / negZ;
        gl_PointSize = clamp(px, 1.15, 4.8) * show;

        float distFade = smoothstep(23.0, 9.0, length(rel)) * smoothstep(uNearFade * 0.5, uNearFade * 1.8, negZ);
        vA = show * distFade * clamp(0.42 + uAmount * 0.26, 0.0, 0.68);

        float hl = (beam(w, uHL0) + beam(w, uHL1)) * uHLOn;
        vec3 ad = w - uAlarmPos;
        float alarm = (4.8 / (1.0 + dot(ad, ad) * 0.055)) * uAlarmGlow;

        vCol = uAmb + vec3(0.95, 0.94, 0.90) * min(2.2, hl) + vec3(1.0, 0.50, 0.10) * min(2.0, alarm);
      }
    `,
    fragmentShader: `
      varying vec3 vCol;
      varying float vA;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = dot(c, c);
        float a = smoothstep(0.25, 0.03, d) * vA;
        if (a < 0.01) discard;
        gl_FragColor = vec4(vCol, a);
      }
    `,
  })

  const mesh = new T.Points(g, mat)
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
      mat.opacity = sin(PI * age) * (1 - age * 0.55) * 0.11 * intensity
    }
  }

  return { update }
}

// Low swirling ground spindrift mist drifting horizontally across the snowdrifts & road.
export function buildSpindrift(parent, count = 42, area = 38) {
  const tex = radialGlowTex([
    [0, 'rgba(175,198,232,0.16)'],
    [0.5, 'rgba(125,152,194,0.06)'],
    [1, 'rgba(85,110,152,0)'],
  ])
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
      h: 0.45 + rand() * 0.85,
      sx: 4.2 + rand() * 5.2,
      sy: 1.1 + rand() * 1.5,
      spd: 0.7 + rand() * 0.7,
    }
  })

  function update(anchorX, anchorY, anchorZ, t, windAmount = 1, colorHex = 0x8ea6cc) {
    const half = area * 0.5
    for (const it of items) {
      const rx = ((((it.ox - t * 4.8 * it.spd) - anchorX + half) % area) + area) % area - half
      const rz = ((((it.oz + t * 2.9 * it.spd) - anchorZ + half) % area) + area) % area - half
      it.sp.position.set(anchorX + rx, anchorY + it.h, anchorZ + rz)
      it.sp.scale.set(it.sx, it.sy, 1)
      const edge = 1 - Math.min(1, Math.hypot(rx, rz) / half)
      it.mat.color.setHex(colorHex)
      it.mat.opacity = 0.18 * windAmount * edge
      it.sp.visible = it.mat.opacity > 0.008
    }
  }

  return { update }
}

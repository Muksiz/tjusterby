// Endless iridescent hollow, upward-falling oil drops, hanging chambers, spiralling pipe,
// and the intact upside-down 1966 NYA DELEN refinery outside the hall's great window.
// Adapted locally from src/world/oil/oilabyss.js, src/story/abyssworld.js, and arkivet-lib/oldworks.js.
import * as T from 'three'
import { random } from '../arkivet-lib/print.js'
import { group, box, cyl, bar, steel, dark, white, red, yellow } from '../arkivet-lib/model.js'
import { sign } from '../arkivet-lib/fabrication.js'

const { sin, cos, PI } = Math
const TAU = PI * 2

function cragMesh(r, h, seed, mat) {
  const rnd = random(seed)
  const geo = new T.ConeGeometry(r, h, 9, 4)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i)
    const k = y > h * 0.45 ? 0.92 + rnd() * 0.14 : 0.72 + rnd() * 0.48
    pos.setX(i, pos.getX(i) * k)
    pos.setZ(i, pos.getZ(i) * k)
  }
  geo.rotateX(PI) // point downwards
  geo.computeVertexNormals()
  return new T.Mesh(geo, mat)
}

function buildHangingChamber(parent, x, y, z) {
  const g = new T.Group()
  g.position.set(x, y, z)
  const stoneMat = new T.MeshStandardMaterial({ color: 0x4b5560, roughness: 0.9 })
  const glowMat = new T.MeshBasicMaterial({ color: 0xffb14a })
  const chainMat = new T.MeshStandardMaterial({ color: 0x22262c, roughness: 0.6, metalness: 0.7 })

  const crag = cragMesh(10.5, 16, Math.round(Math.abs(x * 7 + z)), stoneMat)
  crag.position.y = -8
  g.add(crag)
  const body = new T.Mesh(new T.CylinderGeometry(8.8, 8.8, 5.2, 20), stoneMat)
  body.position.y = 2.6
  g.add(body)
  // Glowing amber window band facing the hall
  const win = new T.Mesh(new T.CylinderGeometry(9.05, 9.05, 3.6, 16, 1, true, PI - 1.1, 2.2), glowMat)
  win.position.y = 2.6
  g.add(win)
  const dome = new T.Mesh(new T.SphereGeometry(8.9, 18, 10, 0, TAU, 0, PI / 2), stoneMat)
  dome.scale.y = 0.45
  dome.position.y = 5.2
  g.add(dome)
  // Chains disappearing upward into the dark
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * TAU
    const c = new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 46, 6), chainMat)
    c.position.set(sin(a) * 5.2, 28, cos(a) * 5.2)
    c.rotation.z = -sin(a) * 0.1
    c.rotation.x = cos(a) * 0.1
    g.add(c)
  }
  const stem = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 180, 6), chainMat)
  stem.position.y = 140
  g.add(stem)
  g.rotation.y = Math.atan2(x, z)
  parent.add(g)
  return g
}

// Intact 1966 old refinery ("NYA DELEN"): brick Pumphus 3 with roof on & lantern lit,
// gleaming rails + 3 tank wagons, standing 42 m column, and swimming-pool-blue settling basin.
function buildInvertedRefinery(parent, lampPoints, breathLights) {
  const inv = new T.Group()
  // Hung upside down in the hollow outside the window (z = 56, y = 26)
  inv.position.set(0, 26, 56)
  inv.rotation.z = PI
  inv.rotation.y = PI // Pumphus 3 front facade + NYA DELEN sign faces back toward the hall (-z)!
  parent.add(inv)

  const rnd = random(1966)
  const padMat = new T.MeshStandardMaterial({ color: 0x525754, roughness: 0.9 })
  const rockMat = new T.MeshStandardMaterial({ color: 0x383e46, roughness: 0.95 })
  const brickMat = new T.MeshStandardMaterial({ color: 0x8e3c2b, roughness: 0.84 })
  const poolMat = new T.MeshStandardMaterial({
    color: 0x22c8f5,
    emissive: 0x129cd8,
    emissiveIntensity: 1.45,
    roughness: 0.15,
    metalness: 0.1,
  })
  const poolWallMat = new T.MeshStandardMaterial({ color: 0x868c8e, roughness: 0.78 })

  // Floating island rock base & concrete yard pad
  const island = cragMesh(48, 38, 1948, rockMat)
  island.position.y = -19.2
  inv.add(island)
  const yard = new T.Mesh(new T.BoxGeometry(68, 0.5, 44), padMat)
  yard.position.y = -0.25
  inv.add(yard)

  // Intact brick Pumphus 3 (center-left of yard, x = -4, z = 4)
  const ph = group(inv, -4, 0, 4)
  const phShell = new T.Mesh(new T.BoxGeometry(15, 4.2, 10), brickMat)
  phShell.position.y = 2.1
  ph.add(phShell)
  // Corrugated steel roof ON and intact
  for (let j = 0; j < 30; j++) {
    box(ph, j % 2 ? steel : dark, j * 0.52 - 7.54, 4.32, 0, 0.52, j % 2 ? 0.22 : 0.16, 10.6)
  }
  // Intact green steel door + yellow handle
  box(ph, 0x38504b, -3.75, 1.4, 5.05, 2.48, 2.8, 0.14)
  box(ph, yellow, -2.75, 1.34, 5.18, 0.26, 0.06, 0.07)
  // Crisp enamel signs: PUMPHUS 3 and bright blue NYA DELEN
  sign(ph, 'PUMPHUS 3', -3.75, 3.35, 5.12, 3.85, 0.66, 0, '#274039', '#fff8e4')
  sign(ph, 'NYA DELEN', 1.4, 2.25, 5.12, 4.4, 0.92, 0, '#15458f', '#fff8e4')
  // Glowing warm door lantern hood + real light
  box(ph, white, -3.75, 3.96, 5.34, 1.0, 0.14, 0.44)
  const doorBulb = new T.Mesh(
    new T.SphereGeometry(0.18, 10, 8),
    new T.MeshBasicMaterial({ color: 0xffd27a }),
  )
  doorBulb.position.set(-3.75, 3.84, 5.5)
  ph.add(doorBulb)
  lampPoints.push({ pos: new T.Vector3(-7.75, 3.84, 9.5), col: [1, 0.72, 0.3], size: 2.8, parent: inv })
  const phLight = new T.PointLight(0xffb454, 34, 28, 1.35)
  phLight.position.set(-1.5, 3.6, 12.2)
  inv.add(phLight)
  breathLights.push({ light: phLight, base: 34 })

  // Gleaming steel rails + 3 intact tank wagons along the front apron (z = 13.5)
  const railZ = 13.5
  for (const dz of [-0.75, 0.75]) {
    bar(inv, 0xd8e2ec, [-32, 0.08, railZ + dz], [32, 0.08, railZ + dz], 0.075)
  }
  for (let x = -30; x <= 30; x += 0.95) {
    box(inv, 0x3b2c22, x, 0.03, railZ, 0.22, 0.06, 2.1)
  }
  for (let w = 0; w < 3; w++) {
    const wx = -29 + w * 9.0
    const wag = group(inv, wx, 0.12, railZ)
    box(wag, dark, 0, 0.65, 0, 8.2, 0.35, 2.2)
    // Tank cylinder
    const tankMesh = new T.Mesh(
      new T.CylinderGeometry(1.12, 1.12, 7.6, 18),
      new T.MeshStandardMaterial({ color: w === 1 ? 0xdde2e6 : 0x26323e, roughness: 0.42, metalness: 0.45 }),
    )
    tankMesh.rotation.z = PI / 2
    tankMesh.position.y = 2.0
    wag.add(tankMesh)
    // White band & dome
    cyl(wag, white, 0, 3.22, 0, 0.42, 0.55)
    for (const ax of [-2.8, -1.7, 1.7, 2.8]) {
      for (const s of [-1, 1]) {
        bar(wag, steel, [ax, 0.44, s * 0.72], [ax, 0.44, s * 0.86], 0.42)
      }
    }
    lampPoints.push({ pos: new T.Vector3(wx, 3.6, railZ + 1.2), col: [1, 0.65, 0.25], size: 2.0, parent: inv })
  }

  // Swimming-pool-blue settling basin (x = 16, z = 4)
  const basin = group(inv, 16, 0, 4)
  const poolW = 14,
    poolD = 11
  const water = new T.Mesh(new T.PlaneGeometry(poolW - 0.8, poolD - 0.8), poolMat)
  water.rotation.x = -PI / 2
  water.position.y = 0.72
  basin.add(water)
  for (const [bx, bz, w, d] of [
    [0, -poolD / 2, poolW, 0.6],
    [0, poolD / 2, poolW, 0.6],
    [-poolW / 2, 0, 0.6, poolD],
    [poolW / 2, 0, 0.6, poolD],
  ]) {
    const rim = new T.Mesh(new T.BoxGeometry(w, 1.0, d), poolWallMat)
    rim.position.set(bx, 0.5, bz)
    basin.add(rim)
  }
  // Steel bridge over the blue basin
  box(basin, steel, 0, 1.15, 0, poolW + 0.6, 0.14, 1.2)
  const poolLight = new T.PointLight(0x28ccff, 38, 28, 1.3)
  poolLight.position.set(16, 4.2, 4)
  inv.add(poolLight)
  breathLights.push({ light: poolLight, base: 38 })

  // Standing 42 m distillation column (x = -18, z = -7) + secondary tower + flare
  const colX = -18,
    colZ = -7
  const colMat = new T.MeshStandardMaterial({ color: 0x9aa6b0, roughness: 0.42, metalness: 0.6 })
  const colMain = new T.Mesh(new T.CylinderGeometry(1.75, 2.25, 42, 16), colMat)
  colMain.position.set(colX, 21, colZ)
  inv.add(colMain)
  for (let k = 1; k <= 5; k++) {
    const cy = k * 7.5
    const gal = new T.Mesh(new T.CylinderGeometry(3.1, 3.1, 0.3, 14), new T.MeshStandardMaterial({ color: 0x39444e }))
    gal.position.set(colX, cy, colZ)
    inv.add(gal)
    lampPoints.push({
      pos: new T.Vector3(colX + 3.1, cy + 0.8, colZ),
      col: k % 2 ? [1, 0.62, 0.22] : [0.35, 1, 0.52],
      size: 2.6,
      parent: inv,
    })
    lampPoints.push({
      pos: new T.Vector3(colX - 3.1, cy + 0.8, colZ),
      col: [1, 0.62, 0.22],
      size: 2.2,
      parent: inv,
    })
  }
  lampPoints.push({ pos: new T.Vector3(colX, 43.2, colZ), col: [1, 0.14, 0.08], size: 3.2, parent: inv })

  // Secondary process rack & storage tanks in the back of the inverted yard
  for (let i = 0; i < 4; i++) {
    const tx = -2 + i * 7.2,
      tz = -12
    cyl(inv, i % 2 ? white : 0x2c5c9c, tx, 3.8, tz, 2.8, 7.6)
    lampPoints.push({ pos: new T.Vector3(tx, 8.2, tz + 2.8), col: [1, 0.64, 0.24], size: 2.2, parent: inv })
  }
  // Pipe rack running across yard
  for (let k = 0; k < 4; k++) {
    bar(inv, k % 2 ? steel : 0x2c5c9c, [-28, 5.2 + (k % 2) * 0.7, -3 + k * 0.65], [26, 5.2 + (k % 2) * 0.7, -3 + k * 0.65], 0.28)
  }
  // Yard light masts (positioned clear of Pumphus 3 & NYA DELEN sightline)
  for (const [mx, mz] of [
    [-26, 17],
    [8.5, 17],
    [24, 17],
    [-12, -16],
    [16, -16],
  ]) {
    cyl(inv, steel, mx, 6, mz, 0.14, 12)
    lampPoints.push({ pos: new T.Vector3(mx, 12.2, mz), col: [1, 0.68, 0.28], size: 3.4, parent: inv })
  }
  // Subtle industrial key light across inverted yard
  const yardLight = new T.PointLight(0xffad52, 42, 65, 1.25)
  yardLight.position.set(0, 14, 16)
  inv.add(yardLight)
  breathLights.push({ light: yardLight, base: 42 })

  // Extra decorative pipes on Pumphus 3
  for (const px of [-10.5, 2.5]) {
    bar(inv, steel, [px, 0, 9.4], [px, 4.2, 9.4], 0.11)
    if (rnd() > 0) cyl(inv, red, px, 2.1, 9.4, 0.16, 0.18)
  }

  return { inv, poolMat }
}

export function buildAbyss(parent) {
  const g = new T.Group()
  parent.add(g)

  const uniforms = {
    uTime: { value: 0 },
    uBreath: { value: 1 },
  }

  // 1. Endless iridescent hollow sky dome
  const skyMat = new T.ShaderMaterial({
    uniforms,
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform float uTime, uBreath;
      varying vec3 vDir;
      vec3 film(float x) {
        return 0.5 + 0.5 * cos(6.28318 * (x + vec3(0.0, 0.33, 0.67)));
      }
      void main() {
        vec3 d = normalize(vDir);
        float up = max(d.y, 0.0);
        float down = max(-d.y, 0.0);
        // Deep indigo-violet horizon, emerald-teal glow below, abyssal obsidian above
        vec3 hor = vec3(0.032, 0.045, 0.11) * exp(-2.4 * up) * exp(-1.5 * down);
        vec3 below = vec3(0.015, 0.11, 0.085) * smoothstep(0.02, 0.85, down);
        vec3 base = hor + below + vec3(0.008, 0.01, 0.022);
        // Subtle folded oil-film rainbow bands in the distance
        float wave = sin(d.x * 5.0 + d.z * 3.5 + uTime * 0.08) * 0.5
                   + sin(d.y * 8.0 - d.x * 4.0 - uTime * 0.06) * 0.5;
        float band = smoothstep(0.25, 0.85, wave * 0.5 + 0.5) * exp(-abs(d.y) * 2.2);
        vec3 col = base + film(wave * 1.4 + uTime * 0.04) * band * 0.055;
        gl_FragColor = vec4(col * (0.35 + 0.65 * uBreath), 1.0);
      }
    `,
  })
  const skyDome = new T.Mesh(new T.SphereGeometry(1200, 32, 20), skyMat)
  skyDome.renderOrder = -10
  g.add(skyDome)

  const lampPoints = []
  const breathLights = []

  // 2. Inverted intact 1966 NYA DELEN refinery
  const { inv, poolMat } = buildInvertedRefinery(g, lampPoints, breathLights)

  // 3. Giant spiralling pipe (HELIX) with chasing emerald lamps
  const helixPts = []
  for (let k = 0; k <= 90; k++) {
    const t = k / 90
    const a = -PI / 2 + t * TAU * 2.1
    const r = 64 + 14 * sin(t * PI)
    const pt = new T.Vector3(cos(a) * r, -42 + t * 116, 122 + sin(a) * r)
    helixPts.push(pt)
    if (k % 3 === 0) {
      lampPoints.push({ pos: pt.clone().add(new T.Vector3(0, 2.2, 0)), col: [0.36, 1.0, 0.48], size: 2.8, run: k / 22 })
    }
  }
  const helixPipe = new T.Mesh(
    new T.TubeGeometry(new T.CatmullRomCurve3(helixPts), 96, 1.75, 8, false),
    new T.MeshStandardMaterial({ color: 0x8b96a0, roughness: 0.48, metalness: 0.55 }),
  )
  g.add(helixPipe)

  // Branches of the same golden pipeline pass each meeting room.
  const pipe = new T.MeshStandardMaterial({ color: 0xa86818, metalness: .7, roughness: .24, emissive: 0x502500 })
  for (let i = 0; i < 36; i++) {
    const x = (i % 2 ? 1 : -1) * (58 + 28 * (Math.floor(i / 2) % 3))
    const y = 10 + 31 * (Math.floor(i / 6) % 3 - 1)
    const z = 96 + 48 * Math.floor(i / 18) + 10 * (i % 3)
    const chamber = buildHangingChamber(g, x, y, z)
    for (let j = -4; j <= 4; j++) {
      const a = j * .23
      cyl(chamber, dark, 9.18 * sin(a), 2.6, -9.18 * cos(a), .14, 3.8)
    }
    const route = new T.CatmullRomCurve3([
      new T.Vector3(x, y, z), new T.Vector3(x * .82, y - 6, z - 10),
      new T.Vector3(x * .48, y - 5, z - 15), new T.Vector3(0, 27, 74),
    ])
    g.add(new T.Mesh(new T.TubeGeometry(route, 36, .51, 8), pipe))
    for (let j = 0; j < 20; j++) lampPoints.push({ pos: route.getPoint(j / 20), col: [1, .52, .12], size: 1.1, run: j / 20 })
  }

  // 5. Floating crags drifting in the void
  const rnd = random(75)
  const cragMat = new T.MeshStandardMaterial({ color: 0x3b444e, roughness: 0.92 })
  for (let i = 0; i < 42; i++) {
    const d = 24 + 110 * rnd() ** 1.3
    const a = (rnd() - 0.5) * 2.4
    const y = (rnd() - 0.5) * 75
    const rock = cragMesh(0.7 + rnd() * 2.8, 1.2 + rnd() * 4.5, 100 + i * 13, cragMat)
    rock.position.set(sin(a) * d, y, cos(a) * d)
    rock.rotation.set(rnd() * PI, rnd() * TAU, rnd() * PI)
    g.add(rock)
  }

  // 6. 90 upward-falling glossy teardrop oil drops (tail down, bulb rising upward)
  const DROP_N = 90
  const TALL = 58
  const dropGeo = new T.SphereGeometry(1, 12, 10)
  // Deform sphere into a teardrop with round bulb on top (+y) and tapered tail pointing down (-y)
  const dp = dropGeo.attributes.position
  for (let i = 0; i < dp.count; i++) {
    const x = dp.getX(i),
      y = dp.getY(i),
      z = dp.getZ(i)
    const tail = Math.max(-y, 0)
    const pinch = 1 - tail * 0.72
    dp.setXYZ(i, x * pinch, y - tail * tail * 1.45, z * pinch)
  }
  dropGeo.computeVertexNormals()

  const dropOffsets = new Float32Array(DROP_N * 4)
  for (let i = 0; i < DROP_N; i++) {
    const d = 13.5 + 48 * rnd() ** 1.25
    const ang = (rnd() - 0.5) * 2.35
    dropOffsets[i * 4] = sin(ang) * d
    dropOffsets[i * 4 + 1] = rnd() * TALL
    dropOffsets[i * 4 + 2] = cos(ang) * d
    dropOffsets[i * 4 + 3] = 0.14 + rnd() * rnd() * 0.42
  }
  const dropInstGeo = new T.InstancedBufferGeometry()
  dropInstGeo.index = dropGeo.index
  dropInstGeo.attributes.position = dropGeo.attributes.position
  dropInstGeo.attributes.normal = dropGeo.attributes.normal
  dropInstGeo.setAttribute('iAt', new T.InstancedBufferAttribute(dropOffsets, 4))
  dropInstGeo.instanceCount = DROP_N

  const dropMat = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      attribute vec4 iAt;
      uniform float uTime;
      varying vec3 vN, vV;
      varying float vSeed;
      void main() {
        float speed = iAt.w * 2.4 + 0.65;
        float y = mod(iAt.y + uTime * speed, ${TALL.toFixed(1)}) - ${(TALL * 0.48).toFixed(1)};
        vec3 wp = vec3(iAt.x, y, iAt.z) + position * iAt.w;
        vN = normalize(normal);
        vV = normalize(cameraPosition - wp);
        vSeed = iAt.x * 0.37;
        gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime, uBreath;
      varying vec3 vN, vV;
      varying float vSeed;
      vec3 film(float x) {
        return 0.5 + 0.5 * cos(6.28318 * (x + vec3(0.0, 0.33, 0.67)));
      }
      void main() {
        vec3 N = normalize(vN), V = normalize(vV);
        float fres = pow(1.0 - max(dot(N, V), 0.0), 2.1);
        vec3 R = reflect(-V, N);
        vec3 sheen = film(fres * 1.4 + vSeed + uTime * 0.08) * fres * 0.62;
        // Warm golden reflection from the hall windows & inverted refinery lamps
        float goldSpec = pow(max(dot(R, normalize(vec3(0.0, 0.2, -1.0))), 0.0), 32.0);
        float tealSpec = pow(max(dot(R, normalize(vec3(0.2, -0.8, 0.4))), 0.0), 18.0);
        vec3 col = vec3(0.015, 0.018, 0.025) + sheen + vec3(1.3, 0.82, 0.36) * goldSpec * 1.1 + vec3(0.18, 0.65, 0.72) * tealSpec * 0.45;
        gl_FragColor = vec4(col * (0.28 + 0.72 * uBreath), 1.0);
      }
    `,
  })
  const oilDrops = new T.Mesh(dropInstGeo, dropMat)
  oilDrops.frustumCulled = false
  g.add(oilDrops)

  // 7. All abyssal lamps as additive glowing points linked to uBreath
  // Transform inverted refinery local lamp positions into abyss world coordinates
  inv.updateMatrixWorld(true)
  const lPos = [],
    lCol = [],
    lMeta = []
  for (const l of lampPoints) {
    const wp = l.pos.clone()
    if (l.parent) wp.applyMatrix4(l.parent.matrixWorld)
    lPos.push(wp.x, wp.y, wp.z)
    lCol.push(l.col[0], l.col[1], l.col[2])
    lMeta.push(l.size, l.run ?? -1)
  }
  const lampGeo = new T.BufferGeometry()
  lampGeo.setAttribute('position', new T.Float32BufferAttribute(lPos, 3))
  lampGeo.setAttribute('aCol', new T.Float32BufferAttribute(lCol, 3))
  lampGeo.setAttribute('aMeta', new T.Float32BufferAttribute(lMeta, 2))
  const lampMat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      attribute vec3 aCol;
      attribute vec2 aMeta;
      uniform float uTime, uBreath;
      varying vec3 vCol;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float chase = aMeta.y < 0.0 ? 1.0 : (0.35 + 1.85 * pow(fract(aMeta.y - uTime * 0.22), 4.0));
        vCol = aCol * chase * uBreath;
        gl_PointSize = clamp(aMeta.x * 920.0 / max(2.0, -mv.z), 4.0, 96.0);
      }
    `,
    fragmentShader: `
      varying vec3 vCol;
      void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0;
        float core = smoothstep(0.32, 0.05, r) * 1.5;
        float halo = exp(-4.0 * r * r) * 0.65;
        gl_FragColor = vec4(vCol * (core + halo), 1.0);
      }
    `,
  })
  const lamps = new T.Points(lampGeo, lampMat)
  lamps.frustumCulled = false
  g.add(lamps)

  function update({ t = 0, breath = 1 } = {}) {
    uniforms.uTime.value = t
    uniforms.uBreath.value = breath
    poolMat.emissiveIntensity = 1.45 * breath
    for (const bl of breathLights) bl.light.intensity = bl.base * breath
  }

  return { group: g, inv, update }
}

// Close-up of the drop from abyssworld.js, with an amber slit that turns to the camera.
export function greatDrop(parent) {
  const uniforms = { lid: { value: 0 }, gaze: { value: 0 } }
  const drop = new T.Mesh(new T.PlaneGeometry(16, 16), new T.ShaderMaterial({
    transparent: true, uniforms,
    vertexShader: `varying vec2 v;
      void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;
      uniform float lid,gaze;
      void main(){
        float h=clamp((v.y+.86)/1.76,0.,1.);
        float edge=abs(v.x)/max(.001,1.62*sqrt(h)*pow(1.-h,1.15));
        if(edge>1.||h<=0.||h>=1.) discard;
        vec3 c=vec3(.006,.004,.01)+pow(edge,7.)*(.25+.23*cos(24.*edge+v.y*5.+vec3(0.,2.,4.)));
        vec2 e=v+vec2(0.,.3);
        float gap=max(0.,1.-e.x*e.x/.2116)*.21*lid;
        vec2 g=e-vec2(gaze,0.);
        float r=length(g), a=atan(g.y,g.x);
        float ray=.8+.23*sin(a*82.+r*7.)+.18*sin(117.*a-r*9.);
        vec3 iris=mix(vec3(2.,.52,.012),vec3(.13,.21,.03),smoothstep(.04,.21,r))*ray;
        iris*=smoothstep(.013,.026,abs(g.x)+g.y*g.y*.85);
        c=mix(c,mix(iris,vec3(.08,.063,.04),smoothstep(.18,.21,r)),smoothstep(0.,.012,gap-abs(e.y)));
        c+=vec3(.8,.41,.13)*exp(-110.*abs(gap-abs(e.y)))*smoothstep(.001,.036,gap);
        gl_FragColor=vec4(c,1.);
      }`,
  }))
  drop.rotation.y = Math.PI
  drop.position.set(0, 20, 42)
  parent.add(drop)
  return (visible, lid, gaze) => {
    drop.visible = visible
    uniforms.lid.value = lid
    uniforms.gaze.value = gaze
  }
}

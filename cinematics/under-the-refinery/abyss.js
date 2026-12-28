// Space under the refinery: nebulae and a planet of oil, upward-falling oil drops, small plants on rocks, a spiralling pipe,
// and the intact upside-down 1966 NYA DELEN refinery outside the hall's great window.
// Adapted locally from src/world/oil/oilabyss.js, src/story/abyssworld.js, and arkivet-lib/oldworks.js.
import * as T from 'three'
import { random } from '../arkivet-lib/print.js'
import { group, box, cyl, bar, steel, dark, white, yellow } from '../arkivet-lib/model.js'
import { cavern } from './cavern.js'
import { modules } from './modules.js'
import { upperWorks, lowerWorks, pumpHouse } from './works.js'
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

// Bolt collars and the two narrow service lines follow the trunk's tangent.
function trunk(g, lights) {
  const pts = [new T.Vector3(0, -53, 76)]
  for (let k = 0; k <= 144; k++) {
    const t = k / 144
    const a = -PI / 2 + t * TAU * 1.98
    const r = 43 + 30 * sin(t * PI)
    pts.push(new T.Vector3(cos(a) * r, -46 + t * 64, 119 + sin(a) * r))
  }
  pts.push(new T.Vector3(0, 25, 76))
  const pipe = new T.MeshStandardMaterial({ color: 0x82929c, roughness: .36, metalness: .59 })
  const curve = new T.CatmullRomCurve3(pts)
  g.add(new T.Mesh(new T.TubeGeometry(curve, 430, 1.06, 18), pipe))
  for (const h of [1.32, -1.32]) {
    const rail = new T.CatmullRomCurve3(pts.map(p => p.clone().add(new T.Vector3(0, h, 0))))
    g.add(new T.Mesh(new T.TubeGeometry(rail, 370, .14, 8), pipe))
  }
  for (let j = 0; j < 108; j++) {
    const t = (j + .5) / 108, p = curve.getPointAt(t), dir = curve.getTangentAt(t)
    const end = p.clone().addScaledVector(dir, .53)
    bar(g, dark, p.toArray(), end.toArray(), 1.23)
    bar(g, steel, p.toArray(), p.clone().addScaledVector(dir, .18).toArray(), 1.5)
    if (j % 2) lights.push({ pos: p.clone().add(new T.Vector3(0, 1.61, 0)), col: [.36, 1, .48], size: 2.8, run: t * 5 })
  }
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

  const padMat = new T.MeshStandardMaterial({ color: 0x525754, roughness: 0.9 })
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
  sign(ph, 'PUMPHUS 3', -3.75, 3.35, 5.22, 3.4, 0.66, 0, '#274039', '#fff8e4')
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
  const phLight = new T.PointLight(0xffb454, 18, 28, 1.35)
  phLight.position.set(-1.5, 3.6, 12.2)
  inv.add(phLight)
  breathLights.push({ light: phLight, base: 18 })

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
  breathLights.push({ light: poolLight, base: 21 })

  const fumes = upperWorks(inv, lampPoints)

  // Yard light masts (positioned clear of Pumphus 3 & NYA DELEN sightline)
  for (const [mx, mz] of [
    [-26, 17],
    [8.5, 17],
    [24, 17],
    [-12, -16],
    [16, -16],
  ]) {
    cyl(inv, steel, mx, 6, mz, 0.14, 12)
    lampPoints.push({ pos: new T.Vector3(mx, 12.2, mz), col: [1, 0.68, 0.28], size: 2.1, parent: inv })
  }
  // Subtle industrial key light across inverted yard
  const yardLight = new T.PointLight(0xffad52, 42, 65, 1.25)
  yardLight.position.set(0, 14, 16)
  inv.add(yardLight)
  breathLights.push({ light: yardLight, base: 23 })

  const fans = pumpHouse(ph, lampPoints)
  return { inv, poolMat, fumes, fans }
}

export function buildAbyss(parent, height = 720) {
  const g = new T.Group()
  parent.add(g)

  const uniforms = {
    uTime: { value: 0 },
    uScale: { value: height / 720 },
    uBreath: { value: 1 },
  }

  // The sky, all the way round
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
      float hash(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
      float noise(vec3 p){
        vec3 i=floor(p),f=fract(p);f*=f*(3.-2.*f);
        return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
          mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+1.),f.x),f.y),f.z);
      }
      const mat3 turn=mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64);
      float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*noise(p);p=turn*p*2.03+7.1;a*=.5;}return s;}
      vec3 film(float x){return .5+.5*cos(6.28318*(x+vec3(0.,.33,.67)));}
      // One star at most to a cell of the direction, with a small cross of light on the brightest.
      vec3 stars(vec3 d,float n,float few,float size){
        vec3 q=d*n,c=floor(q);
        float k=hash(c+3.7);
        if(k<few)return vec3(0.);
        vec3 at=c+.25+.5*vec3(hash(c+11.),hash(c+23.),hash(c+37.));
        float r=length(q-at)/size,b=(k-few)/(1.-few);
        vec3 tint=mix(vec3(1.,.67,.42),vec3(.55,.76,1.3),hash(c+51.));
        return tint*exp(-r*r)*(.25+2.6*b*b*b)*(.82+.18*sin(uTime*(1.+2.*b)+k*400.));
      }
      const vec3 HOME=vec3(-.496,.283,.821);
      void main(){
        vec3 d=normalize(vDir);
        // Gas folded into itself twice, along a slanting river through the sky.
        vec3 p=d*2.1+vec3(uTime*.0024,0.,0.);
        vec3 w=vec3(fbm(p+1.7),fbm(p+9.2),fbm(p+17.3))-.5;
        vec3 v=vec3(fbm(p+2.6*w+3.1),fbm(p+2.6*w+12.8),0.)-.5;
        float gas=fbm(p+2.4*vec3(v.xy,w.z)),fine=fbm(p*4.+3.*w);
        float lane=dot(d,normalize(vec3(.38,.86,.24)))-.12+.55*w.x;
        float river=exp(-lane*lane*7.);
        float cloud=smoothstep(.36,.74,gas),dust=smoothstep(.47,.68,fine+.35*v.y);
        vec3 col=vec3(.0035,.004,.014);
        col+=mix(vec3(.018,.045,.19),vec3(.2,.022,.15),smoothstep(-.13,.13,w.y))*cloud*cloud*(.3+1.5*river);
        col+=vec3(.006,.15,.15)*smoothstep(.02,.22,v.x)*cloud*(.35+.8*river);
        col+=vec3(.55,.24,.09)*pow(river,2.)*pow(cloud,3.)*(.35+.65*fine);
        col+=film(gas*3.4+w.z*2.+uTime*.012)*smoothstep(.05,.2,abs(v.y))*cloud*.035;
        // Bright edges where the gas is thinnest, then dust in front of it all.
        col+=vec3(.5,.3,.62)*pow(1.-abs(2.*fbm(p*2.3+2.*w)-1.),14.)*cloud*.3;
        col*=1.-.78*dust*(.35+.65*river);
        float clear=1.-.75*dust;
        col+=stars(d,170.,.955,.13)*.75*clear*(.6+river);
        col+=stars(d+4.,74.,.972,.1)*1.5*clear;
        col+=stars(d+9.,27.,.985,.06)*2.6;
        // A small spiral galaxy, seen aslant.
        vec3 G=normalize(vec3(.42,.36,.84)),gx=normalize(cross(vec3(.3,1.,0.),G)),gy=cross(G,gx);
        vec2 g=vec2(dot(d,gx),dot(d,gy)*2.1)/.12;float gr=length(g);
        if(dot(d,G)>0.&&gr<2.){
          float arm=.5+.5*cos(2.*atan(g.y,g.x)-7.*log(gr+.12)+uTime*.02);
          col+=(vec3(1.4,.95,.6)*exp(-gr*gr*26.)+vec3(.3,.42,.9)*arm*arm*exp(-gr*2.7)*(.5+fine))*.8*smoothstep(2.,1.,gr);
        }
        // The planet of oil. Its bands creep, and its ring goes behind it and comes round in front.
        vec3 X=normalize(cross(vec3(0.,1.,0.),HOME)),Y=cross(HOME,X);
        vec2 s=vec2(dot(d,X),dot(d,Y))/.17;
        if(dot(d,HOME)>0.){
          float r=length(s),lat=s.y*.92+s.x*.39,lon=s.x*.92-s.y*.39;
          float z=sqrt(max(0.,1.-r*r));vec3 n=vec3(s,z);
          vec3 q=vec3(lon*1.2+uTime*.011,lat*3.4,z*1.2);
          float curl=fbm(q+2.2*fbm(q*1.7));
          float belt=lat*2.3+curl*1.5;
          vec3 skin=mix(vec3(.025,.09,.12),vec3(.62,.27,.075),.5+.5*sin(belt*7.));
          skin=mix(skin,film(belt*1.1),.2)*(.45+curl);
          float day=smoothstep(-.1,.9,dot(n,normalize(vec3(.66,.5,.42))));
          vec3 ball=skin*(.012+1.05*day)+vec3(.18,.36,.75)*pow(1.-z,3.5)*(.08+day);
          float over=smoothstep(1.,.985,r);
          col=mix(col,ball,over);
          col+=vec3(.1,.2,.45)*exp(-max(0.,r-1.)*9.)*.3*(1.-over);
          vec2 e=vec2(lon,lat*4.3);float k=length(e);
          float band=smoothstep(1.3,1.38,k)*smoothstep(2.3,2.16,k)*(.25+.75*smoothstep(.02,.05,abs(k-1.83)));
          band*=.35+.9*noise(vec3(k*34.,2.,1.));
          float front=1.-over*step(0.,lat);
          col=mix(col,mix(vec3(.5,.34,.18),vec3(.2,.3,.5),smoothstep(1.4,2.2,k)),band*.62*front);
        }
        gl_FragColor=vec4(col*(.35+.65*uBreath),1.);
      }
    `,
  })
  const skyDome = new T.Mesh(new T.SphereGeometry(1200, 32, 20), skyMat)
  skyDome.renderOrder = -10
  g.add(skyDome)

  const lampPoints = []
  const breathLights = []

  // Inverted intact 1966 NYA DELEN refinery
  const { inv, poolMat, fumes, fans } = buildInvertedRefinery(g, lampPoints, breathLights)

  const lower = lowerWorks(g, lampPoints), distant = cavern(g, uniforms)

  trunk(g, lampPoints)
  const plants = modules(g, lampPoints)

  // Narrow travelling highlights carry the pulse from the map along the pipes.
  const current = new T.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `varying float u;
      void main(){u=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float uTime; varying float u;
      void main(){
        float q=fract(u*2.-uTime*.48);
        float beam=pow(q,18.)*(1.-smoothstep(.97,1.,q));
        gl_FragColor=vec4(vec3(1.,.51,.07)*beam,1.);
      }`,
  })
  // Branches of the same golden pipeline feed each small plant.
  const pipe = new T.MeshStandardMaterial({ color: 0xa86818, metalness: .7, roughness: .24, emissive: 0x502500 })
  for (let i = 0; i < 36; i++) {
    const x = (i % 2 ? 1 : -1) * (58 + 28 * (Math.floor(i / 2) % 3) + 13 * sin((i - 6) * 5))
    const y = 10 + 34 * (Math.floor(i / 6) % 3 - 1) + 4 * sin((i - 6) * 2.8)
    const z = 96 + 48 * Math.floor(i / 18) + 10 * (i % 3)
    plants.place(x, y, z, i)
    const route = new T.CatmullRomCurve3([
      new T.Vector3(x, y, z), new T.Vector3(x * .82, y - 6, z - 10),
      new T.Vector3(x * .48, y - 5, z - 15), new T.Vector3(0, 25, 74),
    ])
    const conduit = new T.TubeGeometry(route, 72, .4, 12)
    g.add(new T.Mesh(conduit, pipe), new T.Mesh(conduit, current))
    for (let j = 1; j < 16; j++) {
      const a = j / 16, p = route.getPointAt(a)
      bar(g, 0xad7731, p.toArray(), p.clone().addScaledVector(route.getTangentAt(a), .27).toArray(), .52)
      lampPoints.push({ pos: p.add(new T.Vector3(0, .6, 0)), col: [1, .52, .12], size: 1.6, run: a })
    }
  }

  // Floating crags drifting in the void
  const rnd = random(75)
  const cragMat = new T.MeshStandardMaterial({ color: 0x3b444e, roughness: 0.92 })
  for (let i = 0; i < 42; i++) {
    const d = 24 + 110 * rnd() ** 1.3
    const a = (rnd() - 0.5) * 2.4
    const y = (rnd() - 0.5) * 75
    if (Math.abs(sin(a) * d) < 14 || d < 56) continue
    const rock = cragMesh(0.37 + rnd() * 1.5, 1.2 + rnd() * 4.5, 100 + i * 13, cragMat)
    rock.position.set(sin(a) * d, y, cos(a) * d)
    rock.rotation.set(rnd() * PI, rnd() * TAU, rnd() * PI)
    g.add(rock)
  }

  // Upward-falling glossy teardrop oil drops (tail down, bulb rising upward)
  const DROP_N = 380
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
    const d = 16 + 102 * rnd() ** 1.25
    const ang = (rnd() - 0.5) * 2.35
    const x = sin(ang) * d
    dropOffsets[i * 4] = Math.abs(x) < 6 && d < 43 ? x + 13 : x
    dropOffsets[i * 4 + 1] = rnd() * TALL
    dropOffsets[i * 4 + 2] = cos(ang) * d
    dropOffsets[i * 4 + 3] = 0.043 + rnd() * rnd() * 0.29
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
        float fres = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.1);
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

  // All abyssal lamps as additive glowing points linked to uBreath
  // Transform inverted refinery local lamp positions into abyss world coordinates
  g.updateMatrixWorld(true)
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
      uniform float uScale;
      attribute vec3 aCol;
      attribute vec2 aMeta;
      uniform float uTime, uBreath;
      varying vec3 vCol;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float chase = aMeta.y < 0.0 ? 1.0 : (0.35 + 1.85 * pow(fract(aMeta.y - uTime * 0.22), 4.0));
        vCol = aCol * chase * uBreath;
        gl_PointSize = clamp(aMeta.x * 690.0 * uScale / max(2.0, -mv.z), 2.0, 56.0);
      }
    `,
    fragmentShader: `
      varying vec3 vCol;
      void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0;
        float core = (1.0 - smoothstep(0.04, 0.22, r)) * 2.4;
        float halo = exp(-5.0 * r * r) * 0.42;
        gl_FragColor = vec4(vCol * (core + halo), 1.0);
      }
    `,
  })
  const lamps = new T.Points(lampGeo, lampMat)
  lamps.frustumCulled = false
  g.add(lamps)

  function update({ t = 0, breath = 1 } = {}) {
    distant(t)
    plants.update(t)
    lower(t)
    fumes(t)
    fans(t)
    uniforms.uTime.value = t
    uniforms.uBreath.value = breath
    poolMat.emissiveIntensity = .74 * breath
    for (const bl of breathLights) bl.light.intensity = bl.base * breath
  }

  return { group: g, inv, update }
}

// The eyelids and the refinery's reflection share the rounded skin of the drop.
// Keep the amber slit in local metres so the camera can push right up to it.
export function greatDrop(parent) {
  const uniforms = { lid: { value: 0 }, gaze: { value: 0 }, time: { value: 0 } }
  const profile = Array.from({ length: 129 }, (_, i) => {
    const h = (1 - cos(PI * i / 128)) * .5
    return new T.Vector2(12.96 * Math.sqrt(h) * (1 - h) ** 1.15, 14.08 * h - 6.88)
  })
  const drop = new T.Mesh(new T.LatheGeometry(profile, 144), new T.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec3 p,n,eye;
      void main(){
        p=position/8.;
        n=mat3(modelMatrix)*normal;
        vec4 world=modelMatrix*vec4(position,1.);
        eye=cameraPosition-world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader: `varying vec3 p,n,eye;
      uniform float lid,gaze,time;
      float hash(float x){return fract(sin(x*13.127)*4245.17);}
      float noise(float x){float u=fract(x);return mix(hash(floor(x)),hash(floor(x)+1.),u*u*(3.-2.*u));}
      float bell(float x){return exp(-x*x);}
      vec3 oil(vec3 N,vec3 V){
        vec3 r=reflect(-V,N);
        float f=1.-clamp(dot(N,V),0.,1.);
        float wave=.085*sin(17.*r.y+time*.64+3.*r.x)+.05*sin(17.*r.x+4.*r.y);
        vec3 band=.5+.5*cos(vec3(.3,2.4,4.5)+15.*(f+wave)+r.y*3.);
        vec3 c=vec3(.003,.006,.014)+band*pow(f,1.9)*.54;
        c+=vec3(.23,.48,.67)*pow(f,6.);
        // A broken necklace of amber windows, distorted by the moving oil.
        float a=atan(r.x,-r.z)*19.;
        float sill=r.y+.22+wave*.23;
        float window=bell((fract(a)-.5)*3.)*noise(floor(a)*23.);
        c+=vec3(1.,.51,.14)*(bell(sill*48.)*window*.78+bell(sill*9.)*.044);
        c+=vec3(.26,.65,1.)*bell((r.x+.66)*12.)*bell((r.y-.45)*5.)*1.6;
        c+=vec3(1.,.64,.24)*bell((r.x-.71)*21.)*bell((r.y-.54)*7.);
        return c;
      }
      vec3 amber(vec2 uv) {
        float a=atan(uv.y,uv.x+1e-6), r=length(uv);
        float bend=a+.033*sin(15.*r+sin(a*18.))+.065*sin(a*8.)*(1.-r);
        float streak=noise(bend*93.)*.57+noise(bend*34.+r*3.)*.28+noise(bend*181.-r*2.)*.15;
        float rim=.55+.05*sin(17.*a)+.15*noise(a*37.);
        float ridges=bell((r-rim)*44.)+.5*bell((r-rim+.085)*61.);
        vec3 c=mix(vec3(2.4,.51,.044),vec3(.89,.38,.04),smoothstep(.2,.72,r));
        c=mix(c,vec3(.18,.29,.12),smoothstep(.65,.97,r));
        c*=.14+1.52*streak*streak+.26*ridges+.14*sin(112.*a+streak*6.);
        float slit=abs(uv.x)+.17*uv.y*uv.y;
        c+=vec3(2.,.57,.06)*bell((slit-.148)*32.);
        c=mix(vec3(.002,.001,.004),c,smoothstep(.103,.13,slit));
        c*=1.-.84*smoothstep(.87,1.,r);
        return mix(c,vec3(.048,.025,.02)*(.6+streak),smoothstep(.99,1.05,r));
      }
      void main(){
        vec2 e=p.xy+vec2(0.,.3);
        float width=max(0.,1.-pow(abs(e.x)/.44,2.));
        float gap=width*.207*lid;
        float edge=gap-abs(e.y);
        vec2 uv=(e-vec2(gaze,0.))/.194;
        vec3 c=oil(normalize(n),normalize(eye));
        if(edge>0.){
          vec3 iris=amber(uv);
          iris*=.4+.6*smoothstep(0.,.068,edge);
          iris+=vec3(2.8,2.7,2.3)*bell(length(uv-vec2(-.32,.42))*15.);
          iris+=vec3(1.,.72,.35)*bell(length(uv-vec2(-.46,.38))*28.);
          c=mix(c,iris,smoothstep(0.,.006,edge));
        }
        c+=vec3(1.7,.73,.15)*(.72*bell(edge*330.)+.15*bell(edge*72.))*smoothstep(0.,.04,gap);
        gl_FragColor=vec4(clamp(c,0.,6.),1.);
      }`,
  }))
  drop.rotation.y = PI
  drop.position.set(0, 20, 32)
  parent.add(drop)
  return (visible, lid, gaze, t) => {
    drop.visible = visible
    uniforms.lid.value = lid
    uniforms.gaze.value = gaze
    uniforms.time.value = t
  }
}

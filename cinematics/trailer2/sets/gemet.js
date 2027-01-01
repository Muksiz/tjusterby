// Fråga mig vad som helst: Gemet, four floors down in the data center. A hall as big as a hangar where paper clips lie in
// dunes, a machine that goes on making them, one red chair, and an old computer that has been switched on all along.
import { T, V, PI, tau, sin, cos, rng, range, slab, drum, rod, tube, oval, hoop, instances, surface, bitmap, finish, light, E, mix } from '../../trailer/art/workshop.js'
import { noise2 } from '../../intro/lib/rand.js'
import { stage, look, rail, hand, spot, glassOfWater, lathe, node, form, put } from '../art/stage.js'
import { skin, cloth } from '../art/skin.js'

const HALL = [-44, 44, -62, 20], TOP = 21, PC = [0, -8.4]
const { hypot, max, min } = Math
export const dune = (x, z) => {
  const far = min(1, hypot(x, z + 4) / 34)
  // long crests with a steep lee side, small ones over them, and a hollow for the computer
  const a = x * 0.09 + z * 0.13 + 0.9 * noise2(x * 0.05, z * 0.05, 3), w = (a / tau - Math.floor(a / tau))
  const crest = w < 0.72 ? E(w, 0, 0.72) : 1 - E(w, 0.72, 1)
  const h = (0.7 + 3.4 * far) * crest + 0.5 * noise2(x * 0.21, z * 0.21, 7) + 0.09 * noise2(x * 0.9, z * 0.9, 9)
  const flat = 1 - E(hypot((x - PC[0]) * 0.8, z - PC[1]), 0.8, 4.2)
  return mix(h, 0.62, flat)
}

// ---- one clip, .05 long, lying in the xz plane
const bend = (() => {
  const pts = [], arc = (cx, cz, r, a0, a1, n) => range(n + 1, (i) => pts.push([cx + r * sin(mix(a0, a1, i / n)), 0, cz + r * cos(mix(a0, a1, i / n))]))
  pts.push([0.0046, 0, -0.008])
  arc(0, 0.0115, 0.0046, PI / 2, -PI / 2, 8)
  arc(0.0009, -0.0165, 0.0055, -PI / 2, -1.5 * PI, 8)
  arc(0, 0.0205, 0.0064, PI / 2, -PI / 2, 9)
  pts.push([-0.0064, 0, -0.0065])
  return pts
})()
const clip = (n, sides, r = 0.00062) => {
  const line = new T.CatmullRomCurve3(bend.map((v) => V(...v)), false, 'centripetal')
  const g = new T.TubeGeometry(line, n, r, sides)
  const at = g.attributes.position
  // (bent a little out of its plane, as they are after use)
  for (let i = 0; i < at.count; i++) at.setY(i, at.getY(i) + 0.0011 * sin(at.getZ(i) * 90) + (at.getX(i) > 0 ? 0.0005 : -0.0005))
  g.computeVertexNormals()
  return g
}
const wire = finish(0xffffff, 0.3, 0.82), vinyl = finish(0xffffff, 0.32)
const paints = [0xb5251f, 0x1f57a8, 0x1f8a48, 0xdba21c, 0xe9e6dc]
function strew(p, n, geometry, area, seed, coloured = 0.07, shadow = true) {
  const rand = rng(seed), up = V(0, 1, 0), o = new T.Object3D(), q = new T.Quaternion()
  const steel = [], other = []
  for (let i = 0; i < n; i++) {
    const [x, z] = area(rand), y = dune(x, z), e = 0.02
    const normal = V((y - dune(x + e, z)) / e, 1, (y - dune(x, z + e)) / e).normalize()
    o.quaternion.setFromUnitVectors(up, normal).multiply(q.setFromEuler(new T.Euler((rand() - 0.5) * 0.75, rand() * tau, (rand() - 0.5) * 0.75, 'YXZ')))
    o.position.set(x, y + 0.001 + 0.008 * rand() ** 2, z)
    o.scale.setScalar(0.92 + 0.2 * rand())
    o.updateMatrix()
    ;(rand() < coloured ? other : steel).push(o.matrix.clone())
  }
  for (const [list, m] of [[steel, wire], [other, vinyl]]) {
    if (!list.length) continue
    const mesh = put(p, new T.InstancedMesh(geometry, m, list.length)), c = new T.Color()
    list.forEach((k, i) => {
      mesh.setMatrixAt(i, k)
      mesh.setColorAt(i, m === wire ? c.setScalar(0.62 + 0.34 * rand()) : c.set(paints[Math.floor(rand() * 5)]))
    })
    mesh.castShadow = shadow
    mesh.receiveShadow = true
  }
}

// the dunes under them: clips as well, worked out per pixel, so there is no telling where the real ones end
const heap = `
float ring(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return abs(length(max(d,0.))+min(max(d.x,d.y),0.)-r);}
float gem(vec2 p){return min(ring(p-vec2(0.,.001),vec2(.0064,.0255),.0064),ring(p+vec2(0.,.003),vec2(.0044,.018),.0044));}
// the highest wire over a point: x its height, y which clip
vec2 pile(vec2 p){float top=0.,id=0.;for(int l=0;l<4;l++){float s=.034;vec2 q=p+float(l)*vec2(.013,.021);vec2 i=floor(q/s);
 for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec2 g=i+vec2(x,y);vec2 r=h22(g+float(l)*31.);float a=r.x*6.283;vec2 e=q-(g+.5+(r-.5)*.9)*s;e=mat2(cos(a),sin(a),-sin(a),cos(a))*e;
  float d=gem(e);if(d<.0007){float h=float(l)*.0011+sqrt(max(0.,.00000049-d*d))+.0006*r.y;if(h>top){top=h;id=r.y+float(l)*.1;}}}}return vec2(top,fract(id*7.));}`
const sand = () =>
  skin({
    color: 0xffffff, rough: 0.4, metal: 1, fine: 0.0016,
    high: `${heap}float high(vec3 p,vec2 q){float px=length(fwidth(p));return px>.004?0.:pile(p.xz).x;}`,
    paint: `float px=length(fwidth(p));float far=smoothstep(.0012,.0045,px);vec2 k=px>.005?vec2(.002,.5):pile(p.xz);
 float on=step(.0001,k.x);vec3 one=mix(vec3(.018),vec3(.34+.3*k.y),on*(.35+.65*k.x/.005));
 float sp=h21(floor(p.xz*140.)),sq=vn(p.xz*60.),wide=fb(p.xz*2.3);
 vec3 all=vec3(.30,.295,.285)*(.55+.55*sq)*(.75+.5*wide);
 float hue=h21(floor(p.xz*52.)+5.);all=mix(all,hue<.0125?vec3(.4,.05,.04):hue<.025?vec3(.05,.13,.36):hue<.035?vec3(.05,.27,.11):vec3(.5,.34,.05),step(hue,.045)*.8*(1.-smoothstep(.01,.06,px)));
 c=mix(one,all,far);r=mix(mix(.75,.26,on),.42+.2*sp,far);m=mix(on,.3,far);`,
  })

// ---- the hall
function hall(p) {
  const [x0, x1, z0, z1] = HALL
  const steel = skin({
    color: 0x8e9290, rough: 0.55, metal: 0.55, fine: 0.03,
    high: 'float high(vec3 p,vec2 q){float s=p.x+p.z;return .03*smoothstep(-.3,.3,sin(s*9.))+.006*step(.985,fract(p.y/3.2));}',
    paint: 'float s=p.x+p.z;c*=.6+.5*fb(vec2(s*.4,p.y*.25));float run=smoothstep(.5,.85,vn(vec2(s*3.,p.y*.22)));c*=1.-.35*run;c*=1.-.6*step(.985,fract(p.y/3.2));',
  })
  steel.side = T.DoubleSide
  for (const [x, z, w, a] of [[(x0 + x1) / 2, z0, x1 - x0, 0], [(x0 + x1) / 2, z1, x1 - x0, 0], [x0, (z0 + z1) / 2, z1 - z0, PI / 2], [x1, (z0 + z1) / 2, z1 - z0, PI / 2]])
    form(p, new T.PlaneGeometry(w, TOP + 2), steel, x, TOP / 2 - 1, z).rotation.y = a
  slab(p, finish(0x2c2e2e, 0.9), 0, TOP + 0.2, (z0 + z1) / 2, x1 - x0, 0.3, z1 - z0)
  const beam = finish(0x3b3f40, 0.7, 0.4)
  for (let z = z0 + 6; z < z1; z += 10) {
    slab(p, beam, 0, TOP - 0.5, z, x1 - x0, 0.9, 0.16)
    slab(p, beam, 0, TOP - 0.95, z, x1 - x0, 0.08, 0.5)
  }
  const g = new T.PlaneGeometry(x1 - x0, z1 - z0, 420, 390).rotateX(-PI / 2), at = g.attributes.position, zm = (z0 + z1) / 2
  for (let i = 0; i < at.count; i++) at.setY(i, dune(at.getX(i), at.getZ(i) + zm))
  g.computeVertexNormals()
  form(p, g, sand(), 0, 0, zm)
  // a finer piece of the same under the camera
  const near = new T.PlaneGeometry(9, 14, 300, 460).rotateX(-PI / 2), n = near.attributes.position
  for (let i = 0; i < n.count; i++) n.setY(i, dune(n.getX(i), n.getZ(i) - 4) + 0.004)
  near.computeVertexNormals()
  form(p, near, sand(), 0, 0, -4)
}
function pendants(p) {
  const shade = finish(0x2f4a40, 0.4, 0.3, { side: T.DoubleSide }), bulb = new T.MeshBasicMaterial({ color: new T.Color(1, 0.86, 0.66).multiplyScalar(11) })
  const beam = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
    vertexShader: 'varying vec3 n,v;varying float h;void main(){h=uv.y;vec4 e=modelViewMatrix*vec4(position,1.);v=normalize(-e.xyz);n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*e;}',
    fragmentShader: 'varying vec3 n,v;varying float h;void main(){float a=pow(abs(dot(normalize(n),normalize(v))),1.7)*pow(max(h,0.),2.2);gl_FragColor=vec4(vec3(1.,.87,.68)*a*.115,1.);}',
  })
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 5; j++) {
      const x = (i - 2) * 14 + (j % 2 ? 3 : -3), z = -4 - j * 12.5, y = 12.6
      rod(p, iron, 0.02, [x, TOP, z], [x, y, z])
      lathe(p, shade, x, y - 0.55, z, [[0.75, 0], [0.7, 0.16], [0.4, 0.38], [0.14, 0.52], [0.1, 0.7], [0, 0.72]], 40)
      oval(p, bulb, x, y - 0.4, z, 0.55, 0.12)
      const cone = form(p, new T.CylinderGeometry(0.7, 5.2, y - 1.2, 48, 1, true), beam, x, (y - 1.2) / 2 + 0.6, z)
      cone.castShadow = cone.receiveShadow = false
      cone.userData.unshaded = true
    }
}
const iron = finish(0x202426, 0.6, 0.5)

// ---- the machine that makes them
function maker(p, x, z) {
  const y = dune(x, z) - 0.7, g = node(p, x, y, z)
  g.rotation.y = 0.42
  const green = skin({
    color: 0x1d7d46, rough: 0.34, metal: 0.2, own: true, fine: 0.02,
    high: 'float high(vec3 p,vec2 q){vec3 k=abs(fract(p/vec3(1.25))-.5);return -.012*step(.488,max(k.x*step(abs(p.z),99.),k.y));}',
    paint: 'vec3 k=abs(fract(p/1.25)-.5);c*=.72+.5*fb(p*1.3);c*=1.-.55*step(.488,max(k.x,k.y));float w=smoothstep(.66,.78,fb(p*3.7+5.));c=mix(c,vec3(.16,.13,.1),w*.7);r=mix(r,.7,w);',
  })
  const white = finish(0xd8dad4, 0.4, 0.2, { side: T.DoubleSide }), yellow = finish(0xdba51f, 0.35, 0.1)
  slab(g, iron, 0, 0.8, 0, 7.4, 1.6, 6.4, 0.06)
  slab(g, green, 0, 4.6, 0, 6, 6.2, 5, 0.1)
  const hopper = form(g, new T.CylinderGeometry(4.1, 1.7, 3.6, 4, 1, true), white, 0, 9.5, 0)
  hopper.rotation.y = PI / 4
  for (const s of [-1, 1]) for (const e of [-1, 1]) rod(g, iron, 0.09, [s * 1.6, 7.7, e * 1.4], [s * 2.6, 10.9, e * 2.5])
  const wheel = node(g, 0.9, 4.6, 2.62)
  drum(wheel, yellow, 0, 0, 0, 1.75, 0.22, 'z')
  hoop(wheel, iron, 0, 0, 0.12, 1.72, 0.07)
  for (let i = 0; i < 6; i++) drum(wheel, finish(0x8c6812, 0.5), 1.1 * cos((i * tau) / 6), 1.1 * sin((i * tau) / 6), 0.1, 0.3, 0.06, 'z')
  drum(wheel, steelish, 0, 0, 0.16, 0.34, 0.2, 'z')
  const plate = form(g, new T.PlaneGeometry(1.5, 0.62), new T.MeshBasicMaterial({ map: bitmap(512, 212, (c, w, h) => {
    c.fillStyle = '#07130d'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#7dffb0'
    c.font = '600 128px Rubik'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText('GEM-1', w / 2, h / 2 + 6)
  }), color: 0xffffff }), -1.95, 6.7, 2.53)
  plate.castShadow = false
  for (let i = 0; i < 7; i++) oval(g, new T.MeshBasicMaterial({ color: new T.Color(...(i % 3 ? [0.3, 2.2, 0.8] : [2.6, 0.9, 0.2])) }), -2.6 + i * 0.22, 6.15, 2.53, 0.05)
  // the pipe it comes out of, and the heap under it
  tube(g, white, 0.52, [-2.9, 5.4, 1], [-4.0, 5.5, 1.1], [-5.1, 5.3, 1.3], [-5.7, 4.6, 1.4])
  for (const [a, b, c] of [[-3.05, 5.4, 1.0], [-5.1, 5.27, 1.3]]) hoop(g, iron, a, b, c, 0.55, 0.06, 'x')
  const n = 1500, stream = put(g, new T.InstancedMesh(clip(18, 3), wire, n)), o = new T.Object3D()
  stream.frustumCulled = false
  stream.castShadow = false
  const rand = rng(8), each = range(n, () => [rand(), rand(), rand(), rand() * tau, rand() * 4])
  return (t) => {
    wheel.rotation.z = -t * 0.7
    each.forEach(([a, b, c, turn, spin], i) => {
      const k = ((t * 0.62 + a) % 1) * 1.45
      o.position.set(-5.75 - 1.5 * k * (0.75 + 0.5 * b), 4.3 - 0.6 * k - 4.0 * k * k, 1.4 + (c - 0.5) * (0.6 + 1.3 * k))
      o.rotation.set(turn + t * spin, turn * 3 + t * 2, t * spin * 1.6)
      // (bigger than they are, or nobody would see them from there)
      o.scale.setScalar(4.2)
      o.updateMatrix()
      stream.setMatrixAt(i, o.matrix)
    })
    stream.instanceMatrix.needsUpdate = true
  }
}
const steelish = finish(0xc9cdcd, 0.25, 0.95)

// ---- the computer
export const LINES = ['GEM-1  640K  OK', '', '> HEJ.', '> JAG MINNS TJUSTERBY.', '> SÄTT DIG.', '> FRÅGA MIG.']
export const START = 3.9, PACE = 10
// (`draw(c, s)` puts something else on its screen, 1024 x 768)
export function computer(p, x, z, y = dune(x, z), draw = null) {
  const g = node(p, x, y - 0.012, z)
  g.rotation.set(-0.03, 0.16, 0.035)
  const beige = skin({ color: 0xc9bd9c, rough: 0.6, own: true, fine: 0.0012, high: 'float high(vec3 p,vec2 q){return .00035*vn(p*700.);}', paint: 'c*=.84+.22*fb(p*6.);c=mix(c,vec3(.36,.24,.1),.35*smoothstep(.5,.8,fb(p*3.+4.)));' })
  const shade = finish(0x4f4a3e, 0.7), black = finish(0x101211, 0.5)
  // the case, with its drive and its vents
  slab(g, beige, 0, 0.075, 0, 0.46, 0.15, 0.42, 0.01)
  slab(g, shade, 0.115, 0.095, 0.2105, 0.17, 0.05, 0.004)
  slab(g, black, 0.115, 0.099, 0.2128, 0.15, 0.006, 0.004)
  slab(g, beige, 0.115, 0.085, 0.214, 0.03, 0.012, 0.008)
  for (let i = 0; i < 13; i++) slab(g, black, -0.19 + i * 0.012, 0.05, 0.2105, 0.005, 0.045, 0.003)
  const led = oval(g, new T.MeshBasicMaterial({ color: new T.Color(0.4, 3, 0.9) }), -0.19, 0.115, 0.2115, 0.0035)
  led.castShadow = false
  // the screen's housing: deep, tapering back
  const m = node(g, 0, 0.165, 0)
  drum(m, shade, 0, 0.004, 0, 0.12, 0.025)
  // (its front is a frame round the glass)
  const front = new T.Shape(), hole = new T.Path(), corner = (path, w, h, r, y) => {
    path.moveTo(-w + r, y - h)
    path.lineTo(w - r, y - h).quadraticCurveTo(w, y - h, w, y - h + r)
    path.lineTo(w, y + h - r).quadraticCurveTo(w, y + h, w - r, y + h)
    path.lineTo(-w + r, y + h).quadraticCurveTo(-w, y + h, -w, y + h - r)
    path.lineTo(-w, y - h + r).quadraticCurveTo(-w, y - h, -w + r, y - h)
  }
  corner(front, 0.2, 0.165, 0.016, 0.19)
  corner(hole, 0.172, 0.136, 0.03, 0.2)
  front.holes.push(hole)
  form(m, new T.ExtrudeGeometry(front, { depth: 0.11, bevelEnabled: true, bevelSize: 0.009, bevelThickness: 0.009, bevelSegments: 5, curveSegments: 12 }), beige, 0, 0, 0.045)
  const tail = form(m, new T.CylinderGeometry(0.15, 0.275, 0.24, 4, 1).rotateY(PI / 4).rotateX(-PI / 2), beige, 0, 0.19, -0.08)
  tail.scale.y = 0.84
  // bezel sloping in to the glass
  const bezel = surface(64, 6, (u, v) => {
    const a = u * tau, sq = (w, h) => {
      const c = cos(a), s = sin(a), k = (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** (-1 / 5)
      return [w * c * k, h * s * k]
    }
    const [bx, by] = sq(mix(0.176, 0.154, v), mix(0.14, 0.117, v))
    return [bx, 0.199 + by, 0.158 - 0.018 * v]
  })
  form(m, bezel, finish(0x8f866e, 0.6, 0, { side: T.DoubleSide }))
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 768
  const c = canvas.getContext('2d'), map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const U = { map: { value: map }, on: { value: 1 }, time: { value: 0 } }
  const face = surface(48, 36, (u, v) => {
    const a = u * 2 - 1, b = 1 - v * 2, k = (1 - 0.03 * b * b), n = (1 - 0.035 * a * a)
    return [0.163 * a * k, 0.197 + 0.126 * b * n, 0.142 + 0.02 * (1 - a * a * 0.6 - b * b * 0.6)]
  })
  form(m, face, new T.ShaderMaterial({
    uniforms: U,
    vertexShader: 'varying vec2 q;varying vec3 n,v;void main(){q=uv;vec4 e=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-e.xyz);gl_Position=projectionMatrix*e;}',
    fragmentShader: `uniform sampler2D map;uniform float on,time;varying vec2 q;varying vec3 n,v;void main(){
 float tall=smoothstep(0.,.55,on),wide=smoothstep(.0,.25,on);vec2 k=vec2((q.x-.5)/max(wide,.004)+.5,(q.y-.5)/max(tall,.012)+.5);
 float inside=step(0.,k.x)*step(k.x,1.)*step(0.,k.y)*step(k.y,1.);
 vec2 e=k-.5;k=.5+e*(1.04+.05*dot(e,e));
 vec3 t=texture2D(map,k).rgb;vec3 soft=vec3(0.);for(int i=0;i<12;i++){float a=float(i)*2.4,r=.0035*sqrt(float(i)+.5);soft+=texture2D(map,k+vec2(cos(a),sin(a)*1.3)*r).rgb;}soft/=12.;
 float line=.78+.22*sin(k.y*768.*1.05);float roll=1.+.06*smoothstep(.1,.0,abs(fract(k.y+time*.13)-.5));
 vec3 c=(t*1.5+soft*1.2)*line*roll+vec3(.006,.035,.022)*roll;c*=inside*(1.-.55*dot(e,e)*2.)*mix(9.,1.,smoothstep(.0,.8,on))*step(.01,on);
 float f=pow(1.-max(0.,dot(normalize(n),normalize(v))),3.);c+=vec3(.012,.016,.015)+vec3(.2)*f*.25;
 gl_FragColor=vec4(c,1.);}`,
  })).castShadow = false
  for (let i = 0; i < 3; i++) drum(m, shade, 0.12 + i * 0.022, 0.035, 0.167, 0.006, 0.008, 'z')
  // keyboard, in the clips up to its edge, and the cable
  const kb = node(p, x + 0.09, y + 0.012, z + 0.42)
  kb.rotation.set(0.06, 0.04, -0.03)
  slab(kb, beige, 0, 0.012, 0, 0.42, 0.026, 0.155, 0.007)
  const key = finish(0xffffff, 0.6)
  instances(kb, new T.CylinderGeometry(0.0085, 0.0118, 0.011, 4, 1).rotateY(PI / 4), key, 75, (o, i) => {
    const j = Math.floor(i / 15)
    o.position.set(-0.182 + (i % 15) * 0.026, 0.031, -0.052 + j * 0.0255)
    o.scale.setScalar(1.12)
    return new T.Color((i % 15 > 12 || i % 15 === 0) ? 0x7b735f : 0xcfc5a8)
  })
  slab(kb, finish(0xcfc5a8, 0.6), -0.02, 0.031, 0.066, 0.17, 0.011, 0.019, 0.003)
  tube(p, black, 0.004, [x + 0.05, y + 0.02, z + 0.345], [x - 0.1, y + 0.03, z + 0.3], [x - 0.26, y + 0.02, z + 0.31], [x - 0.33, y + 0.01, z + 0.15], [x - 0.28, y - 0.02, z - 0.1])
  const glow = light(p, 0x66ffb4, 0.6, x + 0.05, y + 0.38, z + 0.42)
  let drawn = -1
  return (s, off) => {
    // so many letters are up after s seconds; the cursor blinks
    const count = Math.floor(max(0, s - START) * PACE), blink = Math.floor(s * 2.4) % 2
    const state = count * 2 + blink
    if (draw) {
      draw(c, s)
      map.needsUpdate = true
    } else if (state !== drawn) {
      drawn = state
      c.fillStyle = '#010302'
      c.fillRect(0, 0, 1024, 768)
      c.font = '600 58px "Liberation Mono", "Courier New", monospace'
      c.fillStyle = '#58f5a4'
      c.textBaseline = 'alphabetic'
      // (what the machine says of itself was there before anybody came)
      let left = count, cx = 80, cy = 130
      LINES.forEach((line, j) => {
        const show = j < 2 ? line.length : min(line.length, left)
        if (j >= 2) left -= show + (show === line.length ? 5 : 0)
        c.fillText(line.slice(0, show), 80, 130 + j * 92)
        if (j < 2 || show > 0) {
          cx = 80 + c.measureText(line.slice(0, show)).width
          cy = 130 + j * 92
        }
        if (left < 0) left = 0
      })
      if (blink) c.fillRect(cx + 8, cy - 44, 30, 52)
      map.needsUpdate = true
    }
    U.on.value = 1 - off
    U.time.value = s
    glow.intensity = 0.13 * (1 - off) * (1 + 0.03 * sin(s * 40))
  }
}

// ---- what stands about: the chair, a table with the plant and the glass, clips as tall as houses
function chair(p, x, z, turn) {
  const g = node(p, x, dune(x, z) - 0.05, z)
  g.rotation.set(0.05, turn, -0.05)
  const red = cloth(0xa3180f, { weave: 520, own: true })
  slab(g, red, 0, 0.42, 0, 0.56, 0.13, 0.54, 0.05)
  const back = slab(g, red, 0, 0.76, -0.27, 0.54, 0.62, 0.11, 0.05)
  back.rotation.x = -0.16
  for (const s of [-1, 1]) {
    tube(g, steelish, 0.013, [s * 0.3, 0, 0.27], [s * 0.3, 0.36, 0.25], [s * 0.31, 0.6, 0.22], [s * 0.31, 0.62, -0.1], [s * 0.29, 0.6, -0.26])
    tube(g, steelish, 0.013, [s * 0.3, 0.0, 0.27], [s * 0.3, 0.02, -0.05], [s * 0.3, 0.0, -0.32])
    slab(g, finish(0x4d2c17, 0.4), s * 0.31, 0.632, 0.06, 0.05, 0.022, 0.3, 0.01)
    rod(g, steelish, 0.013, [s * 0.3, 0.02, -0.28], [s * 0.24, 0.37, -0.24])
  }
}
function table(p, x, z) {
  const y = dune(x, z) - 0.04, top = y + 0.52
  drum(p, skin({ color: 0x8a5a32, rough: 0.4, fine: 0.002, high: 'float high(vec3 p,vec2 q){return .0004*grain(p.xz,1.);}', paint: 'c*=.85+.25*grain(p.xz,1.);' }), x, top - 0.012, z, 0.27, 0.024)
  rod(p, steelish, 0.016, [x, y, z], [x, top, z])
  for (let i = 0; i < 4; i++) rod(p, steelish, 0.011, [x, y + 0.06, z], [x + 0.2 * cos(i * 1.57 + 0.4), y + 0.01, z + 0.2 * sin(i * 1.57 + 0.4)])
  glassOfWater(p, x - 0.1, top, z + 0.1)
  const px = x + 0.08, pz = z - 0.07, rand = rng(4)
  lathe(p, finish(0xe5e2d8, 0.35), px, top, pz, [[0, 0], [0.05, 0], [0.056, 0.01], [0.068, 0.11], [0.066, 0.115], [0.06, 0.1], [0, 0.096]])
  const leaf = surface(8, 20, (u, v) => {
    const s = (u - 0.5) * 2, w = 0.048 * sin(PI * Math.min(1, 0.02 + v * 0.98)) ** 0.8
    return [s * w, 0.26 * v - 0.16 * v * v * v, 0.24 * v * v + 0.014 * Math.abs(s) - 0.006]
  })
  instances(p, leaf, finish(0xffffff, 0.36, 0, { side: T.DoubleSide }), 24, (o, i) => {
    o.position.set(px, top + 0.1, pz)
    o.rotation.set(-0.35 + 0.6 * rand(), i * 2.4, 0, 'YXZ')
    o.scale.setScalar(0.9 + 0.65 * rand())
    return new T.Color().setHSL(0.31, 0.45, 0.1 + 0.07 * rand())
  })
}

export function gemet() {
  const set = stage(0x4a4e4c, 0.011)
  const { world: p } = set
  Object.assign(set, { middle: V(0.5, 3, -6), ambient: 1.5, exposure: 1.1, bloom: 0.2, corners: 1 })
  hall(p)
  pendants(p)
  const run = maker(p, -15, -36), talk = computer(p, ...PC)
  chair(p, -0.98, -7.35, 2.45)
  table(p, 0.86, -8.55)
  const gold = finish(0xe0a93a, 0.28, 0.85)
  const big = clip(140, 14)
  for (const [x, z, s, a, m] of [[13, -30, 170, 0.5, gold], [25, -47, 230, -0.9, steelish], [-31, -24, 150, 1.1, finish(0xa32018, 0.35)], [4, -52, 200, 0.2, steelish]]) {
    const o = form(p, big, m, x, dune(x, z) + s * 0.008, z)
    o.scale.setScalar(s)
    o.rotation.set(-PI / 2 + 0.25, 0, a * 0.35, 'YXZ')
    o.rotation.y = a
  }
  // clips: whole ones close to the camera's way, simpler ones farther out
  const way = (wide, z0, z1) => (r) => [(r() + r() - 1) * wide + 0.35, mix(z0, z1, r())]
  strew(p, 9000, clip(36, 5), way(1.1, 1.9, -1.6), 1)
  strew(p, 26000, clip(16, 3), way(2.4, 1.6, -9.5), 2)
  strew(p, 9000, clip(16, 3), (r) => [PC[0] + (r() + r() - 1) * 1.9, PC[1] + (r() + r() - 1) * 1.7], 3)
  // some hang in the air, turning
  const air = range(46, (i) => {
    const r = rng(i * 7 + 1), s = i < 8 ? 2.2 : 5 + 22 * r()
    const o = form(p, i < 8 ? clip(44, 6) : big, i % 6 ? steelish : finish(paints[i % 5], 0.35), (r() - 0.5) * (i < 8 ? 3 : 46), i < 8 ? 1.7 + r() : 3.6 + 8 * r(), i < 8 ? -3.6 - 3 * r() : -14 - 34 * r())
    o.scale.setScalar(s)
    return { o, a: r() * tau, b: 0.15 + 0.3 * r(), y: o.position.y }
  })

  put(p, new T.HemisphereLight(0xcfd8dc, 0x5a5850, 0.8))
  const key = spot(p, 0xffe0b4, 620, [3.2, 12, -7.5], [0, 0.6, -7.2], 0.42, { blur: 0.8, shadow: 4096 })
  key.shadow.camera.near = 2
  const low = spot(p, 0xffdcae, 300, [-7, 9, -13], [0.4, 0.8, 0.2], 0.33, { blur: 0.9, shadow: 4096 })
  low.shadow.camera.near = 2
  spot(p, 0xffe2ba, 2600, [-9, 19, -26], [-16, 3, -37], 0.55, { blur: 0.8 })
  for (const [x, z] of [[17, -29], [-31, -29], [11, -54], [-17, -54], [25, -42]]) spot(p, 0xffdcae, 2600, [x, 12, z], [x, 0, z], 0.62, { blur: 1 })

  const lift = ([x, y, z]) => [x, dune(x, z) + y, z]
  const eye = rail(lift([1.05, 0.1, 1.75]), lift([0.95, 0.17, 0.4]), lift([0.9, 0.62, -2.2]), [0.72, 1.45, -4.6], [0.36, 1.24, -6.4], [0.24, 1.13, -7.12])
  const aim = rail(lift([0.5, 0.13, -1.0]), lift([0.1, 0.35, -3.4]), [-1.4, 1.7, -14], [-0.9, 1.35, -12], [0.0, 0.97, PC[1]], [0.03, 0.93, PC[1]])
  const total = 12.5
  set.pose = (cam, u, s) => {
    run(s)
    talk(s, E(s, total - 0.95, total - 0.6))
    air.forEach(({ o, a, b, y }) => {
      o.rotation.set(a + s * b, a * 2 + s * b * 0.7, s * b * 0.4)
      o.position.y = y + 0.12 * sin(s * 0.5 + a)
    })
    const k = mix(u, E(u, 0, 0.93), 0.7), at = aim(k), from = eye(k), screen = V(0.03, 0.99, PC[1] + 0.16).distanceTo(V(...from))
    look(cam, from, at, mix(38, mix(50, 34, E(u, 0.55, 0.95)), E(u, 0.05, 0.4)), { sharp: u < 0.3 ? mix(0.62, 9, E(u, 0.06, 0.3)) : mix(9, screen, E(u, 0.4, 0.7)), aperture: mix(0.0055, 0.0007, E(u, 0.06, 0.3)) + 0.0011 * E(u, 0.65, 0.95) })
    hand(cam, s, 0.7)
  }
  return set
}

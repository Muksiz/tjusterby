// Sista simmaren: Pelarsalen in Borgå simhall on a bright morning, with nobody in it. A towel, goggles and a glass of water
// wait on the edge. Wet footprints come over the tiles, one at a time, and go down the steps, and the rings from a swimmer
// that cannot be seen go off between the pillars.
import { T, V, PI, tau, sin, cos, rng, range, slab, tube, instances, surface, bitmap, finish, E, mix, light } from '../../trailer/art/workshop.js'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { stage, look, rail, hand, sun, glassOfWater, lathe, node, form, put } from '../art/stage.js'
import { skin } from '../art/skin.js'

// the room, in metres: the pool's box, its water, the pillars standing in it (x, z), the lights in the roof [x0, x1, z0, z1]
const POOL = [-7.5, 7.5, -21, -1.2], WATER = -0.14, DEEP = -1.75, ROOF = 4.6, R = 0.62
const ROOM = [-10.5, 10.5, -25, 5]
const PILLARS = [[-4.3, -4.6], [4.3, -4.6], [-4.3, -10], [4.3, -10], [-4.3, -15.4], [4.3, -15.4]]
const SKY = [[-1.9, -0.2, -2.3, -0.5], [-2.4, 0.6, -8.2, -4], [-2.4, 0.6, -14, -9.8], [-2.4, 0.6, -19.6, -15.6], [4.4, 7.4, -13, -6]]
const SUN = V(-0.5, 0.78, -0.375).normalize()
const STEPS = [-1.3, 1.3]

// when each foot comes down (seconds into the shot) and where: from the shower door, over the deck, down the steps
export const FEET = range(9, (i) => {
  const k = i / 8, side = i % 2 ? 1 : -1
  return { t: 1.1 + i * 0.46, x: 2.75 - 2.6 * k + 0.25 * sin(k * PI) + 0.09 * side, z: 1.75 - 2.75 * k + 0.07 * side * (1 - k), a: PI + 0.8 * (1 - k), left: i % 2 }
})
export const IN = FEET.at(-1).t + 0.5
// the swimmer's way through the water, seconds after going in
export const swim = (s) => {
  const k = Math.max(0, s), d = 0.95 * k
  return [0.1 - 1.9 * E(d, 0, 5) + 0.5 * sin(d * 0.5), -1.5 - d * 1.02]
}

const glsl = (v) => v.map((n) => n.toFixed(4)).join()
const tiles = `
// little round tiles, laid as in a honeycomb: distance to the nearest one's middle, and which it is
vec3 penny(vec2 p,float s){p/=s;vec2 k=vec2(1.,1.7320508);vec2 a=mod(p,k)-k*.5,b=mod(p+k*.5,k)-k*.5;vec2 g=dot(a,a)<dot(b,b)?a:b;vec2 id=p-g;return vec3(length(g),h21(floor(id*3.+.5)),h21(floor(id*3.+.5)+7.));}
vec3 square(vec2 p,float s){p/=s;vec2 i=floor(p),f=fract(p)-.5;return vec3(max(abs(f.x),abs(f.y)),h21(i),h21(i+7.));}
`
// what the sun does to water: a net of light, moving
const net = `
float net(vec2 p,float t){float c=0.;mat2 r=mat2(.8,.6,-.6,.8);vec2 q=p;for(int i=0;i<3;i++){q=r*q*1.31+vec2(t*.21,-t*.17);vec2 w=q+vec2(sin(q.y*1.7+t*.9),cos(q.x*1.9-t*.7))*.62;
 float a=abs(sin(w.x*1.5)*.5+sin(w.y*1.4+w.x*.6)*.5);c+=pow(1.-a,9.);}return c*.62;}`
const clock = { value: 0 }
// the light off the water on walls, pillars and roof: strongest just over it
const dance = `float up=p.y-(${WATER.toFixed(2)});vec2 dn=abs(n0.y)>.6?p.xz:vec2(p.x+p.z,p.y*1.25);float da=net(dn*1.7,time*.8)*exp(-abs(up-1.2)*.38)*step(0.,up);`

function tiled(color, { size = 0.052, kind = 'penny', plane = 'xz', vary = 0.12, joint = [0.55, 0.5, 0.42], light = 0.5, rough = 0.2 } = {}) {
  const at = plane === 'uv' ? 'q' : plane === 'xz' ? 'p.xz' : plane === 'xy' ? 'p.xy' : 'p.zy'
  const round = kind === 'penny'
  const edge = round ? '.40,.47' : '.455,.485'
  return skin({
    color, rough, fine: size * 0.35, uniforms: { time: clock },
    high: `uniform float time;${tiles}${net}float high(vec3 p,vec2 q){vec3 k=${kind}(${at},${size.toFixed(4)});return .0016*smoothstep(${edge.split(',').reverse().join()},k.x)+.0006*(k.y-.5)*(${at}).x*0.+.0002*vn(${at}*30.);}`,
    paint: `vec3 k=${kind}(${at},${size.toFixed(4)});float px=length(fwidth(${at}))/${size.toFixed(4)};float on=smoothstep(.47+min(px,.4),${round ? '.40' : '.455'}-min(px,.3)*.4,k.x);float far=smoothstep(.35,1.1,px);
 vec3 tile=c*(1.-${vary.toFixed(3)}*k.y)*mix(vec3(1.),vec3(1.,.95,.87),k.z*step(.7,k.z));vec3 gap=c*vec3(${glsl(joint)});
 c=mix(mix(gap,tile,on),mix(gap,tile,${round ? '.72' : '.88'}),far);r=mix(mix(.8,r+.1*k.z,on),r+.16,far);
 vec3 n0=facet(p);${dance}glow=c*vec3(1.,.95,.8)*da*${light.toFixed(3)};`,
  })
}

// ---- the water. The bottom is not drawn as a thing: each pixel follows its own ray down through the surface and works out
// what it meets there, tiles, pillars, steps, sunlight through the roof, so everything under water bends as it should.
function pool(p, rings) {
  const w = POOL[1] - POOL[0], d = POOL[3] - POOL[2]
  const shader = {
    name: 'Pool',
    uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, time: clock, ring: { value: rings }, sun: { value: SUN }, gain: { value: 1 } },
    vertexShader: 'uniform mat4 textureMatrix;varying vec4 q;varying vec3 w;void main(){q=textureMatrix*vec4(position,1.);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `uniform sampler2D tDiffuse;uniform float time,gain;uniform vec4 ring[${rings.length}];uniform vec3 sun;varying vec4 q;varying vec3 w;
float h21(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
${tiles}${net}
// slope of the surface: slow swell, small ripples, and every ring that has been set going (x, z, since when, how strong)
vec2 slope(vec2 p){vec2 g=vec2(0.);
 for(int i=0;i<7;i++){float a=float(i)*2.4+.6,f=1.3+float(i)*1.15;vec2 k=vec2(cos(a),sin(a))*f;g+=k*cos(dot(p,k)+time*sqrt(9.8*f)*.42+float(i)*1.7)*.0042/(1.+.42*float(i));}
 for(int i=0;i<${rings.length};i++){vec4 r=ring[i];if(r.w<=0.||r.z<0.)continue;vec2 o=p-r.xy;float l=length(o)+.0001,front=.62*r.z;
  float e=exp(-pow((l-front)/(.16+.17*r.z),2.))*exp(-r.z*.42)/(.55+l*.8);g+=o/l*cos((l-front)*(26.-min(r.z,4.)*3.2))*e*r.w;}
 return g;}
float inside(vec4 b,vec2 p){vec2 s=smoothstep(vec2(-.03),vec2(.05),vec2(min(p.x-b.x,b.y-p.x),min(p.y-b.z,b.w-p.y)));return s.x*s.y;}
void main(){
 vec2 g=slope(w.xz);float dist=length(cameraPosition-w);
 vec3 n=normalize(vec3(-g.x,1.,-g.y));vec3 v=normalize(w-cameraPosition);
 vec3 r=refract(v,n,.75);vec3 o=w;
 // the ways out of the box, the nearest wins
 float t=(${DEEP.toFixed(2)}-o.y)/r.y;vec3 N=vec3(0.,1.,0.);int hit=0;
 float tx=((r.x>0.?${POOL[1].toFixed(2)}:${POOL[0].toFixed(2)})-o.x)/r.x;if(tx<t){t=tx;N=vec3(-sign(r.x),0.,0.);hit=1;}
 float tz=((r.z>0.?${POOL[3].toFixed(2)}:${POOL[2].toFixed(2)})-o.z)/r.z;if(tz<t){t=tz;N=vec3(0.,0.,-sign(r.z));hit=1;}
 // the steps
 for(int i=0;i<4;i++){float y=-.36-.33*float(i),z=${(POOL[3] - 0.42).toFixed(2)}-.36*float(i);
  float a=(y-o.y)/r.y;vec3 at=o+r*a;if(a>0.&&a<t&&at.z>z&&at.x>${STEPS[0].toFixed(2)}&&at.x<${STEPS[1].toFixed(2)}){t=a;N=vec3(0.,1.,0.);hit=3;}
  float b=(z-o.z)/r.z;at=o+r*b;if(b>0.&&b<t&&at.y<y&&at.y>y-.33&&at.x>${STEPS[0].toFixed(2)}&&at.x<${STEPS[1].toFixed(2)}){t=b;N=vec3(0.,0.,-1.);hit=3;}}
 vec2 pil[${PILLARS.length}]=vec2[${PILLARS.length}](${PILLARS.map((v) => `vec2(${glsl(v)})`).join()});vec2 pc=vec2(0.);
 for(int i=0;i<${PILLARS.length};i++){vec2 e=o.xz-pil[i];float A=dot(r.xz,r.xz),B=dot(e,r.xz),C=dot(e,e)-${(R * R).toFixed(4)},D=B*B-A*C;if(D>0.){float s=(-B-sqrt(D))/A;if(s>0.&&s<t){t=s;vec3 at=o+r*s;N=vec3((at.xz-pil[i])/${R.toFixed(2)},0.).xzy;pc=pil[i];hit=2;}}}
 vec3 at=o+r*t;
 vec2 uv=abs(N.y)>.5?at.xz:hit==2?vec2(atan(N.x,N.z)*${R.toFixed(2)},at.y):abs(N.x)>.5?at.zy:at.xy;
 float s=hit==2||hit==3?.052:.1;vec3 k=hit==2||hit==3?penny(uv,s):square(uv,s);
 float px=length(fwidth(uv))/s;px=min(px,2.);float on=smoothstep(.485+min(px,.4),.44-min(px,.3)*.4,k.x);
 vec3 tile=hit==2?vec3(.80,.70,.54):hit==3?vec3(.86,.80,.68):mix(vec3(.30,.62,.60),vec3(.42,.74,.70),k.y);
 if(hit!=2&&hit!=3&&abs(N.y)>.5){float lane=step(abs(abs(at.x)-1.9),.1)*step(at.z,-3.4);tile=mix(tile,vec3(.05,.2,.27),lane);}
 vec3 c=mix(tile*.62,tile,mix(on,.85,smoothstep(.4,1.2,px)));
 // the sun: back up along its ray in the water, then out through the roof's lights
 vec3 up=normalize(vec3(sun.x*.75,sqrt(1.-.5625*(1.-sun.y*sun.y)),sun.z*.75));
 vec2 lid=at.xz+up.xz/up.y*(w.y-at.y);vec2 roof=lid+sun.xz/sun.y*(${ROOF.toFixed(2)}-w.y);
 float lit=0.;${SKY.map((b) => `lit+=inside(vec4(${glsl(b)}),roof);`).join('')}
 for(int i=0;i<${PILLARS.length};i++){vec2 e=lid-pil[i];vec2 f=normalize(sun.xz);float al=dot(e,f);float ac=length(e-f*al);if(al<0.)lit*=smoothstep(${(R - 0.04).toFixed(2)},${(R + 0.06).toFixed(2)},ac);}
 float deep=w.y-at.y;float ca=net(lid*1.75+g*2.2,time);
 float face=max(0.,dot(N,up));
 vec3 l=vec3(.47,.55,.52)*(.72+.28*N.y)+vec3(1.,.93,.78)*lit*face*(.55+2.5*ca*smoothstep(.0,.5,deep))+vec3(.5,.62,.56)*ca*.18;
 // dark where the pillars stand on the bottom
 if(hit==0)for(int i=0;i<${PILLARS.length};i++)l*=1.-.45*exp(-max(0.,length(at.xz-pil[i])-${R.toFixed(2)})*3.);
 c*=l;vec3 thick=exp(-vec3(.34,.055,.075)*t*1.15);c=c*thick+vec3(.05,.34,.33)*(1.-thick.r)*.62;
 vec3 m=texture2D(tDiffuse,q.xy/q.w+vec2(g.x,-g.y)*vec2(.55,1.1)*min(1.,3./dist)).rgb;
 float f=.02+.98*pow(1.-max(0.,dot(-v,n)),5.);
 vec3 hv=normalize(sun-v);vec2 lamp=w.xz+sun.xz/sun.y*(${ROOF.toFixed(2)}-w.y);float open=0.;${SKY.map((b) => `open+=inside(vec4(${glsl(b)}),lamp);`).join('')}
 float glint=pow(max(0.,dot(n,hv)),1400.)*26.*open;
 gl_FragColor=vec4((mix(c*1.15,m,f)+vec3(1.,.94,.8)*glint)*gain,1.);}`,
  }
  const water = put(p, new Reflector(new T.PlaneGeometry(w, d), { shader, textureWidth: 1600, textureHeight: 900, clipBias: 0.002 }), 0, WATER, (POOL[2] + POOL[3]) / 2)
  water.rotation.x = -PI / 2
  water.material.uniforms.ring.value = rings
  water.material.uniforms.time = clock
  return water
}

// ---- the room
function shaft(p, [x0, x1, z0, z1]) {
  // sunlight standing in the air under one of the roof's lights: a few sheets, soft at every edge
  const m = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { time: clock },
    vertexShader: 'varying vec2 q;varying vec3 w;void main(){q=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `varying vec2 q;varying vec3 w;uniform float time;void main(){float e=smoothstep(0.,.18,q.x)*smoothstep(1.,.82,q.x);float s=.75+.25*sin(w.x*3.+w.z*2.1+time*.25);
   float near=smoothstep(.6,3.,distance(cameraPosition,w));gl_FragColor=vec4(vec3(1.,.93,.76)*.019*e*s*near*mix(.35,1.,q.y),1.);}`,
  })
  const drop = (ROOF - WATER) / SUN.y
  for (let i = 0; i < 9; i++) {
    const k = (i + 0.5) / 9, a = i % 2
    const from = a ? [V(mix(x0, x1, k), ROOF, z0), V(mix(x0, x1, k), ROOF, z1)] : [V(x0, ROOF, mix(z0, z1, k)), V(x1, ROOF, mix(z0, z1, k))]
    const to = from.map((v) => v.clone().addScaledVector(SUN, -drop))
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute([...from[0].toArray(), ...from[1].toArray(), ...to[0].toArray(), ...to[1].toArray()], 3))
    g.setAttribute('uv', new T.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2))
    g.setIndex([0, 1, 2, 2, 1, 3])
    const o = put(p, new T.Mesh(g, m))
    o.userData.unshaded = true
    o.renderOrder = 5
  }
}
// a wall in the xy plane with arched ways through, `n` of them, as one extruded piece
function arcade(p, m, width, height, holes, thick) {
  const s = new T.Shape([[-width / 2, 0], [width / 2, 0], [width / 2, height], [-width / 2, height]].map((v) => new T.Vector2(...v)))
  for (const [x, r, top, sill] of holes) {
    const h = new T.Path()
    h.moveTo(x - r, sill)
    h.lineTo(x - r, top)
    h.absarc(x, top, r, PI, 0, true)
    h.lineTo(x + r, sill)
    s.holes.push(h)
  }
  return form(p, new T.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 48 }), m)
}

export function goggles(p) {
  const g = node(p)
  const rubber = finish(0x14202c, 0.55), pane = new T.MeshPhysicalMaterial({ color: 0x2f7fa0, roughness: 0.05, transparent: true, opacity: 0.62, envMapIntensity: 2 })
  for (const s of [-1, 1]) {
    const cup = form(g, new T.TorusGeometry(0.026, 0.0062, 16, 48), rubber, s * 0.036, 0.012, 0)
    cup.scale.set(1.18, 0.86, 1.5)
    cup.rotation.x = -0.9
    const glass = form(g, new T.SphereGeometry(0.026, 32, 16, 0, tau, 0, PI / 2), pane, s * 0.036, 0.014, 0)
    glass.scale.set(1.18, 0.35, 0.95)
    glass.rotation.x = 0.65
    tube(g, rubber, 0.0032, [s * 0.066, 0.01, 0], [s * 0.1, 0.004, -0.03], [s * 0.09, 0.003, -0.085], [s * 0.03, 0.003, -0.1], [0, 0.003, -0.098])
  }
  tube(g, rubber, 0.004, [-0.01, 0.013, 0.002], [0, 0.017, 0.004], [0.01, 0.013, 0.002])
  return g
}

export function pelarsalen() {
  const set = stage(0xe9e2cf, 0.004)
  const { world: p } = set
  Object.assign(set, { middle: V(1.5, 1.6, -5.5), ambient: 0.8, exposure: 0.95, bloom: 0.16, corners: 1, bounces: 3 })
  const cream = 0xe6d6b6, pale = 0xefe5cf
  const deck = tiled(cream, { light: 0.12 })
  const [x0, x1, z0, z1] = ROOM, [a0, a1, b0, b1] = POOL
  const flat = (m, u0, u1, v0, v1, y, hole = []) => {
    const s = new T.Shape([[u0, -v0], [u1, -v0], [u1, -v1], [u0, -v1]].map((v) => new T.Vector2(...v)))
    for (const [h0, h1, k0, k1] of hole) s.holes.push(new T.Path([[h0, -k0], [h1, -k0], [h1, -k1], [h0, -k1]].map((v) => new T.Vector2(...v))))
    return form(p, new T.ShapeGeometry(s).rotateX(-PI / 2), m, 0, y, 0)
  }
  deck.side = T.DoubleSide
  flat(deck, x0, x1, z0, z1, 0, [POOL])
  // the edge: a rounded kerb of the same small tiles, with a darker line under it at the water
  const kerb = tiled(0xf3ead6, { plane: 'uv', light: 0.35 })
  const curb = (x, z, l, turn) => {
    const g = new T.CylinderGeometry(0.15, 0.15, l, 40, 1, true, 0, PI).rotateZ(PI / 2).scale(1, 0.34, 1)
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * l, uv.getX(i) * 0.36)
    g.computeVertexNormals()
    form(p, g, kerb, x, 0, z).rotation.y = turn
  }
  curb(0, b1 + 0.13, a1 - a0 + 0.5, 0)
  curb(0, b0 - 0.13, a1 - a0 + 0.5, 0)
  curb(a0 - 0.13, (b0 + b1) / 2, b1 - b0, PI / 2)
  curb(a1 + 0.13, (b0 + b1) / 2, b1 - b0, PI / 2)
  const rimTile = tiled(0x6fb3ab, { kind: 'square', size: 0.05, plane: 'uv', light: 0.4 })
  const lip = (x, z, l, turn) => {
    const g = new T.PlaneGeometry(l, 0.34)
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * l, uv.getY(i) * 0.34)
    rimTile.side = T.DoubleSide
    form(p, g, rimTile, x, -0.16, z).rotation.y = turn
  }
  lip(0, b1, a1 - a0, 0)
  lip(0, b0, a1 - a0, 0)
  lip(a0, (b0 + b1) / 2, b1 - b0, PI / 2)
  lip(a1, (b0 + b1) / 2, b1 - b0, PI / 2)

  // roof and its lights, each in a deep reveal
  const plaster = skin({ color: 0xf6eedd, rough: 0.9, uniforms: { time: clock }, high: `uniform float time;${net}float high(vec3 p,vec2 q){return .0012*fb(p*9.);}`, paint: `c*=.94+.1*fb(p*1.7);vec3 n0=facet(p);${dance}glow=c*vec3(1.,.95,.8)*da*.5;` })
  plaster.side = T.DoubleSide
  flat(plaster, x0, x1, z0, z1, ROOF, SKY)
  flat(plaster, x0 - 1, x1 + 1, z0 - 1, z1 + 1, ROOF + 0.55, SKY.map(([a, b, c, d]) => [a - 0.02, b + 0.02, c - 0.02, d + 0.02]))
  const day = new T.MeshBasicMaterial({ color: new T.Color(0.62, 0.8, 1.05).multiplyScalar(3.6) })
  for (const [a, b, c, d] of SKY) {
    for (const [x, z, w, l] of [[a, (c + d) / 2, 0.04, d - c], [b, (c + d) / 2, 0.04, d - c], [(a + b) / 2, c, b - a, 0.04], [(a + b) / 2, d, b - a, 0.04]]) slab(p, plaster, x, ROOF + 0.28, z, w, 0.56, l)
    const n = Math.round((d - c) / 1.05)
    for (let i = 1; i < n; i++) slab(p, finish(0xf4f0e6, 0.5), (a + b) / 2, ROOF + 0.5, c + ((d - c) * i) / n, b - a, 0.09, 0.05)
    const sky = form(p, new T.PlaneGeometry(b - a, d - c).rotateX(PI / 2), day, (a + b) / 2, ROOF + 0.9, (c + d) / 2)
    sky.castShadow = false
  }
  // walls: an arcade down each long side with light behind it, arches at the far end and one more room beyond
  const wall = tiled(pale, { kind: 'square', size: 0.1, plane: 'xy', vary: 0.07, joint: [0.66, 0.6, 0.5], light: 0.3 })
  const side = tiled(pale, { kind: 'square', size: 0.1, plane: 'zy', vary: 0.07, joint: [0.66, 0.6, 0.5], light: 0.4 })
  arcade(p, wall, x1 - x0, ROOF, [[-6.6, 1.15, 2.1, 0.001], [-2.2, 1.15, 2.1, 0.001], [2.2, 1.15, 2.1, 0.001], [6.6, 1.15, 2.1, 0.001]], 0.7).position.set(0, 0, z0)
  for (const s of [-1, 1]) {
    const w = arcade(p, side, z1 - z0, ROOF, range(6, (i) => [-12 + i * 4.9, 1.05, 2.0, s < 0 ? 0.75 : 0.001]), 0.6)
    w.rotation.y = (-s * PI) / 2
    w.position.set(s * x1, 0, (z0 + z1) / 2)
  }
  slab(p, plaster, 0, ROOF / 2, z1 + 0.1, x1 - x0, ROOF, 0.2)
  // outside the west arches the morning; the rooms behind the others, warm and pale
  const west = form(p, new T.PlaneGeometry(40, 9), new T.MeshBasicMaterial({ color: new T.Color(1.0, 0.97, 0.88).multiplyScalar(2.3) }), x0 - 2.6, 2.5, -10)
  west.rotation.y = PI / 2
  west.castShadow = false
  const beyond = tiled(0xf0dcb4, { light: 0.05 })
  slab(p, beyond, 0, -0.06, z0 - 4, 30, 0.1, 8)
  slab(p, plaster, 0, ROOF / 2, z0 - 7, 30, ROOF, 0.1)
  slab(p, plaster, 0, ROOF, z0 - 4, 30, 0.1, 8)
  slab(p, beyond, x1 + 3, -0.06, -10, 6, 0.1, 32)
  slab(p, plaster, x1 + 5, ROOF / 2, -10, 0.1, ROOF, 32)
  slab(p, plaster, x1 + 3, ROOF, -10, 6, 0.1, 32)
  for (const [x, z, k] of [[-6.6, z0 - 3.4, 26], [0, z0 - 3.4, 26], [6.6, z0 - 3.4, 26], [x1 + 2.6, -4, 18], [x1 + 2.6, -14, 18]]) light(p, 0xffdca0, k, x, 3.4, z)

  // the pillars: small round tiles all the way up, a roll at the head
  const mosaic = tiled(0xe9d9b8, { plane: 'uv', light: 0.6 })
  for (const [x, z] of PILLARS) {
    const profile = [[R, DEEP], [R, 3.7]]
    for (let i = 1; i <= 10; i++) profile.push([R + 0.42 * (1 - cos((i / 10) * (PI / 2))), 3.7 + 0.9 * sin((i / 10) * (PI / 2))])
    const g = new T.LatheGeometry(profile.map((v) => new T.Vector2(...v)), 96)
    const uv = g.attributes.uv, at = g.attributes.position
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * tau * R, at.getY(i))
    form(p, g, mosaic, x, 0, z)
  }
  // a rail down the steps
  const chrome = finish(0xe8eaea, 0.12, 1)
  for (const x of [STEPS[0] - 0.05, STEPS[1] + 0.05]) {
    tube(p, chrome, 0.021, [x, 0, b1 + 0.75], [x, 0.55, b1 + 0.75], [x, 0.82, b1 + 0.62], [x, 0.87, b1 + 0.3], [x, 0.74, b1 - 0.1], [x, 0.3, b1 - 0.75], [x, -0.1, b1 - 1.32], [x, -0.5, b1 - 1.4])
    lathe(p, chrome, x, 0, b1 + 0.75, [[0.0, 0.012], [0.05, 0.01], [0.055, 0]], 32)
  }
  // plants in big pots by the arches
  const leaf = surface(6, 14, (u, v) => {
    const w = 0.055 * sin(PI * Math.min(1, v * 0.96 + 0.03)) ** 0.7, s = (u - 0.5) * 2
    return [s * w, v * 0.62 - 0.32 * v * v * v, 0.42 * v * v + 0.02 * Math.abs(s)]
  })
  const green = finish(0xffffff, 0.42, 0, { side: T.DoubleSide }), rand = rng(3)
  for (const [x, z, s] of [[-9.2, 2.2, 1.5], [9.1, -2.6, 1.7], [-9.3, -23.4, 1.6], [9.2, -23.3, 1.6], [0, -24.0, 1.3]]) {
    lathe(p, finish(0xdac6a2, 0.6), x, 0, z, [[0, 0.02], [0.2, 0], [0.24, 0.03], [0.31, 0.4], [0.33, 0.52], [0.3, 0.52], [0.28, 0.46], [0, 0.45]])
    instances(p, leaf, green, 46, (o) => {
      o.position.set(x + (rand() - 0.5) * 0.2, 0.45, z + (rand() - 0.5) * 0.2)
      o.rotation.set(-0.25 + rand() * 0.75, rand() * tau, 0, 'YXZ')
      o.scale.set(s * (1 + rand()), s * (1.1 + rand()), s)
      return new T.Color().setHSL(0.28 + 0.05 * rand(), 0.42, 0.13 + 0.1 * rand())
    })
  }

  // on the edge: a folded towel, goggles, a key on its band, the glass
  const things = node(p, -1.95, 0, -0.55)
  const terry = (c, stripe) => skin({ color: c, rough: 1, own: true, fine: 0.0025, high: 'float high(vec3 p,vec2 q){return .0035*vn(p*420.)+.004*fb(p*24.);}', paint: `${stripe}c*=.72+.42*vn(p*420.);` })
  const fold = terry(0xe8a13c, 'c=mix(c,vec3(.86,.82,.74),step(.16,abs(p.x))*step(abs(p.x),.205));')
  for (let i = 0; i < 3; i++) {
    const g = surface(40, 48, (u, v) => {
      const a = v * tau, h = 0.021
      const z = 0.17 * Math.sign(cos(a)) * Math.abs(cos(a)) ** 0.28, y = h * Math.sign(sin(a)) * Math.abs(sin(a)) ** 0.55
      return [(u - 0.5) * 0.58, y + h + 0.004 * sin(u * 9 + i) * (y > 0 ? 1 : 0), z + 0.004 * sin(u * 14 + i * 2)]
    })
    const o = form(things, g, fold, 0.004 * i, 0.044 * i, 0.003 * i)
    o.material.side = T.DoubleSide
    for (const s of [-1, 1]) slab(things, fold, s * 0.283 + 0.004 * i, 0.021 + 0.044 * i, 0, 0.012, 0.03, 0.32, 0.005)
  }
  const pair = goggles(things)
  pair.position.set(0.05, 0.142, 0.03)
  pair.rotation.y = 0.35
  glassOfWater(p, -2.13, 0, -0.17)

  // the footprints: thin water, darkening the tiles and shining. They dry a little from the edges in.
  const foot = bitmap(256, 512, (g) => {
    g.fillStyle = '#000'
    g.fillRect(0, 0, 256, 512)
    g.filter = 'blur(5px)'
    g.fillStyle = '#fff'
    const blob = (x, y, a, b, r = 0) => (g.beginPath(), g.ellipse(x, y, a, b, r, 0, tau), g.fill())
    blob(128, 408, 56, 66)
    blob(150, 295, 40, 100, 0.05)
    blob(122, 180, 76, 66, -0.25)
    blob(80, 86, 24, 30)
    blob(121, 74, 15, 20)
    blob(152, 82, 13, 18)
    blob(178, 98, 12, 16)
    blob(200, 120, 10, 14)
  })
  const prints = FEET.slice(0, -1).map(({ t, x, z, a, left }) => {
    const m = new T.MeshStandardMaterial({ color: 0x4a3820, roughness: 0.04, metalness: 0, transparent: true, opacity: 0, alphaMap: foot, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, envMapIntensity: 0.7 })
    const o = form(p, new T.PlaneGeometry(0.16 * (left ? -1 : 1), 0.31).rotateX(-PI / 2), m, x, 0.0022, z)
    m.side = T.DoubleSide
    o.rotation.y = a + PI
    o.castShadow = false
    return (s) => (m.opacity = 0.85 * E(s, t, t + 0.12) * (1 - 0.35 * E(s, t + 3, t + 9)))
  })

  // light: the sun through the roof, and what comes in from the west
  const key = sun(p, 0xffedcb, 9.5, V(-1, 0, -9).addScaledVector(SUN, 40).toArray(), [-1, 0, -9], 15, { size: 4096, soft: 2, far: 70 })
  key.shadow.normalBias = 0.03
  put(p, new T.HemisphereLight(0xe6d8bc, 0xf2f0dc, 0.42))
  for (const b of SKY) shaft(p, b)

  const wake = range(26, (i) => {
    const s = IN + i * 0.32 - 0.6
    return { s, at: i < 2 ? [0.1, -1.55 - 0.3 * i] : swim(s - IN), k: i < 3 ? 1 : 0.62 }
  })
  const rings = wake.map(({ at, k }) => new T.Vector4(at[0], at[1], -1, k))
  pool(p, rings)

  const eye = rail([-3.05, 0.17, 0.3], [-2.2, 0.42, 0.75], [-0.75, 0.8, 1.3], [-0.55, 1.05, 1.3], [-0.1, 1.1, 0.4], [0.1, 0.9, -0.9])
  const aim = rail([-1.5, 0.09, -0.2], [0.2, 0.04, 0.35], [1.25, -0.1, 0.55], [0.35, -0.15, -1.1], [-0.5, 0.1, -6.2], [-0.8, 0.55, -11])
  set.pose = (cam, u, s) => {
    clock.value = s + 20
    for (const f of prints) f(s)
    wake.forEach(({ s: from }, i) => (rings[i].z = s - from))
    const k = mix(u, E(u), 0.55), at = aim(k), from = eye(k)
    look(cam, from, at, mix(40, 50, E(u, 0.3, 0.9)), { sharp: mix(1.0, 7, E(u, 0.1, 0.4)), aperture: mix(0.0045, 0.0006, E(u, 0.1, 0.5)) })
    hand(cam, s)
  }
  return set
}

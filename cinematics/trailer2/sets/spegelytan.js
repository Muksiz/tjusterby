// Under the water in Kupolen, on one's back: the round light in the roof, broken by the surface, and somebody's goggles on
// their way down. Then up, turning over, and it is another room, where it is night.
import { T, V, PI, sin, cos, rng, instances, E, mix, light } from '../../trailer/art/workshop.js'
import { stage, look, hand, node, glassOfWater } from '../art/stage.js'
import { traced } from '../art/rays.js'
import { goggles } from './pelarsalen.js'

export const UP = 4.5

export function spegelytan() {
  const set = stage(0x1b7f86, 0)
  const { scene, world: p } = set
  Object.assign(set, { middle: V(0, -1, 0), exposure: 0.95, bloom: 0.25, corners: 0, bounces: 1, live: true })
  const U = { time: { value: 0 }, night: { value: 0 }, splash: { value: 0 }, fall: { value: new T.Vector3() } }
  traced(scene, U, `
uniform float time,night,splash;uniform vec3 fall;
#define R 6.
#define W 9.
#define DEEP -2.7
// a dome over a round pool: ribs, a row of arched windows, the round light at the top
vec3 dome(vec3 at){vec3 d=normalize(at);float e=asin(clamp(d.y,0.,1.)),a=atan(d.x,d.z);float s=a*16./6.28318;float n=floor(s);s=fract(s)-.5;
 vec3 tile=mix(vec3(.93,.80,.58),vec3(.86,.70,.47),vn(vec2(a*6.,e*9.)));vec2 q=square(vec2(a*W*max(.2,cos(e)),e*W),.24,length(fwidth(e))*W*.5);tile*=.72+.28*q.x;tile*=.9+.2*q.y;
 float rib=smoothstep(.09,.05,abs(abs(s)-.5)*max(.25,cos(e)))*step(.1,e);tile*=1.-.3*rib;
 vec3 day=tile*(.30+.3*e),dark=tile*vec3(.016,.026,.075)*(.8+.6*e);
 float w=smoothstep(.27,.24,abs(s))*smoothstep(.12,.13,e)*smoothstep(.0,.015,.40-e-.5*max(0.,abs(s)-.02)*abs(s)*3.4);
 day=mix(day,vec3(1.7,1.5,1.1),w);dark=mix(dark,vec3(.02,.05,.2)*(1.4-e*2.),w);
 // the moon has parked in one of them
 if(n==-8.){float m=length(vec2(s*.36+.012,e-.265));dark+=w*(vec3(1.15,1.12,1.)*smoothstep(.064,.06,m)*(.6+.6*fb(vec2(s*30.,e*80.)))+vec3(.25,.33,.6)*exp(-m*14.));}
 // by night a lamp hangs in every other window
 dark+=vec3(5.5,2.4,.7)*smoothstep(.022,.012,length(vec2(s*.39,e-.27)))*step(.5,fract(n*.5+.75))+vec3(.5,.19,.05)*exp(-length(vec2(s*.39,e-.27))*17.)*step(.5,fract(n*.5+.75));
 float hole=smoothstep(1.262,1.27,e),edge=smoothstep(1.2,1.215,e)*(1.-hole);day=mix(day,vec3(.55,.42,.26),edge);dark=mix(dark,vec3(.02,.03,.07),edge);
 vec2 m=d.xz-vec2(.03,-.06);float moon=smoothstep(.115,.108,length(m));vec3 sky=vec3(.015,.03,.1)+vec3(1.4)*step(.9965,h21(floor(d.xz*190.)));
 sky=mix(sky,vec3(3.4,3.2,2.7)*(.65+.5*fb(m*24.)),moon)+vec3(.3,.34,.5)*exp(-length(m)*9.);
 day=mix(day,vec3(3.6,4.4,5.),hole);dark=mix(dark,sky,hole);
 // off the water, dancing
 float da=net(at.xz*.5+at.y,time*.8)*exp(-e*1.6);day+=vec3(1.,.95,.75)*da*.22;dark+=vec3(.12,.25,.6)*da*.05;
 return mix(day,dark,night);}
vec3 deck(vec3 at,float px){vec2 q=square(at.xz,.14,px);vec3 c=vec3(.86,.75,.56)*(.65+.35*q.x)*(.9+.2*q.y);return c*mix(vec3(.85,.8,.7),vec3(.07,.075,.14),night);}
vec3 over(vec3 o,vec3 d){float b=dot(o,d),t=-b+sqrt(max(0.,b*b-dot(o,o)+W*W));return dome(o+d*t);}
// tiles under water: the floor with its star, the wall with its dark line, sunlight or lamplight in nets
vec3 bed(vec3 o,vec3 d,out float t){float f=d.y<0.?(DEEP-o.y)/d.y:1e9,s=leave(o.xz,d.xz,R);t=min(f,s);vec3 at=o+d*t;float px=t*.0016;vec3 c;vec2 q;float a=atan(at.x,at.z);
 if(f<s){q=square(at.xz,.1,px);c=mix(vec3(.32,.66,.64),vec3(.45,.78,.74),q.y);float r=length(at.xz),k=cos(a*8.);float star=smoothstep(.03,-.03,r-1.6-1.*k);c=mix(c,vec3(.93,.75,.4),star*.85);c=mix(c,vec3(.05,.22,.3),smoothstep(.06,.03,abs(r-3.4)));}
 else{q=square(vec2(a*R,at.y),.1,px);c=mix(vec3(.4,.72,.7),vec3(.55,.83,.78),q.y);c=mix(c,vec3(.05,.22,.3),step(abs(at.y+.28),.05));}
 c*=.6+.4*q.x;float deep=-at.y;float ca=net(at.xz*1.3+at.y,time);
 float spot=smoothstep(3.2,1.4,length(at.xz-vec2(.7,-.4)));
 vec3 day=vec3(.16,.22,.21)+vec3(1.,.93,.75)*(.14+1.5*spot)*(.35+2.2*ca),dark=vec3(.03,.06,.12)+vec3(.35,.5,.8)*(.05+.35*spot)*(.3+2.2*ca)+vec3(.5,.24,.08)*.14*(.4+ca);
 return c*mix(day,dark,night);}
vec3 haze(vec3 c,float t){vec3 k=exp(-vec3(.42,.075,.075)*t);return c*k+mix(vec3(.012,.27,.31),vec3(.004,.03,.075),night)*(1.-k.r)*.75;}
vec2 slope(vec2 p){vec2 g=swell(p,time)*mix(2.6,1.5,night);vec2 o=p-fall.xy;float l=length(o)+1e-3,f=.6*fall.z;if(fall.z>0.)g+=o/l*cos((l-f)*22.)*exp(-pow((l-f)/(.2+.2*fall.z),2.))*exp(-fall.z*.4)*.22/(.5+l);return g;}
vec3 trace(vec3 o,vec3 d){vec3 c;
 if(o.y<0.){float u=d.y>0.?-o.y/d.y:1e9;float t;vec3 b=bed(o,d,t);
  if(u<t){vec3 at=o+d*u;vec2 g=slope(at.xz);vec3 n=normalize(vec3(g.x,-1.,g.y));vec3 e=refract(d,n,1.33);vec3 r=reflect(d,n);r.y=-abs(r.y)-.001;float t2;vec3 m=haze(bed(at,r,t2),0.);m=haze(m,t2);
   if(dot(e,e)>.01){float f=clamp(pow(1.-max(0.,dot(e,-n)),5.),0.,1.);c=mix(over(at,normalize(vec3(e.x,max(e.y,.01),e.z)))*1.15,m,f);}else c=m;
   c=haze(c,u);}
  else c=haze(b,t);
  // light standing in the water under the round window
  float k=0.;for(int i=0;i<10;i++){float s=(float(i)+h21(gl_FragCoord.xy+float(i)*7.))*.42;if(s>min(u,t))break;vec3 at=o+d*s;vec2 q=at.xz-vec2(.7,-.4)*(-at.y/2.7);k+=smoothstep(2.2,.6,length(q))*pow(vn(q*2.6+vec2(time*.25,0.)),2.2);}
  c+=mix(vec3(.75,.95,.85),vec3(.10,.17,.3),night)*k*.03;
 }else{float w=d.y<0.?-o.y/d.y:1e9;vec3 at=o+d*w;
  if(w<1e8&&length(at.xz)<R){vec2 g=slope(at.xz);vec3 n=normalize(vec3(-g.x,1.,-g.y)),r=reflect(d,n);r.y=abs(r.y);float t;vec3 b=bed(at,refract(d,n,.75),t);b=haze(b,t);c=mix(b,over(at,r),fresnel(dot(-d,n)));}
  else if(w<1e8&&length(at.xz)<W)c=deck(at,w*.0016);
  else c=over(o,d);}
 // going through: froth and light
 vec2 q=gl_FragCoord.xy*.012;float fr=smoothstep(1.1-splash,1.3-splash,fb(q+vec2(0.,-time*2.))+.45*fb(q*3.7+vec2(3.,-time*5.)));return mix(c,mix(vec3(.55,.95,1.),vec3(.2,.35,.6),night),fr*.8*splash);}`)

  // what sinks, and what rises
  const g = node(p, 0, 0, 0)
  goggles(g).scale.setScalar(2.6)
  const rand = rng(5), each = Array.from({ length: 90 }, () => [rand(), rand(), rand(), rand()])
  const air = instances(p, new T.SphereGeometry(1, 20, 14), new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, transparent: true, opacity: 0.35, envMapIntensity: 2.2, depthWrite: false }), each.length, () => {})
  air.frustumCulled = air.castShadow = false
  const lamp = light(p, 0xe8fff4, 6, 0.4, -0.2, 0.3), glass = node(p, 0.12, 0, -6.2)
  glassOfWater(glass, 0, 0, 0, 1.6)
  const o = new T.Object3D()
  set.pose = (cam, u, s) => {
    const out = s > UP
    U.time.value = s + 30
    U.night.value = out ? 1 : 0
    U.splash.value = Math.exp(-(((s - UP) / 0.16) ** 2))
    U.fall.value.set(0.15, -0.35, s + 0.35)
    glass.visible = out
    const k = Math.min(1, s / UP)
    g.visible = !out
    g.position.set(0.2 + 0.1 * sin(s * 1.6), -0.7 - 0.4 * s, 0.32 + 0.08 * cos(s * 1.2))
    g.rotation.set(0.9 + 0.5 * sin(s * 1.3), s * 0.7, 0.5 * sin(s * 1.7 + 1))
    lamp.intensity = out ? 0 : 7
    each.forEach(([a, b, c, d], i) => {
      const young = i < 60, t = young ? s * (0.5 + 0.3 * d) + a * 3 : s, y = -2.7 + ((t * 0.9) % 2.65)
      o.position.set((young ? (b - 0.5) * 2.6 : 0.2 + (b - 0.5) * 0.12) + 0.06 * sin(t * 5 + a * 9), young ? y : g.position.y + 0.05 + ((s * 0.5 + a) % 0.8), (young ? (c - 0.5) * 2.6 : 0.32 + (c - 0.5) * 0.12) + 0.06 * cos(t * 4 + b * 9))
      o.scale.setScalar(out || o.position.y > -0.02 ? 0 : (0.004 + 0.02 * d * d) * (young ? 1 : 0.5))
      o.scale.y *= 0.75
      o.updateMatrix()
      air.setMatrixAt(i, o.matrix)
    })
    air.instanceMatrix.needsUpdate = true
    // on one's back, then over
    const up = E(k, 0.45, 1), v = Math.max(0, s - UP)
    const eye = [0.35, out ? 0.05 + 0.32 * E(v, 0, 0.7) + 0.02 * sin(v * 4) : mix(-2.25, -0.04, up), out ? -2.9 : mix(0.75, 1.1, up)]
    const tip = out ? 0.1 * Math.exp(-v * 2.4) + 0.1 + 0.05 * E(v, 0, 2.5) : mix(1.33, 0.55, E(k, 0.7, 1))
    look(cam, eye, [eye[0] - 0.1 * cos(tip), eye[1] + sin(tip), eye[2] - cos(tip)], mix(62, 52, u), { roll: out ? 0.22 * Math.exp(-v * 2) : PI * E(k, 0.35, 1.02) * 0.9 })
    hand(cam, s, 1.5)
  }
  return set
}

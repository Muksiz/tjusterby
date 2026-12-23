// The opening: the water in the glass, from so near that it is a lake. Far down a pump beats. Every beat sends rings over the
// water, and every beat the glass stands somewhere else: what is behind it shows upside down in the water.
import { stage, look, hand } from '../art/stage.js'
import { E, mix } from '../../trailer/art/workshop.js'
import { traced } from '../art/rays.js'

export const BEATS = [0.45, 1.65, 2.85, 4.05, 5.25]

export function glaset() {
  const set = stage(0, 0)
  Object.assign(set, { exposure: 1.05, bloom: 0.28, corners: 0, bounces: 1 })
  const U = { time: { value: 0 }, place: { value: 0 }, since: { value: 9 } }
  traced(set.scene, U, `
uniform float time,since;uniform int place;
#define L 2.55
#define TOP 3.05
float disc(vec2 p,vec2 c,float r,float s){return smoothstep(r+s,r-s,length((p-c)));}
float bar(float x,float a,float b,float s){return smoothstep(a-s,a+s,x)*smoothstep(b+s,b-s,x);}
// the four places, far out of focus: direction to light
vec3 around(vec3 d){float a=atan(d.x,-d.z),e=asin(clamp(d.y,-1.,1.))+.17;vec2 p=vec2(a,e);vec3 c;
 if(place==0||place==4){
  c=mix(vec3(.035,.022,.02),vec3(.004,.008,.02),smoothstep(-.1,.5,e));
  float trees=.1+.12*vn(vec2(a*7.,1.))+.05*vn(vec2(a*21.,4.));c=mix(vec3(.002,.004,.004),c,smoothstep(trees-.03,trees+.05,e));
  float k=place==4?.55:1.;float w=1.+.12*sin(time*9.)+.08*sin(time*23.);
  c+=k*w*(vec3(9.,3.1,.6)*disc(p,vec2(-.34,.27),.055,.05)+vec3(2.,.5,.1)*disc(p,vec2(-.34,.3),.0,.42));
  if(place==0)c+=w*(vec3(7.,2.3,.45)*disc(p,vec2(.47,.21),.04,.045)+vec3(1.5,.4,.08)*disc(p,vec2(.47,.24),.0,.36));
  for(int i=0;i<26;i++){float f=float(i);vec2 at=vec2((h11(f+1.)-.5)*2.6,.03+.17*h11(f+9.));c+=k*disc(p,at,.013+.012*h11(f+4.),.006)*mix(vec3(1.5,.75,.25),vec3(.7,1.,1.1),step(.75,h11(f+17.)));}
  c+=vec3(.12,.035,.01)*smoothstep(.0,-.5,e);
 }else if(place==1){
  c=mix(vec3(.42,.35,.24),vec3(.6,.52,.38),smoothstep(-.1,.6,e));float s=fract(a*1.6+.5)-.5;
  c=mix(c,vec3(1.5,1.36,1.08),bar(s,-.24,.24,.05)*bar(e,.02,.34,.05));c=mix(c,vec3(.5,.4,.26),bar(s,.36,.42,.05)*bar(e,-.1,.6,.05));
  c=mix(c,vec3(.05,.55,.55)*(.75+.6*vn(vec2(a*9.+time,e*30.))),smoothstep(-.02,-.08,e));
 }else if(place==2){
  c=mix(vec3(.2,.075,.025),vec3(.32,.13,.05),.5+.5*sin(e*46.));vec2 w=p-vec2(-.18,.17);
  float win=bar(w.x,-.33,.33,.02)*bar(w.y,-.2,.2,.02);vec3 sky=mix(vec3(1.1,.42,.16),vec3(.16,.2,.5),smoothstep(-.16,.2,w.y));
  sky=mix(vec3(.03,.03,.05),sky,smoothstep(-.12,-.1,w.y));sky+=vec3(6.,2.,.4)*disc(w,vec2(.13,.03),.02,.02);
  sky*=1.-bar(w.x,-.018,.018,.012);c=mix(c,sky,win);c+=vec3(3.6,1.9,.75)*disc(p,vec2(.62,.16),.1,.05)+vec3(.8,.35,.1)*disc(p,vec2(.62,.14),0.,.6);
  c=mix(c,vec3(.12,.045,.018),smoothstep(-.03,-.09,e));
 }else{
  c=mix(vec3(.1,.1,.092),vec3(.025,.028,.03),smoothstep(-.1,.4,e));float s=a*4.;float n=floor(s);s=fract(s)-.5;float h=.3+.07*h11(n);
  c+=vec3(.5,.42,.3)*smoothstep(h,-.05,e)*smoothstep(.02+(h-e)*.55,.0,abs(s)*.25)*step(e,h);c+=vec3(6.,4.6,3.)*disc(vec2(s*.25,e),vec2(0.,h),.014,.01);
  c=mix(c,vec3(.75,.02,.015),bar(a,-.36,-.16,.03)*bar(e,-.06,.2,.03));c=mix(c,vec3(.15,.145,.13)+.2*fb(p*16.),smoothstep(-.02,-.09,e));
 }
 return c;}
// the water: still, then shaken. The rings stand, as they do in a glass on a table that trembles
vec2 slope(vec2 p){float r=length(p)+1e-4;float k=.17*exp(-since*2.7)*smoothstep(0.,.05,since)+.004;
 float ring=sin(r*30.-since*13.)*.6+sin(r*47.)*cos(since*58.)*.4;float star=.35*sin(atan(p.y,p.x)*14.)*sin(r*26.)*cos(since*31.);
 vec2 g=p/r*k*(ring+star*smoothstep(.2,.7,r));return g-p/r*.9*smoothstep(.86,.97,r)*smoothstep(.86,.97,r);}
vec3 thick(float t){return exp(-vec3(.16,.045,.04)*t);}
// under the water: on through the side, or thrown back by it
vec3 below(vec3 o,vec3 d){vec3 dim=vec3(1.);for(int i=0;i<4;i++){float s=leave(o.xz,d.xz,.985),b=d.y<0.?(.18-o.y)/d.y:1e9,u=d.y>0.?(L-o.y)/d.y:1e9;float t=min(s,min(b,u));o+=d*t;dim*=thick(t);
  vec3 n;if(t==b){vec3 c=around(normalize(vec3(d.x,-d.y*.6+.1*sin(o.x*9.),d.z)))*.5;return dim*(c+vec3(.01));}
  if(t==s)n=-vec3(o.xz/.985,0.).xzy;else{vec2 g=slope(o.xz);n=normalize(vec3(g.x,-1.,g.y));}
  vec3 e=refract(d,n,1.33);if(dot(e,e)>.01){float f=fresnel(dot(-d,n));return dim*(1.-f)*around(e);}
  d=reflect(d,n);o+=d*.001;}
 return dim*around(d)*.6;}
vec3 shell(vec3 o,vec3 d,vec3 c,float t){vec3 n=vec3((o+d*t).xz,0.).xzy;n=normalize(n);float g=abs(dot(n,d));float f=fresnel(g);float edge=smoothstep(.34,.05,g);
 return c*mix(vec3(1.),vec3(.45,.55,.55),edge*.8)*(1.-f)+around(reflect(d,n*-sign(dot(n,d))))*(f+.03);}
vec3 trace(vec3 o,vec3 d){
 float t=into(o.xz,d.xz,1.);float y=o.y+d.y*t;vec3 c;
 // over the brim and down in, or through the side
 float over=(TOP-o.y)/d.y;bool top=d.y<0.&&over>0.&&length((o+d*over).xz)<.94&&over>t;
 if(t>0.&&y<L&&y>0.&&!top){vec3 at=o+d*t,n=vec3(at.xz,0.).xzy;float f=fresnel(dot(-d,n));
  c=(1.-f)*below(at-n*.02,refract(d,n,.75))+f*around(reflect(d,n));return c*mix(1.,.35,smoothstep(L-.05,L,y));}
 if((t>0.&&y>0.&&y<TOP)||top){vec3 a=o+d*(top?over:t);float w=(L-a.y)/d.y;vec3 at=a+d*w;
  if(d.y<0.&&length(at.xz)<.97){vec2 g=slope(at.xz);vec3 n=normalize(vec3(-g.x,1.,-g.y));vec3 r=reflect(d,n);r.y=abs(r.y);float f=fresnel(dot(-d,n));
   c=(1.-f)*below(at-vec3(0.,.002,0.),refract(d,n,.75))+f*around(r);}
  else{float x=leave(a.xz,d.xz,.985);c=shell(a,d,around(d),x);}
  if(!top)c=shell(o,d,c,t);float rim=y-TOP;c+=vec3(.9)*exp(-pow((TOP-y)*60.,2.))*(top?0.:1.)*.25;return c;}
 // (the table under it, no more than a darkness)
 return around(d)*mix(1.,.3,smoothstep(.03,-.3,d.y));}`, 3)
  set.pose = (cam, u, s) => {
    const beat = BEATS.findLastIndex((b) => b <= s)
    U.time.value = s
    // (the first beat finds the glass in the wood; before it there is only the dark and one flare)
    U.place.value = beat < 0 ? 4 : [0, 1, 2, 3, 4][beat]
    U.since.value = beat < 0 ? 9 : s - BEATS[beat]
    const k = E(u, -0.4, 1.3)
    look(cam, [mix(0.5, -0.2, u), mix(3.05, 2.86, k), mix(3.5, 2.5, k)], [0, mix(2.42, 2.38, k), 0], 37)
    hand(cam, s, 0.5 + 6 * Math.exp(-U.since.value * 5) * Math.sin(U.since.value * 50))
  }
  return set
}

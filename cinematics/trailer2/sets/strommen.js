// The river that goes round in a ring: one yellow bathing cap on it, and nobody under. Morning, dusk and night pass in the
// windows while it goes round once.
import { V, sin, cos, E, mix } from '../../trailer/art/workshop.js'
import { T, stage, look, hand, node, glassOfWater } from '../art/stage.js'
import { traced } from '../art/rays.js'

export function strommen() {
  const set = stage(0, 0)
  Object.assign(set, { middle: V(5.5, 1, 0), exposure: 1, bloom: 0.2, corners: 0, bounces: 1 })
  const U = { time: { value: 0 }, hour: { value: 0 }, cap: { value: new T.Vector4() } }
  traced(set.scene, U, `
uniform float time,hour;uniform vec4 cap;
#define IN 4.
#define OUT 7.
#define WALL 8.8
#define CORE 3.
#define ROOF 3.2
#define DEEP -1.25
float day(){return smoothstep(1.05,.35,hour);}float dusk(){return smoothstep(.35,.95,hour)*smoothstep(1.75,1.15,hour);}float night(){return smoothstep(1.15,1.8,hour);}
vec3 key(){return day()*vec3(1.,.93,.78)*1.75+dusk()*vec3(1.,.34,.09)*2.8+night()*vec3(.35,.5,1.)*.32;}
vec3 fill(){return day()*vec3(.27,.27,.245)+dusk()*vec3(.33,.19,.19)+night()*vec3(.028,.036,.085);}
vec3 sun(){float a=mix(-.4,1.0,clamp(hour*.5,0.,1.));return normalize(vec3(cos(a),mix(.62,.2,smoothstep(0.,1.1,hour))+.35*night(),sin(a)));}
// arched windows in the outer wall: how far in one is (0 to 1), by angle and height
float arch(float a,float y,float s){float n=a*18./6.28318;float x=(fract(n)-.5)*6.28318*WALL/18.;y-=.75;float d=y>1.15?length(vec2(x,y-1.15))-.78:abs(x)-.78;d=max(d,-y);return smoothstep(s,-s,d);}
vec3 sky(vec3 d){vec3 c=day()*mix(vec3(1.3,1.35,1.3),vec3(.5,.9,1.6),smoothstep(-.1,.7,d.y))+dusk()*mix(vec3(3.2,1.05,.22),vec3(.35,.2,.6),smoothstep(-.05,.5,d.y))+night()*mix(vec3(.05,.08,.2),vec3(.01,.02,.07),smoothstep(0.,.5,d.y));
 float a=atan(d.z,d.x);float t=.03+.09*vn(vec2(a*16.,2.))+.03*vn(vec2(a*50.,5.));c=mix(c*vec3(.12,.13,.1),c,smoothstep(t-.012,t+.012,d.y));
 vec3 m=normalize(vec3(cos(3.75),.2,sin(3.75)));c+=night()*vec3(2.6,2.5,2.1)*smoothstep(.0021,.0017,1.-dot(d,m))+night()*vec3(.2,.24,.36)*exp(-(1.-dot(d,m))*60.);return c;}
// how much sun comes in through the windows to a place
float reach(vec3 p){vec3 s=sun();float t=leave(p.xz,s.xz,WALL);vec3 w=p+s*t;float c=into(p.xz+s.xz*.02,s.xz,CORE);if(c>0.&&c<t)return 0.;return arch(atan(w.z,w.x),w.y,.03);}
// the lamps in the core's niches come on at dusk
vec3 lamps(vec3 p,vec3 n){float k=clamp(dusk()*.5+night(),0.,1.);float a=atan(p.z,p.x),g=6.28318/9.;float b=(floor(a/g)+.5)*g;vec3 l=vec3(cos(b)*3.35,1.75,sin(b)*3.35)-p;float d=dot(l,l);return vec3(1.,.52,.19)*k*3.6*(.35+.65*max(0.,dot(n,l)/sqrt(d)))/(1.+d*1.5);}
vec3 lightAt(vec3 p,vec3 n){float r=reach(p);float near=smoothstep(CORE,WALL,length(p.xz));vec3 c=fill()*(.6+.75*near)+key()*r*max(0.,dot(n,sun()))+lamps(p,n);
 float da=net(vec2(atan(p.z,p.x)*7.,p.y*1.2+length(p.xz)),time*.8)*exp(-abs(p.y-.9)*.5);return c+(fill()+key()*.07)*da*.8*step(.05,p.y);}
// everything over the water; hit is 1 where the ray meets it instead
vec3 air(vec3 o,vec3 d,out float t,out int hit){hit=0;t=leave(o.xz,d.xz,WALL);int id=0;float c=into(o.xz,d.xz,CORE);if(c>0.&&c<t){t=c;id=1;}
 if(d.y>0.){float r=(ROOF-o.y)/d.y;if(r<t){t=r;id=2;}}
 else{float f=(.14-o.y)/d.y;if(f>0.&&f<t){float r=length((o+d*f).xz);if(r<IN||r>OUT){t=f;id=3;}}
  float w=-o.y/d.y;if(w>0.&&w<t){float r=length((o+d*w).xz);if(r>IN&&r<OUT){t=w;id=4;hit=1;}else{float k=r<=IN?into(o.xz,d.xz,IN):leave(o.xz,d.xz,OUT);if(k>0.){t=min(t,k);id=5;}}}}
 vec3 q=o-cap.xyz;q.y*=1.25;vec3 e=vec3(d.x,d.y*1.25,d.z);float A=dot(e,e),B=dot(q,e),C=dot(q,q)-.0225,D=B*B-A*C;if(D>0.){float s=(-B-sqrt(D))/A;if(s>0.&&s<t){t=s;id=6;hit=0;}}
 vec3 p=o+d*t;float a=atan(p.z,p.x),px=t*.0016;vec3 col,n;vec2 k;
 if(id==4)return vec3(0.);
 if(id==6){vec3 m=p-cap.xyz;m.y*=1.25;m/=.15;float co=cos(cap.w),si=sin(cap.w);vec3 b=vec3(m.x*co+m.z*si,m.y,m.z*co-m.x*si);n=normalize(vec3(m.x,m.y*1.25,m.z));
  // latex: a ridge from front to back, folds at the edge, small knobs in rows
  float rid=smoothstep(.07,.0,abs(b.x))*.5;vec2 kn=fract(vec2(atan(b.x,b.y)*5.,b.z*7.))-.5;rid+=smoothstep(.3,.1,length(kn))*.6;col=vec3(1.,.62,.03)*(.8+.25*rid);n=normalize(n+.13*vec3(dFdx(rid),0.,dFdy(rid)));
  vec3 l=lightAt(p+n*.02,n)+fill()*.5;vec3 r=reflect(d,n);float f=fresnel(dot(-d,n));return col*l*mix(1.,.55,smoothstep(.06,0.,p.y))+(fill()*1.6+key()*.5*pow(max(0.,dot(r,sun())),60.)*3.)*(f+.04);}
 if(id==0){float w=arch(a,p.y,.012+px),fr=arch(a,p.y,.012+px);n=-vec3(p.xz/WALL,0.).xzy;k=square(vec2(a*WALL,p.y),.12,px);col=vec3(.92,.80,.60)*(.7+.3*k.x)*(.92+.16*k.y);
  float x=(fract(a*18./6.28318)-.5)*6.28318*WALL/18.;float bars=max(smoothstep(.03,.02,abs(x)),smoothstep(.03,.02,abs(p.y-1.9)));
  col*=lightAt(p,n);vec3 s=sky(d);s=mix(s,vec3(.1)*fill(),bars);return mix(col,s,fr);}
 if(id==1){n=vec3(p.xz/CORE,0.).xzy;float g=(fract(a*9./6.28318)-.5)*6.28318*CORE/9.;float y=p.y-.7;float in1=smoothstep(.02,-.02,max(y>.9?length(vec2(g,y-.9))-.5:abs(g)-.5,-y));
  k=square(vec2(a*CORE,p.y),.055,px);float hue=vn(vec2(a*5.,p.y*2.6));col=mix(vec3(.06,.36,.40),vec3(.13,.55,.52),k.y);col=mix(col,vec3(.9,.62,.2),step(.8,h21(floor(vec2(a*CORE,p.y)/.055)+3.))*.8*hue);col*=.6+.4*k.x;
  vec3 c0=col*lightAt(p,n);float on=clamp(dusk()*.5+night(),0.,1.);vec3 nic=vec3(.85,.66,.4)*(fill()*.45+vec3(1.3,.62,.2)*on*2.*exp(-length(vec2(g,y-.95))*1.7))+vec3(9.,5.,2.)*on*smoothstep(.1,.08,length(vec2(g,y-1.)));return mix(c0,nic,in1);}
 if(id==2){n=vec3(0.,-1.,0.);float r=length(p.xz);col=vec3(.95,.86,.70)*(.93+.1*fb(p.xz*2.));col*=1.-.25*smoothstep(.09,.06,abs(fract(a*18./6.28318)-.5)*r*.35);return col*lightAt(p,n)*1.05;}
 if(id==3){n=vec3(0.,1.,0.);k=square(p.xz,.1,px);col=vec3(.9,.77,.57)*(.68+.32*k.x)*(.9+.2*k.y);return col*lightAt(p,n)+pow(1.-abs(d.y),5.)*fill()*.6;}
 k=square(vec2(a*length(p.xz),p.y),.07,px);col=vec3(.2,.5,.5)*(.7+.3*k.x);return col*(fill()+lamps(p,vec3(0.,1.,0.)));}
vec3 bed(vec3 o,vec3 d,out float t){float f=(DEEP-o.y)/min(d.y,-.001),s=leave(o.xz,d.xz,OUT),c=into(o.xz,d.xz,IN);if(c>0.)s=min(s,c);t=min(f,s);vec3 p=o+d*t;float px=t*.002;float r=length(p.xz),a=atan(p.z,p.x);
 vec2 k=f<s?square(vec2(a*5.5,r),.1,px):square(vec2(a*r,p.y),.1,px);vec3 c0=mix(vec3(.26,.62,.60),vec3(.40,.76,.71),k.y)*(.62+.38*k.x);
 if(f<s)c0=mix(c0,vec3(.93,.80,.5),smoothstep(.05,.03,abs(abs(r-5.5)-1.05)));
 vec3 up=vec3(p.x,0.,p.z)+sun()*vec3(.75)*(-p.y);float ca=net(p.xz*1.5,time);return c0*(fill()*(.8+.7*ca)+key()*reach(up)*(.3+1.5*ca)+lamps(p,vec3(0.,1.,0.))*(.7+1.2*ca));}
vec2 slope(vec2 p){float r=length(p),a=atan(p.y,p.x);vec2 g=swell(vec2(a*5.5-time*.9,r)*1.4,time)*1.2;vec2 t=vec2(-p.y,p.x)/r;g=t*g.x+p/r*g.y;
 vec2 o=p-cap.xz;float l=length(o)+1e-3;g+=o/l*cos(l*34.-time*7.)*.05*exp(-l*2.6);return g;}
vec3 trace(vec3 o,vec3 d){float t;int hit;vec3 c=air(o,d,t,hit);if(hit==1){vec3 p=o+d*t;vec2 g=slope(p.xz);vec3 n=normalize(vec3(-g.x,1.,-g.y)),r=reflect(d,n);r.y=max(.002,r.y);float t2;int h2;vec3 m=air(p+vec3(0.,.002,0.),normalize(r),t2,h2);
  float b;vec3 e=refract(d,n,.75);vec3 w=bed(p,e,b);vec3 k=exp(-vec3(.36,.05,.07)*b*1.1);w=w*k+vec3(.05,.34,.33)*(fill()*1.1+key()*.05)*(1.-k.r);
  // what the cap hides from above it hides from below as well
  w*=1.-.5*smoothstep(.26,.08,length(p.xz-cap.xz));c=mix(w,m,fresnel(dot(-d,n)));}
 return c;}`)
  const glass = node(set.world, 0, 0, 0)
  glassOfWater(glass, 3.8 * cos(1.72), 0.14, 3.8 * sin(1.72), 1.3)
  set.pose = (cam, u, s) => {
    const a = 0.25 + s * 0.34, r = 5.35 + 0.25 * sin(s * 0.8)
    U.time.value = s + 12
    U.hour.value = mix(0, 2.1, E(u, 0.12, 0.86))
    U.cap.value.set(r * cos(a), 0.022 + 0.008 * sin(s * 3), r * sin(a), a * 1.6)
    const b = a - mix(0.3, 0.27, E(u)), q = a + 0.18
    look(cam, [5.75 * cos(b), mix(0.5, 0.85, E(u)), 5.75 * sin(b)], [5.2 * cos(q), mix(0.3, 0.12, E(u)), 5.2 * sin(q)], 50)
    hand(cam, s, 1.2)
  }
  return set
}

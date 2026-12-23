// Sets that are followed ray by ray instead of being built: everything one sees through moving water. `traced` fills the
// picture with `vec3 trace(vec3 o, vec3 d)`, light from direction d as seen from o, for whichever camera looks (the one
// that photographs the set for its ambient light as well). Things that are built can stand in front of it.
import { T, put } from '../../trailer/art/workshop.js'

export const library = `
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(.8,.6,-.6,.8)*p*2.03+7.1;a*=.5;}return s;}
// tiles: how much of one there is here (0 in the joint), and its number. px: the size of a pixel in the same measure
vec2 square(vec2 p,float s,float px){p/=s;px/=s;vec2 i=floor(p),f=abs(fract(p)-.5);float e=max(f.x,f.y);float w=min(px,.5);return vec2(mix(smoothstep(.485+w*.5,.45-w*.5,e),.85,smoothstep(.4,1.3,px)),mix(h21(i),.5,smoothstep(.5,2.,px)));}
// the net of light that sun and waves lay on whatever is near
float net(vec2 p,float t){float c=0.;mat2 r=mat2(.8,.6,-.6,.8);vec2 q=p;for(int i=0;i<3;i++){q=r*q*1.31+vec2(t*.21,-t*.17);vec2 w=q+vec2(sin(q.y*1.7+t*.9),cos(q.x*1.9-t*.7))*.62;
 float a=abs(sin(w.x*1.5)*.5+sin(w.y*1.4+w.x*.6)*.5);c+=pow(1.-a,9.);}return c*.62;}
// slow swell and small ripples: the slope of the water
vec2 swell(vec2 p,float t){vec2 g=vec2(0.);for(int i=0;i<8;i++){float a=float(i)*2.4+.6,f=1.3+float(i)*1.15;vec2 k=vec2(cos(a),sin(a))*f;g+=k*cos(dot(p,k)+t*sqrt(9.8*f)*.42+float(i)*1.7)*.0045/(1.+.42*float(i));}return g;}
float fresnel(float c){return .02+.98*pow(1.-clamp(c,0.,1.),5.);}
// where a ray leaves an upright cylinder it starts inside (out), and where it meets one from outside (into; -1 for a miss)
float leave(vec2 o,vec2 d,float r){float a=dot(d,d),b=dot(o,d),c=dot(o,o)-r*r;return (-b+sqrt(max(0.,b*b-a*c)))/a;}
float into(vec2 o,vec2 d,float r){float a=dot(d,d),b=dot(o,d),c=dot(o,o)-r*r,k=b*b-a*c;return k<0.?-1.:(-b-sqrt(k))/a;}
`
export function traced(scene, uniforms, glsl, samples = 2) {
  const m = new T.ShaderMaterial({
    uniforms, depthWrite: false, fog: false,
    vertexShader: 'varying vec4 far;void main(){vec2 s=uv*2.-1.;far=inverse(projectionMatrix*mat4(mat3(viewMatrix)))*vec4(s,1.,1.);gl_Position=vec4(s,.99999,1.);}',
    fragmentShader: `varying vec4 far;${library}${glsl}
 void main(){vec3 c=vec3(0.),x=dFdx(far.xyz/far.w),y=dFdy(far.xyz/far.w),d=far.xyz/far.w;
  for(int i=0;i<${samples};i++)for(int j=0;j<${samples};j++)c+=min(vec3(30.),trace(cameraPosition,normalize(d+x*((float(i)+.5)/${samples}.-.5)+y*((float(j)+.5)/${samples}.-.5))));
  gl_FragColor=vec4(c/${(samples * samples).toFixed(1)},1.);}`,
  })
  const o = put(scene, new T.Mesh(new T.PlaneGeometry(2, 2), m))
  o.frustumCulled = false
  o.renderOrder = -10
  // (seen by the set's own light, but it has no corners to darken)
  o.userData.surround = true
  return o
}

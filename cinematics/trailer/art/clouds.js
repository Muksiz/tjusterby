// Clouds as volumes. A ray walks through noise inside a box, and a second short ray asks how much sun gets there.
import { T, put } from './workshop.js'

const body = `
 uniform vec3 eye,sun,lit,shade,haze,size;uniform float clock,seed,thick,low,mist;
 varying vec3 at;
 float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
 float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
   mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
 float fbm(vec3 p,int n){float s=0.,a=.5;for(int i=0;i<n;i++){s+=a*n3(p);p=p*2.07+1.7;a*=.5;}return s;}
 float dens(vec3 p,int n){
  vec3 q=p/size*2.;
  float b=fbm(p*low+vec3(seed+clock*.05,seed*.7,clock*.03),n);
  SHAPE
 }`
const shapes = {
  // A heap with a flat base. Edges dissolve into the noise instead of ending in a curve.
  heap: `float r=length(vec3(q.x,max(0.,q.y+.55)*.78,q.z));
  float base=smoothstep(-.86,-.56,q.y);
  return clamp((b*1.75-.28-r*r*.78)*3.2,0.,1.)*base;`,
  // Valley fog: a ragged top surface, thinning upwards.
  bank: `float top=-.75+1.75*b;
  float edge=smoothstep(1.,.8,max(abs(q.x),abs(q.z)));
  return clamp((top-q.y)*1.9,0.,1.)*edge;`,
}
export function volume(env, kind, [x, y, z], size, o = {}) {
  const { density = 1, detail = 2.4, seed = 1, sun = 0xfff2de, shade = 0x8d9aab, steps = 56, mist = 0 } = o
  const uniforms = {
    eye: { value: new T.Vector3() },
    sun: { value: env.key.position.clone().normalize() },
    lit: { value: new T.Color(sun) },
    shade: { value: new T.Color(shade) },
    haze: { value: env.scene.fog.color },
    size: { value: new T.Vector3(...size) },
    clock: { value: 0 },
    seed: { value: seed * 7.31 },
    thick: { value: (density * 9) / size[1] },
    low: { value: detail / size[1] },
    mist: { value: mist },
  }
  const m = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: 'varying vec3 at;void main(){at=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      body.replace('SHAPE', shapes[kind]) +
      `
 void main(){
  vec3 d=normalize(at-eye),h=size*.5;
  vec3 t0=(-h-eye)/d,t1=(h-eye)/d,n=min(t0,t1),f=max(t0,t1);
  float a=max(0.,max(n.x,max(n.y,n.z))),b=min(f.x,min(f.y,f.z));
  float len=min(b-a,size.y*9.);
  if(len<=0.)discard;
  float dt=len/${steps}.;
  float t=a+dt*h3(vec3(gl_FragCoord.xy,mod(clock*24.,97.)));
  float T=1.;vec3 c=vec3(0.);
  float phase=.72+.5*pow(max(0.,dot(d,sun)),6.);
  for(int i=0;i<${steps};i++){
   vec3 p=eye+d*t;
   float k=dens(p,5);
   if(k>.005){
    float s=0.;
    for(int j=1;j<5;j++)s+=dens(p+sun*size.y*.09*float(j),3);
    float light=exp(-s*thick*size.y*.1)*(1.-.45*exp(-k*3.));
    float up=clamp(p.y/size.y+.5,0.,1.);
    vec3 e=mix(shade*(.62+.5*up),lit*phase*1.18,light);
    e=mix(haze,e,exp(-t*mist));
    float o=1.-exp(-k*thick*dt);
    c+=T*o*e;T*=1.-o;
    if(T<.015)break;
   }
   t+=dt;
  }
  gl_FragColor=vec4(c/max(1e-4,1.-T),1.-T);
 }`,
  })
  const box = put(env.world, new T.Mesh(new T.BoxGeometry(...size), m), x, y, z)
  box.frustumCulled = false
  const local = new T.Matrix4()
  env.tick.push((t, cam) => {
    uniforms.clock.value = t
    box.updateWorldMatrix(true, false)
    uniforms.eye.value.copy(cam.position).applyMatrix4(local.copy(box.matrixWorld).invert())
  })
  return box
}

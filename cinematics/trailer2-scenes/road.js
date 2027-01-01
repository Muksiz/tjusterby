// The E18's surface close to the camera: one shader over each carriageway, in metres along the road, so that nothing repeats.
// Stones in the asphalt, two polished wheel tracks in each lane with oil between them, paving joints, sealed cracks, patches,
// old skid marks, milled rumble strips, and worn paint. Used by sets/wheelie.js (e18).
import { T, PI, finish, form } from '../trailer/art/workshop.js'

const GLSL = `
  varying vec2 road;
  float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
  float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+17.; a*=.5; } return s; }
  // (1 inside a line of half width w round d = 0, as soft as a pixel is wide)
  float line(float d,float w,float px){ return 1.-smoothstep(w-px,w+px,abs(d)); }
  // x: how light, y: how rough, z: how high, w: how much paint
  vec4 surface(vec2 p){
    float px=max(.0015,.7*fwidth(p.y)), far=clamp(length(fwidth(p))*60.,0.,1.);
    float stone=mix(vn(p*150.)*.6+vn(p*67.)*.4,.5,far), wide=fbm(p*vec2(.16,.7)), blot=fbm(p*vec2(.9,1.6)+31.);
    float light=.082+.05*(stone-.5)+.045*(wide-.5)+.035*(blot-.5), rough=.86, high=stone*.5;
    // lanes are centred on +-1.87: tracks .78 either side, oil between
    float lane=abs(abs(p.y)-1.87), track=exp(-pow((lane-.78)/.27,2.)), oil=exp(-pow(lane/.24,2.))*(.5+.8*fbm(p*vec2(.5,3.)));
    light*=1.-.2*track; rough-=.26*track; light*=1.-.3*oil; rough-=.16*oil; high-=.25*track;
    // the newer right-hand lane, the joint between them, and a cross joint every 31 m
    light*=p.y>0.?.9:1.04;
    float wob=.02*(vn(vec2(p.x*2.,3.))-.5), joint=line(p.y+.17+wob,.012,px);
    float cross=line(mod(p.x,31.)-15.+.04*(vn(vec2(p.y*3.,floor(p.x/31.)))-.5),.014,max(px,.7*fwidth(p.x)));
    // cracks sealed with tar: wandering bands, some along and some across
    float a=fbm(vec2(p.x*.45,7.)), seal=line(p.y-2.9+2.2*(a-.5),.022,px)*step(.48,vn(vec2(p.x*.09,2.)));
    seal=max(seal,line(p.y+2.6+2.4*(fbm(vec2(p.x*.6,40.))-.5),.018,px)*step(.55,vn(vec2(p.x*.07,9.))));
    float cell=floor(p.x/9.), at=(cell+.2+.6*h21(vec2(cell,5.)))*9.;
    seal=max(seal,line(p.x-at-.5*(fbm(vec2(p.y*1.3,cell))-.5),.017,max(px,.7*fwidth(p.x)))*step(.55,h21(vec2(cell,8.))));
    // hairline cracks round the joints
    float hair=(1.-smoothstep(0.,.035+px,abs(fbm(p*vec2(1.3,2.6)+3.)-.5)))*smoothstep(.56,.7,vn(p*vec2(.14,.5)+70.))*(1.-far);
    // patches: darker, smoother, edged with tar
    float block=floor(p.x/23.), side=h21(vec2(block,1.))<.5?-1.87:1.87, on=step(.5,h21(vec2(block,2.)));
    vec2 q=abs(p-vec2((block+.5)*23.+6.*(h21(vec2(block,3.))-.5),side))-vec2(1.1+2.2*h21(vec2(block,4.)),.95);
    float in_=max(q.x,q.y), patch_=on*(1.-smoothstep(-px,px,in_)); light*=1.-.28*patch_; rough-=.06*patch_;
    seal=max(seal,on*line(in_,.02,px));
    light=mix(light,.02,max(max(seal,joint*.8),cross*.9)); rough=mix(rough,.8,max(seal,cross)); high+=.35*seal;
    light*=1.-.6*hair; high-=.8*hair;
    // skid marks: pairs of dark streaks drifting over a lane
    float c=floor(p.x/37.), sx=(p.x-c*37.)/37., sy=(h21(vec2(c,6.))<.5?-1.87:1.87)+.5*(sx-.5)*(h21(vec2(c,7.))-.5)*4.;
    float skid=(line(p.y-sy-.76,.1,.05)+line(p.y-sy+.76,.1,.05))*smoothstep(.1,.25,sx)*(1.-smoothstep(.55,.9,sx))*step(.45,h21(vec2(c,11.)))*(.5+.5*vn(p*vec2(3.,40.)));
    light*=1.-.45*skid;
    // the edge: rumble strips milled outside the line, dust and gravel creeping in
    float out_=abs(p.y)-3.95, mill=(1.-smoothstep(.13,.13+px,abs(out_)))*smoothstep(.0,.25,sin(p.x*21.))*(1.-far*.7); light*=1.-.42*mill; high-=1.2*mill;
    float dust=smoothstep(3.75,4.4,abs(p.y)+.5*(wide-.5)); light=mix(light,.19+.1*stone,dust*.6); rough=mix(rough,.95,dust);
    // paint: edge lines, and 3 m dashes with 6 m between, worn through to the stones
    float wear=smoothstep(.2,.46,fbm(p*vec2(2.2,9.))+.28*(stone-.5)+.1), dash=mod(p.x+174.+1.6,9.)-1.6;
    float paint=max(line(abs(p.y)-3.74,.085,px),line(p.y,.07,px)*(1.-smoothstep(1.5-.02,1.5+.02,abs(dash))))*mix(wear,1.,.35);
    light=mix(light,.6+.1*blot,paint); rough=mix(rough,.58,paint); high+=.25*paint;
    return vec4(light,rough,high,paint);
  }`

function asphalt() {
  const m = finish(0xffffff, 1, .02)
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 road;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nroad=position.xy;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL)
      .replace('#include <map_fragment>', `vec4 top=surface(road);
        diffuseColor.rgb=top.x*mix(vec3(.96,.985,1.06),vec3(1.,.985,.93),max(top.w,smoothstep(3.9,4.4,abs(road.y))));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(top.y,.2,1.);')
      .replace('#include <normal_fragment_maps>', `{
        vec3 dx=dFdx(-vViewPosition), dy=dFdy(-vViewPosition), r1=cross(dy,normal), r2=cross(normal,dx);
        float det=dot(dx,r1), k=.006*(1.-clamp(length(fwidth(road))*40.,0.,1.));
        normal=normalize(abs(det)*normal-sign(det)*k*(dFdx(top.z)*r1+dFdy(top.z)*r2)); }`)
  }
  return m
}

// Lay it over the two carriageways of buildMotorway, whose own asphalt and lines go, and take away the crop that grows on them.
export function resurface(verge, land, centres) {
  const gone = []
  land.traverse(o => {
    const q = o.geometry?.parameters ?? {}
    if (o.isMesh && !o.isInstancedMesh && o.geometry.type === 'PlaneGeometry' && q.width === 380 && (q.height === 8.8 || q.height === .18)) gone.push(o)
    if (o.isInstancedMesh && q.width === 3.2 && q.depth === .15) gone.push(o)
    // (crops and tufts: anything many and rooted whose foot is on a road or its shoulder)
    if (o.isInstancedMesh && o.count > 2000) {
      const m = new T.Matrix4(), v = new T.Vector3()
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m); v.setFromMatrixPosition(m)
        if (centres.some(c => Math.abs(v.z - c) < 6.9)) { m.makeScale(0, 0, 0); o.setMatrixAt(i, m) }
      }
      o.instanceMatrix.needsUpdate = true
    }
  })
  for (const o of gone) o.removeFromParent()
  const mat = asphalt()
  for (const z of centres) {
    const o = form(verge, new T.PlaneGeometry(380, 8.9), mat, 0, .004, z)
    o.rotation.x = -PI / 2; o.castShadow = false
  }
}

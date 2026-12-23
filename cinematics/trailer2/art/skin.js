// Surfaces worked out per pixel, in metres, so that a close-up never runs out of picture. `skin` takes two pieces of GLSL:
//   high:  float high(vec3 p, vec2 q)      the relief, in metres; the normals come from it
//   paint: void paint(vec3 p, vec2 q, float h, inout vec3 c, inout float r, inout float m, inout vec3 glow)
// p is the place in the world (or in the model with `own`), q the uv. `fine` is the size of the smallest relief worth
// drawing: farther off than a pixel of that, the relief fades out instead of shimmering.
import { T } from '../../trailer/art/workshop.js'

const library = `
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
vec2 h22(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.xx+a.yz)*a.zy);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 facet(vec3 p){vec3 o=cross(dFdx(p),dFdy(p));float l=dot(o,o);return l>1e-24?o/sqrt(l):vec3(0.,1.,0.);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec3 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(.8,.6,-.6,.8)*p*2.03+7.1;a*=.5;}return s;}
// distance to the nearest cell's middle, and that cell's number
vec2 cells(vec2 p){vec2 i=floor(p);float d=9.,id=0.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec2 g=i+vec2(x,y);float e=length(p-g-h22(g));if(e<d){d=e;id=h21(g+3.);}}return vec2(d,id);}
// planed wood along x: rings, pores and now and then a knot. Height 0 to 1
float grain(vec2 p,float seed){p+=seed*vec2(17.3,5.1);
 vec2 k=vec2(p.x*.9,p.y*5.),g=floor(k);vec2 at=g+.25+.5*h22(g+seed);float has=step(.72,h21(g+9.));vec2 e=(k-at)*vec2(5.5,1.9);float kd=length(e);
 float warp=has*exp(-kd*kd*1.3);
 float y=p.y+.018*(vn(vec2(p.x*1.6,p.y*4.))-.5)+.02*warp*sign(e.y);
 float ring=.5+.5*sin(y*330.+4.*vn(vec2(p.x*.8,y*9.)));
 float pore=vn(vec2(p.x*14.,y*900.));
 return mix(ring*.62+pore*.38,.5+.5*sin(kd*16.),has*smoothstep(.75,.35,kd));}
float knots(vec2 p,float seed){p+=seed*vec2(17.3,5.1);vec2 k=vec2(p.x*.9,p.y*5.),g=floor(k);vec2 at=g+.25+.5*h22(g+seed);return step(.72,h21(g+9.))*smoothstep(.8,.3,length((k-at)*vec2(5.5,1.9)));}
`

export function skin({
  color = 0xffffff,
  rough = 0.6,
  metal = 0,
  high = 'float high(vec3 p,vec2 q){return 0.;}',
  paint = '',
  uniforms = {},
  fine = 0.004,
  own = false,
  ...more
}) {
  const flat = !/return 0\.;/.test(high)
  const m = new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...more })
  m.userData.uniforms = uniforms
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 sP;varying vec2 sQ;varying float sI;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 vec4 sW=vec4(position,1.);sI=0.;
 #ifdef USE_INSTANCING
 sI=fract(sin(dot(instanceMatrix[3].xyz,vec3(12.99,78.23,37.72)))*43758.5);
 ${own ? '' : 'sW=instanceMatrix*sW;'}
 #endif
 sP=${own ? 'sW.xyz' : '(modelMatrix*sW).xyz'};sQ=uv;`,
      )
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 sP;varying vec2 sQ;varying float sI;
${library}${high}
void paint(vec3 p,vec2 q,float h,inout vec3 c,inout float r,inout float m,inout vec3 glow){{${paint}}}
vec3 relief(vec3 e,vec3 n,vec2 d,float face){vec3 sx=dFdx(e),sy=dFdy(e),a=cross(sy,n),b=cross(n,sx);float k=dot(sx,a)*face;vec3 o=abs(k)*n-sign(k)*(d.x*a+d.y*b);float l=dot(o,o);return l>1e-20?o/sqrt(l):n;}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
 float sH=high(sP,sQ);float sR=roughness,sM=metalness;vec3 sG=vec3(0.);paint(sP,sQ,sH,diffuseColor.rgb,sR,sM,sG);`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(sR,.03,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=sM;')
      .replace(
        '#include <normal_fragment_maps>',
        flat
          ? `{vec3 ax=dFdx(sP),ay=dFdy(sP);vec2 bx=dFdx(sQ),by=dFdy(sQ);float px=max(length(ax),length(ay));
  float k=1.-smoothstep(.35,1.6,px/${fine.toFixed(5)});
  if(k>0.)normal=relief(-vViewPosition,normal,k*vec2(high(sP+ax,sQ+bx)-sH,high(sP+ay,sQ+by)-sH),faceDirection);}`
          : '',
      )
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=sG;')
  }
  // (the sources are part of the program's name, or three.js would take one skin for another)
  m.customProgramCacheKey = () => high + paint + own + fine
  return m
}

const col = (c) => {
  const k = new T.Color(c)
  return `vec3(${[k.r, k.g, k.b].map((v) => v.toFixed(4)).join()})`
}
export { col }

// Planed boards or logs: `along` is the grain's direction, `width` one board's, `gap` the joint between two.
export function wood(color, { along = 'x', across = 'z', width = 0, rough = 0.55, sheen = 0.25, dark = 0.45, relief = 0.0005, own = false, gap = 0.003, ...more } = {}) {
  const at = width
    ? `float b=floor(p.${across}/${width.toFixed(4)});float e=fract(p.${across}/${width.toFixed(4)});float shift=h11(b+4.)*7.;`
    : 'float b=floor(sI*97.);float shift=sI*9.;'
  const joint = width ? `float j=smoothstep(0.,${(gap / width).toFixed(4)},min(e,1.-e));` : 'float j=1.;'
  return skin({
    color, rough, own, fine: 0.0035,
    high: `float high(vec3 p,vec2 q){${at}${joint}return ${relief.toFixed(5)}*grain(vec2(p.${along}+shift,p.${across}),h11(b+1.))-.0035*(1.-j);}`,
    paint: `${at}${joint}float g=grain(vec2(p.${along}+shift,p.${across}),h11(b+1.)),n=knots(vec2(p.${along}+shift,p.${across}),h11(b+1.));
 c*=mix(1.,.55+.75*g,${dark.toFixed(3)})*(.82+.36*h11(b+2.))*(.85+.3*fb(vec2(p.${along}*.7+shift,p.${across}*3.)));
 c=mix(c,c*vec3(.42,.3,.22),n*.8);c*=mix(.16,1.,j);r=mix(r,r-${sheen.toFixed(3)},g)+.3*(1.-j);`,
    ...more,
  })
}
// Painted metal the weather has been at.
export const rusty = (color, worn = 0.5, more = {}) =>
  skin({
    color, rough: 0.5, metal: 0.25, fine: 0.003,
    high: `float high(vec3 p,vec2 q){float k=smoothstep(${(0.72 - worn * 0.5).toFixed(3)},${(0.8 - worn * 0.5).toFixed(3)},fb(p*3.1)+.25*(fb(p*17.)-.5));return k*(.0016*fb(p*90.)-.0009)+.0003*fb(p*40.);}`,
    paint: `float k=smoothstep(${(0.72 - worn * 0.5).toFixed(3)},${(0.8 - worn * 0.5).toFixed(3)},fb(p*3.1)+.25*(fb(p*17.)-.5));
 vec3 rust=mix(vec3(.105,.032,.012),vec3(.33,.115,.03),fb(p*21.));rust=mix(rust,vec3(.045,.025,.02),smoothstep(.55,.75,fb(p*7.+3.)));
 float run=smoothstep(.5,.8,vn(vec3(p.xz*19.,p.y*1.1)))*smoothstep(.35,.6,fb(p*2.2+9.));
 c=mix(c*(.7+.5*fb(p*9.)),rust,max(k,run*.6));r=mix(r,.93,max(k,run*.5));m*=1.-k;`,
    ...more,
  })
// Cloth: `weave` threads to the metre.
export const cloth = (color, { weave = 900, stripes = '', own = false, ...more } = {}) =>
  skin({
    color, rough: 0.96, own, fine: 0.002, side: T.DoubleSide,
    high: `float high(vec3 p,vec2 q){vec2 w=q*${weave.toFixed(1)};return .0004*(abs(sin(w.x*3.1416))*step(.5,fract(w.y*.5+.5*mod(floor(w.x),2.)))+abs(sin(w.y*3.1416)));}`,
    paint: `${stripes}c*=.8+.4*vn(q*${(weave * 0.5).toFixed(1)});`,
    ...more,
  })

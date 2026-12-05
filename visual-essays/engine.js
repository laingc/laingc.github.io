/* Visual essays on laing.nz: the shared engine.
   Each essay page holds its slides (HTML) and calls VisualEssay.start({ back, scenes }).
   Every scene, transition and sound is synthesised in the browser with WebGL 2 and Web Audio;
   there are no image, video or audio files. Scene types and their options: docs/visual-essays.md. */
(() => {
'use strict';

/* ───────────────────────── small maths ───────────────────────── */
const sat = x => Math.min(1, Math.max(0, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const mixv = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const smooth = (e0, e1, x) => { const t = sat((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
const btJS = (b, n) => smooth(n - 1, n, b);
const F = n => (+n).toFixed(4);
const V3 = a => `vec3(${F(a[0])},${F(a[1])},${F(a[2])})`;
const V2 = a => `vec2(${F(a[0])},${F(a[1])})`;
const spireJS = (x, z, cx, cz, r, h, k) => h * Math.pow(sat(1 - Math.hypot(x - cx, z - cz) / r), k);
const smaxJS = (a, b, k) => { const h = sat(.5 + .5 * (a - b) / k); return lerp(b, a, h) + k * h * (1 - h); };
/* a per-beat value, eased between beats the same way the shaders do it */
const stepsJS = (vals, b) => vals.reduce((acc, v, k) => k === 0 ? v : acc + (v - vals[k - 1]) * btJS(b, k), 0);
const stepsGLSL = vals => vals.map((v, k) => k === 0 ? F(v) : `+(${F(v - vals[k - 1])})*bt(${k}.)`).join('');
const stepsGLSL3 = vals => vals.map((v, k) => k === 0 ? V3(v) : `+${V3(sub(v, vals[k - 1]))}*bt(${k}.)`).join('');

/* ───────────────────────── GLSL libraries ───────────────────────── */
const VERT = `#version 300 es
void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); gl_Position=vec4(p*2.-1.,0.,1.); }`;

const COMMON = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uTime; uniform float uBeat; uniform vec4 uRect;
uniform vec3 uRo; uniform vec3 uTa; uniform float uFocal; uniform vec4 uK;
out vec4 fragColor;
#define sat(x) clamp(x,0.,1.)
const vec3 CANVAS=vec3(.0086,.0080,.0075);
const vec3 COPPER=vec3(.552,.084,.013);
const vec3 IVORY=vec3(.896,.846,.776);
const vec3 MUTED=vec3(.479,.429,.381);
const vec3 LINE=vec3(.095,.080,.070);
const vec3 LINE2=vec3(.238,.188,.153);
const mat2 M2=mat2(.8,-.6,.6,.8);
float bt(float n){ return smoothstep(n-1.,n,uBeat); }
float hash11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float hash12(vec2 p){ vec3 p3=fract(vec3(p.xyx)*.1031); p3+=dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
  return mix(mix(hash12(i),hash12(i+vec2(1,0)),u.x),mix(hash12(i+vec2(0,1)),hash12(i+vec2(1,1)),u.x),u.y); }
float fbm(vec2 p){ float a=0., b=.5; for(int i=0;i<5;i++){ a+=b*vnoise(p); b*=.5; p=M2*p*2.02; } return a; }
float fbm3o(vec2 p){ float a=0., b=.5; for(int i=0;i<3;i++){ a+=b*vnoise(p); b*=.5; p=M2*p*2.02; } return a; }
vec3 enc(vec3 c){ c=max(c,0.); return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); }
vec3 tonemap(vec3 x){ return sat((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14)); }
`;

const DIAG = `
vec2 Q2P(vec2 q){ return mix(uRect.xy,uRect.zw,q)*uRes; }
vec2 P2Q(vec2 P){ return (P/uRes-uRect.xy)/(uRect.zw-uRect.xy); }
float sdSeg(vec2 p, vec2 a, vec2 b){ vec2 pa=p-a, ba=b-a; float h=sat(dot(pa,ba)/max(dot(ba,ba),1e-6)); return length(pa-ba*h); }
float stroke(float d, float w){ return sat(w*.5-d+.5); }
float dashm(float s, float on, float off){ float m=mod(s,on+off); return smoothstep(0.,1.,m)*smoothstep(on+1.,on,m); }
float square(vec2 P, vec2 c, float r){ return sat(r-max(abs(P.x-c.x),abs(P.y-c.y))+.5); }
`;

const LAND_A = `
vec3 camRay(vec2 fc){ float s=max(uRes.x*.75,min(uRes.y,uRes.x*1.05)); vec2 p=(2.*fc-uRes)/s;
  vec3 f=normalize(uTa-uRo); vec3 r=normalize(cross(vec3(0,1,0),f)); vec3 u=cross(f,r);
  return normalize(p.x*r+p.y*u+uFocal*f); }
float smax(float a,float b,float k){ float h=sat(.5+.5*(a-b)/k); return mix(b,a,h)+k*h*(1.-h); }
float spire(vec2 p, vec2 c, float r, float h, float k){ return h*pow(sat(1.-length(p-c)/r),k); }
float ridged(vec2 p, int oct){ float a=0., b=.5, w=1.; for(int i=0;i<9;i++){ if(i>=oct) break; float n=1.-abs(vnoise(p)*2.-1.); n*=n; a+=b*n*w; w=sat(n*1.7); b*=.5; p=M2*p*2.03; } return a; }
float sdBox(vec3 p, vec3 b){ vec3 q=abs(p)-b; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.); }
float sdCyl(vec3 p, float r, float h){ vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h); return min(max(d.x,d.y),0.)+length(max(d,0.)); }
float sdCappedCone(vec3 p, float h, float r1, float r2){ vec2 q=vec2(length(p.xz),p.y); vec2 k1=vec2(r2,h); vec2 k2=vec2(r2-r1,2.*h);
  vec2 ca=vec2(q.x-min(q.x,(q.y<0.)?r1:r2),abs(q.y)-h); vec2 cb=q-k1+k2*sat(dot(k1-q,k2)/dot(k2,k2));
  float s=(cb.x<0.&&ca.y<0.)?-1.:1.; return s*sqrt(min(dot(ca,ca),dot(cb,cb))); }
float cairnSmall(vec3 q){
  float d=sdBox(q-vec3(0.,.1,0.),vec3(.16,.1,.16))-.02;
  d=min(d,sdBox(q-vec3(0.,.26,0.),vec3(.1,.07,.1))-.015);
  return min(d,sdCyl(q-vec3(0.,.42,0.),.025,.1)); }
`;

const LAND_B = `
float march(vec3 ro, vec3 rd, float tmax, out float isP){
  float t=.02; isP=0.;
  for(int i=0;i<STEPS;i++){
    vec3 p=ro+rd*t;
    float dh=(p.y-tM(p.xz))*STEPK;
    float dp=pSDF(p);
    float d=min(dh,dp);
    if(abs(d)<.0006*t){ isP=step(dp,dh); return t; }
    t+=d;
    if(t>tmax) return 1e5;
  }
  return t;
}
vec3 tNormal(vec2 p, float t){ float e=max(.0025,.0012*t);
  return normalize(vec3(tD(p-vec2(e,0))-tD(p+vec2(e,0)),2.*e,tD(p-vec2(0,e))-tD(p+vec2(0,e)))); }
vec3 pNormal(vec3 p){ vec2 e=vec2(.0012,0.);
  return normalize(vec3(pSDF(p+e.xyy)-pSDF(p-e.xyy),pSDF(p+e.yxy)-pSDF(p-e.yxy),pSDF(p+e.yyx)-pSDF(p-e.yyx))); }
float softShadow(vec3 ro, vec3 L){ float res=1., t=.05;
  for(int i=0;i<40;i++){ vec3 p=ro+L*t; float h=min((p.y-tM(p.xz))*STEPK*1.4,pSDF(p)); res=min(res,9.*h/t); t+=clamp(h,.04,.7); if(res<.004||t>28.) break; }
  return sat(res); }
vec3 sky(vec3 rd){
  float y=max(rd.y,0.);
  vec3 col=mix(SKY_H,SKY_Z,pow(y,.55));
  float sd=max(dot(rd,GDIR),0.);
  col+=SUN_GLOW*(pow(sd,5.)*.55+pow(sd,48.)*.6);
  vec2 sp=rd.xz/(rd.y+.18);
  float sm=fbm(sp*.9+vec2(uTime*.012,uTime*.004));
  col=mix(col,col*1.7+SKY_H*.2,smoothstep(.42,.9,sm)*.55*(1.-y));
  return col; }
vec3 atmos(vec3 col, vec3 ro, vec3 rd, float t){
  float ry=abs(rd.y)<1e-3?1e-3:rd.y;
  float fogAmt=FOG_DENS*exp(-ro.y*FOG_FALL)*(1.-exp(-t*ry*FOG_FALL))/(ry*FOG_FALL);
  float sd=pow(max(dot(rd,GDIR),0.),6.);
  vec3 fc=mix(HAZE,HAZE_SUN,sd);
  col=mix(col,fc,1.-exp(-max(fogAmt,0.)));
  float acc=0.;
  for(int i=1;i<=4;i++){
    float s=float(i)*SHEET_STEP; if(s>t) break;
    vec3 q=ro+rd*s;
    float n=fbm3o(q.xz*.12+vec2(uTime*.018*float(i),uTime*.006));
    acc+=smoothstep(.42,.78,n)*exp(-max(q.y-SHEET_Y,0.)*.5)*.17;
  }
  return mix(col,fc*1.15,sat(acc)); }
vec3 rockShade(vec3 p, vec3 n, float sh, float snowMin){
  vec2 fall=normalize(n.xz+vec2(1e-4));
  float across=dot(p.xz,vec2(-fall.y,fall.x));
  float streak=fbm(vec2(across*7.,p.y*.6+dot(p.xz,fall)*.6));
  float grit=vnoise(p.xz*40.)*.5+vnoise(p.xz*90.+p.y*3.)*.5;
  float snow=smoothstep(.58,.86,n.y+.22*(streak-.5)+.1*(grit-.5))*smoothstep(snowMin,snowMin+1.6,p.y);
  vec3 rk=vec3(.027,.0255,.024)*(.5+streak)*(.8+.4*grit);
  vec3 as=vec3(.36,.352,.34)*(.75+.35*streak);
  vec3 alb=mix(rk,as,snow);
  float dif=sat(dot(n,LDIR))*sh;
  float amb=.55+.45*n.y;
  float back=sat(dot(n,normalize(vec3(-LDIR.x,0.,-LDIR.z))))*.25;
  return alb*(SUNC*dif*3.2+SKYA*(amb+back)); }
float fissure(vec3 p, vec3 n, float amount){
  vec2 q=p.xz*.42+vec2(p.y*.35,0.);
  q+=vec2(fbm3o(q*.8),fbm3o(q*.8+7.3))*1.4;
  float f=abs(vnoise(q*2.)-.5);
  float w=.010+.006*vnoise(q*7.);
  float region=smoothstep(.52,.72,fbm3o(p.xz*.09+11.));
  return exp(-f*f/(w*w))*region*smoothstep(.95,.55,n.y)*amount; }
vec3 seaShade(vec3 p, vec3 rd, float t, out vec3 rf){
  vec2 q=p.xz; float e=.05; vec2 o=vec2(uTime*.06,uTime*.03);
  float h0=fbm3o(q*1.3+o)*.6+vnoise(q*5.+uTime*.2)*.4;
  float hx=fbm3o((q+vec2(e,0))*1.3+o)*.6+vnoise((q+vec2(e,0))*5.+uTime*.2)*.4;
  float hz=fbm3o((q+vec2(0,e))*1.3+o)*.6+vnoise((q+vec2(0,e))*5.+uTime*.2)*.4;
  float k=.032/(1.+t*.08);
  vec3 n=normalize(vec3(-(hx-h0)/e*k,1.,-(hz-h0)/e*k));
  rf=reflect(rd,n);
  float fr=.02+.98*pow(1.-max(dot(n,-rd),0.),5.);
  return SEA_DEEP+sky(rf)*fr*.9; }
vec3 glowAt(vec3 ro, vec3 rd, vec3 lp, float tHit, float I, float spread){
  vec3 d=lp-ro; float tl=dot(d,rd); if(tl<0.||I<=0.) return vec3(0.);
  float a=length(d-rd*tl)/tl;
  float occ=tl>tHit+.2?0.:1.;
  float w=.0022*spread;
  float core=exp(-(a*a)/(w*w));
  float h2=.00005*spread*spread;
  float halo=h2/(a*a+h2);
  return (COPPER*3.5*core+COPPER*.9*halo+vec3(1.,.55,.25)*core*1.1)*I*occ*exp(-tl*.012); }
`;

/* shared light and haze for the landscapes; a scene may override any constant */
const AIR = ({ ldir = [.78, .40, -.30], gdir = [.25, .10, 1], sun = [.92, .88, .83], skya = [.046, .045, .044], skyH = [.062, .060, .058], skyZ = [.0055, .0053, .0051], glow = [.17, .155, .14], haze = [.052, .050, .048], hazeSun = [.115, .107, .099], dens = .030, fall = .22, sheet = 5.5, sheetY = 2, sea = [.004, .004, .004] } = {}) => `
const vec3 LDIR=normalize(${V3(ldir)}); const vec3 GDIR=normalize(${V3(gdir)});
const vec3 SUNC=${V3(sun)}; const vec3 SKYA=${V3(skya)};
const vec3 SKY_H=${V3(skyH)}, SKY_Z=${V3(skyZ)}, SUN_GLOW=${V3(glow)};
const vec3 HAZE=${V3(haze)}, HAZE_SUN=${V3(hazeSun)};
const float FOG_DENS=${F(dens)}, FOG_FALL=${F(fall)}, SHEET_STEP=${F(sheet)}, SHEET_Y=${F(sheetY)};
const vec3 SEA_DEEP=${V3(sea)};
`;

const POST = `#version 300 es
precision highp float;
uniform sampler2D tA; uniform sampler2D tB;
uniform vec2 uRes; uniform float uP; uniform float uTime; uniform float uMode; uniform float uGrain; uniform float uVig;
out vec4 o;
float hash12(vec2 p){ vec3 p3=fract(vec3(p.xyx)*.1031); p3+=dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
  return mix(mix(hash12(i),hash12(i+vec2(1,0)),u.x),mix(hash12(i+vec2(0,1)),hash12(i+vec2(1,1)),u.x),u.y); }
float fbm(vec2 p){ float a=0., b=.5; for(int i=0;i<5;i++){ a+=b*vnoise(p); b*=.5; p=mat2(.8,-.6,.6,.8)*p*2.02; } return a; }
void main(){
  vec2 uv=gl_FragCoord.xy/uRes;
  vec3 col=texture(tA,uv).rgb;
  if(uP>0.){
    vec3 b=texture(tB,uv).rgb;
    if(uMode>.5){ col=mix(col,b,smoothstep(0.,1.,uP)); }
    else{
      vec2 q=uv*vec2(uRes.x/uRes.y,1.);
      float n=.62*fbm(q*2.3+3.7)+.18*fbm(q*11.)+.32*(uv.x*.85+uv.y*.15);
      float d=n-mix(-.05,1.12,uP);
      float burnt=smoothstep(.004,-.004,d);
      col=mix(col*mix(.18,1.,smoothstep(0.,.11,d)),b,burnt);
      float flick=.65+.35*vnoise(q*55.+uTime*9.);
      float ember=exp(-abs(d)/.0045)*step(-.02,d);
      float halo=exp(-abs(d)/.03);
      vec3 hot=mix(vec3(.77,.32,.12),vec3(1.,.66,.36),ember);
      col+=hot*(ember*1.1+halo*.2)*flick*smoothstep(1.,.92,uP);
      float fl=step(.985,hash12(floor(gl_FragCoord.xy/3.)+floor(uTime*20.)))*exp(-abs(d+.04)/.03);
      col+=vec3(.35,.33,.3)*fl*.5;
    }
  }
  float l=dot(col,vec3(.299,.587,.114));
  col*=1.-uVig*smoothstep(.45,1.25,length((uv-.5)*vec2(1.1,1.)));
  col+=(hash12(gl_FragCoord.xy+fract(uTime*7.13)*917.)-.5)*uGrain*(1.-.6*l);
  o=vec4(col,1.);
}`;

/* ───────────────────────── scene types ─────────────────────────
   Each returns { kind: '2d' | '3d', src, beats?, rect?, cam?, wref?, grain, vig }.
   2D scenes draw in a plot rectangle; labels use data-q="x,y" in plot units.
   3D scenes are raymarched; labels use data-wref, resolved by the type's wref(). */
function rectMotif(W, H) {
  if (W >= H) { const ph = H * .70, pw = Math.min(ph * 1.5, W * .86), x0 = W * .07, y0 = H * .13; return { x0, y0, x1: x0 + pw, y1: y0 + ph }; }
  const pw = W - 2 * Math.max(42, W * .1), ph = Math.min(pw * .95, H * .42), x0 = (W - pw) / 2, y0 = H * .08; return { x0, y0, x1: x0 + pw, y1: y0 + ph };
}
const rectCurves = (W, H) => W < H ? { x0: W * .12, y0: H * .45, x1: W * .92, y1: H - 140 } : { x0: W * .07, y0: H * .15, x1: W * .93, y1: Math.min(H * .84, H - 92) };
const rectIslands = (W, H) => W < H ? { x0: W * .04, y0: H * .44, x1: W * .96, y1: H - 96 } : { x0: W * .05, y0: H * .12, x1: W * .95, y1: Math.min(H * .86, H - 80) };

const TYPES = {};

/* the graph motif: Copper grid, Integrated cadence curve, operating point (spec: covers, openers, closings) */
TYPES.motif = () => ({ kind: '2d', rect: rectMotif, grain: .03, vig: 0, src: COMMON + DIAG + `
vec2 bez(float t){ float s=1.-t; return 3.*s*s*t*vec2(.1875,.8617)+3.*s*t*t*vec2(.5268,.9681)+t*t*t*vec2(1.); }
float curveY(float x){ float lo=0., hi=1.; for(int i=0;i<18;i++){ float m=.5*(lo+hi); if(bez(m).x<x) lo=m; else hi=m; } return bez(.5*(lo+hi)).y; }
float curveDist(vec2 P, float prog){ float d=1e9; vec2 a=Q2P(vec2(0.)); for(int i=1;i<=72;i++){ float t=float(i)/72.; if(t>prog+1./72.) break; vec2 b=Q2P(bez(min(t,prog))); d=min(d,sdSeg(P,a,b)); a=b; } return d; }
float gridL(vec2 P, vec2 O, float cell, float w){ vec2 g=abs(fract((P-O)/cell+.5)-.5)*cell; return stroke(min(g.x,g.y),w); }
void main(){
  vec2 P=gl_FragCoord.xy; float sc=uRes.y/1080.; vec2 q=P2Q(P);
  vec3 col=CANVAS;
  vec2 O=Q2P(vec2(0.)), TR=Q2P(vec2(1.));
  float cell=(TR.y-O.y)/10.;
  float fillIn=smoothstep(2.1,3.2,uTime);
  float inX=step(0.,q.x)*step(q.x,1.);
  float under=inX*step(0.,q.y)*step(q.y,curveY(clamp(q.x,0.,1.)));
  float mask=1.-smoothstep(.5,1.15,length((q-vec2(.5,.45))*vec2(.8,1.)));
  float g=max(gridL(P,O,cell,1.*sc)*.075,gridL(P,O,cell*5.,1.4*sc)*.17);
  g*=mask*smoothstep(0.,1.4,uTime)*mix(1.,.5,under*fillIn);
  col=mix(col,COPPER,g);
  col=mix(col,COPPER,under*.02*fillIn);
  vec2 dir=normalize(TR-O);
  col=mix(col,LINE2,stroke(sdSeg(P,O,TR),1.4*sc)*dashm(dot(P-O,dir),9.*sc,7.*sc)*smoothstep(.8,1.6,uTime));
  float ax=min(sdSeg(P,Q2P(vec2(0.,1.)),O),sdSeg(P,O,Q2P(vec2(1.,0.))));
  col=mix(col,MUTED,stroke(ax,2.2*sc)*.85*smoothstep(.2,1.,uTime));
  float prog=smoothstep(.6,2.7,uTime);
  col=mix(col,IVORY,stroke(curveDist(P,prog),3.2*sc)*step(.002,prog));
  float tp=.44+.07*sin(uTime*.16)*bt(1.);
  vec2 op=Q2P(bez(tp));
  float gd=max(stroke(sdSeg(P,op,vec2(op.x,O.y)),1.2*sc)*dashm(P.y-O.y,6.*sc,5.*sc),stroke(sdSeg(P,op,vec2(O.x,op.y)),1.2*sc)*dashm(P.x-O.x,6.*sc,5.*sc));
  col=mix(col,COPPER,gd*.8*smoothstep(2.9,3.6,uTime));
  col=mix(col,COPPER,square(P,op,7.5*sc)*smoothstep(2.6,3.1,uTime));
  fragColor=vec4(enc(col),1.);
}` });

/* two curves of a relationship: a muted one (a, optional) and the Copper one (b) that grows beat by beat */
TYPES.curves = s => {
  const stops = s.stops || [1], marks = s.markers || [];
  const prog = stops.map((v, i) => i === 0 ? '' : `if(b<${i}.) return mix(${F(stops[i - 1])},${F(v)},b-${i - 1}.);`).join('');
  return { kind: '2d', rect: rectCurves, grain: .03, vig: 0, progJS: b => { for (let i = 1; i < stops.length; i++) if (b < i) return lerp(stops[i - 1], stops[i], b - (i - 1)); return stops[stops.length - 1]; },
    src: COMMON + DIAG + `
#define HAS_A ${s.a ? 1 : 0}
#define HATCH ${s.a && s.hatch !== false ? 1 : 0}
#define NM ${marks.length}
#define RING ${s.ring != null ? 1 : 0}
float A_(float x){ return ${s.a || '0.'}; }
float B_(float x){ return ${s.b}; }
float cD(vec2 P, float x1, int w){ float d=1e9; vec2 a=Q2P(vec2(0.,w==0?A_(0.):B_(0.)));
  for(int i=1;i<=64;i++){ float x=x1*float(i)/64.; vec2 q=Q2P(vec2(x,w==0?A_(x):B_(x))); d=min(d,sdSeg(P,a,q)); a=q; } return d; }
float genProg(){ float b=uBeat; ${prog} return ${F(stops[stops.length - 1])}; }
${marks.length ? `const float MK[${marks.length}]=float[${marks.length}](${marks.map(F).join(',')});` : ''}
void main(){
  vec2 P=gl_FragCoord.xy; float sc=uRes.y/1080.; vec2 q=P2Q(P);
  vec3 col=CANVAS;
  vec2 O=Q2P(vec2(0.)), TR=Q2P(vec2(1.)); float ph=TR.y-O.y;
  float inX=step(0.,q.x)*step(q.x,1.);
  float dep=O.y-P.y;
  if(dep>3.*sc){ float sp=11.*sc; float l=stroke(abs(fract(dep/sp)-.5)*sp,1.*sc);
    col=mix(col,LINE,l*.55*exp(-dep/(70.*sc))*smoothstep(-.03,.01,q.x)*smoothstep(1.04,1.,q.x)); }
  float gp=genProg();
  float underG=inX*step(0.,q.y)*step(q.y,B_(q.x))*step(q.x,gp);
#if HAS_A
  float hd=smoothstep(.3,2.1,uTime);
#if HATCH
  float underH=inX*step(0.,q.y)*step(q.y,A_(q.x))*step(q.x,hd);
  float hatch=stroke(abs(fract(q.y*22.)-.5)/22.*ph,1.*sc);
  col=mix(col,LINE,hatch*underH*(1.-underG)*.85);
#endif
  col=mix(col,LINE2,stroke(cD(P,hd,0),2.*sc)*step(.002,hd));
#endif
  float ax=min(sdSeg(P,Q2P(vec2(0.,1.)),O),sdSeg(P,O,Q2P(vec2(1.,0.))));
  col=mix(col,MUTED,stroke(ax,2.*sc)*.8*smoothstep(0.,.8,uTime));
#if NM>0
  for(int k=0;k<NM;k++){
    float xk=MK[k];
    float on=smoothstep(xk-.01,xk+.02,gp);
    vec2 m=Q2P(vec2(xk,B_(xk)));
    float sl=stroke(sdSeg(P,m,vec2(m.x,O.y-24.*sc)),1.2*sc)*dashm(m.y-P.y,5.*sc,4.*sc);
    col=mix(col,MUTED,sl*on*.8);
    col=mix(col,COPPER,square(P,m,6.*sc)*on);
  }
#endif
  col=mix(col,COPPER,stroke(cD(P,gp,1),3.2*sc)*step(.002,gp));
#if RING
  float xr=${F(s.ring ?? 0)}; vec2 c=Q2P(vec2(xr,B_(xr)));
  col=mix(col,IVORY,stroke(abs(length(P-c)-11.*sc),1.4*sc)*.9*smoothstep(xr,xr+.08,gp));
#endif
  fragColor=vec4(enc(col),1.);
}` };
};

/* contoured islands joined by Copper routes; a rising water level can take some under and reroute */
TYPES.islands = s => {
  const nodes = s.nodes, N = nodes.length;
  const edges = s.edges || (s.route || []).slice(1).map((n, i) => [s.route[i], n]);
  const sub = s.submerge || null, S = new Set(sub ? sub.nodes : []);
  const sb = sub ? sub.beat : 99, lvl = sub ? Math.max(...sub.nodes.map(i => nodes[i][3])) + .07 : .15;
  const reroute = sub && sub.reroute ? sub.reroute : [];
  const rb = s.routeBeat || 0, E = edges.length;
  const vis = i => S.has(i) ? 'o' : '1.';
  let isl = '', cen = '', ghost = '', cu = '', gates = '', marks = '';
  nodes.forEach((n, i) => {
    isl += `h=max(h,isl(w,vec2(${F(n[0])}*a,${F(n[1])}),${F(n[2])},${F(n[3])}));`;
    cen += `vec2 c${i}=Q2P(${V2(n)});`;
    marks += `{ float s=max(abs(P.x-c${i}.x),abs(P.y-c${i}.y)); col=mix(col,IVORY,stroke(abs(s-6.*sc),1.6*sc)*${vis(i)}); }`;
  });
  edges.forEach(([i, j], k) => {
    const v = S.has(i) || S.has(j) ? 'o' : '1.';
    cu += `{ float pk=sat(rin*${E}.-${k}.); cu=max(cu,stroke(sdSeg(P,c${i},mix(c${i},c${j},pk)),2.6*sc)*step(.001,pk)*${v}); }`;
    gates += `col=mix(col,COPPER,square(P,mix(c${i},c${j},.5),gs)*step(.5,sat(rin*${E}.-${k}.))*${v});`;
    if (v === 'o') ghost += `ghost=max(ghost,stroke(sdSeg(P,c${i},c${j}),1.2*sc)*dashm(length(P-c${i}),6.*sc,6.*sc)*(1.-o));`;
  });
  reroute.forEach(([i, j]) => {
    cu += `cu=max(cu,stroke(sdSeg(P,c${i},mix(c${i},c${j},bt(${sb}.))),2.6*sc)*step(.01,bt(${sb}.)));`;
    gates += `col=mix(col,COPPER,square(P,mix(c${i},c${j},.5),gs)*bt(${sb}.));`;
  });
  return { kind: '2d', rect: rectIslands, grain: .03, vig: 0, nodes, submerged: S, subBeat: sb, src: COMMON + DIAG + `
float isl(vec2 p, vec2 c, float r, float h){ vec2 d=(p-c)/r; return h*exp(-dot(d,d)); }
float Hf(vec2 q, float a){
  vec2 p=vec2(q.x*a,q.y);
  vec2 w=p+.05*(vec2(fbm(p*5.),fbm(p*5.+4.3))-.5);
  float h=0.; ${isl}
  return h+.035*(fbm(p*16.)-.5); }
void main(){
  vec2 P=gl_FragCoord.xy; float sc=uRes.y/1080.; vec2 q=P2Q(P);
  float a=(uRect.z-uRect.x)*uRes.x/((uRect.w-uRect.y)*uRes.y);
  vec3 col=CANVAS;
  float o=1.-bt(${sb}.);
  float W=.15+${F(lvl - .15)}*bt(${sb}.);
  float h=Hf(q,a);
  float frame=smoothstep(-.07,0.,q.x)*smoothstep(1.07,1.,q.x)*smoothstep(-.07,0.,q.y)*smoothstep(1.07,1.,q.y);
  if(h<W){
    float sp=10.*sc; float row=floor(P.y/sp);
    float wl=stroke(abs(fract(P.y/sp)-.5)*sp,1.*sc)*dashm(P.x+uTime*6.*sc+hash11(row)*300.*sc,30.*sc,16.*sc);
    col=mix(col,LINE,wl*(.22+.5*exp(-(W-h)*6.))*frame);
  } else {
    float lv=(h-W)/.075; float fw=max(fwidth(lv),1e-4);
    col=mix(col,LINE2,stroke(abs(fract(lv+.5)-.5)/fw,1.1)*.85);
  }
  col=mix(col,MUTED,stroke(abs(h-W)/max(fwidth(h),1e-5),1.7*sc)*frame);
  ${cen}
  float rin=${rb > 0 ? `bt(${rb}.)` : 'smoothstep(.4,2.2,uTime)'};
  float gs=5.*sc, ghost=0., cu=0.;
  ${ghost}
  col=mix(col,LINE2,ghost);
  ${cu}
  col=mix(col,COPPER,cu);
  ${gates}
  ${marks}
  fragColor=vec4(enc(col),1.);
}` };
};

/* sculptural spires in haze; Copper light reaches the high faces on the 'light' beat */
TYPES.spires = s => {
  const L = s.light ?? -1, seed = s.seed || 0;
  const LT = L >= 0 ? `bt(${L}.)` : '0.';
  return { kind: '3d', grain: .05, vig: .4, lightBeat: L,
    cam: (t, b, m) => ({ ro: [-.8 + m[0] * .6, 1.55 + m[1] * .25 + b * .12, -3.2 + Math.min(t, 90) * .02 + b * .5], ta: [3.0 + m[0] * .25, 4.1 + b * .25, 22], f: 1.75 }),
    src: COMMON + LAND_A + `
#define STEPS 220
const float STEPK=.32; const float TMAX=70.;
${AIR()}
float macro(vec2 p){
  float h=.35*vnoise(p*.18);
  h=smax(h,spire(p,vec2(4.2,22.),6.0,9.5,1.9),.8);
  h=smax(h,spire(p,vec2(7.8,25.),5.0,7.8,1.8),.8);
  h=smax(h,spire(p,vec2(1.4,27.),6.5,6.6,1.7),.8);
  h=smax(h,spire(p,vec2(11.,21.),4.5,5.8,1.8),.8);
  h=smax(h,spire(p,vec2(5.8,18.5),3.2,4.2,1.9),.6);
  h=smax(h,spire(p,vec2(14.,30.),8.,7.5,1.5),1.);
  h=smax(h,4.5*smoothstep(32.,44.,p.y)*(.6+.4*vnoise(p*.1)),1.);
  return h; }
float tH(vec2 p, int oct){ float m=macro(p); return m+(.25+.42*m)*(ridged(p*.55+vec2(${F(3.1 + seed * 7.3)},${F(1.7 + seed * 3.9)}),oct)-.35); }
float tM(vec2 p){ return tH(p,5); }
float tD(vec2 p){ return tH(p,8); }
float pSDF(vec3 p){ return 1e5; }
` + LAND_B + `
void main(){
  vec3 ro=uRo, rd=camRay(gl_FragCoord.xy);
  float isP; float t=march(ro,rd,TMAX,isP);
  vec3 col;
  if(t>TMAX){ col=sky(rd); t=TMAX*1.4; }
  else{
    vec3 p=ro+rd*t; vec3 n=tNormal(p.xz,t);
    float sh=softShadow(p+n*.03,LDIR);
    col=rockShade(p,n,sh,3.2);
    col+=COPPER*fissure(p,n,.35+.65*${LT})*5.;
    float hi=smoothstep(5.5,8.5,p.y)*sat(dot(n,normalize(vec3(-.7,.25,-.6))));
    col+=COPPER*hi*.9*${LT}*(.6+.4*sh);
  }
  col=atmos(col,ro,rd,t);
  fragColor=vec4(enc(tonemap(col*1.3)),1.);
}` };
};

/* a mountain flank with three terraces and a sea of cloud whose level is set per beat */
const CLOUD_GEO = (() => {
  const sp = [[9, 19, 11, 9.5, 1.3], [15.5, 15.5, 8, 7.6, 1.4], [4.5, 25, 8, 6, 1.4]];
  const macro = (x, z) => { let h = .6; for (const s of sp) h = smaxJS(h, spireJS(x, z, ...s), 1); return h; };
  const C = [[4.0, 12.4], [6.8, 13.2], [9.9, 14.8]];
  const H = C.map(c => macro(c[0], c[1]));
  return { sp, C, H };
})();
TYPES.cloudsea = s => {
  const { sp, C, H } = CLOUD_GEO, props = !!s.props;
  const levels = s.levels || [1], lamps = s.lamps || [[1, 0, 0]];
  const L = props ? [[C[0][0], H[0] + .6, C[0][1]], [C[1][0], H[1] + 1.06, C[1][1]], [C[2][0] + .5, H[2] + 1.38, C[2][1] + .12]]
    : C.map((c, i) => [c[0], H[i] + .56, c[1]]);
  const level = b => stepsJS(levels, b);
  return { kind: '3d', grain: .05, vig: .4, levels, lamps,
    wref: k => { const i = +String(k).replace('lamp', ''); return L[i] ? [L[i][0], L[i][1] + .25, L[i][2]] : null; },
    /* on portrait screens the copy fills the lower half, so look lower and lift the terraces clear of it */
    cam: (t, b, m) => { const ry = Math.max(3.2, level(b) + .9); return { ro: [-1.2 + m[0] * .5, ry + m[1] * .2, -5.5 + Math.min(t, 90) * .015], ta: [5.0 + m[0] * .2, 3.0 + (ry - 3.2) * .8 - (innerHeight > innerWidth ? 3.2 : 0), 12.5], f: 1.7 }; },
    src: COMMON + LAND_A + `
#define STEPS 200
const float STEPK=.34; const float TMAX=80.;
${AIR({ ldir: [.65, .48, -.35], gdir: [-.25, .10, 1], sun: [.90, .86, .81], skyH: [.066, .064, .062], glow: [.15, .14, .13], haze: [.054, .052, .050], hazeSun: [.105, .098, .092], dens: .022, fall: .20, sheet: 6.5, sheetY: 3 })}
const vec2 C0=${V2(C[0])},C1=${V2(C[1])},C2=${V2(C[2])};
const float H0=${F(H[0])},H1=${F(H[1])},H2=${F(H[2])};
const vec3 LP0=${V3(L[0])},LP1=${V3(L[1])},LP2=${V3(L[2])};
float macro(vec2 p){ float h=.6; ${sp.map(q => `h=smax(h,spire(p,vec2(${F(q[0])},${F(q[1])}),${F(q[2])},${F(q[3])},${F(q[4])}),1.);`).join('')} h=smax(h,4.8*smoothstep(30.,44.,p.y)*(.55+.45*vnoise(p*.11)),1.); return h; }
float ledge(float h, vec2 p, vec2 c, float r, float lh){ float m=smoothstep(r,r*.45,length((p-c)*vec2(1.,1.5))); return mix(h,lh,m); }
float tH(vec2 p, int oct){ float m=macro(p); float h=m+(.18+.3*m)*(ridged(p*.5+vec2(1.3,7.1),oct)-.35);
  h=ledge(h,p,C0,1.5,H0); h=ledge(h,p,C1,1.5,H1); h=ledge(h,p,C2,1.8,H2); return h; }
float tM(vec2 p){ return tH(p,5); }
float tD(vec2 p){ return tH(p,8); }
float cairn(vec3 p){
  float d=sdBox(p-vec3(0.,.12,0.),vec3(.28,.12,.24))-.03;
  d=min(d,sdBox(p-vec3(.02,.32,0.),vec3(.2,.09,.18))-.03);
  return min(d,sdBox(p-vec3(-.01,.47,.01),vec3(.12,.06,.11))-.025); }
float scaff(vec3 p){
  vec3 q=p-vec3(0.,.5,0.); vec3 a=abs(q);
  float d=sdBox(vec3(a.x-.36,q.y,a.z-.36),vec3(.022,.5,.022));
  float yy=q.y-(clamp(floor((q.y+.5)/.25+.5),0.,4.)*.25-.5);
  d=min(d,sdBox(vec3(q.x,yy,a.z-.36),vec3(.38,.016,.016)));
  d=min(d,sdBox(vec3(a.x-.36,yy,q.z),vec3(.016,.016,.38)));
  float dg=abs(dot(q.xy,normalize(vec2(1.4,-1.))));
  return min(d,max(sdBox(vec3(dg,0.,a.z-.36),vec3(.014,.6,.014)),max(a.x-.37,a.y-.5))); }
float fact(vec3 p){
  float d=sdBox(p-vec3(0.,.24,0.),vec3(.62,.24,.32));
  vec3 q=p-vec3(0.,.48,0.);
  float cx=q.x-clamp(floor(q.x/.413+.5),-1.,1.)*.413;
  float tooth=max(sdBox(vec3(cx,q.y-.11,q.z),vec3(.2065,.11,.32)),(q.y-.22)+(cx+.2065)*.53);
  d=min(d,tooth*.85);
  return min(d,sdCyl(p-vec3(.5,.66,.12),.06,.66)); }
float pSDF(vec3 p){
  vec3 q; float d=1e5;
${props ? `  q=p-vec3(C0.x,H0,C0.y); d=min(d,dot(q,q)<2.25?cairn(q):length(q)-1.);
  q=p-vec3(C1.x,H1,C1.y); d=min(d,dot(q,q)<4.?scaff(q):length(q)-1.5);
  q=p-vec3(C2.x,H2,C2.y); d=min(d,dot(q,q)<6.25?fact(q):length(q)-2.);`
  : `  q=p-vec3(C0.x,H0,C0.y); d=min(d,dot(q,q)<1.?cairnSmall(q):length(q)-.6);
  q=p-vec3(C1.x,H1,C1.y); d=min(d,dot(q,q)<1.?cairnSmall(q):length(q)-.6);
  q=p-vec3(C2.x,H2,C2.y); d=min(d,dot(q,q)<1.?cairnSmall(q):length(q)-.6);`}
  return d; }
float cloudH(vec2 p, float cl){ return cl+.26*(fbm3o(p*.33+vec2(uTime*.025,uTime*.01))-.5)+.08*(vnoise(p*1.5+uTime*.06)-.5); }
` + LAND_B + `
void main(){
  vec3 ro=uRo, rd=camRay(gl_FragCoord.xy);
  float isP; float t=march(ro,rd,TMAX,isP);
  float cl=${stepsGLSL(levels)};
  vec3 I=max(${stepsGLSL3(lamps)},vec3(0.));
  vec3 col;
  float tSolid=t;
  if(t>TMAX){ col=sky(rd); t=TMAX*1.4; }
  else{
    vec3 p=ro+rd*t;
    vec3 n=isP>.5?pNormal(p):tNormal(p.xz,t);
    float sh=softShadow(p+n*.03,LDIR);
    if(isP>.5){
      col=vec3(.035,.032,.03)*(SUNC*sat(dot(n,LDIR))*sh*3.+SKYA*(.6+.4*n.y));
${props ? `      vec3 fq=p-vec3(C2.x,H2,C2.y);
      if(abs(fq.z+.32)<.012&&fq.y>.08&&fq.y<.40&&abs(fq.x)<.58){
        float wx=abs(fract(fq.x*6.)-.5), wy=abs(fract(fq.y*8.)-.5);
        col+=COPPER*3.*step(wx,.18)*step(wy,.2)*I.z; }` : ''}
    } else {
      col=rockShade(p,n,sh,4.5);
      col+=COPPER*fissure(p,n,.1)*4.;
    }
    for(int i=0;i<3;i++){ vec3 lp=i==0?LP0:i==1?LP1:LP2; float li=i==0?I.x:i==1?I.y:I.z;
      vec3 dl=lp-p; col+=COPPER*li*sat(dot(n,normalize(dl)))*1.6/(1.+dot(dl,dl)*6.); }
  }
  float tc=1e5;
  if(rd.y<0.&&ro.y>cl){
    tc=(ro.y-(cl+.12))/(-rd.y);
    for(int i=0;i<4;i++){ vec3 cp=ro+rd*tc; tc=(ro.y-cloudH(cp.xz,cl))/(-rd.y); }
  }
  if(tc<t){
    vec3 cp=ro+rd*tc;
    float T=exp(-(t-tc)*1.4);
    vec2 e=vec2(.1,0.);
    vec3 cn=normalize(vec3(cloudH(cp.xz-e.xy,cl)-cloudH(cp.xz+e.xy,cl),2.*e.x,cloudH(cp.xz-e.yx,cl)-cloudH(cp.xz+e.yx,cl)));
    float dif=sat(dot(cn,LDIR)*.5+.5);
    float tex=fbm(cp.xz*.7+vec2(uTime*.03,0.));
    vec3 cc=mix(vec3(.03,.0295,.029),vec3(.19,.186,.182),dif*(.55+.6*tex));
    for(int i=0;i<3;i++){ vec3 lp=i==0?LP0:i==1?LP1:LP2; float li=i==0?I.x:i==1?I.y:I.z;
      float dd=length(cp.xz-lp.xz); cc+=COPPER*li*.9*exp(-dd*dd*1.2)*exp(-max(cl-lp.y,0.)*1.5)*step(lp.y,cl+.2); }
    col=mix(cc,col,T);
    t=tc;
  }
  col=atmos(col,ro,rd,t);
  for(int i=0;i<3;i++){ vec3 lp=i==0?LP0:i==1?LP1:LP2; float li=i==0?I.x:i==1?I.y:I.z;
    float subm=smoothstep(cl-.15,cl+.05,lp.y);
    col+=glowAt(ro,rd,lp,min(tSolid,tc),li*subm,1.); }
  fragColor=vec4(enc(tonemap(col*1.3)),1.);
}` };
};

/* a sea cliff of strata; a Copper seam marks one band; the camera can push in on a beat */
TYPES.strata = s => {
  const N = s.bands || 30, seam = s.seam ?? N - 1, push = s.push ?? 1, CH = 6, DIP = .035;
  const k = b => push >= 1 ? ease(sat(b - (push - 1))) : 0;
  return { kind: '3d', grain: .05, vig: .4, push, knocks: s.knocks !== false,
    wref: key => { const m = /^band:(\d+)$/.exec(key); if (!m) return null; const i = +m[1]; return [4.0, (i + .5) * CH / N - DIP * 4, .6]; },
    cam: (t, b, m) => { const kk = k(b), dr = Math.min(t, 90) * .01;
      return { ro: mixv([-4.5 + dr, 2.3, -12.5], [-1.5 + dr, 4.4, -8.5], kk).map((v, i) => v + (i === 0 ? m[0] * .5 : i === 1 ? m[1] * .2 : 0)), ta: mixv([.5 + dr, 2.9, 0], [3.0 + dr, 4.6, 0], kk), f: lerp(1.65, 2.0, kk) }; },
    src: COMMON + LAND_A + `
#define STEPS 170
const float STEPK=1.; const float TMAX=60.;
${AIR({ ldir: [.6, .42, -.68], gdir: [.6, .08, 1], sun: [.93, .89, .84], skya: [.044, .043, .042], skyH: [.060, .058, .056], glow: [.15, .14, .13], haze: [.050, .048, .046], hazeSun: [.10, .094, .088], dens: .020, fall: .25, sheet: 4.5, sheetY: 1.5, sea: [.0035, .0035, .0035] })}
const float CH=${F(CH)}, NB=${F(N)}, DIP=${F(DIP)};
float tM(vec2 p){ return -60.; }
float tD(vec2 p){ return -60.; }
float strat(vec2 xy){ return (xy.y+DIP*xy.x)/CH*NB; }
float recess(float k){ float i=floor(k), f=fract(k); float hard=hash11(i*3.17+1.3);
  float e=smoothstep(0.,.2,f)*smoothstep(1.,.8,f);
  return mix(.02,.02+.09*(1.-hard),e)*clamp(30./NB,1.,3.); }
float faceZ(vec2 xy){ return 2.2*fbm3o(xy*vec2(.06,.04)+3.)+.45*fbm3o(xy*vec2(.3,.4)+9.)+.3*fbm3o(vec2(xy.x*1.3,xy.y*.12)+4.)+recess(strat(xy))*(.6+.8*vnoise(vec2(xy.x*.15,1.7))); }
float pSDF(vec3 p){
  float dFace=faceZ(p.xy)-p.z;
  float dTop=p.y-(CH-DIP*p.x+.55*fbm3o(p.xz*.3+2.)-.2);
  float dSide=(-1.2+.9*fbm3o(vec2(p.z*.5,p.y*.35)+5.))-p.x;
  return max(dFace,max(dTop,dSide))*.75; }
` + LAND_B + `
void main(){
  vec3 ro=uRo, rd=camRay(gl_FragCoord.xy);
  float isP; float t=march(ro,rd,TMAX,isP);
  float ts=rd.y<0.?-ro.y/rd.y:1e5;
  vec3 col;
  if(ts<t&&ts<TMAX){ vec3 p=ro+rd*ts; vec3 rf; col=seaShade(p,rd,ts,rf); t=ts; }
  else if(t>TMAX){ col=sky(rd); t=TMAX*1.4; }
  else{
    vec3 p=ro+rd*t; vec3 n=pNormal(p);
    vec2 e=vec2(.012,0.); vec2 bs=vec2(2.,9.);
    float b0=fbm(p.xy*bs), bx=fbm((p.xy+e)*bs), by=fbm((p.xy+e.yx)*bs);
    n=normalize(n+vec3(-(bx-b0),-(by-b0)*.5,0.)*1.2*smoothstep(.6,.2,abs(n.y)));
    float sh=softShadow(p+n*.02,LDIR);
    float k=strat(p.xy); float i=floor(k), f=fract(k);
    float tone=hash11(i*7.31+.7);
    vec3 alb=mix(vec3(.019,.018,.017),vec3(.075,.072,.068),tone*tone*tone);
    alb=mix(alb,vec3(.30,.285,.26),smoothstep(.75,.95,n.y)*.85);
    alb*=.75+.5*vnoise(p.xy*vec2(1.5,14.));
    col=alb*(SUNC*sat(dot(n,LDIR))*sh*3.2+SKYA*(.5+.5*n.y));
    float seam=exp(-pow((k-${F(seam)})*CH/NB/.014,2.))*(.6+.4*vnoise(p.xy*vec2(3.,1.)+uTime*.2));
    col+=COPPER*seam*${push >= 1 ? `(1.4+2.6*bt(${push}.))` : '2.'};
    float bl=exp(-pow(min(f,1.-f)*CH/NB/.006,2.));
    col*=1.-.35*bl;
  }
  col=atmos(col,ro,rd,t);
  fragColor=vec4(enc(tonemap(col*1.3)),1.);
}` };
};

/* three survey beacons on three summits, lit on beats 1, 2 and 3; all three steady on beat 4 */
const BEACON = [[3.8, 5.0, 14.5, 7.0], [9.6, 7.2, 23.0, 8.0], [15.5, 5.6, 17.0, 6.5]];
TYPES.beacons = () => ({ kind: '3d', grain: .05, vig: .45,
  wref: k => { const m = /^b(\d)$/.exec(k); if (!m) return null; const b = BEACON[+m[1]]; return [b[0], b[1] + (m[1] === '1' ? 1.0 : .62), b[2]]; },
  /* on portrait screens the copy fills the lower half, so look lower and lift the summits clear of it */
  cam: (t, b, m) => ({ ro: [-2.6 + m[0] * .6, 2.1 + m[1] * .25, -5.2 + Math.min(t, 90) * .015 + b * .25], ta: [6.0 + m[0] * .2, innerHeight > innerWidth ? -1.2 : 4.3, 18], f: 1.75 }),
  src: COMMON + LAND_A + `
#define STEPS 200
const float STEPK=.32; const float TMAX=75.;
${AIR({ ldir: [-.55, .30, .75], gdir: [-.35, .06, 1], sun: [.55, .52, .48], skya: [.029, .028, .027], skyH: [.054, .052, .050], skyZ: [.004, .0039, .0038], glow: [.18, .155, .13], haze: [.040, .038, .036], hazeSun: [.10, .09, .08], dens: .034, fall: .24, sheet: 6, sheetY: 2.5 })}
${BEACON.map((b, i) => `const vec4 B${i}=vec4(${F(b[0])},${F(b[1])},${F(b[2])},${F(b[3])});`).join('\n')}
float macro(vec2 p){ float h=.3*vnoise(p*.2);
  h=smax(h,spire(p,B0.xz,B0.w,B0.y,1.5),.8);
  h=smax(h,spire(p,B1.xz,B1.w,B1.y,1.5),.8);
  h=smax(h,spire(p,B2.xz,B2.w,B2.y,1.5),.8);
  h=smax(h,5.*smoothstep(30.,42.,p.y)*(.6+.4*vnoise(p*.12)),1.);
  return h; }
float tH(vec2 p, int oct){ float m=macro(p);
  float s0=length(p-B0.xz), s1=length(p-B1.xz), s2=length(p-B2.xz);
  float s=min(min(s0,s1),s2);
  float h=m+(.2+.36*m)*smoothstep(.25,2.4,s)*(ridged(p*.55+5.,oct)-.35);
  h=mix(h,B0.y,smoothstep(.45,.22,s0)); h=mix(h,B1.y,smoothstep(.45,.22,s1)); h=mix(h,B2.y,smoothstep(.45,.22,s2));
  return h; }
float tM(vec2 p){ return tH(p,5); }
float tD(vec2 p){ return tH(p,8); }
float pSDF(vec3 p){ float d=1e5; vec3 q;
  q=p-B0.xyz; d=min(d,dot(q,q)<1.?cairnSmall(q):length(q)-.6);
  q=p-B1.xyz; d=min(d,dot(q,q)<1.?cairnSmall(q):length(q)-.6);
  q=p-B2.xyz; d=min(d,dot(q,q)<1.?cairnSmall(q):length(q)-.6);
  return d; }
` + LAND_B + `
void main(){
  vec3 ro=uRo, rd=camRay(gl_FragCoord.xy);
  float isP; float t=march(ro,rd,TMAX,isP);
  vec3 I=vec3(bt(1.)*(1.-.65*bt(2.)),bt(2.)*(1.-.65*bt(3.)),bt(3.));
  I=mix(I,vec3(.75),bt(4.));
  vec3 L0=B0.xyz+vec3(0.,.56,0.), L1=B1.xyz+vec3(0.,.56,0.), L2=B2.xyz+vec3(0.,.56,0.);
  vec3 col; float tS=t;
  if(t>TMAX){ col=sky(rd); t=TMAX*1.4; }
  else{
    vec3 p=ro+rd*t;
    vec3 n=isP>.5?pNormal(p):tNormal(p.xz,t);
    float sh=softShadow(p+n*.03,LDIR);
    col=isP>.5?vec3(.04,.037,.034)*(SUNC*sat(dot(n,LDIR))*sh*3.+SKYA):rockShade(p,n,sh,3.8);
    if(isP<.5) col+=COPPER*fissure(p,n,.12)*4.;
    for(int i=0;i<3;i++){ vec3 lp=i==0?L0:i==1?L1:L2; float li=i==0?I.x:i==1?I.y:I.z;
      vec3 dl=lp-p; col+=COPPER*li*sat(dot(n,normalize(dl))*.8+.2)*2.2/(1.+dot(dl,dl)*2.5); }
  }
  col=atmos(col,ro,rd,t);
  col+=glowAt(ro,rd,L0,tS,I.x,1.2)+glowAt(ro,rd,L1,tS,I.y,1.2)+glowAt(ro,rd,L2,tS,I.z,1.2);
  fragColor=vec4(enc(tonemap(col*1.3)),1.);
}` });

/* a stone lighthouse on a volcanic headland at dusk; the lamp and its beam are the only colour */
const LH = [3.4, 2.05, 6.2];
TYPES.lighthouse = () => ({ kind: '3d', grain: .05, vig: .45,
  wref: k => k === 'lamp' ? [LH[0], LH[1] + 1.6, LH[2]] : null,
  cam: (t, b, m) => ({ ro: [-5.2 + m[0] * .5 + Math.min(t, 90) * .012, 1.45 + m[1] * .18, -8.8 + b * .7], ta: [1.2 + m[0] * .15, 2.35, 6.0], f: 1.9 }),
  src: COMMON + LAND_A + `
#define STEPS 200
const float STEPK=.34; const float TMAX=80.;
${AIR({ ldir: [.70, .32, .62], gdir: [.40, .07, 1], sun: [.86, .82, .77], skya: [.039, .038, .037], skyH: [.070, .067, .064], skyZ: [.005, .0049, .0048], glow: [.20, .18, .16], haze: [.055, .053, .051], hazeSun: [.12, .11, .10], dens: .026, fall: .20, sheet: 6, sheetY: 2, sea: [.0045, .0043, .0041] })}
const vec3 LH=${V3(LH)};
const vec3 LAMP=LH+vec3(0.,1.25,0.);
float bump(vec2 p, vec2 c, vec2 r, float h, float k){ return h*pow(sat(1.-length((p-c)/r)),k); }
float macro(vec2 p){
  float h=-1.2;
  h=smax(h,bump(p,LH.xz,vec2(1.9,1.6),2.3,.7),.4);
  h=smax(h,bump(p,vec2(6.6,4.4),vec2(3.4,2.6),3.2,.9),.6);
  h=smax(h,bump(p,vec2(10.,2.6),vec2(4.5,3.5),4.6,1.),.7);
  h=smax(h,bump(p,vec2(8.5,9.5),vec2(3.5,3.),3.6,1.),.6);
  h=smax(h,spire(p,vec2(9.,22.),7.5,10.5,1.6),1.);
  h=smax(h,spire(p,vec2(14.,17.5),6.,8.2,1.6),1.);
  h=smax(h,spire(p,vec2(4.5,27.),8.,7.4,1.5),1.);
  h=smax(h,spire(p,vec2(19.,26.),9.,11.5,1.5),1.);
  return h; }
float tH(vec2 p, int oct){ float m=macro(p); float s=length(p-LH.xz);
  float h=m+(.22+.32*max(m,0.))*smoothstep(.35,1.4,s)*(ridged(p*.6+2.,oct)-.35);
  return mix(h,LH.y,smoothstep(.62,.3,s)); }
float tM(vec2 p){ return tH(p,5); }
float tD(vec2 p){ return tH(p,8); }
float lighthouse(vec3 p){ p-=LH;
  float d=sdCappedCone(p-vec3(0.,.56,0.),.56,.21,.135);
  d=min(d,sdCyl(p-vec3(0.,1.13,0.),.2,.022));
  d=min(d,sdCyl(p-vec3(0.,1.25,0.),.105,.1));
  return min(d,sdCappedCone(p-vec3(0.,1.41,0.),.06,.13,.02)); }
float pSDF(vec3 p){ vec3 q=p-LH; return dot(q,q)<4.?lighthouse(p):length(q)-1.6; }
vec3 beam(vec3 ro, vec3 rd, float tHit){
  float a=uTime*.5;
  vec3 bd=normalize(vec3(cos(a),-.035,sin(a)));
  vec3 w0=ro-LAMP; float b=dot(rd,bd), d=dot(rd,w0), e=dot(bd,w0);
  float den=1.-b*b; if(den<1e-4) return vec3(0.);
  float tv=max((b*e-d)/den,0.), sb=max((e-b*d)/den,0.);
  float dist=length((ro+rd*tv)-(LAMP+bd*sb));
  float w=.04+.045*sb;
  float I=exp(-dist*dist/(w*w))*exp(-sb*.1)*step(tv,tHit);
  float face=pow(max(dot(-rd,bd),0.),400.);
  return COPPER*(I*.45+face*.8); }
` + LAND_B + `
void main(){
  vec3 ro=uRo, rd=camRay(gl_FragCoord.xy);
  float isP; float t=march(ro,rd,TMAX,isP);
  float ts=rd.y<0.?-ro.y/rd.y:1e5;
  vec3 col;
  if(ts<t&&ts<TMAX){ vec3 p=ro+rd*ts; vec3 rf; col=seaShade(p,rd,ts,rf); col+=glowAt(p,rf,LAMP,1e5,.45,9.); t=ts; }
  else if(t>TMAX){ col=sky(rd); t=TMAX*1.4; }
  else{
    vec3 p=ro+rd*t;
    if(isP>.5){
      vec3 n=pNormal(p); float sh=softShadow(p+n*.02,LDIR);
      vec3 q=p-LH;
      vec3 alb=vec3(.20,.19,.175)*(q.y<.18?.45:1.);
      col=alb*(SUNC*sat(dot(n,LDIR))*sh*2.5+SKYA*(.6+.4*n.y));
      float room=step(1.15,q.y)*step(q.y,1.35)*step(length(q.xz),.112);
      col=mix(col,COPPER*5.+vec3(1.,.6,.3)*2.,room);
      vec3 dl=LAMP-p; col+=COPPER*1.2*sat(dot(n,normalize(dl)))/(1.+dot(dl,dl)*30.);
    } else {
      vec3 n=tNormal(p.xz,t); float sh=softShadow(p+n*.03,LDIR);
      col=rockShade(p,n,sh,3.5);
      col+=COPPER*fissure(p,n,.55)*4.;
      vec3 dl=LAMP-p; col+=COPPER*.8*sat(dot(n,normalize(dl)))/(1.+dot(dl,dl)*1.5);
    }
  }
  col=atmos(col,ro,rd,t);
  col+=beam(ro,rd,t)*(1.+.6*bt(1.));
  col+=glowAt(ro,rd,LAMP,t,1.,1.4);
  fragColor=vec4(enc(tonemap(col*1.3)),1.);
}` });

/* the essay's own Ash diagram, fetched from the essay page and drawn in over drifting smoke */
TYPES.diagram = s => ({ kind: '2d', grain: .035, vig: .25, focusBeat: s.focus ?? 1, src: COMMON + `
void main(){
  vec2 uv=gl_FragCoord.xy/uRes; vec2 q=uv*vec2(uRes.x/uRes.y,1.);
  float n=fbm(q*1.4+vec2(uTime*.018,uTime*.006));
  float m=fbm(q*3.6+n*1.6-vec2(uTime*.01,0.));
  vec3 col=CANVAS*(1.+.55*smoothstep(.4,.9,n*.55+m*.45))+vec3(.0025)*(1.-uv.y);
  fragColor=vec4(enc(col),1.);
}` });

/* ───────────────────────── procedural sound ─────────────────────────
   No audio files. Each scene type has its own bed; beats have cues; scene changes play the burn. */
const Sound = (() => {
  let ctx = null, on = false, scene = null, bed = null, collect = null, lastTick = 0;
  let master, bedBus, fxBus, analyser;
  const N = {}, R = Math.random, now = () => ctx.currentTime;
  const bt = btJS;
  function noiseBuffer(kind, seconds) {
    const sr = ctx.sampleRate, len = Math.floor(sr * seconds), X = 4096, buf = ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const g = new Float32Array(len + X);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, br = 0;
      for (let i = 0; i < len + X; i++) {
        const w = R() * 2 - 1;
        if (kind === 'white') g[i] = w * .5;
        else if (kind === 'pink') { b0 = .99886 * b0 + w * .0555179; b1 = .99332 * b1 + w * .0750759; b2 = .969 * b2 + w * .153852; b3 = .8665 * b3 + w * .3104856; b4 = .55 * b4 + w * .5329522; b5 = -.7616 * b5 - w * .016898; g[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * .5362) * .11; b6 = w * .115926; }
        else { br = (br + .02 * w) / 1.02; g[i] = br * 3.5; }
      }
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = i < X ? g[i] * (i / X) + g[len + i] * (1 - i / X) : g[i];
    }
    return buf;
  }
  function clickBuffer() { const sr = ctx.sampleRate, len = Math.floor(sr * .03), b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = (R() * 2 - 1) * Math.exp(-i / (sr * .004)); return b; }
  function impulse(sec, decay) { const sr = ctx.sampleRate, len = Math.floor(sr * sec), b = ctx.createBuffer(2, len, sr); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (R() * 2 - 1) * Math.pow(1 - i / len, decay); } return b; }
  const keep = n => { if (collect) collect.push(n); return n; };
  function src(kind, stopAt) { const s = ctx.createBufferSource(); s.buffer = N[kind]; s.loop = true; s.start(now(), R() * 4); if (stopAt) s.stop(stopAt); else keep(s); return s; }
  function osc(type, f) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.start(); return keep(o); }
  function filt(type, f, q = .7) { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; }
  function amp(v = 0) { const g = ctx.createGain(); g.gain.value = v; return g; }
  function pan(p = 0) { if (!ctx.createStereoPanner) return amp(1); const n = ctx.createStereoPanner(); n.pan.value = Math.max(-1, Math.min(1, p)); return n; }
  function chain(...n) { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); return n[n.length - 1]; }
  function lfo(f, depth, param) { const o = osc('sine', f); const g = amp(depth); o.connect(g); g.connect(param); return o; }
  function tone(f, when, { dur = 2.4, gain = .1, pan: p = 0, bright = 1 } = {}) {
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(); o1.frequency.value = f; o2.frequency.value = f * 2.756;
    const g = amp(0), g2 = amp(0); o1.connect(g); o2.connect(g2); g2.connect(g); chain(g, pan(p), fxBus);
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(gain, when + .008); g.gain.exponentialRampToValueAtTime(.0001, when + dur);
    g2.gain.setValueAtTime(.3 * bright, when); g2.gain.exponentialRampToValueAtTime(.0001, when + .4);
    [o1, o2].forEach(o => { o.start(when); o.stop(when + dur + .05); });
  }
  function crackle(when, p = 0, gain = .2, centre = 0) { const s = ctx.createBufferSource(); s.buffer = N.click; s.playbackRate.value = .6 + R(); chain(s, filt('bandpass', centre || 1600 + R() * 3600, 1.1), amp(gain * (.35 + R() * .65)), pan(p), fxBus); s.start(when); }
  function knock(when, { f = 180, gain = .05, pan: p = 0 } = {}) { tone(f, when, { dur: .35, gain, pan: p, bright: 1.6 }); crackle(when, p, gain * 1.2, 900); }
  function thump(when, { f0 = 64, f1 = 38, dur = 1.2, gain = .3 } = {}) { const o = ctx.createOscillator(); o.frequency.setValueAtTime(f0, when); o.frequency.exponentialRampToValueAtTime(f1, when + dur * .8); const g = amp(0); chain(o, g, fxBus); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(gain, when + .03); g.gain.exponentialRampToValueAtTime(.0001, when + dur); o.start(when); o.stop(when + dur + .05); }
  function swell(out, when, { gain = .3, cutoff = 160, dur = 3 } = {}) { const g = amp(0); chain(src('brown', when + dur + 1), filt('lowpass', cutoff), g, out); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(gain, when + .7); g.gain.setTargetAtTime(0, when + .9, dur * .25); }
  function whoomph(when, p = 0, gain = .35) {
    const lp = filt('lowpass', 150, .8), g = amp(0); chain(src('brown', when + 2.4), lp, g, pan(p), fxBus);
    lp.frequency.setValueAtTime(150, when); lp.frequency.exponentialRampToValueAtTime(1800, when + .25); lp.frequency.exponentialRampToValueAtTime(300, when + 1.6);
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(gain * 2.2, when + .12); g.gain.exponentialRampToValueAtTime(.0005, when + 2);
    thump(when, { f0: 90, f1: 45, dur: .8, gain: gain * .6 }); for (let i = 0; i < 10; i++) crackle(when + .05 + R() * .9, p + (R() - .5) * .2, .25);
  }
  function foghorn(when) { const lp = filt('lowpass', 360, .9), g = amp(0); chain(lp, g, fxBus); [[82.41, -4], [123.47, 3]].forEach(([f, d]) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; o.connect(lp); o.start(when); o.stop(when + 5); }); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(.06, when + .8); g.gain.setValueAtTime(.06, when + 2.6); g.gain.linearRampToValueAtTime(0, when + 4.8); }
  function wind(out, { level = .4, base = 420, gust = .5, whistle = 0 } = {}) {
    const g = amp(level), gg = amp(.6), bp = filt('bandpass', base, .55); g.connect(out);
    chain(src('pink'), filt('highpass', 110), bp, gg, g); lfo(.071, gust * .32, gg.gain); lfo(.163, gust * .18, gg.gain); lfo(.043, base * .35, bp.frequency);
    if (whistle) { const g2 = amp(whistle), b2 = filt('bandpass', 1150, 16); chain(src('white'), b2, g2, g); lfo(.09, 300, b2.frequency); lfo(.13, whistle * .9, g2.gain); }
    return g;
  }
  function drone(out, freqs, gains, { level = .05, cutoff = 300 } = {}) { const lp = filt('lowpass', cutoff, .6), g = amp(level); chain(lp, g, out); freqs.forEach((f, i) => { const o = osc(i % 2 ? 'triangle' : 'sine', f); o.detune.value = (i - 1) * 4; chain(o, amp(gains[i]), lp); }); return g; }
  function sea(out, { level = .5, period = [7, 10], bright = 950 } = {}) {
    const g = amp(level), lp = filt('lowpass', 280, .5), env = amp(.22); g.connect(out); chain(src('brown'), lp, env, g); chain(src('pink'), filt('lowpass', 650), amp(.06), g);
    let next = now() + .8;
    return { tick() { const n = now(); if (n < next) return; const p = period[0] + R() * (period[1] - period[0]); env.gain.setTargetAtTime(.85 + R() * .35, n, .7); env.gain.setTargetAtTime(.2, n + 2, p * .25); lp.frequency.setTargetAtTime(bright, n, .6); lp.frequency.setTargetAtTime(280, n + 2.1, p * .25); next = n + p; } };
  }
  function water(out, level = .3) {
    const g = amp(level), bp = filt('bandpass', 500, 1.2), env = amp(.08); g.connect(out); chain(src('brown'), bp, env, g); chain(src('pink'), filt('lowpass', 380), amp(.04), g);
    let next = now();
    return { tick() { const n = now(); if (n < next) return; env.gain.setTargetAtTime(.3 + R() * .4, n, .07); env.gain.setTargetAtTime(.05, n + .16, .22); bp.frequency.setTargetAtTime(330 + R() * 520, n, .08); next = n + .4 + R() * .9; } };
  }
  function fire(out, { rate = 12, gain = .18, pan: p = 0 } = {}) {
    const body = amp(0); chain(src('brown'), filt('lowpass', 170, .6), body, pan(p), out);
    let level = 0, next = 0;
    return { set(v) { level = v; body.gain.setTargetAtTime(.28 * v, now(), .3); },
      tick() { const n = now(); let guard = 0; while (level > .02 && next < n + .12 && guard++ < 40) { next = Math.max(next, n) - Math.log(1 - R()) / (rate * level); if (next < n + .12) crackle(next, p + (R() - .5) * .25, gain * Math.min(1, level + .2)); } } };
  }
  /* one bed per scene type: update(t, smoothed beat, beat) about 30 times a second; beat(b, prev) on each step */
  const TRIM = { motif: 1.25, diagram: 1.25, curves: 2.4, islands: 1.7, spires: .9, cloudsea: 1, strata: .72, beacons: 1.2, lighthouse: .72 };
  const BEDS = {
    motif() { const out = amp(0); drone(out, [55, 82.41], [.6, .25], { level: .05, cutoff: 220 }); chain(src('pink'), filt('highpass', 3200), amp(.01), out);
      const sg = amp(0), sb = filt('bandpass', 4200, .9); chain(src('white'), sb, sg, out); lfo(7, 900, sb.frequency); let ticked = false;
      return { out, update(t) { const p = t > .6 && t < 2.7 ? Math.sin(Math.PI * (t - .6) / 2.1) : 0; sg.gain.setTargetAtTime(p * .07, now(), .05); if (!ticked && t > 2.7) { ticked = true; if (t < 4) knock(now() + .02, { f: 520, gain: .03 }); } },
        beat(b, prev) { tone(b > prev ? 293.66 : 220, now(), { gain: .07, dur: 3 }); } }; },
    diagram(S) { const out = amp(0); drone(out, [55, 82.41], [.6, .25], { level: .05, cutoff: 220 }); chain(src('pink'), filt('highpass', 3200), amp(.01), out);
      const sg = amp(0), sb = filt('bandpass', 3800, .9); chain(src('white'), sb, sg, out); lfo(5, 700, sb.frequency);
      return { out, update(t) { const p = t > .5 && t < 3.1 ? Math.sin(Math.PI * (t - .5) / 2.6) : 0; sg.gain.setTargetAtTime(p * .06, now(), .05); },
        beat(b, prev) { if (b === S.focusBeat && b > prev) { tone(293.66, now(), { gain: .07, dur: 3.5 }); tone(440, now() + .1, { gain: .05, dur: 3.5 }); } else tone(220, now(), { gain: .05 }); } }; },
    curves(S) { const out = amp(0); const pad = drone(out, [146.83, 220, 261.63], [.2, .2, .15], { level: .035, cutoff: 650 }); lfo(.08, .012, pad.gain); chain(src('pink'), filt('highpass', 2600), amp(.008), out);
      let next = now() + .6; const scale = [293.66, 349.23, 440, 523.25, 587.33];
      return { out, update(t, b) { const n = now(), gp = S.progJS(b); if (n > next - .12) { const w = Math.max(n + .01, next); knock(w, { f: 150 + 70 * gp, gain: .04 + .035 * gp }); next = w + (1.7 - 1.25 * gp); } },
        beat(b, prev) { if (b > prev && b === S.beats - 1 && S.s.ring != null) [293.66, 440, 587.33].forEach((f, i) => tone(f, now() + i * .09, { gain: .065, dur: 4.5, pan: (i - 1) * .3 }));
          else if (b > prev) tone(scale[Math.min(b - 1, scale.length - 1)] || 293.66, now(), { gain: .09, dur: 2.8, pan: -.3 + b * .15 }); else tone(220, now(), { gain: .05 }); } }; },
    islands(S) { const out = amp(0), w = water(out, .3); drone(out, [65.41, 98], [.5, .2], { level: .03, cutoff: 260 });
      const notes = [196, 246.94, 293.66, 329.63, 392, 440], n0 = S.nodes.length; let step = 0, next = now() + .5;
      return { out, update(t, b, bi) { w.tick(); const n = now(); let guard = 0;
          while (next < n + .15 && guard++ < 10) { const i = step % n0; step++; if (bi >= S.subBeat && S.submerged.has(i)) continue; knock(Math.max(next, n + .01), { f: notes[i % notes.length], gain: .05, pan: S.nodes[i][0] * 1.4 - .7 }); next = Math.max(next, n) + .4; } },
        beat(b, prev) { if (b === S.subBeat && prev < b) { thump(now(), { f0: 58, f1: 34, dur: 2.4, gain: .26 }); swell(out, now(), { gain: .3, cutoff: 260 }); } else tone(220, now(), { gain: .05 }); } }; },
    spires(S) { const out = amp(0); wind(out, { level: .55, base: 480, gust: .8, whistle: .045 }); chain(src('brown'), filt('lowpass', 90), amp(.22), out);
      const sw = drone(out, [73.42, 110, 146.83], [.5, .3, .18], { level: 0, cutoff: 520 }), f = fire(out, { rate: 3, gain: .1, pan: .2 }), L = S.lightBeat;
      return { out, update(t, b) { const l = L >= 0 ? bt(b, L) : 0; sw.gain.setTargetAtTime(.1 * l, now(), .4); f.set(.2 + .8 * l); f.tick(); },
        beat(b, prev) { if (b === L && prev < b) thump(now(), { f0: 55, f1: 40, dur: 2.6, gain: .2 }); else tone(220, now(), { gain: .05 }); } }; },
    cloudsea(S) { const out = amp(0); wind(out, { level: .42, base: 380, gust: .6, whistle: .02 });
      const tide = amp(.1), tlp = filt('lowpass', 210, .4); chain(src('brown'), tlp, tide, out); lfo(.11, .04, tide.gain); const air = amp(.04); chain(src('pink'), filt('bandpass', 900, .5), air, out);
      const lv = b => stepsJS(S.levels, b), l0 = S.levels[0];
      return { out, update(t, b) { const x = Math.max(0, lv(b) - l0) / 2; tide.gain.setTargetAtTime(.1 + .08 * x, now(), .5); tlp.frequency.setTargetAtTime(210 + 55 * x, now(), .6); air.gain.setTargetAtTime(.04 + .015 * x, now(), .5); },
        beat(b, prev) { const d = (S.levels[b] ?? 0) - (S.levels[prev] ?? 0);
          if (d > .05) { thump(now() + .15, { f0: 50, f1: 30, dur: 2.8, gain: .22 }); swell(out, now(), { gain: .24, cutoff: 150 }); }
          else if (d < -.05) { tone(196, now(), { gain: .05, dur: 3 }); tone(293.66, now() + .25, { gain: .05, dur: 3 }); }
          else tone(196, now(), { gain: .05 }); } }; },
    strata(S) { const out = amp(0), s = sea(out, { level: .55, period: [7, 11], bright: 1100 }); wind(out, { level: .28, base: 520, gust: .5 }); let next = now() + 1;
      return { out, update(t, b, bi) { s.tick(); const n = now(); if (S.knocks && bi < S.push && n > next - .12) { const w = Math.max(n + .01, next); knock(w, { f: 165, gain: .04, pan: (R() - .5) * .3 }); next = w + 1.5; } },
        beat(b, prev) { const n = now(); if (b === S.push && prev < b && S.knocks) for (let i = 0; i < 9; i++) knock(n + .1 + i * .16 * Math.pow(.9, i), { f: 220 + i * 18, gain: .035, pan: -.4 + i * .1 });
          else if (b > prev && b === S.beats - 1) thump(n, { f0: 66, f1: 40, dur: 2, gain: .2 }); else tone(220, n, { gain: .05 }); } }; },
    beacons() { const out = amp(0); wind(out, { level: .3, base: 340, gust: .45 }); drone(out, [49, 73.42], [.5, .25], { level: .035, cutoff: 240 });
      const P = [-.1, .1, .5], fires = P.map(p => fire(out, { rate: 14, gain: .15, pan: p }));
      return { out, update(t, b) { const I = [bt(b, 1) * (1 - .65 * bt(b, 2)), bt(b, 2) * (1 - .65 * bt(b, 3)), bt(b, 3)].map(v => lerp(v, .75, bt(b, 4))); fires.forEach((f, i) => { f.set(I[i]); f.tick(); }); },
        beat(b, prev) { if (b > prev && b >= 1 && b <= 3) whoomph(now(), P[b - 1]); else if (b === 4 && prev === 3) [146.83, 220, 293.66].forEach((f, i) => tone(f, now() + i * .1, { gain: .055, dur: 4 })); else tone(196, now(), { gain: .05 }); } }; },
    lighthouse(S) { const out = amp(0), s = sea(out, { level: .6, period: [8, 12], bright: 950 }); wind(out, { level: .32, base: 420, gust: .6, whistle: .02 });
      const hum = drone(out, [110, 164.81, 220], [.5, .25, .12], { level: 0, cutoff: 420 }), lamp = [LH[0], LH[1] + 1.25, LH[2]]; let horn = now() + 7;
      return { out, update(t, b) { s.tick(); const a = t * .5, bd = norm([Math.cos(a), -.035, Math.sin(a)]), c = S.cam(t, b, [0, 0]);
          hum.gain.setTargetAtTime(.09 * Math.pow(Math.max(0, dot(bd, norm(sub(c.ro, lamp)))), 6), now(), .12); if (now() > horn) { foghorn(now() + .05); horn = now() + 22 + R() * 8; } },
        beat(b, prev) { if (b === 1 && prev === 0) { tone(146.83, now(), { gain: .06, dur: 5 }); tone(220, now() + .12, { gain: .05, dur: 5 }); } else tone(196, now(), { gain: .05 }); } }; },
  };
  /* the toolkit handed to an essay's own sound beds (VisualEssay.define, def.bed(kit, scene)) */
  const KIT = { get ctx() { return ctx; }, get fx() { return fxBus; }, get noise() { return N; }, now: () => ctx.currentTime, R, keep,
    src, osc, filt, amp, pan, chain, lfo, tone, crackle, knock, thump, swell, whoomph, foghorn, wind, drone, sea, water, fire, bt: btJS, lerp, sat, smooth };
  function burn() {
    const t = now(), D = 1.7;
    const ig = amp(0); chain(src('white', t + .4), filt('highpass', 2600), ig, fxBus); ig.gain.setValueAtTime(0, t); ig.gain.linearRampToValueAtTime(.1, t + .01); ig.gain.exponentialRampToValueAtTime(.0005, t + .25);
    const bp = filt('bandpass', 260, .9), rg = amp(0), rp = pan(-.8); chain(src('pink', t + D + .4), bp, rg, rp, fxBus);
    bp.frequency.setValueAtTime(260, t); bp.frequency.exponentialRampToValueAtTime(2300, t + D * .85);
    rg.gain.setValueAtTime(0, t); rg.gain.linearRampToValueAtTime(.42, t + .45); rg.gain.setValueAtTime(.42, t + D * .6); rg.gain.exponentialRampToValueAtTime(.001, t + D + .25);
    if (rp.pan) { rp.pan.setValueAtTime(-.8, t); rp.pan.linearRampToValueAtTime(.8, t + D); }
    const body = amp(0); chain(src('brown', t + D + .4), filt('lowpass', 220), body, fxBus); body.gain.setValueAtTime(0, t); body.gain.linearRampToValueAtTime(.3, t + .5); body.gain.exponentialRampToValueAtTime(.001, t + D + .2);
    for (let i = 0; i < 48; i++) { const u = Math.pow(R(), .85); crackle(t + .08 + u * D * .95, -.8 + 1.6 * u + (R() - .5) * .3, .12 + .22 * Math.sin(Math.PI * u)); }
    thump(t + D * .72, { f0: 62, f1: 38, dur: 1.5, gain: .3 });
  }
  function init() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    ctx = new AC(); N.white = noiseBuffer('white', 5); N.pink = noiseBuffer('pink', 7); N.brown = noiseBuffer('brown', 7); N.click = clickBuffer();
    master = amp(0); const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = .01; comp.release.value = .25;
    chain(master, filt('lowpass', 9000, .5), comp, ctx.destination); analyser = ctx.createAnalyser(); analyser.fftSize = 2048; comp.connect(analyser);
    const verb = ctx.createConvolver(); verb.buffer = impulse(3.4, 2.8); const verbIn = amp(1); chain(verbIn, verb, filt('lowpass', 2600), amp(.9), master);
    bedBus = amp(1); bedBus.connect(master); const bs = amp(.22); bedBus.connect(bs); bs.connect(verbIn);
    fxBus = amp(1); fxBus.connect(master); const fs = amp(.5); fxBus.connect(fs); fs.connect(verbIn);
    document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (on) ctx.resume(); });
    return true;
  }
  function switchBed(S, delay) {
    const t = now();
    if (bed) { const old = bed; old.out.gain.cancelScheduledValues(t); old.out.gain.setTargetAtTime(0, t, .45); setTimeout(() => old.kill(), 3500); }
    bed = null; const make = S && (S.bed ? () => S.bed(KIT, S) : BEDS[S.type]); if (!make) return;
    collect = []; const b = make(S); b.nodes = collect; collect = null;
    b.kill = () => { b.nodes.forEach(n => { try { n.stop(); } catch (e) { /* already stopped */ } }); try { b.out.disconnect(); } catch (e) { /* already gone */ } };
    b.out.connect(bedBus); b.out.gain.setValueAtTime(0, t); b.out.gain.setTargetAtTime(S.trim ?? TRIM[S.type] ?? 1, t + delay, .55);
    b.scene = S; bed = b;
  }
  function setOn(v) {
    if (v === on) return on;
    if (!ctx && !init()) return false;
    on = v;
    if (on) { if (ctx.resume) ctx.resume(); if (!bed || bed.scene !== scene) switchBed(scene, 0); master.gain.setTargetAtTime(.4, now(), .4); }
    else { master.gain.setTargetAtTime(0, now(), .25); setTimeout(() => { if (!on && ctx.suspend) ctx.suspend(); }, 1200); }
    return on;
  }
  return {
    setOn,
    poke() { if (ctx && on && ctx.state !== 'running' && ctx.resume) ctx.resume(); },
    scene(S, viaTransition) { scene = S; if (on) switchBed(S, viaTransition ? .75 : 0); },
    transition() { if (on) burn(); },
    beat(b, prev) { if (on && bed) bed.beat(b, prev); },
    update(t, b, bi) { if (!on || !bed) return; const n = performance.now(); if (n - lastTick < 33) return; lastTick = n; bed.update(t, b, bi); },
    level() { if (!analyser) return null; const d = new Float32Array(analyser.fftSize); analyser.getFloatTimeDomainData(d); let s = 0, pk = 0; for (const v of d) { s += v * v; pk = Math.max(pk, Math.abs(v)); } return { rms: Math.sqrt(s / d.length), peak: pk, time: ctx.currentTime }; },
  };
})();

/* ───────────────────────── the runtime ───────────────────────── */
const CL_MARK = '<svg viewBox="-16 -16 132 132" aria-hidden="true"><g fill="none" stroke="#C4521E"><path d="M10,0V100M20,0V100M30,0V100M40,0V100M60,0V100M70,0V100M80,0V100M90,0V100M0,10H100M0,20H100M0,30H100M0,40H100M0,60H100M0,70H100M0,80H100M0,90H100" stroke-width="0.6" stroke-opacity="0.26"/><path d="M50,0V100M0,50H100M100,0V100M0,0H100" stroke-width="0.9" stroke-opacity="0.42"/></g><path d="M0,0 V100 H100" fill="none" stroke="#F3EDE4" stroke-width="3.2"/><path d="M0,100 C18.75,13.83 52.68,3.19 100,0" fill="none" stroke="#F3EDE4" stroke-width="3.2"/><rect x="26.90" y="17.84" width="13" height="13" fill="#C4521E"/><path d="M63.77 90.52Q53.03 90.52 53.03 75Q53.03 59.48 63.77 59.48Q65.62 59.48 67.03 60Q68.46 60.52 69.53 61.38Q70.6 62.24 71.36 63.39Q72.11 64.56 72.63 65.85L70.44 66.83Q70.01 65.76 69.42 64.81Q68.84 63.87 68.05 63.18Q67.25 62.49 66.2 62.1Q65.15 61.72 63.77 61.72Q59.73 61.72 57.76 64.66Q55.77 67.61 55.77 72.98V77.02Q55.77 82.39 57.76 85.33Q59.73 88.28 63.77 88.28Q65.15 88.28 66.2 87.9Q67.25 87.51 68.05 86.82Q68.84 86.13 69.42 85.21Q70.01 84.28 70.44 83.17L72.63 84.15Q72.11 85.44 71.36 86.61Q70.6 87.76 69.53 88.62Q68.46 89.48 67.03 90Q65.62 90.52 63.77 90.52Z" fill="#F3EDE4"/><path d="M78.72 90V60H81.3V87.76H96V90Z" fill="#F3EDE4"/></svg>';

function start(config) {
  const back = config.back || '../';
  const $ = s => document.querySelector(s);
  const ui = $('#ui');
  if (!ui) { console.error('Visual essay: no #ui element with slides'); return; }
  document.body.insertAdjacentHTML('afterbegin', '<canvas id="stage" aria-hidden="true"></canvas>');
  document.body.insertAdjacentHTML('beforeend', `
<div id="hud">
  <a class="brand" id="back" href="${back}">${CL_MARK}<span class="back-l">← Back to the essay</span><span class="back-s">← Essay</span></a>
  <div class="nav">
    <span id="folio"></span>
    <div class="prog" id="prog" aria-hidden="true"></div>
    <button class="hb" id="bSound" type="button" aria-pressed="true">Sound on</button>
    <button class="hb" id="bFull" type="button">Full screen</button>
    <button class="hb arrow" id="bPrev" type="button" aria-label="Previous">←</button>
    <button class="hb arrow" id="bNext" type="button" aria-label="Next">→</button>
  </div>
</div>
<div id="hint">→ or click to continue · ← to go back · M to mute</div>
<p id="nogl">This browser couldn't start WebGL 2, so the scenes are hidden. The words still work.</p>
<p class="sr" id="live" aria-live="polite"></p>
<div id="loader"><div class="ld"><p>Opening the essay</p><div class="bar"><i id="ldBar"></i></div></div></div>`);

  /* if the essay can't open, say so in the loader instead of leaving it up */
  const failOpen = () => { const ld = $('#loader .ld'); if (ld) ld.innerHTML = `<p>The essay couldn't open. Reload the page to try again.</p><a href="${back}">← Back to the essay</a>`; };
  let SCENES, slides;
  try {
    SCENES = config.scenes.map(s => {
      const make = TYPES[s.type];
      if (!make) throw new Error(`Visual essay: unknown scene type "${s.type}" in scene "${s.id}"`);
      const def = make(s);
      return Object.assign({ beats: 1, name: s.id }, def, { id: s.id, type: s.type, name: s.name || s.id, beats: s.beats || def.beats || 1, s });
    });
    slides = SCENES.map(S => { const el = ui.querySelector(`[data-scene="${S.id}"]`); if (!el) throw new Error(`Visual essay: no slide for scene "${S.id}"`); el.dataset.type = S.type; return el; });
  } catch (e) { failOpen(); throw e; }
  const canvas = $('#stage'), hint = $('#hint');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const prog = $('#prog');
  SCENES.forEach(() => { const i = document.createElement('i'); i.appendChild(document.createElement('b')); prog.appendChild(i); });

  let W = innerWidth, H = innerHeight;
  let cur = 0, beat = 0, bFrom = 0, bTo = 0, bT0 = -10, clock = 0, sceneT = 0;
  let trans = null, mouse = [0, 0], mouseT = [0, 0], testMode = false;
  const TRANS_DUR = reduced ? .9 : 1.7, BEAT_DUR = reduced ? .9 : 1.5;
  const beatVal = () => bFrom + (bTo - bFrom) * ease(sat((clock - bT0) / BEAT_DUR));
  /* reduced motion keeps the dissolves but drops camera drift and pointer parallax */
  const camOf = (S, t, b) => S.cam(reduced ? 6 : t, b, reduced ? [0, 0] : mouse);
  const frozen = t => reduced ? Math.max(t, 6) : t;

  function camBasis(ro, ta) { const f = norm(sub(ta, ro)); const r = norm(cross([0, 1, 0], f)); return { f, r, u: cross(f, r) }; }
  function project(w, c) { const d = sub(w, c.ro), B = camBasis(c.ro, c.ta), z = dot(d, B.f); if (z < .05) return null; const s = Math.max(W * .75, Math.min(H, W * 1.05)); return [(dot(d, B.r) / z * c.f * s + W) / 2, H - (dot(d, B.u) / z * c.f * s + H) / 2]; }
  function fitTag(el, x) { const r = el.classList.contains('a-r'), l = el.classList.contains('a-l'); if (!r && !l) return; const w = el.offsetWidth; el.classList.toggle('fl', r && x + w + 24 > W && x - w - 24 >= 0); el.classList.toggle('fr', l && x - w - 24 < 0 && x + w + 24 <= W); }
  /* where a label would cover another, move it below its point, further below, or above */
  const overlaps = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
  function resolveTags(sec) {
    const i0 = slides.indexOf(sec); if (i0 >= 0 && SCENES[i0].kind === '2d') sec.querySelectorAll('.tag.off').forEach(t => t.classList.remove('off'));
    const live = t => (!t.dataset.b || t.classList.contains('shown')) && !t.classList.contains('off');
    const fixed = [...sec.querySelectorAll('.tag.bare')].filter(live).map(t => t.getBoundingClientRect());
    /* the visible lines of copy are obstacles too */
    sec.querySelectorAll('.copy :is(.eyebrow,.claim,.lead,.body,.q,.cite,.steps li,a.read)').forEach(e => { if (!e.closest('[data-b]:not(.shown)')) fixed.push(e.getBoundingClientRect()); });
    const placed = [...fixed];
    for (const t of [...sec.querySelectorAll('.tag:not(.bare)')].filter(live)) {
      t.classList.remove('alt-b', 'alt-b2', 'alt-t');
      let r = t.getBoundingClientRect();
      const bad = q => placed.some(p => overlaps(p, q)) || q.left < 0 || q.right > W;
      if (bad(r)) for (const c of ['alt-b', 'alt-b2', 'alt-t']) { t.classList.add(c); const q = t.getBoundingClientRect(); if (!bad(q)) { r = q; break; } t.classList.remove(c); }
      placed.push(t.getBoundingClientRect());
    }
    /* on phones, a 2D label that would still cover the copy gives way to it; the copy carries the same point */
    const i = slides.indexOf(sec), cp = sec.querySelector('.copy');
    if (i >= 0 && SCENES[i].kind === '2d' && cp) {
      const c = cp.getBoundingClientRect();
      sec.querySelectorAll('.tag:not(.bare)').forEach(t => t.classList.toggle('off', W < H && overlaps(t.getBoundingClientRect(), c)));
    }
  }
  const rectNow = S => S.rectNow || (S.rect ? S.rect(W, H) : { x0: 0, y0: 0, x1: W, y1: H });
  function layoutDiagram(i) {
    const S = SCENES[i], sec = slides[i]; if (!S.rect) return;
    const r = S.rect(W, H);
    if (W < H && S.type !== 'motif') { const cp = sec.querySelector('.copy.top'); if (cp) { const bot = cp.getBoundingClientRect().bottom + 46; if (bot > r.y0) r.y0 = Math.min(bot, r.y1 - 150); } }
    S.rectNow = r;
    sec.style.setProperty('--pw', (r.x1 - r.x0) + 'px');
    sec.querySelectorAll('[data-q]').forEach(el => {
      const [qx, qy] = el.dataset.q.split(',').map(Number);
      /* on portrait screens the cover block sits under the motif at full width, clear of the axis labels */
      if (el.classList.contains('cover-block') && W < H) { el.style.left = r.x0 + 'px'; el.style.top = (r.y1 + 40) + 'px'; el.style.width = (r.x1 - r.x0) + 'px'; return; }
      el.style.left = (r.x0 + qx * (r.x1 - r.x0)) + 'px'; el.style.top = (r.y1 - qy * (r.y1 - r.y0)) + 'px';
      if (el.dataset.qw) el.style.width = (parseFloat(el.dataset.qw) * (r.x1 - r.x0)) + 'px';
      fitTag(el, r.x0 + qx * (r.x1 - r.x0));
    });
    resolveTags(sec);
  }
  function placeWorldLabels(i, c) {
    const S = SCENES[i]; let copyTop = Infinity;
    if (W < H) { const cp = slides[i].querySelector('.copy'); if (cp) copyTop = cp.getBoundingClientRect().top; }
    slides[i].querySelectorAll('[data-wref]').forEach(el => {
      const w = S.wref && S.wref(el.dataset.wref), p = w && project(w, c);
      const off = !p || p[0] < 8 || p[0] > W - 8 || p[1] < 8 || p[1] > H - 60;
      el.classList.toggle('off', off);
      if (p) { el.style.left = p[0] + 'px'; el.style.top = p[1] + 'px'; fitTag(el, p[0]); }
      /* on phones, hide a label only when its box would run into the copy */
      if (p && !off && copyTop < Infinity) el.classList.toggle('off', el.getBoundingClientRect().bottom > copyTop - 6);
    });
    resolveTags(slides[i]);
  }
  function syncBeats() {
    slides.forEach((sec, i) => {
      const on = i === cur; sec.classList.toggle('on', on); sec.setAttribute('aria-hidden', on ? 'false' : 'true');
      sec.querySelectorAll('[data-b]').forEach(el => { const b = +el.dataset.b, u = el.dataset.until !== undefined ? +el.dataset.until : Infinity; el.classList.toggle('shown', on && beat >= b && beat < u); });
      const ds = sec.querySelector('.diagram-stage'); if (ds) ds.classList.toggle('focus', on && beat >= (SCENES[i].focusBeat ?? 1));
    });
    if (SCENES[cur].kind === '2d') resolveTags(slides[cur]);
    $('#folio').textContent = `${String(cur + 1).padStart(2, '0')} / ${String(SCENES.length).padStart(2, '0')}`;
    [...prog.children].forEach((el, i) => { el.classList.toggle('cur', i === cur); el.firstChild.style.transform = `scaleX(${i < cur ? 1 : i === cur ? (beat + 1) / SCENES[i].beats : 0})`; });
  }
  const announce = () => { $('#live').textContent = `Scene ${cur + 1} of ${SCENES.length}: ${SCENES[cur].name}`; };
  const setHash = () => { try { history.replaceState(null, '', location.pathname + location.search + '#' + SCENES[cur].id); } catch (e) { /* the frame may refuse; the essay still works */ } };

  function setBeat(b, snap) { bFrom = snap ? b : beatVal(); bTo = b; bT0 = snap ? -10 : clock; beat = b; syncBeats(); }
  function go(i, b, opts = {}) {
    i = Math.max(0, Math.min(SCENES.length - 1, i));
    if (i === cur) { setBeat(b, opts.snap); return; }
    if (!opts.snap && gl) trans = { from: cur, fromT: sceneT, fromBeat: beatVal(), start: clock };
    cur = i; sceneT = 0; setBeat(b, true);
    if (SCENES[i].kind === '2d') layoutDiagram(i);
    announce(); setHash();
    Sound.scene(SCENES[i], !opts.snap); if (!opts.snap) Sound.transition();
  }
  function next() { dismissHint(); const S = SCENES[cur], p = beat; if (beat < S.beats - 1) { setBeat(beat + 1); Sound.beat(beat, p); } else if (cur < SCENES.length - 1) go(cur + 1, 0); }
  function prev() { dismissHint(); const p = beat; if (beat > 0) { setBeat(beat - 1); Sound.beat(beat, p); } else if (cur > 0) go(cur - 1, SCENES[cur - 1].beats - 1); }
  let hintTimer = 0;
  function dismissHint() { hint.classList.remove('show'); clearTimeout(hintTimer); }

  let wantSound = true, audioUnlocked = false;
  try { wantSound = localStorage.getItem('ash-deck-sound') !== 'off'; } catch (e) { /* storage blocked: keep the default */ }
  function syncSound() { const b = $('#bSound'); b.setAttribute('aria-pressed', String(wantSound)); b.textContent = wantSound ? 'Sound on' : 'Sound off'; if (audioUnlocked) Sound.setOn(wantSound); }
  function toggleSound() { wantSound = !wantSound; audioUnlocked = true; try { localStorage.setItem('ash-deck-sound', wantSound ? 'on' : 'off'); } catch (e) { /* storage blocked */ } syncSound(); }
  /* browsers only allow audio after the visitor interacts, so sound starts on the first click, tap or key press */
  function unlockAudio(e) {
    if (audioUnlocked) { Sound.poke(); return; }
    if (e.target && e.target.closest && e.target.closest('#bSound')) return;
    if (e.type === 'keydown' && (e.key === 'm' || e.key === 'M')) return;
    audioUnlocked = true; syncSound();
  }
  ['pointerdown', 'keydown', 'touchend'].forEach(t => addEventListener(t, unlockAudio, { capture: true }));
  function toggleFull() { try { if (document.fullscreenElement) document.exitFullscreen(); else { const p = document.documentElement.requestFullscreen?.(); if (p && p.catch) p.catch(() => {}); } } catch (e) { /* not available in this view */ } }

  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (k === 'ArrowRight' || k === 'PageDown' || k === ' ' || k === 'Enter') { if (k === 'Enter' && e.target.closest('a,button')) return; e.preventDefault(); next(); }
    else if (k === 'ArrowLeft' || k === 'PageUp' || k === 'Backspace') { e.preventDefault(); prev(); }
    else if (k === 'Home') go(0, 0);
    else if (k === 'End') go(SCENES.length - 1, SCENES[SCENES.length - 1].beats - 1);
    else if (k === 'f' || k === 'F') toggleFull();
    else if (k === 'm' || k === 'M') toggleSound();
  });
  let down = null;
  addEventListener('pointerdown', e => { if (e.target.closest('a,button')) return; down = { x: e.clientX, y: e.clientY }; });
  addEventListener('pointerup', e => {
    if (!down || e.target.closest('a,button')) { down = null; return; }
    const dx = e.clientX - down.x, dy = e.clientY - down.y; down = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { dx < 0 ? next() : prev(); return; }
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) { e.clientX < W * .33 ? prev() : next(); }
  });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mouseT = [(e.clientX / W) * 2 - 1, -((e.clientY / H) * 2 - 1)]; });
  $('#bNext').addEventListener('click', next); $('#bPrev').addEventListener('click', prev);
  $('#bFull').addEventListener('click', toggleFull); $('#bSound').addEventListener('click', toggleSound);
  addEventListener('hashchange', () => { const i = SCENES.findIndex(s => '#' + s.id === location.hash); if (i >= 0 && i !== cur) go(i, 0); });

  /* the essay's Ash diagram, taken from the essay page so it stays in step with the site */
  if (SCENES.some(S => S.type === 'diagram')) {
    fetch(back).then(r => r.ok ? r.text() : Promise.reject(r.status)).then(html => {
      const svg = new DOMParser().parseFromString(html, 'text/html').querySelector('.article-diagram svg');
      if (!svg) return;
      svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      slides.forEach((sec, i) => { if (SCENES[i].type !== 'diagram') return; const st = sec.querySelector('.diagram-stage'); if (st) st.appendChild(document.importNode(svg, true)); });
    }).catch(() => { /* the copy still carries the scene */ });
  }

  /* WebGL */
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  const QUALITY = [1.25, 1.0, .85, .72, .6, .5, .42];
  let qLevel = coarse ? 3 : (devicePixelRatio || 1) >= 2 ? 2 : 1, qCeil = 0;
  let post = null, targets = [], vao = null;
  const UNI = ['uRes', 'uTime', 'uBeat', 'uRect', 'uRo', 'uTa', 'uFocal', 'uK'];
  const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  function program(fs, name) { const p = gl.createProgram(), v = compile(gl.VERTEX_SHADER, VERT), f = compile(gl.FRAGMENT_SHADER, fs); gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p); return { p, v, f, name, u: null }; }
  function finish(P, names) {
    if (!gl.getProgramParameter(P.p, gl.LINK_STATUS)) { console.error(`Shader "${P.name}" failed:`, gl.getShaderInfoLog(P.f) || gl.getProgramInfoLog(P.p)); return false; }
    P.u = {}; names.forEach(n => P.u[n] = gl.getUniformLocation(P.p, n)); return true;
  }
  function makeTarget() {
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return { tex, fb: gl.createFramebuffer(), w: 0, h: 0 };
  }
  function ensure(T, w, h) {
    w = Math.max(16, Math.round(w)); h = Math.max(16, Math.round(h)); if (T.w === w && T.h === h) return;
    gl.bindTexture(gl.TEXTURE_2D, T.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.tex, 0); T.w = w; T.h = h;
  }
  const postDpr = () => Math.min(devicePixelRatio || 1, 2);
  function sizeFor(S) { const d = Math.min(postDpr(), coarse ? 1.5 : 2); return S.kind === '2d' && !S.adaptive ? [W * d, H * d] : [W * QUALITY[qLevel], H * QUALITY[qLevel]]; }
  function resize() { W = innerWidth; H = innerHeight; if (gl) { canvas.width = Math.round(W * postDpr()); canvas.height = Math.round(H * postDpr()); } SCENES.forEach((s, i) => { if (s.kind === '2d') layoutDiagram(i); }); }
  addEventListener('resize', resize);

  function setUniforms(S, P, w, h, t, b) {
    gl.uniform2f(P.u.uRes, w, h); gl.uniform1f(P.u.uTime, t); gl.uniform1f(P.u.uBeat, b);
    if (S.kind === '2d') { const r = rectNow(S); gl.uniform4f(P.u.uRect, r.x0 / W, 1 - r.y1 / H, r.x1 / W, 1 - r.y0 / H); }
    else { const c = camOf(S, t, b); gl.uniform3fv(P.u.uRo, c.ro); gl.uniform3fv(P.u.uTa, c.ta); gl.uniform1f(P.u.uFocal, c.f); }
    if (P.u.uK) { const k = S.uni ? S.uni(t, b, reduced ? [0, 0] : mouse, W, H) : null; gl.uniform4f(P.u.uK, k?.[0] || 0, k?.[1] || 0, k?.[2] || 0, k?.[3] || 0); }
  }
  function drawScene(i, T, t, b) {
    const S = SCENES[i], P = S.prog; if (!P || !P.u) return;
    const [w, h] = sizeFor(S); ensure(T, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.fb); gl.viewport(0, 0, T.w, T.h); gl.useProgram(P.p);
    setUniforms(S, P, T.w, T.h, t, b);
    gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function drawPost(p, grain, vig) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(post.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, targets[0].tex); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, targets[1].tex);
    gl.uniform1i(post.u.tA, 0); gl.uniform1i(post.u.tB, 1);
    gl.uniform2f(post.u.uRes, canvas.width, canvas.height); gl.uniform1f(post.u.uP, p); gl.uniform1f(post.u.uTime, clock);
    gl.uniform1f(post.u.uMode, reduced ? 1 : 0); gl.uniform1f(post.u.uGrain, grain); gl.uniform1f(post.u.uVig, vig);
    gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function render() {
    const S = SCENES[cur], b = beatVal(); let p = 0;
    if (trans) { p = sat((clock - trans.start) / TRANS_DUR); if (p >= 1) trans = null; }
    if (trans) {
      /* the outgoing scene is drawn once and held, so only one scene renders per frame */
      if (!trans.parked) { drawScene(trans.from, targets[0], frozen(trans.fromT), trans.fromBeat); trans.parked = true; }
      drawScene(cur, targets[1], frozen(sceneT), b);
      const F0 = SCENES[trans.from]; drawPost(p, lerp(F0.grain, S.grain, p), lerp(F0.vig, S.vig, p));
    } else { drawScene(cur, targets[0], frozen(sceneT), b); drawPost(0, S.grain, S.vig); }
    if (S.kind === '3d') placeWorldLabels(cur, camOf(S, frozen(sceneT), b));
  }
  let ema = 1 / 60, judgeT = 0, goodT = 0;
  function adapt(dt) {
    if (testMode || (SCENES[cur].kind !== '3d' && !SCENES[cur].adaptive)) return;
    ema = lerp(ema, dt, .15); judgeT += dt;
    if (judgeT < .6) return;
    if (ema > 1 / 40 && qLevel < QUALITY.length - 1) { qLevel = Math.min(QUALITY.length - 1, qLevel + (ema > 1 / 22 ? 2 : 1)); qCeil = Math.max(qCeil, qLevel - 1); judgeT = 0; goodT = 0; return; }
    if (ema < 1 / 57) { goodT += dt; if (goodT > 4 && qLevel > qCeil && qLevel > 0) { qLevel--; goodT = 0; judgeT = 0; } } else goodT = 0;
  }
  const statsEl = /[?&]stats\b/.test(location.search) ? document.body.appendChild(Object.assign(document.createElement('p'), { id: 'stats' })) : null;
  let statsT = 0, last = performance.now();
  function frame(now) {
    if (statsEl && now - statsT > 500) { statsT = now; statsEl.textContent = `${Math.round(1 / Math.max(ema, 1e-3))} fps · render scale ${QUALITY[qLevel]} · ${reduced ? 'reduced motion' : 'full motion'} · ${coarse ? 'touch' : 'pointer'}`; }
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!testMode) {
      clock += dt; sceneT += dt; if (trans) trans.fromT += dt;
      if (!reduced) mouse = [lerp(mouse[0], mouseT[0], 1 - Math.exp(-dt * 2.2)), lerp(mouse[1], mouseT[1], 1 - Math.exp(-dt * 2.2))];
      adapt(dt);
      Sound.update(frozen(sceneT), beatVal(), beat);
    }
    if (gl && post) render(); else if (SCENES[cur].kind === '3d') placeWorldLabels(cur, SCENES[cur].cam(6, beatVal(), [0, 0]));
    requestAnimationFrame(frame);
  }
  function begin() {
    const i = Math.max(0, SCENES.findIndex(s => '#' + s.id === location.hash));
    cur = i; beat = 0; resize(); setBeat(0, true); announce(); Sound.scene(SCENES[cur]); syncSound();
    $('#loader').classList.add('done');
    if (!reduced) { hintTimer = setTimeout(() => hint.classList.add('show'), 2600); setTimeout(dismissHint, 11000); }
    window.ready = true; requestAnimationFrame(frame);
  }
  function failGL() { document.body.classList.add('nogl'); begin(); }
  async function boot() {
    if (!gl) { failGL(); return; }
    vao = gl.createVertexArray(); targets = [makeTarget(), makeTarget()];
    const par = gl.getExtension('KHR_parallel_shader_compile');
    post = program(POST, 'post'); SCENES.forEach(S => { S.prog = program(S.src, S.id); });
    const all = [post, ...SCENES.map(S => S.prog)], bar = $('#ldBar');
    /* poll until the shaders compile; stop if the context is lost, and after 20 s let finish() wait instead */
    const t0 = performance.now();
    if (par) await new Promise(res => { const poll = () => { if (gl.isContextLost() || performance.now() - t0 > 20000) return res(); const done = all.filter(P => gl.getProgramParameter(P.p, par.COMPLETION_STATUS_KHR)).length; bar.style.width = (done / all.length * 80) + '%'; done === all.length ? res() : setTimeout(poll, 50); }; poll(); });
    if (gl.isContextLost()) { failGL(); return; }
    let ok = finish(post, ['tA', 'tB', 'uRes', 'uP', 'uTime', 'uMode', 'uGrain', 'uVig']);
    SCENES.forEach(S => { ok = finish(S.prog, UNI) && ok; });
    if (!ok) { failGL(); return; }
    resize();
    const warm = makeTarget();
    for (let i = 0; i < SCENES.length; i++) {
      const S = SCENES[i]; ensure(warm, 32, 18);
      gl.bindFramebuffer(gl.FRAMEBUFFER, warm.fb); gl.viewport(0, 0, 32, 18); gl.useProgram(S.prog.p); setUniforms(S, S.prog, 32, 18, 4, 0);
      gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      bar.style.width = (80 + (i + 1) / SCENES.length * 20) + '%';
      await new Promise(r => setTimeout(r, 0));
    }
    begin();
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); document.body.classList.add('nogl'); });

  /* hooks for headless checks: render a given scene, beat and moment deterministically */
  window.__deck = {
    scenes: SCENES.map(S => ({ id: S.id, beats: S.beats, kind: S.kind, type: S.type })),
    seek(id, b, t, m) {
      testMode = true; ui.classList.add('instant'); $('#loader').hidden = true; dismissHint();
      const i = typeof id === 'number' ? id : SCENES.findIndex(s => s.id === id);
      trans = null; cur = i; sceneT = t; clock = 100 + t; beat = b; bFrom = bTo = b; bT0 = -10; mouse = m || [0, 0];
      if (SCENES[i].kind === '2d') layoutDiagram(i);
      syncBeats(); if (gl && post) render(); else if (SCENES[i].kind === '3d') placeWorldLabels(i, SCENES[i].cam(t, b, mouse));
      return true;
    },
    trans(id, p) {
      testMode = true; ui.classList.add('instant');
      const i = SCENES.findIndex(s => s.id === id);
      cur = i; sceneT = 2.5; beat = 0; bFrom = bTo = 0; bT0 = -10; clock = 200;
      trans = { from: Math.max(0, i - 1), fromT: 8, fromBeat: SCENES[Math.max(0, i - 1)].beats - 1, start: clock - p * TRANS_DUR };
      syncBeats(); render(); return true;
    },
    quality: () => ({ level: qLevel, scale: QUALITY[qLevel] }),
    /* milliseconds per frame for one scene at a fixed render scale (default the phone starting level) */
    bench(id, b = 0, n = 20, level = 3) {
      const was = qLevel; qLevel = level; this.seek(id, b, 7); const px = new Uint8Array(4);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t0 = performance.now();
      for (let k = 0; k < n; k++) { sceneT = 7 + k / 60; render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
      const ms = (performance.now() - t0) / n; qLevel = was; return Math.round(ms * 10) / 10; },
    audio: () => Sound.level(),
    lum() { if (!gl || !post) return null; render(); const w = 48, h = 27, px = new Uint8Array(w * h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels((canvas.width - w) >> 1, (canvas.height - h) >> 1, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); let s = 0; for (let i = 0; i < px.length; i += 4) s += px[i] + px[i + 1] + px[i + 2]; return s / (w * h * 3); },
  };
  boot().catch(e => { console.error('Visual essay:', e); try { failGL(); } catch (e2) { failOpen(); } });
}

/* an essay's own scene types: VisualEssay.define(name, (scene, lib) => def) before start().
   def is { kind: '2d' | '3d', src, cam?, rect?, wref?, uni?, adaptive?, grain, vig, bed?, trim? };
   lib carries the shader libraries and helpers the built-in types use. */
const LIB = { COMMON, DIAG, LAND_A, LAND_B, AIR, F, V2, V3, sat, lerp, ease, smooth, mixv, sub, dot, cross, norm, bt: btJS, stepsJS, stepsGLSL, stepsGLSL3,
  rect: { motif: rectMotif, curves: rectCurves, islands: rectIslands }, portrait: () => innerHeight > innerWidth };
function define(name, factory) {
  if (TYPES[name]) throw new Error(`Visual essay: scene type "${name}" already exists`);
  TYPES[name] = s => factory(s, LIB);
}
window.VisualEssay = { start, define, get types() { return Object.keys(TYPES); } };
})();

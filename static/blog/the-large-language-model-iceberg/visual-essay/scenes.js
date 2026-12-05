/* The large language model iceberg: this essay's own scene types.
   berg-ice      an iceberg in a dark sea at dusk; the camera sinks through the waterline to the hidden mass
   berg-layer    the translation layer: loose handwriting above a Copper membrane, precise tables below
   berg-liner    an ocean liner at night meeting a looming iceberg in fog
   berg-compass  a compass on a chart; its Copper needle settles while the currents drift
   Registered with VisualEssay.define before start(); see docs/visual-essays.md and the engine for conventions. */
(() => {
'use strict';
const { define } = window.VisualEssay;
/* 0 on tall phones (iPhone 13 and up), 1 on short ones (iPhone SE): short screens give the drawing less room above the copy */
const shortPhone = () => Math.min(1, Math.max(0, (2.15 - innerHeight / innerWidth) / .4));

/* ───────── shared GLSL: 3D value noise, smooth min, ellipsoids, ray-box ───────── */
const NOISE3 = `
float hash13(vec3 p3){ p3=fract(p3*.1031); p3+=dot(p3,p3.zyx+31.32); return fract((p3.x+p3.y)*p3.z); }
float vn3(vec3 p){ vec3 i=floor(p), f=fract(p); vec3 u=f*f*(3.-2.*f);
  return mix(mix(mix(hash13(i),hash13(i+vec3(1,0,0)),u.x),mix(hash13(i+vec3(0,1,0)),hash13(i+vec3(1,1,0)),u.x),u.y),
             mix(mix(hash13(i+vec3(0,0,1)),hash13(i+vec3(1,0,1)),u.x),mix(hash13(i+vec3(0,1,1)),hash13(i+vec3(1,1,1)),u.x),u.y),u.z); }
float smin(float a,float b,float k){ float h=sat(.5+.5*(b-a)/k); return mix(b,a,h)-k*h*(1.-h); }
float sdEll(vec3 p, vec3 r){ float k0=length(p/r), k1=length(p/(r*r)); return k0*(k0-1.)/max(k1,1e-4); }
vec2 boxHit(vec3 ro, vec3 rd, vec3 bmin, vec3 bmax){ vec3 ir=1./rd; vec3 t0=(bmin-ro)*ir, t1=(bmax-ro)*ir;
  vec3 tn=min(t0,t1), tf=max(t0,t1); return vec2(max(max(tn.x,tn.y),tn.z),min(min(tf.x,tf.y),tf.z)); }
`;

/* an iceberg: a faceted tip of three pyramids on a broad submerged mass of smooth-joined lobes.
   g = { body: [[cx,cy,cz, rx,ry,rz], …], tips: [[ax,ay,az, slope, azimuth], …], cuts: [[nx,ny,nz, off], …] } */
const bergGLSL = (name, g) => {
  const F = n => (+n).toFixed(4);
  const body = g.body.map((e, i) => `${i ? 'd=smin(d,' : 'float d=('}sdEll(p-vec3(${F(e[0])},${F(e[1])},${F(e[2])}),vec3(${F(e[3])},${F(e[4])},${F(e[5])}))${i ? `,${F(g.k || 1.1)})` : ')'};`).join('');
  const pyr = g.tips.map(([ax, ay, az, sl, az0, cap], i) => {
    const planes = [0, 1, 2, 3, 4, 5].map(j => { const a = az0 + j * 1.0472 + .38 * Math.sin(j * 2.3 + i * 1.7), th = sl + .2 * Math.sin(j * 1.9 + i * 2.1);
      return `dot(q,vec3(${F(Math.cos(a) * Math.sin(th))},${F(Math.cos(th))},${F(Math.sin(a) * Math.sin(th))}))`; });
    return `{ vec3 q=p-vec3(${F(ax)},${F(ay)},${F(az)}); float e=max(max(max(${planes[0]},${planes[1]}),max(${planes[2]},${planes[3]})),max(${planes[4]},${planes[5]}));${cap ? ` e=max(e,q.y+${F(cap)});` : ''} t=${i ? 'smin(t,e,.1)' : 'e'}; }`;
  }).join('');
  const cuts = (g.cuts || []).map(c => { const l = Math.hypot(c[0], c[1], c[2]); return `d=smax(d,dot(p,vec3(${F(c[0] / l)},${F(c[1] / l)},${F(c[2] / l)}))-${F(c[3])},1.3);`; }).join('');
  return `
float ${name}Base(vec3 p){
  ${body}
  ${cuts}
  float t; ${pyr}
  t=smax(t,-p.y-${F(g.tipFloor ?? 1.0)},.4);
  ${g.neck ? `d=smin(d,sdEll(p-vec3(${g.neck.slice(0, 3).map(F).join(',')}),vec3(${g.neck.slice(3).map(F).join(',')})),.8);` : ''}
  return smin(d,t,.35); }
float ${name}(vec3 p, float hi){
  vec3 w=p+vec3(.22*sin(p.y*1.9+p.z*.7),0.,.22*sin(p.y*1.6+p.x*.8))*smoothstep(-.4,.4,p.y);
  float d=${name}Base(w);
  if(d>1.4) return d-.4;
  float under=smoothstep(.1,-.9,p.y);
  float a=(vn3(p*.5+3.1)-.5)*mix(.22,.7,under);
  a+=.13*(vn3(p*1.05+7.7)-.5)*under;
  a+=.08*(1.-abs(vn3(vec3(p.x*2.4,p.y*.45,p.z*2.4))*2.-1.))*(1.-under);
  if(hi>.5){ a+=mix(.05,.012,under)*(vn3(p*4.2)-.5)+.016*(vn3(p*10.)-.5)*(1.-under); }
  return (d+a)*.8; }`;
};

/* the iceberg of the opening scene: a small tip, a mass many times its size below */
const BERG = {
  k: 1.25,
  body: [[0, -4.7, .4, 5.3, 4.1, 4.3], [-2.9, -3.0, -.4, 2.9, 2.1, 2.7], [3.0, -5.8, .2, 3.0, 3.3, 3.3], [.4, -8.4, .7, 3.1, 2.3, 2.9], [-2.2, -7.0, -.3, 2.5, 2.7, 2.7], [4.3, -3.2, -.6, 1.8, 1.4, 1.9]],
  neck: [.6, -1.45, .15, 2.9, 1.25, 2.4],
  cuts: [[-.15, .05, -1, 3.4], [.9, -.2, -.4, 5.1], [-.8, -.3, -.5, 5.1]],
  tips: [[.2, 2.15, .1, 1.13, .2], [.98, 1.9, -.15, 1.12, 1.0], [-1.0, 1.05, .3, 1.0, 2.1], [1.95, 1.7, 0, 1.28, .6, .9], [-.1, 1.4, 1.0, 1.0, 1.4]],
};
/* the berg that meets the liner: broad, steep-cliffed and tall, with a tabular shoulder */
const BERG_L = {
  k: 1.0,
  body: [[0, -2.6, .2, 4.8, 2.0, 4.0]],
  cuts: [],
  tips: [[0, 4.2, .3, 1.2, .4], [-1.7, 3.7, .1, 1.25, 1.2, 1.25], [1.9, 2.9, -.2, 1.15, 2.0], [-3.1, 2.3, .4, 1.3, .3, .95], [.4, 3.1, 1.7, 1.2, 1.1]],
};
/* a JS copy of the base shape (no noise), to pin labels to the near face */
const smaxJS = (a, b, k) => { const h = Math.min(1, Math.max(0, .5 + .5 * (a - b) / k)); return b + (a - b) * h + k * h * (1 - h); };
const sminJS = (a, b, k) => { const h = Math.min(1, Math.max(0, .5 + .5 * (b - a) / k)); return b + (a - b) * h - k * h * (1 - h); };
const ellJS = (p, c, r) => { const q = [p[0] - c[0], p[1] - c[1], p[2] - c[2]]; const k0 = Math.hypot(q[0] / r[0], q[1] / r[1], q[2] / r[2]), k1 = Math.hypot(q[0] / r[0] / r[0], q[1] / r[1] / r[1], q[2] / r[2] / r[2]); return k0 * (k0 - 1) / Math.max(k1, 1e-4); };
function bodyJS(g, p) {
  let d = 1e9; g.body.forEach((e, i) => { const v = ellJS(p, e.slice(0, 3), e.slice(3)); d = i ? sminJS(d, v, g.k || 1.1) : v; });
  (g.cuts || []).forEach(c => { const l = Math.hypot(c[0], c[1], c[2]); d = smaxJS(d, (p[0] * c[0] + p[1] * c[1] + p[2] * c[2]) / l - c[3], 1.3); });
  return d;
}
/* march from the camera side (-z) at a given x, y until the body is reached */
function frontAt(g, x, y) { let z = -14; for (let i = 0; i < 200; i++) { const d = bodyJS(g, [x, y, z]); if (d < .02) break; z += Math.max(d * .7, .02); } return [x, y, z]; }

/* ───────────────────────── berg-ice ─────────────────────────
   Beat 0 above the water: only the tip. Beat 1 the camera sits in the waterline (a split view).
   Beats 2 to 4 below: three seams of light in the ice in turn, the deepest in Copper. */
define('berg-ice', (s, L) => {
  const { stepsJS, F, sat, portrait } = L;
  const SY = [-2.3, -4.7, -7.3];
  const RO = [[-3.3, 1.0, -15.5], [-3.5, 0.0, -18.5], [-3.6, -2.5, -15.2], [-4.2, -4.8, -14.6], [-4.0, -6.3, -17.0]];
  const TA = [[-1.7, .7, 0], [-1.8, -2.6, 0], [-2.6, -2.6, 0], [-3.4, -4.8, 0], [-3.2, -5.9, 0]];
  const anchors = SY.map((y, i) => frontAt(BERG, [-1.2, .2, -.6][i], y));
  const cam = (t, b, m) => {
    const ro = [0, 1, 2].map(i => stepsJS(RO.map(r => r[i]), b)), ta = [0, 1, 2].map(i => stepsJS(TA.map(r => r[i]), b));
    const dr = Math.min(t, 90) * .012;
    ro[0] += m[0] * .5 + dr; ro[1] += m[1] * .15 * (Math.abs(ro[1]) > .5 ? 1 : 0); ta[0] += m[0] * .2 + dr * .6;
    if (portrait()) { const k = L.smooth(1, 2, b); ta[0] += 1.9 + 1.6 * k; ro[0] += 1.6 + .9 * k; ro[2] += 1.5; ta[1] -= 5.2; }
    return { ro, ta, f: 1.7 };
  };
  const seams = b => [sat(L.bt(b, 2)) * (1 - .62 * L.bt(b, 3)), L.bt(b, 3) * (1 - .62 * L.bt(b, 4)), .07 * L.bt(b, 1) + .93 * L.bt(b, 4)];
  return {
    kind: '3d', grain: .05, vig: .42, cam,
    wref: k => k === 'tip' ? [.35, 2.05, -.2] : /^cap\d$/.test(k) ? anchors[+k[3]] : null,
    uni: (t, b, m) => { const c = cam(t, b, m); return [Math.max(-1, Math.min(1, c.ro[1] / .38)), ...seams(b)]; },
    src: L.COMMON + L.LAND_A + NOISE3 + `
#define STEPS 1
const float STEPK=1.;
${L.AIR({ ldir: [.70, .30, -.50], gdir: [.55, .05, 1], sun: [.90, .86, .80], skya: [.034, .033, .032], skyH: [.080, .077, .073], skyZ: [.0042, .0040, .0038], glow: [.30, .27, .24], haze: [.058, .056, .053], hazeSun: [.13, .12, .11], dens: .020, fall: .26, sheet: 7, sheetY: 1.5, sea: [.0035, .0035, .0034] })}
float tM(vec2 p){ return -1e3; } float tD(vec2 p){ return -1e3; } float pSDF(vec3 p){ return 1e5; }
` + L.LAND_B + bergGLSL('berg', BERG) + `
const vec3 BMIN=vec3(-7.,-11.2,-5.8), BMAX=vec3(7.,2.4,6.2);
const vec3 SEAM=vec3(${SY.map(F).join(',')});
const vec3 WL=vec3(.55,.54,.52);          /* light reaching down through the water */
const vec3 WS=vec3(.020,.0195,.0188);     /* the water's own scattered light near the surface */
float marchB(vec3 ro, vec3 rd, float tmax, int n){
  vec2 bh=boxHit(ro,rd,BMIN,BMAX); if(bh.x>bh.y||bh.y<0.) return 1e5;
  float t=max(bh.x,.02), te=min(bh.y,tmax);
  for(int i=0;i<96;i++){ if(i>=n) break; vec3 p=ro+rd*t; float d=berg(p,0.); if(d<.002*t) return t; t+=d; if(t>te) return 1e5; }
  return t<te?t:1e5; }
vec3 bNormal(vec3 p){ vec2 e=vec2(.012,-.012);
  return normalize(e.xyy*berg(p+e.xyy,1.)+e.yyx*berg(p+e.yyx,1.)+e.yxy*berg(p+e.yxy,1.)+e.xxx*berg(p+e.xxx,1.)); }
float bAO(vec3 p, vec3 n){ float a=0.; a+=(.25-berg(p+n*.25,0.)); a+=(.7-berg(p+n*.7,0.))*.5; return sat(1.-a*.9); }
float seamAt(vec3 p, float y0, float w){
  float al=p.x+p.z*.7;
  float y=y0+.9*(fbm3o(vec2(al*.3,y0*1.3))-.5)+.07*sin(al*4.7+y0)+.03*sin(al*11.);
  float br=.3+.7*smoothstep(.25,.62,vnoise(vec2(al*.8,y0*3.1)));
  return exp(-pow((p.y-y)/(w*(.6+.6*br)),2.))*br; }
vec3 seamCol(int i){ return i==2?COPPER*2.4:IVORY*.3; }
float seamI(int i){ return i==0?uK.y:i==1?uK.z:uK.w; }
/* light from a seam scattered in the water between the eye and the hit (three points along each seam) */
vec3 seamGlow(vec3 ro, vec3 rd, float tHit){
  vec3 g=vec3(0.);
  for(int i=0;i<3;i++){ float I=seamI(i); if(I<.01) continue;
    for(int j=0;j<3;j++){ vec3 lp=vec3(-3.+3.*float(j),SEAM[i],-2.9+abs(float(j)-1.)*.9);
      float s0=dot(lp-ro,rd); float h=length(ro+rd*max(s0,0.)-lp), hh=max(h,.4);
      float a=(atan((min(tHit,40.)-s0)/hh)-atan(-s0/hh))/hh;
      g+=seamCol(i)*I*(a*.0045+exp(-h*h*.5)*.05*step(s0,tHit+1.))*exp(-max(s0,0.)*.06); } }
  return g; }
vec3 iceAlb(vec3 p){
  float band=.5+.5*sin(p.y*3.1+1.7*vnoise(p.xz*.3));
  return vec3(.46,.455,.445)*(.88+.18*vn3(p*1.7))*(1.-.1*smoothstep(.7,1.,band)); }
vec3 iceAbove(vec3 p, vec3 n, vec3 rd){
  float sh=1.; { float t=.06; for(int i=0;i<22;i++){ float h=berg(p+LDIR*t,0.); sh=min(sh,8.*h/t); t+=clamp(h,.05,.5); if(sh<.01||t>9.) break; } sh=sat(sh); }
  float ao=bAO(p,n); vec3 alb=iceAlb(p);
  float dif=sat(dot(n,LDIR));
  vec3 c=alb*(SUNC*dif*sh*2.7+SKYA*(.75+.55*n.y)*ao*2.4);
  c+=alb*SUNC*.22*pow(sat(dot(rd,LDIR)),2.)*(1.-dif)*ao;
  vec3 h=normalize(LDIR-rd); c+=SUNC*pow(sat(dot(n,h)),70.)*.3*sh;
  return c; }
vec3 iceUnder(vec3 p, vec3 n, vec3 rd){
  float ao=bAO(p,n); vec3 alb=iceAlb(p);
  float lit=exp(.26*p.y);
  vec3 Lu=normalize(vec3(.35,1.,-.25));
  float dif=sat(dot(n,Lu)*.6+.4);
  vec2 cq=p.xz+p.y*vec2(.35,-.25);
  float cs=pow(1.-abs(vnoise(cq*1.1+vec2(uTime*.11,uTime*.07))*2.-1.),5.)+pow(1.-abs(vnoise(cq*1.9-vec2(uTime*.09,-uTime*.05))*2.-1.),6.);
  vec3 c=alb*(WL*dif*lit*(1.+.9*cs*smoothstep(-.3,.6,n.y)*lit)*1.7+WS*2.2*(.5+.5*n.y))*ao;
  c+=alb*WS*6.*pow(1.-sat(dot(n,-rd)),3.)*(.4+.6*lit);
  for(int i=0;i<3;i++){ float I=seamI(i); if(I<.01) continue;
    float s=seamAt(p,SEAM[i],.035+.02*I);
    float near=exp(-abs(p.y-SEAM[i])*2.2);
    c=c*(1.-.5*s*I)+seamCol(i)*I*(s*1.4+near*.16)*(.7+.3*vn3(p*3.+uTime*.05)); }
  return c; }
vec3 renderAbove(vec3 ro, vec3 rd){
  float tb=marchB(ro,rd,90.,90);
  float ts=rd.y<0.?-ro.y/rd.y:1e5;
  vec3 col; float t;
  if(tb<ts&&tb<1e4){ vec3 p=ro+rd*tb; col=iceAbove(p,bNormal(p),rd); t=tb; }
  else if(ts<1e4&&ts<300.){
    vec3 p=ro+rd*ts; vec3 rf; col=seaShade(p,rd,ts,rf); t=ts;
    float fr=.02+.98*pow(1.-max(-rd.y,0.),5.);
    float tr=marchB(p+vec3(0.,.01,0.),rf,40.,48);
    if(tr<1e4){ vec3 q=p+rf*tr; vec3 nq=bNormal(q); vec3 ic=iceAlb(q)*(SUNC*sat(dot(nq,LDIR))*2.2+SKYA*2.); col=mix(col,ic*.8,fr*.85); }
    float g=smoothstep(.9,-.5,bergBase(vec3(p.x,-.75,p.z)));
    col+=vec3(.05,.049,.047)*g*(1.-fr)*(.6+.4*vnoise(p.xz*2.+uTime*.1));
  }
  else { col=sky(rd); t=400.; }
  return atmos(col,ro,rd,t); }
vec3 renderUnder(vec3 ro, vec3 rd, vec2 fc){
  float tb=marchB(ro,rd,60.,96);
  float tu=rd.y>0.?-ro.y/rd.y:1e5;
  vec3 col; float t;
  if(tb<tu&&tb<1e4){ vec3 p=ro+rd*tb; col=iceUnder(p,bNormal(p),rd); t=tb; }
  else if(tu<1e4){
    vec3 p=ro+rd*tu; t=tu;
    vec2 q=p.xz; float e=.06; vec2 o=vec2(uTime*.05,uTime*.03);
    float h0=fbm3o(q*.9+o), hx=fbm3o((q+vec2(e,0))*.9+o), hz=fbm3o((q+vec2(0,e))*.9+o);
    vec3 n=normalize(vec3(-(hx-h0)/e*.12,-1.,-(hz-h0)/e*.12));
    float c=dot(-rd,n);
    float win=smoothstep(.62,.72,abs(c));
    col=mix(WS*1.6,WL*.55*(.75+.5*h0),win)+WL*.05*pow(h0,3.);
  }
  else { col=WS*.25; t=60.; }
  float T=exp(-t*.085);
  vec3 sc=WS*(.35+.65*sat(rd.y*1.6+.45))*exp(.1*min(ro.y,0.));
  col=mix(sc,col,T);
  float rays=0., tm=min(t,24.);
  vec3 Lr=normalize(vec3(.3,1.,-.2));
  float jit=.35+.3*fract(52.9829189*fract(dot(fc,vec2(.06711056,.00583715))));
  for(int i=0;i<8;i++){ float s=(float(i)+jit)/8.*tm; vec3 q=ro+rd*s;
    vec2 sp=q.xz-Lr.xz/Lr.y*q.y;
    rays+=smoothstep(.52,.86,vnoise(sp*.42+vec2(uTime*.035,uTime*.02)))*exp(.22*q.y); }
  col+=WL*.009*rays*tm/8.;
  col+=seamGlow(ro,rd,t);
  return col; }
void main(){
  vec2 fc=gl_FragCoord.xy;
  vec3 ro=uRo, rd=camRay(fc);
  float s=max(uRes.x*.75,min(uRes.y,uRes.x*1.05));
  vec3 f=normalize(uTa-uRo); vec3 r=normalize(cross(vec3(0,1,0),f)); vec3 u=cross(f,r);
  float vh=(-uFocal*f.y/u.y*s+uRes.y)/(2.*uRes.y);
  float k=uK.x;
  float wl=k>0.?mix(vh,-.5,k):mix(vh,1.5,-k);
  float xs=fc.x/uRes.x*uRes.x/uRes.y;
  wl+=(.007*sin(xs*7.+uTime*1.1)+.003*sin(xs*19.-uTime*1.7))*(1.-abs(k));
  float v=fc.y/uRes.y;
  vec3 col;
  if(v<wl){ ro.y=min(ro.y,-.03); col=renderUnder(ro,rd,fc); }
  else { ro.y=max(ro.y,.03); col=renderAbove(ro,rd); }
  float px=(v-wl)*uRes.y/max(uRes.y/720.,.5), men=1.-abs(k);
  col=mix(col,col*.3+WS*.5,exp(-pow((px+2.)/2.6,2.))*men*.9);
  col+=vec3(.06,.058,.055)*exp(-pow((px-1.6)/1.1,2.))*men;
  fragColor=vec4(enc(tonemap(col*1.3)),1.);
}` ,
    bed: bergBed, trim: 1,
  };
});

/* sound for the iceberg: wind and sea above, a muffled rumble, creaking ice and bubbles below */
function creak(K, when, { gain = .1, centre = 900, pan = 0, n = 14 } = {}) {
  let w = when, gap = .012 + K.R() * .02;
  for (let i = 0; i < n; i++) { K.crackle(w, pan + (K.R() - .5) * .15, gain * (.5 + .5 * Math.sin(Math.PI * i / n)), centre * (.8 + .4 * K.R())); w += gap; gap *= .93 + K.R() * .12; }
}
function groan(K, out, when, { f = 70, dur = 2.6, gain = .05 } = {}) {
  const o = K.ctx.createOscillator(), o2 = K.ctx.createOscillator(); o.type = 'sawtooth'; o2.type = 'sawtooth';
  o.frequency.setValueAtTime(f, when); o.frequency.linearRampToValueAtTime(f * (.8 + K.R() * .5), when + dur);
  o2.frequency.setValueAtTime(f * 1.51, when); o2.frequency.linearRampToValueAtTime(f * 1.3, when + dur);
  const bp = K.filt('bandpass', f * 4, 3), g = K.amp(0); o.connect(bp); o2.connect(bp); K.chain(bp, K.filt('lowpass', 700), g, out);
  g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(gain, when + dur * .3); g.gain.linearRampToValueAtTime(gain * .6, when + dur * .7); g.gain.linearRampToValueAtTime(0, when + dur);
  [o, o2].forEach(x => { x.start(when); x.stop(when + dur + .1); });
}
function bubble(K, out, when, gain = .03) {
  const o = K.ctx.createOscillator(), g = K.amp(0), f = 280 + K.R() * 500; o.frequency.setValueAtTime(f, when); o.frequency.exponentialRampToValueAtTime(f * 2.2, when + .06);
  K.chain(o, g, K.pan((K.R() - .5) * .8), out); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(gain, when + .006); g.gain.exponentialRampToValueAtTime(.0001, when + .09); o.start(when); o.stop(when + .12);
}
function bergBed(K, S) {
  const out = K.amp(0), now = K.now;
  const above = K.amp(1), below = K.amp(0); above.connect(out); below.connect(out);
  K.wind(above, { level: .4, base: 430, gust: .6, whistle: .015 }); const sea = K.sea(above, { level: .5, period: [7, 10], bright: 900 });
  const rum = K.amp(.32); K.chain(K.src('brown'), K.filt('lowpass', 110, .7), rum, below); K.lfo(.07, .08, rum.gain);
  const mur = K.amp(.07); K.chain(K.src('pink'), K.filt('lowpass', 320, .5), mur, below);
  const pad = K.drone(below, [55, 82.41, 110], [.5, .25, .1], { level: 0, cutoff: 260 });
  let nextCreak = now() + 2, nextBub = now() + 1, wasUnder = false;
  return { out,
    update(t, b) {
      const y = S.cam(t, b, [0, 0]).ro[1], d = sat(-y / .6), n = now();
      above.gain.setTargetAtTime(1 - d, n, .15); below.gain.setTargetAtTime(d, n, .15); sea.tick();
      pad.gain.setTargetAtTime(.04 * K.bt(b, 4) + .015 * d, n, .5);
      const under = y < 0; if (under && !wasUnder) K.whoomph(n, 0, .12); wasUnder = under;
      if (d > .5 && n > nextCreak) { if (K.R() < .6) creak(K, n, { gain: .09, centre: 700 + K.R() * 900, pan: (K.R() - .5) * .8 }); else groan(K, below, n, { f: 55 + K.R() * 40, gain: .04 }); nextCreak = n + 3 + K.R() * 5; }
      if (d > .5 && n > nextBub) { const k = 1 + Math.floor(K.R() * 4); for (let i = 0; i < k; i++) bubble(K, below, n + i * (.05 + K.R() * .08)); nextBub = n + 1.5 + K.R() * 3.5; }
    },
    beat(b, prev) {
      const n = now();
      if (b > prev && b >= 2 && b <= 3) { groan(K, below, n, { f: 62 + b * 6, gain: .045 }); K.tone(b === 2 ? 220 : 196, n + .1, { gain: .05, dur: 3.2 }); }
      else if (b === 4 && prev < 4) { K.thump(n, { f0: 52, f1: 32, dur: 2.6, gain: .22 }); K.swell(below, n, { gain: .22, cutoff: 150 }); [146.83, 220].forEach((f, i) => K.tone(f, n + .15 + i * .12, { gain: .055, dur: 5 })); }
      else if (b === 1 && prev === 0) K.tone(196, n, { gain: .04, dur: 3 });
      else K.tone(196, n, { gain: .04 });
    } };
}

/* ───────────────────────── berg-layer ─────────────────────────
   Loose handwriting drifts down into a Copper membrane, straightening as it nears it; precise rows emerge below
   into a table. Beat 1 splits it into public and private tables (the private one locked), beat 2 unlocks it,
   beat 3 doubles the columns and the flow of writing. */
const LAYER = { ym: .53, rowsPerSec: 1.15, cols: [0, .3, .55, .78, 1] };
define('berg-layer', (s, L) => {
  const { F } = L;
  const rect = (W, H) => W < H ? { x0: W * .06, y0: H * .42, x1: W * .94, y1: H - 108 } : { x0: W * .47, y0: H * .13, x1: W * .93, y1: H * .85 };
  const C = LAYER.cols;
  return {
    kind: '2d', rect, grain: .03, vig: .2,
    src: L.COMMON + L.DIAG + `
const float YM=${F(LAYER.ym)}, RATE=${F(LAYER.rowsPerSec)};
const float C1=${F(C[1])}, C2=${F(C[2])}, C3=${F(C[3])};
/* one line of loose handwriting: a slanted cursive trochoid (loops where the line is loopy, waves where it isn't),
   with uneven letter heights, the odd tall letter, word gaps and a ragged end. Distance to the curve is taken from a
   short polyline around the pixel, so loops stay true. */
vec2 pen(float s, float om, float c, float a, float amp, float pitch, float i){
  float ph=s*om+i*4.1+1.1*sin(s*om*.21+i)+.6*sin(s*om*.47+i*2.7);
  float cc=c*(.6+.5*sin(s*om*.13+i*3.));
  return vec2(s-cc*sin(ph), a*(.8+.35*sin(s*om*.31+i*1.9))*cos(ph)+amp*1.5*pow(max(0.,sin(s*om*.17+i*5.3)),16.)+pitch*.07*sin(s/(pitch*6.)+i*2.)); }
float handLine(vec2 L, float yc, float i, float pitch, float k, float sc, float S){
  float dy=L.y-yc;
  float slant=(.18+.28*hash11(i*9.3))*k;
  float X=L.x-dy*slant;
  float amp=pitch*.15*(.75+.5*hash11(i*1.7))*k;
  float pad=pitch*.08+3.*sc;
  if(dy>amp*3.3+pad||dy<-amp*1.8-pad) return 0.;
  float om=(.34+.1*hash11(i*2.3))/sc;
  float c=(.55+1.1*hash11(i*6.1))/om*k;
  float a=amp*(.55+.9*vnoise(vec2(X/(pitch*.9),i*3.7)));
  float w=c*1.15+2.*sc, d=1e5;
  vec2 q=vec2(X,dy), p0=pen(X-w,om,c,a,amp,pitch,i);
  for(int j=1;j<=10;j++){ vec2 p1=pen(X-w+2.*w*float(j)/10.,om,c,a,amp,pitch,i); d=min(d,sdSeg(q,p0,p1)); p0=p1; }
  float x0=S*(.01+.05*hash11(i*3.1)), x1=S*(.5+.48*hash11(i*5.7));
  float words=smoothstep(.3,.37,vnoise(vec2(X/(pitch*1.5),i*7.7+3.)));
  float ext=smoothstep(x0,x0+2.*sc,X)*smoothstep(x1,x1-2.*sc,X);
  return stroke(d,(1.2+.45*k)*sc)*words*ext; }
float hashc(float j, float c, float tb){ return hash12(vec2(j*1.37+tb*17.1,c*3.11+tb)); }
void main(){
  vec2 P=gl_FragCoord.xy; float sc=uRes.y/1080.;
  vec2 O=Q2P(vec2(0.)), TR=Q2P(vec2(1.)); vec2 S=TR-O; vec2 L=P-O;
  vec3 col=CANVAS;
  float t=uTime;
  float ym=YM*S.y;
  float fx=L.x/S.x;
  float inX=smoothstep(-.03,.01,fx)*smoothstep(1.03,.99,fx);
  float wv=3.*sc*sin(L.x*.011/sc+t*.6)+2.*sc*sin(L.x*.027/sc-t*.85);
  float gap=12.*sc;
  /* ── above: human expression ── */
  if(L.y>ym+wv+5.*sc&&L.y<S.y+30.*sc&&fx>-.05&&fx<1.05){
    float pitch=max(S.y*.068,24.*sc), sp=pitch/2.6;
    float ink=0., tone=0.;
    for(int layer=0;layer<2;layer++){
      float lf=float(layer); float on=layer==0?1.:bt(3.);
      if(on<.01) break;
      float pp=pitch*(layer==0?1.:.8), off=lf*.5;
      float u=(L.y-ym-gap+t*sp*(1.+.2*lf))/pp+off;
      float i=floor(u)+lf*101.;
      float yc=ym+gap+(floor(u)-off+.5)*pp-t*sp*(1.+.2*lf);
      float k=smoothstep(0.,pp*2.8,yc-ym-gap);
      float fade=smoothstep(S.y+8.*sc,S.y-pp*1.2,yc)*smoothstep(-pp*.15,pp*.5,yc-ym-gap);
      float h=handLine(L,yc,i,pp*(layer==0?1.:.7),k,sc,S.x)*fade*on*(layer==0?1.:.42);
      if(h>ink){ ink=h; tone=mix(.35+.5*hash11(i*4.4),1.,1.-k); }
    }
    col=mix(col,mix(MUTED*.9,IVORY,tone),ink);
  }
  /* ── below: the precise world of databases ── */
  float top=ym+wv-gap;
  if(L.y<top&&L.y>-4.*sc&&fx>-.02&&fx<1.02){
    float rp=max(S.y*.05,17.*sc);
    float rs=rp*RATE;
    float u=(L.y-top+t*rs)/rp; float j=floor(u); float fy=fract(u);
    float typed=sat(t*RATE-j);
    float split=bt(1.), unlock=bt(2.), more=bt(3.);
    float aR=mix(.98,.475,split), bL=mix(.98,.525,split);
    float tb=fx<.5*(aR+bL)?0.:1.;
    float x0=tb<.5?.02:bL, x1=tb<.5?aR:.98;
    float tf=(fx-x0)/max(x1-x0,1e-3);
    float inT=step(0.,tf)*step(tf,1.)*(tb<.5?1.:split);
    float vis=smoothstep(0.,rp*2.5,L.y)*inT;
    /* columns, with a second set of rules at beat 3 */
    float c=tf<C1?0.:tf<C2?1.:tf<C3?2.:3.;
    float ca=c==0.?0.:c==1.?C1:c==2.?C2:C3, cb=c==0.?C1:c==1.?C2:c==2.?C3:1.;
    float mid=.5*(ca+cb);
    float half_=step(mid,tf)*more;
    float cA=mix(ca,mid,half_), cB=mix(cb,mid,step(tf,mid)*more);
    float tw=(x1-x0)*S.x;
    float px=tf*tw, pa=cA*tw, pb=cB*tw;
    float rule=0.;
    float cr=min(abs(px-ca*tw),abs(px-cb*tw)); rule=max(rule,stroke(cr,1.*sc)*.8);
    rule=max(rule,stroke(abs(px-mid*tw),1.*sc)*.8*more);
    float rr=stroke(abs(fy-.0)*rp,1.*sc)*.55;
    float edge=stroke(min(abs(px),abs(px-tw)),1.2*sc);
    /* the cell's value: a short typed bar, written left to right as the row emerges */
    float cell=c*2.+half_;
    float hv=hashc(j,cell,tb);
    float pad=6.*sc;
    float len=mix(.25,.9,hv)*(pb-pa-2.*pad);
    float bar=stroke(abs(fy-.5)*rp,2.2*sc)*step(pa+pad,px)*step(px,pa+pad+len)*step(.1,hv);
    float order=(cA+.02)/1.02;
    bar*=step(order,typed);
    bar*=tb<.5?1.:unlock;
    float age=(top-L.y)/rp;
    vec3 ink=mix(IVORY,MUTED,smoothstep(.5,5.,age));
    col=mix(col,LINE,rr*vis);
    col=mix(col,LINE2,max(rule,edge)*vis);
    col=mix(col,ink,bar*vis*(.55+.45*smoothstep(8.,1.,age)));
    /* the private table is locked until beat 2: a close hatch over its cells */
    if(tb>.5){ float hd=(L.x+L.y)/(5.*sc); float hatch=stroke(abs(fract(hd)-.5)*5.*sc,1.*sc);
      col=mix(col,LINE2,hatch*vis*split*(1.-unlock)*.9); }
    /* the table head, just under the membrane */
    float head=stroke(abs(L.y-(top-rp*.35)),1.3*sc)*inT;
    col=mix(col,MUTED,head*.9);
  }
  /* ── the membrane: the context-aware translation layer ── */
  float dm=L.y-(ym+wv);
  float mline=max(stroke(abs(dm-4.*sc),1.7*sc),stroke(abs(dm+4.*sc),1.7*sc));
  col=mix(col,COPPER,sat(1.-abs(dm)/(4.5*sc))*.16*inX);
  col=mix(col,COPPER,mline*inX);
  fragColor=vec4(enc(col),1.);
}`,
    bed: layerBed, trim: 2.1,
  };
});
function layerBed(K, S) {
  const out = K.amp(0), now = K.now;
  K.drone(out, [65.41, 98, 130.81], [.5, .2, .08], { level: .03, cutoff: 300 });
  const mg = K.amp(0), f1 = K.filt('bandpass', 520, 2.2), f2 = K.filt('bandpass', 1450, 3), src = K.src('pink');
  src.connect(f1); src.connect(f2); const fm = K.amp(.9); f1.connect(fm); const fm2 = K.amp(.45); f2.connect(fm2); fm.connect(mg); fm2.connect(mg); K.chain(mg, K.pan(-.15), out);
  let nextSyl = now(), lastT = -1;
  const R = LAYER.rowsPerSec, cols = LAYER.cols.slice(0, -1);
  return { out,
    update(t, b) {
      const n = now();
      if (n > nextSyl) { const d = .07 + K.R() * .2; mg.gain.setTargetAtTime(K.R() < .2 ? .01 : (.06 + K.R() * .1) * (1 - .35 * K.bt(b, 3)), n, .03); f1.frequency.setTargetAtTime(380 + K.R() * 420, n, .04); f2.frequency.setTargetAtTime(1100 + K.R() * 900, n, .05); nextSyl = n + d; }
      if (lastT < 0 || t < lastT || t - lastT > 1) { lastT = t; return; }
      const split = K.bt(b, 1), unlock = K.bt(b, 2), more = K.bt(b, 3);
      /* a clean tick as each cell's value is typed; the shader writes cell c of row j at t = (j + order) / RATE */
      const j0 = Math.floor(lastT * R) - 1, j1 = Math.floor((t + .15) * R);
      for (let j = j0; j <= j1; j++) cols.forEach((c, ci) => {
        const tt = (j + (c + .02) / 1.02) / R; if (tt <= lastT || tt > t + .15) return;
        const when = n + (tt - t); if (when < n) return;
        K.knock(when, { f: 1500 + ci * 140, gain: .016, pan: split > .5 ? -.35 : -.05 + ci * .05 });
        if (unlock > .5) K.knock(when + .03, { f: 1700 + ci * 120, gain: .014, pan: .4 });
        if (more > .5) K.knock(when + .5 / R / cols.length, { f: 2100 + ci * 90, gain: .01, pan: (K.R() - .5) * .6 });
      });
      lastT = t;
    },
    beat(b, prev) {
      const n = now();
      if (b === 1 && prev < 1) { K.tone(220, n, { gain: .05, dur: 3, pan: -.3 }); K.tone(329.63, n + .14, { gain: .045, dur: 3, pan: .3 }); }
      else if (b === 2 && prev < 2) { K.knock(n, { f: 320, gain: .06, pan: .35 }); K.tone(293.66, n + .08, { gain: .05, dur: 3.2, pan: .3 }); }
      else if (b === 3 && prev < 3) [293.66, 369.99, 440].forEach((f, i) => K.tone(f, n + i * .11, { gain: .045, dur: 3.5, pan: -.2 + i * .2 }));
      else K.tone(220, n, { gain: .04 });
    } };
}

/* ───────────────────────── berg-liner ─────────────────────────
   A generic two-funnel ocean liner at night, portholes lit, steaming through fog towards a looming iceberg.
   Beat by beat it closes on the berg, and a Copper glow grows beneath the berg's waterline. */
define('berg-liner', (s, L) => {
  const { stepsJS, F, portrait } = L;
  const HEAD = -.24, SX = [0, 2.6, 5.0], SHIP0 = [0, 0, 22];
  const BC = [10.2, 0, 11.5], BS = 1.4, BR = .35;
  const dir = [Math.cos(HEAD), 0, Math.sin(HEAD)];
  const shipX = (t, b) => stepsJS(SX, b) + Math.min(t, 90) * .012;
  let lastB = 0, lastT = 0;
  const cam = (t, b, m) => { lastB = b; lastT = t; const dr = Math.min(t, 90) * .008;
    const ro = [0 + m[0] * .5 + dr, 1.25 + m[1] * .15, -4 + b * .6], ta = [3.6 + m[0] * .2 + dr, 2.1, 12];
    let f = 1.75;
    if (portrait()) { const k = shortPhone(); ro[0] += 2.4; ta[0] += 1.6; ta[1] -= 3.7 + 1.2 * k; f = 2.05 - .15 * k; }
    return { ro, ta, f }; };
  const glow = b => .12 + .38 * L.bt(b, 1) + .5 * L.bt(b, 2);
  return {
    kind: '3d', grain: .05, vig: .45, cam,
    wref: k => { if (k === 'ship') { const x = shipX(lastT, lastB); return [SHIP0[0] + dir[0] * (x - .8), 3.3, SHIP0[2] + dir[2] * (x - .8)]; }
      if (k === 'berg') return [BC[0] - .6, 3.3, BC[2] - 2.6]; return null; },
    uni: (t, b) => [shipX(t, b), glow(b), 0, 0],
    src: L.COMMON + L.LAND_A + NOISE3 + bergGLSL('bergB', BERG_L) + `
const vec3 SHIP0=vec3(${SHIP0.map(F).join(',')});
const vec3 SDIR=vec3(${F(dir[0])},0.,${F(dir[2])});
const vec3 BC=vec3(${BC.map(F).join(',')});
const float BS=${F(BS)};
const mat2 BROT=mat2(${F(Math.cos(BR))},${F(-Math.sin(BR))},${F(Math.sin(BR))},${F(Math.cos(BR))});
const vec3 FOG=vec3(.0145,.014,.0133);
const vec3 LAMP=vec3(.95,.82,.62);   /* the warm white of the liner's lamps */
vec3 toShip(vec3 p){ vec3 o=SHIP0+SDIR*uK.x; vec3 d=p-o; return vec3(dot(d,SDIR),d.y,dot(d,vec3(-SDIR.z,0.,SDIR.x))); }
float deckY(float x){ return 1.2+.3*pow(sat((x-.5)/5.5),2.)+.12*pow(sat((-x-1.)/5.),2.); }
float shipD(vec3 q){
  float bx=6.+.32*q.y;
  float bowT=sat((q.x-2.6)/(bx-2.6)), stT=sat((-q.x-4.6)/1.65);
  float hw=.72*sqrt(max(1.-bowT*bowT,0.))*sqrt(max(1.-stT*stT*stT,0.));
  float d=max(abs(q.z)-hw,max(q.y-deckY(q.x),-q.y-.6));
  d=max(d,max(q.x-bx,-q.x-6.25))*.62;
  d=min(d,sdBox(q-vec3(-.6,1.46,0.),vec3(3.7,.24,.6))-.02);
  d=min(d,sdBox(q-vec3(-.8,1.88,0.),vec3(2.7,.18,.53))-.02);
  d=min(d,sdBox(q-vec3(1.65,2.16,0.),vec3(.42,.12,.5))-.01);
  vec3 f=q; f.x+=(q.y-2.1)*.22;
  float e=min(length((f.xz-vec2(-2.,0.))/vec2(.34,.25)),length((f.xz-vec2(.15,0.))/vec2(.34,.25)));
  d=min(d,max((e-1.)*.25,abs(q.y-2.68)-.62));
  d=min(d,sdCyl(q-vec3(4.25,2.5,0.),.035,1.3));
  d=min(d,sdCyl(q-vec3(-4.9,2.3,0.),.035,1.05));
  return d; }
float bergL(vec3 p, float hi){ vec3 q=p-BC; q.xz=BROT*q.xz; return bergB(q/BS,hi)*BS; }
float marchShip(vec3 ro, vec3 rd, float tmax){
  vec3 o=SHIP0+SDIR*uK.x;
  vec3 a=ro-o; vec3 lro=vec3(dot(a,SDIR),a.y,dot(a,vec3(-SDIR.z,0.,SDIR.x)));
  vec3 lrd=vec3(dot(rd,SDIR),rd.y,dot(rd,vec3(-SDIR.z,0.,SDIR.x)));
  vec2 bh=boxHit(lro,lrd,vec3(-6.6,-.6,-.85),vec3(6.6,3.9,.85)); if(bh.x>bh.y||bh.y<0.) return 1e5;
  float t=max(bh.x,0.); float te=min(bh.y,tmax);
  for(int i=0;i<70;i++){ float d=shipD(lro+lrd*t); if(d<.0015*t) return t; t+=d; if(t>te) return 1e5; }
  return 1e5; }
float marchBerg(vec3 ro, vec3 rd, float tmax){
  vec2 bh=boxHit(ro,rd,BC-vec3(9.,.5,9.),BC+vec3(9.,7.,9.)); if(bh.x>bh.y||bh.y<0.) return 1e5;
  float t=max(bh.x,0.); float te=min(bh.y,tmax);
  for(int i=0;i<80;i++){ vec3 p=ro+rd*t; float d=bergL(p,0.); if(d<.002*t) return t; t+=d; if(t>te) return 1e5; }
  return 1e5; }
vec3 shipN(vec3 q){ vec2 e=vec2(.004,0.); return normalize(vec3(shipD(q+e.xyy)-shipD(q-e.xyy),shipD(q+e.yxy)-shipD(q-e.yxy),shipD(q+e.yyx)-shipD(q-e.yyx))); }
vec3 bergN(vec3 p){ vec2 e=vec2(.02,-.02);
  return normalize(e.xyy*bergL(p+e.xyy,1.)+e.yyx*bergL(p+e.yyx,1.)+e.yxy*bergL(p+e.yxy,1.)+e.xxx*bergL(p+e.xxx,1.)); }
/* lit windows: two rows of portholes on the hull, two rows of windows on the decks above; band-limited so they never shimmer */
float windows(vec3 q, vec3 n, float px){
  if(abs(n.z)<.55) return 0.;
  float e=0.;
  float aa=sat(1.-px*2.5);
  if(q.y<deckY(q.x)-.08&&q.x>-5.2&&q.x<4.6){
    float row=floor((q.y-.46)/.27);
    if(row>=0.&&row<2.){ float cy=.46+(row+.5)*.27; float k=floor(q.x/.17);
      float lit=step(.45,hash12(vec2(k,row+7.)))*(.6+.4*hash12(vec2(k,row+3.)));
      float dot_=smoothstep(.05,.02,length(vec2(fract(q.x/.17)-.5,(q.y-cy)/.17)*.17));
      float band=exp(-pow((q.y-cy)/.05,2.))*.45;
      e=mix(band*.5,dot_*lit,aa)*.8; } }
  float dk=(q.y-1.22)/.44;
  if(dk>0.&&dk<2.&&abs(q.z)>.48&&q.x>-4.2&&q.x<3.){
    float row=floor(dk); float cy=1.22+(row+.5)*.44; float k=floor(q.x/.2);
    float lit=step(.32,hash12(vec2(k,row+19.)))*(.55+.45*hash12(vec2(k,row+5.)));
    vec2 w=vec2(fract(q.x/.2)-.5,(q.y-cy)/.2);
    float win=smoothstep(.24,.18,abs(w.x))*smoothstep(.2,.14,abs(w.y));
    e=max(e,mix(.4,win*lit,aa)*.85); }
  return e; }
vec3 shipShade(vec3 q, vec3 rd, float t, out float em){
  vec3 n=shipN(q);
  float px=t*.0016;
  em=windows(q,n,px);
  float sup=step(deckY(q.x)+.02,q.y)*step(q.y,2.32)*step(abs(q.z),.62);
  float fun=step(2.06,q.y)*step(length(vec2(q.x+(q.y-2.1)*.22+.92,0.))-1.5,0.)*step(abs(q.z),.4);
  vec3 alb=mix(vec3(.014),vec3(.32,.31,.29),sup);
  alb=mix(alb,vec3(.06,.056,.052)*(q.y>3.05?.35:1.),fun);
  float amb=.03*(.6+.4*n.y);
  vec3 c=alb*(vec3(amb)+LAMP*(.05+.12*sat(n.y))*sup);
  c+=vec3(.02)*smoothstep(.04,.0,abs(q.y-deckY(q.x)))*step(q.y,deckY(q.x)+.01);
  return c+LAMP*em*1.8; }
vec3 bergShade(vec3 p, vec3 rd){
  vec3 n=bergN(p);
  float ao=sat(.4+.6*(bergL(p+n*.6,0.)/.6));
  vec3 alb=vec3(.48,.47,.455)*(.88+.18*vn3(p*.8));
  vec3 c=alb*.12*(.35+.65*n.y)*ao;
  c+=alb*.06*pow(1.-sat(dot(n,-rd)),2.);
  c+=alb*.07*sat(dot(n,normalize(vec3(-.6,.45,-.35))))*ao;
  vec3 sl=SHIP0+SDIR*(uK.x+1.)+vec3(0.,1.8,0.); vec3 dl=sl-p; float dd=dot(dl,dl);
  c+=alb*LAMP*.55*sat(dot(n,normalize(dl)))/(1.+dd*.05)*ao;
  c+=COPPER*alb*uK.y*.55*exp(-max(p.y,0.)*1.6)*sat(.4-n.y*.6)*ao;
  return c; }
vec3 fogGlow(vec3 ro, vec3 rd, float tHit, float onShip){
  vec3 g=vec3(0.);
  for(int i=0;i<4;i++){ float x=-3.6+float(i)*2.5; vec3 lp=SHIP0+SDIR*(uK.x+x)+vec3(0.,1.55+.25*float(i==2),0.);
    float s0=dot(lp-ro,rd); float h=length(ro+rd*max(s0,0.)-lp);
    g+=LAMP*(exp(-h*h*.7)*.035*(1.-onShip*.85)+exp(-h*h*.035)*.016*(1.-onShip*.5))*step(s0,tHit+2.); }
  return g; }
void main(){
  vec3 ro=uRo, rd=camRay(gl_FragCoord.xy);
  float ts=rd.y<0.?-ro.y/rd.y:1e5;
  float tsh=marchShip(ro,rd,min(ts,90.));
  float tb=marchBerg(ro,rd,min(min(ts,tsh),90.));
  vec3 col; float t;
  if(tb<1e4){ vec3 p=ro+rd*tb; col=bergShade(p,rd); t=tb; }
  else if(tsh<1e4){ float em; col=shipShade(toShip(ro+rd*tsh),rd,tsh,em); t=tsh; }
  else if(ts<1e4){
    vec3 p=ro+rd*ts; t=ts;
    vec2 q=p.xz; float e=.06; vec2 o=vec2(uTime*.04,uTime*.02);
    vec2 sq=q*vec2(.35,1.1);
    float h0=fbm3o(sq+o), hx=fbm3o(sq+vec2(e*.35,0.)+o), hz=fbm3o(sq+vec2(0.,e*1.1)+o);
    float k=.05/(1.+t*.03);
    vec3 n=normalize(vec3(-(hx-h0)/e*k*.25,1.,-(hz-h0)/e*k*1.6));
    vec3 rf=reflect(rd,n);
    float fr=.02+.98*pow(1.-max(dot(n,-rd),0.),5.);
    col=vec3(.0012)+FOG*.6*fr;
    float tr=marchShip(p+rf*.01,rf,60.);
    if(tr<1e4){ float em; vec3 sc=shipShade(toShip(p+rf*tr),rf,tr+t,em); col+=sc*fr*1.4*exp(-tr*.05); }
    float tbr=marchBerg(p+rf*.01,rf,30.);
    if(tbr<1e4) col+=bergShade(p+rf*tbr,rf)*fr*.7;
    /* the hidden mass glows Copper beneath the surface around the berg */
    vec2 bq=p.xz-BC.xz; float r=length(bq/vec2(10.,8.));
    float gl=(exp(-r*r*3.)*.8+exp(-r*r*.8)*.25)*(.75+.5*vnoise(p.xz*1.1+uTime*.15));
    col+=COPPER*uK.y*gl*(1.-.7*fr)*.17;
  }
  else { col=FOG*(.55+.45*sat(1.-rd.y*2.5)); t=200.; }
  float T=exp(-t*.04);
  col=mix(FOG*(.75+.35*sat(1.-abs(rd.y)*3.)),col,T);
  col+=fogGlow(ro,rd,t,step(tsh,1e4)*step(tsh,tb));
  fragColor=vec4(enc(tonemap(col*1.4)),1.);
}`,
    bed: linerBed, trim: 1,
  };
});
function linerBed(K, S) {
  const out = K.amp(0), now = K.now;
  const sea = K.sea(out, { level: .42, period: [8, 12], bright: 700 }); K.wind(out, { level: .16, base: 360, gust: .4 });
  const eng = K.drone(out, [36.7, 55], [.6, .3], { level: .05, cutoff: 110 }); K.lfo(1.55, .025, eng.gain);
  let horn = now() + 1.4, nextCreak = now() + 4;
  return { out,
    update(t, b) { sea.tick(); const n = now();
      if (n > horn) { K.foghorn(n + .05); horn = n + 24 + K.R() * 8; }
      if (n > nextCreak) { creak(K, n, { gain: .05, centre: 420 + K.R() * 300, pan: -.3 + K.R() * .3, n: 10 }); nextCreak = n + 5 + K.R() * 6; } },
    beat(b, prev) { const n = now();
      if (b === 1 && prev < 1) { creak(K, n, { gain: .07, centre: 480, n: 16 }); groan(K, out, n + .3, { f: 46, dur: 3.2, gain: .05 }); K.tone(146.83, n, { gain: .045, dur: 4 }); }
      else if (b === 2 && prev < 2) { K.thump(n, { f0: 48, f1: 30, dur: 2.8, gain: .22 }); groan(K, out, n + .1, { f: 40, dur: 4, gain: .06 }); K.swell(out, n, { gain: .22, cutoff: 140 }); }
      else K.tone(196, n, { gain: .04 }); } };
}

/* ───────────────────────── berg-compass ─────────────────────────
   A compass on a chart under a lamp. Beat 0: the Copper needle wanders while current lines drift across the chart.
   Beat 1: it settles on a heading, and a Copper course is ruled across the chart. */
const COMPASS = { heading: .5 };
const needleAngle = (t, b) => {
  const w = .1 + .55 * Math.sin(t * .43) + .3 * Math.sin(t * 1.07 + 1.3) + .12 * Math.sin(t * 2.3 + .4);
  const T = COMPASS.heading, k = Math.min(1, Math.max(0, b));
  return T + (w - T) * (1 - k) * (1 - k) + .28 * Math.sin(k * Math.PI * 3) * (1 - k) + .008 * Math.sin(t * 1.3) * k;
};
define('berg-compass', (s, L) => {
  const { F, portrait } = L;
  const cam = (t, b, m) => { const dr = Math.min(t, 90) * .004;
    const ro = [-1.95 + m[0] * .25 + dr, 2.75 + m[1] * .12 - b * .12, -2.5 + b * .12], ta = [-.62 + m[0] * .06 + dr * .5, 0, .12];
    let f = 1.8;
    if (portrait()) { const k = shortPhone(); ro[0] += .9; ta[0] += .2 + .12 * k; ta[2] -= 1.15 + .45 * k; ro[2] -= .3; f = 1.85 - .2 * k; }
    return { ro, ta, f }; };
  return {
    kind: '3d', grain: .045, vig: .42, cam,
    uni: (t, b) => [needleAngle(t, b), L.smooth(.35, 1, b), 0, 0],
    src: L.COMMON + L.LAND_A + NOISE3 + `
float stroke(float d, float w){ return sat(w*.5-d+.5); }
const vec3 LAMPP=vec3(-1.7,2.3,1.3);
const vec3 LAMPC=vec3(1.,.93,.84);
const float HEAD=${F(COMPASS.heading)};
float spot(vec3 p, float dl){ vec3 sd=normalize(vec3(.35,0.,-.15)-LAMPP); float c=dot(normalize(p-LAMPP),sd);
  return 2.9/(1.+dl*dl*.12)*(.18+.82*smoothstep(.72,.95,c)); }
float sdRCyl(vec3 p, float ra, float h, float rb){ vec2 d=vec2(length(p.xz)-ra+rb,abs(p.y)-h+rb); return min(max(d.x,d.y),0.)+length(max(d,0.))-rb; }
float needleD(vec3 p, out float half_){
  float c=cos(uK.x), s=sin(uK.x);
  vec2 q=vec2(p.x*s+p.z*c, p.x*c-p.z*s);   /* q.x along the needle (north positive), q.y across */
  half_=step(0.,q.x);
  float Ln=.585, Wn=.052;
  float dd=(abs(q.x)*Wn+abs(q.y)*Ln-Ln*Wn)/sqrt(Ln*Ln+Wn*Wn);
  float th=.007*(1.-abs(q.y)/Wn*.6);
  return max(dd,abs(p.y-.124)-th); }
float compD(vec3 p, out float m){
  float half_;
  float h=sdRCyl(p-vec3(0.,.07,0.),.8,.07,.03);
  h=smax(h,-(sdCyl(p-vec3(0.,.2,0.),.705,.095)),.006);
  float rim=length(vec2(length(p.xz)-.755,p.y-.142))-.03;
  float d=min(h,rim); m=0.;
  float nd=needleD(p,half_); if(nd<d){ d=nd; m=1.+half_; }
  float pv=sdCyl(p-vec3(0.,.12,0.),.026,.022)-.004; if(pv<d){ d=pv; m=3.; }
  return d; }
float sceneD(vec3 p){ float m; return min(p.y,compD(p,m)); }
float softSh(vec3 ro, vec3 L, float tmax){ float r=1., t=.012;
  for(int i=0;i<28;i++){ float m; float h=compD(ro+L*t,m); r=min(r,10.*h/t); t+=clamp(h,.008,.15); if(r<.005||t>tmax) break; }
  return sat(r); }
vec3 cNormal(vec3 p){ vec2 e=vec2(.0015,0.); float m;
  return normalize(vec3(compD(p+e.xyy,m)-compD(p-e.xyy,m),compD(p+e.yxy,m)-compD(p-e.yxy,m),compD(p+e.yyx,m)-compD(p-e.yyx,m))); }
/* the printed card: a ring of ticks, two rules and an eight-point rose, in graphite on pale card */
vec3 card(vec2 q, float px){
  float r=length(q), a=atan(q.x,q.y);
  vec3 c=vec3(.30,.293,.28);
  float ink=0.;
  ink=max(ink,stroke(abs(r-.69)/px,1.2)); ink=max(ink,stroke(abs(r-.6)/px,1.1)*.8); ink=max(ink,stroke(abs(r-.2)/px,1.)*.6);
  float st=6.2831853/72.; float k=floor(a/st+.5); float da=abs(a-k*st)*r;
  float m6=mod(k,6.), m18=mod(k,18.);
  float len=m18<.5?.14:m6<.5?.09:.05;
  ink=max(ink,stroke(da/px,m6<.5?1.6:1.)*step(.69-len,r)*step(r,.69));
  float sa=6.2831853/8.; float j=floor(a/sa+.5); float dl=a-j*sa;
  vec2 u=vec2(cos(dl),sin(dl))*r;
  float isLong=1.-mod(j,2.);
  float Lp=mix(.3,.5,isLong), w0=mix(.05,.075,isLong);
  float inside=step(0.,u.x)*step(abs(u.y),w0*(1.-u.x/Lp));
  vec3 rose=u.y>0.?vec3(.42,.41,.39):vec3(.075,.072,.068);
  c=mix(c,rose,inside*(isLong>.5?1.:.85));
  float edge=stroke((abs(u.y)-w0*(1.-u.x/Lp))/px,1.)*step(0.,u.x)*step(u.x,Lp);
  ink=max(ink,edge*.7);
  return mix(c,vec3(.035,.033,.031),ink); }
/* the chart: paper, a coast with soundings contours, a faint graticule, drifting current lines and the ruled course */
vec3 chart(vec3 p, float px, out float cu){
  vec2 q=p.xz;
  float g=.85+.15*vnoise(q*70.)+.05*vnoise(q*9.);
  vec3 c=vec3(.18,.175,.166)*g;
  float land=fbm3o(q*.55+vec2(2.3,-1.1))+.18*(q.x*.15-q.y*.25);
  float lf=smoothstep(.63,.635,land);
  float hat=stroke(abs(fract((q.x-q.y)*26.)-.5)/max(fwidth((q.x-q.y)*26.),1e-4),1.)*.35;
  c=mix(c,c*.82,lf); c=mix(c,vec3(.06),hat*lf);
  float ink=0.;
  float fw=max(fwidth(land),1e-4);
  ink=max(ink,stroke(abs(land-.633)/fw,1.6));
  for(int i=1;i<=3;i++){ float lv=.633-float(i)*.055; float dsh=step(.5,fract(atan(q.y,q.x)*18.+float(i)));
    ink=max(ink,stroke(abs(land-lv)/fw,1.)*.45*(i==1?1.:dsh)); }
  vec2 gq=abs(fract(q/.9+.5)-.5)*.9; ink=max(ink,stroke(min(gq.x,gq.y)/px,1.)*.22);
  /* current lines: streamlines of a slow flow, with dashes drifting along them */
  float psi=q.y*.9+.32*sin(q.x*1.25+.6)+.16*sin(q.x*2.6-q.y*.9+1.);
  float sp=.34; float li=floor(psi/sp+.5);
  float d2=abs(psi-li*sp)/max(fwidth(psi),1e-4);
  float ph=fract(q.x*.9-uTime*.07*(1.+.25*hash11(li))+hash11(li*3.1));
  float dash=smoothstep(0.,.03,ph)*smoothstep(.78,.74,ph);
  float head=step(.66,ph)*step(ph,.78);
  float cur=stroke(d2,mix(1.4,2.4,head*(ph-.66)/.12))*dash*(1.-lf)*(.85-.35*bt(1.));
  c=mix(c,vec3(.075,.072,.068),cur*.85);
  c=mix(c,vec3(.045,.043,.04),ink*(1.-lf*.3));
  /* the course, ruled from the compass along its heading */
  vec2 dir=vec2(sin(HEAD),cos(HEAD));
  float al=dot(q,dir), ac=dot(q,vec2(dir.y,-dir.x));
  float prog=.82+1.45*uK.y;
  float course=stroke(abs(ac)/px,1.6)*step(.82,al)*step(al,prog)*step(.01,uK.y);
  vec2 endp=dir*prog; float mk=step(max(abs(q.x-endp.x),abs(q.y-endp.y)),.035)*smoothstep(.85,1.,uK.y);
  cu=max(course,mk);
  return c; }
void main(){
  vec3 ro=uRo, rd=camRay(gl_FragCoord.xy);
  float px=1.6/uRes.y*length(uTa-uRo)/uFocal;
  vec3 col; float t=1e5; float m=0.;
  /* the housing's bounding cylinder first; everything else is the chart plane */
  float tp=rd.y<0.?-ro.y/rd.y:1e5;
  vec2 bh=boxHit(ro,rd,vec3(-.84,-.01,-.84),vec3(.84,.2,.84));
  if(bh.x<bh.y&&bh.y>0.){ float tt=max(bh.x,0.);
    float dm=1e5, tm=0.;
    for(int i=0;i<110;i++){ vec3 p=ro+rd*tt; float d=compD(p,m); if(d<dm){ dm=d; tm=tt; } if(d<.0004*tt){ t=tt; break; } tt+=d*.9; if(tt>bh.y) break; }
    if(t>1e4&&dm<.002){ t=tm; compD(ro+rd*t,m); } }
  vec3 Lc;
  if(t<1e4){
    vec3 p=ro+rd*t; vec3 n=cNormal(p);
    vec3 L=LAMPP-p; float dl=length(L); L/=dl;
    float sh=softSh(p+n*.002,L,3.);
    float E=spot(p,dl);
    vec3 h=normalize(L-rd);
    float r=length(p.xz);
    vec3 alb; float spec, rough;
    if(m>2.5){ alb=vec3(.3,.29,.27); spec=.6; rough=40.; }
    else if(m>1.5){ alb=COPPER*.85; spec=.5; rough=30.; }
    else if(m>.5){ alb=vec3(.06,.058,.055); spec=.4; rough=30.; }
    else if(r<.71&&p.y<.11){ alb=card(p.xz,px); spec=.03; rough=8.; }
    else { alb=vec3(.045,.043,.041); spec=.55; rough=24.; }
    float dif=sat(dot(n,L));
    col=alb*(LAMPC*E*dif*sh+vec3(.02)*(.5+.5*n.y));
    col+=LAMPC*E*spec*pow(sat(dot(n,h)),rough)*sh*.35;
    if(m>1.5&&m<2.5) col+=COPPER*.25;
  } else if(tp<1e4){
    vec3 p=ro+rd*tp; t=tp;
    float cu; vec3 alb=chart(p,px,cu);
    vec3 L=LAMPP-p; float dl=length(L); L/=dl;
    float sh=softSh(p+vec3(0.,.002,0.),L,3.);
    float E=spot(p,dl);
    float ao=1.-.55*exp(-max(length(p.xz)-.8,0.)*14.);
    col=alb*(LAMPC*E*L.y*sh+vec3(.02))*ao;
    col=mix(col,COPPER*(E*L.y*.9+.15),cu);
  } else col=vec3(.004);
  /* the glass: a faint tint and the lamp's reflection, over the housing's opening */
  float tg=rd.y<0.?(.15-ro.y)/rd.y:1e5;
  if(tg>0.&&tg<t){ vec3 g=ro+rd*tg; float r=length(g.xz);
    if(r<.72){ vec3 rf=reflect(rd,vec3(0.,1.,0.)); vec3 L=normalize(LAMPP-g);
      float fr=.04+.96*pow(1.-sat(-rd.y),5.);
      col*=.9;
      col+=LAMPC*(pow(sat(dot(rf,L)),900.)*1.6+pow(sat(dot(rf,L)),40.)*.05)*(.5+.5*fr);
      col+=vec3(.012)*fr; } }

  fragColor=vec4(enc(tonemap(col*1.25)),1.);
}`,
    bed: compassBed, trim: 1,
  };
});
function compassBed(K, S) {
  const out = K.amp(0), now = K.now;
  const muf = K.amp(1); K.chain(muf, K.filt('lowpass', 900, .5), out);
  const sea = K.sea(muf, { level: .38, period: [8, 12], bright: 600 }); K.wind(muf, { level: .12, base: 300, gust: .5 });
  K.drone(out, [73.42, 110], [.5, .2], { level: .022, cutoff: 260 });
  let prevA = null, prevD = 0, nextCreak = now() + 3, settled = false;
  return { out,
    update(t, b) { sea.tick(); const n = now(); const a = needleAngle(t, b);
      if (prevA !== null) { const d = a - prevA; if (Math.abs(d) > 1e-4) { if (prevD && Math.sign(d) !== Math.sign(prevD) && b < .97) K.knock(n + .01, { f: 2400 + K.R() * 300, gain: .018, pan: .25 }); prevD = d; } }
      prevA = a;
      if (b > .98 && !settled) { settled = true; K.knock(n, { f: 2200, gain: .02, pan: .25 }); } else if (b < .5) settled = false;
      if (n > nextCreak) { creak(K, n, { gain: .035, centre: 380 + K.R() * 200, pan: -.4 + K.R() * .8, n: 9 }); nextCreak = n + 6 + K.R() * 7; } },
    beat(b, prev) { const n = now();
      if (b === 1 && prev < 1) { [293.66, 440].forEach((f, i) => K.tone(f, n + .5 + i * .14, { gain: .05, dur: 4.5, pan: .2 }));
        const g = K.amp(0), bp = K.filt('bandpass', 3200, 1.4); K.chain(K.src('white', n + 2.6), bp, g, K.pan(.3), out);
        g.gain.setValueAtTime(0, n + .5); g.gain.linearRampToValueAtTime(.025, n + .7); g.gain.setValueAtTime(.025, n + 1.9); g.gain.linearRampToValueAtTime(0, n + 2.3); }
      else K.tone(196, n, { gain: .04 }); } };
}
function sat(x) { return Math.min(1, Math.max(0, x)); }

})();

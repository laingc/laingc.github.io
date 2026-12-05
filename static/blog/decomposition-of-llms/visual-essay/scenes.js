/* The decomposition of large language models: this essay's own scene types.
   The artefact is one machine. Seen as a chatbot it is a sealed housing (dllm-housing). Opened, it is four
   machined modules on one axis, one per function (dllm-modules, explode). Reassembled around a searchable
   index, the same modules make a different product (dllm-modules, recompose). The lookup itself is drawn as
   an Ash line drawing of an embedding space (dllm-space). The close is a plain of many assemblies of the same
   modules, each a different product (dllm-field). */
(() => {
'use strict';
const VE = window.VisualEssay;

/* ───────── the four modules, shared by the 3D types ─────────
   Local frame: the module's axis is x, its centre is the origin. Radius R; half-lengths H0..H3.
   0 input interpretation: a shallow receiving dish on the front face.
   1 embedding and embedding search: a drum carrying a lattice of cells.
   2 synthesis: a core with fins that converge towards the next stage.
   3 generation: a nozzle with one output slot. */
const MOD_GLSL = `
const float R=.5;
const float H0=.26, H1=.38, H2=.30, H3=.34;
float cylX(vec3 p, float r, float h){ vec2 d=abs(vec2(length(p.yz),p.x))-vec2(r,h); return min(max(d.x,d.y),0.)+length(max(d,0.)); }
float rcylX(vec3 p, float r, float h, float e){ return cylX(p,r-e,h-e)-e; }
float m0(vec3 p){
  float d=rcylX(p,R,H0,.03);
  d=max(d,-(length(p-vec3(-H0-.7467,0.,0.))-.8667));
  vec3 q=vec3(p.x-(H0-.07),p.yz); d=min(d,rcylX(q,R+.014,.03,.01));
  return min(d,cylX(p-vec3(H0+.03,0.,0.),.2,.03)); }
float m1(vec3 p){
  float d=rcylX(p,R-.012,H1,.025);
  vec3 q=vec3(abs(p.x)-(H1-.05),p.yz); d=min(d,rcylX(q,R+.01,.024,.008));
  d=max(d,-cylX(p-vec3(-H1,0.,0.),.21,.04));
  return min(d,cylX(p-vec3(H1+.03,0.,0.),.2,.03)); }
float m2(vec3 p){
  float d=cylX(p,.33,H2);
  float a=atan(p.z,p.y); const float S=6.2831853/12.; a=mod(a+S*.5,S)-S*.5;
  float r=length(p.yz); vec2 q=vec2(r*cos(a),r*sin(a));
  float k=sat((p.x+H2)/(2.*H2));
  float rt=mix(R,.37,k*k);
  d=min(d,max(max(abs(q.y)-.018,abs(p.x-.01)-H2+.02),max(q.x-rt,.3-q.x)));
  d=min(d,rcylX(p-vec3(-H2+.03,0.,0.),R,.03,.01));
  d=max(d,-cylX(p-vec3(-H2,0.,0.),.21,.04));
  return min(d,cylX(p-vec3(H2+.03,0.,0.),.2,.03)); }
float m3(vec3 p){
  float d=rcylX(p-vec3(-.09,0.,0.),R,H3-.09,.03);
  d=min(d,sdCappedCone(vec3(p.y,p.x-(H3-.13),p.z),.13,R-.03,.27)-.012);
  d=max(d,-sdBox(p-vec3(H3,0.,0.),vec3(.07,.026,.19)));
  return max(d,-cylX(p-vec3(-H3,0.,0.),.21,.04)); }
float modBound(vec3 p, float h){ vec3 q=abs(p)-vec3(h+.08,R+.06,R+.06); return length(max(q,0.)); }
`;

/* metal and ground shading shared by the 3D types (needs LAND_A, AIR and LAND_B) */
const SHADE_GLSL = `
float aoObj(vec3 p, vec3 n){ float o=0., w=1.;
  for(int i=1;i<=4;i++){ float h=.035*float(i*i); o+=w*(h-min(pSDF(p+n*h),p.y+n.y*h)); w*=.62; }
  return sat(1.-o*2.2); }
float shadowAt(vec3 ro, vec3 L){
  float res=1., t=.02+.008*hash12(gl_FragCoord.xy), ph=1e10;
  for(int i=0;i<44;i++){ float h=pSDF(ro+L*t);
    float y=h*h/(2.*ph); float d=sqrt(max(h*h-y*y,0.)); res=min(res,8.*d/max(1e-4,t-y)); ph=h;
    t+=clamp(h,.02,.4); if(res<.002||t>9.) break; }
  return sat(res); }
vec3 metal(vec3 p, vec3 n, vec3 rd, float sh, float ao, vec3 alb, float gloss){
  float dif=sat(dot(n,LDIR))*sh;
  vec3 h=normalize(LDIR-rd);
  float spec=pow(sat(dot(n,h)),gloss)*sh;
  float fr=.04+.96*pow(1.-sat(dot(n,-rd)),5.);
  vec3 env=sky(reflect(rd,n));
  float amb=(.5+.5*n.y)*ao;
  float rim=sat(dot(n,normalize(vec3(-LDIR.x,.25,-LDIR.z))))*.35;
  return alb*(SUNC*dif*3.+SKYA*(amb+rim)*1.6)+SUNC*spec*(.18+.8*fr)*.55+env*fr*.55*ao; }
vec3 groundShade(vec3 p, vec3 n, float sh, float ao){
  float g=fbm3o(p.xz*.55)*.6+vnoise(p.xz*7.)*.25+vnoise(p.xz*31.)*.15;
  vec3 alb=vec3(.034,.032,.030)*(.65+.7*g);
  float dif=sat(dot(n,LDIR))*sh;
  return alb*(SUNC*dif*3.+SKYA*(.6+.4*n.y)*1.4)*ao; }
`;

/* camera helpers: the subject sits right of the copy on wide screens and in the upper half on phones */
const P = () => innerHeight > innerWidth;
const R_JS = .5;
/* ?preview centres the subject for the link-preview still, which is rendered without the words */
const PREVIEW = /[?&]preview\b/.test(location.search);
const vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const vnorm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/* orbit a subject at C: azimuth th (radians, 0 looks along +z, positive puts the camera on the -x side),
   distance d, height h above C; then aim so C lands at screen offset (sx, sy) in ray units */
function orbit(C, th, d, h, sx, sy, f) {
  const ro = [C[0] - Math.sin(th) * d, C[1] + h, C[2] - Math.cos(th) * d];
  const fw = vnorm(vsub(C, ro)), r = vnorm([fw[2], 0, -fw[0]]), u = [fw[1] * r[2] - fw[2] * r[1], fw[2] * r[0] - fw[0] * r[2], fw[0] * r[1] - fw[1] * r[0]];
  const D = Math.hypot(...vsub(C, ro)) / f;
  return { ro, ta: [C[0] - (r[0] * sx + u[0] * sy) * D, C[1] - (r[1] * sx + u[1] * sy) * D, C[2] - (r[2] * sx + u[2] * sy) * D], f };
}

/* ───────────────────────── dllm-modules ─────────────────────────
   explode: the four modules on one axis; a gap opens beat by beat, and the module under discussion is lit.
   recompose: the same modules reassembled around a searchable index; generation set aside on the ground. */
VE.define('dllm-modules', (s, L) => {
  const { F, stepsJS, stepsGLSL, stepsGLSL3 } = L;
  const Y = .95, mode = s.mode || 'explode';
  /* the four centres when assembled; each beat opens one gap (explode) or seats parts (recompose) */
  const C = [-1.02, -.38, .30, .94];
  let pos, lit, rackFill = [0], hits = [0], seams = [0], RX = 0;
  if (mode === 'explode') {
    const g = (o) => C.map((c, i) => [c + o[i], Y, 0]);
    pos = [g([0, 0, 0, 0]), g([-.25, .25, .25, .25]), g([-.5, 0, .5, .5]), g([-.75, -.25, .25, .75]), g([-1.0, -.5, 0, 1.05])];
    lit = [[0, 1, 0, 0, 0], [0, 0, 1, 0, 0], [0, 0, 0, 1, 0], [0, 0, 0, 0, 1]];
    seams = [1, 0, 0, 0, 0];
  } else {
    /* seated layout, left to right: interpretation, embedding search, the index, synthesis */
    const x0 = -1.75, c0 = x0, c1 = c0 + .26 + .38, cr = c1 + .38 + .62, c2 = cr + .62 + .30;
    const aside = [1.45, .5, -1.25];
    pos = [
      [[c0 - .55, Y + .45, -.55], [c0, Y, 0], [c0, Y, 0]],
      [[c1 - .2, Y - .3, .7], [c1, Y, 0], [c1, Y, 0]],
      [[c2 + .45, Y + .55, .55], [c2 + .4, Y + .45, .5], [c2, Y, 0]],
      [aside, aside, aside],
    ];
    pos = [0, 1, 2].map(b => pos.map(m => m[b]));
    lit = [[0, .25, .12], [0, .7, .18], [0, 0, 1], [0, 0, 0]];
    rackFill = [0, 1, 1]; hits = [0, .35, 1];
    RX = cr;
  }
  const P3 = i => stepsGLSL3(pos.map(b => b[i]));
  const posJS = (i, b) => [0, 1, 2].map(k => stepsJS(pos.map(p => p[i][k]), b));
  /* wref() gets no beat, so cam() records the beat it was last asked for (the engine calls cam first) */
  let beatNow = 0;
  return { kind: '3d', grain: .045, vig: .38, mode,
    wref: key => {
      const m = /^mod:(\d)$/.exec(key);
      if (m) { const i = +m[1], p = posJS(i, beatNow); return [p[0], p[1] + R_JS + .16, p[2]]; }
      const mb = /^modb:(\d)$/.exec(key);
      if (mb) { const i = +mb[1], p = posJS(i, beatNow); return [p[0], p[1] - R_JS - .1, p[2]]; }
      if (key === 'index') return [RX, Y + .62, 0];
      return null;
    },
    cam: (t, b, m) => { beatNow = b; const dr = Math.min(t, 90) * .0025 - .1;
      const D2R = Math.PI / 180;
      if (mode === 'explode') {
        if (P()) return orbit([0, Y, 0], (stepsJS([22, 22, 12, 2, -10], b) + dr * 30) * D2R, 7.4, 2.5, 0, .84, 1.9);
        const th = (stepsJS([36, 36, 20, 4, -21], b) + dr * 40 + m[0] * 5) * D2R;
        if (PREVIEW) return orbit([0, Y - .1, 0], th, 5.4, 1.45, 0, .02, 1.9);
        return orbit([0, Y, 0], th, stepsJS([6.6, 6.6, 6.6, 6.8, 7.3], b), 1.55 + m[1] * .2, stepsJS([.42, .42, .4, .36, .3], b), .02, 1.9);
      }
      const th = (22 + dr * 40 + m[0] * 5) * D2R;
      return P() ? orbit([.1, Y - .2, -.4], th, 7.8, 3.0, 0, .84, 1.9) : orbit([.15, Y - .2, -.4], th, 6.9, 1.95 + m[1] * .2, .52, -.02, 1.9);
    },
    src: L.COMMON + L.LAND_A + `
#define STEPS 110
#define RECOMPOSE ${mode === 'recompose' ? 1 : 0}
const float STEPK=1.; const float TMAX=60.;
${L.AIR({ ldir: [-.62, .55, -.3], gdir: [.45, .07, 1], sun: [.80, .77, .73], skya: [.034, .033, .032], skyH: [.060, .058, .055], skyZ: [.005, .0048, .0046], glow: [.15, .135, .12], haze: [.044, .042, .040], hazeSun: [.10, .093, .086], dens: .028, fall: .35, sheet: 6., sheetY: .5 })}
const float Y=${F(Y)};
vec3 P0,P1,P2,P3; float I0,I1,I2,I3;
const vec3 FLIP3=vec3(${mode === 'recompose' ? '-1.,1.,-1.' : '1.,1.,1.'});
${MOD_GLSL}
float tM(vec2 p){ return 0.; }
float tD(vec2 p){ return .006*vnoise(p*5.)+.002*vnoise(p*23.); }
#if RECOMPOSE
const float RX=${F(RX)};
float FILL, HIT;
/* the searchable index: a tray of document cards between two end plates; retrieved cards lift */
float cardTop(float k){ return .2+.09*hash11(k*1.93+.4)+.16*step(.74,hash11(k*3.71+1.3))*HIT; }
float rack(vec3 p){
  vec3 q=p-vec3(RX,Y,0.);
  float d=sdBox(q-vec3(0.,-.4,0.),vec3(.58,.06,.4))-.015;
  d=min(d,sdBox(vec3(abs(q.x)-.6,q.y,q.z),vec3(.028,.46,.44))-.014);
  float px=q.x+.51; float k0=floor(px/.085+.5);
  for(int j=-1;j<=1;j++){ float k=clamp(k0+float(j),0.,12.);
    if(k>FILL*12.+.01) continue;
    float top=cardTop(k), bot=-.34;
    d=min(d,sdBox(vec3(px-k*.085,q.y-(top+bot)*.5,q.z),vec3(.012,(top-bot)*.5,.34))-.003); }
  return d; }
#endif
float pSDF(vec3 p){
  float d=1e5, b;
  b=modBound(p-P0,H0); d=min(d,b>.45?b:m0(p-P0));
  b=modBound(p-P1,H1); d=min(d,b>.45?b:m1(p-P1));
  b=modBound(p-P2,H2); d=min(d,b>.45?b:m2(p-P2));
  b=modBound(p-P3,H3); d=min(d,b>.45?b:m3(FLIP3*(p-P3)));
#if RECOMPOSE
  b=length(max(abs(p-vec3(RX,Y,0.))-vec3(.7,.55,.52),0.)); d=min(d,b>.45?b:rack(p));
#endif
  return d; }
int objId(vec3 p){
  float d=m0(p-P0); int id=0; float e;
  e=m1(p-P1); if(e<d){ d=e; id=1; }
  e=m2(p-P2); if(e<d){ d=e; id=2; }
  e=m3(FLIP3*(p-P3)); if(e<d){ d=e; id=3; }
#if RECOMPOSE
  e=rack(p); if(e<d){ d=e; id=4; }
#endif
  return id; }
` + L.LAND_B + SHADE_GLSL + `
/* Copper ember detail for a module, by id, in its local frame */
vec3 ember(int id, vec3 q, vec3 n, float I){
  float r=length(q.yz);
  if(id==0){ float dish=step(q.x,-H0+.13)*step(r,.45)*step(n.x,-.2);
    float rings=.35+.65*smoothstep(.25,.0,abs(fract(r*11.)-.5));
    return COPPER*dish*rings*(1.-.6*r/.45)*I*1.5; }
  if(id==1){ float band=step(abs(q.x),H1-.09)*step(abs(n.x),.4);
    float a=atan(q.z,q.y); vec2 u=vec2(a*R,q.x)/.072; vec2 ci=floor(u), cf=fract(u);
    float cell=step(.18,cf.x)*step(cf.x,.82)*step(.18,cf.y)*step(cf.y,.82);
    float on=step(.7,hash12(ci+floor(uTime*.5)*vec2(7.,3.)));
    return COPPER*band*cell*on*I*1.05; }
  if(id==2){ float fin=step(.335,r)*step(abs(q.x),H2-.03);
    float k=sat((q.x+H2)/(2.*H2)); float rt=mix(R,.37,k*k);
    return COPPER*fin*smoothstep(rt-.03,rt-.002,r)*I*.75; }
  if(id==3){ float slot=step(H3-.08,q.x)*step(abs(q.y),.03)*step(abs(q.z),.2);
    return (COPPER*3.+vec3(.9,.5,.25)*.6)*slot*I; }
  return vec3(0.); }
float lineGlow(vec3 ro, vec3 rd, vec3 o, vec3 u, float tHit, float x0, float x1, float wpx, out float s){
  vec3 w0=ro-o; float b=dot(rd,u), d=dot(rd,w0), e=dot(u,w0);
  float den=1.-b*b; s=0.; if(den<1e-5) return 0.;
  float tr=(b*e-d)/den; s=(e-b*d)/den;
  if(tr<0.||tr>tHit+.02||s<x0||s>x1) return 0.;
  float dist=length(ro+rd*tr-(o+u*s));
  float px=tr*2./(max(uRes.x*.75,min(uRes.y,uRes.x*1.05))*uFocal);
  return sat(1.-dist/(px*wpx)); }
void main(){
  P0=${P3(0)}; P1=${P3(1)}; P2=${P3(2)}; P3=${P3(3)};
  I0=${stepsGLSL(lit[0])}; I1=${stepsGLSL(lit[1])}; I2=${stepsGLSL(lit[2])}; I3=${stepsGLSL(lit[3])};
  float SEAM=${stepsGLSL(seams)};
#if RECOMPOSE
  FILL=${stepsGLSL(rackFill)}; HIT=${stepsGLSL(hits)};
#endif
  vec3 ro=uRo, rd=camRay(gl_FragCoord.xy);
  float isP; float t=march(ro,rd,TMAX,isP);
  vec3 col; float tS=t;
  if(t>TMAX){ col=sky(rd); t=TMAX*1.4; tS=1e5; }
  else{
    vec3 p=ro+rd*t;
    if(isP>.5){
      vec3 n=pNormal(p); int id=objId(p);
      float sh=shadowAt(p+n*.01,LDIR), ao=aoObj(p,n);
      vec3 c=id==0?P0:id==1?P1:id==2?P2:id==3?P3:vec3(0.);
      vec3 q=p-c;
      float face=smoothstep(.75,.95,abs(n.x));
      float brushed=.85+.3*vnoise(vec2(length(q.yz)*90.,0.));
      float turned=.86+.28*vnoise(vec2(q.x*170.,float(id)*7.));
      vec3 alb=mix(vec3(.036,.034,.032)*turned,vec3(.085,.081,.076)*brushed,face);
      float gl=mix(48.,90.,face);
      if(id==1){ float a=atan(q.z,q.y); vec2 u=vec2(a*R,q.x)/.072; vec2 cf=fract(u);
        float cell=step(.18,cf.x)*step(cf.x,.82)*step(.18,cf.y)*step(cf.y,.82)*step(abs(q.x),H1-.09)*step(abs(n.x),.4);
        alb*=1.-.55*cell; }
#if RECOMPOSE
      if(id==4){ vec3 rq=p-vec3(RX,Y,0.); alb=vec3(.04,.038,.036); gl=40.;
        float card=step(abs(rq.x),.565)*step(abs(rq.z),.35)*step(-.33,rq.y);
        alb=mix(alb,vec3(.11,.105,.098),card); gl=mix(40.,14.,card);
      }
#endif
      col=metal(p,n,rd,sh,ao,alb,gl);
      float I=id==0?I0:id==1?I1:id==2?I2:id==3?I3:0.;
      if(id<4) col+=ember(id,q,n,I);
      if(id<4){ float hx=id==0?H0:id==1?H1:id==2?H2:H3;
        float rr=length(q.yz); col+=COPPER*SEAM*1.1*smoothstep(hx-.03,hx-.004,abs(q.x))*smoothstep(R-.06,R-.01,rr)*step(rr,R+.02); }
#if RECOMPOSE
      if(id==4){ vec3 rq=p-vec3(RX,Y,0.); float px=rq.x+.51; float k=clamp(floor(px/.085+.5),0.,12.);
        float sel=step(.74,hash11(k*3.71+1.3))*step(abs(rq.x),.565)*step(abs(rq.z),.35);
        float top=cardTop(k);
        col+=COPPER*sel*HIT*smoothstep(top-.14,top,rq.y)*1.6; }
#endif
    } else {
      vec3 n=tNormal(p.xz,t);
      float sh=shadowAt(p+n*.02,LDIR), ao=1.;
      for(int i=0;i<4;i++){ vec3 c=i==0?P0:i==1?P1:i==2?P2:P3; float hx=i==0?H0:i==1?H1:i==2?H2:H3;
        vec2 dq=(p.xz-c.xz)/vec2(hx+.42,.7); ao-=.42*exp(-dot(dq,dq)*1.6)*sat(1.5-c.y*.55); }
#if RECOMPOSE
      { vec2 dq=(p.xz-vec2(RX,0.))/vec2(1.,.8); ao-=.4*exp(-dot(dq,dq)*1.6); }
#endif
      col=groundShade(p,n,sh,sat(ao));
      for(int i=0;i<4;i++){ vec3 lp=i==0?P0:i==1?P1:i==2?P2:P3; float li=i==0?I0:i==1?I1:i==2?I2:I3;
        vec3 dl=lp-p; col+=COPPER*li*.22*sat(dot(n,normalize(dl)))/(1.+dot(dl,dl)*2.5); }
    }
  }
  col=atmos(col,ro,rd,t);
  /* the assembly's centre line, dash-dot, drawn where it is not hidden */
  float s, ax=lineGlow(ro,rd,vec3(0.,Y,0.),vec3(1.,0.,0.),tS,-3.4,3.2,.9,s);
  float dd=fract(s/.16); ax*=step(dd,.55)+step(.7,dd)*step(dd,.78);
  col=mix(col,MUTED*.55,ax*.75);
  col+=glowAt(ro,rd,P3+vec3(H3+.02,0.,0.),tS,I3*.8,2.);
  fragColor=vec4(enc(tonemap(col*1.25)),1.);
}`,
    bed: (K, S) => modulesBed(K, S),
    trim: 1.75,
  };
});

/* ───────────────────────── dllm-housing ─────────────────────────
   The chatbot: one sealed housing with a single output slot. Only generation shows.
   sealed: beat 1 lets Copper light leak from the hidden joints between the four parts inside.
   implicit: the slot pours out a stream of motes; on beat 1 they drift loose, ungrounded. */
VE.define('dllm-housing', (s, L) => {
  const { F, stepsGLSL, stepsJS } = L;
  const Y = .95, view = s.view || 'sealed', IMP = view === 'implicit';
  const seam = IMP ? [0, 0] : [0, 1], slot = IMP ? [1, 1] : [1, .35], drift = IMP ? [0, 1] : [0, 0];
  return { kind: '3d', grain: .045, vig: .4, view,
    cam: (t, b, m) => { const D2R = Math.PI / 180, dr = Math.min(t, 90) * .1 - 3;
      if (!IMP) return P() ? orbit([0, Y - .1, 0], (16 + dr) * D2R, 7.4, 2.0, 0, .86, 1.9)
        : orbit([0, Y - .05, 0], (26 + dr + m[0] * 4) * D2R, stepsJS([6.6, 6.2], b), 1.25 + m[1] * .15, .44, .0, 1.9);
      return P() ? orbit([.75, Y + .15, -.6], (-12 + dr) * D2R, 5.6, 1.3, 0, .82, 1.9)
        : orbit([.65, Y + .2, -.7], (-24 + dr + m[0] * 4) * D2R, 4.9, .7 + m[1] * .15, .5, .0, 1.9);
    },
    src: L.COMMON + L.LAND_A + `
#define STEPS 100
#define IMP ${IMP ? 1 : 0}
const float STEPK=1.; const float TMAX=60.;
${L.AIR({ ldir: [-.5, .5, -.55], gdir: [.5, .07, 1], sun: [.74, .71, .67], skya: [.032, .031, .030], skyH: [.056, .054, .051], skyZ: [.0045, .0043, .0041], glow: [.15, .135, .12], haze: [.042, .040, .038], hazeSun: [.10, .093, .086], dens: .03, fall: .35, sheet: 6., sheetY: .5 })}
const float Y=${F(Y)};
const vec3 HB=vec3(1.55,.56,.56);
const vec3 SL=vec3(1.08,Y+.08,-.56);
float tM(vec2 p){ return 0.; }
float tD(vec2 p){ return .006*vnoise(p*5.)+.002*vnoise(p*23.); }
float housing(vec3 p){
  vec3 q=p-vec3(0.,Y,0.);
  float d=sdBox(q,HB-.2)-.2;
  d=max(d,-sdBox(q-vec3(SL.x,SL.y-Y,-HB.z),vec3(.26,.02,.08)));
  return min(d,sdBox(p-vec3(0.,.2,0.),vec3(1.28,.2,.38))-.01); }
float pSDF(vec3 p){ float b=length(max(abs(p-vec3(0.,Y*.6,0.))-vec3(1.75,Y*.6+.7,.75),0.)); return b>.45?b:housing(p); }
` + L.LAND_B + SHADE_GLSL + `
float seamD(float x){ return min(min(abs(x+.96),abs(x)),abs(x-.76)); }
void main(){
  float SEAM=${stepsGLSL(seam)}, SLOT=${stepsGLSL(slot)}, DRIFT=${stepsGLSL(drift)};
  vec3 ro=uRo, rd=camRay(gl_FragCoord.xy);
  float isP; float t=march(ro,rd,TMAX,isP);
  vec3 col; float tS=t;
  vec3 LS=SL+vec3(0.,0.,-.12);
  if(t>TMAX){ col=sky(rd); t=TMAX*1.4; tS=1e5; }
  else{
    vec3 p=ro+rd*t;
    if(isP>.5){
      vec3 n=pNormal(p); float sh=shadowAt(p+n*.01,LDIR), ao=aoObj(p,n);
      vec3 q=p-vec3(0.,Y,0.);
      float body=step(.4,p.y);
      float sd=seamD(p.x);
      float groove=smoothstep(.008,.0,sd)*body*(.25+.75*SEAM);
      vec3 alb=vec3(.032,.031,.029)*(1.-.8*groove);
      float plinth=1.-body; alb=mix(alb,vec3(.018,.017,.016),plinth);
      col=metal(p,n,rd,sh,ao*(1.-.5*groove),alb,mix(55.,20.,plinth));
      col+=COPPER*SEAM*smoothstep(.006,.0,sd)*body*1.7;
      float inSlot=step(abs(q.x-(SL.x)),.262)*step(abs(q.y-(SL.y-Y)),.022)*step(q.z,-.5);
      col=mix(col,COPPER*3.2*SLOT+vec3(.9,.5,.25)*.5*SLOT,inSlot);
      vec3 dl=LS-p; col+=COPPER*SLOT*.5*sat(dot(n,normalize(dl)))/(1.+dot(dl,dl)*9.)*(1.-inSlot);
    } else {
      vec3 n=tNormal(p.xz,t); float sh=shadowAt(p+n*.02,LDIR);
      vec2 dq=p.xz/vec2(1.5,.55); float ao=1.-.6*exp(-dot(dq,dq)*2.5);
      col=groundShade(p,n,sh,sat(ao));
      vec3 dl=LS-p; col+=COPPER*SLOT*.35*sat(dot(n,normalize(dl)))/(1.+dot(dl,dl)*3.);
    }
  }
  col=atmos(col,ro,rd,t);
  col+=glowAt(ro,rd,LS+vec3(0.,0.,.06),tS,SLOT*.4,2.2);
#if IMP
  /* the stream of generated motes; on beat 1 they wander loose and fade before they land */
  for(int i=0;i<30;i++){
    float fi=float(i), h1=hash11(fi*7.13+.3), h2=hash11(fi*3.71+1.9), h3=hash11(fi*5.17+4.1);
    float a=fract(uTime*.06+fi/30.);
    vec3 mp=vec3(SL.x+(h2-.5)*.4*(1.-a),SL.y,SL.z-.03);
    mp+=vec3(a*.55, a*.65+a*a*.75, -a*1.3)+vec3(h2-.5,h3-.5,h1-.5)*.06*a;
    vec3 w=vec3(sin(uTime*.37+fi*2.1+a*5.)*.7+.45,sin(uTime*.29+fi*1.3)*.9+.3,cos(uTime*.33+fi*1.7+a*4.)*.6-.2);
    mp+=w*a*1.25*DRIFT;
    vec3 v=mp-ro; float tl=dot(v,rd); if(tl<0.||tl>tS) continue;
    float dd=length(v-rd*tl)/tl;
    float sz=.0022+.0016*h3;
    float fade=smoothstep(0.,.06,a)*(1.-a)*mix(1.,step(.35,h1)*(1.-smoothstep(.3,.75,a))+.25,DRIFT);
    col+=(COPPER*2.4*exp(-dd*dd/(sz*sz))+COPPER*.18*exp(-dd/(sz*3.5)))*fade;
  }
#endif
  fragColor=vec4(enc(tonemap(col*1.25)),1.);
}`,
    bed: (K, S) => housingBed(K, S),
    trim: 1.75,
  };
});

/* the housing's sound: mains hum and a faint electrical buzz; the seams tick as light leaks;
   the implicit view adds the soft sparkle of the stream, which loses its rhythm when it drifts */
function housingBed(K, S) {
  const out = K.amp(0), IMP = S.view === 'implicit';
  K.drone(out, [50, 100, 150, 200], [.6, .32, .12, .05], { level: .045, cutoff: 320 });
  const bz = K.amp(.006); K.chain(K.osc('sawtooth', 100), K.filt('bandpass', 1200, 6), bz, out); K.lfo(.13, .003, bz.gain);
  K.chain(K.src('brown'), K.filt('lowpass', 110), K.amp(.1), out);
  let next = K.now() + .5, drift = 0;
  return { out,
    update(t, b) {
      if (!IMP) return;
      drift = K.bt(b, 1); const n = K.now(); let guard = 0;
      while (next < n + .12 && guard++ < 8) {
        const w = Math.max(next, n + .01);
        K.crackle(w, (K.R() - .5) * (.3 + drift * .9), .1 + .05 * K.R(), 3000 + K.R() * 3000 * (1 + drift));
        if (K.R() < .12 + drift * .2) K.tone(880 + K.R() * 660 * (1 + drift), w, { gain: .006 + .006 * K.R(), dur: .9, bright: .2, pan: (K.R() - .5) * .8 });
        next = w + (drift > .5 ? .05 + K.R() * .5 : .14 + K.R() * .08);
      }
    },
    beat(b, prev) {
      const n = K.now();
      if (b > prev && !IMP) { K.knock(n, { f: 1040, gain: .03, pan: .2 }); K.knock(n + .5, { f: 980, gain: .022, pan: -.25 }); K.knock(n + .85, { f: 1120, gain: .02, pan: .35 }); K.tone(146.83, n + .2, { gain: .05, dur: 4 }); K.tone(220, n + .35, { gain: .035, dur: 4 }); }
      else if (b > prev) { K.tone(233.08, n, { gain: .04, dur: 3 }); K.tone(246.94, n + .05, { gain: .035, dur: 3 }); }
      else K.tone(196, n, { gain: .04 });
    } };
}

/* ───────────────────────── dllm-field ─────────────────────────
   The close: the same four modules, assembled many different ways, spread across the plain to the horizon.
   Each assembly is its own product; each has one small Copper light. The nearest is the recomposed
   product from scene 04, and one of the many is the sealed chatbot. Beats light more of the field. */
VE.define('dllm-field', (s, L) => {
  const { F, stepsGLSL, stepsJS, mixv } = L;
  return { kind: '3d', grain: .045, vig: .42,
    cam: (t, b, m) => { const D2R = Math.PI / 180, dr = Math.min(t, 90) * .012;
      const k = stepsJS([0, 1, 1.12], b);
      const near = P() ? orbit([.3, .95, 0], 30 * D2R, 7.4, 2.6, 0, .9, 1.9) : orbit([.3, .95, 0], (30 + m[0] * 4) * D2R, 7.2, 1.5 + m[1] * .15, .44, .04, 1.9);
      const far = P() ? { ro: [-3.2, 8.5, -8.2], ta: [3.6, -3.2, 6.2], f: 1.9 } : { ro: [-5.2 + m[0] * .4, 4.3 + m[1] * .2, -9.4], ta: [3.6, .3, 9.6], f: 1.9 };
      const kk = Math.min(k, 1), ro = mixv(near.ro, far.ro, kk), ta = mixv(near.ta, far.ta, kk);
      ro[2] += dr + (k - kk) * 1.2; ta[2] += dr; ro[1] += (k - kk) * .8;
      return { ro, ta, f: near.f };
    },
    src: L.COMMON + L.LAND_A + `
#define STEPS 150
const float STEPK=1.; const float TMAX=60.;
${L.AIR({ ldir: [.42, .34, .84], gdir: [.30, .07, 1], sun: [.80, .76, .71], skya: [.052, .050, .048], skyH: [.070, .066, .062], skyZ: [.005, .0048, .0046], glow: [.22, .19, .165], haze: [.048, .046, .044], hazeSun: [.13, .118, .106], dens: .026, fall: .3, sheet: 7., sheetY: .8 })}
const float CS=4.2;
${MOD_GLSL}
float tM(vec2 p){ return 0.; }
float tD(vec2 p){ return .006*vnoise(p*5.)+.002*vnoise(p*23.); }
/* a generic module at field distance: 0 dish, 1 drum, 2 fins, 3 nozzle, 4 index tray */
float kitMod(vec3 q, int ty, float r, float h){
  if(ty==4){ float d=sdBox(q-vec3(0.,-r*.62,0.),vec3(h,r*.3,r*.85))-.01;
    d=min(d,sdBox(vec3(abs(q.x)-h,q.y,q.z),vec3(.02,r*.9,r*.9)));
    float px=fract(q.x/.07)-.5; return min(d,max(sdBox(vec3(px*.07,q.y+r*.18,q.z),vec3(.008,r*.6,r*.7)),abs(q.x)-h)); }
  float d=rcylX(q,r,h,.02);
  if(ty==0) d=max(d,-(length(q-vec3(-h-r*1.25,0.,0.))-r*1.38));
  if(ty==2){ float a=atan(q.z,q.y); const float S=6.2831853/12.; a=mod(a+S*.5,S)-S*.5;
    float rr=length(q.yz); d=max(d,min(rr-r*.7,abs(rr*sin(a))-.016)); }
  if(ty==3) d=min(rcylX(q-vec3(-h*.25,0.,0.),r,h*.75,.02),sdCappedCone(vec3(q.y,q.x-h*.75,q.z),h*.25,r,r*.55));
  return d; }
/* every cell holds one product: two to four parts on one floating axis, along x or z */
struct Asm { int n; bool zx; float r; float L; float y; float gap; vec4 ty; vec4 hh; vec2 off; bool empty; };
Asm asmOf(vec2 c){
  Asm a; float h1=hash12(c+.31), h2=hash12(c*1.7+4.1), h3=hash12(c*2.3+8.7), h4=hash12(c*3.1+2.2);
  a.n=2+int(h1*2.99); a.zx=h2>.62; a.r=.28+.15*h3; a.y=.75+.35*hash12(c+12.7); a.gap=.04+.22*hash12(c+13.9);
  a.ty=vec4(h4<.6?0.:1., floor(hash12(c+1.1)*4.99), floor(hash12(c+2.2)*4.99), hash12(c+3.3)<.5?3.:floor(hash12(c+4.4)*3.99));
  a.hh=vec4(.16)+vec4(hash12(c+5.1),hash12(c+6.1),hash12(c+7.1),hash12(c+8.1))*.22;
  a.L=-a.gap; for(int i=0;i<4;i++){ if(i<a.n) a.L+=a.hh[i]*2.+a.gap; }
  a.off=(vec2(hash12(c+9.1),hash12(c+10.3))-.5)*.8;
  float side=uK.x>.5?99.:dot(c*CS-vec2(-5.200,-9.400),vec2(0.9350,-0.3545));
  a.empty=hash12(c*5.3+.7)<mix(.14,1.,smoothstep(4.5,1.6,side))||(c.y<0.&&abs(c.x)<2.)||(c.y==0.&&c.x==-1.);
  return a; }
vec3 lampOf(vec2 c, Asm a){
  if(c.x==0.&&c.y==0.) return vec3(1.41,.95,0.);
  if(c.x==1.&&c.y==1.) return vec3(.8,1.04,-.62);
  vec2 e=a.zx?vec2(0.,a.L*.5):vec2(a.L*.5,0.); return vec3(a.off.x+e.x,a.y,a.off.y+e.y); }
float hero(vec3 p){
  /* the recomposed product from scene 04: interpretation, embedding search, the index tray, synthesis */
  float y=.95;
  float d=m0(p-vec3(-1.15,y,0.));
  d=min(d,m1(p-vec3(-.51,y,0.)));
  vec3 q=p-vec3(.49,y,0.);
  float tr=sdBox(q-vec3(0.,-.4,0.),vec3(.58,.06,.4))-.015;
  tr=min(tr,sdBox(vec3(abs(q.x)-.6,q.y,q.z),vec3(.028,.46,.44))-.014);
  float px=fract((q.x+.52)/.065+.5)-.5; tr=min(tr,max(sdBox(vec3(px*.065,q.y+.06,q.z),vec3(.009,.3,.34)),abs(q.x)-.56));
  d=min(d,tr);
  return min(d,m2(p-vec3(1.41,y,0.))); }
float chatbox(vec3 p){
  float d=sdBox(p-vec3(0.,.98,0.),vec3(1.35,.46,.46))-.16;
  return min(d,sdBox(p-vec3(0.,.2,0.),vec3(1.05,.2,.32))-.01); }
float asmSDF(vec3 p, vec2 c){
  if(c.x==0.&&c.y==0.) return hero(p);
  if(c.x==1.&&c.y==1.) return chatbox(p);
  Asm a=asmOf(c); if(a.empty) return 1e3;
  vec3 q=p; q.xz-=a.off; if(a.zx) q.xz=q.zx;
  float b=sdBox(q-vec3(0.,a.y,0.),vec3(a.L*.5+.05,a.r+.05,a.r+.05)); if(b>.4) return b;
  float d=1e3, x=-a.L*.5;
  for(int i=0;i<4;i++){ if(i>=a.n) break;
    float h=a.hh[i]; d=min(d,kitMod(vec3(q.x-(x+h),q.y-a.y,q.z),int(a.ty[i]),a.r,h)); x+=h*2.+a.gap; }
  return d; }
/* the distance to this cell's product, and (out) how far the point is from the cell's edge */
float objSDF(vec3 p, out float edge){
  vec2 c=floor(p.xz/CS+.5); vec3 q=p; q.xz-=c*CS;
  vec2 e=CS*.5-abs(q.xz); edge=max(min(e.x,e.y),0.)+.04;
  return p.y>2.?p.y-1.8:asmSDF(q,c); }
/* stepping never crosses a cell edge unseen, so the next cell's product is not stepped over */
float pSDF(vec3 p){ if(p.y>2.) return p.y-1.8; float e; float d=objSDF(p,e); return min(d,e); }
` + L.LAND_B + SHADE_GLSL + `
/* soft shadow for the field: step with the edge clamp, but judge the penumbra by the true distance */
float shadowF(vec3 ro, vec3 L){
  float res=1., t=.02+.008*hash12(gl_FragCoord.xy), ph=1e10;
  for(int i=0;i<56;i++){ float e; vec3 p=ro+L*t; float h=objSDF(p,e);
    if(p.y>2.2) break;
    float y=h*h/(2.*ph); float d=sqrt(max(h*h-y*y,0.)); res=min(res,8.*d/max(1e-4,t-y)); ph=h;
    t+=clamp(min(h,e),.02,.5); if(res<.002||t>14.) break; }
  return sat(res); }
float onOf(vec2 c, float LIT){ if(c.x==0.&&c.y==0.) return 1.; if(c.x==1.&&c.y==1.) return .45;
  return step(hash12(c*4.7+1.3),LIT)*(.5+.5*hash12(c+7.7)); }
void main(){
  float LIT=${stepsGLSL([.25, .7, 1])};
  vec3 ro=uRo, rd=camRay(gl_FragCoord.xy);
  float isP; float t=march(ro,rd,TMAX,isP);
  vec3 col; float tS=t;
  if(t>TMAX){ col=sky(rd); t=TMAX*1.4; tS=1e5; }
  else{
    vec3 p=ro+rd*t;
    vec2 c=floor(p.xz/CS+.5); vec3 q=p; q.xz-=c*CS;
    Asm a=asmOf(c); float on=onOf(c,LIT); vec3 lp=lampOf(c,a);
    if(isP>.5){
      vec3 n=pNormal(p); float sh=shadowF(p+n*.01,LDIR), ao=aoObj(p,n);
      vec3 m=q; m.xz-=a.off; if(a.zx){ m.xz=m.zx; n.xz=n.zx; }
      float face=smoothstep(.75,.95,abs(n.x));
      vec3 alb=mix(vec3(.05,.047,.044),vec3(.10,.095,.089),face*.7);
      if(a.zx) n.xz=n.zx;
      col=metal(p,n,rd,sh,ao,alb,45.);
      col+=alb*vec3(.5,.48,.46)*sat(dot(n,normalize(vec3(-.45,.55,-.7))))*ao*.6;
      float e=0.;
      if(c.x==0.&&c.y==0.){ vec3 f=q-vec3(1.41,.95,0.); float rr=length(f.yz); float k=sat((f.x+H2)/(2.*H2)); float rt=mix(R,.37,k*k);
        e=step(.34,rr)*step(rr,rt+.006)*step(abs(f.x),.27)*smoothstep(rt-.03,rt-.003,rr)*.95; }
      else if(c.x==1.&&c.y==1.){ e=step(abs(q.x-.8),.25)*step(abs(q.y-1.02),.025)*step(q.z,-.55)*2.; }
      else { float rr=length(m.yz-vec2(a.y,0.)); e=step(a.L*.5-.04,m.x)*smoothstep(a.r*.4,a.r*.28,rr)*1.6; }
      col+=COPPER*e*on;
    } else {
      vec3 n=tNormal(p.xz,t); float sh=shadowF(p+n*.02,LDIR);
      col=groundShade(p,n,sh,1.);
      vec3 dl=lp-q; dl.y*=1.6; col+=COPPER*on*.06/(1.+dot(dl,dl)*6.)*exp(-t*.04);
    }
  }
  col=atmos(col,ro,rd,t);
  /* each product's lamp, found by stepping through the cells the ray crosses */
  vec2 cc=floor(ro.xz/CS+.5), st=sign(rd.xz), inv=1./max(abs(rd.xz),vec2(1e-4));
  vec2 tm=((cc+st*.5)*CS-ro.xz)*st*inv, td=CS*inv;
  float tEnd=min(tS,TMAX);
  for(int i=0;i<22;i++){
    Asm a=asmOf(cc);
    if(!a.empty||(cc.x==0.&&cc.y==0.)||(cc.x==1.&&cc.y==1.)){
      vec3 lp=lampOf(cc,a); lp.xz+=cc*CS;
      vec3 d=lp-ro; float tl=dot(d,rd);
      if(tl>0.&&tl<tS+.25){ float an=length(d-rd*tl)/tl, w=.0034; float I=onOf(cc,LIT)*exp(-tl*.018);
        col+=(COPPER*2.6*exp(-an*an/(w*w))+vec3(1.,.55,.25)*.6*exp(-an*an/(w*w*.3))+COPPER*.13*exp(-an/(w*5.))*exp(-tl*.05))*I; } }
    float tn=min(tm.x,tm.y); if(tn>tEnd) break;
    if(tm.x<tm.y){ tm.x+=td.x; cc.x+=st.x; } else { tm.y+=td.y; cc.y+=st.y; }
  }
  fragColor=vec4(enc(tonemap(col*1.25)),1.);
}`,
    /* uK.x: 1 on portrait screens, where the copy sits below the drawing and the whole field can show */
    uni: (t, b, m, W, H) => [W < H ? 1 : 0, 0, 0, 0],
    bed: (K, S) => fieldBed(K, S),
    trim: 2.3,
  };
});

/* the plain's sound: open air, and a chord of many small machines, each at its own pitch, spread wide */
function fieldBed(K, S) {
  const out = K.amp(0);
  K.wind(out, { level: .26, base: 360, gust: .5 });
  const choir = [], F = [98, 146.83, 196, 220, 293.66, 329.63];
  F.forEach((f, i) => { const g = K.amp(0); K.chain(K.osc(i % 2 ? 'triangle' : 'sine', f * (1 + (K.R() - .5) * .004)), K.filt('lowpass', 600), g, K.pan(-.8 + i * .32), out); choir.push(g); });
  return { out,
    update(t, b) { const L = [.3, .7, 1].reduce((acc, v, k) => k === 0 ? v : acc + (v - [.3, .7, 1][k - 1]) * K.bt(b, k), 0);
      choir.forEach((g, i) => g.gain.setTargetAtTime(.012 * K.sat(L * 6 - i) * (.6 + .4 * Math.sin(t * (.07 + i * .013) + i)), K.now(), .5)); },
    beat(b, prev) { const n = K.now();
      if (b > prev && b === 1) { K.swell(out, n, { gain: .2, cutoff: 200, dur: 4 }); [146.83, 220, 293.66].forEach((f, i) => K.tone(f, n + .2 + i * .12, { gain: .045, dur: 4.5, pan: (i - 1) * .4 })); }
      else if (b > prev && b === 2) [196, 293.66, 392, 587.33].forEach((f, i) => K.tone(f, n + i * .1, { gain: .04, dur: 5, pan: (i - 1.5) * .3 }));
      else K.tone(196, n, { gain: .04 }); } };
}

/* ───────────────────────── dllm-space ─────────────────────────
   An Ash line drawing of the searchable index as an embedding space: documents as points, their clusters
   as contour rings. Beat 0: a loose, imprecise query and the precise lookup interpretation makes of it.
   Beat 1: embedding search rings out and marks the nearest sources. Beat 2: a Copper route links those
   sources into one narrative. */
const SPACE = { Q: [.50, .47], src: [[-.035, -.078], [-.088, .028], [.03, .072], [.088, -.022]], exit: [.95, .58], rs: .135 };
VE.define('dllm-space', (s, L) => {
  const { F, V2 } = L;
  const rect = (W, H) => W < H ? { x0: W * .05, y0: H * .40, x1: W * .95, y1: H - 100 } : { x0: W * .42, y0: H * .12, x1: W * .95, y1: Math.min(H * .88, H - 88) };
  const S = SPACE;
  return { kind: '2d', rect, grain: .03, vig: 0,
    src: L.COMMON + L.DIAG + `
const vec2 QQ=${V2(S.Q)};
const vec2 S0=${V2(S.src[0])}, S1=${V2(S.src[1])}, S2=${V2(S.src[2])}, S3=${V2(S.src[3])};
const vec2 EX=${V2(S.exit)};
const float RS=${F(S.rs)};
float dens(vec2 q){
  float d=0.;
  d+=exp(-dot(q-vec2(.20,.72),q-vec2(.20,.72))*38.);
  d+=exp(-dot(q-vec2(.52,.45),q-vec2(.52,.45))*30.)*1.05;
  d+=exp(-dot(q-vec2(.82,.78),q-vec2(.82,.78))*42.)*.85;
  d+=exp(-dot(q-vec2(.30,.18),q-vec2(.30,.18))*45.)*.8;
  d+=exp(-dot(q-vec2(.86,.22),q-vec2(.86,.22))*50.)*.75;
  return d+.12*(vnoise(q*7.)-.5); }
void main(){
  vec2 P=gl_FragCoord.xy; float sc=uRes.y/1080.; vec2 q=P2Q(P);
  vec2 O=Q2P(vec2(0.)), TR=Q2P(vec2(1.)); float ph=TR.y-O.y;
  vec3 col=CANVAS;
  float frame=smoothstep(-.06,0.,q.x)*smoothstep(1.06,1.,q.x)*smoothstep(-.06,0.,q.y)*smoothstep(1.06,1.,q.y);
  float inF=step(-.02,q.x)*step(q.x,1.02)*step(-.02,q.y)*step(q.y,1.02);
  float drawIn=smoothstep(.2,1.8,uTime);
  /* a faint survey grid: the space is numerical */
  float cell=ph/10.; vec2 g=abs(fract((P-O)/cell+.5)-.5)*cell;
  col=mix(col,LINE,stroke(min(g.x,g.y),1.*sc)*.45*frame*drawIn);
  /* clusters as contour rings */
  float dn=dens(q); float lv=dn*5.; float fw=max(fwidth(lv),1e-4);
  float ring=stroke(abs(fract(lv)-.5)/fw,1.1)*step(.45,dn);
  col=mix(col,LINE2,ring*.5*frame*drawIn);
  /* documents: one point per cell where the density allows, none inside the search radius except the sources */
  vec2 QP=Q2P(QQ);
  float cs=19.*sc; vec2 ci=floor(P/cs); vec2 jt=vec2(hash12(ci+3.1),hash12(ci+7.7));
  vec2 dp=(ci+.22+.56*jt)*cs; vec2 dq=P2Q(dp);
  float keep=step(hash12(ci),dens(dq)*.75)*step(RS*ph+6.*sc,length(dp-QP));
  float dot_=sat(2.1*sc-length(P-dp)+.5)*keep*frame;
  col=mix(col,mix(LINE2,MUTED,hash12(ci+1.3)),dot_*drawIn);
  /* beat 0: the imprecise query, a loose dashed loop, and the precise lookup it becomes */
  float b1=bt(1.), b2=bt(2.);
  vec2 lc=QP+vec2(-.05,.035)*ph; float lr=(.19+.012*sin(uTime*.6))*ph;
  vec2 lv2=P-lc; float la=atan(lv2.y,lv2.x);
  float wob=lr*(1.+.09*sin(la*3.+uTime*.35)+.05*sin(la*5.-uTime*.27));
  float loop=stroke(abs(length(lv2)-wob),1.8*sc)*dashm(la*wob,10.*sc,7.*sc);
  col=mix(col,IVORY,loop*(1.-b1)*smoothstep(.6,1.6,uTime)*.85);
  float lead=stroke(sdSeg(P,lc,QP),1.1*sc)*dashm(length(P-lc),4.*sc,4.*sc);
  col=mix(col,LINE2,lead*(1.-b1)*smoothstep(1.4,2.4,uTime)*.9);
  /* beat 1: search rings out from the lookup; the nearest sources are marked */
  float rr=length(P-QP);
  float sr=RS*ph*(.25+.75*b1);
  col=mix(col,MUTED,stroke(abs(rr-sr),1.4*sc)*b1*.9);
  col=mix(col,LINE2,stroke(abs(rr-sr*.62),1.1*sc)*dashm(atan(P.y-QP.y,P.x-QP.x)*sr*.62,5.*sc,5.*sc)*b1);
  vec2 s0=QP+S0*ph, s1=QP+S1*ph, s2=QP+S2*ph, s3=QP+S3*ph;
  float spk=0.;
  for(int i=0;i<4;i++){ vec2 sp=i==0?s0:i==1?s1:i==2?s2:s3;
    float ln=stroke(sdSeg(P,QP,sp),1.*sc)*dashm(length(P-QP),3.*sc,4.*sc);
    col=mix(col,LINE2,ln*b1*(1.-b2)*.9);
    float sq=max(abs(P.x-sp.x),abs(P.y-sp.y));
    col=mix(col,IVORY,stroke(abs(sq-5.5*sc),1.5*sc)*b1);
    spk=max(spk,square(P,sp,4.*sc)); }
  /* beat 2: the Copper route through the sources, out to one narrative */
  vec2 ex=Q2P(EX);
  float LQ=length(s0-QP), L0=length(s1-s0), L1=length(s2-s1), L2=length(s3-s2), L3=length(ex-s3), LT=LQ+L0+L1+L2+L3;
  float pr=b2*LT-LQ;
  float cu=stroke(sdSeg(P,QP,mix(QP,s0,sat((pr+LQ)/LQ))),2.6*sc)*step(.001,pr+LQ);
  cu=max(cu,stroke(sdSeg(P,s0,mix(s0,s1,sat(pr/L0))),2.6*sc)*step(.001,pr));
  cu=max(cu,stroke(sdSeg(P,s1,mix(s1,s2,sat((pr-L0)/L1))),2.6*sc)*step(L0,pr));
  cu=max(cu,stroke(sdSeg(P,s2,mix(s2,s3,sat((pr-L0-L1)/L2))),2.6*sc)*step(L0+L1,pr));
  cu=max(cu,stroke(sdSeg(P,s3,mix(s3,ex,sat((pr-L0-L1-L2)/L3))),2.6*sc)*step(L0+L1+L2,pr));
  col=mix(col,COPPER,cu);
  col=mix(col,COPPER,spk*b2);
  col=mix(col,COPPER,square(P,ex,6.5*sc)*smoothstep(.92,1.,b2));
  /* the lookup itself: a Copper survey mark */
  col=mix(col,COPPER,square(P,QP,5.5*sc)*smoothstep(1.6,2.4,uTime));
  fragColor=vec4(enc(col),1.);
}`,
    bed: (K, S) => spaceBed(K, S),
    trim: 1.9,
  };
});

/* the drawing's sound: a quiet room and a pen; the search pings outward; the route ticks through its sources */
function spaceBed(K, S) {
  const out = K.amp(0);
  K.drone(out, [55, 82.41], [.6, .25], { level: .045, cutoff: 220 });
  K.chain(K.src('pink'), K.filt('highpass', 3200), K.amp(.01), out);
  const sg = K.amp(0), sb = K.filt('bandpass', 3800, .9); K.chain(K.src('white'), sb, sg, out); K.lfo(5, 700, sb.frequency);
  return { out,
    update(t) { const p = t > .3 && t < 2.6 ? Math.sin(Math.PI * (t - .3) / 2.3) : 0; sg.gain.setTargetAtTime(p * .05, K.now(), .05); },
    beat(b, prev) { const n = K.now();
      if (b === 1 && prev < 1) { [0, .5, 1.0].forEach((d, i) => K.tone(587.33, n + d, { gain: .05 * Math.pow(.55, i), dur: 2.6, bright: .4, pan: -.1 + i * .1 }));
        [0, 1, 2, 3].forEach(i => K.knock(n + .7 + i * .14, { f: 700 + i * 60, gain: .022, pan: -.3 + i * .2 })); }
      else if (b === 2 && prev < 2) [293.66, 369.99, 440, 587.33].forEach((f, i) => K.tone(f, n + .1 + i * .32, { gain: .05, dur: 3.2, pan: -.4 + i * .27 }));
      else K.tone(220, n, { gain: .045 }); } };
}


/* the modules' sound: a low machine-room hum and air; each beat a latch releases and a servo carries the part */
function modulesBed(K, S) {
  const out = K.amp(0);
  K.drone(out, [50, 100, 150], [.55, .3, .1], { level: .04, cutoff: 260 });
  K.chain(K.src('pink'), K.filt('bandpass', 700, .4), K.amp(.035), out);
  K.chain(K.src('brown'), K.filt('lowpass', 120), K.amp(.12), out);
  const servo = (when, dur, f0, f1, gain = .03, p = 0) => {
    const o = K.ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(f0, when); o.frequency.linearRampToValueAtTime(f1, when + dur * .3); o.frequency.linearRampToValueAtTime(f0 * .9, when + dur);
    const bp = K.filt('bandpass', 900, 2.5), g = K.amp(0); K.chain(o, bp, g, K.pan(p), K.fx);
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(gain, when + .12); g.gain.setValueAtTime(gain, when + dur - .25); g.gain.linearRampToValueAtTime(0, when + dur);
    o.start(when); o.stop(when + dur + .05);
  };
  const latch = (when, p = 0) => { K.crackle(when, p, .35, 4200); K.knock(when + .015, { f: 640, gain: .028, pan: p }); };
  const seat = (when, p = 0) => { K.knock(when, { f: 210, gain: .06, pan: p }); K.crackle(when, p, .4, 2400); K.thump(when, { f0: 90, f1: 55, dur: .4, gain: .12 }); };
  return { out,
    update() {},
    beat(b, prev) {
      const n = K.now();
      if (b < prev) { K.tone(220, n, { gain: .04 }); return; }
      if (S.mode === 'explode') {
        latch(n, -.2 + b * .1); servo(n + .12, 1.25, 180 + b * 20, 260 + b * 25, .028, -.3 + b * .15);
        K.tone([0, 293.66, 329.63, 392, 440][b] || 293.66, n + 1.3, { gain: .045, dur: 2.6, pan: -.3 + b * .15 });
      } else {
        servo(n, 1.3, 170, 240, .028, 0);
        if (b === 1) { seat(n + 1.25, -.35); seat(n + 1.42, -.2); }
        else if (b === 2) { seat(n + 1.3, .35); [293.66, 440, 587.33].forEach((f, i) => K.tone(f, n + 1.5 + i * .09, { gain: .05, dur: 4, pan: (i - 1) * .3 })); }
        else K.thump(n + 1.1, { f0: 70, f1: 40, dur: .9, gain: .14 });
      }
    } };
}
})();

/* On the economics and ergonomics of LLMs: this essay's own scene types.
   ee-meter: a mechanical counter on a stone causeway; tokens pass through it and, once it engages, each one is charged.
   ee-ways: three ways in, drawn as Ash line vignettes around the same model.
   ee-junction: railway points that route requests to a self-hosted shed or a distant third-party terminal.
   ee-balance: a merchant's balance weighing a pan of tokens against value. */
(() => {
'use strict';
const VE = window.VisualEssay;

/* shared GLSL for the object scenes (after LAND_A) */
const OBJ = `
float sdRBox(vec3 p, vec3 b, float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float sdBox2(vec2 p, vec2 b){ vec2 q=abs(p)-b; return length(max(q,0.))+min(max(q.x,q.y),0.); }
float sdCylX(vec3 p, float r, float h){ vec2 d=abs(vec2(length(p.yz),p.x))-vec2(r,h); return min(max(d.x,d.y),0.)+length(max(d,0.)); }
float sdCylZ(vec3 p, float r, float h){ vec2 d=abs(vec2(length(p.xy),p.z))-vec2(r,h); return min(max(d.x,d.y),0.)+length(max(d,0.)); }
float sdSeg3(vec3 p, vec3 a, vec3 b, float r){ vec3 pa=p-a, ba=b-a; float h=sat(dot(pa,ba)/dot(ba,ba)); return length(pa-ba*h)-r; }
vec2 rot2(vec2 p, float a){ float c=cos(a), s=sin(a); return vec2(c*p.x-s*p.y,s*p.x+c*p.y); }
`;

/* ───────────── ee-meter: the counter that stays still for software and ticks for every token ───────────── */
VE.define('ee-meter', (S, L) => {
  const RATE = [1.1, 1.5, 4.6, .7];          /* tokens per second at each beat */
  const BASE = 418000;                        /* the fixed cost the drums roll up to on arrival */
  const XM = .55;                             /* where the tokens cross the counting line */
  const baseAt = t => BASE * (1 - Math.pow(1 - L.sat((t - .6) / 2.6), 3));
  const st = { p: 0, t: null, b: null, kEng: 1e6, acc: 0, ticks: 0, carry: 0 };
  function advance(t, b) {
    const rate = L.stepsJS(RATE, b);
    if (st.t === null || t < st.t - .01) { st.p = 3.4 + t * RATE[0]; st.acc = 0; st.kEng = b >= .5 ? Math.floor(st.p) - 24 : 1e6; }
    else st.p += Math.max(0, t - st.t) * rate;
    const snap = st.b !== null && Math.abs(b - st.b) > .45;
    if (st.b !== null) {
      if (b >= .5 && (st.b < .5 || snap) && st.kEng > 1e5) st.kEng = snap ? Math.floor(st.p) - 24 : Math.floor(st.p) + 1;
      if (b < .5 && st.b >= .5) { st.acc += Math.max(0, Math.floor(st.p) - st.kEng + 1); st.kEng = 1e6; }
    } else if (b >= .5) st.kEng = Math.floor(st.p) - 24;
    st.t = t; st.b = b;
    const n = st.kEng < 1e5 ? Math.floor(st.p) - st.kEng + 1 : 0;
    const roll = L.ease(L.sat((st.p - Math.floor(st.p)) / Math.max(.05, rate * .16)));
    st.ticks = st.acc + Math.max(0, n);
    return baseAt(t) + st.acc + (n >= 1 ? n - 1 + roll : 0);
  }
  const portrait = L.portrait;
  return {
    kind: '3d', grain: .05, vig: .42, trim: 1.6,
    cam: (t, b, m) => {
      const d = Math.min(t, 90) * .006;
      return portrait()
        ? { ro: [2.9 + m[0] * .3 - d, 1.9 + m[1] * .15, -5.8], ta: [.25, -.22, .2], f: 1.9 }
        : { ro: [4.1 + m[0] * .5 - d, 1.45 + m[1] * .2, -6.2 + b * .1], ta: [-.75 + b * .03, .62, .4], f: 1.9 };
    },
    wref: k => k === 'meter' ? [XM, 1.6, -.2] : k === 'tokens' ? [XM + (portrait() ? 1.75 : 2.6), .42, -.55] : null,
    uni: (t, b) => { const c = advance(t, b); return [st.p, c, st.kEng, 0]; },
    src: L.COMMON + L.LAND_A + OBJ + `
#define STEPS 150
const float STEPK=.85; const float TMAX=48.;
${L.AIR({ ldir: [-.62, .4, -.42], gdir: [-.25, .07, 1], sun: [.9, .86, .8], skya: [.04, .039, .037], skyH: [.066, .063, .06], skyZ: [.006, .0058, .0055], glow: [.19, .17, .15], haze: [.05, .048, .046], hazeSun: [.11, .102, .095], dens: .026, fall: .3, sheet: 6, sheetY: 1, sea: [.0035, .0034, .0033] })}
const float PH=.34, GZ=-.55, XM=${L.F(XM)}, TY=PH+.0, S0=.42;
const vec3 HC=vec3(XM,0.,-.15);
float S1, S2, RATE;
/* a far shore of low headlands across still water */
float tH(vec2 p, int oct){ float h=-3.;
  h=smax(h,spire(p,vec2(-14.,34.),11.,3.6,1.3),1.5); h=smax(h,spire(p,vec2(-2.,40.),10.,2.4,1.2),1.5);
  h=smax(h,spire(p,vec2(12.,31.),9.,4.4,1.4),1.5); h=smax(h,spire(p,vec2(24.,38.),12.,3.,1.2),1.5);
  return h+(.2+.25*max(h,0.))*(ridged(p*.35+1.7,oct)-.35); }
float tM(vec2 p){ return p.y<18.?-3.:tH(p,4); }
float tD(vec2 p){ return p.y<18.?-3.:tH(p,6); }
/* the causeway, the counter and its drums, the tokens */
float plinth(vec3 p){
  float d=sdRBox(p-vec3(0.,PH*.5-.5,-.3),vec3(30.,PH*.5+.5,.62),.03);
  float g=sdBox(p-vec3(0.,PH+.5,GZ),vec3(20.,.56,.17));
  return max(d,-g); }
float housing(vec3 q){
  float d=sdRBox(q-vec3(0.,PH+.66,0.),vec3(1.02,.66,.62),.07);
  d=max(d,-sdBox(q-vec3(0.,PH+.1,GZ-HC.z),vec3(2.,.16,.21)));
  d=max(d,-sdBox(q-vec3(0.,PH+.9,-.82),vec3(.83,.19,.3)));
  float bz=sdRBox(q-vec3(0.,PH+.9,-.63),vec3(.93,.28,.03),.02);
  bz=max(bz,-sdBox(q-vec3(0.,PH+.9,-.6),vec3(.83,.19,.2)));
  d=min(d,bz);
  d=min(d,sdRBox(q-vec3(0.,PH+.42,-.63),vec3(.34,.07,.015),.01));
  d=min(d,sdCylX(q-vec3(1.07,PH+.9,-.1),.13,.05));
  vec3 cr=q-vec3(1.14,PH+.9,-.1); cr.yz=rot2(cr.yz,-.9);
  d=min(d,sdRBox(cr-vec3(0.,-.17,0.),vec3(.025,.2,.035),.015));
  d=min(d,sdCylX(cr-vec3(.07,-.35,0.),.035,.07));
  vec3 rv=q-vec3(0.,PH+.9,-.665); rv.x=abs(rv.x)-.88; rv.y=abs(rv.y)-.23;
  d=min(d,length(rv)-.022);
  d=min(d,sdRBox(q-vec3(0.,PH+1.36,0.),vec3(.7,.04,.4),.03));
  return d; }
float drums(vec3 q, out float idx){
  float x=q.x+.78; float i=clamp(floor(x/.26),0.,5.); idx=i;
  float xx=x-(i+.5)*.26;
  vec3 c=vec3(xx,q.y-(PH+.9),q.z+.36);
  float d=sdCylX(c,.3,.105);
  return min(d,sdCylX(vec3(q.x,c.y,c.z),.06,.8)); }
float barrier(vec3 p){
  vec3 q=p-vec3(XM-1.2,PH,GZ-.3);
  float d=sdCyl(q-vec3(0.,.16,0.),.035,.16);
  float lift=mix(1.45,0.,bt(3.))+bt(3.)*1.1*smoothstep(.0,.12,fract(uK.x+.42))*smoothstep(.45,.2,fract(uK.x+.42));
  vec3 a=q-vec3(0.,.3,0.); a.yz=rot2(a.yz,lift);
  d=min(d,sdRBox(a-vec3(0.,0.,.26),vec3(.022,.022,.27),.012));
  return d; }
float tokens(vec3 p, out float k, out float lx){
  float x=p.x-XM; float sp=x<0.?S1:S2;
  float kk=floor(uK.x-x/sp+.5); float xc=(uK.x-kk)*sp;
  vec3 q=vec3(x-xc,p.y-(PH-.04),p.z-GZ);
  k=kk; lx=q.x;
  return sdRBox(q,vec3(.115,.06,.125),.03); }
float pSDF(vec3 p){
  float bb=sdBox(p-vec3(0.,.6,-.3),vec3(31.,1.1,.8));
  if(bb>.3) return bb;
  float d=plinth(p);
  vec3 q=p-HC;
  float bh=sdBox(q-vec3(0.,PH+.7,0.),vec3(1.15,.75,.75));
  if(bh<.2){ d=min(d,housing(q)); float i; d=min(d,drums(q,i)); } else d=min(d,bh);
  if(abs(p.z-GZ)<.4&&p.y<PH+.3){ float k,lx; d=min(d,tokens(p,k,lx)); }
  if(abs(p.x-XM+1.2)<.4&&p.y<PH+.9) d=min(d,barrier(p));
  return d; }
/* engraved digit forms: rounded strokes on a seven-stroke frame, so the drums read as rolling figures */
float sdSeg(vec2 p, vec2 a, vec2 b){ vec2 pa=p-a, ba=b-a; float h=sat(dot(pa,ba)/dot(ba,ba)); return length(pa-ba*h); }
const int DM[10]=int[10](63,6,91,79,102,109,125,7,127,111);
float glyphN(vec2 g, float n){
  int m=DM[int(mod(n,10.)+.5)];
  const float X=.48, Y=.86;
  float d=1e3;
  if((m&1)!=0)  d=min(d,sdSeg(g,vec2(-X,Y),vec2(X,Y)));
  if((m&2)!=0)  d=min(d,sdSeg(g,vec2(X,Y),vec2(X,0.)));
  if((m&4)!=0)  d=min(d,sdSeg(g,vec2(X,0.),vec2(X,-Y)));
  if((m&8)!=0)  d=min(d,sdSeg(g,vec2(-X,-Y),vec2(X,-Y)));
  if((m&16)!=0) d=min(d,sdSeg(g,vec2(-X,0.),vec2(-X,-Y)));
  if((m&32)!=0) d=min(d,sdSeg(g,vec2(-X,Y),vec2(-X,0.)));
  if((m&64)!=0) d=min(d,sdSeg(g,vec2(-X,0.),vec2(X,0.)));
  float w=fwidth(d)*.8+.01;
  return smoothstep(.13+w,.13-w,d); }
const float P10[6]=float[6](1.,10.,100.,1000.,10000.,100000.);
float digitOf(float i){
  float c=uK.y; float pw=P10[int(i+.5)];
  if(i<.5) return mod(c,10.);
  float lo=mod(c,pw); float roll=sat(lo-(pw-1.));
  return mod(floor(c/pw),10.)+roll; }
` + L.LAND_B + `
float aoAt(vec3 p, vec3 n){ float o=0.;
  for(int i=1;i<=4;i++){ float h=.025+.07*float(i); vec3 s=p+n*h; float d=min(pSDF(s),(s.y-tM(s.xz))); o+=(h-d)/float(i); }
  return sat(1.-o*1.7); }
void main(){
  S1=S0-.16*bt(3.); S2=S0+.3*bt(3.);
  RATE=${L.stepsGLSL(RATE)};
  vec3 ro=uRo, rd=camRay(gl_FragCoord.xy);
  float isP; float t=march(ro,rd,TMAX,isP);
  vec3 col;
  float ts=rd.y<0.?-ro.y/rd.y:1e5;
  if(ts<t&&ts<TMAX){ vec3 p=ro+rd*ts; vec3 rf; col=seaShade(p,rd,ts,rf);
    /* the causeway and the counter darken the water where they would reflect */
    float zc=p.z+.3; float near=exp(-max(abs(zc)-.6,0.)*2.2);
    col*=1.-.75*near*smoothstep(.7,.0,abs(zc)-.62)*step(abs(p.x),30.);
    col*=1.-.6*exp(-pow(max(abs(p.x-XM)-1.,0.)*1.2,2.))*smoothstep(1.6,.2,abs(zc));
    t=ts; }
  else if(t>TMAX){ col=sky(rd); t=TMAX*1.4; }
  else{
    vec3 p=ro+rd*t;
    if(isP>.5){
      vec3 n=pNormal(p); float sh=softShadow(p+n*.015,LDIR); float ao=aoAt(p,n);
      vec3 q=p-HC;
      float dPl=plinth(p), dHo=housing(q); float di; float dDr=drums(q,di);
      float k,lx; float dTo=(abs(p.z-GZ)<.4&&p.y<PH+.3)?tokens(p,k,lx):1e5;
      float dBr=barrier(p);
      float m=min(min(min(dPl,dHo),min(dDr,dTo)),dBr);
      vec3 alb; float spec=.25, gl=24.; vec3 emit=vec3(0.);
      if(m==dBr){ alb=vec3(.3,.29,.27); spec=.5; gl=40.; }
      else if(m==dTo){
        alb=vec3(.20,.195,.185)*(.85+.3*vnoise(p.xz*30.));
        bool dn=p.x>XM+1.05; bool ch=dn&&k>=uK.z-.5;
        if(n.y>.6){
          vec2 g=vec2(lx,p.z-GZ);
          float l1=.03+.06*hash11(k*1.7+.3), l2=.02+.05*hash11(k*2.9+.8);
          float e=min(sdSeg(g,vec2(-.06,.035),vec2(-.06+l1,.035)),sdSeg(g,vec2(-.06,-.01),vec2(-.06+l2,-.01)));
          if(hash11(k*4.3)>.5) e=min(e,sdSeg(g,vec2(-.06,-.055),vec2(-.06+.5*l1,-.055)));
          float mk=smoothstep(.014,.008,e);
          alb=mix(alb,vec3(.03,.028,.026),mk*.9);
          if(ch) emit+=COPPER*mk*3.2;
        }
        if(ch) emit+=COPPER*.015;
        spec=.35; gl=40.;
      } else if(m==dDr){
        float x=q.x+.78; float xx=x-(di+.5)*.26;
        vec2 c=vec2(q.y-(PH+.9),-(q.z+.36));
        float ph=atan(c.x,c.y);
        float dv=digitOf(5.-di);
        float s=dv-ph*10./6.28318;
        float nn=mod(floor(s+.5),10.);
        vec2 g=vec2(xx/.075,(.5-fract(s+.5))/.34);
        float on=glyphN(g,nn)*step(.29,length(c));
        float pw=P10[int(5.5-di)]; float sp=RATE/pw;
        float arr=uTime>.6&&uTime<3.4?2.5e5*exp(-1.6*(uTime-.6))/pw:0.;
        float blur=sat((max(sp,arr)-2.5)/6.);
        alb=mix(vec3(.012,.0115,.011),vec3(.5,.48,.45),mix(on,.16,blur));
        spec=.15;
      } else if(m==dHo){
        alb=vec3(.026,.025,.024)*(.9+.2*vnoise(q.xy*14.));
        float bz=sdRBox(q-vec3(0.,PH+.9,-.63),vec3(.93,.28,.03),.02);
        float pl=sdRBox(q-vec3(0.,PH+.42,-.63),vec3(.34,.07,.015),.01);
        if(bz<.004) { alb=vec3(.085,.082,.078); spec=.7; gl=70.; }
        if(pl<.004) { alb=vec3(.1,.096,.09); spec=.6; gl=60.; }
        spec=max(spec,.3);
      } else {
        alb=vec3(.032,.031,.029)*(.75+.5*fbm3o(p.xz*vec2(3.,9.)))*(.85+.3*vnoise(p.xy*22.));
        if(p.y<PH-.005&&abs(p.z-GZ)<.18) alb*=.55;
      }
      vec3 h=normalize(LDIR-rd);
      float dif=sat(dot(n,LDIR))*sh;
      float rim=sat(dot(n,normalize(vec3(.2,.35,1.))));
      col=alb*(SUNC*dif*3.2+SKYA*(.55+.45*n.y)*ao*1.3+SUN_GLOW*rim*rim*.5*ao);
      col+=SUNC*pow(sat(dot(n,h)),gl)*spec*sh*.9;
      col+=emit;
      /* copper spill from charged tokens onto the groove and causeway */
      if(abs(p.z-GZ)<.6&&p.x>XM+1.1&&p.y<PH+.12){
        float x=p.x-XM; float kk=floor(uK.x-x/S2+.5); float xc=(uK.x-kk)*S2;
        float dd=length(vec2(x-xc,p.z-GZ));
        col+=COPPER*.12*step(uK.z-.5,kk)*exp(-dd*dd*40.)*sat(n.y*.8+.2);
      }
    } else {
      vec3 n=tNormal(p.xz,t);
      col=rockShade(p,n,1.,40.);
    }
  }
  col=atmos(col,ro,rd,t);
  /* a soft ember bloom over each charged token */
  { vec3 a=vec3(0.,PH+.06,GZ); vec3 w=ro-a; float b=rd.x, dd=dot(rd,w), e=w.x;
    float den=1.-b*b;
    if(den>1e-4){ float tr=(b*e-dd)/den, xs=(e-b*dd)/den;
      if(tr>0.&&tr<t+.3&&xs>XM+1.1){
        float x=xs-XM; float kk=floor(uK.x-x/S2+.5); float xc=(uK.x-kk)*S2;
        float perp=length((ro+rd*tr)-(a+vec3(xs,0.,0.)));
        float dd2=(x-xc)*(x-xc)+perp*perp;
        col+=COPPER*.3*step(uK.z-.5,kk)*(exp(-dd2*110.)*.8+.018/(dd2*40.+1.))*exp(-tr*.05);
      } } }
  fragColor=vec4(enc(tonemap(col*1.3)),1.);
}`,
    bed: (K) => {
      const out = K.amp(0);
      /* room: a low hall tone and the hum of hardware that rises once the meter runs */
      K.chain(K.src('brown'), K.filt('lowpass', 140, .5), K.amp(.18), out);
      K.chain(K.src('pink'), K.filt('bandpass', 1400, .4), K.amp(.012), out);
      const hum = K.drone(out, [50, 100, 150], [.6, .35, .12], { level: 0, cutoff: 380 });
      const slide = K.amp(0); K.chain(K.src('pink'), K.filt('bandpass', 2400, .8), slide, out);
      let lastTicks = null, whirred = false;
      const click = (when, f = 3200, g = .16, p = 0) => { K.crackle(when, p, g, f); K.tone(f * .38, when, { dur: .09, gain: g * .12, pan: p, bright: 2 }); };
      return { out,
        update(t, b) {
          const n = K.now();
          hum.gain.setTargetAtTime(.05 * K.bt(b, 1) + .03 * K.bt(b, 2) - .03 * K.bt(b, 3), n, .5);
          slide.gain.setTargetAtTime(.02 + .02 * K.bt(b, 2) - .015 * K.bt(b, 3), n, .3);
          /* arrival: the drums whirr up to the fixed cost and stop */
          if (!whirred && t > .6 && t < 1.2) { whirred = true; for (let i = 0; i < 26; i++) click(n + i * (.03 + i * .0045), 2600 + (i % 3) * 500, .07 * (1 - i / 30), .25); click(n + 3.0, 1800, .16, .25); }
          if (t < .3) whirred = false;
          if (lastTicks !== null && st.ticks > lastTicks) {
            const k = Math.min(6, st.ticks - lastTicks);
            for (let i = 0; i < k; i++) { const tk = st.ticks - k + i + 1; click(n + i * .03, 3300 + (tk % 2) * 300, .14, .2); if (tk % 10 === 0) click(n + i * .03 + .045, 2500, .1, .1); }
          }
          lastTicks = st.ticks;
        },
        beat(b, prev) {
          const n = K.now();
          if (b === 1 && prev === 0) { K.knock(n, { f: 140, gain: .06 }); click(n + .05, 2200, .2); }
          else if (b === 3 && prev === 2) { K.knock(n, { f: 110, gain: .05 }); K.thump(n, { f0: 70, f1: 50, dur: .5, gain: .1 }); }
          else K.tone(b > prev ? 220 : 196, n, { gain: .04, dur: 2.4 });
        } };
    },
  };
});


/* ───────────── ee-ways: three ways in, as Ash line vignettes around the same model (a Copper square) ───────────── */
VE.define('ee-ways', (S, L) => {
  /* thumbnail centres in plot units, shared with the labels */
  const T = [[.24, .73], [.76, .73], [.5, .25]];
  const OMEGA = [.9, .9, .9, 1.25, 4.2];         /* agentic loop speed (radians per second) per beat */
  const st = { th: 0, t: null, b: null };
  function advance(t, b) {
    const w = L.stepsJS(OMEGA, b);
    const snap = st.t === null || t < st.t - .01 || (st.b !== null && Math.abs(b - st.b) > .45);
    if (snap) st.th = t * w + (b > 3.5 ? 6.2832 * 7 : 0);
    else st.th += (t - st.t) * w;
    st.t = t; st.b = b; return st.th;
  }
  const rect = (W, H) => W < H ? { x0: W * .05, y0: H * .44, x1: W * .95, y1: H - 92 } : { x0: W * .43, y0: H * .13, x1: W * .96, y1: Math.min(H * .87, H - 88) };
  const F = L.F;
  /* each vignette is a thumbnail on beat 0 and full size on its own beats */
  const fullOf = i => [0, 1, 2, 3, 4].map(b => (i === 0 ? b === 1 : i === 1 ? b === 2 : b >= 3) ? 1 : 0);
  const alphaOf = i => [0, 1, 2, 3, 4].map(b => b === 0 ? 1 : fullOf(i)[b]);
  return {
    kind: '2d', grain: .03, vig: .12, rect, st, trim: 2.9,
    uni: (t, b) => [advance(t, b), 0, 0, 0],
    bed: K => {
      const out = K.amp(0);
      K.chain(K.src('pink'), K.filt('lowpass', 900, .5), K.amp(.016), out);
      const pad = K.drone(out, [110, 164.81, 220], [.4, .25, .12], { level: .028, cutoff: 520 }); K.lfo(.07, .006, pad.gain);
      const hum = K.amp(0); K.chain(K.src('brown'), K.filt('bandpass', 210, .9), hum, out);
      const scr = K.amp(0), sbp = K.filt('bandpass', 3400, 2.2); K.chain(K.src('white'), sbp, scr, out); K.lfo(9, 900, sbp.frequency);
      const notes = [293.66, 329.63, 392, 440, 493.88, 587.33];
      let nextKey = 0, lastTau = 0, lastSeg = null;
      return { out,
        update(t, b) {
          const n = K.now(), w = i => i === 2 ? K.bt(b, 3) : K.bt(b, i + 1) * (1 - K.bt(b, i + 2));
          const w0 = 1 - K.bt(b, 1), wc = w(0), we = w(1), wa = w(2);
          /* conversational: typing, the lift of the copied lines, the paste */
          const tau = (t + 1.2) % 5.2;
          if (tau < 1.6 && n > nextKey && wc > .05) { K.crackle(n + .01, -.3, .06 * wc, 2400 + K.R() * 1800); nextKey = n + .06 + K.R() * .07; }
          if (wc > .05 && lastTau < 1.8 && tau >= 1.8) K.crackle(n + .01, -.2, .08 * wc, 1700);
          if (wc > .05 && lastTau < 3.15 && tau >= 3.15) K.knock(n + .01, { f: 240, gain: .035 * wc, pan: .3 });
          lastTau = tau;
          /* embedded: a low hum inside the application, and the scratch of lines being written */
          hum.gain.setTargetAtTime(.05 * we, n, .4);
          const pr = (t * 1.1) % 4.6; scr.gain.setTargetAtTime(pr < 2 ? .006 * we : 0, n, .05);
          /* agentic: a ping and a tally tick for every invocation */
          const seg = Math.floor(st.th / (Math.PI / 3));
          if (lastSeg !== null && seg > lastSeg && (wa > .05 || w0 > .5)) {
            const k = Math.min(3, seg - lastSeg), g = wa > .05 ? wa : .3;
            for (let i = 0; i < k; i++) { K.tone(notes[(seg - i) % 6], n + i * .04, { gain: .028 * g, dur: .9, pan: .2, bright: .6 }); K.crackle(n + .03 + i * .04, .1, .05 * g, 3800); }
          }
          lastSeg = seg;
          pad.gain.setTargetAtTime(.028 + .012 * K.bt(b, 4), n, .6);
        },
        beat(b, prev) {
          const n = K.now();
          if (b > prev && b === 1) { K.tone(293.66, n, { gain: .05, dur: 2.4 }); K.tone(440, n + .1, { gain: .035, dur: 2.4 }); }
          else if (b > prev && b === 2) K.tone(220, n, { gain: .05, dur: 2.6 });
          else if (b > prev && b === 3) K.tone(329.63, n, { gain: .05, dur: 2.6 });
          else if (b > prev && b === 4) [392, 493.88, 587.33].forEach((f, i) => K.tone(f, n + i * .07, { gain: .035, dur: 2, pan: (i - 1) * .3 }));
          else K.tone(196, n, { gain: .04 });
        } };
    },
    src: L.COMMON + L.DIAG + `
const vec2 T0=vec2(${F(T[0][0])},${F(T[0][1])}), T1=vec2(${F(T[1][0])},${F(T[1][1])}), T2=vec2(${F(T[2][0])},${F(T[2][1])});
float PU, SC; vec3 col;
float sdRR(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float sk(float d, float w){ return stroke(d*PU,w); }
float fillR(vec2 v, vec2 c, vec2 b, float r){ return sat(.5-sdRR(v-c,b,r)*PU); }
void ink(vec3 c, float m){ col=mix(col,c,sat(m)); }
float typed(vec2 v, vec2 o, float w, float rh, float rows, float seed, float prog){
  float i=clamp(floor((o.y-v.y)/rh),0.,rows-1.);
  float y=o.y-(i+.5)*rh;
  float Lw=w*(.5+.5*hash11(i*1.73+seed)); if(i>rows-1.5) Lw*=.55;
  Lw*=sat(prog-i);
  if(Lw<.002) return 1e3;
  return sdSeg(v,vec2(o.x,y),vec2(o.x+Lw,y)); }
void model(vec2 v, vec2 c, float a, float pulse){
  float s=max(abs(v.x-c.x),abs(v.y-c.y));
  ink(COPPER,sat(.5-(s-.034)*PU)*a);
  if(pulse>.001) ink(COPPER,stroke(abs(s-.055-pulse*.07)*PU,1.1*SC+.3)*a*(1.-pulse)*.8); }
vec2 qb(vec2 a, vec2 c, vec2 b, float t){ float s=1.-t; return s*s*a+2.*s*t*c+t*t*b; }
/* conversational: a chat window, and copying and pasting into the application where the work is */
void vConv(vec2 v, float a){
  if(abs(v.x)>1.25||abs(v.y)>1.15) return;
  float W1=1.1*SC+.35, W2=1.5*SC+.4;
  float tau=mod(uTime+1.2,5.2);
  vec2 cw=vec2(-.5,0.), cb=vec2(.4,.8);
  ink(CANVAS,fillR(v,cw,cb,.06)*a);
  ink(MUTED,sk(abs(sdRR(v-cw,cb,.06)),W2)*a);
  ink(LINE2,sk(abs(v.y-.62)+max(abs(v.x-cw.x)-cb.x,0.)*9.,W1)*a);
  model(v,vec2(-.8,.71),a,0.);
  ink(LINE2,sk(sdSeg(v,vec2(-.7,.71),vec2(-.5,.71)),W1)*a);
  /* the conversation: model replies on the left, the user's messages on the right */
  vec2 b1=vec2(-.57,.43), h1=vec2(.27,.12);
  ink(IVORY,sk(abs(sdRR(v-b1,h1,.05)),W1)*a*.85); ink(LINE2,sk(typed(v,b1+vec2(-.21,.07),.42,.07,2.,1.,9.),W1)*a);
  vec2 b2=vec2(-.36,.17), h2=vec2(.2,.08);
  ink(MUTED,sk(abs(sdRR(v-b2,h2,.05)),W1)*a*.8); ink(LINE2,sk(typed(v,b2+vec2(-.14,.035),.28,.07,1.,2.,9.),W1)*a);
  vec2 b3=vec2(-.56,-.16), h3=vec2(.28,.16);
  ink(IVORY,sk(abs(sdRR(v-b3,h3,.05)),W2)*a);
  float tp=sat(tau/1.6)*3.;
  ink(MUTED,sk(typed(v,b3+vec2(-.22,.1),.44,.07,3.,3.,tp),W1)*a);
  ink(MUTED,sk(abs(sdRR(v-vec2(-.5,-.62),vec2(.33,.065),.05)),W1)*a*.7);
  /* the application window */
  vec2 aw=vec2(.55,-.05), ab=vec2(.42,.6);
  ink(CANVAS,fillR(v,aw,ab,.05)*a);
  ink(MUTED,sk(abs(sdRR(v-aw,ab,.05)),W2)*a);
  ink(LINE2,sk(abs(v.y-.43)+max(abs(v.x-aw.x)-ab.x,0.)*9.,W1)*a);
  ink(LINE2,sk(typed(v,vec2(.22,.33),.56,.075,3.,7.,9.),W1)*a);
  float land=smoothstep(3.1,3.5,tau)*(1.-smoothstep(4.7,5.15,tau));
  ink(IVORY,sk(typed(v,vec2(.22,.09),.56,.075,3.,3.,9.),W1)*a*land);
  ink(LINE2,sk(typed(v,vec2(.22,-.18),.56,.075,4.,11.,9.),W1)*a);
  /* copy, carry, paste: the hop between the two windows */
  vec2 A=vec2(-.27,-.1), Cc=vec2(-.05,.95), B=vec2(.2,.05);
  float dc=1e3, s=0., acc=0.; vec2 pa=A;
  for(int i=1;i<=18;i++){ vec2 pb=qb(A,Cc,B,float(i)/18.); vec2 ba=pb-pa; float h=sat(dot(v-pa,ba)/dot(ba,ba)); float d=length(v-pa-ba*h);
    if(d<dc){ dc=d; s=acc+h*length(ba); } acc+=length(ba); pa=pb; }
  ink(MUTED,sk(dc,W1)*dashm(s*PU,5.,5.)*a*.9);
  float mv=smoothstep(1.8,3.15,tau);
  vec2 bp=qb(A,Cc,B,mv*mv*(3.-2.*mv));
  float on=step(1.75,tau)*(1.-step(3.2,tau));
  vec2 bh=vec2(.1,.06);
  ink(CANVAS,fillR(v,bp,bh,.02)*a*on);
  ink(IVORY,sk(abs(sdRR(v-bp,bh,.02)),W1)*a*on);
  ink(IVORY,sk(typed(v,bp+vec2(-.065,.03),.13,.04,2.,3.,9.),W1)*a*on);
}
/* embedded: the model inside one application, writing into it; the other applications get nothing */
void vEmb(vec2 v, float a){
  if(abs(v.x)>1.25||abs(v.y)>1.15) return;
  float W1=1.1*SC+.35, W2=1.5*SC+.4;
  vec2 o1=vec2(-.78,.68), o2=vec2(.84,-.7), oh=vec2(.3,.2);
  ink(LINE2,sk(abs(sdRR(v-o1,oh,.04)),W1)*dashm((v.x+v.y)*PU,5.,5.)*a);
  ink(LINE2,sk(abs(sdRR(v-o2,oh,.04)),W1)*dashm((v.x-v.y)*PU,5.,5.)*a);
  vec2 aw=vec2(0.,-.02), ab=vec2(.74,.66);
  ink(CANVAS,fillR(v,aw,ab,.06)*a);
  ink(MUTED,sk(abs(sdRR(v-aw,ab,.06)),W2)*a);
  ink(LINE2,sk(abs(v.y-.5)+max(abs(v.x)-ab.x,0.)*9.,W1)*a);
  ink(LINE2,sk(abs(v.x+.42)+max(abs(v.y+.1)-.58,0.)*9.,W1)*a);
  ink(LINE2,sk(typed(v,vec2(-.66,.4),.18,.09,5.,21.,9.),W1)*a);
  ink(LINE2,sk(typed(v,vec2(-.32,.4),.94,.075,3.,5.,9.),W1)*a);
  ink(LINE2,sk(typed(v,vec2(-.32,-.36),.94,.075,3.,15.,9.),W1)*a);
  vec2 mc=vec2(.15,-.02), mh=vec2(.45,.15);
  ink(IVORY,sk(abs(sdRR(v-mc,mh,.035)),W2)*a);
  float pr=mod(uTime*1.1,4.6);
  model(v,mc+vec2(-.36,0.),a,fract(uTime*.55));
  ink(IVORY,sk(typed(v,mc+vec2(-.25,.075),.66,.075,2.,31.+floor(uTime*1.1/4.6),pr),W1)*a);
}
/* agentic: a loop of steps and tools; each invocation leaves a tally mark */
void vAg(vec2 v, float a, float th, float hot){
  if(abs(v.x)>1.25||abs(v.y)>1.15) return;
  float W1=1.1*SC+.35, W2=1.5*SC+.4;
  vec2 c=vec2(0.,.16); float R=.5;
  vec2 d=v-c; float r=length(d); float an=atan(d.x,d.y);
  float seg=6.28318/6.;
  float an0=mod(an,seg); float gap=.09/R;
  float onArc=step(gap,an0)*step(an0,seg-gap);
  ink(IVORY,sk(abs(r-R),W2)*onArc*a*.85);
  for(int i=0;i<6;i++){
    float ai=float(i)*seg; vec2 np=c+R*vec2(sin(ai),cos(ai));
    vec2 ar=c+R*vec2(sin(ai+seg*.5),cos(ai+seg*.5)); vec2 tg=vec2(cos(ai+seg*.5),-sin(ai+seg*.5)); vec2 nr=vec2(-tg.y,tg.x);
    ink(IVORY,sk(min(sdSeg(v,ar+tg*.025,ar-tg*.03+nr*.03),sdSeg(v,ar+tg*.025,ar-tg*.03-nr*.03)),W1)*a*.85);
    float sq=max(abs(v.x-np.x),abs(v.y-np.y));
    ink(CANVAS,sat(.5-(sq-.05)*PU)*a);
    ink(IVORY,sk(abs(sq-.045),W1)*a);
    if(i==1||i==2||i==4){ vec2 out_=normalize(np-c); vec2 tp=np+out_*.24;
      ink(LINE2,sk(sdSeg(v,np+out_*.06,tp-out_*.045),W1)*dashm(dot(v-np,out_)*PU,3.,3.)*a);
      ink(MUTED,sk(abs(length(v-tp)-.04),W1)*a); }
    float since=mod(th-ai,6.28318);
    float pulse=sat(1.-since/1.4);
    if(pulse>0.) ink(COPPER,stroke(abs(sq-.06-.06*(1.-pulse))*PU,1.1*SC+.3)*pulse*pulse*a);
  }
  vec2 mp=c+R*vec2(sin(th),cos(th));
  model(v,mp,a,0.);
  /* the trail of the last half-turn */
  float behind=mod(th-an,6.28318);
  ink(COPPER,sk(abs(r-R),W2)*exp(-behind*1.4)*onArc*a);
  /* the tally: one mark per invocation, in groups of five */
  float n=floor(th/seg)+1.;
  vec2 tl=vec2(-.7,-.6); float sp=.036, rh=.16;
  /* rows of five-bar gates: four strokes and a strike; the newest mark is Copper */
  float row=floor((tl.y+.08-v.y)/rh); float k=clamp(floor((v.x-tl.x)/sp+.5),0.,39.);
  if(row>=0.&&row<3.&&v.x>tl.x-.06&&v.x<tl.x+40.*sp){
    float nn=mod(n-1.,120.)+1.;
    float g=floor(k/5.), gi=mod(k,5.);
    float yc=tl.y-row*rh; vec2 m=vec2(tl.x+k*sp,yc);
    float i4=row*40.+g*5.+4.;
    float dm=gi<4.?sdSeg(v,m+vec2(0.,-.045),m+vec2(0.,.045)):1e3;
    vec2 g0=vec2(tl.x+g*5.*sp-.02,yc-.03), g1=vec2(tl.x+(g*5.+3.)*sp+.02,yc+.035);
    float dk=sdSeg(v,g0,g1);
    float idx=row*40.+k;
    float sh=step(idx,nn-1.)*step(gi,3.5), shk=step(i4,nn-1.);
    float rec=smoothstep(nn-14.,nn-1.,idx), reck=smoothstep(nn-14.,nn-1.,i4);
    ink(LINE2,sk(dm,W1)*sh*a*1.3); ink(MUTED,sk(dm,W1)*sh*a*rec);
    ink(LINE2,sk(dk,W1)*shk*a*1.3); ink(MUTED,sk(dk,W1)*shk*a*reck);
    ink(COPPER,sk(dm,W2)*a*step(abs(idx-(nn-1.)),.5)*step(gi,3.5));
    ink(COPPER,sk(dk,W2)*a*step(abs(i4-(nn-1.)),.5));
  }
}
void main(){
  vec2 P=gl_FragCoord.xy; SC=uRes.y/1080.;
  vec2 O=Q2P(vec2(0.)), TR=Q2P(vec2(1.));
  float u=min(TR.x-O.x,TR.y-O.y)*.5; vec2 C=(O+TR)*.5;
  col=CANVAS*(1.+.25*fbm(P/uRes.y*3.+uTime*.01));
  vec2 c0=mix(T0,vec2(.5),${L.stepsGLSL(fullOf(0))}), c1=mix(T1,vec2(.5),${L.stepsGLSL(fullOf(1))}), c2=mix(T2,vec2(.5),${L.stepsGLSL(fullOf(2))});
  float s0=mix(.46,1.,${L.stepsGLSL(fullOf(0))}), s1=mix(.46,1.,${L.stepsGLSL(fullOf(1))}), s2=mix(.46,1.,${L.stepsGLSL(fullOf(2))});
  float a0=${L.stepsGLSL(alphaOf(0))}, a1=${L.stepsGLSL(alphaOf(1))}, a2=${L.stepsGLSL(alphaOf(2))};
  if(a0>.003){ PU=u*s0; vConv((P-Q2P(c0))/PU,a0); }
  if(a1>.003){ PU=u*s1; vEmb((P-Q2P(c1))/PU,a1); }
  if(a2>.003){ PU=u*s2; vAg((P-Q2P(c2))/PU,a2,uK.x,bt(4.)); }
  fragColor=vec4(enc(col),1.);
}`,
  };
});


/* ───────────── ee-junction: railway points route each request to the self-hosted shed or the third-party terminal ───────────── */
VE.define('ee-junction', (S, L) => {
  const T = 2.7, SPD = 3.4, V0 = -24, R = 9, THM = .8, NS = 8;
  const E = [R - R * Math.cos(THM), R * Math.sin(THM)], D = [Math.sin(THM), Math.cos(THM)];
  const VSHED = R * THM + 5.5, VEND_S = VSHED + 4.5, VEND_T = 74;
  const SHED = [E[0] + D[0] * (VSHED - R * THM + 3.3), E[1] + D[1] * (VSHED - R * THM + 3.3)];
  const LEVER = [-1.9, 0, .9], LAMP = [-1.9, 1.95, .45];
  const mod = (a, n) => ((a % n) + n) % n;
  const typeFor = (k, b) => b < .5 ? (mod(k, 2) ? 3 : 0) : b < 2.5 ? 0 : b < 3.5 ? (mod(k, 3) === 0 ? 1 : 0) : 2;
  const branchFor = (k, b, ty) => b < 1.5 || ty === 3 ? 1 : b < 2.5 ? [1, 0, 1, 1, 0, 1, 0, 1][mod(k, 8)] : b < 3.5 ? (ty === 1 ? 0 : 1) : (mod(k, 5) === 2 ? 0 : 1);
  const lenOf = ty => ty === 2 ? 3.1 : ty === 1 ? 2.7 : 1.9;
  const vOf = (k, t) => V0 + (t - k * T) * SPD;
  const st = { t: null, b: null, cars: new Map(), s: 1, throws: 0, kn: 0, router: 0 };
  function car(k, t, b) {
    let c = st.cars.get(k);
    if (!c) { const ty = typeFor(k, b); c = { ty, br: branchFor(k, b, ty), lock: false }; st.cars.set(k, c); }
    if (!c.lock) { c.br = branchFor(k, b, c.ty); if (vOf(k, t) > -5) c.lock = true; }
    return c;
  }
  function advance(t, b) {
    const snap = st.t === null || t < st.t - .01 || (st.b !== null && Math.abs(b - st.b) > .45);
    if (snap) st.cars.clear();
    st.t = t; st.b = b;
    const kMax = Math.floor(t / T);
    let bits = 0;
    for (let j = 0; j < NS; j++) { const c = car(kMax - j, t, b); bits += c.br * Math.pow(2, j) + c.ty * Math.pow(2, 8 + 2 * j); }
    /* the points: set for the next car once the last one has cleared */
    const kn = Math.floor((t + V0 / SPD) / T) + 1, kp = kn - 1;
    for (let k = kn + 1; k > kMax; k--) car(k, t, b);
    const cp = car(kp, t, b), cn = car(kn, t, b);
    const t0 = kp * T - V0 / SPD + (lenOf(cp.ty) + 2.4) / SPD;
    const x = L.sat((t - t0) / .45);
    st.s = L.lerp(cp.br, cn.br, L.ease(x));
    if (cp.br !== cn.br && t >= t0 && st.kn !== kn) { st.kn = kn; st.throws++; }
    if (st.cars.size > 60) for (const k of st.cars.keys()) if (k < kMax - 12) st.cars.delete(k);
    return bits;
  }
  const portrait = L.portrait;
  const camAt = (b, P) => {
    const w = L.ease(L.sat(b - 1));
    const near = P ? { ro: [5.5, 5, -5], ta: [3, -3.6, 18], f: 1.75 } : { ro: [12.5, 4.4, -7], ta: [-2.2, .3, 14], f: 1.9 };
    const far = P ? { ro: [4, 15, -23], ta: [2.2, -18.7, 15], f: 1.85 } : { ro: [15, 8, -17], ta: [-3.5, 0, 15], f: 1.9 };
    return { ro: L.mixv(near.ro, far.ro, w), ta: L.mixv(near.ta, far.ta, w), f: L.lerp(near.f, far.f, w) };
  };
  const F = L.F;
  return {
    kind: '3d', grain: .05, vig: .42, st, trim: 1.7,
    cam: (t, b, m) => { const c = camAt(b, portrait()), d = Math.min(t, 90) * .01; return { ro: [c.ro[0] + m[0] * .5 + d, c.ro[1] + m[1] * .2, c.ro[2]], ta: c.ta, f: c.f }; },
    wref: k => k === 'shed' ? [SHED[0], 3.5, SHED[1]] : k === 'terminal' ? [0, 9.5, 58] : k === 'points' ? [LAMP[0], LAMP[1] + .35, LAMP[2]] : null,
    uni: (t, b) => { const bits = advance(t, b); return [t, 0, bits, st.s]; },
    bed: (K, Sc) => {
      const out = K.amp(0);
      K.wind(out, { level: .26, base: 330, gust: .5 });
      K.drone(out, [55, 82.41], [.5, .22], { level: .03, cutoff: 200 });
      const lampHum = K.amp(0); K.chain(K.osc('sawtooth', 100), K.filt('bandpass', 200, 4), lampHum, out);
      const joints = new Map(); let throws = null;
      const clunk = n => { K.thump(n, { f0: 95, f1: 48, dur: .45, gain: .16 }); K.knock(n + .01, { f: 150, gain: .05, pan: -.2 }); for (let i = 0; i < 4; i++) K.crackle(n + .02 + i * .035, -.2, .14, 900 + K.R() * 900); };
      return { out,
        update(t, b) {
          const n = K.now(), c = Sc.cam(t, b, [0, 0]);
          lampHum.gain.setTargetAtTime(.004 * K.bt(b, 2), n, .5);
          if (throws !== null && st.throws > throws) clunk(n + .01);
          throws = st.throws;
          /* wheels over the rail joints, louder near the camera */
          const kMax = Math.floor(t / T);
          for (let j = 0; j < NS; j++) {
            const k = kMax - j, cc = st.cars.get(k); if (!cc || cc.ty === 3) continue;
            const v = vOf(k, t), len = lenOf(cc.ty);
            if (v > (cc.br ? VEND_S : VEND_T) || v < -30) continue;
            let x = 0, z = v;
            if (v > 0 && cc.br) { const a = v / R; if (a < THM) { x = R - R * Math.cos(a); z = R * Math.sin(a); } else { x = E[0] + D[0] * (v - R * THM); z = E[1] + D[1] * (v - R * THM); } }
            const dx = x - c.ro[0], dz = z - c.ro[2], d2 = dx * dx + dz * dz + c.ro[1] * c.ro[1];
            const g = .5 / (1 + d2 / 60), p = Math.max(-.8, Math.min(.8, (x - c.ro[0]) / 14 + .2));
            [len * .32, -len * .32].forEach((o, bi) => {
              const key = k * 2 + bi, jn = Math.floor((v + o) / 6.2), was = joints.get(key);
              if (was !== undefined && jn > was && g > .02) { K.knock(n + .01, { f: 1100 + K.R() * 300, gain: .05 * g, pan: p }); K.crackle(n + .012, p, .25 * g, 1500); K.knock(n + .1, { f: 1000 + K.R() * 300, gain: .045 * g, pan: p }); K.crackle(n + .102, p, .22 * g, 1400); }
              joints.set(key, jn);
            });
          }
          if (joints.size > 80) for (const key of joints.keys()) if (key < (kMax - 10) * 2) joints.delete(key);
        },
        beat(b, prev) {
          const n = K.now();
          if (b === 2 && prev < 2) { clunk(n); K.tone(196, n + .2, { gain: .045, dur: 3 }); K.tone(293.66, n + .32, { gain: .035, dur: 3 }); }
          else if (b > prev) K.tone(220, n, { gain: .04, dur: 2.4 });
          else K.tone(196, n, { gain: .04 });
        } };
    },
    src: L.COMMON + L.LAND_A + OBJ + `
#define STEPS 130
const float STEPK=.9; const float TMAX=115.;
${L.AIR({ ldir: [.62, .36, .3], gdir: [-.2, .06, 1], sun: [.86, .82, .77], skya: [.04, .039, .037], skyH: [.064, .061, .058], skyZ: [.005, .0049, .0047], glow: [.2, .18, .16], haze: [.05, .048, .046], hazeSun: [.115, .107, .099], dens: .022, fall: .2, sheet: 9, sheetY: 1.5 })}
const float T=${F(T)}, SPD=${F(SPD)}, V0=${F(V0)}, R=${F(R)}, THM=${F(THM)}, VSHED=${F(VSHED)}, VEND_S=${F(VEND_S)}, VEND_T=${F(VEND_T)};
const vec2 E=${L.V2(E)}, D=${L.V2(D)}, SH=${L.V2(SHED)};
const vec3 LV=${L.V3(LEVER)}, LAMP=${L.V3(LAMP)};
const vec3 TC=vec3(0.,0.,86.);
vec4 BP[24]; vec4 SB[8]; float RT, SW;
float tH(vec2 p){
  float m=smoothstep(3.,10.,abs(p.x-1.5))*smoothstep(48.,40.,p.y);
  float h=-.02; if(m>0.) h+=.32*(fbm3o(p*.12)-.45)*m;
  float far=smoothstep(70.,110.,p.y)+smoothstep(28.,60.,abs(p.x))*smoothstep(10.,40.,p.y);
  if(far>0.) h=max(h,far*(6.5*fbm3o(p*.03+2.)-1.2));
  return h; }
float tM(vec2 p){ return tH(p); }
float tD(vec2 p){ return tH(p)+.02*smoothstep(4.,12.,abs(p.x-1.5))*(ridged(p*.4,5)-.4); }
vec4 pathAt(float v, float br){
  if(v<0.||br<.5) return vec4(0.,v,0.,1.);
  float a=v/R;
  if(a<THM) return vec4(R-R*cos(a),R*sin(a),sin(a),cos(a));
  return vec4(E+D*(v-R*THM),D); }
vec2 curveUV(vec2 p){
  float a=atan(p.y,R-p.x);
  if(a<-.3) return vec2(9.,-9.);
  if(a<THM) return vec2(R-length(p-vec2(R,0.)),R*a);
  vec2 q=p-E; return vec2(dot(q,vec2(-D.y,D.x)),R*THM+dot(q,D)); }
float trackX(float u, float y, float v){
  if(abs(u)>2.2) return max(abs(u)-1.9,y-.3);
  float d=max(y-.12,(abs(u)-1.6+3.75*y)*.258);
  d=min(d,sdBox(vec3(u,y-.15,mod(v,.62)-.31),vec3(.85,.035,.11)));
  d=min(d,sdBox2(vec2(abs(u)-.5,y-.24),vec2(.035,.055)));
  return d; }
float tracks(vec3 p){
  if(p.y>.42) return p.y-.3;
  float d=p.z<VEND_T+4.?trackX(p.x,p.y,p.z):1e5;
  if(p.z>-1.&&p.x>-2.&&p.z<24.&&p.x<18.){ vec2 cu=curveUV(p.xz); if(cu.y<VSHED+7.) d=min(d,trackX(cu.x,p.y,cu.y)); }
  return d; }
float shed(vec3 p){
  vec2 r=p.xz-SH; vec3 q=vec3(dot(r,vec2(D.y,-D.x)),p.y,dot(r,D));
  float bb=sdBox(q-vec3(0.,1.7,0.),vec3(2.2,1.8,3.7)); if(bb>.3) return bb;
  float w=sdBox(q-vec3(0.,1.12,0.),vec3(1.6,1.12,3.3));
  w=max(w,-sdBox(q-vec3(0.,.95,-3.3),vec3(.82,.95,.5)));
  float rt=(q.y-3.15+.447*abs(q.x))*.913;
  float roof=max(max(rt,-(rt+.12)),max(abs(q.x)-1.95,abs(q.z)-3.45));
  float gab=max(max(rt,abs(q.x)-1.6),max(abs(q.z)-3.3,-(q.y-2.)));
  float vent=sdBox(q-vec3(0.,3.25,0.),vec3(.42,.2,2.6));
  float vr=max((q.y-3.62+.5*abs(q.x))*.89,max(abs(q.x)-.6,abs(q.z)-2.7)); vr=max(vr,-(q.y-3.4));
  return min(min(min(w,roof),gab),min(vent,vr)); }
/* a grand train shed: a barrel vault with a glazed lunette, and lower wings */
float terminal(vec3 p){
  vec3 q=p-TC;
  float bb=sdBox(q-vec3(0.,5.5,4.),vec3(19.,6.,16.)); if(bb>.5) return bb;
  float vault=max(length(q.xy-vec2(0.,-1.5))-9.,abs(q.z-4.)-14.);
  float shell=max(vault,-max(length(q.xy-vec2(0.,-1.5))-8.4,abs(q.z+10.5)-.6));
  float wings=sdBox(vec3(abs(q.x)-12.5,q.y-2.4,q.z-2.),vec3(4.,2.4,10.));
  float d=min(shell,wings);
  d=max(d,-q.y);
  vec3 tw=vec3(abs(q.x)-9.4,q.y,q.z+9.8); d=min(d,sdBox(tw-vec3(0.,4.6,0.),vec3(.9,4.6,.9)));
  return d; }
float lever(vec3 p){
  vec3 q=p-LV;
  float bb=sdBox(q-vec3(0.,1.1,-.1),vec3(.7,1.3,1.)); if(bb>.3) return bb;
  float d=sdRBox(q-vec3(0.,.2,0.),vec3(.3,.2,.46),.04);
  float a=mix(.6,-.6,SW);
  vec3 pv=vec3(0.,.42,0.); vec3 tip=pv+vec3(0.,cos(a),sin(a))*1.15;
  d=min(d,sdSeg3(q,pv,tip,.045));
  d=min(d,sdRBox(q-tip,vec3(.08,.08,.08),.025));
  vec3 lp=LAMP-LV;
  d=min(d,sdCyl(q-vec3(lp.x,lp.y*.5,lp.z),.05,lp.y*.5));
  d=min(d,sdRBox(q-lp,vec3(.17,.21,.17),.04));
  d=min(d,sdRBox(q-lp-vec3(0.,.25,0.),vec3(.2,.04,.2),.02));
  return d; }
float carsD(vec3 p, out float cid){
  float d=1e5; cid=-1.;
  if(p.y>1.9) return p.y-1.6;
  for(int j=0;j<8;j++){
    vec4 sb=SB[j]; if(sb.z<0.) continue;
    float dc=length(p.xz-sb.xy)-sb.z;
    if(dc>.4){ d=min(d,dc); continue; }
    float ty=sb.w; int nb=ty>1.5?3:1;
    vec3 h=ty>1.5?vec3(.5,.36,.44):ty>.5?vec3(.6,.55,1.32):vec3(.58,.47,.92);
    for(int i=0;i<3;i++){ if(i>=nb) break; vec4 bp=BP[j*3+i]; if(dot(bp.zw,bp.zw)<.5) continue;
      vec2 r=p.xz-bp.xy; vec3 q=vec3(dot(r,vec2(bp.w,-bp.z)),p.y-(.4+h.y),dot(r,bp.zw));
      float db=sdRBox(q,h,.05);
      db=min(db,sdRBox(q-vec3(0.,h.y+.02,0.),vec3(h.x+.04,.035,h.z+.05),.03));
      db=min(db,sdBox(q-vec3(0.,-h.y-.04,0.),vec3(h.x*.8,.06,h.z+.1)));
      vec3 wq=vec3(q.x,q.y+h.y+.13,abs(q.z)-h.z*.62);
      db=min(db,sdCylX(wq,.15,h.x*.82));
      if(db<d){ d=db; cid=float(j); }
    } }
  return d; }
float pSDF(vec3 p){
  float d=tracks(p);
  d=min(d,shed(p)); d=min(d,terminal(p)); d=min(d,lever(p));
  float c; d=min(d,carsD(p,c));
  return d; }
` + L.LAND_B + `
float aoAt(vec3 p, vec3 n){ float o=0.;
  for(int i=1;i<=3;i++){ float h=.05+.1*float(i); vec3 s=p+n*h; float d=min(pSDF(s),s.y-tM(s.xz)); o+=(h-d)/float(i); }
  return sat(1.-o*1.3); }
void main(){
  RT=bt(2.); SW=uK.w;
  float kMax=floor(uK.x/T); float bits=uK.z;
  for(int j=0;j<8;j++){
    float k=kMax-float(j); float v=V0+(uK.x-k*T)*SPD;
    float br=mod(floor(bits/exp2(float(j))),2.);
    float ty=mod(floor(bits/exp2(8.+2.*float(j))),4.);
    float vEnd=br>.5?VEND_S:VEND_T;
    int nb=ty>1.5?3:1;
    for(int i=0;i<3;i++){
      float vi=v-float(i)*1.08;
      vec4 pa=pathAt(vi,br);
      BP[j*3+i]=(i<nb&&vi<vEnd&&vi>-40.)?pa:vec4(pa.xy,0.,0.);
    }
    vec4 mid=pathAt(v-(ty>1.5?1.08:0.),br);
    SB[j]=vec4(mid.xy,(v>vEnd+3.||v<-40.||ty>2.5)?-1.:(ty>1.5?2.3:1.75),ty);
  }
  vec3 ro=uRo, rd=camRay(gl_FragCoord.xy);
  float isP; float t=march(ro,rd,TMAX,isP);
  vec3 col; float tHit=t;
  if(t>TMAX){ col=sky(rd); t=TMAX*1.4; tHit=1e5; }
  else{
    vec3 p=ro+rd*t;
    if(isP>.5){
      vec3 n=pNormal(p); float sh=t<45.?softShadow(p+n*.02,LDIR):1.; float ao=t<45.?aoAt(p,n):1.;
      float dTr=tracks(p), dSh=shed(p), dTe=terminal(p), dLv=lever(p); float cid; float dCa=carsD(p,cid);
      float m=min(min(dTr,dSh),min(min(dTe,dLv),dCa));
      vec3 alb; float spec=.15, gl=20.; vec3 emit=vec3(0.);
      if(m==dTr){
        vec2 cu=curveUV(p.xz); bool onC=p.z>-1.&&p.x>-2.&&abs(cu.x)<abs(p.x)&&cu.y<VSHED+7.;
        float u=onC?cu.x:p.x, v=onC?cu.y:p.z;
        float rail=step(.17,p.y)*step(abs(abs(u)-.5),.05);
        float sl=step(.1,p.y)*step(p.y,.2)*step(abs(u),.86)*step(abs(mod(v,.62)-.31),.115);
        alb=vec3(.05,.048,.045)*(.6+.8*vnoise(p.xz*28.))*(.8+.4*vnoise(p.xz*3.));
        if(sl>.5){ alb=vec3(.022,.02,.018)*(.7+.6*vnoise(vec2(u*9.,v*60.))); }
        if(rail>.5){ alb=vec3(.07,.068,.065); spec=.9; gl=90.;
          float wS=(1.-SW)*step(0.,p.z)*(onC?0.:1.), wC=SW*(onC?1.:0.);
          float along=onC?cu.y:p.z;
          emit+=COPPER*2.2*RT*(wS+wC)*exp(-max(along,0.)*.32)*step(-.2,along)*step(.24,p.y); }
      } else if(m==dCa){
        int j=int(cid); float ty=SB[j].w;
        vec3 h=ty>1.5?vec3(.5,.36,.44):ty>.5?vec3(.6,.55,1.32):vec3(.58,.47,.92);
        float best=1e5; vec3 ql=vec3(0.);
        for(int i=0;i<3;i++){ vec4 bp=BP[j*3+i]; if(dot(bp.zw,bp.zw)<.5) continue; vec2 r=p.xz-bp.xy;
          vec3 qq=vec3(dot(r,vec2(bp.w,-bp.z)),p.y-(.4+h.y),dot(r,bp.zw)); float dd=length(max(abs(qq)-h,0.)); if(dd<best){ best=dd; ql=qq; } }
        float plank=.75+.25*smoothstep(.3,.5,abs(fract(ql.z*7.)-.5)*2.);
        alb=ty>1.5?vec3(.085,.081,.076):ty>.5?vec3(.05,.048,.045):vec3(.036,.034,.032)*plank;
        if(ql.y>h.y-.005) alb=ty>.5&&ty<1.5?vec3(.16,.152,.144):alb*1.5;
        if(ql.y<-h.y+.02) alb*=.5;
        if(ty>.5&&ty<1.5&&abs(ql.x)>h.x-.02&&abs(ql.y-.12)<.14&&abs(fract(ql.z*1.6)-.5)<.36&&abs(ql.z)<h.z-.12) emit+=vec3(1.,.93,.82)*.16;
        spec=.35; gl=40.;
      } else if(m==dSh){
        vec2 r=p.xz-SH; vec3 q=vec3(dot(r,vec2(D.y,-D.x)),p.y,dot(r,D));
        float rib=.5+.5*sin(q.z*26.+q.x*26.);
        alb=vec3(.04,.038,.036)*(.75+.35*rib)*(.8+.4*vnoise(p.xz*4.+p.y));
        if(q.y>2.2) alb=vec3(.03,.029,.027)*(.8+.3*sin(q.z*40.));
        if(q.z>2.2) alb=vec3(.03,.029,.027)*(.8+.3*sin(q.z*40.));
        if(q.z>-2.85&&q.z<-2.75&&abs(q.x)<.83&&q.y<1.9){ alb*=.2; emit+=vec3(1.,.9,.78)*.05*(.6+.4*vnoise(vec2(q.x*3.,uTime*.4))); }
        if(q.y>3.05&&q.y<3.45&&abs(q.x)>.41) emit+=vec3(1.,.9,.78)*.03*step(.5,fract(q.z*2.));
      } else if(m==dTe){
        vec3 q=p-TC;
        alb=vec3(.1,.096,.09)*(.85+.3*vnoise(p.xy*2.));
        float rr=length(q.xy-vec2(0.,-1.5));
        if(q.z<-9.85&&rr<8.45){
          float an=atan(q.x,q.y+1.5);
          float mul=max(smoothstep(.06,.0,abs(fract(an*3.2)-.5)/3.2*rr),smoothstep(.1,0.,abs(fract(rr*.42)-.5)/.42));
          alb=vec3(.02); emit+=vec3(1.,.93,.82)*(.16-.12*mul)*smoothstep(1.,3.,q.y);
          if(length(vec2(q.x,max(q.y-2.,0.)))<2.4) { emit=vec3(1.,.93,.82)*.1; }
        }
        float win=step(.55,fract(q.z*.45))*step(abs(q.y-2.6),.7)*step(12.,abs(q.x))*step(abs(abs(q.x)-12.5),4.05);
        emit+=vec3(1.,.93,.82)*.07*win;
      } else {
        alb=vec3(.03,.029,.027); spec=.5; gl=50.;
        vec3 q=p-LAMP; if(abs(q.x)<.13&&abs(q.y)<.13&&q.z<-.15) { emit+=COPPER*(.5+5.*RT); }
      }
      vec3 h=normalize(LDIR-rd);
      float dif=sat(dot(n,LDIR))*sh;
      col=alb*(SUNC*dif*3.+SKYA*(.55+.45*n.y)*ao*1.3);
      col+=SUNC*pow(sat(dot(n,h)),gl)*spec*sh*.8;
      col+=emit;
      vec3 dl=LAMP-p; col+=COPPER*RT*.9*sat(dot(n,normalize(dl))*.7+.3)/(1.+dot(dl,dl)*1.8);
    } else {
      vec3 n=tNormal(p.xz,t); float sh=t<45.?softShadow(p+n*.02,LDIR):1.;
      float ao=t<30.?aoAt(p,n):1.;
      float g=vnoise(p.xz*9.)*.5+vnoise(p.xz*31.)*.5;
      vec3 alb=vec3(.026,.025,.023)*(.65+.7*g)*(.75+.5*fbm3o(p.xz*.3));
      col=alb*(SUNC*sat(dot(n,LDIR))*sh*3.+SKYA*(.55+.45*n.y)*ao);
      vec3 dl=LAMP-p; col+=COPPER*RT*.5*sat(dot(n,normalize(dl)))/(1.+dot(dl,dl)*1.2);
    }
  }
  col=atmos(col,ro,rd,t);
  col+=glowAt(ro,rd,LAMP+vec3(0.,0.,-.19),tHit,RT*(1.3+.8*smoothstep(.15,.0,abs(SW-.5)-.35)),1.5);
  fragColor=vec4(enc(tonemap(col*1.3)),1.);
}`,
  };
});


/* ───────────── ee-balance: a merchant's balance weighs a pan of charged tokens against value ───────────── */
VE.define('ee-balance', (S, L) => {
  const DROP = [1.15, .3];               /* tokens per second falling into the cost pan */
  const TILT = [.17, 0];                 /* beam angle the balance settles to (positive: cost pan down) */
  const st = { t: null, b: null, th: 0, w: 0, ph: 0, landed: 0 };
  function advance(t, b) {
    const snap = st.t === null || t < st.t - .01 || (st.b !== null && Math.abs(b - st.b) > .45);
    const tgt = L.stepsJS(TILT, b);
    if (snap) { st.th = tgt; st.w = 0; st.ph = 14 + t * L.stepsJS(DROP, b) + .35; st.landed = Math.floor(st.ph - .62); }
    else {
      const dt = Math.min(.05, Math.max(0, t - st.t)), n = Math.max(1, Math.ceil(dt / .008)), h = dt / n;
      st.ph += dt * L.stepsJS(DROP, b);
      for (let i = 0; i < n; i++) { const a = -9 * (st.th - tgt) - 3.4 * st.w; st.w += a * h; st.th += st.w * h; }
      const land = Math.floor(st.ph - .62);
      if (land > st.landed) { st.landed = land; st.w += .04 * (1 - .7 * L.bt(b, 1)); st.kick = (st.kick || 0) + 1; }
    }
    st.t = t; st.b = b;
    return st;
  }
  const portrait = L.portrait;
  return {
    kind: '3d', grain: .05, vig: .45, st, trim: 1.7,
    cam: (t, b, m) => {
      const d = Math.min(t, 90) * .006;
      return portrait()
        ? { ro: [m[0] * .3 + d, 3.0 + m[1] * .15, -7.6], ta: [m[0] * .3 + d, -.55, 0], f: 1.9 }
        : { ro: [-1.55 + m[0] * .5 + d, 2.2 + m[1] * .2, -6.9 + b * .3], ta: [-1.55 + m[0] * .5 + d, 1.72, 0], f: 1.9 };
    },
    wref: k => { const th = st.th; const c = Math.cos(th), s = Math.sin(th);
      if (k === 'cost') return [-1.35 * c - .62, 2.65 - 1.35 * s - 1.05, 0];
      if (k === 'value') return [1.35 * c + .62, 2.65 + 1.35 * s - 1.05, 0];
      return null; },
    uni: (t, b) => { advance(t, b); return [st.th, st.ph, 0, 0]; },
    bed: K => {
      const out = K.amp(0), w = K.water(out, .3);
      K.chain(K.src('brown'), K.filt('lowpass', 160, .5), K.amp(.07), out);
      K.drone(out, [65.41, 98, 130.81], [.5, .25, .1], { level: .028, cutoff: 300 });
      const creak = K.amp(0), cbp = K.filt('bandpass', 520, 7); K.chain(K.src('pink'), cbp, creak, out);
      let kick = null;
      return { out,
        update(t, b) {
          const n = K.now(); w.tick();
          if (kick !== null && (st.kick || 0) > kick) { const f = 1500 + K.R() * 700; K.tone(f, n + .01, { gain: .03, dur: .7, pan: -.25, bright: 1.4 }); K.tone(f * 1.51, n + .012, { gain: .012, dur: .4, pan: -.25 }); K.crackle(n + .01, -.25, .12, 4200); }
          kick = st.kick || 0;
          const sp = Math.min(1, Math.abs(st.w) * 6); creak.gain.setTargetAtTime(.05 * sp, n, .08); cbp.frequency.setTargetAtTime(420 + 260 * sp, n, .1);
        },
        beat(b, prev) {
          const n = K.now();
          if (b === 1 && prev === 0) [146.83, 220, 293.66, 440].forEach((f, i) => K.tone(f, n + .3 + i * .12, { gain: .045, dur: 5, pan: (i - 1.5) * .2 }));
          else K.tone(196, n, { gain: .04 });
        } };
    },
    src: L.COMMON + L.LAND_A + OBJ + `
#define STEPS 140
const float STEPK=.85; const float TMAX=50.;
${L.AIR({ ldir: [-.55, .45, -.5], gdir: [.25, .07, 1], sun: [.88, .84, .78], skya: [.04, .039, .037], skyH: [.068, .064, .06], skyZ: [.0055, .0053, .005], glow: [.21, .185, .16], haze: [.05, .048, .046], hazeSun: [.12, .11, .1], dens: .026, fall: .3, sheet: 6, sheetY: 1, sea: [.0035, .0034, .0033] })}
const vec3 PV=vec3(0.,2.65,0.); const float ARM=1.35, HANG=1.28, PR=.52;
vec3 EL, ER, CL, CR; float TH, PILE;
float tH(vec2 p, int oct){ float h=-3.;
  h=smax(h,spire(p,vec2(-16.,30.),12.,3.,1.3),1.5); h=smax(h,spire(p,vec2(-4.,38.),10.,2.2,1.2),1.5);
  h=smax(h,spire(p,vec2(9.,29.),9.,4.,1.4),1.5); h=smax(h,spire(p,vec2(22.,36.),12.,3.4,1.2),1.5);
  return h+(.2+.25*max(h,0.))*(ridged(p*.35+4.1,oct)-.35); }
float tM(vec2 p){ return p.y<16.?-3.:tH(p,4); }
float tD(vec2 p){ return p.y<16.?-3.:tH(p,6); }
float pan(vec3 q){ float d=sdCyl(q,PR,.022); vec2 t=vec2(length(q.xz)-PR,q.y-.04); return min(d,length(t)-.028); }
float chains(vec3 p, vec3 e, vec3 c){ float d=1e5;
  for(int i=0;i<3;i++){ float a=float(i)*2.0944+.5; vec3 r=c+vec3(cos(a)*PR*.96,.05,sin(a)*PR*.96); d=min(d,sdSeg3(p,e-vec3(0.,.06,0.),r,.011)); }
  return d; }
float tile(vec3 q){ return sdRBox(q,vec3(.11,.028,.125),.012); }
float pile(vec3 q){
  float d=1e5;
  for(int i=0;i<6;i++){
    float a=float(i)*1.2566+.3; vec2 o=i==5?vec2(0.):vec2(cos(a),sin(a))*.27;
    float hgt=floor(PILE*(.55+.45*hash11(float(i)*3.7))+(i==5?1.:0.));
    hgt=min(hgt,i==5?9.:6.);
    if(hgt<.5) continue;
    vec3 c=vec3(o.x,0.,o.y); float yt=.025+hgt*.062;
    vec3 r=q-c; r.xz=rot2(r.xz,hash11(float(i))*1.4);
    d=min(d,sdRBox(r-vec3(0.,yt*.5+.02,0.),vec3(.11,yt*.5,.125),.012));
  }
  return d; }
float fallTok(vec3 p, out vec3 fp){
  float rt=${L.stepsGLSL(DROP)}*.55;
  float u=fract(uK.y-.62), k=floor(uK.y-.62)+1.;
  float tf=(u-(1.-rt))/rt; fp=vec3(1e3);
  if(tf<0.) return 1e5;
  float ytop=CL.y+.06+min(PILE,9.)*.062;
  fp=CL+vec3(.03,mix(11.,ytop-CL.y+.03,tf*tf),.02);
  vec3 q=p-fp; q.xz=rot2(q.xz,k*.9); q.xy=rot2(q.xy,(1.-tf)*2.);
  return tile(q); }
float balance(vec3 p){
  float d=sdCyl(p-vec3(0.,.58,0.),.5,.05);
  d=min(d,sdCyl(p-vec3(0.,.68,0.),.34,.05));
  d=min(d,sdCappedCone(p-vec3(0.,.95,0.),.25,.14,.06));
  d=min(d,sdCyl(p-vec3(0.,1.8,0.),.055,.85));
  d=min(d,sdRBox(p-vec3(0.,2.62,0.),vec3(.09,.09,.09),.03));
  vec3 q=p-PV; q.xy=rot2(q.xy,-TH);
  d=min(d,sdRBox(q,vec3(ARM,.035,.045),.02));
  d=min(d,max(sdRBox(q-vec3(0.,.02,0.),vec3(ARM*.55,.075,.025),.02),q.y-(.08-abs(q.x)*.06)));
  d=min(d,sdSeg3(q,vec3(0.),vec3(0.,.62,0.),.016));
  vec3 qe=q; qe.x=abs(qe.x)-ARM; d=min(d,length(qe)-.055);
  d=min(d,max(abs(length(p.xy-PV.xy-vec2(0.,.05))-.56)-.02,max(abs(p.z-.07)-.012,max(abs(p.x)-.24,-(p.y-PV.y-.35)))));
  return d; }
float plinth(vec3 p){ return min(sdRBox(p-vec3(0.,.1,0.),vec3(1.05,.42,.8),.04),sdRBox(p-vec3(0.,-.9,0.),vec3(1.3,.6,1.),.06)); }
float pSDF(vec3 p){
  float bb=sdBox(p-vec3(0.,2.2,0.),vec3(2.4,3.4,1.3)); if(bb>.3) return bb;
  float d=plinth(p);
  d=min(d,balance(p));
  d=min(d,pan(p-CL)); d=min(d,pan(p-CR));
  d=min(d,chains(p,EL,CL)); d=min(d,chains(p,ER,CR));
  d=min(d,pile(p-CL-vec3(0.,.02,0.)));
  vec3 w=p-CR; d=min(d,min(sdCyl(w-vec3(0.,.2,0.),.2,.17),length(w-vec3(0.,.42,0.))-.075));
  d=min(d,sdCyl(w-vec3(0.,.37,0.),.03,.04));
  vec3 fp; d=min(d,fallTok(p,fp));
  return d; }
` + L.LAND_B + `
float aoAt(vec3 p, vec3 n){ float o=0.;
  for(int i=1;i<=4;i++){ float h=.025+.07*float(i); vec3 s=p+n*h; float d=pSDF(s); o+=(h-d)/float(i); }
  return sat(1.-o*1.6); }
void main(){
  TH=uK.x; PILE=min(floor(uK.y-.62)*.45,9.);
  vec2 cs=vec2(cos(TH),sin(TH));
  EL=PV+vec3(-ARM*cs.x,-ARM*cs.y,0.); ER=PV+vec3(ARM*cs.x,ARM*cs.y,0.);
  CL=EL-vec3(0.,HANG,0.); CR=ER-vec3(0.,HANG,0.);
  vec3 ro=uRo, rd=camRay(gl_FragCoord.xy);
  float isP; float t=march(ro,rd,TMAX,isP);
  vec3 col; float tHit=t;
  float ts=rd.y<0.?-ro.y/rd.y:1e5;
  if(ts<t&&ts<TMAX){ vec3 p=ro+rd*ts; vec3 rf; col=seaShade(p,rd,ts,rf);
    vec2 r=abs(p.xz)-vec2(1.3,1.); float near=length(max(r,0.));
    col*=1.-.7*exp(-near*1.6)*smoothstep(3.,.0,p.z+.0);
    t=ts; tHit=ts; }
  else if(t>TMAX){ col=sky(rd); t=TMAX*1.4; tHit=1e5; }
  else{
    vec3 p=ro+rd*t;
    if(isP>.5){
      vec3 n=pNormal(p); float sh=softShadow(p+n*.012,LDIR); float ao=aoAt(p,n);
      float dPl=plinth(p), dBa=min(balance(p),min(min(pan(p-CL),pan(p-CR)),min(chains(p,EL,CL),chains(p,ER,CR))));
      float dPi=pile(p-CL-vec3(0.,.02,0.)); vec3 w=p-CR;
      float dWe=min(min(sdCyl(w-vec3(0.,.2,0.),.2,.17),length(w-vec3(0.,.42,0.))-.075),sdCyl(w-vec3(0.,.37,0.),.03,.04));
      vec3 fp; float dFa=fallTok(p,fp);
      float m=min(min(dPl,dBa),min(min(dPi,dWe),dFa));
      vec3 alb; float spec=.3, gl=30.; vec3 emit=vec3(0.);
      if(m==dPl){ alb=vec3(.034,.032,.03)*(.7+.6*fbm3o(p.xy*vec2(4.,9.)+p.z))*(.85+.3*vnoise(p.xz*20.)); spec=.1;
        if(p.y<-.3) alb*=.6; }
      else if(m==dBa){ alb=vec3(.028,.026,.024); spec=.85; gl=70.; }
      else if(m==dWe){ alb=vec3(.3,.285,.26); spec=1.2; gl=90.; }
      else if(m==dPi){
        vec3 q=p-CL;
        alb=vec3(.17,.165,.155)*(.85+.3*vnoise(p.xz*30.));
        float sd=abs(fract((q.y-.045)/.062)-.5)*.062;
        float seam=smoothstep(.006,.0,sd-.026)*(1.-abs(n.y));
        alb*=1.-.6*smoothstep(.006,.0,sd-.026)*(1.-abs(n.y));
        emit+=COPPER*seam*.32*(.6+.4*vnoise(q.xz*20.+uTime*.3));
      }
      else { alb=vec3(.2,.19,.18); emit+=COPPER*1.6; }
      vec3 h=normalize(LDIR-rd);
      float dif=sat(dot(n,LDIR))*sh;
      float rim=sat(dot(n,normalize(vec3(.2,.3,1.))));
      col=alb*(SUNC*dif*3.2+SKYA*(.55+.45*n.y)*ao*1.3+SUN_GLOW*rim*rim*.6*ao);
      col+=SUNC*pow(sat(dot(n,h)),gl)*spec*sh*.9;
      col+=sky(reflect(rd,n))*spec*.25*ao*step(.5,spec);
      col+=emit;
      vec3 dl=CL+vec3(0.,.3,0.)-p; col+=COPPER*.25*sat(dot(n,normalize(dl))*.6+.4)/(1.+dot(dl,dl)*7.);
    } else {
      vec3 n=tNormal(p.xz,t); col=rockShade(p,n,1.,40.);
    }
  }
  col=atmos(col,ro,rd,t);
  { vec3 fp; fallTok(ro,fp); if(fp.x<100.) col+=glowAt(ro,rd,fp,tHit,.9,1.2); }
  col+=glowAt(ro,rd,CL+vec3(0.,.25,0.),tHit,.12,4.);
  fragColor=vec4(enc(tonemap(col*1.3)),1.);
}`,
  };
});

})();

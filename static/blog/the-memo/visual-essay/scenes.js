/* The memo: this essay's own scene types, registered before VisualEssay.start().
   memo-desk    the typed memo on a dark desk under a low lamp; point 6 in the red half of the ribbon
   memo-blocks  teams as sealed blocks with one port each; back-door threads burn away; a request runs port to port
   memo-field   thousands of marks pointing every which way, aligned by a system and its incentives
   memo-lessons three figure plates of the essay's artefacts, joined into one big picture
   memo-trail   a dark range from above, one Copper trail through it, and new trails starting */
(() => {
'use strict';
const { define } = window.VisualEssay;

/* a small seeded generator, so the layouts are the same on every load */
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const arrF = (name, a, F) => `const float ${name}[${a.length}]=float[${a.length}](${a.map(F).join(',')});`;
const arrI = (name, a) => `const int ${name}[${a.length}]=int[${a.length}](${a.join(',')});`;

/* ───────────── the memo: rows of typed lines ─────────────
   kind 0 continuation, 1 numbered point, 2 typed rule, 3 header (label, tab, text) */
const MEMO = (() => {
  const RET = 14; /* a carriage return costs this many keystrokes of time */
  const spec = [
    // row, kind, first col, last col (exclusive), beat, copper, label length
    [0, 3, 0, 21, 0, 0, 3], [1, 3, 0, 18, 0, 0, 5], [2, 3, 0, 27, 0, 0, 3], [3, 2, 0, 44, 0, 0, 0],
    [5, 1, 0, 42, 0, 0, 0], [6, 0, 4, 37, 0, 0, 0],
    [8, 1, 0, 39, 1, 0, 0],
    [10, 1, 0, 43, 1, 0, 0], [11, 0, 4, 42, 1, 0, 0], [12, 0, 4, 43, 1, 0, 0], [13, 0, 4, 27, 1, 0, 0],
    [15, 1, 0, 41, 1, 0, 0], [16, 0, 4, 22, 1, 0, 0],
    [18, 1, 0, 43, 2, 0, 0], [19, 0, 4, 41, 2, 0, 0], [20, 0, 4, 34, 2, 0, 0],
    [22, 1, 0, 37, 2, 1, 0],
    [24, 1, 0, 26, 2, 0, 0],
  ];
  const rows = 25, rowL = new Array(rows).fill(-1);
  let u = 0; const G = [0, 0, 0], L = [];
  spec.forEach(([row, kind, c0, c1, beat, cu, lab], i) => {
    rowL[row] = i; const len = c1 - c0;
    L.push({ row, kind, c0, c1, beat, cu, lab, start: u, len });
    u += len + RET; G[beat] = u;
  });
  for (let k = 1; k < G.length; k++) G[k] = Math.max(G[k], G[k - 1]);
  /* points: which numbered line carries which digit */
  let n = 0; L.forEach(l => { if (l.kind === 1) l.num = ++n; });
  return { L, rowL, G, rows, RET };
})();

/* ════════════════════════ memo-desk ════════════════════════ */
define('memo-desk', (scene, L) => {
  const { L: lines, rowL, G, rows } = MEMO;
  const CPS = 76;
  const st = { typed: 0, lastMs: -1, lastB: -9, lastT: -9 };
  const target = b => G[Math.min(G.length - 1, Math.max(0, Math.ceil(b - .02)))];
  function advance(t, b) {
    const ms = performance.now(), gap = st.lastMs < 0 ? 99 : (ms - st.lastMs) / 1000, tg = target(b);
    if (gap > .5 || Math.abs(b - st.lastB) > .45 || Math.abs(t - st.lastT) > .5) { const bi = Math.round(b); st.typed = t > 4 ? tg : (bi > 0 ? G[bi - 1] : 0); }
    else if (tg < st.typed) st.typed = tg;
    else if (t > .9) st.typed = Math.min(tg, st.typed + CPS * gap);
    st.lastMs = ms; st.lastB = b; st.lastT = t;
    return st.typed;
  }
  const F = L.F;
  const src = L.COMMON + L.LAND_A + `
#define NR ${rows}
#define NL ${lines.length}
${arrI('ROWL', rowL)}
${arrF('LC0', lines.map(l => l.c0), F)}
${arrF('LC1', lines.map(l => l.c1), F)}
${arrF('LK', lines.map(l => l.kind), F)}
${arrF('LS', lines.map(l => l.start), F)}
${arrF('LCU', lines.map(l => l.cu), F)}
${arrF('LLAB', lines.map(l => l.lab), F)}
${arrF('LNUM', lines.map(l => l.num || 0), F)}
const vec2 PS=vec2(1.05,1.485);
const vec2 PC=vec2(0.,0.); const float PA=-.085;
const vec2 S2C=vec2(.13,-.07); const float S2A=-.02;
const vec2 S3C=vec2(-.10,.09); const float S3A=-.15;
const float ML=.25, MT=.30, CW=.0362, LH=.071;
const vec3 LP=vec3(1.85,1.55,2.05);
const vec3 LAX=normalize(vec3(-.30,0.,.62)-vec3(1.85,1.55,2.05));
const vec3 PA0=vec3(1.62,.06,-1.12), PB0=vec3(1.30,.06,.92); const float PR=.06;
vec2 rot(vec2 v, float a){ float c=cos(a), s=sin(a); return vec2(c*v.x-s*v.y,s*v.x+c*v.y); }
vec2 toL(vec2 xz, vec2 c, float a){ return rot(xz-c,-a); }
float sdRect(vec2 q){ vec2 d=abs(q)-PS; return length(max(d,0.))+min(max(d.x,d.y),0.); }
float curl(vec2 q){
  float lo=sat((-q.y/PS.y-.2)/.8), rx=sat(q.x/PS.x*.5+.5);
  float c=.005+.085*lo*lo*lo*(.3+.7*rx)+.014*pow(rx,6.);
  c+=.0035*exp(-pow((abs(q.y)-PS.y/3.)/.025,2.));
  return c; }
/* the lamp: a cone, and the soft-edged pool its shade allows, which ends before the near edge of the frame */
float lampI(vec3 p){ vec3 d=p-LP; float c=dot(normalize(d),LAX);
  float pool=smoothstep(1.,.70,length((p.xz-vec2(-.15,.42))/vec2(2.3,1.25)));
  return (.02+.98*smoothstep(.62,.975,c)*pool)*4.6/dot(d,d); }
float aa(float d, float w){ return sat(d/max(w,1e-4)+.5); }
float sdS(vec2 p, vec2 a, vec2 b){ vec2 pa=p-a, ba=b-a; float h=sat(dot(pa,ba)/dot(ba,ba)); return length(pa-ba*h); }
/* a typewriter letter as strokes, in sheet units from the cell's centre on the baseline */
float letter(vec2 g, float cls, float tall){
  const float XH=.0205, AS=.0335, R=.0095;
  vec2 c=vec2(0.,R+.0004);
  float ring=abs(length((g-c)*vec2(1.,1.06))-R);
  float d=1e5;
  if(tall>.5){
    float k=floor(cls*5.); float H=AS*.94, W=.0102;
    if(k<1.) d=min(min(sdS(g,vec2(-W,0.),vec2(-W,H)),sdS(g,vec2(W,0.),vec2(W,H))),sdS(g,vec2(-W,H*.5),vec2(W,H*.5)));
    else if(k<2.){ vec2 e=(g-vec2(0.,H*.5))/vec2(W*1.1,H*.5); d=abs(length(e)-1.)*W; }
    else if(k<3.) d=min(sdS(g,vec2(-W,0.),vec2(-W,H)),min(sdS(g,vec2(-W,H),vec2(W,H)),min(sdS(g,vec2(-W,H*.52),vec2(W*.55,H*.52)),sdS(g,vec2(-W,0.),vec2(W,0.)))));
    else if(k<4.) d=min(sdS(g,vec2(-W,H),vec2(W,H)),sdS(g,vec2(0.,0.),vec2(0.,H)));
    else d=min(sdS(g,vec2(0.,H),vec2(0.,0.)),min(sdS(g,vec2(0.,H),vec2(-W*.7,H*.72)),sdS(g,vec2(-W*.7,0.),vec2(W*.7,0.))));
  } else {
    float k=floor(cls*13.);
    if(k<1.) d=ring;
    else if(k<2.) d=min(ring,sdS(g,vec2(R,0.),vec2(R,XH)));
    else if(k<3.) d=min(ring,sdS(g,vec2(R,0.),vec2(R,AS)));
    else if(k<4.) d=min(ring,sdS(g,vec2(-R,0.),vec2(-R,AS)));
    else if(k<5.){ float arch=g.y>c.y?ring:length(vec2(abs(g.x)-R,g.y-c.y)); d=min(arch,min(sdS(g,vec2(-R,0.),vec2(-R,XH)),sdS(g,vec2(R,0.),vec2(R,c.y)))); }
    else if(k<6.) d=min(sdS(g,vec2(0.,0.),vec2(0.,AS)),sdS(g,vec2(-R*.7,0.),vec2(R*.7,0.)));
    else if(k<7.) d=min(sdS(g,vec2(-R*.2,0.),vec2(-R*.2,AS*.84)),sdS(g,vec2(-R,XH),vec2(R*.8,XH)));
    else if(k<8.) d=min((g.x>R*.25&&g.y<c.y)?1e5:ring,sdS(g,vec2(-R,c.y),vec2(R,c.y)));
    else if(k<9.) d=min(sdS(g,vec2(0.,0.),vec2(0.,XH)),length(g-vec2(0.,XH+.0072))-.0011);
    else if(k<10.) d=min(sdS(g,vec2(-R,XH),vec2(0.,0.)),sdS(g,vec2(0.,0.),vec2(R,XH)));
    else if(k<11.) d=min(min(sdS(g,vec2(-R,XH),vec2(R,XH)),sdS(g,vec2(R,XH),vec2(-R,0.))),sdS(g,vec2(-R,0.),vec2(R,0.)));
    else if(k<12.){ float arc=(g.y>c.y&&g.x>-R*.3)?ring:1e5; d=min(sdS(g,vec2(-R*.6,0.),vec2(-R*.6,XH)),arc); }
    else d=min(ring,sdS(g,vec2(-R,XH),vec2(-R,-.0095)));
  }
  return d; }
float glyph(vec2 f, float g, float tall, float aw){
  vec2 p=vec2((f.x-.5)*CW,(.70-f.y)*LH);
  float d=letter(p,fract(g*7.13+.17),tall);
  const float SW=.0048;
  float crisp=sat((SW*.5-d)/aw+.5);
  /* far away or small on screen, a word becomes a grey band the height of its letters */
  float top=tall>.5?.031:.0205;
  float bx=sat((.0105-abs(p.x))/aw+.5)*sat((p.y+.001)/aw+.5)*sat((top-p.y)/aw+.5);
  return mix(crisp,bx*.85,sat((aw/SW-.9)/1.6)); }
/* the typed text on the top sheet: x = ink, y = copper */
vec2 typed(vec2 q, vec2 fw, float aw){
  float X=(q.x+PS.x-ML)/CW, Y=(PS.y-q.y-MT)/LH;
  if(Y<0.||Y>=float(NR)||X<-.5||X>46.) return vec2(0.);
  int row=int(Y); int li=ROWL[row]; if(li<0) return vec2(0.);
  float col=floor(X), fx=fract(X), fy=fract(Y);
  float c0=LC0[li], c1=LC1[li], k=LK[li];
  float rev=clamp(uK.x-LS[li],0.,c1-c0);
  if(col<c0||col>=c0+rev) return vec2(0.);
  float rel=col-c0, rf=float(row);
  float g=hash12(vec2(col*1.37+.5,rf*3.11+.7));
  vec2 f=vec2(fx-(hash11(g*57.)-.5)*.08,fy-(hash11(g*91.)-.5)*.07);
  float dens=.84+.16*hash11(g*13.);
  float ink=0.;
  if(k>1.5&&k<2.5){ float d=abs((.70-f.y)*LH+.0045); ink=sat((.0021-d)/aw+.5)*min(1.,.0042*1.4/aw); }
  else{
    bool sp=false; float tall=0.;
    if(k>.5&&k<1.5){
      if(rel<.5){ tall=1.; g=hash11(LNUM[li]*7.7); }
      else if(rel<1.5){ float d=length(vec2((f.x-.42)*CW,(.70-f.y)*LH-.0016))-.0016; ink=sat(-d/aw+.5); sp=true; }
      else if(rel<3.5) sp=true;
    } else if(k>2.5){
      if(rel<LLAB[li]) tall=1.; else if(col<8.) sp=true;
    }
    float minRel=k<.5?1.:(k<1.5?5.:9.);
    if(!sp&&rel>=minRel&&col<c1-1.){
      float h0=hash12(vec2(col*1.37+.5,rf*3.11+.7)), h1=hash12(vec2((col-1.)*1.37+.5,rf*3.11+.7));
      if(h0<.17&&h1>=.17) sp=true; }
    if(!sp) ink=glyph(f,g,tall,aw);
  }
  return vec2(ink*dens*(.82+.18*vnoise(q*900.)),LCU[li]); }
float capHit(vec3 ro, vec3 rd, vec3 pa, vec3 pb, float r){
  vec3 ba=pb-pa, oa=ro-pa;
  float baba=dot(ba,ba), bard=dot(ba,rd), baoa=dot(ba,oa), rdoa=dot(rd,oa), oaoa=dot(oa,oa);
  float a=baba-bard*bard, b=baba*rdoa-baoa*bard, c=baba*oaoa-baoa*baoa-r*r*baba, h=b*b-a*c;
  if(h>=0.){ float t=(-b-sqrt(h))/a; float y=baoa+t*bard; if(y>0.&&y<baba) return t;
    vec3 oc=(y<=0.)?oa:ro-pb; b=dot(rd,oc); c=dot(oc,oc)-r*r; h=b*b-c; if(h>0.) return -b-sqrt(h); }
  return -1.; }
/* how much of the lamp reaches p past the pen: distance from the shadow ray to the pen's axis */
float penShadow(vec3 p){
  vec3 d=LP-p; float L2=length(d); vec3 rd=d/L2;
  vec3 ba=PB0-PA0, w0=p-PA0;
  float b=dot(rd,ba), c=dot(ba,ba), dd=dot(rd,w0), e=dot(ba,w0), den=c-b*b;
  float s=den>1e-5?sat((e-b*dd)/den):0.; float t=max(dot(PA0+ba*s-p,rd),0.);
  float dist=length(p+rd*t-(PA0+ba*s));
  return smoothstep(PR*.55,PR*1.2+t*.05,dist); }
/* soft shadow and contact darkening from a sheet lying at height hs */
float sheetShadow(vec3 p, vec2 c, float a, float hs, out float ao){
  vec3 Ld=normalize(LP-p);
  vec3 q=p+Ld*((hs-p.y)/Ld.y); vec2 u=toL(q.xz,c,a);
  float h=hs; if(hs>.0045){ h=curl(u); q=p+Ld*((h-p.y)/Ld.y); u=toL(q.xz,c,a); }
  float dh=max(h-p.y,0.); float w=.0025+dh*.55;
  float sd=sdRect(u);
  ao=1.-.32*exp(-max(sdRect(toL(p.xz,c,a)),0.)/.035);
  return smoothstep(-w,w,sd); }
vec3 raySeg(vec3 ro, vec3 rd, vec3 a, vec3 b){
  vec3 ba=b-a, w0=ro-a; float rb=dot(rd,ba), bb=dot(ba,ba), d1=dot(rd,w0), e1=dot(ba,w0), den=bb-rb*rb;
  float s=den>1e-6?sat((e1-rb*d1)/den):0.; vec3 sp=a+ba*s; float t=dot(sp-ro,rd);
  return vec3(length(ro+rd*t-sp),t,s); }
vec3 light(vec3 p, vec3 rd, vec3 n, vec3 alb, float sh, float ao, float spec, float shin){
  vec3 Ld=normalize(LP-p); float I=lampI(p);
  vec3 lampC=vec3(1.,.93,.83);
  vec3 col=alb*(lampC*I*max(dot(n,Ld),0.)*sh*2.2+vec3(.010,.0095,.009)*ao);
  col+=lampC*I*sh*spec*pow(max(dot(n,normalize(Ld-rd)),0.),shin);
  return col*ao; }
/* one surface: 0 desk, 1 top sheet, 2 and 3 the sheets beneath, 4 the pen */
vec3 surf(int id, vec3 p, vec3 rd, vec2 q, vec2 fw, float aw){
  float a2, ao=1., sh=penShadow(p);
  if(id==1){
    float e=.004; float dx=(curl(q+vec2(e,0.))-curl(q-vec2(e,0.)))/(2.*e), dz=(curl(q+vec2(0.,e))-curl(q-vec2(0.,e)))/(2.*e);
    vec2 g=rot(vec2(dx,dz),PA); vec3 n=normalize(vec3(-g.x,1.,-g.y));
    vec3 alb=vec3(.80,.765,.70)*(.95+.07*vnoise(q*190.)+.03*vnoise(q*23.));
    vec2 ink=typed(q,fw,aw);
    alb=mix(alb,mix(vec3(.026,.024,.023),COPPER*.88,ink.y),sat(ink.x*(1.1+.45*ink.y)));
    alb*=1.-.14*exp(sdRect(q)/.012);
    return light(p,rd,n,alb,sh,ao,.035,10.);
  }
  if(id==2||id==3){
    vec3 alb=vec3(.70,.67,.61)*(.95+.06*vnoise(q*170.));
    sh*=sheetShadow(p,PC,PA,.005,a2); ao*=a2;
    if(id==3){ sh*=sheetShadow(p,S2C,S2A,.0032,a2); ao*=a2; }
    return light(p,rd,vec3(0.,1.,0.),alb,sh,ao,.02,16.);
  }
  if(id==4){
    vec3 ba=PB0-PA0; float u=sat(dot(p-PA0,ba)/dot(ba,ba));
    vec3 n=normalize(p-(PA0+ba*u));
    float band=step(.69,u)*step(u,.715)+step(.965,u);
    vec3 alb=mix(vec3(.010,.0095,.009),vec3(.30,.29,.27),band);
    return light(p,rd,n,alb,1.,1.,mix(.9,1.6,band),mix(70.,40.,band));
  }
  float grain=fbm(vec2(p.x*.55,p.z*10.)+vec2(0.,p.x*.7));
  vec3 alb=vec3(.020,.0175,.015)*(.6+.8*grain)*(.85+.3*vnoise(p.xz*1.3));
  sh*=sheetShadow(p,PC,PA,.005,a2); ao*=a2;
  sh*=sheetShadow(p,S2C,S2A,.0032,a2); ao*=a2;
  sh*=sheetShadow(p,S3C,S3A,.0016,a2); ao*=a2;
  vec3 ba=PB0-PA0; vec3 cp=PA0+ba*sat(dot(p-PA0,ba)/dot(ba,ba)); float dpn=length(p-cp)-PR;
  ao*=1.-.45*exp(-max(dpn,0.)/.05);
  return light(p,rd,vec3(0.,1.,0.),alb,sh,ao,.10,6.); }
void main(){
  vec3 ro=uRo, rd=camRay(gl_FragCoord.xy);
  float sres=max(uRes.x*.75,min(uRes.y,uRes.x*1.05)); float pxa=2./(sres*uFocal);
  /* the top sheet: a gently curled height field */
  float t=(.005-ro.y)/rd.y; vec2 q=toL((ro+rd*t).xz,PC,PA);
  for(int i=0;i<3;i++){ t=(curl(q)-ro.y)/rd.y; q=toL((ro+rd*t).xz,PC,PA); }
  float X=(q.x+PS.x-ML)/CW, Y=(PS.y-q.y-MT)/LH;
  vec2 fw=vec2(fwidth(X),fwidth(Y)); float aw=max(fwidth(q.x)+fwidth(q.y),1e-5)*.5;
  float t2=(.0032-ro.y)/rd.y; vec2 q2=toL((ro+rd*t2).xz,S2C,S2A);
  float t3=(.0016-ro.y)/rd.y; vec2 q3=toL((ro+rd*t3).xz,S3C,S3A);
  float td=-ro.y/rd.y;
  /* composite front to back, with coverage at every edge */
  vec3 col=vec3(0.); float T=1.;
  vec3 rp=raySeg(ro,rd,PA0,PB0);
  float covP=rp.y>0.?sat((PR-rp.x)/(rp.y*pxa)+.5):0.;
  if(covP>.003&&rp.y<t){
    float tc=capHit(ro,rd,PA0,PB0,PR); vec3 axis=PA0+(PB0-PA0)*rp.z;
    vec3 pp=tc>0.?ro+rd*tc:axis+normalize(ro+rd*rp.y-axis)*PR;
    col+=T*covP*surf(4,pp,rd,q,fw,aw); T*=1.-covP; }
  float c1=sat(-sdRect(q)/(t*pxa)+.5);
  if(c1>.003){ col+=T*c1*surf(1,ro+rd*t,rd,q,fw,aw); T*=1.-c1; }
  float c2=sat(-sdRect(q2)/(t2*pxa)+.5);
  if(c2>.003&&T>.004){ col+=T*c2*surf(2,ro+rd*t2,rd,q2,fw,aw); T*=1.-c2; }
  float c3=sat(-sdRect(q3)/(t3*pxa)+.5);
  if(c3>.003&&T>.004){ col+=T*c3*surf(3,ro+rd*t3,rd,q3,fw,aw); T*=1.-c3; }
  if(T>.004) col+=T*surf(0,ro+rd*td,rd,q,fw,aw);
  vec3 p=ro+rd*td;
  /* a faint dust haze in the lamp's cone */
  col+=vec3(.006,.0055,.005)*smoothstep(.5,.98,dot(normalize(p-LP),LAX));
  fragColor=vec4(enc(tonemap(col*1.2)),1.);
}`;
  return {
    kind: '3d', grain: .045, vig: .42,
    cam: (t, b, m) => {
      const dr = Math.min(t, 90) * .004;
      const fz = .02 - b * .06;
      if (L.portrait()) { const tall = Math.max(0, innerHeight / innerWidth - 1.62); return { ro: [-.35 + m[0] * .08, 3.75 + tall * 4, -3.05 + dr - b * .03 - tall * 1.6], ta: [-.08, 0, -2.05 + dr - b * .03 - tall * 3], f: 1.95 }; }
      return { ro: [-1.35 + m[0] * .2, 2.85 + m[1] * .08, -1.85 + dr + fz], ta: [-.92 + m[0] * .06, 0, .27 + dr + fz], f: 1.95 };
    },
    uni: (t, b) => [advance(t, b), 0, 0, 0],
    src,
    trim: 1,
    bed(kit, S) {
      const { ctx, amp, filt, chain, src: noise, osc, tone, now, R } = kit;
      const out = amp(0);
      chain(noise('brown'), filt('lowpass', 240, .5), amp(.13), out);
      chain(noise('pink'), filt('bandpass', 2200, .5), amp(.004), out);
      chain(osc('sine', 100), amp(.0035), out); chain(osc('sine', 200), amp(.0012), out);
      const click = (when, f, g, q = 1.6) => { const s = ctx.createBufferSource(); s.buffer = kit.noise.click; s.playbackRate.value = .75 + R() * .5; chain(s, filt('bandpass', f, q), amp(g), out); s.start(when); };
      const thunk = (when, g, f0 = 200) => { const o = ctx.createOscillator(), a = amp(0); o.frequency.setValueAtTime(f0, when); o.frequency.exponentialRampToValueAtTime(f0 * .45, when + .05); chain(o, a, out); a.gain.setValueAtTime(0, when); a.gain.linearRampToValueAtTime(g, when + .003); a.gain.exponentialRampToValueAtTime(.0001, when + .08); o.start(when); o.stop(when + .1); };
      const key = (when, space) => { click(when, space ? 1300 : 2400 + R() * 1600, space ? .36 : .62); thunk(when + .003, space ? .035 : .062, space ? 150 : 190 + R() * 40); };
      const ret = when => {
        for (let i = 0; i < 8; i++) click(when + i * .024, 4200 - i * 140, .26, 3);
        const g = amp(0), bp = filt('bandpass', 1400, 1.2); chain(noise('pink', when + .7), bp, g, out);
        g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(.07, when + .05); g.gain.exponentialRampToValueAtTime(.0005, when + .32);
        bp.frequency.setValueAtTime(1600, when); bp.frequency.exponentialRampToValueAtTime(700, when + .3);
        thunk(when + .3, .10, 120); click(when + .3, 900, .5);
      };
      const bell = when => tone(2093, when, { dur: 1.8, gain: .028, bright: .5, pan: .25 });
      /* keystroke events by unit of typing time */
      const EV = new Map(), BELL = new Set(), r = Math.random;
      lines.forEach(l => {
        for (let c = 0; c < l.len; c++) {
          const rel = c, kind = l.kind; let sp = r() < .16 && c > 4 && c < l.len - 1;
          if (kind === 1 && (rel === 2 || rel === 3)) sp = true;
          if (kind === 3 && rel >= l.lab && l.c0 + rel < 8) sp = true;
          EV.set(l.start + c, sp ? 's' : 'k');
        }
        EV.set(l.start + l.len, 'r');
        if (l.len >= 36) BELL.add(l.start + l.len - 6);
      });
      let prev = 0;
      return { out,
        update() {
          const ty = st.typed;
          if (ty < prev || ty - prev > 24) { prev = ty; return; }
          const a = Math.floor(prev), z = Math.floor(ty), n0 = now();
          for (let u = a + 1, k = 0; u <= z && k < 6; u++, k++) {
            const when = n0 + .01 + (u - prev) / Math.max(ty - prev, 1e-3) * .03 + R() * .006, e = EV.get(u);
            if (e === 'k' || e === 's') key(when, e === 's'); else if (e === 'r') ret(when);
            if (BELL.has(u)) bell(when + .02);
          }
          prev = ty;
        },
        beat(b, p) {
          const n0 = now(); const g = amp(0), bp = filt('bandpass', 3200, .8); chain(noise('white', n0 + .5), bp, g, out);
          g.gain.setValueAtTime(0, n0); g.gain.linearRampToValueAtTime(.025, n0 + .03); g.gain.exponentialRampToValueAtTime(.0005, n0 + .35);
          if (b < p) tone(220, n0, { gain: .04 });
        } };
    },
  };
});

/* ════════════════════════ memo-blocks ════════════════════════ */
define('memo-blocks', (scene, L) => {
  const { F, V3 } = L;
  /* [cx, cz, hx, hy, hz]: the four teams of the example, then the blocks that rise on beat 3 */
  const B = [[-2.2, .9, .6, .95, .55], [-.2, 2.2, .75, .62, .5], [2.0, 1.9, .5, 1.15, .6], [3.6, .2, .9, .45, .65],
    [-4.6, 1.2, .6, .8, .55], [1.0, 4.6, .55, .95, .5], [4.6, 3.6, .7, .55, .55], [-2.0, 4.8, .5, .7, .5]];
  const HUB = [.6, -1.2];
  /* every port is on the face toward the viewer, where the request arrives */
  const ports = B.map(([cx, cz, hx, hy, hz]) => { const p = [cx, .17, cz - hz]; return { p, n: [0, 0, -1], f: [cx, 0, cz - hz - .3] }; });
  /* back-door threads between the first four blocks, sagging, attached anywhere but the ports */
  const R = rng(11), TH = [];
  const pairs = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3], [0, 1], [2, 3], [3, 0], [1, 2], [0, 3], [1, 2], [0, 2], [3, 1], [0, 1], [2, 1], [3, 2], [0, 2], [1, 3], [0, 3]];
  const surf = (i, j, y) => {
    const [cx, cz, hx, , hz] = B[i], [jx, jz] = B[j];
    let dx = jx - cx, dz = jz - cz; const l = Math.hypot(dx, dz); dx /= l; dz /= l;
    const s = Math.min(hx / Math.max(Math.abs(dx), 1e-3), hz / Math.max(Math.abs(dz), 1e-3));
    const j2 = (R() - .5) * 1.1;
    let x = cx + dx * s + -dz * j2 * hx, z = cz + dz * s + dx * j2 * hz;
    x = Math.max(cx - hx, Math.min(cx + hx, x)); z = Math.max(cz - hz, Math.min(cz + hz, z));
    return [x + dx * .01, y, z + dz * .01];
  };
  pairs.forEach(([i, j]) => {
    const a = surf(i, j, .3 + R() * (2 * B[i][3] - .4)), b = surf(j, i, .3 + R() * (2 * B[j][3] - .4));
    const len = Math.hypot(b[0] - a[0], b[2] - a[2]), sag = (.12 + R() * .35) * len * .25;
    const pt = s => { const y = a[1] + (b[1] - a[1]) * s - sag * 4 * s * (1 - s); return [a[0] + (b[0] - a[0]) * s, y, a[2] + (b[2] - a[2]) * s]; };
    TH.push([pt(0), pt(1 / 3), pt(2 / 3), pt(1), R()]);
  });
  const NS = 8; /* spokes: four on beat 2, eight on beat 3 */
  const pulse = (t, b) => { const n = b >= 2.9 ? 8 : 4, tau = Math.max(0, t - .5) * .55; return [Math.floor(tau) % n, tau % 1, n]; };
  const src = L.COMMON + L.LAND_A + `
#define NB ${B.length}
#define NT ${TH.length}
const vec3 BC[NB]=vec3[NB](${B.map(b => `vec3(${F(b[0])},${F(b[3])},${F(b[1])})`).join(',')});
const vec3 BH[NB]=vec3[NB](${B.map(b => `vec3(${F(b[2])},${F(b[3])},${F(b[4])})`).join(',')});
const vec3 PP[NB]=vec3[NB](${ports.map(p => V3(p.p)).join(',')});
const vec3 PN[NB]=vec3[NB](${ports.map(p => V3(p.n)).join(',')});
const vec2 PF[NB]=vec2[NB](${ports.map(p => `vec2(${F(p.f[0])},${F(p.f[2])})`).join(',')});
const vec3 TA[NT*4]=vec3[NT*4](${TH.map(t => t.slice(0, 4).map(V3).join(',')).join(',')});
${arrF('TD', TH.map(t => t[4] * .35), F)}
const vec2 HUB=vec2(${F(HUB[0])},${F(HUB[1])});
const vec3 LD=normalize(vec3(.42,.62,.66));
float rise(int i){ return i<4?1.:sat(bt(3.)*1.9-float(i-4)*.28); }
float sdB(vec3 p, int i){ float r=rise(i); vec3 c=BC[i]; c.y-= (1.-r)*(2.*BH[i].y+.06);
  vec3 q=abs(p-c)-(BH[i]-.035); return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-.035; }
float map(vec3 p, out int id){ float d=1e5; id=-1; for(int i=0;i<NB;i++){ float di=sdB(p,i); if(di<d){ d=di; id=i; } } return d; }
float mapS(vec3 p){ float d=1e5; for(int i=0;i<NB;i++) d=min(d,sdB(p,i)); return d; }
vec3 nrm(vec3 p){ vec2 e=vec2(.002,0.); return normalize(vec3(mapS(p+e.xyy)-mapS(p-e.xyy),mapS(p+e.yxy)-mapS(p-e.yxy),mapS(p+e.yyx)-mapS(p-e.yyx))); }
float shadow(vec3 ro, vec3 L){ float res=1., t=.03; for(int i=0;i<28;i++){ float h=mapS(ro+L*t); res=min(res,10.*h/t); t+=clamp(h,.03,.5); if(res<.003||t>9.) break; } return sat(res); }
float occl(vec3 p, vec3 n){ float o=0., w=1.; for(int i=1;i<=4;i++){ float h=.07*float(i)*float(i); o+=(h-mapS(p+n*h))*w; w*=.6; } return sat(1.-o*1.1); }
vec3 raySeg(vec3 ro, vec3 rd, vec3 a, vec3 b){
  vec3 ba=b-a, w0=ro-a; float rb=dot(rd,ba), bb=dot(ba,ba), d1=dot(rd,w0), e1=dot(ba,w0), den=bb-rb*rb;
  float s=den>1e-6?sat((e1-rb*d1)/den):0.; vec3 sp=a+ba*s; float t=dot(sp-ro,rd);
  return vec3(length(ro+rd*t-sp),t,s); }
/* the spoke from the hub to port i, on the floor */
float spokeD(vec2 p, int i, out float s){ vec2 a=HUB, b=PF[i]; vec2 pa=p-a, ba=b-a; s=sat(dot(pa,ba)/dot(ba,ba)); return length(pa-ba*s); }
void main(){
  vec3 ro=uRo, rd=camRay(gl_FragCoord.xy);
  float sres=max(uRes.x*.75,min(uRes.y,uRes.x*1.05)); float pxa=2./(sres*uFocal);
  float on2=bt(2.), on3=bt(3.);
  int spk=int(uK.x+.5); float ph=uK.y; float nsp=uK.z;
  float tf=rd.y<0.?-ro.y/rd.y:1e5;
  float t=ro.y>2.5?(ro.y-2.5)/max(-rd.y,1e-3):0.; int id=-1; bool hitB=false;
  for(int i=0;i<90;i++){ if(t>tf) break; vec3 p=ro+rd*t; float d=map(p,id); if(d<.0008*t){ hitB=true; break; } t+=d; }
  float th=hitB?t:tf;
  vec3 col; vec3 p=ro+rd*th;
  vec3 skyC=vec3(.020,.019,.018);
  if(!hitB&&tf>60.){ col=skyC*(1.+.4*rd.y); th=60.; }
  else{
    vec3 n=hitB?nrm(p):vec3(0.,1.,0.);
    float sh=shadow(p+n*.01,LD), ao=occl(p,n);
    float dif=max(dot(n,LD),0.), amb=.55+.45*n.y;
    vec3 alb;
    if(hitB){
      alb=vec3(.040,.038,.035)*(.85+.25*vnoise(p.xz*7.+p.y*5.)+.1*vnoise(p.yy*60.));
      /* the face's port: a recessed square, dark until it is lit */
      vec3 pp=PP[id]; pp.y-=(1.-rise(id))*(2.*BH[id].y+.06);
      vec3 dpv=p-pp; float onFace=step(.9,dot(n,PN[id]));
      vec2 fq=vec2(dot(dpv,vec3(PN[id].z,0.,-PN[id].x)),dpv.y);
      float sq=max(abs(fq.x),abs(fq.y));
      float fwq=t*pxa;
      float inside=onFace*smoothstep(.105+fwq,.105-fwq,sq);
      float rim=onFace*smoothstep(fwq*1.5,0.,abs(sq-.112))*.7;
      alb=mix(alb,vec3(.004),inside);
      col=alb*(vec3(.9,.88,.84)*dif*sh*2.6+vec3(.045,.044,.042)*amb*ao);
      col+=vec3(.10,.095,.09)*rim*(.3+.7*dif);
      float lit=(id<4?on2:rise(id)*on3);
      float flash=float(spk==id)*exp(-pow((ph-.5)/.07,2.));
      col+=COPPER*inside*lit*(2.4+5.*flash)*(.75+.25*smoothstep(.105,0.,sq));
      /* a little Copper from the ports on nearby faces */
      for(int i=0;i<NB;i++){ float li=i<4?on2:rise(i)*on3; if(li<.01) continue; vec3 lp=PP[i]+PN[i]*.08; vec3 dl=lp-p; float dd=dot(dl,dl); col+=COPPER*li*.10*max(dot(n,normalize(dl)),0.)/(1.+dd*14.); }
      col+=vec3(.06,.058,.055)*pow(max(dot(n,normalize(LD-rd)),0.),24.)*sh*.6;
    } else {
      float mott=.8+.35*fbm3o(p.xz*.6)+.12*vnoise(p.xz*14.);
      alb=vec3(.022,.021,.020)*mott;
      col=alb*(vec3(.9,.88,.84)*dif*sh*2.2+vec3(.045,.044,.042)*ao);
      float fwp=th*pxa;
      /* spokes and the pulse */
      float cu=0., glow=0.;
      for(int i=0;i<NB;i++){
        float li=i<4?on2:rise(i)*on3; if(li<.01) continue;
        float s; float d=spokeD(p.xz,i,s);
        float grow=i<4?sat(on2*1.4-float(i)*.1):rise(i);
        float vis=step(s,grow+1e-3);
        float w=.012;
        cu=max(cu,li*vis*sat((w+fwp*.5-d)/fwp)*min(1.,w/fwp*1.6));
        glow+=li*vis*exp(-d/.06)*.10;
        vec3 lp=PP[i]+PN[i]*.06; vec3 dl=lp-p; col+=COPPER*li*.35/(1.+dot(dl,dl)*22.);
      }
      if(on2>.01){
        float s0; float pos=1.-abs(2.*ph-1.);
        vec2 a=HUB, b=PF[min(spk,NB-1)];
        float dp=length(p.xz-mix(a,b,pos));
        glow+=on2*(exp(-dp*dp/.004)*2.2+exp(-dp/.18)*.25);
      }
      float hd=max(abs(p.x-HUB.x),abs(p.z-HUB.y));
      cu=max(cu,on2*smoothstep(.075+fwp,.075-fwp,hd));
      col=mix(col,COPPER*1.6,cu);
      col+=COPPER*glow;
    }
  }
  /* haze toward the back of the room */
  col=mix(col,skyC,1.-exp(-max(th-6.,0.)*.045));
  /* the back-door threads, strung between the blocks */
  float vis1=bt(1.), burn=bt(2.);
  if(vis1>.01&&burn<.999){
    for(int k=0;k<NT;k++){
      float d0=TD[k];
      float grow=sat((vis1-d0*.5)/.6), front=sat((burn-d0)/.55);
      for(int j=0;j<3;j++){
        float sw=.035*sin(uTime*.7+float(k)*1.7);
        vec3 a=TA[k*4+j], b=TA[k*4+j+1]; a.y-=sw*(j==0?0.:(j==1?.9:.9)); b.y-=sw*(j==2?0.:.9);
        vec3 r=raySeg(ro,rd,a,b);
        float sg=(float(j)+r.z)/3.;
        if(r.y<0.||r.y>th+.01||sg>grow||sg<front) continue;
        float w=.0065, pw=r.y*pxa*.7, we=max(w,pw);
        float cov=smoothstep(we,we*.2,r.x)*(w/we);
        vec3 tc=vec3(.34,.32,.30)*(.55+.45*sat(dot(normalize(b-a),LD)*.5+.5));
        col=mix(col,tc,cov*.9);
        float ember=exp(-pow((sg-front)/.02,2.))*step(.001,front)*step(front,.999);
        col+=COPPER*ember*cov*6.;
      }
    }
  }
  fragColor=vec4(enc(tonemap(col*1.3)),1.);
}`;
  const blockTop = i => { const b = B[i]; return [b[0], 2 * b[3] + .12, b[1]]; };
  return {
    kind: '3d', grain: .045, vig: .4,
    wref: k => { if (k === 'hub') return [HUB[0], 0, HUB[1]]; const m = /^b(\d)$/.exec(k); return m ? blockTop(+m[1]) : null; },
    cam: (t, b, m) => {
      const dr = Math.min(t, 90) * .006, pull = L.smooth(2, 3, b) * .9;
      if (L.portrait()) { const tall = Math.max(0, innerHeight / innerWidth - 1.62); return { ro: [-2.2 + m[0] * .3 - pull * .4, 7.4 + pull * 1.3, -6.4 + dr - pull * 1.3], ta: [.5, -3.3 - tall * 7, 1.6 + dr * .5 + pull * .6], f: 1.75 }; }
      return { ro: [-5.2 + m[0] * .5 - pull * .5, 5.0 + m[1] * .2 + pull * 1.0, -7.6 + dr - pull * 1.4], ta: [-2.1 + m[0] * .1, .2, 2.0 + dr * .5 + pull * .7], f: 1.85 };
    },
    uni: (t, b) => { const [k, ph, n] = pulse(t, b); return [k, ph, n, 0]; },
    src,
    trim: 1.9,
    bed(kit, S) {
      const { ctx, amp, filt, chain, src: noise, osc, lfo, tone, now, R, fire, swell, thump, drone } = kit;
      const out = amp(0);
      drone(out, [50, 100, 150], [.6, .35, .12], { level: .03, cutoff: 260 });
      const fan = amp(.05), fbp = filt('bandpass', 520, .7); chain(noise('pink'), filt('highpass', 160), fbp, fan, out); lfo(.07, .008, fan.gain);
      chain(noise('white'), filt('bandpass', 5200, 2), amp(.0025), out);
      const relay = (when, hi) => { const s = ctx.createBufferSource(); s.buffer = kit.noise.click; s.playbackRate.value = hi ? 1.3 : .9; chain(s, filt('bandpass', hi ? 3400 : 1800, 2.5), amp(hi ? .55 : .4), out); s.start(when);
        const o = ctx.createOscillator(), a = amp(0); o.frequency.value = hi ? 880 : 587.33; chain(o, a, out); a.gain.setValueAtTime(0, when); a.gain.linearRampToValueAtTime(.012, when + .004); a.gain.exponentialRampToValueAtTime(.0001, when + .25); o.start(when); o.stop(when + .3); };
      const f = fire(out, { rate: 30, gain: .14, pan: .1 });
      let last = null;
      return { out,
        update(t, b, bi) {
          f.tick();
          if (b < 1.9) { last = null; return; }
          const [k, ph] = pulse(t, b), half = ph >= .5 ? 1 : 0, key = k * 2 + half;
          if (last !== null && key !== last) relay(now() + .01, half === 1);
          last = key;
        },
        beat(b, p) {
          const n0 = now();
          if (b === 1 && p === 0) { for (let i = 0; i < 6; i++) relay(n0 + .1 + i * .13 + R() * .05, false); }
          else if (b === 2 && p === 1) { f.set(1); setTimeout(() => f.set(0), 1300); thump(n0 + .2, { f0: 70, f1: 44, dur: 1.2, gain: .12 }); }
          else if (b === 3 && p === 2) { swell(out, n0, { gain: .22, cutoff: 120, dur: 3 }); thump(n0 + .3, { f0: 48, f1: 30, dur: 2.4, gain: .18 }); [196, 293.66].forEach((fr, i) => tone(fr, n0 + .6 + i * .12, { gain: .04, dur: 3.5 })); }
          else tone(220, n0, { gain: .04 });
        } };
    },
  };
});

/* ════════════════════════ memo-field ════════════════════════ */
const rectField = (W, H) => W < H ? { x0: W * .05, y0: H * .40, x1: W * .95, y1: H - 92 } : { x0: W * .43, y0: H * .14, x1: W * .95, y1: Math.min(H * .86, H - 90) };
define('memo-field', (scene, L) => {
  const WAVE = .55;
  const src = L.COMMON + L.DIAG + `
const vec2 QA=vec2(.25,.5), QB=vec2(.75,.5);
void main(){
  vec2 P=gl_FragCoord.xy; float sc=uRes.y/1080.;
  vec2 uv=P/uRes;
  vec3 col=CANVAS*(1.+.35*fbm3o(uv*vec2(uRes.x/uRes.y,1.)*2.+uTime*.01));
  vec2 R0=uRect.xy*uRes, R1=uRect.zw*uRes, RC=(R0+R1)*.5, RH=(R1-R0)*.5;
  vec2 ed=(P-RC)/(RH*vec2(1.12,1.18));
  float er=length(ed)+.10*(fbm3o(P/(140.*sc)+3.)-.5);
  float mask=smoothstep(1.02,.72,er);
  vec2 A=Q2P(QA), B=Q2P(QB);
  float al=bt(1.), fl=bt(2.);
  float sp=max(13.*sc,4.);
  vec2 cell=floor(P/sp);
  float ink=0., hi=0.;
  float AB=length(B-A);
  if(mask>.001){
    for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
      vec2 id=cell+vec2(float(i),float(j));
      float h=hash12(id), h2=hash12(id+17.31);
      vec2 c=(id+.5+(vec2(h,h2)-.5)*.75)*sp;
      vec2 da=c-A, db=c-B; float ra=max(dot(da,da),1.), rb=max(dot(db,db),1.);
      vec2 E=da/ra-db/rb; float thE=atan(E.y,E.x);
      /* factions: each neighbourhood agrees with itself and argues with the next */
      float th0=6.2832*1.7*fbm3o(c/(300.*sc)+vec2(uTime*.01,0.))+(h-.5)*1.3+.35*sin(uTime*.6+h*40.)*(1.-al);
      float rr=min(sqrt(ra),sqrt(rb))/AB;
      float a=sat(al*2.2-rr*1.3);
      float dth=mod(thE-th0+3.1416,6.2832)-3.1416;
      float th=th0+dth*a;
      vec2 d=vec2(cos(th),sin(th));
      float hl=sp*(.30+.10*h2);
      vec2 pa=P-(c-d*hl), ba=d*2.*hl; float s=sat(dot(pa,ba)/dot(ba,ba));
      float dd=length(pa-ba*s);
      float m=stroke(dd,(.55+1.25*s)*sc+.3);
      float psi=atan(da.y,da.x)-atan(db.y,db.x);
      float band=.62+.38*pow(.5+.5*cos(psi*7.),2.);
      float phi=.5*log(ra/rb);
      float wave=pow(.5+.5*cos(6.2832*(phi*.9-uTime*${L.F(WAVE)})),14.)*smoothstep(14.*sc,48.*sc,min(sqrt(ra),sqrt(rb)));
      float br=mix(.40+.42*h,(.38+.3*h)*band+.12,a);
      ink=max(ink,m*br);
      hi=max(hi,m*wave*fl*a);
    }
  }
  col=mix(col,MUTED,ink*mask*.95);
  col=mix(col,IVORY,hi*mask*.6);
  /* the two poles: the system and its incentives */
  float on=bt(1.);
  for(int k=0;k<2;k++){ vec2 c=k==0?A:B;
    float r=length(P-c);
    float ring=stroke(abs(r-(10.+60.*fract(uTime*.35+float(k)*.5))*sc),1.2*sc)*(1.-fract(uTime*.35+float(k)*.5))*.5;
    col=mix(col,COPPER,sat(square(P,c,7.*sc)+ring*fl)*on);
    col+=COPPER*.05*exp(-r/(50.*sc))*on;
  }
  fragColor=vec4(enc(col),1.);
}`;
  return {
    kind: '2d', rect: rectField, grain: .035, vig: .15,
    src,
    trim: 1.45,
    bed(kit, S) {
      const { ctx, amp, filt, chain, src: noise, osc, lfo, tone, now, R, thump } = kit;
      const out = amp(0);
      chain(noise('brown'), filt('lowpass', 200, .5), amp(.13), out);
      /* a crowd murmur: several voices of filtered noise with a syllabic flutter */
      const crowd = amp(.5); crowd.connect(out); const voices = [];
      [[380, 3.1], [620, 4.3], [900, 5.2], [1350, 3.7], [520, 6.1], [760, 2.6]].forEach(([f, rate], i) => {
        const g = amp(.0), bp = filt('bandpass', f, 3.5); chain(noise(i % 2 ? 'pink' : 'white'), bp, g, kit.pan((i / 5) * 1.2 - .6), crowd);
        voices.push({ g, rate, ph: R() * 10, f, bp });
      });
      const pulseG = amp(0); pulseG.connect(out);
      const beatPulse = (when, lvl) => { const o = ctx.createOscillator(), a = amp(0); o.frequency.setValueAtTime(82, when); o.frequency.exponentialRampToValueAtTime(52, when + .35); chain(o, a, pulseG); a.gain.setValueAtTime(0, when); a.gain.linearRampToValueAtTime(.32 * lvl, when + .02); a.gain.exponentialRampToValueAtTime(.0001, when + .6); o.start(when); o.stop(when + .7);
        const o2 = ctx.createOscillator(), a2 = amp(0); o2.frequency.value = 196; chain(o2, a2, pulseG); a2.gain.setValueAtTime(0, when); a2.gain.linearRampToValueAtTime(.025 * lvl, when + .01); a2.gain.exponentialRampToValueAtTime(.0001, when + 1.2); o2.start(when); o2.stop(when + 1.3); };
      let lastWave = null;
      return { out,
        update(t, b) {
          const al = kit.bt(b, 1), fl = kit.bt(b, 2), n0 = now();
          voices.forEach(v => { const lvl = (1 - .85 * al) * .10 * (.35 + .65 * Math.max(0, Math.sin(t * v.rate + v.ph) * .6 + Math.sin(t * v.rate * 1.7 + v.ph * 2) * .4 + .3)); v.g.gain.setTargetAtTime(lvl, n0, .05); });
          pulseG.gain.setTargetAtTime(al * (.35 + .65 * fl), n0, .3);
          const w = Math.floor(t * WAVE);
          if (lastWave !== null && w !== lastWave && al > .05) beatPulse(n0 + .02, .6 + .4 * fl);
          lastWave = w;
        },
        beat(b, p) { const n0 = now(); if (b === 1 && p === 0) { tone(146.83, n0, { gain: .05, dur: 4 }); tone(220, n0 + .15, { gain: .04, dur: 4 }); } else if (b === 2 && p === 1) tone(293.66, n0, { gain: .045, dur: 4 }); else tone(196, n0, { gain: .04 }); } };
    },
  };
});

/* ════════════════════════ memo-lessons ════════════════════════ */
/* three figure plates side by side; each plate is about 1.45 times as tall as it is wide.
   On portrait screens the plates sit just under the copy, with their labels beneath. */
const rectLessons = id => (W, H) => {
  if (W < H) {
    const x0 = W * .05, x1 = W * .95, ph = (x1 - x0) * .2933 * 1.45;
    const cp = document.querySelector(`.slide[data-scene="${id}"] .copy`);
    const top = cp ? cp.getBoundingClientRect().bottom + 46 : H * .42;
    const y1 = Math.min(H - 108, top + ph);
    return { x0, y0: Math.min(top, y1 - 90), x1, y1 };
  }
  const x0 = W * .43, x1 = W * .95, pw = (x1 - x0) * .2933, h = Math.min(pw * 1.45, H * .66), yc = H * .53;
  return { x0, y0: yc - h / 2, x1, y1: yc + h / 2 };
};
define('memo-lessons', (scene, L) => {
  const src = L.COMMON + L.DIAG + `
float sc;
const float PST[8]=float[8](0.,2.,3.,7.,9.,12.,13.,14.);
float ln(vec2 P, vec2 a, vec2 b, float w){ return stroke(sdSeg(P,a,b),w); }
vec2 iso(vec3 p){ return vec2((p.x-p.z)*.866,p.y-(p.x+p.z)*.5); }
float cr(vec2 a, vec2 b, vec2 p){ vec2 e=b-a, w=p-a; return e.x*w.y-e.y*w.x; }
bool inQuad(vec2 p, vec2 a, vec2 b, vec2 c, vec2 d){ float s0=cr(a,b,p), s1=cr(b,c,p), s2=cr(c,d,p), s3=cr(d,a,p); return (s0>=0.&&s1>=0.&&s2>=0.&&s3>=0.)||(s0<=0.&&s1<=0.&&s2<=0.&&s3<=0.); }
/* plate 1: the memo, its typed points; point 6 in Copper */
vec3 plateMemo(vec3 col, vec2 P, vec2 o, float s, float rev, float cu){
  vec2 q=(P-o)/s; float a=-.05; q=vec2(cos(a)*q.x-sin(a)*q.y,sin(a)*q.x+cos(a)*q.y);
  vec2 lo=vec2(.20,.12), hi2=vec2(.80,.90);
  float wpx=1.3*sc/s;
  float inPg=step(lo.x,q.x)*step(q.x,hi2.x)*step(lo.y,q.y)*step(q.y,hi2.y);
  col=mix(col,CANVAS*1.5,inPg*rev);
  vec2 bd=abs(q-(lo+hi2)*.5)-(hi2-lo)*.5; float edge=abs(max(bd.x,bd.y));
  col=mix(col,IVORY*.75,stroke(edge*s,1.3*sc)*rev);
  float lh=.036; float y=(hi2.y-.08-q.y)/lh; float row=floor(y);
  if(y>=0.&&row<18.){
    float fy=fract(y);
    float x0=lo.x+.07, len=0., first=0., cuRow=0.;
    if(row<2.){ len=.16+.12*hash11(row*3.7); }
    else if(row<3.){ len=.46; }
    else if(row>3.5){
      float r=row-4.;
      for(int i=0;i<7;i++){ if(r>=PST[i]&&r<PST[i+1]){ first=r==PST[i]?1.:0.; len=(r==PST[i+1]-1.&&PST[i+1]-PST[i]>1.)?.22+.12*hash11(row):.44; cuRow=i==5?1.:0.; } }
    }
    float xs=first>.5?x0+.04:x0+(row>3.5?.04:0.);
    float xx=q.x;
    float wd=row==2.?1.:step(.16,fract((xx-xs)*29.+hash11(row)*3.));
    float on=step(xs,xx)*step(xx,xs+len)*wd*step(.001,len);
    float num=first*step(x0,xx)*step(xx,x0+.018);
    float ink=(on+num)*smoothstep(.5,.15,abs(fy-.5)*(lh*s)/(1.1*sc));
    col=mix(col,mix(MUTED,COPPER,cuRow*cu),ink*rev*inPg);
  }
  return col; }
/* plate 2: a small field of marks between two poles */
vec3 plateField(vec3 col, vec2 P, vec2 o, float s, float rev, float cu, float pw, float ph){
  vec2 A=o+vec2(.30*pw,.5*ph), B=o+vec2(.70*pw,.5*ph);
  float spc=max(10.*sc,3.); vec2 cell=floor((P-o)/spc); float ink=0.;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
    vec2 id=cell+vec2(float(i),float(j)); float h=hash12(id+3.1), h2=hash12(id+9.7);
    vec2 c=o+(id+.5+(vec2(h,h2)-.5)*.6)*spc;
    vec2 da=c-A, db=c-B; float ra=max(dot(da,da),1.), rb=max(dot(db,db),1.);
    vec2 d=normalize(da/ra-db/rb+1e-6); float hl=spc*.32;
    float inside=step(o.x+spc*.5,c.x)*step(c.x,o.x+pw-spc*.5)*step(o.y+spc*.5,c.y)*step(c.y,o.y+ph-spc*.5);
    float psi=atan(da.y,da.x)-atan(db.y,db.x);
    ink=max(ink,stroke(sdSeg(P,c-d*hl,c+d*hl),1.1*sc)*inside*(.45+.45*pow(.5+.5*cos(psi*6.),2.)));
  }
  col=mix(col,MUTED,ink*rev);
  col=mix(col,mix(IVORY*.8,COPPER,cu),(square(P,A,5.*sc)+square(P,B,5.*sc))*rev);
  return col; }
/* plate 3: blocks with one port each, joined by spokes from a hub */
vec3 box3(vec3 col, vec2 P, vec2 o, float s, vec3 b0, vec3 b1, vec2 port, float rev, float cu){
  vec2 v0=o+iso(vec3(b0.x,b1.y,b0.z))*s, v1=o+iso(vec3(b1.x,b1.y,b0.z))*s, v2=o+iso(vec3(b1.x,b0.y,b0.z))*s,
       v3=o+iso(vec3(b1.x,b0.y,b1.z))*s, v4=o+iso(vec3(b0.x,b0.y,b1.z))*s, v5=o+iso(vec3(b0.x,b1.y,b1.z))*s, vt=o+iso(vec3(b1.x,b1.y,b1.z))*s;
  bool inside=inQuad(P,v0,v1,vt,v5)||inQuad(P,v1,v2,v3,vt)||inQuad(P,vt,v3,v4,v5);
  if(inside){ float top=inQuad(P,v0,v1,vt,v5)?1.:0.; float right=(top<.5&&P.x>vt.x)?1.:0.;
    col=mix(col,CANVAS*mix(mix(1.4,2.0,right),2.8,top),rev); }
  float w=1.25*sc, e=0.;
  e=max(e,ln(P,v0,v1,w)); e=max(e,ln(P,v1,vt,w)); e=max(e,ln(P,vt,v5,w)); e=max(e,ln(P,v5,v0,w));
  e=max(e,ln(P,v1,v2,w)); e=max(e,ln(P,vt,v3,w)); e=max(e,ln(P,v5,v4,w)); e=max(e,ln(P,v2,v3,w)); e=max(e,ln(P,v3,v4,w));
  col=mix(col,IVORY*.72,e*rev);
  vec2 pp=o+port*s;
  col=mix(col,mix(LINE2*1.6,COPPER,cu),square(P,pp,3.2*sc)*rev);
  return col; }
vec3 plateBlocks(vec3 col, vec2 P, vec2 o, float pw, float ph, float rev, float cu){
  float s=pw*.205; vec2 org=o+vec2(.47*pw,.55*ph);
  vec3 hub=vec3(.95,0.,.95);
  vec3 B0a=vec3(-1.2,0.,-.5), B0b=vec3(-.5,1.1,.2);
  vec3 B1a=vec3(-.2,0.,-1.3), B1b=vec3(.6,.7,-.6);
  vec3 B2a=vec3(1.05,0.,-.6), B2b=vec3(1.6,1.3,.05);
  vec3 B3a=vec3(-.75,0.,.95), B3b=vec3(.1,.45,1.6);
  vec2 hp=org+iso(hub)*s;
  vec2 p0=iso(vec3(-.5,.12,-.15)), p1=iso(vec3(.2,.12,-.6)), p2=iso(vec3(1.32,.12,.05)), p3=iso(vec3(.1,.12,1.28));
  float sp=0.; float w=1.3*sc;
  sp=max(sp,ln(P,hp,org+iso(vec3(-.5,0.,-.15))*s,w)); sp=max(sp,ln(P,hp,org+iso(vec3(.2,0.,-.6))*s,w));
  sp=max(sp,ln(P,hp,org+iso(vec3(1.32,0.,.05))*s,w)); sp=max(sp,ln(P,hp,org+iso(vec3(.1,0.,1.28))*s,w));
  col=mix(col,mix(LINE2*1.4,COPPER,cu),sp*rev*.9);
  col=box3(col,P,org,s,B1a,B1b,p1,rev,cu);
  col=box3(col,P,org,s,B0a,B0b,p0,rev,cu);
  col=box3(col,P,org,s,B2a,B2b,p2,rev,cu);
  col=box3(col,P,org,s,B3a,B3b,p3,rev,cu);
  col=mix(col,mix(IVORY*.7,COPPER,cu),square(P,hp,4.*sc)*rev);
  return col; }
float frameL(vec2 P, vec2 a, vec2 b, float w, float dash){
  vec2 c=(a+b)*.5, h=(b-a)*.5; vec2 d=abs(P-c)-h; float e=abs(max(d.x,d.y));
  float s=P.x+P.y; float dm=dash>.5?dashm(s,6.*sc,6.*sc):1.;
  return stroke(e,w)*dm*step(max(d.x,d.y),w); }
void main(){
  vec2 P=gl_FragCoord.xy; sc=uRes.y/1080.;
  vec2 uv=P/uRes;
  vec3 col=CANVAS*(1.+.3*fbm3o(uv*vec2(uRes.x/uRes.y,1.)*2.+uTime*.01));
  vec2 R0=uRect.xy*uRes, R1=uRect.zw*uRes; float w=R1.x-R0.x, h=R1.y-R0.y;
  float gap=w*.06, pw=(w-2.*gap)/3., ph=min(h,pw*1.45);
  float y0=R0.y;
  float merge=bt(4.);
  for(int k=0;k<3;k++){
    vec2 o=vec2(R0.x+float(k)*(pw+gap),y0);
    float rev=bt(float(k+1));
    float cu=bt(float(k+1))-bt(float(k+2));
    float wipe=smoothstep(o.x-4.,o.x+4.,P.x-(rev*1.25-.1)*pw)*0.;
    float rv=rev*smoothstep(0.,6.*sc,(o.x+rev*1.3*pw)-P.x);
    if(k==0) col=plateMemo(col,P,o,pw,rv,cu);
    if(k==1) col=plateField(col,P,o,pw,rv,cu,pw,ph);
    if(k==2) col=plateBlocks(col,P,o,pw,ph,rv,cu);
    float fr=frameL(P,o,o+vec2(pw,ph),1.1*sc,1.-rev);
    col=mix(col,mix(LINE2,LINE2*1.25,rev),fr*(1.-merge*.7));
  }
  float dpr=uRes.y/max(uK.x,1.);
  float pad=gap*.42, padB=max(pad,(uRes.x<uRes.y?36.:46.)*dpr);
  float big=frameL(P,vec2(R0.x-pad,y0-padB),vec2(R1.x+pad,y0+ph+pad),1.5*sc,0.);
  col=mix(col,COPPER,big*merge);
  fragColor=vec4(enc(col),1.);
}`;
  return {
    kind: '2d', rect: rectLessons(scene.id), grain: .035, vig: .15,
    uni: (t, b, m, W, H) => [H, 0, 0, 0],
    src,
    trim: 1.8,
    bed(kit, S) {
      const { ctx, amp, filt, chain, src: noise, osc, lfo, tone, now, R, drone } = kit;
      const out = amp(0);
      chain(noise('brown'), filt('lowpass', 220, .5), amp(.09), out);
      drone(out, [73.42, 110], [.5, .25], { level: .025, cutoff: 260 });
      const pen = amp(0), pbp = filt('bandpass', 3800, 1.4); chain(noise('white'), pbp, pen, out);
      let drawUntil = 0;
      return { out,
        update(t) { const n0 = now(); const on = n0 < drawUntil; pen.gain.setTargetAtTime(on ? .012 + .02 * Math.max(0, Math.sin(t * 23) * Math.sin(t * 7.3)) : 0, n0, .02); pbp.frequency.setTargetAtTime(3200 + 1400 * Math.sin(t * 5.1), n0, .05); },
        beat(b, p) { const n0 = now();
          if (b > p && b >= 1 && b <= 3) { drawUntil = n0 + 1.6; tone([293.66, 329.63, 392][b - 1], n0 + .1, { gain: .05, dur: 3 }); }
          else if (b === 4 && p === 3) [146.83, 220, 293.66].forEach((f, i) => tone(f, n0 + i * .1, { gain: .05, dur: 4.5 }));
          else tone(220, n0, { gain: .04 }); } };
    },
  };
});

/* ════════════════════════ memo-trail ════════════════════════ */
define('memo-trail', (scene, L) => {
  const { F } = L;
  const Px = z => 1.5 * Math.sin(z * .19 + .4) + .8 * Math.sin(z * .43 + 1.9) + .3 * Math.sin(z * 1.03 + .3);
  /* new trails: [start x, start z, junction z, meander, delay] */
  const TR = [[7.5, 4, 9, .5, 0], [9.5, 13, 18, .7, .12], [-5.5, 30, 33, .6, .3], [8.5, 24, 28, .5, .22], [3.5, -2, 2.5, .45, .06], [-3.5, 17, 15, .5, .38]];
  const trib = TR.map(([sx, sz, jz, m, d]) => [sx, sz, Px(jz), jz, m, d]);
  const src = L.COMMON + L.LAND_A + `
#define STEPS 170
const float STEPK=.42; const float TMAX=70.;
${L.AIR({ ldir: [-.62, .34, .55], gdir: [-.2, .07, 1], sun: [.70, .67, .63], skya: [.032, .031, .030], skyH: [.050, .048, .046], skyZ: [.006, .0058, .0056], glow: [.10, .095, .09], haze: [.040, .038, .036], hazeSun: [.07, .066, .062], dens: .026, fall: .16, sheet: 7, sheetY: 3.2 })}
#define NTR ${trib.length}
const vec4 TS[NTR]=vec4[NTR](${trib.map(t => `vec4(${F(t[0])},${F(t[1])},${F(t[2])},${F(t[3])})`).join(',')});
${arrF('TM', trib.map(t => t[4]), F)}
${arrF('TDL', trib.map(t => t[5]), F)}
float Px(float z){ return 1.5*sin(z*.19+.4)+.8*sin(z*.43+1.9)+.3*sin(z*1.03+.3); }
float dPx(float z){ return 1.5*.19*cos(z*.19+.4)+.8*.43*cos(z*.43+1.9)+.3*1.03*cos(z*1.03+.3); }
float trailD(vec2 p){ float dx=dPx(p.y); return abs(p.x-Px(p.y))/sqrt(1.+dx*dx); }
float tH(vec2 p, int oct){
  float d=trailD(p);
  float m=fbm3o(p*.06+vec2(3.1,1.7));
  float h=.3+4.2*m*m+(ridged(p*.16+vec2(1.3,7.1),oct)-.35)*(1.5+2.0*m);
  float v=exp(-d*d/5.5);
  h=mix(h,.18+.22*h,v*.88);
  return h; }
float tM(vec2 p){ return tH(p,5); }
float tD(vec2 p){ return tH(p,8); }
float pSDF(vec3 p){ return 1e5; }
` + L.LAND_B + `
/* distance to new trail k, and how far along it (0 at its start) */
float tribD(vec2 p, int k, out float u){
  vec2 S=TS[k].xy, J=TS[k].zw; vec2 dv=J-S; float len=length(dv); vec2 dir=dv/len, nr=vec2(-dir.y,dir.x);
  float a=dot(p-S,dir); u=sat(a/len);
  float off=TM[k]*sin(3.1416*u)*sin(u*7.3+float(k)*1.9)*len*.12;
  float lat=dot(p-S,nr)-off; float ov=a-u*len;
  return sqrt(lat*lat+ov*ov); }
void main(){
  vec3 ro=uRo, rd=camRay(gl_FragCoord.xy);
  float isP; float t=march(ro,rd,TMAX,isP);
  float sres=max(uRes.x*.75,min(uRes.y,uRes.x*1.05)); float pxa=2./(sres*uFocal);
  vec3 col; float gl=0.;
  if(t>TMAX){ col=sky(rd); t=TMAX*1.4; }
  else{
    vec3 p=ro+rd*t; vec3 n=tNormal(p.xz,t);
    float sh=softShadow(p+n*.03,LDIR);
    col=rockShade(p,n,sh,2.6);
    float fw=t*pxa;
    /* the trail: drawn in from the near end as the scene opens */
    float reach=mix(-6.,60.,smoothstep(.2,3.6,uTime));
    float d=trailD(p.xz);
    float w=max(.022,fw*.8);
    float core=exp(-d*d/(w*w))*min(1.,.022/(fw*.8)+.55);
    float vis=smoothstep(reach,reach-1.5,p.z);
    /* the core is laid on in Copper after tone mapping, so it keeps its hue; only a little light spills */
    gl=core*vis*.92;
    col+=COPPER*(exp(-d/.22)*.06+exp(-d/1.)*.016)*vis;
    /* new trails, starting elsewhere and making for it */
    float nb=bt(1.);
    if(nb>.001){
      for(int k=0;k<NTR;k++){
        float u; float dk=tribD(p.xz,k,u);
        float pr=sat((nb-TDL[k])/.6);
        float on=step(u,pr)*step(.001,pr);
        float tip=exp(-pow((u-pr)/.03,2.))*step(pr,.999);
        float ck=exp(-dk*dk/(w*w*.7))*min(1.,.024/(fw*.8)+.5);
        gl=max(gl,ck*on*(.6+.35*tip));
        col+=COPPER*exp(-dk/.22)*.025*on;
      }
    }
  }
  col=atmos(col,ro,rd,t);
  vec3 c=tonemap(col*1.3);
  c=mix(c,COPPER*1.12,sat(gl)*exp(-t*.02));
  fragColor=vec4(enc(c),1.);
}`;
  return {
    kind: '3d', grain: .05, vig: .42,
    cam: (t, b, m) => {
      const z = -3.5 + Math.min(t, 90) * .05 + b * .6;
      if (L.portrait()) return { ro: [Px(z) - 1.2 + m[0] * .3, 9.5 + m[1] * .2 + b * .6, z - 6.5], ta: [Px(z + 9) + .3, -2.5, z + 6.5], f: 1.6 };
      return { ro: [Px(z) - 2.4 + m[0] * .5, 7.6 + m[1] * .25 + b * .5, z - 5.8], ta: [Px(z + 10) - 2.6 + m[0] * .15, .2, z + 10.5], f: 1.65 };
    },
    src,
    trim: 1,
    bed(kit, S) {
      const { amp, filt, chain, src: noise, tone, now, wind, drone, fire } = kit;
      const out = amp(0);
      wind(out, { level: .4, base: 360, gust: .55, whistle: .015 });
      drone(out, [55, 82.41, 110], [.5, .25, .12], { level: .03, cutoff: 240 });
      const f = fire(out, { rate: 6, gain: .08, pan: .15 }); f.set(.35);
      return { out,
        update(t, b) { f.set(.35 + .4 * kit.bt(b, 1)); f.tick(); },
        beat(b, p) { const n0 = now(); if (b === 1 && p === 0) [146.83, 220, 293.66, 369.99].forEach((fr, i) => tone(fr, n0 + .2 + i * .22, { gain: .045, dur: 5, pan: (i - 1.5) * .25 })); else tone(196, n0, { gain: .04 }); } };
    },
  };
});
})();

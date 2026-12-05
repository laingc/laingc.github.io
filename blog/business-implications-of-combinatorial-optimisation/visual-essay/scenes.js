/* Scene types for "The business implications of combinatorial optimisation by deep learning".
   Each artefact comes from the essay: a planner's map table where a travelling salesman's tour untangles
   itself, a workshop wall of specialised tools (the "big bag of tricks"), the wheel pack of a combination
   lock (the three Bitter Lesson Conditions), the floor plan of a business with technology stuck in the
   corner, and a boardroom table with one seat waiting. Registered with VisualEssay.define before start(). */
(() => {
'use strict';
const VE = window.VisualEssay;

/* ───────── shared GLSL helpers ───────── */
const H = `
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,s,-s,c); }
float sdBox2(vec2 p, vec2 b){ vec2 d=abs(p)-b; return length(max(d,0.))+min(max(d.x,d.y),0.); }
float sdSeg2(vec2 p, vec2 a, vec2 b){ vec2 pa=p-a, ba=b-a; float h=sat(dot(pa,ba)/max(dot(ba,ba),1e-8)); return length(pa-ba*h); }
float sdRBox(vec3 p, vec3 b, float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float stroke(float d, float w){ return sat(w*.5-d+.5); }
float pixAng(){ float s=max(uRes.x*.75,min(uRes.y,uRes.x*1.05)); return 2./(s*uFocal); }
`;

/* a seeded random source, so every visitor sees the same cities and the same tangle */
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* ───────── the travelling salesman: cities, a tangled tour, its 2-opt untangling, and vehicle routes out of a depot ───────── */
const TSP = (() => {
  const N = 14, R = mulberry(1), D = [0.15, 0.1], pts = [];
  while (pts.length < N) {
    let best = null, bd = -1;
    for (let k = 0; k < 40; k++) {
      const c = [(R() * 2 - 1) * 2.75, (R() * 2 - 1) * 1.6];
      let d = Math.hypot(c[0] - D[0], c[1] - D[1]) * 1.3;
      for (const p of pts) d = Math.min(d, Math.hypot(c[0] - p[0], c[1] - p[1]));
      if (d > bd) { bd = d; best = c; }
    }
    pts.push(best);
  }
  const dist = (a, b) => { const P = a === N ? D : pts[a], Q = b === N ? D : pts[b]; return Math.hypot(P[0] - Q[0], P[1] - Q[1]); };
  /* a deliberately tangled first tour: sweep across, zig-zagging between the far ends */
  const ord = pts.map((p, i) => i).sort((a, b) => pts[a][0] - pts[b][0]);
  let t = []; for (let i = 0; i < N / 2; i++) t.push(ord[i], ord[N - 1 - i]);
  const tours = [t.slice()], moves = [];
  for (;;) {
    let bg = 1e-9, bm = null;
    for (let i = 0; i < N - 1; i++) for (let j = i + 2; j < N; j++) {
      if (i === 0 && j === N - 1) continue;
      const g = dist(t[i], t[i + 1]) + dist(t[j], t[(j + 1) % N]) - dist(t[i], t[j]) - dist(t[i + 1], t[(j + 1) % N]);
      if (g > bg) { bg = g; bm = [i, j]; }
    }
    if (!bm) break;
    const [i, j] = bm; t = t.slice(0, i + 1).concat(t.slice(i + 1, j + 1).reverse(), t.slice(j + 1));
    moves.push(bm); tours.push(t.slice());
  }
  /* three vans out of the depot: sweep the cities by angle, then tidy each route with 2-opt */
  const ang = i => Math.atan2(pts[i][1] - D[1], pts[i][0] - D[0]);
  const byA = pts.map((p, i) => i).sort((a, b) => ang(a) - ang(b));
  const off = 2, rot = byA.slice(off).concat(byA.slice(0, off));
  const sizes = [5, 5, 4], routes = []; let k = 0;
  for (const s of sizes) { let r = [N, ...rot.slice(k, k + s)]; k += s;
    for (let imp = true; imp;) { imp = false; const n = r.length;
      for (let i = 0; i < n - 1; i++) for (let j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue;
        if (dist(r[i], r[i + 1]) + dist(r[j], r[(j + 1) % n]) > dist(r[i], r[j]) + dist(r[i + 1], r[(j + 1) % n]) + 1e-9) { r = r.slice(0, i + 1).concat(r.slice(i + 1, j + 1).reverse(), r.slice(j + 1)); imp = true; } } }
    routes.push(r); }
  const vEdges = []; routes.forEach(r => r.forEach((c, i) => vEdges.push([c, r[(i + 1) % r.length], i, r.length])));
  return { N, pts, D, tours, moves, vEdges };
})();

/* ───────── 1. the planner's map table: pins, a thread, and the tour solving itself ───────── */
VE.define('co-pins', (s, L) => {
  const { N, pts, D, tours, moves, vEdges } = TSP, K = moves.length, F = L.F;
  const T0 = 1.2, MOVE = .46;                      /* the untangling starts at 1.2 s, one 2-opt move every .46 s */
  const portrait = L.portrait;
  const camAt = (t, b, m) => {
    const p = portrait(), w = L.bt(b, 2), dr = Math.min(t, 90) * .012;
    const ro = p ? L.mixv([0, 5.7, -3.9], [-.5, 12.5, -8.5], w) : L.mixv([-2.4, 5.4, -7.6], [-4.2, 12.5, -13.0], w);
    const ta = p ? L.mixv([0, 0, -2.5], [-.3, 0, -4.4], w) : L.mixv([-2.0, 0, .3], [-3.0, 0, -1.2], w);
    return { ro: [ro[0] + m[0] * .5 + dr, ro[1] + m[1] * .25, ro[2]], ta: [ta[0] + m[0] * .15 + dr, ta[1], ta[2]], f: p ? 1.62 : 1.85 };
  };
  const allP = pts.concat([D]);
  return { kind: '3d', grain: .045, vig: .42, K, T0, MOVE,
    cam: camAt,
    wref: k => k === 'depot' ? [D[0], .2, D[1]] : null,
    src: L.COMMON + L.LAND_A + H + `
#define NC ${N}
#define NK ${K}
#define NV ${vEdges.length}
const vec2 C[${N + 1}]=vec2[${N + 1}](${allP.map(L.V2).join(',')});
const int TS[${(K + 1) * N}]=int[${(K + 1) * N}](${tours.flat().join(',')});
const ivec2 MV[${K}]=ivec2[${K}](${moves.map(m => `ivec2(${m[0]},${m[1]})`).join(',')});
const vec4 VEd[${vEdges.length}]=vec4[${vEdges.length}](${vEdges.map(e => `vec4(${e.map(F).join(',')})`).join(',')});
const vec3 LD=normalize(vec3(-.52,.62,.50));
const float PH=.25, PR=.011, HR=.052, TH=.075, RT=.0075;
const vec2 CELL=vec2(8.2,6.2);
float iSph(vec3 ro, vec3 rd, vec3 c, float r){ vec3 oc=ro-c; float b=dot(oc,rd), h=b*b-dot(oc,oc)+r*r; return h<0.?1e5:-b-sqrt(h); }
float iCyl(vec3 ro, vec3 rd, vec2 c, float r, float h){ vec2 o=ro.xz-c, d=rd.xz; float a=dot(d,d), b=dot(o,d), q=dot(o,o)-r*r, k=b*b-a*q;
  if(k<0.||a<1e-8) return 1e5; float t=(-b-sqrt(k))/a; float y=ro.y+rd.y*t; return (y>0.&&y<h&&t>0.)?t:1e5; }
float iBox(vec3 ro, vec3 rd, vec3 c, vec3 b, out vec3 n){ vec3 m=1./rd, o=ro-c, k=abs(m)*b, t1=-m*o-k, t2=-m*o+k;
  float tn=max(max(t1.x,t1.y),t1.z), tf=min(min(t2.x,t2.y),t2.z); if(tn>tf||tf<0.) return 1e5;
  n=-sign(rd)*step(t1.yzx,t1.xyz)*step(t1.zxy,t1.xyz); return tn; }
/* closest approach of a ray and a segment: (distance, ray t) */
vec2 raySeg(vec3 ro, vec3 rd, vec3 a, vec3 b){ vec3 ba=b-a, oa=ro-a; float bb=dot(ba,ba), rb=dot(rd,ba), orr=dot(oa,rd), ob=dot(oa,ba);
  float s=sat((ob-orr*rb)/max(bb-rb*rb,1e-7)); float t=max(s*rb-orr,0.); return vec2(length(oa+rd*t-ba*s),t); }
float progT(){ return clamp((uTime-${F(T0)})/${F(MOVE)},0.,float(NK)); }
/* edge e of the tour at progress pr; the two edges a 2-opt move swaps slide across the pins */
void tourEdge(int e, float pr, out vec2 A, out vec2 B){
  int k=min(int(floor(pr)),NK); float s=smoothstep(0.,1.,pr-float(k)); int o=k*NC;
  int a=TS[o+e], b=TS[o+(e+1)%NC]; A=C[a]; B=C[b];
  if(k<NK){ ivec2 m=MV[k];
    if(e==m.x) B=mix(C[TS[o+m.x+1]],C[TS[o+m.y]],s);
    if(e==m.y) A=mix(C[TS[o+m.y]],C[TS[o+m.x+1]],s); }
}
float coast(vec2 p){ return fbm3o(p*.23+vec2(3.1,1.7))-.5+.11*p.x-.06*p.y; }
void main(){
  vec3 ro=uRo, rd=camRay(gl_FragCoord.xy);
  float pa=pixAng();
  float b2=bt(2.), b1=bt(1.);
  vec3 col=vec3(0.);
  float tg=rd.y<-1e-4?-ro.y/rd.y:1e5;
  vec3 g=ro+rd*min(tg,200.);
  /* which map sheet: the lit one at the centre, its neighbours (each its own tangled problem) appear as we pull back */
  vec2 ci=floor((g.xz+CELL*.5)/CELL); vec2 cc=ci*CELL;
  bool home=ci.x==0.&&ci.y==0.;
  float hc1=hash12(ci+7.3), hc2=hash12(ci+1.9);
  vec2 mir=vec2(mod(ci.x,2.)>.5?-1.:1., mod(ci.y,2.)>.5?-1.:1.);
  float ca=home?0.:(hc1-.5)*.5; cc+=home?vec2(0.):(vec2(hc2,hc1)-.5)*vec2(.9,.6);
  mat2 RL=rot(ca);
  vec2 rxz=(RL*(ro.xz-cc))*mir, dxz=(RL*rd.xz)*mir, lxz=(RL*LD.xz)*mir;
  vec3 lro=vec3(rxz.x,ro.y,rxz.y), lrd=vec3(dxz.x,rd.y,dxz.y), Ll=vec3(lxz.x,LD.y,lxz.y);
  vec2 q=(RL*(g.xz-cc))*mir;
  bool empty=!home&&hc2<.18;
  /* lamp pool over each sheet */
  float pool=exp(-dot(q*vec2(.27,.38),q*vec2(.27,.38)))*(home?1.:(.22+.3*hc1)*b2)+.03*(home?1.:.2+.8*b2);
  /* ground: map sheet on a dark table */
  float sheet=empty?0.:step(abs(q.x),3.25)*step(abs(q.y),2.05);
  vec3 alb;
  float dir=sat(LD.y);
  if(sheet>.5){
    float fib=vnoise(q*60.)*.5+vnoise(q*9.)*.5;
    alb=vec3(.19,.183,.172)*(.9+.12*fib);
    float c=coast(q+ci*3.7); float fw=max(fwidth(c),1e-4);
    float sea=smoothstep(.0,-.02,c);
    float hat=stroke(abs(fract(q.y*26.)-.5)/max(fwidth(q.y*26.),1e-4),1.)*sea*smoothstep(-.32,-.02,c);
    alb*=1.-.22*stroke(abs(c)/fw,1.3)-.10*hat-.04*sea;
    vec2 gr=abs(fract(q*1.25)-.5)/max(fwidth(q*1.25),vec2(1e-4)); alb*=1.-.07*stroke(min(gr.x,gr.y),1.);
    float ed=min(3.25-abs(q.x),2.05-abs(q.y)); alb*=1.-.25*smoothstep(.05,0.,ed);
  } else {
    float grain=fbm3o(vec2(q.x*.6,q.y*9.)+ci*5.)*.6+vnoise(q*vec2(2.,30.))*.4;
    alb=vec3(.020,.019,.018)*(.75+.5*grain);
    vec2 sq=q-Ll.xz*.02/Ll.y; float sd=sdBox2(sq-vec2(.04,-.04),vec2(3.25,2.05));
    alb*=1.-.55*smoothstep(.12,0.,sd)*step(0.,sd)*(empty?0.:1.);
  }
  /* shadows on the ground from pins and thread */
  float sh=1.;
  vec2 so=-Ll.xz/Ll.y;
  float gfp=min(tg,200.)*pa;
  /* objects: pins (shaft + head), the depot block, the thread */
  float tS=tg; vec3 sc=vec3(0.); float hitObj=0.;
  float pr=progT();
  for(int i=0;i<NC;i++){
    if(empty) break;
    vec2 c=C[i];
    /* shadow of the pin */
    vec2 sp=c+so*PH; float hs=sdSeg2(q,c,sp); float u=sat(dot(q-c,sp-c)/dot(sp-c,sp-c));
    sh*=1.-.6*smoothstep(PR+.004+u*.03,PR*.2,hs)*step(.001,u);
    sh*=1.-.65*smoothstep(HR+.03,HR*.4,length(q-sp));
    sh*=1.-.35*smoothstep(.06,0.,length(q-c));
    vec3 hc=vec3(c.x,PH,c.y);
    float th=iSph(lro,lrd,hc,HR);
    if(th<tS){ tS=th; vec3 p=lro+lrd*th; vec3 n=normalize(p-hc);
      float dif=sat(dot(n,Ll)); float sp2=pow(sat(dot(reflect(lrd,n),Ll)),40.);
      sc=vec3(.62,.6,.56)*(dif*1.25+.14+.18*n.y)+vec3(1.)*sp2*.9; hitObj=1.; }
    float tc=iCyl(lro,lrd,c,PR,PH);
    if(tc<tS){ tS=tc; vec3 p=lro+lrd*tc; vec3 n=normalize(vec3(p.x-c.x,0.,p.z-c.y));
      float dif=sat(dot(n,Ll)); float sp2=pow(sat(dot(reflect(lrd,n),Ll)),24.);
      sc=vec3(.18,.18,.18)*(dif+.2)+vec3(.9)*sp2; hitObj=1.; }
  }
  /* the depot: a small block, the vans' home */
  { vec3 dn; vec3 dc=vec3(C[NC].x,.075,C[NC].y); vec3 db=vec3(.085,.075,.085);
    vec2 sp=C[NC]+so*.15; float ds=sdBox2(q-mix(C[NC],sp,.5),vec2(.09)+abs(sp-C[NC])*.5);
    sh*=1.-.6*smoothstep(.04,-.02,ds)*(home?b1:0.);
    if(home&&b1>.01){ float td=iBox(lro,lrd,dc-vec3(0.,(1.-b1)*.16,0.),db,dn);
      if(td<tS){ tS=td; float dif=sat(dot(dn,Ll)); sc=vec3(.30,.29,.27)*(dif*1.3+.15+.12*dn.y); hitObj=1.; } } }
  /* the thread: in the home sheet it is the live tour, or the vans' routes; elsewhere, an untouched tangle */
  float cop=home?smoothstep(float(NK)-1.6,float(NK),pr):0.;
  vec3 thr=vec3(0.); float thA=0.;
  float tourA=home?1.-b1:1.;
  float tsh=1.;
  for(int e=0;e<NC;e++){
    if(empty) break;
    vec2 A,B; tourEdge(e,home?pr:floor(hc1*4.),A,B);
    vec2 sA=A+so*TH, sB=B+so*TH; float ds=sdSeg2(q,sA,sB);
    tsh=min(tsh,1.-.5*tourA*smoothstep(max(RT+.012,gfp*1.2),RT*.3,ds)*min(1.,(RT+.012)/max(gfp*1.2,1e-4)));
    vec2 h=raySeg(lro,lrd,vec3(A.x,TH,A.y),vec3(B.x,TH,B.y));
    float fp=h.y*pa; float w=max(RT,fp*.55);
    float cv=smoothstep(w+fp*.5,w-fp*.5,h.x)*min(1.,RT/w*1.6)*step(h.y,tS)*tourA;
    vec3 tc=mix(vec3(.05,.048,.045),COPPER*.62,cop)*(.75+.5*dir)+COPPER*cop*.06;
    thr=mix(thr,tc,cv); thA=max(thA,cv);
  }
  if(home&&b1>.001){
    for(int e=0;e<NV;e++){
      vec4 E=VEd[e]; vec2 A=C[int(E.x)], B=C[int(E.y)];
      float f=sat(b1*E.w-E.z); if(f<=0.) continue; B=mix(A,B,f);
      vec2 sA=A+so*TH, sB=B+so*TH; float ds=sdSeg2(q,sA,sB);
      tsh=min(tsh,1.-.5*smoothstep(max(RT+.012,gfp*1.2),RT*.3,ds)*min(1.,(RT+.012)/max(gfp*1.2,1e-4)));
      vec2 h=raySeg(lro,lrd,vec3(A.x,TH,A.y),vec3(B.x,TH,B.y));
      float fp=h.y*pa; float w=max(RT,fp*.55);
      float cv=smoothstep(w+fp*.5,w-fp*.5,h.x)*min(1.,RT/w*1.6)*step(h.y,tS);
      thr=mix(thr,COPPER*.62*(.75+.5*dir)+COPPER*.06,cv); thA=max(thA,cv);
    }
  }
  sh*=tsh;
  if(tg>1e4){ col=vec3(.004); }
  else {
    float dif=dir*sh;
    col=alb*(vec3(1.,.97,.92)*dif*2.3*pool+vec3(.05)*(.4+pool));
    if(hitObj>.5) col=sc*(pool*1.6+.05);
    col=mix(col,thr*(pool*1.5+.08),thA);
  }
  /* indoor air: darken with distance */
  float tt=min(tS,60.);
  col=mix(col,vec3(.006,.0058,.0055),1.-exp(-tt*.02));
  fragColor=vec4(enc(tonemap(col*1.25)),1.);
}`,
    bed(A, S) {
      const out = A.amp(0);
      const room = A.amp(.16); A.chain(A.src('brown'), A.filt('lowpass', 190, .5), room, out);
      const air = A.amp(.018); A.chain(A.src('pink'), A.filt('bandpass', 1400, .6), air, out); A.lfo(.07, .008, air.gain);
      A.drone(out, [73.42, 110], [.5, .22], { level: .022, cutoff: 260 });
      const notes = [293.66, 329.63, 392, 440, 493.88, 587.33, 659.25];
      let done = 0, solved = false;
      return { out,
        update(t, b, bi) {
          const k = Math.floor(Math.max(0, (t - S.T0) / S.MOVE));
          while (done < Math.min(k, S.K)) {
            const w = A.now() + .02;
            A.knock(w, { f: 900 + 120 * (done % 4), gain: .022, pan: -.3 + .06 * done });
            A.crackle(w + .2, -.2 + .05 * done, .05, 3200);
            done++;
          }
          if (!solved && done >= S.K && t > S.T0) { solved = true; if (t < S.T0 + S.K * S.MOVE + 2) [293.66, 440, 587.33].forEach((f, i) => A.tone(f, A.now() + .1 + i * .11, { gain: .05, dur: 4, pan: (i - 1) * .3 })); }
        },
        beat(b, prev) {
          const n = A.now();
          if (b === 1 && prev < 1) [0, 1, 2].forEach(i => { A.tone(notes[i * 2], n + .15 + i * .32, { gain: .055, dur: 3, pan: -.4 + i * .4 }); A.knock(n + .1 + i * .32, { f: 1200, gain: .02 }); });
          else if (b === 2 && prev < 2) { A.swell(out, n, { gain: .2, cutoff: 200, dur: 3.5 }); for (let i = 0; i < 14; i++) A.knock(n + .4 + i * .14 + Math.random() * .08, { f: 700 + Math.random() * 900, gain: .012, pan: Math.random() * 1.4 - .7 }); }
          else A.tone(220, n, { gain: .045 });
        } };
    },
    trim: 1.6 };
});

/* ───────── 2. the workshop wall: a big bag of specialised tools, then one general, repeated structure ───────── */
const TOOL2D = `
float sdCap(vec2 p, vec2 a, vec2 b, float r){ return sdSeg2(p,a,b)-r; }
float sdRB2(vec2 p, vec2 b, float r){ return sdBox2(p,b-r)-r; }
float sdTri(vec2 p, vec2 p0, vec2 p1, vec2 p2){
  vec2 e0=p1-p0, e1=p2-p1, e2=p0-p2, v0=p-p0, v1=p-p1, v2=p-p2;
  vec2 pq0=v0-e0*sat(dot(v0,e0)/dot(e0,e0)), pq1=v1-e1*sat(dot(v1,e1)/dot(e1,e1)), pq2=v2-e2*sat(dot(v2,e2)/dot(e2,e2));
  float s=sign(e0.x*e2.y-e0.y*e2.x);
  vec2 d=min(min(vec2(dot(pq0,pq0),s*(v0.x*e0.y-v0.y*e0.x)),vec2(dot(pq1,pq1),s*(v1.x*e1.y-v1.y*e1.x))),vec2(dot(pq2,pq2),s*(v2.x*e2.y-v2.y*e2.x)));
  return -sqrt(d.x)*sign(d.y); }
float tool(int k, vec2 p){
  float d=1e5;
  if(k==0){ d=sdRB2(p-vec2(0.,-.12),vec2(.042,.42),.035); d=min(d,sdRB2(p-vec2(.02,.36),vec2(.19,.06),.02)); d=min(d,sdCap(p,vec2(-.15,.36),vec2(-.27,.29),.028)); }
  else if(k==1){ d=sdRB2(p,vec2(.042,.36),.03); vec2 j=p-vec2(0.,.46); d=min(d,max(length(j)-.12,-sdBox2(j-vec2(0.,.1),vec2(.042,.1)))); d=min(d,abs(length(p-vec2(0.,-.46))-.08)-.03); }
  else if(k==2){ d=sdRB2(p-vec2(0.,-.3),vec2(.062,.2),.05); d=min(d,sdCap(p,vec2(0.,-.1),vec2(0.,.48),.015)); d=min(d,sdBox2(p-vec2(0.,.5),vec2(.028,.016))); }
  else if(k==3){ float y=p.y-.32; float w=mix(.13,.06,sat((p.y+.05)/.75)); d=max(abs(p.x-.02*(p.y))-w,abs(y)-.37); d-=.01*step(0.,p.x)*abs(fract(p.y*28.)-.5); vec2 h=p-vec2(0.,-.2); d=min(d,max(sdRB2(h,vec2(.12,.14),.05),-sdRB2(h-vec2(0.,-.02),vec2(.06,.06),.03))); }
  else if(k==4){ d=sdCap(p,vec2(0.,.1),vec2(-.1,-.5),.032); d=min(d,sdCap(p,vec2(0.,.1),vec2(.1,-.5),.032)); d=min(d,sdCap(p,vec2(0.,.1),vec2(-.03,.46),.028)); d=min(d,sdCap(p,vec2(0.,.1),vec2(.03,.46),.028)); d=min(d,length(p-vec2(0.,.1))-.055); }
  else if(k==5){ vec2 o=p+vec2(.22,.36); d=max(sdTri(o,vec2(0.),vec2(.56,0.),vec2(0.,.74)),-sdTri(o,vec2(.08,.08),vec2(.33,.08),vec2(.08,.43))); }
  else if(k==6){ d=sdCap(p,vec2(0.,.38),vec2(-.17,-.46),.017); d=min(d,sdCap(p,vec2(0.,.38),vec2(.17,-.46),.017)); d=min(d,sdCap(p,vec2(0.,.38),vec2(0.,.55),.028)); d=min(d,length(p-vec2(0.,.38))-.05); d=min(d,max(abs(length(p-vec2(0.,.38))-.45)-.011,abs(p.x)-.14)); }
  else if(k==7){ d=sdRB2(p-vec2(0.,-.28),vec2(.058,.22),.05); d=min(d,sdBox2(p-vec2(0.,-.03),vec2(.044,.03))); d=min(d,sdBox2(p-vec2(0.,.25),vec2(.042-.02*sat((p.y-.3)/.2),.27))); }
  else if(k==8){ vec2 c=p-vec2(-.02,.05); d=max(abs(length(c)-.25)-.05,p.x-.09); d=min(d,sdBox2(p-vec2(.13,.3),vec2(.06,.032))); d=min(d,sdBox2(p-vec2(.13,-.2),vec2(.06,.032))); d=min(d,sdCap(p,vec2(.14,-.2),vec2(.14,-.56),.017)); d=min(d,sdCap(p,vec2(.03,-.56),vec2(.25,-.56),.017)); }
  else if(k==9){ for(int i=0;i<3;i++){ float fi=float(i); float x0=-.18+fi*.17, l=.22+fi*.06, r=.016+fi*.007; d=min(d,sdCap(p,vec2(x0,-.45+fi*.08),vec2(x0,.4),r)); d=min(d,sdCap(p,vec2(x0,.4),vec2(x0+l*.55,.4),r)); } }
  else if(k==10){ d=sdRB2(p-vec2(0.,.14),vec2(.038,.42),.018); d=min(d,sdCap(p,vec2(0.,-.3),vec2(0.,-.38),.012)); d=min(d,sdRB2(p-vec2(0.,-.52),vec2(.05,.15),.04)); }
  else if(k==11){ d=abs(length(p-vec2(-.085,-.36))-.07)-.02; d=min(d,abs(length(p-vec2(.085,-.36))-.07)-.02); d=min(d,sdCap(p,vec2(-.06,-.28),vec2(.045,.46),.026)); d=min(d,sdCap(p,vec2(.06,-.28),vec2(-.045,.46),.026)); }
  else if(k==12){ d=sdRB2(p-vec2(0.,.38),vec2(.17,.11),.04); d=min(d,sdCap(p,vec2(0.,-.55),vec2(0.,.3),.033)); }
  else if(k==13){ d=sdCap(p,vec2(0.,-.5),vec2(0.,-.3),.022); d=min(d,sdCap(p,vec2(0.,-.3),vec2(.22,-.18),.022)); d=min(d,sdCap(p,vec2(.22,-.18),vec2(.22,.12),.022)); d=min(d,sdCap(p,vec2(.22,.12),vec2(0.,.24),.022)); d=min(d,sdCap(p,vec2(0.,.24),vec2(0.,.48),.022));
    d=min(d,length(p-vec2(0.,-.52))-.07); d=min(d,sdRB2(p-vec2(0.,.52),vec2(.04,.07),.02)); d=min(d,sdRB2(p-vec2(.22,-.03),vec2(.045,.12),.03)); }
  else if(k==14){ d=sdTri(p,vec2(0.,.6),vec2(-.16,.06),vec2(.16,.06)); d=min(d,sdCap(p,vec2(0.,.06),vec2(0.,-.12),.02)); d=min(d,sdRB2(p-vec2(0.,-.34),vec2(.05,.2),.04)); }
  else if(k==15){ d=sdRB2(p,vec2(.06,.6),.02); d=max(d,-sdRB2(p,vec2(.025,.07),.02)); d=max(d,-sdRB2(p-vec2(0.,.42),vec2(.025,.05),.02)); }
  else if(k==16){ d=length(p-vec2(0.,.05))-.22; d=min(d,sdBox2(p-vec2(.21,-.12),vec2(.06,.035))); d=max(d,-(length(p-vec2(0.,.05))-.05)); }
  else if(k==17){ d=sdRB2(p,vec2(.1,.34),.06); d=max(d,-sdBox2(p-vec2(0.,.08),vec2(.05,.012))); d=min(d,length(p-vec2(0.,-.22))-.05); }
  return d; }
`;
const toolLayout = (seed, holes) => {
  const R = mulberry(seed), GX = 10, GY = 4, X0 = -3.0, Y0 = -2.6, DX = .9, DY = 1.15, A = [], B = [];
  const types = []; for (let i = 0; i < GX * GY; i++) types.push(i % 18);
  for (let i = types.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [types[i], types[j]] = [types[j], types[i]]; }
  for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) {
    const id = j * GX + i, empty = holes.includes(id) || R() < .1;
    const ang = R() < .72 ? (R() - .5) * .22 : (R() < .5 ? 1 : -1) * (Math.PI / 2 + (R() - .5) * .3);
    const sc = .78 + R() * .2;
    A.push([X0 + (i + .5) * DX + (R() - .5) * .28, Y0 + (j + .5) * DY + (R() - .5) * .3, ang, sc]);
    B.push([empty ? -1 : types[id], .055 + R() * .045, .55 + R() * .5, 0]);
  }
  return { GX, GY, X0, Y0, DX, DY, A, B };
};
VE.define('co-tools', (s, L) => {
  const co = s.mode === 'co', F = L.F, V4 = a => `vec4(${a.map(F).join(',')})`;
  const TOY = [1.62, .86];                      /* the one small module of the frontier scene, in an empty slot */
  const lay = toolLayout(co ? 11 : 4, co ? [25] : []);
  const portrait = L.portrait;
  const cam = (t, b, m) => {
    const p = portrait(), dr = Math.min(t, 90) * .006;
    if (co) return p ? { ro: [2.4 + m[0] * .3, 1.9 + m[1] * .15, -5.2], ta: [1.3 + dr, -.55, 0], f: 1.7 } : { ro: [3.0 + m[0] * .4 - dr, 1.0 + m[1] * .2, -4.4], ta: [1.25 - dr, .45, 0], f: 1.85 };
    return p ? { ro: [-.2 + m[0] * .3, 1.5 + m[1] * .15, -4.6 + b * .2], ta: [.5 + dr, -.75, 0], f: 1.7 } : { ro: [-1.6 + m[0] * .4 + dr, .45 + m[1] * .2, -6.2 - L.bt(b, 1) * .9], ta: [.85 + dr, -.05, 0], f: 1.9 + L.bt(b, 1) * .25 };
  };
  /* on landscape the copy owns the left of the screen: find where its edge (0.45 W) meets the wall, so the shader keeps that part plain */
  const cutX = (t, b, m, W, H) => {
    if (H > W) return -99;
    const c = cam(t, b, m), f = L.norm(L.sub(c.ta, c.ro)), r = L.norm(L.cross([0, 1, 0], f)), u = L.cross(f, r);
    const sc = Math.max(W * .75, Math.min(H, W * 1.05)); let best = -99;
    for (const fy of [.06, .5, .94]) {
      const px = (W * .9 - W) / sc, py = (2 * H * fy - H) / sc;
      const d = L.norm([px * r[0] + py * u[0] + c.f * f[0], px * r[1] + py * u[1] + c.f * f[1], px * r[2] + py * u[2] + c.f * f[2]]);
      if (d[2] > 1e-3) best = Math.max(best, c.ro[0] + d[0] * (-c.ro[2] / d[2]));
    }
    return best;
  };
  return { kind: '3d', grain: .045, vig: .42, co, cam, uni: (t, b, m, W, H) => [portrait() ? 1 : 0, cutX(t, b, m, W, H), 0, 0],
    wref: k => k === 'toy' && co ? [TOY[0] + .1, TOY[1] + .04, -.07] : null,
    src: L.COMMON + L.LAND_A + H + TOOL2D + `
#define CO ${co ? 1 : 0}
const int GX=${lay.GX}, GY=${lay.GY};
const vec2 G0=vec2(${F(lay.X0)},${F(lay.Y0)}), GS=vec2(${F(lay.DX)},${F(lay.DY)});
const vec4 TA[${lay.A.length}]=vec4[${lay.A.length}](${lay.A.map(V4).join(',')});
const vec4 TB[${lay.B.length}]=vec4[${lay.B.length}](${lay.B.map(V4).join(',')});
const vec3 LD=normalize(vec3(${co ? '.62,.5,-.52' : '-.66,.5,-.5'}));
const float HMAX=.125, BEV=.014, MP=.22, MH=.092, MZ=.05;
const float HY[18]=float[18](-.02,-9.,-.1,-.06,-.25,-9.,-9.,-.06,-.5,-9.,-.36,-.26,.25,-9.,-.12,-9.,-9.,-9.);
const vec2 TOY=vec2(${F(TOY[0])},${F(TOY[1])});
float sweep(float x, float b){ return sat((b*15.4-(x+5.))/1.4); }
float mval(float x){
#if CO
  return 0.;
#else
  return sweep(x,bt(1.));
#endif
}
/* the relief: height above the board, with what was hit (0 board, 1 tool, 2 module) and a tone */
float relief(vec2 p, out float mat, out float tone, out float cu){
  mat=0.; tone=0.; cu=0.;
  float h=0.;
  vec2 g=(p-G0)/GS-.5; ivec2 c0=ivec2(floor(g));
  for(int j=0;j<2;j++) for(int i=0;i<2;i++){
    ivec2 c=c0+ivec2(i,j); if(c.x<0||c.y<0||c.x>=GX||c.y>=GY) continue;
    int id=c.y*GX+c.x; vec4 T=TA[id], U=TB[id];
    if(U.x<0.) continue;
    if(T.x-.5<uK.y) continue;
    vec2 q=rot(T.z)*(p-T.xy)/T.w;
    if(dot(q,q)>.52) continue;
    float sink=1.-mval(T.x);
    if(sink<=0.) continue;
    float d=tool(int(U.x),q)*T.w;
    float ht=(U.y+.03)*sink*smoothstep(0.,BEV,-d);
    if(ht>h){ h=ht; mat=1.; tone=U.z*(q.y<HY[int(U.x)]?.42:1.); }
  }
  vec2 mc=floor(p/MP); vec2 l=p-(mc+.5)*MP;
#if CO
  float m=bt(1.)*step(length(mc-floor(TOY/MP)),.1);
#else
  float m=mval((mc.x+.5)*MP)*smoothstep(uK.y-.1,uK.y+1.6,(mc.x+.5)*MP);
#endif
  if(m>0.){
    float d=sdBox2(l,vec2(MH-.02))-.02;
    vec2 sl=l-clamp(floor(l/.054+.5),-1.,1.)*.054; float ds=length(sl)-.0135;
    float hm=MZ*m*smoothstep(0.,BEV,-d)+.012*m*smoothstep(0.,.006,-ds)*step(d,-.01);
    if(hm>h){ h=hm; mat=2.; tone=.9; cu=smoothstep(.019,.013,length(l))*sat(m*1.3); }
  }
  return h; }
float relief(vec2 p){ float a,b,c; return relief(p,a,b,c); }
void main(){
  vec3 ro=uRo, rd=camRay(gl_FragCoord.xy);
  vec3 col;
  float rz=max(rd.z,1e-3), t0=min((-HMAX-ro.z)/rz,200.), t1=min(-ro.z/rz,200.);
  /* march the thin relief slab, then refine */
  float ta=t0, tb=t1; bool hit=false;
  for(int i=1;i<=10;i++){ float t=mix(t0,t1,float(i)/10.); vec3 p=ro+rd*t; if(p.z+relief(p.xy)>=0.){ tb=t; hit=true; break; } ta=t; }
  if(hit) for(int i=0;i<4;i++){ float t=.5*(ta+tb); vec3 p=ro+rd*t; if(p.z+relief(p.xy)>=0.) tb=t; else ta=t; }
  float t=tb; vec3 p=ro+rd*t;
  float mat, tone, cu; float h=relief(p.xy,mat,tone,cu);
  vec2 e=vec2(.0028,0.);
  vec3 n=normalize(vec3(-(relief(p.xy+e)-relief(p.xy-e))/(2.*e.x),-(relief(p.xy+e.yx)-relief(p.xy-e.yx))/(2.*e.x),-1.));
  /* shadow from the relief, toward the work lamp */
  float occ=0.; float smax=(HMAX-h)/(-LD.z);
  for(int k=0;k<6;k++){ float s=smax*(float(k)+.6)/6.; vec2 q=p.xy+LD.xy*s; float dep=h-LD.z*s; occ=max(occ,smoothstep(-.004,.02,relief(q)-dep)*(1.-float(k)*.07)); }
  float sh=1.-.88*occ;
  /* the lamp's pool */
  vec2 pc=p.xy-vec2(${co ? '1.4,.6' : '.6,.2'})-vec2(0.,.9*uK.x);
  float pool=exp(-dot(pc*vec2(.21,.30),pc*vec2(.21,.30)))*1.1+.05;
  float dif=sat(dot(n,LD))*sh;
  vec3 alb; float spec=0.;
  if(mat<.5){
    vec2 hp=mod(p.xy+.0425,.085)-.0425; float dh=length(hp)-.0125;
    float grain=vnoise(p.xy*vec2(40.,8.))*.5+vnoise(p.xy*150.)*.5;
    alb=vec3(.050,.047,.044)*(.85+.3*grain);
    alb*=mix(.12,1.,smoothstep(-.002,.004,dh));
    alb*=1.+.5*smoothstep(.006,0.,abs(dh-.003))*step(0.,hp.x+hp.y);
    float ao=1.-.5*smoothstep(.06,0.,relief(p.xy+vec2(.02,-.02)));
    alb*=ao;
  } else if(mat<1.5){
    float br=vnoise(p.xy*vec2(6.,90.)*mat2(.8,.6,-.6,.8))*.5+.5;
    alb=vec3(.20,.195,.185)*tone*(.85+.25*br);
    spec=.55;
  } else {
    float br=vnoise(p.xy*vec2(5.,70.))*.5+.5;
    alb=vec3(.075,.072,.068)*(.85+.25*br);
    spec=.7;
  }
  vec3 hv=normalize(LD-rd);
  float sp=pow(sat(dot(n,hv)),48.)*spec*sh;
  col=alb*(vec3(1.,.97,.93)*dif*2.5*pool+vec3(.06,.058,.055)*(.5+.5*pool))+vec3(.9,.88,.85)*sp*pool*1.3;
  /* rim catch on bevels */
  col+=alb*.6*pow(1.-abs(n.z),2.)*pool*sh;
  /* Copper: the one general structure lights up; for the frontier, one small module */
#if CO
  float glow=bt(1.);
#else
  float wv=sweep((floor(p.x/MP)+.5)*MP,bt(2.));
  float glow=mval(p.x)*(.1+2.*wv);
#endif
  col+=COPPER*cu*glow*(1.5+.8*sp);
  col+=COPPER*glow*pool*${co ? '.12*exp(-dot(p.xy-TOY,p.xy-TOY)*30.)' : '.035*step(1.5,mat)'};
  float tt=t;
  col=mix(col,vec3(.006,.0058,.0055),1.-exp(-tt*.025));
  col*=1.-uK.x*.55*smoothstep(.84,.58,gl_FragCoord.y/uRes.y);
  if(uK.y>-50.) col*=(.5+.5*smoothstep(.28,.5,gl_FragCoord.x/uRes.x))*(mat>1.5?.25+.75*smoothstep(uK.y,uK.y+1.8,p.x):1.);
  fragColor=vec4(enc(tonemap(col*1.25)),1.);
}`,
    bed(A, S) {
      const out = A.amp(0);
      const room = A.amp(.15); A.chain(A.src('brown'), A.filt('lowpass', 170, .5), room, out);
      const air = A.amp(.015); A.chain(A.src('pink'), A.filt('bandpass', 2200, .7), air, out);
      const pad = A.drone(out, [110, 164.81, 220], [.4, .22, .14], { level: 0, cutoff: 520 });
      let next = A.now() + .8, m = 0;
      const clink = w => { const f = 900 + A.R() * 1800, p = A.R() * 1.2 - .6; A.tone(f, w, { gain: .018, dur: .7, pan: p, bright: 2.2 }); A.tone(f * 1.48, w + .004, { gain: .008, dur: .4, pan: p }); A.crackle(w, p, .05, 4200); };
      const rasp = w => { const p = A.R() * .8 - .4; for (let i = 0; i < 3; i++) { const g = A.amp(0), bp = A.filt('bandpass', 2600 + A.R() * 1200, 1.4); A.chain(A.src('white', w + i * .32 + .4), bp, g, A.pan(p), out); const s0 = w + i * .32; g.gain.setValueAtTime(0, s0); g.gain.linearRampToValueAtTime(.05, s0 + .08); g.gain.linearRampToValueAtTime(0, s0 + .24); } };
      return { out,
        update(t, b) {
          m = S.co ? 0 : A.bt(b, 1);
          pad.gain.setTargetAtTime(.045 * m, A.now(), .5);
          const n = A.now();
          if (n > next) { if (A.R() > m * 1.1) (A.R() < .72 ? clink : rasp)(n + .02); next = n + 1.2 + A.R() * 2.6; }
        },
        beat(b, prev) {
          const n = A.now();
          if (!S.co && b === 1 && prev < 1) { A.swell(out, n, { gain: .14, cutoff: 220, dur: 2.5 }); for (let i = 0; i < 12; i++) A.knock(n + .1 + i * .11, { f: 330, gain: .012, pan: -.6 + i * .1 }); }
          else if (!S.co && b === 2 && prev < 2) [110, 164.81, 220, 329.63].forEach((f, i) => A.tone(f * 2, n + i * .12, { gain: .045, dur: 4.5, pan: (i - 1.5) * .25 }));
          else if (S.co && b === 1 && prev < 1) { A.tone(587.33, n + .1, { gain: .05, dur: 3.5, pan: .3 }); A.knock(n + .05, { f: 1100, gain: .02, pan: .3 }); }
          else A.tone(220, n, { gain: .045 });
        } };
    },
    trim: 1.75 };
});

/* ───────── 3. the wheel pack of a combination lock: three tumblers, one per Bitter Lesson Condition ───────── */
VE.define('co-lock', (s, L) => {
  const TH0 = [2.2, -1.5, .8], KS = [1, -1, 1], TAU = Math.PI * 2;
  const phi = (b, i) => (1 - L.bt(b, i + 1)) * (TH0[i] + TAU * KS[i]);
  const R = 1, Z = [-.5, 0, .5];
  const portrait = L.portrait;
  const LBL = [[R * .9, -.5, Z[0]], [R * 1.0, -.02, Z[1]], [R * .93, .42, Z[2]]];
  return { kind: '3d', grain: .045, vig: .45, phi,
    cam: (t, b, m) => { const p = portrait(), dr = Math.min(t, 90) * .006, o = L.bt(b, 4);
      return p ? { ro: [-2.3 + m[0] * .3 + dr, 2.1 + m[1] * .15, -3.0], ta: [.6, -2.0, .3], f: 1.55 }
        : { ro: [-3.1 + m[0] * .5 + dr, 1.5 + m[1] * .2, -4.1 + o * .3], ta: [-.55 + dr * .5, .35, .2], f: 1.8 }; },
    wref: k => { const m = /^w(\d)$/.exec(k); return m ? LBL[+m[1]] : null; },
    uni: (t, b) => [phi(b, 0), phi(b, 1), phi(b, 2), L.bt(b, 4)],
    src: L.COMMON + L.LAND_A + H + `
const float R=1., TH=.075;
const vec3 LD=normalize(vec3(-.5,.55,-.68));
const vec3 BMIN=vec3(-1.15,-1.1,-.95), BMAX=vec3(2.05,1.8,1.);
float discSDF(vec3 q){
  float r=length(q.xy);
  vec2 w=vec2(r-R+.012,abs(q.z)-TH+.012); float d=length(max(w,0.))+min(max(w.x,w.y),0.)-.012;
  d=max(d,-sdBox2(q.xy-vec2(0.,R),vec2(.1,.16)));
  for(int k=0;k<3;k++){ float a=-1.5708+float(k)*2.0944; d=max(d,-(length(q.xy-.55*vec2(cos(a),sin(a)))-.14)); }
  d=min(d,max(r-.22,abs(q.z)-TH-.05)-.004);
  d=min(d,max(length(q.xy-vec2(-.78,0.))-.04,abs(q.z+TH+.03)-.03));
  return d; }
vec3 discLocal(vec3 p, out int i){ i=int(clamp(floor(p.z/.5+1.5),0.,2.)); float ph=i==0?uK.x:i==1?uK.y:uK.z; vec3 q=p-vec3(0.,0.,-.5+float(i)*.5); q.xy=rot(-ph)*q.xy; return q; }
float mapM(vec3 p, out float mat){
  int i; vec3 q=discLocal(p,i);
  float d=discSDF(q); mat=0.;
  float ds=max(length(p.xy)-.07,abs(p.z-.05)-.95); if(ds<d){ d=ds; mat=2.; }
  float drop=.13*sat(uK.w*2.), slide=-.6*sat(uK.w*2.-1.);
  float dm=sdRBox(p-vec3(0.,R+.05-drop,0.),vec3(.045,.05,.68),.012);
  dm=min(dm,sdRBox(p-vec3(0.,R+.29-drop*.5,.72),vec3(.035,.2,.035),.01));
  dm=min(dm,sdRBox(p-vec3(.7+slide,R+.52,.72),vec3(1.1,.1,.11),.025));
  vec3 kq=p-vec3(1.78,R+.52,.78); dm=min(dm,max(sdRBox(kq,vec3(.2,.22,.2),.02),-sdBox(kq,vec3(.25,.118,.128))));
  if(dm<d){ d=dm; mat=1.; }
  return d; }
float map(vec3 p){ float m; return mapM(p,m); }
vec2 boxHit(vec3 ro, vec3 rd){ vec3 m=1./rd, t1=(BMIN-ro)*m, t2=(BMAX-ro)*m, tn=min(t1,t2), tf=max(t1,t2); return vec2(max(max(tn.x,tn.y),tn.z),min(min(tf.x,tf.y),tf.z)); }
vec3 nrm(vec3 p){ vec2 e=vec2(.0012,-.0012); return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx)); }
float shadow(vec3 ro, vec3 L){ vec3 m=1./L, t1=(BMIN-.6-ro)*m, t2=(BMAX+.6-ro)*m, tn=min(t1,t2), tf=max(t1,t2); vec2 bh=vec2(max(max(tn.x,tn.y),tn.z),min(min(tf.x,tf.y),tf.z));
  if(bh.x>bh.y||bh.y<0.) return 1.; float tmax=min(bh.y,7.); float res=1., t=max(bh.x,.02);
  for(int i=0;i<40;i++){ if(t>tmax) break; float h=map(ro+L*t); res=min(res,10.*h/t); t+=clamp(h,.012,.25); if(res<.004) break; } return sat(res); }
float ao(vec3 p, vec3 n){ float o=0., w=1.; for(int i=1;i<=4;i++){ float h=.03*float(i); o+=(h-map(p+n*h))*w; w*=.6; } return sat(1.-o*3.); }
void main(){
  vec3 ro=uRo, rd=camRay(gl_FragCoord.xy);
  vec3 col;
  vec2 bh=boxHit(ro,rd);
  float t=1e5; bool hit=false;
  if(bh.x<bh.y&&bh.y>0.){
    t=max(bh.x,0.);
    for(int i=0;i<96;i++){ float d=map(ro+rd*t); if(d<.0007*t){ hit=true; break; } t+=d; if(t>bh.y) break; }
  }
  float tb=min((1.-ro.z)/max(rd.z,1e-3),200.);
  vec3 p; vec3 n; float mat=3.;
  if(hit){ p=ro+rd*t; mapM(p,mat); n=nrm(p); }
  else { t=tb; p=ro+rd*t; n=vec3(0.,0.,-1.); }
  vec2 pc=p.xy-vec2(-.2,.4);
  float pool=exp(-dot(pc*vec2(.33,.4),pc*vec2(.33,.4)))*1.1+.05;
  float sh=shadow(p+n*.004,LD);
  float occ=hit?ao(p,n):1.-.5*smoothstep(.35,0.,map(p+vec3(0.,0.,-.02)));
  vec3 alb; float spec=.5, rough=40.;
  float cuA=0.;
  vec3 g0=vec3(bt(1.),bt(2.),bt(3.));
  if(mat<.5){
    int i; vec3 q=discLocal(p,i);
    float r=length(q.xy), a=atan(q.y,q.x);
    alb=vec3(.07,.068,.065)*(.88+.2*vnoise(vec2(r*170.,a*2.)));
    float face=step(TH-.004,abs(q.z));
    float tk=fract(a/6.2831853*100.+.5);
    float tick=smoothstep(.12,.04,abs(tk-.5)*2.-.88)*face*step(.88,r)*step(r,.965);
    alb*=1.-.35*tick;
    float lng=smoothstep(.06,.0,abs(fract(a/6.2831853*10.+.5)-.5))*face*step(.8,r)*step(r,.965); alb*=1.-.45*lng;
    float notch=step(abs(q.x),.105)*step(R-.168,q.y);
    float gi=i==0?g0.x:i==1?g0.y:g0.z;
    cuA=notch*(.35+.65*gi);
    spec=.55; rough=110.;
  } else if(mat<1.5){ alb=vec3(.075,.072,.068)*(.9+.15*vnoise(p.xy*vec2(3.,120.))); spec=.6; rough=36.; }
  else if(mat<2.5){ alb=vec3(.16,.155,.15); spec=1.2; rough=90.; }
  else {
    alb=vec3(.042,.04,.038)*(.85+.25*vnoise(vec2(p.x*3.,p.y*260.)));
    vec2 rv=mod(p.xy+.45,.9)-.45; float rr=length(rv); alb*=1.+.9*smoothstep(.05,.03,rr)*(.5+.5*dot(normalize(rv+1e-4),normalize(-LD.xy)));
    float boss=abs(length(p.xy)-.3); alb*=1.-.4*smoothstep(.012,0.,boss);
    spec=.25; rough=20.;
  }
  vec3 hv=normalize(LD-rd);
  float dif=sat(dot(n,LD))*sh;
  col=alb*(vec3(1.,.97,.93)*dif*2.6*pool+vec3(.055,.053,.05)*(.45+.55*n.y*.5+.5)*occ*(.5+pool));
  col+=vec3(.95,.92,.88)*pow(sat(dot(n,hv)),rough)*spec*sh*pool*1.2;
  col+=alb*.5*pow(1.-sat(dot(n,-rd)),3.)*pool*occ;
  /* Copper: the gates, glowing as each tumbler lines up; on the last beat the fence drops and light runs along them */
  float op=uK.w;
  col=mix(col,COPPER*(.45+.6*dif*pool)+COPPER*cuA*(.6+1.6*op),sat(cuA*1.4));
  for(int i=0;i<3;i++){ vec3 gp=vec3(0.,R-.1,-.5+float(i)*.5); float gi=i==0?g0.x:i==1?g0.y:g0.z; vec3 dl=gp-p;
    col+=COPPER*gi*(.2+.75*op)*sat(dot(n,normalize(dl))*.7+.3)/(1.+dot(dl,dl)*22.)*occ; }
  col=mix(col,vec3(.006,.0058,.0055),1.-exp(-t*.03));
  fragColor=vec4(enc(tonemap(col*1.25)),1.);
}`,
    bed(A, S) {
      const out = A.amp(0);
      const room = A.amp(.14); A.chain(A.src('brown'), A.filt('lowpass', 150, .5), room, out);
      A.drone(out, [55, 82.41], [.5, .2], { level: .03, cutoff: 200 });
      const air = A.amp(.012); A.chain(A.src('pink'), A.filt('bandpass', 1800, .5), air, out);
      const last = [0, 1, 2].map(i => S.phi(0, i)); const step = Math.PI * 2 / 40; let opened = false;
      return { out,
        update(t, b) {
          const n = A.now();
          for (let i = 0; i < 3; i++) {
            const v = S.phi(b, i), c0 = Math.floor(last[i] / step), c1 = Math.floor(v / step);
            const k = Math.min(6, Math.abs(c1 - c0));
            for (let j = 0; j < k; j++) A.crackle(n + .01 + j * .006, -.3 + i * .3, .07, 5200);
            last[i] = v;
          }
          const o = A.bt(b, 4);
          if (!opened && o > .45) { opened = true; A.thump(n, { f0: 70, f1: 42, dur: 1.1, gain: .22 }); A.knock(n, { f: 140, gain: .05 });
            const g = A.amp(0), bp = A.filt('bandpass', 700, 1.2); A.chain(A.src('white', n + 1.4), bp, g, out); bp.frequency.setValueAtTime(500, n + .3); bp.frequency.exponentialRampToValueAtTime(1600, n + 1.1);
            g.gain.setValueAtTime(0, n + .25); g.gain.linearRampToValueAtTime(.05, n + .45); g.gain.linearRampToValueAtTime(0, n + 1.15); }
          if (o < .2) opened = false;
        },
        beat(b, prev) {
          const n = A.now();
          if (b > prev && b >= 1 && b <= 3) { const w = n + 1.45; A.knock(w, { f: 1500, gain: .035, pan: -.3 + (b - 1) * .3 }); A.crackle(w, 0, .12, 2600); A.tone([293.66, 369.99, 440][b - 1], w + .05, { gain: .04, dur: 2.5 }); }
          else if (b === 4 && prev === 3) [146.83, 220, 293.66, 440].forEach((f, i) => A.tone(f, n + .9 + i * .1, { gain: .05, dur: 4.5, pan: (i - 1.5) * .25 }));
          else A.tone(196, n, { gain: .045 });
        } };
    },
    trim: 1.75 };
});

/* ───────── 4. the floor plan of a business: technology bought and stuck in the corner, then running through the core ───────── */
VE.define('co-plan', (s, L) => {
  const F = L.F, V2 = L.V2, AR = 1.25;
  const rect = (W, H) => {
    if (W >= H) { let x0 = W * .45, x1 = W * .95, y0 = H * .13, y1 = Math.min(H * .86, H - 92); const w = x1 - x0, h = y1 - y0;
      if (w / h > AR) x0 = x1 - h * AR; else { const nh = w / AR; y0 += (h - nh) / 2; y1 = y0 + nh; } return { x0, y0, x1, y1 }; }
    /* portrait: a squarer plan, sized to the room left under the copy so the engine never has to squash it */
    const ARP = .95, cp = document.querySelector(`[data-scene="${s.id}"] .copy`), top = cp ? cp.getBoundingClientRect().bottom + 48 : H * .45;
    const y1 = H - 96, ph = Math.max(140, Math.min(W * .92 / ARP, y1 - top)), w = Math.min(W * .92, ph * ARP), x0 = (W - w) / 2; return { x0, y0: y1 - ph, x1: x0 + w, y1 };
  };
  /* the walls: [ax, ay, bx, by, kind] kind 1 = exterior (double line), 0 = partition */
  const DK = [.25, .37, .49, .61, .73, .85], DW = .03, walls = [];
  walls.push([.03, .17, .03, .97, 1], [.03, .97, .97, .97, 1], [.97, .97, .97, .17, 1]);
  let x = .03; for (const d of DK) { walls.push([x, .17, d - DW, .17, 1]); x = d + DW; } walls.push([x, .17, .97, .17, 1]);
  const doors = [[.085, .84], [.205, .84], [.345, .84], [.485, .84]], GW = .035;
  x = .03; for (const [dx] of doors) { walls.push([x, .84, dx, .84, 0]); x = dx + GW; } walls.push([x, .84, .55, .84, 0]);
  for (const vx of [.15, .29, .43, .55]) walls.push([vx, .84, vx, .97, 0]);
  const racks = []; for (let k = 0; k < 9; k++) racks.push(.22 + k * .08);
  const trucks = [0, 1, 3, 4].map(i => DK[i]);
  const picks = [[.26, .62], [.26, .40], [.34, .70], [.42, .52], [.42, .34], [.50, .66], [.58, .45], [.66, .72], [.66, .36], [.74, .58], [.82, .40], [.82, .70]];
  const tangle = [0, 7, 3, 10, 1, 5, 11, 4, 9, 2, 8, 6];
  const path = [[.10, .84], [.10, .80], [.26, .80], [.26, .285], [.34, .285], [.34, .80], [.42, .80], [.42, .285], [.50, .285], [.50, .80], [.58, .80], [.58, .285], [.66, .285], [.66, .80], [.74, .80], [.74, .285], [.82, .285], [.82, .80], [.92, .80], [.92, .235], [.85, .235], [.85, .17]];
  const len = (a, b) => Math.hypot((b[0] - a[0]) * AR, b[1] - a[1]); let tot = 0; const cum = [0];
  for (let i = 1; i < path.length; i++) { tot += len(path[i - 1], path[i]); cum.push(tot); }
  const NP = path.length;
  return { kind: '2d', rect, grain: .03, vig: 0, NP,
    src: L.COMMON + L.DIAG + `
#define NW ${walls.length}
#define NP ${NP}
const vec4 WA[NW]=vec4[NW](${walls.map(w => `vec4(${w.slice(0, 4).map(F).join(',')})`).join(',')});
const float WK[NW]=float[NW](${walls.map(w => F(w[4])).join(',')});
const vec2 DR[4]=vec2[4](${doors.map(V2).join(',')});
const float RX[9]=float[9](${racks.map(F).join(',')});
const float TX[4]=float[4](${trucks.map(F).join(',')});
const vec2 PK[12]=vec2[12](${picks.map(V2).join(',')});
const int TG[12]=int[12](${tangle.join(',')});
const vec2 PT[NP]=vec2[NP](${path.map(V2).join(',')});
const float PC[NP]=float[NP](${cum.map(c => F(c / tot)).join(',')});
float sdBox2(vec2 p, vec2 b){ vec2 d=abs(p)-b; return length(max(d,0.))+min(max(d.x,d.y),0.); }
float boxO(vec2 P, vec2 a, vec2 b){ vec2 A=Q2P(a), B=Q2P(b); return sdBox2(P-(A+B)*.5,abs(B-A)*.5); }
void main(){
  vec2 P=gl_FragCoord.xy; float sc=uRes.y/1080.; vec2 q=P2Q(P);
  vec3 col=CANVAS;
  float rv=smoothstep(q.x-.12,q.x,(uTime-.25)*.62);
  float b1=bt(1.), b2=bt(2.);
  /* drafting paper: a faint grid that fades out at the edges */
  vec2 O=Q2P(vec2(0.)), TR=Q2P(vec2(1.)); float cell=(TR.x-O.x)/40.;
  vec2 gg=abs(fract((P-O)/cell+.5)-.5)*cell; float fade=smoothstep(-.06,.04,q.x)*smoothstep(1.06,.96,q.x)*smoothstep(-.06,.04,q.y)*smoothstep(1.06,.96,q.y);
  col=mix(col,LINE,stroke(min(gg.x,gg.y),1.*sc)*.55*fade*smoothstep(0.,1.2,uTime));
  /* racking: outlines with hatching */
  float rk=0., ht=0.;
  for(int k=0;k<9;k++){ float d=boxO(P,vec2(RX[k]-.016,.30),vec2(RX[k]+.016,.76)); rk=max(rk,stroke(abs(d),1.2*sc)); ht=max(ht,step(d,0.)); }
  float hs=7.*sc; float hatch=stroke(abs(fract((P.x+P.y)/hs)-.5)*hs,1.*sc)*ht;
  col=mix(col,LINE2,hatch*.75*rv); col=mix(col,MUTED,rk*.9*rv);
  /* staging lanes by the docks (dashed) and the yard's trucks */
  float st=boxO(P,vec2(.20,.195),vec2(.90,.255));
  col=mix(col,LINE2,stroke(abs(st),1.1*sc)*dashm(P.x+P.y,6.*sc,5.*sc)*rv);
  for(int k=0;k<4;k++){ float d=boxO(P,vec2(TX[k]-.024,.03),vec2(TX[k]+.024,.155)); float c=boxO(P,vec2(TX[k]-.018,.005),vec2(TX[k]+.018,.028));
    col=mix(col,MUTED,max(stroke(abs(d),1.2*sc),stroke(abs(c),1.1*sc))*.8*rv);
    col=mix(col,LINE2,stroke(abs(P.x-Q2P(vec2(TX[k],0.)).x),1.*sc)*step(d,0.)*dashm(P.y,3.*sc,4.*sc)*.6*rv); }
  /* walls: exterior double line, partitions single */
  float wl=0., wp=0.;
  for(int i=0;i<NW;i++){ float d=sdSeg(P,Q2P(WA[i].xy),Q2P(WA[i].zw));
    if(WK[i]>.5) wl=max(wl,stroke(abs(d-2.6*sc),1.3*sc)); else wp=max(wp,stroke(d,1.2*sc)); }
  col=mix(col,IVORY*.82,wl*rv); col=mix(col,MUTED,wp*rv);
  /* doors: leaf and swing */
  float ds=0.;
  for(int i=0;i<4;i++){ vec2 h=Q2P(DR[i]); float r=Q2P(DR[i]+vec2(${F(GW)},0.)).x-h.x; vec2 v=P-h;
    float arc=stroke(abs(length(v)-r),1.*sc)*step(0.,v.x)*step(0.,v.y); float leaf=stroke(sdSeg(P,h,h+vec2(0.,r)),1.2*sc);
    ds=max(ds,max(arc*dashm(atan(v.y,v.x)*r,3.*sc,3.*sc),leaf)); }
  col=mix(col,MUTED,ds*.8*rv);
  /* the technology room in the corner: two small racks; Copper from the second beat */
  float sv=0.; for(int k=0;k<2;k++){ float d=boxO(P,vec2(.055+float(k)*.05,.895),vec2(.08+float(k)*.05,.945)); sv=max(sv,stroke(abs(d),1.2*sc)); }
  float room=boxO(P,vec2(.03,.84),vec2(.15,.97));
  col=mix(col,mix(MUTED,COPPER,b1),sv*rv);
  col=mix(col,COPPER,stroke(abs(room+4.*sc),1.6*sc)*b1*.95);
  col=mix(col,COPPER,step(room,-4.*sc)*.035*b1);
  /* the core operations: picks joined at first by a tangle of dashed walks, then by one Copper route out of the corner */
  float tg=0.;
  for(int i=0;i<12;i++){ vec2 a=Q2P(PK[TG[i]]), b=Q2P(PK[TG[(i+1)%12]]); tg=max(tg,stroke(sdSeg(P,a,b),1.2*sc)*dashm(dot(P-a,normalize(b-a)),5.*sc,5.*sc)); }
  col=mix(col,LINE2*1.6,tg*(1.-b2)*smoothstep(1.6,2.8,uTime));
  float prog=b2*1.002, cu=0.; vec2 head=vec2(-1e4);
  for(int i=0;i<NP-1;i++){ float f=sat((prog-PC[i])/max(PC[i+1]-PC[i],1e-4)); if(f<=0.) break;
    vec2 a=Q2P(PT[i]), b=mix(a,Q2P(PT[i+1]),f); cu=max(cu,stroke(sdSeg(P,a,b),3.*sc)); head=b; }
  col=mix(col,COPPER,cu);
  col=mix(col,COPPER,square(P,head,5.*sc)*step(.01,b2)*step(b2,.995));
  float pk=0.; for(int i=0;i<12;i++){ vec2 c=Q2P(PK[i]); float s=max(abs(P.x-c.x),abs(P.y-c.y)); pk=max(pk,stroke(abs(s-4.5*sc),1.5*sc)); }
  col=mix(col,IVORY,pk*smoothstep(1.2,2.4,uTime));
  fragColor=vec4(enc(col),1.);
}`,
    bed(A, S) {
      const out = A.amp(0);
      A.drone(out, [61.74, 92.5], [.55, .22], { level: .045, cutoff: 230 });
      A.chain(A.src('pink'), A.filt('highpass', 3000), A.amp(.009), out);
      const sg = A.amp(0), sb = A.filt('bandpass', 4000, .9); A.chain(A.src('white'), sb, sg, out); A.lfo(6, 800, sb.frequency);
      let lastK = 0;
      return { out,
        update(t, b) {
          const p = t > .3 && t < 2.6 ? Math.sin(Math.PI * (t - .3) / 2.3) : 0; sg.gain.setTargetAtTime(p * .06, A.now(), .05);
          const k = Math.floor(A.bt(b, 2) * (S.NP - 1));
          if (k > lastK) { const n = A.now(); for (let j = lastK; j < k && j < lastK + 3; j++) A.knock(n + .01 + (j - lastK) * .03, { f: 520 + j * 22, gain: .016, pan: -.5 + j / S.NP }); }
          lastK = k;
        },
        beat(b, prev) {
          const n = A.now();
          if (b === 1 && prev < 1) { A.tone(220, n, { gain: .06, dur: 3.5, pan: -.5 }); A.tone(329.63, n + .12, { gain: .04, dur: 3.5, pan: -.5 }); }
          else if (b === 2 && prev < 2) [220, 293.66, 369.99, 440, 587.33].forEach((f, i) => A.tone(f, n + .1 + i * .26, { gain: .045, dur: 3.5, pan: -.5 + i * .25 }));
          else A.tone(196, n, { gain: .045 });
        } };
    },
    trim: 1.75 };
});

/* ───────── 5. the boardroom: a long table, and one seat lit in Copper, waiting for the technologist ───────── */
VE.define('co-table', (s, L) => {
  const SEAT = [3.0, -1.12], LAMP = [2.9, 2.86, -1.46];
  const portrait = L.portrait;
  return { kind: '3d', grain: .045, vig: .45,
    cam: (t, b, m) => { const p = portrait(), dr = Math.min(t, 90) * .008;
      return p ? { ro: [-5.0 + m[0] * .3 + dr, 2.7 + m[1] * .12, .6], ta: [3.4 + dr, -2.1, -.8], f: 1.55 }
        : { ro: [-3.6 + m[0] * .5 + dr, 2.05 + m[1] * .2, 1.4], ta: [3.6 + dr, .55, .5], f: 1.6 }; },
    wref: k => k === 'seat' ? [SEAT[0] - .05, 1.3, SEAT[1] - .62] : null,
    src: L.COMMON + L.LAND_A + H + `
const vec3 LD=normalize(vec3(1.,.42,-.12));
const vec3 LP=${L.V3(LAMP)};
const vec3 FMIN=vec3(-3.25,0.,-2.),FMAX=vec3(5.,2.12,2.);
const float WX=6.3, RZ=3.25, CY=3.05;
float chairL(vec3 q){
  float d=sdRBox(q-vec3(0.,.47,0.),vec3(.25,.045,.24),.04);
  vec3 b=q-vec3(0.,.88,.215); b.yz=rot(-.12)*b.yz; d=min(d,sdRBox(b,vec3(.24,.31,.036),.035));
  d=min(d,sdRBox(vec3(abs(q.x)-.27,q.y-.645,q.z-.02),vec3(.026,.018,.17),.014));
  d=min(d,sdRBox(vec3(abs(q.x)-.27,q.y-.56,q.z+.02),vec3(.014,.08,.014),.01));
  d=min(d,sdCyl(q-vec3(0.,.25,0.),.028,.2));
  float an=1.2566, a=atan(q.z,q.x); a=mod(a+an*.5,an)-an*.5; vec2 r=length(q.xz)*vec2(cos(a),sin(a));
  d=min(d,sdBox(vec3(r.x-.15,q.y-.055,r.y),vec3(.15,.016,.018)));
  return d; }
float bt1(){ return bt(1.); }
float mapM(vec3 p, out float mat){
  mat=0.;
  /* the table: a long, dark, polished top on two pedestals */
  float d=sdRBox(p-vec3(.4,.74,0.),vec3(3.45,.035,.8),.03);
  float dp=sdRBox(vec3(abs(p.x-.4)-1.9,p.y-.36,p.z),vec3(.22,.36,.42),.02);
  d=min(d,dp);
  /* chairs along both sides, mirrored; the seat by the head on the right is the one that waits */
  float az=abs(p.z), sd=sign(p.z);
  float fi=clamp(floor((p.x+2.4)/.9+.5),0.,6.);
  vec3 q=vec3(p.x-(-2.4+fi*.9),p.y,az-1.12);
  float dc=(sd<0.&&fi>5.5)?1e5:chairL(q);
  float k=bt1();
  vec3 qs=p-vec3(${L.F(SEAT[0])}-.12*k,0.,${L.F(SEAT[1])}-.34*k); qs.xz=rot(.5*k)*qs.xz; qs.z=-qs.z;
  dc=min(dc,chairL(qs));
  vec3 qh=p-vec3(4.55,0.,0.); qh=vec3(-qh.z,qh.y,qh.x); dc=min(dc,chairL(qh));
  if(dc<d){ d=dc; mat=1.; }
  /* a long pendant over the table, unlit */
  float dl=sdRBox(p-vec3(.4,2.06,0.),vec3(2.9,.022,.07),.015);
  dl=min(dl,max(length(vec2(abs(p.x-.4)-2.4,p.z))-.004,abs(p.y-2.55)-.5));
  if(dl<d){ d=dl; mat=2.; }
  return d; }
float map(vec3 p){ float m; return mapM(p,m); }
vec2 boxHit(vec3 ro, vec3 rd){ vec3 m=1./rd, t1=(FMIN-ro)*m, t2=(FMAX-ro)*m, tn=min(t1,t2), tf=max(t1,t2); return vec2(max(max(tn.x,tn.y),tn.z),min(min(tf.x,tf.y),tf.z)); }
vec3 nrm(vec3 p){ vec2 e=vec2(.0015,-.0015); return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx)); }
float shadow(vec3 ro, vec3 L){ vec2 bh=boxHit(ro,L); if(bh.y<0.||bh.x>bh.y) return 1.; float res=1., t=max(bh.x,.02);
  for(int i=0;i<40;i++){ if(t>bh.y) break; float h=map(ro+L*t); res=min(res,6.*h/t); t+=clamp(h,.02,.35); if(res<.004) break; } return sat(res); }
/* the far wall's windows: overcast light, the faint shapes of towers beyond */
vec3 windowCol(vec3 p){
  vec2 w=vec2(p.z,p.y);
  float inW=0.; for(int i=0;i<3;i++){ float zc=-1.8+float(i)*1.8; inW=max(inW,step(abs(w.x-zc),.78)*step(.35,w.y)*step(w.y,2.8)); }
  float mull=step(abs(fract(w.y/.81+.5)-.5)*.81,.012)+step(abs(fract((w.x+.9)/.6+.5)-.5)*.6,.01);
  float sky=.19+.08*w.y/2.8;
  float tw=0.; for(int i=0;i<7;i++){ float fi=float(i); float x0=-2.6+fi*.78+.2*sin(fi*3.1); float hh=.9+.9*hash11(fi*7.7); tw=max(tw,step(abs(w.x-x0),.16+.1*hash11(fi))*step(w.y,hh)); }
  vec3 c=vec3(sky)*(1.-.18*tw);
  return inW>.5? c*(1.-.85*sat(mull)) : vec3(-1.); }
void main(){
  vec3 ro=uRo, rd=camRay(gl_FragCoord.xy);
  vec3 col;
  /* the room: floor, ceiling, far wall, side walls */
  float tr=1e5; vec3 rn=vec3(0.); int rid=0;
  if(rd.y<0.){ float t=-ro.y/rd.y; if(t<tr){ tr=t; rn=vec3(0.,1.,0.); rid=1; } }
  if(rd.y>0.){ float t=(CY-ro.y)/rd.y; if(t<tr){ tr=t; rn=vec3(0.,-1.,0.); rid=2; } }
  if(rd.x>0.){ float t=(WX-ro.x)/rd.x; if(t<tr){ tr=t; rn=vec3(-1.,0.,0.); rid=3; } }
  if(abs(rd.z)>1e-4){ float t=(sign(rd.z)*RZ-ro.z)/rd.z; if(t>0.&&t<tr){ tr=t; rn=vec3(0.,0.,-sign(rd.z)); rid=4; } }
  vec2 bh=boxHit(ro,rd); float t=tr; bool hit=false; float mat=-1.;
  if(bh.x<bh.y&&bh.y>0.){ float tm=max(bh.x,0.); for(int i=0;i<110;i++){ float d=map(ro+rd*tm); if(d<.0008*tm){ hit=true; break; } tm+=d; if(tm>bh.y||tm>tr) break; } if(hit&&tm<tr) t=tm; else hit=false; }
  vec3 p=ro+rd*t;
  vec3 n=hit?nrm(p):rn;
  if(hit) mapM(p,mat);
  float k=bt1();
  vec3 alb=vec3(.03); float spec=.2, rough=16.; vec3 emit=vec3(0.);
  if(hit){
    if(mat<.5){ alb=vec3(.022,.021,.02)*(.85+.3*fbm3o(vec2(p.x*.8,p.z*9.))); spec=1.4; rough=140.; }
    else if(mat<1.5){ alb=vec3(.035,.034,.032)*(.9+.2*vnoise(p.xy*40.)); spec=.5; rough=26.; }
    else { alb=vec3(.02); spec=.6; rough=40.; }
  } else if(rid==1){ alb=vec3(.016,.0155,.015)*(.85+.3*vnoise(p.xz*vec2(3.,30.))); spec=.25; rough=12.; }
  else if(rid==2){ alb=vec3(.02); float dl=length(p.xz-LP.xz); emit=COPPER*smoothstep(.13,.1,dl)*k*6.; }
  else if(rid==3){ vec3 wc=windowCol(p); if(wc.x>=0.) emit=wc; alb=vec3(.03); }
  else { alb=vec3(.028,.027,.025)*(1.-.35*step(abs(fract(p.x/.9+.5)-.5)*.9,.006));
    /* the clock on the side wall: nearly twelve, the second hand ticking */
    vec2 c=vec2(p.x-1.15,p.y-2.0); float r=length(c);
    if(rn.z>0.&&r<.3){ float face=smoothstep(.27,.262,r); alb=mix(vec3(.02),vec3(.42,.41,.39),face);
      float a=atan(c.x,c.y); float tk=step(abs(fract(a/6.2831853*12.+.5)-.5),.06)*step(.21,r)*step(r,.25); alb*=1.-.8*tk;
      float hm=-0.044, mm=-0.087, sm=floor(uTime)/60.*6.2831853;
      vec2 hd=vec2(sin(hm),cos(hm)), md=vec2(sin(mm),cos(mm)), sdv=vec2(sin(sm),cos(sm));
      float hh=step(sdSeg2(c,vec2(0.),hd*.14),.012), mh=step(sdSeg2(c,vec2(0.),md*.21),.008), sh2=step(sdSeg2(c,-sdv*.04,sdv*.22),.003);
      alb*=1.-.9*max(hh,mh)*face; alb=mix(alb,vec3(.05),sh2*face); } }
  float sh=1.;
  if(hit||rid==1||rid==4) sh=shadow(p+n*.005,LD);
  /* window light falls off away from the far wall */
  float wl=.35+.65*smoothstep(-6.,6.,p.x);
  float dif=sat(dot(n,LD))*sh*wl;
  vec3 hv=normalize(LD-rd);
  col=alb*(vec3(1.,.98,.95)*dif*3.2+vec3(.05,.049,.047)*(.6+.4*n.y)*(.35+.65*wl));
  col+=vec3(.9,.88,.85)*pow(sat(dot(n,hv)),rough)*spec*sh*wl*.7;
  /* the polished top mirrors the windows */
  if(hit&&mat<.5&&n.y>.9){ vec3 rr=reflect(rd,n); float tw=(WX-p.x)/max(rr.x,1e-3); vec3 wp=p+rr*tw; vec3 wc=rr.x>0.?windowCol(wp):vec3(-1.); if(wc.x>=0.) col+=wc*.22; }
  /* the Copper downlight over the waiting seat */
  vec3 dl=LP-p; float dd=length(dl); vec3 ldir=dl/dd; float cone=smoothstep(.9,.975,dot(-ldir,vec3(0.,-1.,0.)));
  col+=COPPER*k*cone*sat(dot(n,ldir)*.85+.15)*3.4/(1.+dd*dd*.3)*(hit&&mat>.5&&mat<1.5?1.5:1.);
  col+=emit;
  /* haze: brighter toward the windows; a faint Copper cone of light under the lamp */
  float tt=min(t,30.);
  float sunw=pow(max(dot(rd,normalize(vec3(1.,.15,0.))),0.),6.);
  col=mix(col,vec3(.016,.0155,.015)+vec3(.08,.077,.074)*sunw,1.-exp(-tt*.035));
  vec2 ax=LP.xz; vec3 oc=ro-vec3(ax.x,0.,ax.y); vec2 od=rd.xz; float tc=-dot(oc.xz,od)/max(dot(od,od),1e-5); tc=clamp(tc,0.,t);
  vec3 cp=ro+rd*tc; float dax=length(cp.xz-ax); float hy=sat(cp.y/LP.y);
  float wcn=.06+(1.-hy)*.42; col+=COPPER*k*.16*exp(-dax*dax/(wcn*wcn))*step(cp.y,LP.y)*step(0.,cp.y)*(.4+.6*(1.-hy));
  fragColor=vec4(enc(tonemap(col*1.3)),1.);
}`,
    bed(A, S) {
      const out = A.amp(0);
      const hvac = A.amp(.14); A.chain(A.src('brown'), A.filt('lowpass', 130, .5), hvac, out);
      const air = A.amp(.02); A.chain(A.src('pink'), A.filt('bandpass', 420, .6), air, out); A.lfo(.05, .008, air.gain);
      const city = A.amp(.05); A.chain(A.src('brown'), A.filt('lowpass', 70, .6), city, out); A.lfo(.031, .03, city.gain);
      const warm = A.drone(out, [110, 164.81, 220], [.4, .2, .12], { level: 0, cutoff: 420 });
      let next = Math.ceil(A.now()), odd = false;
      return { out,
        update(t, b) {
          warm.gain.setTargetAtTime(.04 * A.bt(b, 1), A.now(), .6);
          const n = A.now(); if (n > next - .05) { const w = Math.max(n + .01, next); A.knock(w, { f: odd ? 1650 : 1900, gain: .013, pan: .45 }); odd = !odd; next = w + 1; }
        },
        beat(b, prev) {
          const n = A.now();
          if (b === 1 && prev < 1) { A.knock(n, { f: 260, gain: .03 }); [146.83, 220, 293.66, 369.99].forEach((f, i) => A.tone(f, n + .25 + i * .14, { gain: .05, dur: 5, pan: .2 + i * .1 })); }
          else A.tone(196, n, { gain: .045 });
        } };
    },
    trim: 1.75 };
});

})();

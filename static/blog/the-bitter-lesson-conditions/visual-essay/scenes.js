/* The Bitter Lesson conditions: this essay's own scene types, registered with VisualEssay.define.
   blc-lattice      a hand-made clockwork overtaken by a plain lattice that keeps growing (the hard truth)
   blc-revolutions  a long horizon on which vision, language and speech ignite in turn (2012, 2017, 2020)
   blc-conditions   three gates on the compute curve, then a difference in kind (the conditions)
   blc-murmur       a few birds become a murmuration that organises itself (GPT-2 to GPT-3, emergence)
   blc-mesh         a geodesic graph over still water with one Copper pulse on its edges (powers of prediction) */
(() => {
'use strict';
const VE = window.VisualEssay;
if (!VE) return;

/* small GLSL helpers shared by the 3D types */
const G3 = `
float sdSeg3(vec3 p, vec3 a, vec3 b){ vec3 pa=p-a, ba=b-a; float h=sat(dot(pa,ba)/dot(ba,ba)); return length(pa-ba*h); }
vec2 boxHit(vec3 ro, vec3 rd, vec3 bmin, vec3 bmax){ vec3 inv=1./rd; vec3 t0=(bmin-ro)*inv, t1=(bmax-ro)*inv; vec3 tn=min(t0,t1), tf=max(t0,t1); return vec2(max(max(tn.x,tn.y),tn.z), min(min(tf.x,tf.y),tf.z)); }
float pxWorld(){ return 2./(uFocal*max(uRes.x*.75,min(uRes.y,uRes.x*1.05))); }
`;
/* LAND_B needs these names even where a scene has no terrain */
const NO_TERRAIN = `float tM(vec2 p){ return -50.; } float tD(vec2 p){ return -50.; }`;

/* ───────────── 01 the hard truth: clockwork and the growing lattice ───────────── */
VE.define('blc-lattice', (s, L) => {
  const PAD = .056;
  const bx = (a, b) => ({ c: a.map((v, i) => (v + b[i]) / 2), h: a.map((v, i) => (b[i] - v) / 2 + PAD) });
  /* two boxes bound the lattice; both grow beat by beat, faces on node planes */
  const E0 = [bx([2.5, 0, 0], [4, 1, 1.5]), bx([2.5, 0, -.5], [6.5, 3, 4.5]), bx([2, 0, -1], [17, 6.5, 24])];
  const E1 = [bx([2.5, 0, 0], [4, 1, 1.5]), bx([3, 0, .5], [5, 4.5, 2.5]), bx([3, 0, 0], [8.5, 12, 5.5])];
  const g3 = (arr, k) => L.stepsGLSL3(arr.map(e => e[k]));
  const K = b => L.stepsJS([0, .42, 1], b);
  return {
    kind: '3d', grain: .05, vig: .42, trim: 1.4,
    cam: (t, b, m) => {
      const k = K(b), dr = Math.min(t, 90) * .01, pt = L.portrait();
      const ro = L.mixv([-1.85, 1.05, -3.55], [-4.6, 1.0, -9.6], k);
      const ta = L.mixv([1.7, .5, 1.05], [2.9, 2.9, 4.0], k);
      return { ro: [ro[0] + m[0] * .4 + dr, ro[1] + m[1] * .15, ro[2] + dr * .4], ta: [ta[0] + m[0] * .15 - (pt ? .15 * (1 - k) : 0), ta[1] - (pt ? .75 + 1.1 * k : 0), ta[2]], f: L.lerp(1.85, 1.6, k) * (pt ? 1.02 : 1) };
    },
    src: L.COMMON + L.LAND_A + L.AIR({ ldir: [.62, .52, -.58], gdir: [.35, .07, 1], sun: [.9, .86, .8], skya: [.044, .043, .042], skyH: [.058, .056, .054], skyZ: [.0045, .0043, .0041], glow: [.16, .148, .135], haze: [.046, .044, .042], hazeSun: [.105, .098, .09], dens: .024, fall: .2, sheet: 7, sheetY: 1.5 }) + `
#define STEPS 110
const float STEPK=1.; const float TMAX=90.;
const float CELL=.5, ROD=.03;
vec3 B0C,B0H,B1C,B1H; float GA;
${NO_TERRAIN}
float gearSD(vec3 p, float R, float n, float ns, float th, float ang){
  float r=length(p.xz), dy=abs(p.y)-th, bd=r-R-.07;
  if(bd>.06) return max(bd,dy);
  float a=atan(p.z,p.x)+ang;
  float tooth=smoothstep(-.35,.55,cos(a*n))*.052;
  float d=r-(R-.026+tooth);
  float sa=6.2831853/ns;
  float aw=abs(mod(a+sa*.5,sa)-sa*.5)*r;
  float win=max(max(R*.3-r,r-R*.74),R*.085-aw);
  d=max(d,-win);
  d=max(d*.6,dy);
  d=min(d,max(r-R*.15,abs(p.y)-th*1.9));
  d=min(d,max(abs(r-R*.74)-.018,abs(p.y)-th*1.25));
  return d-.006; }
float mechSD(vec3 p){
  float bd=sdBox(p-vec3(.4,.5,.55),vec3(1.62,.56,1.62));
  if(bd>.2) return bd;
  float d=sdCyl(p-vec3(.4,.035,.55),1.55,.035)-.01;
  float aB=-GA*30./14.+.12;
  d=min(d,gearSD(p-vec3(0.,.30,0.),.78,30.,5.,.058,GA));
  d=min(d,gearSD(p-vec3(1.02,.30,.50),.36,14.,4.,.058,aB));
  d=min(d,gearSD(p-vec3(1.02,.64,.50),.56,22.,4.,.05,aB+.2));
  d=min(d,gearSD(p-vec3(.56,.64,1.19),.30,12.,3.,.05,-aB*22./12.+.07));
  d=min(d,sdCyl(p-vec3(0.,.46,0.),.032,.4));
  d=min(d,sdCyl(p-vec3(1.02,.5,.5),.032,.44));
  d=min(d,sdCyl(p-vec3(.56,.5,1.19),.032,.44));
  return d; }
float envSD(vec3 p){ return min(sdBox(p-B0C,B0H),sdBox(p-B1C,B1H)); }
float latSD(vec3 p){
  float e=envSD(p);
  if(e>.2) return e;
  vec3 q=p-CELL*round(p/CELL);
  float d=min(min(length(q.yz),length(q.xz)),length(q.xy))-ROD;
  d=min(d,sdBox(q,vec3(ROD*1.75)));
  return max(d,e); }
float map(vec3 p){ return min(mechSD(p),latSD(p)); }
float pSDF(vec3 p){ return map(p); }
` + L.LAND_B + G3 + `
float shadowL(vec3 ro, vec3 Ld){ float r=1., t=.07; for(int i=0;i<24;i++){ float h=map(ro+Ld*t); r=min(r,8.*h/t); t+=clamp(h,.04,.5); if(r<.02||t>14.) break; } return sat(r); }
vec3 nrmL(vec3 p){ const vec2 k=vec2(1.,-1.); float e=.0012; return normalize(k.xyy*map(p+k.xyy*e)+k.yyx*map(p+k.yyx*e)+k.yxy*map(p+k.yxy*e)+k.xxx*map(p+k.xxx*e)); }
float topGap(vec3 p){ float g=-1e3; vec3 q;
  q=abs(p-B0C)-B0H; if(max(q.x,q.z)<.01) g=max(g,B0C.y+B0H.y);
  q=abs(p-B1C)-B1H; if(max(q.x,q.z)<.01) g=max(g,B1C.y+B1H.y);
  return g-p.y; }
void main(){
  B0C=${g3(E0, 'c')}; B0H=${g3(E0, 'h')}; B1C=${g3(E1, 'c')}; B1H=${g3(E1, 'h')};
  GA=uTime*.16;
  float grow=sin(3.14159*fract(uBeat));
  vec3 ro=uRo, rd=camRay(gl_FragCoord.xy);
  float tg=rd.y<-1e-4?-ro.y/rd.y:1e5;
  vec3 bmn=min(vec3(-1.25,-.1,-1.1),min(B0C-B0H,B1C-B1H))-.05, bmx=max(vec3(2.05,1.1,2.2),max(B0C+B0H,B1C+B1H))+.05;
  vec2 bh=boxHit(ro,rd,bmn,bmx);
  float t=1e5;
  if(bh.x<bh.y&&bh.y>0.){
    float tt=max(bh.x,0.), te=min(bh.y,tg+.01);
    for(int i=0;i<STEPS;i++){ float d=map(ro+rd*tt); if(d<.0006*tt){ t=tt; break; } tt+=d; if(tt>te) break; }
  }
  vec3 col;
  if(t<1e4){
    vec3 p=ro+rd*t, n=nrmL(p);
    float sh=shadowL(p+n*.02,LDIR);
    float dif=sat(dot(n,LDIR)), amb=.6+.4*n.y;
    float spec=pow(sat(dot(n,normalize(LDIR-rd))),40.);
    if(mechSD(p)<latSD(p)){
      float gr=vnoise(p.xz*38.+p.y*9.)*.6+vnoise(p.zy*31.+p.x*7.)*.4;
      vec3 alb=vec3(.18,.172,.162)*(.8+.32*gr);
      float ao=sat(.3+.7*map(p+n*.06)/.06)*(.55+.45*sat(p.y*4.));
      col=alb*(SUNC*dif*sh*3.+SKYA*amb*1.7*ao)+SUNC*spec*sh*.4;
    } else {
      float dep=max(-envSD(p),0.);
      float ao=mix(.14,1.,exp(-dep*.7));
      vec3 alb=vec3(.052,.05,.048);
      col=(alb*(SUNC*dif*sh*3.2+SKYA*amb*1.3)+SUNC*spec*sh*.45)*ao;
      vec3 qn=p-CELL*round(p/CELL); float node=smoothstep(ROD*2.6,ROD*1.6,max(abs(qn.x),max(abs(qn.y),abs(qn.z))));
      col+=COPPER*exp(-max(topGap(p),0.)/.045)*(.3+1.5*node)*(1.+2.2*grow);
    }
  } else if(tg<1e4){
    vec3 p=ro+rd*tg; t=tg;
    float sh=shadowL(p+vec3(0.,.01,0.),LDIR);
    float ao=mix(.3,1.,sat(envSD(p)/1.4))*mix(.45,1.,sat((length(p.xz-vec2(.4,.55))-1.45)/.8+.25));
    float gn=vnoise(p.xz*2.5)*.55+vnoise(p.xz*13.)*.3+vnoise(p.xz*41.)*.15;
    vec3 alb=vec3(.021,.0205,.02)*(.7+.6*gn);
    col=alb*(SUNC*LDIR.y*sh*3.+SKYA*1.3)*ao;
  } else { col=sky(rd); t=TMAX*1.4; }
  col=atmos(col,ro,rd,t);
  fragColor=vec4(enc(tonemap(col*1.3)),1.);
}`,
    /* clockwork ticks under a hum of computation that grows with the lattice */
    bed(kit, S) {
      const { amp, chain, src, filt, drone, crackle, tone, thump, swell, now } = kit;
      const out = amp(0);
      chain(src('brown'), filt('lowpass', 110), amp(.14), out);
      const hum = drone(out, [55, 110, 165, 220, 330], [.5, .32, .2, .13, .07], { level: 0, cutoff: 560 });
      const hiss = amp(0); chain(src('pink'), filt('bandpass', 2600, .7), hiss, out);
      let next = now() + .3, n = 0;
      return { out,
        update(t, b) {
          const g = L.stepsJS([.12, .5, 1], b), w = now();
          hum.gain.setTargetAtTime(.022 + .05 * g, w, .5); hiss.gain.setTargetAtTime(.003 + .011 * g, w, .5);
          if (w > next - .1) { const at = Math.max(w + .01, next), q = 1 - .45 * g; crackle(at, -.2, .07 * q, n % 2 ? 3300 : 2500); tone(n % 2 ? 1760 : 1318.5, at, { dur: .07, gain: .006 * q, pan: -.2, bright: .4 }); n++; next = at + .42; }
        },
        beat(b, prev) {
          if (b > prev) { thump(now(), { f0: 62, f1: 36, dur: 2.2, gain: .12 + .06 * b }); swell(out, now(), { gain: .16 + .06 * b, cutoff: 220 }); }
          else tone(220, now(), { gain: .04 });
        } };
    },
  };
});

/* ───────────── 02 three revolutions on a long horizon ───────────── */
const Y0 = 2009, Y1 = 2023, yq = y => (y - Y0) / (Y1 - Y0);
const REV_X = [yq(2012), yq(2017), yq(2020)], REV_N = .93, REV_H = .3;
VE.define('blc-revolutions', (s, L) => ({
  kind: '2d', grain: .03, vig: .1, trim: 1.85,
  rect: (W, H) => W < H ? { x0: W * .07, y0: H * .45, x1: W * .93, y1: H - 112 } : { x0: W * .36, y0: H * .16, x1: W * .96, y1: H * .82 },
  src: L.COMMON + L.DIAG + `
const float YH=${L.F(REV_H)}, XN=${L.F(REV_N)};
const float RX0=${L.F(REV_X[0])}, RX1=${L.F(REV_X[1])}, RX2=${L.F(REV_X[2])};
float aperture(vec2 d, float R, float op, float w, out float fillM){
  float r=length(d);
  float m=max(stroke(abs(r-R),w),stroke(abs(r-R*.84),w*.8));
  float ha=R*.84*op, tn=.4815746, rot=op*.9;
  float bl=1e9, inP=-1e9;
  for(int i=0;i<7;i++){
    float a=float(i)*.8975979+rot;
    vec2 nn=vec2(cos(a),sin(a)), tt=vec2(-nn.y,nn.x);
    float s1=sqrt(max(R*R*.7056-ha*ha,0.));
    bl=min(bl,sdSeg(d,nn*ha-tt*ha*tn,nn*ha+tt*s1));
    inP=max(inP,dot(d,nn)-ha);
  }
  fillM=step(inP,0.)*step(r,R*.84);
  return max(m,stroke(bl,w*.9)); }
float page(vec2 d, float S, float prog, float w){
  float hw=S*.36, hh=S*.47, f=S*.15;
  vec2 a=vec2(-hw,-hh), b=vec2(hw,-hh), c=vec2(hw,hh-f), e=vec2(hw-f,hh), g=vec2(-hw,hh), k=vec2(hw-f,hh-f);
  float o=min(min(sdSeg(d,a,b),sdSeg(d,b,c)),min(sdSeg(d,c,e),min(sdSeg(d,e,g),sdSeg(d,g,a))));
  o=min(o,min(sdSeg(d,e,k),sdSeg(d,k,c)));
  float m=stroke(o,w);
  const float rows=7.;
  float top=hh-f*1.35, rh=(top+hh-S*.1)/(rows-1.);
  float rj=clamp(floor((top-d.y)/rh+.5),0.,rows-1.);
  float ry=top-rj*rh;
  float x0=-hw+S*.09, x1=hw-S*.09-(rj<1.?f:0.);
  float xe=mix(x0,x1,rj>rows-1.5?.5:1.);
  float u=(d.x-x0)/(x1-x0);
  float word=step(.2,fract(u*(4.2+1.6*hash11(rj+3.))+hash11(rj*7.1)));
  float show=step(x0,d.x)*step(d.x,xe)*step(rj+sat(u),prog*rows);
  return max(m,stroke(abs(d.y-ry),w*1.15)*word*show*.9); }
float waveY(float x, float S, float amp){
  float u=x/(S*.48);
  float env=.8*exp(-pow((u+.58)/.17,2.))+exp(-pow((u+.12)/.15,2.))+.75*exp(-pow((u-.33)/.2,2.))+.45*exp(-pow((u-.74)/.09,2.));
  env*=smoothstep(1.,.88,abs(u));
  return amp*S*.32*env*sin(u*27.+uTime*3.6)*(.72+.28*sin(u*7.-uTime*2.1)); }
float wave(vec2 d, float S, float amp, float w){
  if(abs(d.x)>S*.5) return 0.;
  float y=waveY(d.x,S,amp), y1=waveY(d.x+1.,S,amp), sl=y1-y;
  float m=stroke(abs(d.y-y)/sqrt(1.+sl*sl),w);
  return max(m,stroke(abs(d.y),w*.6)*.3*step(abs(d.x),S*.48)); }
void main(){
  vec2 P=gl_FragCoord.xy; float sc=uRes.y/1080.;
  vec3 col=CANVAS;
  vec2 O=Q2P(vec2(0.)), TR=Q2P(vec2(1.)); float pw=TR.x-O.x, ph=TR.y-O.y;
  float xh=(P.x-O.x)/pw;
  float hy=O.y+YH*ph;
  float S=min(pw*.19,ph*.4);
  float cy=hy+max(S*.62+40.*sc,ph*.38);
  float w=1.6*sc;
  /* the ground: faint depth lines under the horizon, fading into the past on the left */
  float past=smoothstep(-.8,.05,xh);
  float dep=hy-P.y;
  if(dep>2.*sc){ float sp=10.*sc; float l=stroke(abs(fract(dep/sp)-.5)*sp,1.*sc);
    col=mix(col,LINE,l*.6*exp(-dep/(80.*sc))*past*smoothstep(1.02,.96,xh)); }
  /* the horizon: solid up to the last revolution, then the future in dashes */
  float hl=abs(P.y-hy), xend=RX2+.04;
  col=mix(col,MUTED,stroke(hl,1.8*sc)*past*step(xh,xend)*.9);
  float fut=step(xend,xh)*step(xh,XN), fd=dashm(P.x-O.x,7.*sc,6.*sc);
  float b4=bt(4.);
  col=mix(col,LINE2,stroke(hl,1.4*sc)*fut*fd*(1.-b4)*.75);
  col=mix(col,COPPER,stroke(hl,1.8*sc)*fut*fd*step(xh,xend+(XN-xend)*b4));
  /* a tick for every year */
  float yp=pw/${L.F(Y1 - Y0)}, yt=abs(fract((P.x-O.x)/yp+.5)-.5)*yp;
  col=mix(col,LINE2,stroke(yt,1.2*sc)*step(P.y,hy)*step(hy-7.*sc,P.y)*step(0.,xh)*step(xh,XN+.001)*.8);
  /* three revolutions, each lit in turn; the last focus hands over to the future */
  for(int i=0;i<3;i++){
    float xi=i==0?RX0:i==1?RX1:RX2;
    float lit=bt(float(i+1)), foc=lit*(1.-bt(float(i+2)));
    vec2 c=vec2(O.x+xi*pw,cy);
    vec3 fc=mix(LINE2,IVORY*.82,lit); fc=mix(fc,COPPER,foc);
    float al=mix(.8,1.,lit);
    float m=0.;
    if(i==0){ float fm; m=aperture(P-c,S*.48,mix(.2,.62,lit)+.03*sin(uTime*.5)*lit,w,fm); col=mix(col,COPPER,fm*.07*foc); }
    else if(i==1) m=page(P-c,S,mix(.28,1.,lit),w);
    else m=wave(P-c,S*1.05,mix(.12,1.,lit),w);
    col=mix(col,fc,m*al);
    /* stem and survey mark on the horizon */
    float st=stroke(sdSeg(P,vec2(c.x,cy-S*.56),vec2(c.x,hy+6.*sc)),1.2*sc)*dashm(cy-P.y,5.*sc,4.*sc);
    col=mix(col,mix(LINE2,MUTED,lit),st*.85);
    float sq=max(abs(P.x-c.x),abs(P.y-hy));
    col=mix(col,mix(LINE2,IVORY*.82,lit),stroke(abs(sq-5.5*sc),1.4*sc)*(1.-foc));
    col=mix(col,COPPER,square(P,vec2(c.x,hy),6.*sc)*foc);
  }
  /* the unknown next field: an empty station at the end of the dashes */
  vec2 cn=vec2(O.x+XN*pw,cy);
  float rn=abs(length(P-cn)-S*.4), an=atan(P.y-cn.y,P.x-cn.x);
  float dc=stroke(rn,1.4*sc)*step(.5,fract(an*12./6.2831853));
  col=mix(col,COPPER,dc*b4*.9);
  float stn=stroke(sdSeg(P,vec2(cn.x,cy-S*.42),vec2(cn.x,hy+6.*sc)),1.2*sc)*dashm(cy-P.y,5.*sc,4.*sc);
  col=mix(col,COPPER,stn*b4*.8);
  float sqn=max(abs(P.x-cn.x),abs(P.y-hy));
  col=mix(col,COPPER,stroke(abs(sqn-5.5*sc),1.6*sc)*b4);
  fragColor=vec4(enc(col),1.);
}`,
  /* a low horizon drone; each revolution has its own cue: a shutter, paper and type, a voice */
  bed(kit, S) {
    const { amp, chain, src, filt, pan, drone, wind, crackle, knock, tone, now, R } = kit;
    const out = amp(0);
    drone(out, [49, 73.42, 98], [.5, .28, .12], { level: .04, cutoff: 260 });
    wind(out, { level: .16, base: 300, gust: .4 });
    chain(src('pink'), filt('highpass', 3000), amp(.008), out);
    const shutter = w => { for (let i = 0; i < 5; i++) crackle(w + i * .013 + R() * .004, .05, .3, 2200 + i * 520); knock(w + .08, { f: 880, gain: .03, pan: .05 }); };
    const paper = w => {
      const g = amp(0), bp = filt('bandpass', 2400, .8); chain(src('white', w + 1.2), bp, g, pan(.2), kit.fx);
      g.gain.setValueAtTime(0, w); g.gain.linearRampToValueAtTime(.06, w + .06); g.gain.exponentialRampToValueAtTime(.001, w + .5);
      bp.frequency.setValueAtTime(1900, w); bp.frequency.linearRampToValueAtTime(4300, w + .45);
      for (let i = 0; i < 16; i++) crackle(w + .35 + i * .085 + R() * .03, .15 + (i % 8) * .03, .16, 2600 + R() * 900);
    };
    const voice = w => {
      const c = kit.ctx, o = c.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(150, w); o.frequency.linearRampToValueAtTime(122, w + 1.5);
      const f1 = filt('bandpass', 730, 7), f2 = filt('bandpass', 1090, 9), f3 = filt('bandpass', 2440, 10), g = amp(0), v = amp(0);
      o.connect(f1); o.connect(f2); o.connect(f3); chain(f1, g); chain(f2, amp(.6), g); chain(f3, amp(.25), g); chain(g, v, pan(.35), kit.fx);
      v.gain.setValueAtTime(.55, w);
      const F1 = [700, 480, 640, 380], F2 = [1150, 1800, 1000, 900];
      g.gain.setValueAtTime(0, w);
      F1.forEach((f, i) => { const a = w + i * .34; g.gain.linearRampToValueAtTime(.5, a + .07); g.gain.linearRampToValueAtTime(.06, a + .29); f1.frequency.setValueAtTime(f, a); f2.frequency.setValueAtTime(F2[i], a); });
      g.gain.linearRampToValueAtTime(0, w + 1.5);
      o.start(w); o.stop(w + 1.6);
    };
    return { out,
      update() {},
      beat(b, prev) {
        const w = now();
        if (b > prev && b === 1) { shutter(w); tone(293.66, w + .1, { gain: .05, dur: 3 }); }
        else if (b > prev && b === 2) { paper(w); tone(349.23, w + .1, { gain: .05, dur: 3 }); }
        else if (b > prev && b === 3) { voice(w + .05); tone(440, w, { gain: .045, dur: 3 }); }
        else if (b > prev && b === 4) { [146.83, 220, 293.66].forEach((f, i) => tone(f, w + i * .1, { gain: .045, dur: 4, pan: (i - 1) * .3 })); tone(392, w + .9, { gain: .04, dur: 3.5, pan: .5 }); }
        else tone(220, w, { gain: .045 });
      } };
  },
}));

/* ───────────── 03 the conditions: three gates, then a difference in kind ───────────── */
VE.define('blc-conditions', (s, L) => {
  const stops = [0, .2, .4, .6, 1], gates = [.18, .38, .58], XF = .64, KS = [.8, 1.8, 3.4, 6, 10];
  const prog = b => L.stepsJS(stops, b);
  return {
    kind: '2d', grain: .03, vig: 0, trim: 2.8, rect: L.rect.curves,
    src: L.COMMON + L.DIAG + `
const float XF=${L.F(XF)};
const float KS[5]=float[5](${KS.map(L.F).join(',')});
const float GX[3]=float[3](${gates.map(L.F).join(',')});
float A_(float x){ return .05+.38*(1.-exp(-5.*x)); }
float A1(float x){ return 1.9*exp(-5.*x); }
float B_(float x){ return .03+.22*x+.2*x*x; }
float B1(float x){ return .22+.4*x; }
float BR(float x, float k){ float u=x-XF; return B_(XF)+B1(XF)*u+k*u*u; }
float BR1(float x, float k){ return B1(XF)+2.*k*(x-XF); }
float cDist(vec2 P, vec2 O, float pw, float ph, float y, float dy){ float sl=dy*ph/pw; return abs(P.y-(O.y+y*ph))/sqrt(1.+sl*sl); }
void main(){
  vec2 P=gl_FragCoord.xy; float sc=uRes.y/1080.; vec2 q=P2Q(P);
  vec3 col=CANVAS;
  vec2 O=Q2P(vec2(0.)), TR=Q2P(vec2(1.)); float pw=TR.x-O.x, ph=TR.y-O.y;
  float inX=step(0.,q.x)*step(q.x,1.), xa=clamp(q.x,0.,1.);
  float dep=O.y-P.y;
  if(dep>3.*sc){ float sp=11.*sc; float l=stroke(abs(fract(dep/sp)-.5)*sp,1.*sc);
    col=mix(col,LINE,l*.55*exp(-dep/(70.*sc))*smoothstep(-.03,.01,q.x)*smoothstep(1.04,1.,q.x)); }
  float gp=${L.stepsGLSL(stops)};
  /* hand-crafted: rises fast, then levels off */
  float hd=smoothstep(.3,2.1,uTime);
  float underH=inX*step(0.,q.y)*step(q.y,A_(xa))*step(q.x,hd);
  float underG=inX*step(0.,q.y)*step(q.y,B_(xa))*step(q.x,min(gp,XF));
  float hatch=stroke(abs(fract(q.y*22.)-.5)/22.*ph,1.*sc);
  col=mix(col,LINE,hatch*underH*(1.-underG)*.85);
  col=mix(col,LINE2,stroke(cDist(P,O,pw,ph,A_(xa),A1(xa)),2.*sc)*step(q.x,hd)*inX);
  float ax=min(sdSeg(P,Q2P(vec2(0.,1.)),O),sdSeg(P,O,Q2P(vec2(1.,0.))));
  col=mix(col,MUTED,stroke(ax,2.*sc)*.8*smoothstep(0.,.8,uTime));
  /* three gates on the route; each opens to ivory once the curve has passed through it */
  for(int k=0;k<3;k++){
    float xk=GX[k], on=smoothstep(xk-.01,xk+.02,gp);
    vec2 m=Q2P(vec2(xk,B_(xk)));
    float sq=max(abs(P.x-m.x),abs(P.y-m.y));
    float fr=stroke(abs(sq-15.*sc),1.4*sc);
    float gap=step(5.*sc,abs((P.y-m.y)-(P.x-m.x)*B1(xk)*ph/pw));
    col=mix(col,mix(LINE2,IVORY*.85,on),fr*gap*mix(.85,1.,on));
    float sl=stroke(sdSeg(P,m-vec2(0.,16.*sc),vec2(m.x,O.y-24.*sc)),1.2*sc)*dashm(m.y-P.y,5.*sc,4.*sc);
    col=mix(col,MUTED,sl*.6*step(P.y,m.y-16.*sc));
    col=mix(col,LINE2,stroke(abs(sq-5.*sc),1.3*sc)*(1.-on));
    col=mix(col,COPPER,square(P,m,6.*sc)*on);
  }
  /* the Copper route up to the split */
  float xm=min(gp,XF);
  col=mix(col,COPPER,stroke(cDist(P,O,pw,ph,B_(xa),B1(xa)),3.2*sc)*step(0.,q.x)*step(q.x,xm)*step(.002,gp));
  /* beyond the third condition the route opens into a fan: new kinds of behaviour */
  float fp=sat((gp-XF)/(1.-XF));
  if(fp>0.&&q.x>XF-.01){
    float b0=B1(XF), c0=B_(XF)-1.;
    for(int j=0;j<5;j++){
      float k=KS[j];
      float xe=min(XF+(1.-XF)*fp,XF+(-b0+sqrt(b0*b0-4.*k*c0))/(2.*k));
      float m=stroke(cDist(P,O,pw,ph,BR(xa,k),BR1(xa,k)),(j==2?3.2:1.7)*sc)*step(XF,q.x)*step(q.x,xe);
      col=mix(col,COPPER,m*(j==2?1.:.9));
      vec2 ep=Q2P(vec2(xe,BR(xe,k)));
      float s2=max(abs(P.x-ep.x),abs(P.y-ep.y));
      col=mix(col,COPPER,stroke(abs(s2-4.5*sc),1.4*sc)*smoothstep(.85,1.,fp));
    }
  }
  vec2 c=Q2P(vec2(XF,B_(XF)));
  col=mix(col,IVORY,stroke(abs(length(P-c)-12.*sc),1.4*sc)*.9*smoothstep(XF,XF+.05,gp));
  fragColor=vec4(enc(col),1.);
}`,
    /* a quiet pad and a walking knock that quickens as the route climbs; gates chime; the fan spreads a chord */
    bed(kit, S) {
      const { amp, chain, src, filt, drone, lfo, knock, tone, now } = kit;
      const out = amp(0);
      const pad = drone(out, [146.83, 220, 261.63], [.2, .2, .15], { level: .045, cutoff: 650 }); lfo(.08, .014, pad.gain);
      chain(src('pink'), filt('highpass', 2600), amp(.008), out);
      let next = now() + .6; const scale = [293.66, 349.23, 440];
      return { out,
        update(t, b) { const w = now(), g = prog(b); if (w > next - .12) { const at = Math.max(w + .01, next); knock(at, { f: 150 + 70 * g, gain: .035 + .03 * g }); next = at + (1.7 - 1.2 * g); } },
        beat(b, prev) {
          const w = now();
          if (b > prev && b <= 3) { tone(scale[b - 1], w, { gain: .08, dur: 2.8, pan: -.3 + b * .15 }); knock(w + .02, { f: 640, gain: .025 }); }
          else if (b > prev && b === 4) [293.66, 369.99, 440, 554.37, 659.25].forEach((f, i) => tone(f, w + .25 + i * .14, { gain: .05, dur: 4.5, pan: -.5 + i * .25 }));
          else tone(220, w, { gain: .05 });
        } };
    },
  };
});

/* ───────────── 04 emergence: a few birds, then a murmuration that organises itself ───────────── */
const WAVE_P = 10, WAVE_X0 = -1, WAVE_SPAN = 27, WAVE_V = WAVE_SPAN / WAVE_P, WAVE_O = ((12 - WAVE_X0 - 7 * WAVE_V) % WAVE_SPAN + WAVE_SPAN) % WAVE_SPAN;
VE.define('blc-murmur', (s, L) => ({
  kind: '3d', grain: .05, vig: .42, trim: 1.9,
  wref: k => k === 'flock' ? [7.7, 8.6, 30] : k === 'murmur' ? [21, 14.6, 30] : null,
  cam: (t, b, m) => {
    const pt = L.portrait(), dr = Math.min(t, 90) * .012, k = L.stepsJS([0, .55, .85, 1], b);
    return { ro: [m[0] * .5 + dr, 1.3 + m[1] * .2, -6 - k * 2], ta: [(pt ? 10.5 - 4 * (1 - k) : 2.6) + m[0] * .2 + dr, pt ? 1.2 : 5.0 + k * .4, 30], f: pt ? 2.5 : L.lerp(1.75, 1.62, k) };
  },
  src: L.COMMON + L.LAND_A + L.AIR({ ldir: [.3, .25, 1], gdir: [.15, .06, 1], sun: [.8, .76, .7], skya: [.042, .041, .04], skyH: [.098, .094, .09], skyZ: [.007, .0067, .0064], glow: [.16, .146, .132], haze: [.062, .06, .057], hazeSun: [.125, .117, .11], dens: .015, fall: .22, sheet: 9, sheetY: -2.5 }) + `
#define STEPS 1
const float STEPK=1.; const float TMAX=110.;
${NO_TERRAIN}
float pSDF(vec3 p){ return 1e5; }
` + L.LAND_B + G3 + `
float wS,wC,wO;
float dens(vec2 P, float sd){
  vec2 cs=vec2(5.,8.6)+vec2(sin(uTime*.11),cos(uTime*.08))*vec2(1.2,.45);
  vec2 d0=(P-cs)/vec2(2.4,1.1);
  float ds=.05*exp(-dot(d0,d0));
  float nb=fbm3o(P*.2+vec2(uTime*.035,sd));
  vec2 q=(P-vec2(13.,9.))/vec2(12.,4.4);
  float dc=smoothstep(1.05,.3,length(q)+(nb-.5)*.9)*(.12+.42*nb);
  float ph=uTime*.1;
  float cy=9.+2.2*sin((P.x-12.5)*.22+ph)+.7*sin(P.x*.5-ph*1.4+1.);
  float hw=(2.2+1.1*sin(P.x*.17+ph*.8+2.))*smoothstep(14.5,5.,abs(P.x-13.+1.2*sin(ph)));
  float dd=abs(P.y-cy)-hw;
  float band=.6+.32*sin((P.x*.8-P.y*.45)*1.0+uTime*.6);
  float dO=smoothstep(.2,-.35,dd)*band;
  return ds*wS+dc*wC+dO*wO; }
vec2 birds(vec3 ro, vec3 rd, float z, float sd, float pw){
  if(rd.z<=0.) return vec2(0.);
  float tp=(z-ro.z)/rd.z; vec2 P=(ro+rd*tp).xy;
  if(P.y<.6) return vec2(0.);
  float D=dens(P,sd);
  if(D<.003) return vec2(0.);
  float px=tp*pw*(.85+.15*30./tp);
  vec2 w=P+1.1*vec2(fbm3o(P*.12+vec2(uTime*.06,sd)),fbm3o(P*.12+vec2(sd+3.,uTime*.06)))+vec2(uTime*.2,0.);
  const float CS=.15;
  vec2 g=w/CS, gi=floor(g);
  float wave=wO*exp(-pow((P.x-(${L.F(WAVE_X0)}+mod(uTime*${L.F(WAVE_V)}+${L.F(WAVE_O)},${L.F(WAVE_SPAN)})))/1.1,2.));
  float cov=0.;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
    vec2 c=gi+vec2(float(i),float(j));
    float h=hash12(c+sd*13.1);
    if(h>D) continue;
    float h2=hash12(c*1.37+sd+7.7), h3=fract(h2*31.7+h*7.);
    vec2 bp=c+.5+(vec2(h2,h3)-.5)*.6+.15*vec2(sin(uTime*(.9+h2)+h*40.),cos(uTime*(.8+h3)+h2*40.));
    vec2 d=(g-bp)*CS/px;
    float flap=sin(uTime*(10.+5.*h3)+h2*40.), big=1.+.25*wave;
    vec2 e=d/vec2((1.45+.5*flap)*big,(.78-.28*flap)*big);
    cov=max(cov,sat(1.25-length(e)));
  }
  return vec2(cov,wave); }
void main(){
  wS=1.-bt(1.); wC=bt(1.)*(1.-bt(2.)); wO=bt(2.);
  vec3 ro=uRo, rd=camRay(gl_FragCoord.xy);
  float pw=pxWorld();
  vec3 col; float t;
  if(rd.y<-1e-4){
    t=-ro.y/rd.y; vec3 p=ro+rd*t;
    float ch=fbm(p.xz*vec2(.07,.16)+vec2(3.,1.))+.12*vnoise(p.xz*.9);
    float wet=smoothstep(.03,.012,abs(ch-.56));
    vec3 mud=vec3(.016,.0155,.015)*(.7+.6*vnoise(p.xz*3.))*(SUNC*.5+SKYA*2.);
    vec3 rr=reflect(rd,vec3(0.,1.,0.)); float fr=.04+.96*pow(1.-max(-rd.y,0.),5.);
    vec3 wat=sky(rr)*(.12+.6*fr);
    col=mix(mud,wat,sat(wet*smoothstep(110.,15.,t)+smoothstep(50.,110.,t)*.45));
  } else { col=sky(rd); t=TMAX*1.4; }
  col=atmos(col,ro,rd,t);
  for(int l=0;l<3;l++){
    float z=34.-float(l)*4.;
    vec2 b=birds(ro,rd,z,float(l)*5.3+1.,pw);
    vec3 bc=mix(vec3(.007,.0067,.0064),COPPER*1.25+vec3(.02,.012,.006),sat(b.y*1.2));
    bc=mix(bc,HAZE*.9,.18*float(2-l)/2.);
    col=mix(col,bc,b.x*.95);
  }
  fragColor=vec4(enc(tonemap(col*1.3)),1.);
}`,
  /* marsh wind and water; a few wingbeats, then the soft roar of thousands with a swell as the wave passes */
  bed(kit, S) {
    const { amp, chain, src, filt, pan, lfo, wind, water, swell, tone, now, R } = kit;
    const out = amp(0);
    wind(out, { level: .3, base: 360, gust: .5 });
    const wt = water(out, .12);
    const wings = amp(0), wbp = filt('bandpass', 1500, .7), flut = amp(.5);
    chain(src('pink'), wbp, flut, wings, out); lfo(11, .2, flut.gain); lfo(13.7, .15, flut.gain); lfo(8.3, .12, flut.gain); lfo(.09, 300, wbp.frequency);
    const flutter = (w, p, g) => {
      const e = amp(0), am = amp(0); chain(src('pink', w + .9), filt('bandpass', 1700 + R() * 900, 1.2), am, e, pan(p), kit.fx);
      for (let i = 0; i < 8; i++) { am.gain.setValueAtTime(.9, w + i * .07); am.gain.setTargetAtTime(.08, w + i * .07 + .02, .014); }
      e.gain.setValueAtTime(0, w); e.gain.linearRampToValueAtTime(g, w + .05); e.gain.exponentialRampToValueAtTime(.0005, w + .65);
    };
    let nextF = now() + .8;
    return { out,
      update(t, b) {
        wt.tick(); const w = now(), big = L.bt(b, 1), org = L.bt(b, 2);
        const ph = WAVE_X0 + (t * WAVE_V + WAVE_O) % WAVE_SPAN, near = Math.exp(-Math.pow((ph - 12) / 7, 2));
        wings.gain.setTargetAtTime(.014 + .15 * big + .05 * org + .1 * org * near, w, .3);
        if (big < .6 && w > nextF) { flutter(w + .02, (R() - .5) * .8, .06); nextF = w + .5 + R() * 1.8; }
      },
      beat(b, prev) {
        const w = now();
        if (b === 1 && prev === 0) swell(out, w, { gain: .22, cutoff: 500, dur: 4 });
        else if (b === 2 && prev === 1) [196, 293.66, 392].forEach((f, i) => tone(f, w + i * .12, { gain: .05, dur: 4, pan: (i - 1) * .3 }));
        else tone(220, w, { gain: .045 });
      } };
  },
}));

/* ───────────── 05 powers of prediction: a geodesic graph with one Copper pulse ───────────── */
/* the frequency-3 geodesic sphere as a graph, so the pulse can walk its real edges */
function geodesic3() {
  const ph = (1 + Math.sqrt(5)) / 2, raw = [];
  for (const a of [-1, 1]) for (const b of [-1, 1]) raw.push([0, a * ph, b], [a, 0, b * ph], [a * ph, b, 0]);
  const d2 = (u, v) => (u[0] - v[0]) ** 2 + (u[1] - v[1]) ** 2 + (u[2] - v[2]) ** 2, e4 = (u, v) => Math.abs(d2(u, v) - 4) < 1e-6;
  const faces = [];
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) if (e4(raw[i], raw[j]) && e4(raw[j], raw[k]) && e4(raw[i], raw[k])) faces.push([i, j, k]);
  const nrm = v => { const l = Math.hypot(v[0], v[1], v[2]); return v.map(x => x / l); };
  const pts = [], ids = new Map(), edges = new Set();
  const id = v => { const k = v.map(x => Math.round(x * 1e4)).join(); if (!ids.has(k)) { ids.set(k, pts.length); pts.push(v); } return ids.get(k); };
  for (const [a, b, c] of faces) {
    const g = {};
    for (let i = 0; i <= 3; i++) for (let j = 0; j <= 3 - i; j++) { const k = 3 - i - j; g[i + ',' + j] = id(nrm([0, 1, 2].map(e => i * raw[a][e] + j * raw[b][e] + k * raw[c][e]))); }
    for (let i = 0; i <= 3; i++) for (let j = 0; j <= 3 - i; j++) for (const [di, dj] of [[1, -1], [1, 0], [0, 1]]) {
      const u = g[i + ',' + j], v = g[(i + di) + ',' + (j + dj)]; if (v !== undefined) edges.add(Math.min(u, v) + '-' + Math.max(u, v));
    }
  }
  const adj = pts.map(() => []);
  for (const e of edges) { const [u, v] = e.split('-').map(Number); adj[u].push(v); adj[v].push(u); }
  return { pts, adj };
}
/* a closed walk: wander without revisiting, then take the shortest way home */
function walkLoop(G, n, seed, start) {
  let r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const path = [start], seen = new Set(path);
  while (path.length < n) {
    const cur = path[path.length - 1], prev = path[path.length - 2];
    let opts = G.adj[cur].filter(v => v !== prev && !seen.has(v)); if (!opts.length) opts = G.adj[cur].filter(v => v !== prev);
    const v = opts[Math.floor(rnd() * opts.length)]; path.push(v); seen.add(v);
  }
  const end = path[path.length - 1], from = new Map([[end, -1]]), queue = [end];
  while (queue.length) { const u = queue.shift(); if (u === start) break; for (const v of G.adj[u]) if (!from.has(v) && !(u === end && v === path[path.length - 2])) { from.set(v, u); queue.push(v); } }
  const back = []; for (let u = from.get(start); u !== end && u !== undefined && u !== -1; u = from.get(u)) back.push(u);
  return path.concat(back.reverse());
}
VE.define('blc-mesh', (s, L) => {
  const GEO = geodesic3();
  let top = 0; GEO.pts.forEach((p, i) => { if (p[2] - p[1] * .3 < GEO.pts[top][2] - GEO.pts[top][1] * .3) top = i; });
  const PATH = walkLoop(GEO, 24, 11, top), NP = PATH.length;
  const R = 1.35, GC = [1.55, 1.85, 6.4], SPD = .6;
  const c5 = Math.cos(Math.PI / 5), s5 = Math.sqrt(.75 - c5 * c5), NC = [-.5, -c5, s5];
  const V = L.norm([s5, 0, .5]), Vp = [-V[0], V[1], V[2]], C = L.norm([0, s5, c5]);
  const E = L.norm([2 * V[0] + Vp[0], 2 * V[1] + Vp[1], 2 * V[2] + Vp[2]]);
  const sc = a => a.map(x => x * R), dn = L.dot(E, NC);
  const FV = sc(V), FE = sc(E), FC = sc(C), FM = sc([0, E[1], E[2]]), FEm = sc([E[0] - dn * NC[0], E[1] - dn * NC[1], E[2] - dn * NC[2]]);
  const PENTA = [196, 220, 261.63, 293.66, 329.63, 392, 440];
  return {
    kind: '3d', grain: .05, vig: .42, trim: 1.6,
    wref: k => k === 'mesh' ? [GC[0] + R * .72, GC[1] + R * .78, GC[2]] : null,
    cam: (t, b, m) => {
      const pt = L.portrait(), dr = Math.min(t, 90) * .01, k = L.bt(b, 1);
      return { ro: [-3.0 + m[0] * .45 + dr, 1.0 + m[1] * .15, -2.6 - .5 * k], ta: [pt ? 1.55 : .85 + m[0] * .12, pt ? -1.45 : .25, 6.4], f: pt ? 3.0 : 1.62 };
    },
    src: L.COMMON + L.LAND_A + L.AIR({ ldir: [-.45, .55, -.7], gdir: [.25, .05, 1], sun: [.85, .81, .76], skya: [.042, .041, .040], skyH: [.075, .072, .069], skyZ: [.005, .0048, .0046], glow: [.2, .18, .16], haze: [.056, .054, .052], hazeSun: [.12, .11, .10], dens: .022, fall: .2, sheet: 6, sheetY: 1.2, sea: [.003, .003, .003] }) + `
#define STEPS 1
const float STEPK=1.; const float TMAX=90.;
${NO_TERRAIN}
float pSDF(vec3 p){ return 1e5; }
` + L.LAND_B + G3 + `
const vec3 GC=${L.V3(GC)}; const float GR=${L.F(R)}, SPD=${L.F(SPD)};
const vec3 NC=${L.V3(NC)};
const vec3 FV=${L.V3(FV)}, FE=${L.V3(FE)}, FC=${L.V3(FC)}, FM=${L.V3(FM)}, FEm=${L.V3(FEm)};
#define NP ${NP}
const vec3 PTH[NP]=vec3[NP](${PATH.map(i => L.V3(GEO.pts[i])).join(',')});
float RA, RB, DECAY;
vec3 toObj(vec3 p){ vec3 q=p-GC; q.xz=mat2(cos(RA),-sin(RA),sin(RA),cos(RA))*q.xz; q.yz=mat2(cos(RB),-sin(RB),sin(RB),cos(RB))*q.yz; return q; }
vec3 toWorld(vec3 q){ q.yz=mat2(cos(RB),sin(RB),-sin(RB),cos(RB))*q.yz; q.xz=mat2(cos(RA),sin(RA),-sin(RA),cos(RA))*q.xz; return q+GC; }
vec3 fold(vec3 p){ for(int i=0;i<5;i++){ p.xy=abs(p.xy); p-=2.*min(0.,dot(p,NC))*NC; } return p; }
float meshSD(vec3 p){
  vec3 q=toObj(p);
  float sh=abs(length(q)-GR)-.11;
  if(sh>.04) return sh;
  q=fold(q);
  float d=min(min(sdSeg3(q,FV,FE),sdSeg3(q,FE,FM)),min(sdSeg3(q,FE,FC),sdSeg3(q,FE,FEm)))-.017;
  return min(d,min(min(length(q-FV),length(q-FE)),length(q-FC))-.042); }
float meshMarch(vec3 ro, vec3 rd){
  vec3 oc=ro-GC; float b=dot(oc,rd), c=dot(oc,oc)-(GR+.13)*(GR+.13), h=b*b-c;
  if(h<0.) return 1e5;
  h=sqrt(h); float t=max(-b-h,0.), te=-b+h;
  if(te<0.) return 1e5;
  for(int i=0;i<70;i++){ float d=meshSD(ro+rd*t); if(d<.0008*t+.0004) return t; t+=d; if(t>te) break; }
  return 1e5; }
vec3 meshN(vec3 p){ const vec2 k=vec2(1.,-1.); float e=.0015; return normalize(k.xyy*meshSD(p+k.xyy*e)+k.yyx*meshSD(p+k.yyx*e)+k.yxy*meshSD(p+k.yxy*e)+k.xxx*meshSD(p+k.xxx*e)); }
vec3 headObj(){ float s=uTime*SPD; int k=int(floor(s)); float f=fract(s); return mix(PTH[k%NP],PTH[(k+1)%NP],f)*GR; }
float trail(vec3 q){
  float s=uTime*SPD; int k=int(floor(s)); float f=fract(s), e=0.;
  for(int i=0;i<9;i++){
    int ia=((k-i)%NP+NP)%NP;
    vec3 a=PTH[ia]*GR, b=PTH[(ia+1)%NP]*GR; if(i==0) b=mix(a,b,f);
    vec3 pa=q-a, ba=b-a; float h=sat(dot(pa,ba)/max(dot(ba,ba),1e-6)); vec3 dd=pa-ba*h;
    float along=i==0?(1.-h)*f:f+float(i-1)+(1.-h);
    e=max(e,exp(-dot(dd,dd)/.0012)*exp(-along*DECAY));
  }
  return e; }
vec3 shadeMesh(vec3 p, vec3 rd, vec3 hw){
  vec3 n=meshN(p), q=toObj(p);
  float node=step(length(fold(q)-FV),.05)+step(length(fold(q)-FE),.05)+step(length(fold(q)-FC),.05);
  vec3 alb=mix(vec3(.07,.067,.064),vec3(.3,.29,.275),sat(node));
  float dif=sat(dot(n,LDIR)), amb=.55+.45*n.y;
  float rim=pow(1.-sat(dot(n,-rd)),3.);
  vec3 col=alb*(SUNC*dif*2.6+SKYA*amb*1.6)+SUNC*pow(sat(dot(n,normalize(LDIR-rd))),36.)*.35+HAZE*rim*.5;
  vec3 dl=hw-p; col+=COPPER*1.6*sat(dot(n,normalize(dl))*.7+.3)/(1.+dot(dl,dl)*14.);
  col+=COPPER*(trail(q)*3.2);
  return col; }
void main(){
  RA=uTime*.07+.4; RB=.38; DECAY=mix(1.4,.42,bt(1.));
  vec3 ro=uRo, rd=camRay(gl_FragCoord.xy);
  vec3 hw=toWorld(headObj());
  float tm=meshMarch(ro,rd);
  float tw=rd.y<-1e-4?-ro.y/rd.y:1e5;
  vec3 col; float t;
  if(tm<tw&&tm<1e4){ t=tm; col=shadeMesh(ro+rd*tm,rd,hw); }
  else if(tw<1e4){
    t=tw; vec3 p=ro+rd*tw;
    vec2 o=vec2(uTime*.03,uTime*.05), rp=p.xz*vec2(1.4,3.2); float e=.05;
    float h0=fbm3o(rp+o), hx=fbm3o(rp+o+vec2(e,0.)), hz=fbm3o(rp+o+vec2(0.,e));
    vec3 n=normalize(vec3(-(hx-h0)/e*.012,1.,-(hz-h0)/e*.02));
    vec3 rr=reflect(rd,n);
    float fr=.04+.96*pow(1.-max(dot(n,-rd),0.),5.);
    vec3 rc=sky(rr);
    float tr=meshMarch(p,rr);
    if(tr<1e4){ rc=shadeMesh(p+rr*tr,rr,hw); rc=atmos(rc,p,rr,tr); }
    rc+=glowAt(p,rr,hw,tr,.9,1.3);
    col=SEA_DEEP+rc*(.07+.55*fr);
  } else { col=sky(rd); t=TMAX*1.4; }
  col=atmos(col,ro,rd,t);
  col+=glowAt(ro,rd,hw,t,1.,1.2);
  fragColor=vec4(enc(tonemap(col*1.3)),1.);
}`,
    /* a still, deep drone over lapping water; each node the pulse reaches sounds one soft note */
    bed(kit, S) {
      const { amp, chain, src, filt, drone, water, tone, now } = kit;
      const out = amp(0);
      drone(out, [55, 82.41, 110], [.5, .3, .15], { level: .04, cutoff: 300 });
      chain(src('pink'), filt('lowpass', 520), amp(.035), out);
      const wt = water(out, .1);
      let last = -1;
      return { out,
        update(t) {
          wt.tick(); const k = Math.floor(t * SPD);
          if (k !== last) { if (last >= 0 && k > last) { const v = PATH[k % NP], p = GEO.pts[v]; tone(PENTA[v % PENTA.length], now() + .01, { gain: .03, dur: 2.4, pan: Math.max(-.6, Math.min(.6, p[0] * .6)), bright: .5 }); } last = k; }
        },
        beat(b, prev) {
          const w = now();
          if (b === 1 && prev === 0) { tone(146.83, w, { gain: .05, dur: 5 }); tone(220, w + .14, { gain: .045, dur: 5 }); tone(329.63, w + .28, { gain: .035, dur: 5 }); }
          else tone(196, w, { gain: .045 });
        } };
    },
  };
});
})();

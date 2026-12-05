/* Three Categories of AI: this essay's own scenes and sound beds.
   tcai-prism    one beam, the word "AI", split by a glass prism onto three artefacts: a gauge, a working
                 train of wheels and a glimmer far off in the haze.
   tcai-mirage   future magic shimmering on the horizon, and the networks of systems, processes and
                 cultural norms it would stand on (an Ash line drawing).
   tcai-cabinet  a cabinet of named drawers; the label frame over all of them is empty.
   tcai-stick    a composing stick, setting a precise name in metal type.
   Engine conventions: static/visual-essays/engine.js. Authoring guide: docs/visual-essays.md. */
(() => {
'use strict';
const VE = window.VisualEssay;
const add = (a, b) => a.map((v, i) => v + b[i]), mul = (a, k) => a.map(v => v * k);

/* shared GLSL for the object scenes */
const SHAPES = `
float sdCylZ(vec3 l, float r, float h){ vec2 d=abs(vec2(length(l.xy),l.z))-vec2(r,h); return min(max(d.x,d.y),0.)+length(max(d,0.)); }
float sdCylY(vec3 l, float r, float h){ vec2 d=abs(vec2(length(l.xz),l.y))-vec2(r,h); return min(max(d.x,d.y),0.)+length(max(d,0.)); }
float seg2(vec2 p, vec2 a, vec2 b){ vec2 pa=p-a, ba=b-a; float h=sat(dot(pa,ba)/max(dot(ba,ba),1e-8)); return length(pa-ba*h); }
float ell2(vec2 u, vec2 r){ vec2 q=u/r; float l=length(q); vec2 g=q/(r*max(l,1e-4)); return abs(l-1.)/max(length(g),1e-4); }
`;

/* ───────────── 1. the prism: one word, three meanings ───────────── */
VE.define('tcai-prism', (s, L) => {
  const { V3, norm, portrait } = L;
  const R = Math.PI / 180, dir = a => [Math.cos(a * R), 0, Math.sin(a * R)];
  const Y = .45, CAM = [-.6, 0, -3.3];
  const E1 = [-.185, Y, -.02], E2 = [.208, Y, .02];
  const SRC = add(E1, mul(norm([.95, 0, -.31]), -12));
  const AA = -14, AB = 6, AC = 44;
  const GA = add(E2, mul(dir(AA), 1.15)), GB = add(E2, mul(dir(AB), 2.55));
  const GC = add(E2, [Math.cos(AC * R) * 34, .8, Math.sin(AC * R) * 34]);
  const face = (g, a) => norm(add(mul(dir(a), -1), mul(norm([CAM[0] - g[0], 0, CAM[2] - g[2]]), .8)));
  const NA = face(GA, AA), NB = face(GB, AB);
  const RA = [-NA[2], 0, NA[0]], RB = [-NB[2], 0, NB[0]];
  const HB = add(GB, mul(NB, .026));
  let ang = 0, lastT = 0;
  const refs = { ai: add(L.mixv(SRC, E1, .9), [0, .04, 0]), a: add(GA, [0, .2, 0]), b: add(GB, [0, .36, 0]), c: add(GC, [0, 1.1, 0]) };
  return { kind: '3d', grain: .045, vig: .42,
    wref: k => refs[k] || null,
    cam: (t, b, m) => { const P = portrait(), dr = Math.min(t, 90) * .006;
      return P ? { ro: [-.4 + m[0] * .15 + dr, 1.5 + m[1] * .08, -2.05], ta: [1.12 + dr * .5, -.55, .25], f: 1.2 }
        : { ro: [-.6 + m[0] * .3 + dr, 1.55 + m[1] * .12, -3.3], ta: [.62 + dr * .5, .3, .6], f: 1.45 }; },
    uni: (t, b) => { const dt = t - lastT; lastT = t; if (dt > 0 && dt < .25) ang += dt * .5 * L.bt(b, 3); return [ang, 0, 0, 0]; },
    src: L.COMMON + L.LAND_A + SHAPES + `
#define MAXS 96
const vec3 SRC=${V3(SRC)}, E1=${V3(E1)}, E2=${V3(E2)}, GA=${V3(GA)}, GB=${V3(GB)}, GC=${V3(GC)}, HB=${V3(HB)};
const vec3 NA=${V3(NA)}, RA=${V3(RA)}, NB=${V3(NB)}, RB=${V3(RB)};
const vec3 LDIR=normalize(vec3(-.42,.80,.42));
const vec3 KEYC=vec3(.92,.89,.85), HZ=vec3(.024,.023,.022), CUH=vec3(1.,.56,.27);
const float PH=1.0, PR=.34;
vec3 Ba[5]; vec3 Bb[5]; float Bf[5]; float Bo[5];
float sdTri(vec3 p){ vec3 q=p-vec3(0.,PH*.5,0.); vec3 t=vec3(q.x,-q.z,q.y); vec3 a=abs(t);
  return max(a.z-(PH*.5-.012),max(a.x*.866025+t.y*.5,-t.y)-(PR*.5-.012))-.012; }
vec3 toA(vec3 p){ vec3 d=p-GA; return vec3(dot(d,RA),d.y,dot(d,NA)); }
vec3 toB(vec3 p){ vec3 d=p-GB; return vec3(dot(d,RB),d.y,dot(d,NB)); }
float gauge(vec3 p){
  float bs=length(p-GA+vec3(0.,.2,0.)); if(bs>.62) return bs-.5;
  vec3 l=toA(p);
  float d=sdCylZ(l+vec3(0.,0.,.034),.152,.028)-.008;
  d=min(d,length(vec2(length(l.xy)-.158,l.z+.004))-.012);
  d=min(d,sdCylZ(l-vec3(0.,0.,.004),.011,.007));
  vec3 q=p-(GA-NA*.04); float hp=(GA.y-.15)*.5;
  d=min(d,sdCylY(q-vec3(0.,hp-GA.y,0.),.015,hp));
  d=min(d,sdCylY(q-vec3(0.,-.165,0.),.022,.02)-.002);
  d=min(d,sdCylY(q-vec3(0.,.012-GA.y,0.),.085,.012)-.004);
  return d; }
float gprof(vec2 p, float R, float N, float rot){ float a=atan(p.y,p.x)-rot; return (length(p)-R-.024*sat(cos(a*N)*1.7+.3))*.72; }
float wheel(vec3 l, float R, float N, float rot, float th){
  float d=max(gprof(l.xy,R,N,rot),abs(l.z)-th);
  float r=length(l.xy);
  d=max(d,-max(abs(r-R*.57)-R*.27,th-.006-l.z));
  float a=atan(l.y,l.x)-rot; float sg=6.2831853/5.; a=mod(a+sg*.5,sg)-sg*.5;
  d=max(d,-(length(r*vec2(cos(a),sin(a))-vec2(R*.57,0.))-R*.16));
  return min(d,sdCylZ(l-vec3(0.,0.,.004),R*.17,th+.006)-.002); }
const float R1=.19, N1=16., R2=.115, N2=10., TH2=2.35;
float gears(vec3 p){
  float bs=length(p-GB+vec3(0.,.12,0.)); if(bs>.8) return bs-.64;
  vec3 l=toB(p);
  float r1=uK.x;
  vec2 c2=(R1+R2+.026)*vec2(cos(TH2),sin(TH2));
  float r2=-r1*N1/N2+(N1*TH2+3.14159265)/N2+TH2+3.14159265;
  float d=wheel(l,R1,N1,r1,.02);
  d=min(d,wheel(l-vec3(c2,0.),R2,N2,r2,.02));
  vec3 pl=l-vec3(-.09,.05,-.045);
  d=min(d,sdBox(pl,vec3(.21,.17,.006))-.012);
  float lb=GB.y-.12;
  d=min(d,sdCylY(l-vec3(-.25,lb*.5-GB.y,-.045),.012,lb*.5));
  d=min(d,sdCylY(l-vec3(.07,lb*.5-GB.y,-.045),.012,lb*.5));
  d=min(d,sdBox(l-vec3(-.09,.012-GB.y,-.045),vec3(.24,.012,.07))-.004);
  return d; }
float mapO(vec3 p){ return min(gauge(p),gears(p)); }
float map(vec3 p){ return min(mapO(p),sdTri(p)); }
vec3 nrm(vec3 p){ vec2 k=vec2(1.,-1.)*.0009; return normalize(k.xyy*map(p+k.xyy)+k.yyx*map(p+k.yyx)+k.yxy*map(p+k.yxy)+k.xxx*map(p+k.xxx)); }
vec3 nrmT(vec3 p){ vec2 k=vec2(1.,-1.)*.0009; return normalize(k.xyy*sdTri(p+k.xyy)+k.yyx*sdTri(p+k.yyx)+k.yxy*sdTri(p+k.yxy)+k.xxx*sdTri(p+k.xxx)); }
float shadowO(vec3 ro, vec3 Ld){ float r=1., t=.02; for(int i=0;i<22;i++){ float h=mapO(ro+Ld*t); r=min(r,8.*h/t); t+=clamp(h,.02,.3); if(r<.004||t>4.) break; } return sat(r); }
float aoF(vec3 p, vec3 n){ float o=0., w=1.; for(int i=1;i<=4;i++){ float h=.035*float(i); o+=(h-map(p+n*h))*w; w*=.6; } return sat(1.-2.6*o); }
vec2 segGlow(vec3 ro, vec3 rd, vec3 a, vec3 b, float tOcc, float wk){
  vec3 ba=b-a, w=ro-a; float e=dot(rd,ba), f=dot(ba,ba), g=dot(w,rd), h=dot(w,ba);
  if(f<1e-6) return vec2(0.);
  float s=sat((h-g*e)/max(f-e*e,1e-6));
  float tt=max(s*e-g,0.);
  s=sat(dot(w+rd*tt,ba)/f);
  float d=length(w+rd*tt-ba*s);
  if(tt>tOcc) return vec2(0.);
  float wc=(.0042+.001*tt)*wk; float hh=.05*wk;
  return vec2(exp(-d*d/(wc*wc)),hh*hh/(d*d+hh*hh))*exp(-tt*.028); }
vec2 ptG(vec3 ro, vec3 rd, vec3 lp, float tOcc, float w){ vec3 d=lp-ro; float tl=dot(d,rd); if(tl<0.||tl>tOcc+.03) return vec2(0.);
  float a=length(d-rd*tl)/tl; float h=w*w*9.; return vec2(exp(-a*a/(w*w)),h/(a*a+h)); }
vec3 beamsGlow(vec3 ro, vec3 rd, float tOcc, float wk, float hk){
  vec3 acc=vec3(0.);
  for(int i=0;i<5;i++){ if(Bo[i]<.001) continue;
    float k=i<2?.9:.55;
    vec2 g=segGlow(ro,rd,Ba[i],Bb[i],i==1?1e5:tOcc,wk);
    vec3 cc=mix(IVORY*k,CUH*1.5,Bf[i]), hc=mix(IVORY*.06*k,COPPER*1.0,Bf[i]);
    acc+=(cc*g.x+hc*g.y*hk)*Bo[i]; }
  return acc; }
vec3 beamLight(vec3 p, vec3 n){
  vec3 acc=vec3(0.);
  for(int i=0;i<5;i++){ if(Bo[i]<.001) continue;
    vec3 ba=Bb[i]-Ba[i]; float s=sat(dot(p-Ba[i],ba)/max(dot(ba,ba),1e-5)); vec3 dl=Ba[i]+ba*s-p; float d2=dot(dl,dl);
    float k=i<2?.8:.5; vec3 lc=mix(IVORY*k*.32,COPPER*1.9,Bf[i]);
    acc+=lc*Bo[i]*sat(dot(n,dl*inversesqrt(d2+1e-6))*.6+.4)/(1.+d2*16.); }
  return acc; }
vec3 skyC(vec3 rd){ float y=max(rd.y,0.); return mix(HZ,vec3(.0032,.0031,.003),pow(y,.42)); }
vec3 fogit(vec3 c, float t){ return mix(c,HZ,1.-exp(-t*.042)); }
float pool(vec3 p){ return smoothstep(5.,.4,length((p.xz-vec2(1.2,.2))*vec2(.75,1.))); }
vec3 tableLite(vec3 p){ float tex=fbm3o(p.xz*1.7)*.7+vnoise(p.xz*14.)*.3; vec3 alb=vec3(.020,.019,.018)*(.7+.6*tex);
  return alb*(KEYC*LDIR.y*(.35+2.2*pool(p))+vec3(.04)+beamLight(p,vec3(0.,1.,0.))); }
vec3 tableShade(vec3 p, vec3 rd){
  vec3 n=vec3(0.,1.,0.);
  float tex=fbm3o(p.xz*1.7)*.7+vnoise(p.xz*14.)*.3;
  vec3 alb=vec3(.020,.019,.018)*(.7+.6*tex);
  float near=length(p.xz-vec2(1.3,.1))<3.4?1.:0.;
  float sh=near>.5?shadowO(p+n*.002,LDIR):1.;
  float ao=near>.5?aoF(p,n):1.;
  vec3 gq=p+LDIR*(PH*.45/LDIR.y); vec2 tq=vec2(gq.x,-gq.z); float d2=max(abs(tq.x)*.866025+tq.y*.5,-tq.y)-PR*.5;
  sh*=1.-.5*smoothstep(.12,-.04,d2)*smoothstep(PH*1.1/LDIR.y,0.,length(gq-p));
  vec3 c=alb*(KEYC*LDIR.y*sh*(.35+2.2*pool(p))+vec3(.04)*ao)*ao;
  c+=alb*beamLight(p,n)*ao*1.4;
  vec3 rr=reflect(rd,n); float fr=.04+.5*pow(1.-max(dot(n,-rd),0.),5.);
  c+=beamsGlow(p,rr,1e5,9.,.3)*fr*(.55+.45*tex)*.16;
  return c; }
vec3 env(vec3 r){ vec3 c=mix(HZ*.8,vec3(.004),sat(r.y*1.4));
  c+=vec3(.8,.78,.74)*smoothstep(.6,.92,dot(r,normalize(vec3(-.35,.9,.3))))*.9;
  c+=vec3(.5,.49,.47)*smoothstep(.25,.05,abs(atan(r.x,r.z)+2.2))*smoothstep(-.1,.2,r.y)*smoothstep(.75,.3,r.y)*.5;
  c+=vec3(.3,.29,.28)*smoothstep(.2,.04,abs(atan(r.x,r.z)-1.1))*smoothstep(-.05,.15,r.y)*smoothstep(.6,.2,r.y)*.35;
  return c; }
vec3 glassShade(vec3 p, vec3 rd){
  vec3 n=nrmT(p); float ci=max(dot(n,-rd),0.);
  float fr=.04+.96*pow(1.-ci,5.);
  vec3 refl=env(reflect(rd,n));
  vec3 tr=refract(rd,n,1./1.5);
  vec3 q=p-n*.004; float tt=0.;
  for(int i=0;i<10;i++){ float d=-sdTri(q+tr*tt); if(d<.0008) break; tt+=max(d,.004); }
  vec3 pe=q+tr*tt; vec3 ne=nrmT(pe);
  vec3 to=refract(tr,-ne,1.5); if(dot(to,to)<.01) to=reflect(tr,-ne);
  vec3 bc;
  if(to.y<0.){ float tq=-pe.y/to.y; bc=fogit(tableLite(pe+to*tq),tq+3.); } else bc=skyC(to);
  float fIn=sat(1.-bt(1.)+bt(4.));
  vec2 c0=vec2(0.,-PR), c1=vec2(.866025*PR,.5*PR), c2=vec2(-.866025*PR,.5*PR);
  float dv=min(length(p.xz-c0),min(length(p.xz-c1),length(p.xz-c2)));
  vec2 tq=vec2(p.x,-p.z); float d2=max(abs(tq.x)*.866025+tq.y*.5,-tq.y)-PR*.5;
  float edge=exp(-dv*dv/.00018)+exp(-pow(p.y-PH,2.)/.00012)*exp(-d2*d2/.00012);
  vec3 inner=mix(IVORY*.05,COPPER*.22,fIn)*exp(-abs(p.y-E1.y)*5.)*Bo[1];
  return bc*vec3(.78,.77,.75)+refl*fr+vec3(.012)*(1.-ci)+inner+vec3(.085,.082,.078)*edge*(.4+.6*smoothstep(0.,1.,p.y)); }
vec3 objShade(vec3 p, vec3 rd){
  vec3 n=nrm(p); float sh=shadowO(p+n*.004,LDIR); float ao=aoF(p,n);
  vec3 alb=vec3(.07,.066,.062); float spec=.6;
  float fA=bt(1.)*(1.-bt(2.)), fB=bt(3.)*(1.-bt(4.));
  if(gauge(p)<gears(p)){
    vec3 l=toA(p); float r=length(l.xy);
    if(l.z>-.008&&r<.147){
      alb=vec3(.30,.285,.26)*(.92+.08*vnoise(l.xy*90.)); spec=.15;
      float an=atan(l.x,l.y);
      float tk=step(.112,r)*step(r,.136)*step(abs(an),2.36)*step(abs(fract(an/.2356+.5)-.5),.1);
      alb*=1.-.85*tk;
      float na=mix(-2.15,.62,bt(1.))+.035*sin(uTime*2.7)*bt(1.);
      vec2 nd=vec2(sin(na),cos(na));
      float nl=length(l.xy-nd*clamp(dot(l.xy,nd),-.025,.122));
      alb=mix(alb,vec3(.01),smoothstep(.0055,.0028,nl));
    }
  } else {
    alb=vec3(.085,.08,.074);
  }
  vec3 h=normalize(LDIR-rd); float sp=pow(max(dot(n,h),0.),48.)*spec;
  vec3 c=alb*(KEYC*sat(dot(n,LDIR))*sh*(.6+1.4*pool(p))+vec3(.05)*(.6+.4*n.y)*ao)+KEYC*sp*sh*.22;
  c+=alb*beamLight(p,n)*ao*2.2;
  vec3 rr=reflect(rd,n); c+=env(rr)*(.02+.2*pow(1.-max(dot(n,-rd),0.),4.))*spec*ao;
  float sa=exp(-dot(p-GA,p-GA)/.0009)*step(.99,bt(1.)); c+=mix(IVORY*.45,CUH*1.3,fA)*sa;
  float sb=exp(-dot(p-HB,p-HB)/.0009)*step(.99,bt(3.)); c+=mix(IVORY*.45,CUH*1.3,fB)*sb;
  return c; }
void main(){
  vec3 ro=uRo, rd=camRay(gl_FragCoord.xy);
  float p0=smoothstep(.2,2.4,uTime);
  float fIn=sat(1.-bt(1.)+bt(4.)), fA=bt(1.)*(1.-bt(2.)), fC=bt(2.)*(1.-bt(3.)), fB=bt(3.)*(1.-bt(4.));
  Ba[0]=SRC; Bb[0]=mix(SRC,E1,p0); Bf[0]=fIn; Bo[0]=step(.001,p0);
  Ba[1]=E1; Bb[1]=E2; Bf[1]=fIn; Bo[1]=smoothstep(.96,1.,p0);
  Ba[2]=E2; Bb[2]=mix(E2,GA,bt(1.)); Bf[2]=fA; Bo[2]=step(.001,bt(1.));
  Ba[3]=E2; Bb[3]=mix(E2,GC,bt(2.)*bt(2.)); Bf[3]=fC; Bo[3]=step(.001,bt(2.));
  Ba[4]=E2; Bb[4]=mix(E2,HB,bt(3.)); Bf[4]=fB; Bo[4]=step(.001,bt(3.));
  float tP=rd.y<0.?-ro.y/rd.y:1e5;
  float tm=min(tP,40.);
  float t=.05; bool hit=false;
  for(int i=0;i<MAXS;i++){ float d=map(ro+rd*t); if(d<.0006*t){ hit=true; break; } t+=d; if(t>tm) break; }
  vec3 col; float tOcc=tP;
  if(hit){
    vec3 p=ro+rd*t;
    if(sdTri(p)<mapO(p)){ col=glassShade(p,rd); tOcc=1e5; }
    else { col=objShade(p,rd); tOcc=t; }
    col=fogit(col,t);
  } else if(tP<40.){ col=fogit(tableShade(ro+rd*tP,rd),tP); }
  else col=skyC(rd);
  col+=beamsGlow(ro,rd,tOcc,1.,1.);
  vec2 g;
  g=ptG(ro,rd,E1,tOcc+1.,.006); col+=(mix(IVORY*.5,CUH*1.2,fIn)*g.x+mix(IVORY*.03,COPPER*.5,fIn)*g.y)*Bo[1];
  g=ptG(ro,rd,E2,tOcc+1.,.005); col+=(IVORY*.45*g.x+IVORY*.025*g.y)*step(.001,bt(1.));
  g=ptG(ro,rd,GA+NA*.01,tOcc,.01); col+=(mix(IVORY*.35,CUH*.9,fA)*g.x+mix(IVORY*.02,COPPER*.35,fA)*g.y)*step(.99,bt(1.));
  g=ptG(ro,rd,HB+NB*.01,tOcc,.01); col+=(mix(IVORY*.35,CUH*.9,fB)*g.x+mix(IVORY*.02,COPPER*.35,fB)*g.y)*step(.99,bt(3.));
  float gi=bt(2.)*bt(2.)*(.8+.2*sin(uTime*5.3)*sin(uTime*1.7+1.));
  g=ptG(ro,rd,GC,1e5,.0013); col+=(mix(IVORY*1.2,CUH*1.7,fC)*g.x+mix(IVORY*.07,COPPER*.6,fC)*g.y)*gi;
  if(rd.y<0.&&tP<40.){ vec3 pr=ro+rd*tP; vec3 rr=reflect(rd,vec3(0.,1.,0.)); g=ptG(pr,rr,GC,1e5,.006); col+=(mix(IVORY*.25,CUH*.4,fC)*g.x)*gi*.5; }
  fragColor=vec4(enc(tonemap(col*1.25)),1.);
}`,
    bed: (k) => {
      const out = k.amp(0);
      const pad = k.drone(out, [110, 164.81, 246.94], [.5, .28, .12], { level: .036, cutoff: 700 });
      k.lfo(.06, .008, pad.gain);
      const gl = k.amp(.0045); k.chain(gl, k.filt('lowpass', 5200), out);
      [[1318.5, .5], [1321.7, .5], [1975.5, .22], [2637, .08]].forEach(([f, g]) => k.chain(k.osc('sine', f), k.amp(g), gl));
      k.lfo(.11, .003, gl.gain);
      k.chain(k.src('pink'), k.filt('highpass', 5000), k.amp(.004), out);
      let next = 0, rang = false;
      return { out,
        update(t, b) { const n = k.now();
          if (!rang && t > 2.3 && t < 3.5) { rang = true; k.tone(440, n + .02, { gain: .05, dur: 4, bright: 1.6, pan: -.1 }); }
          if (k.bt(b, 3) > .5 && n > next - .1) { const w = Math.max(n + .01, next); k.crackle(w, .45, .045, 3200); next = w + .42; } },
        beat(b, prev) { const n = k.now(); if (b < prev) { k.tone(220, n, { gain: .04 }); return; }
          if (b === 1) k.tone(659.25, n + .05, { gain: .07, dur: 3.5, bright: 1.5, pan: .2 });
          else if (b === 2) { k.tone(987.77, n + .05, { gain: .05, dur: 5, pan: .5 }); k.tone(1318.5, n + .4, { gain: .03, dur: 5.5, pan: .6 }); }
          else if (b === 3) { k.tone(493.88, n + .05, { gain: .07, dur: 3.2, pan: .35 }); k.knock(n + .3, { f: 330, gain: .03, pan: .35 }); }
          else if (b === 4) [329.63, 493.88, 659.25].forEach((f, i) => k.tone(f, n + i * .09, { gain: .05, dur: 4.5, pan: (i - 1) * .3 })); } };
    },
    trim: 2.4,
  };
});

/* ───────────── 2. the mirage: future magic and what it stands on ───────────── */
VE.define('tcai-mirage', (s, L) => ({ kind: '2d', grain: .03, vig: 0,
  rect: (W, H) => W >= H ? { x0: W * .45, y0: H * .1, x1: W * .965, y1: Math.min(H * .87, H - 84) } : { x0: W * .05, y0: H * .42, x1: W * .95, y1: H - 92 },
  src: L.COMMON + L.DIAG + `
const float G=.56, S1=.39, S2=.22, BOT=.04, TX=.70, FX=.15;
float sdBox2(vec2 p, vec2 b){ vec2 d=abs(p)-b; return length(max(d,0.))+min(max(d.x,d.y),0.); }
float ell2(vec2 u, vec2 r){ vec2 q=u/r; float l=length(q); vec2 g=q/(r*max(l,1e-4)); return abs(l-1.)/max(length(g),1e-4); }
float tower(vec2 u){
  float d=sdSeg(u,vec2(-.026,0.),vec2(-.010,.25));
  d=min(d,sdSeg(u,vec2(.026,0.),vec2(.010,.25)));
  d=min(d,sdSeg(u,vec2(-.010,.25),vec2(0.,.35)));
  d=min(d,sdSeg(u,vec2(.010,.25),vec2(0.,.35)));
  d=min(d,ell2(u-vec2(0.,.075),vec2(.085,.012)));
  d=min(d,ell2(u-vec2(0.,.135),vec2(.064,.010)));
  d=min(d,ell2(u-vec2(0.,.19),vec2(.044,.008)));
  d=min(d,abs(sdBox2(u-vec2(-.105,.075),vec2(.022,.075))));
  d=min(d,sdSeg(u,vec2(-.105,.15),vec2(-.105,.195)));
  d=min(d,abs(sdBox2(u-vec2(.098,.055),vec2(.02,.055))));
  d=min(d,abs(sdBox2(u-vec2(.152,.03),vec2(.016,.03))));
  return min(d,sdSeg(u,vec2(-.16,0.),vec2(.185,0.))); }
vec2 jit(vec2 k, float a){ return k+.5+a*(vec2(hash12(k+.7),hash12(k+5.3))-.5); }
void main(){
  vec2 P=gl_FragCoord.xy; float sc=uRes.y/1080.; vec2 q=P2Q(P);
  vec2 O=Q2P(vec2(0.)), TR=Q2P(vec2(1.)); float ph=TR.y-O.y;
  vec3 col=CANVAS;
  float frame=smoothstep(-.05,0.,q.x)*smoothstep(1.05,1.,q.x);
  float land=bt(2.), rev=bt(1.), shim=1.-land;
  float gy=O.y+G*ph;
  vec2 base=vec2(Q2P(vec2(TX,G)).x,gy+mix(.075,0.,land)*ph);
  vec2 u=(P-base)/ph;
  /* heat haze over the far ground */
  for(int i=0;i<3;i++){ float fi=float(i); float fy=gy+(.012+.02*fi)*ph;
    float hz=stroke(abs(P.y-fy),1.*sc)*dashm(P.x+uTime*(8.+5.*fi)*sc+fi*90.*sc,22.*sc,14.*sc)*smoothstep(.4*ph,.1*ph,abs(P.x-base.x));
    col=mix(col,LINE2,hz*.85*(1.-land*.75)); }
  /* the ground, in section */
  col=mix(col,MUTED,stroke(abs(P.y-gy),1.8*sc)*frame*.9);
  float depth=(gy-P.y)/ph;
  if(depth>0.&&depth<.028){ float hh=stroke(abs(fract((P.x+P.y)/(8.*sc))-.5)*8.*sc,1.*sc); col=mix(col,LINE2,hh*.6*frame); }
  /* strata and the networks the tower would need */
  float revD=rev*(G-BOT+.04);
  float y1=O.y+S1*ph, y2=O.y+S2*ph;
  float sl=stroke(abs(P.y-y1),1.*sc)*smoothstep(G-S1,G-S1+.05,revD)+stroke(abs(P.y-y2),1.*sc)*smoothstep(G-S2,G-S2+.05,revD);
  col=mix(col,LINE2,sl*dashm(P.x,10.*sc,7.*sc)*frame);
  float hw=.05+max(depth,0.)*1.05;
  float m=smoothstep(hw,hw-.07,abs(P.x-base.x)/ph)*smoothstep(revD,revD-.05,depth)*step(.034,depth)*smoothstep(BOT-.02,BOT+.04,q.y)*frame;
  if(m>.001){
    if(q.y>S1){
      float cs=.052*ph; vec2 g=(P-vec2(base.x,gy))/cs; vec2 r=floor(g+.5);
      float he=step(.3,hash12(vec2(floor(g.x),r.y)+3.1)), ve=step(.4,hash12(vec2(r.x,floor(g.y))+7.7));
      float net=max(stroke(abs(g.y-r.y)*cs,1.2*sc)*he,stroke(abs(g.x-r.x)*cs,1.2*sc)*ve);
      col=mix(col,MUTED,net*m*.85);
      float nd=max(abs(g.x-r.x),abs(g.y-r.y))*cs, on=step(.3,hash12(r+1.3));
      col=mix(col,CANVAS,sat(3.5*sc-nd+.5)*on*m);
      col=mix(col,IVORY,stroke(abs(nd-3.5*sc),1.2*sc)*on*m);
    } else if(q.y>S2){
      float cs=.075*ph; vec2 g=(P-vec2(base.x,gy))/cs; vec2 c=floor(g); float d=1e5, nd=1e5;
      for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){
        vec2 k=c+vec2(float(i),float(j)); vec2 a=jit(k,.4); float h=hash12(k+9.1);
        d=min(d,sdSeg(g,a,jit(k+vec2(1.,0.),.4)));
        if(h>.3) d=min(d,sdSeg(g,a,jit(k+vec2(1.,h>.65?1.:-1.),.4)));
        nd=min(nd,max(abs(g.x-a.x),abs(g.y-a.y))); }
      col=mix(col,MUTED,stroke(d*cs,1.1*sc)*m*.75);
      col=mix(col,IVORY,sat(3.*sc-nd*cs+.5)*m*.9);
    } else {
      float cs=.034*ph; vec2 g=(P-vec2(base.x,gy))/cs; vec2 c=floor(g); float d=1e5;
      for(int i=-1;i<=0;i++) for(int j=-1;j<=0;j++){
        vec2 k=c+vec2(float(i),float(j)); vec2 a=jit(k,.7);
        d=min(d,sdSeg(g,a,jit(k+vec2(1.,0.),.7)));
        d=min(d,sdSeg(g,a,jit(k+vec2(0.,1.),.7)));
        d=min(d,sdSeg(g,a,jit(k+vec2(1.,1.),.7))); }
      col=mix(col,LINE2,stroke(d*cs,1.*sc)*m*.8*smoothstep(BOT-.02,S2,q.y+.06));
    }
  }
  /* once it stands, the tower's footings reach down into its networks */
  { float ft=1e5; for(int k=-2;k<=2;k++){ float fx=base.x+float(k)*.052*ph; ft=min(ft,sdSeg(P,vec2(fx,gy),vec2(fx,gy-(.035+.02*float(2-abs(k)))*ph))); }
    col=mix(col,IVORY,stroke(ft,1.4*sc)*land*.9); }
  /* the mirage: an inverted, compressed image in the hot air under the tower */
  if(P.y<base.y&&P.y>gy+2.*sc&&shim>.001){
    vec2 ur=vec2(u.x-sin(u.y*300.+uTime*3.)*.005,-u.y*2.8);
    col=mix(col,MUTED,stroke(tower(ur)*ph,1.2*sc)*.45*shim*smoothstep(gy,gy+8.*sc,P.y)); }
  /* the tower, shimmering until it stands on its networks */
  float sx=(sin(u.y*80.+uTime*2.1)*.0016+sin(u.y*210.-uTime*3.3)*.0007)*shim*(.5+.5*smoothstep(.2,0.,u.y));
  float flick=mix(.45+.55*smoothstep(-.3,.7,sin(u.y*150.+uTime*3.5+sin(u.y*40.)*2.)),1.,land);
  col=mix(col,IVORY,stroke(tower(u-vec2(sx,0.))*ph,1.5*sc)*.85*flick*step(-.004,u.y));
  /* their firm, its shallow footing, and its sight line to the glimmer */
  vec2 fb=vec2(Q2P(vec2(FX,G)).x,gy); vec2 v=(P-fb)/ph;
  vec2 tip=base+vec2((sin(.36*80.+uTime*2.1)*.0016)*shim*ph,.375*ph);
  vec2 sa=fb+vec2(0.,.095*ph);
  col=mix(col,MUTED,stroke(sdSeg(P,sa,tip-normalize(tip-sa)*20.*sc),1.1*sc)*dashm(length(P-sa),7.*sc,6.*sc)*.6);
  float fd=abs(sdBox2(v-vec2(0.,.024),vec2(.045,.024)));
  fd=min(fd,min(sdSeg(v,vec2(-.052,.046),vec2(0.,.078)),sdSeg(v,vec2(.052,.046),vec2(0.,.078))));
  fd=min(fd,abs(sdBox2(v-vec2(.018,.013),vec2(.008,.013))));
  col=mix(col,IVORY,stroke(fd*ph,1.5*sc)*.85);
  float rt=min(sdSeg(v,vec2(-.03,-.002),vec2(-.045,-.034)),min(sdSeg(v,vec2(0.,-.002),vec2(.008,-.042)),sdSeg(v,vec2(.03,-.002),vec2(.05,-.03))));
  col=mix(col,IVORY,stroke(rt*ph,1.4*sc)*bt(2.)*.8);
  /* the glimmer: Copper, the one point the argument turns on */
  col=mix(col,COPPER,stroke(abs(length(P-tip)-(12.+1.5*sin(uTime*1.3))*sc),1.3*sc)*.8);
  col=mix(col,COPPER,square(P,tip,5.5*sc));
  fragColor=vec4(enc(col),1.);
}`,
  bed: (k) => {
    const out = k.amp(0);
    const pad = k.drone(out, [55, 82.41, 123.47, 164.81], [.5, .3, .16, .08], { level: .05, cutoff: 420 });
    k.lfo(.045, .015, pad.gain);
    const sh = k.amp(.012); k.chain(k.src('white'), k.filt('bandpass', 6200, 2.2), sh, out);
    k.lfo(.27, .006, sh.gain); k.lfo(.09, .004, sh.gain);
    k.wind(out, { level: .1, base: 280, gust: .35 });
    return { out, update() {},
      beat(b, prev) { const n = k.now(); if (b < prev) { k.tone(196, n, { gain: .04 }); return; }
        if (b === 1) { k.thump(n + .1, { f0: 52, f1: 36, dur: 2.6, gain: .18 }); k.swell(out, n, { gain: .2, cutoff: 200, dur: 3.5 }); k.tone(110, n + .4, { gain: .05, dur: 5, bright: .4 }); k.tone(164.81, n + .7, { gain: .04, dur: 5, bright: .4 }); }
        else if (b === 2) { k.knock(n + .05, { f: 160, gain: .04 }); k.tone(220, n + .15, { gain: .05, dur: 4 }); k.tone(329.63, n + .3, { gain: .04, dur: 4 }); } } };
  },
  trim: 1.3,
}));

/* ───────────── 3. the cabinet: we don't call it AI ───────────── */
VE.define('tcai-cabinet', (s, L) => {
  const { V3, portrait } = L;
  const G0 = [-.69, .15], CS = [.345, .275], FZ = -.28, CT = 1.86;
  const IA = [1, 4], IB = [2, 2], IC = [3, 1];
  const OPEN = [.30, .24, .34];
  const card = (id, o) => [G0[0] + (id[0] + .5) * CS[0], G0[1] + (id[1] + .5) * CS[1] + .048, FZ - o - .024];
  const refs = { cv: card(IA, OPEN[0]), nlp: card(IB, OPEN[1]), audio: card(IC, OPEN[2]), head: [0, CT + .075, -.34] };
  return { kind: '3d', grain: .045, vig: .42,
    wref: k => refs[k] || null,
    cam: (t, b, m) => { const P = portrait(), dr = Math.min(t, 90) * .005;
      return P ? { ro: [-1.2 + m[0] * .2 + dr, 2.05 + m[1] * .1, -2.55], ta: [.08 + dr * .4, -.4, 0], f: 1.3 }
        : { ro: [-2.25 + m[0] * .35 + dr, 1.95 + m[1] * .15, -3.55], ta: [-.62 + dr * .4, .98, 0], f: 1.75 }; },
    src: L.COMMON + L.LAND_A + SHAPES + `
#define MAXS 110
const float CW=1.5, CT=${L.F(CT)}, CD=.56, PL=.09, FZ=${L.F(FZ)};
const vec2 G0=vec2(${L.F(G0[0])},${L.F(G0[1])}), CS=vec2(${L.F(CS[0])},${L.F(CS[1])}), NC=vec2(4.,6.);
const vec2 IA=vec2(${IA.join('.,')}.), IB=vec2(${IB.join('.,')}.), IC=vec2(${IC.join('.,')}.);
const vec3 LDIR=normalize(vec3(-.55,.72,-.42));
const vec3 KEYC=vec3(.93,.90,.86), HZ=vec3(.022,.021,.020);
float OA, OB, OC; bool SKIPC=false;
float front(vec2 r, float z){
  float d=sdBox(vec3(r,z+.002),vec3(CS*.5-.016,.012))-.004;
  vec3 lf=vec3(r-vec2(0.,.048),z+.018);
  d=min(d,max(sdBox(lf,vec3(.074,.03,.004)),-sdBox(lf,vec3(.063,.021,.01)))-.0012);
  vec3 kq=vec3(r-vec2(0.,-.062),z+.024);
  d=min(d,sdCylZ(kq,.007,.012));
  return min(d,length(kq+vec3(0.,0.,.014))-.016); }
float carcass(vec3 p){
  float d=sdBox(p-vec3(0.,(PL+CT)*.5,0.),vec3(CW*.5,(CT-PL)*.5,CD*.5))-.004;
  vec2 id=clamp(floor((p.xy-G0)/CS),vec2(0.),NC-1.);
  vec2 r=p.xy-(G0+(id+.5)*CS);
  d=max(d,-sdBox(vec3(r,p.z-FZ-.2),vec3(CS*.5-.011,.24)));
  d=min(d,sdBox(p-vec3(0.,CT+.075,-.012),vec3(CW*.5+.035,.075,CD*.5+.03))-.006);
  d=min(d,sdBox(p-vec3(0.,CT+.17,-.012),vec3(CW*.5+.055,.02,CD*.5+.045))-.006);
  return min(d,sdBox(p-vec3(0.,PL*.5,0.),vec3(CW*.5+.02,PL*.5,CD*.5+.015))-.004); }
float header(vec3 p){ vec3 l=p-vec3(0.,CT+.075,-.33);
  return max(sdBox(l,vec3(.25,.052,.006)),-sdBox(l,vec3(.226,.034,.02)))-.0015; }
bool isOpen(vec2 id){ return all(equal(id,IA))||all(equal(id,IB))||all(equal(id,IC)); }
float closedD(vec3 p){
  vec2 id=clamp(floor((p.xy-G0)/CS),vec2(0.),NC-1.);
  vec2 r=p.xy-(G0+(id+.5)*CS);
  if(isOpen(id)){ float dz=max(max((FZ-.056)-p.z,p.z-(FZ+.012)),0.); return length(vec2(max(min(CS.x*.5-abs(r.x),CS.y*.5-abs(r.y)),0.)+.012,dz)); }
  return front(r,p.z-FZ); }
float cardK(vec3 bl, float k, vec2 id, vec3 hs, float fl){
  float zl=bl.z+.18-(k+.5)*.03;
  float hc=.07+.04*hash11(k*1.37+id.x*5.1+id.y*2.3);
  float tab=step(.55,hash11(k*3.1+id.y));
  float d=sdBox(vec3(bl.x,bl.y-fl-hc*.5,zl),vec3(hs.x-.02,hc*.5,.0026));
  return min(d,sdBox(vec3(bl.x-(hash11(k+id.x)-.5)*.16,bl.y-fl-hc-.01,zl),vec3(.026,.01*tab,.0026))); }
float discK(vec3 bl, float k, vec3 hs, float fl){
  float zl=bl.z+.18-(k+.5)*.026;
  return sdCylZ(vec3(bl.x+.04*(hash11(k+3.7)-.5),bl.y-fl-.074,zl),.074,.0045)-.001; }
float openD(vec3 p, vec2 id, float o, float kind){
  vec2 c=G0+(id+.5)*CS;
  vec3 l=vec3(p.xy-c,p.z-FZ+o);
  float bb=sdBox(l-vec3(0.,0.,.19),vec3(CS*.5,.26));
  if(bb>.03) return bb;
  float d=front(l.xy,l.z);
  vec3 hs=vec3(CS.x*.5-.026,CS.y*.5-.042,.205);
  vec3 bl=l-vec3(0.,-.01,.215);
  d=min(d,max(sdBox(bl,hs),-sdBox(bl-vec3(0.,.012,0.),hs-vec3(.011,0.,.011))));
  float fl=-hs.y+.012;
  if(SKIPC) return d;
  if(kind<.5){
    float zz=(bl.z+.18)/.03; float k=clamp(floor(zz),0.,11.), k2=clamp(k+(fract(zz)<.5?-1.:1.),0.,11.);
    d=min(d,min(cardK(bl,k,id,hs,fl),cardK(bl,k2,id,hs,fl)));
  } else {
    float zz=(bl.z+.18)/.026; float k=clamp(floor(zz),0.,13.), k2=clamp(k+(fract(zz)<.5?-1.:1.),0.,13.);
    d=min(d,min(discK(bl,k,hs,fl),discK(bl,k2,hs,fl)));
  }
  return d; }
float map(vec3 p){
  float bs=sdBox(p-vec3(0.,1.04,-.22),vec3(.86,1.08,.56)); if(bs>.12) return bs;
  float d=min(carcass(p),header(p));
  d=min(d,closedD(p));
  d=min(d,openD(p,IA,OA,0.));
  d=min(d,openD(p,IB,OB,0.));
  return min(d,openD(p,IC,OC,1.)); }
vec3 nrm(vec3 p){ vec2 k=vec2(1.,-1.)*.0008; return normalize(k.xyy*map(p+k.xyy)+k.yyx*map(p+k.yyx)+k.yxy*map(p+k.yxy)+k.xxx*map(p+k.xxx)); }
float shadowS(vec3 ro, vec3 Ld){ SKIPC=true; float r=1., t=.012; for(int i=0;i<26;i++){ float h=map(ro+Ld*t); r=min(r,9.*h/t); t+=clamp(h,.012,.2); if(r<.004||t>3.) break; } SKIPC=false; return sat(r); }
float aoF(vec3 p, vec3 n){ SKIPC=true; float o=0., w=1.; for(int i=1;i<=4;i++){ float h=.022*float(i); o+=(h-map(p+n*h))*w; w*=.62; } SKIPC=false; return sat(1.-3.2*o); }
vec3 wood(vec2 uv){ float g=fbm3o(vec2(uv.x*1.3,uv.y*24.)); float g2=vnoise(vec2(uv.x*6.,uv.y*80.));
  return vec3(.058,.050,.043)*(.6+.6*g+.18*g2); }
float typed(vec2 u, float h){ float len=.035+.06*h;
  return smoothstep(.0034,.0018,abs(u.y-.001))*step(-.05,u.x)*step(u.x,-.05+len)*step(.28,fract(u.x*60.+h*7.))*.75; }
vec3 bgC(vec3 rd, vec3 ro){
  float tw=(1.6-ro.z)/max(rd.z,1e-3); vec3 w=ro+rd*tw;
  float spot=exp(-dot((w.xy-vec2(.1,1.2))*vec2(.45,.6),(w.xy-vec2(.1,1.2))*vec2(.45,.6)));
  return HZ*.55+vec3(.032,.031,.03)*spot; }
void main(){
  vec3 ro=uRo, rd=camRay(gl_FragCoord.xy);
  OA=.30*smoothstep(.4,1.5,uTime); OB=.24*smoothstep(1.,2.1,uTime); OC=.34*bt(1.);
  float hd=.25+.75*bt(2.);
  float tF=rd.y<0.?-ro.y/rd.y:1e5;
  float tW=(1.6-ro.z)/max(rd.z,1e-3);
  float tm=min(min(tF,tW),20.);
  float t=.1; bool hit=false;
  for(int i=0;i<MAXS;i++){ float d=map(ro+rd*t); if(d<.0005*t){ hit=true; break; } t+=d; if(t>tm) break; }
  vec3 col;
  vec3 HP=vec3(0.,CT+.075,-.34);
  if(hit){
    vec3 p=ro+rd*t; vec3 n=nrm(p);
    float sh=shadowS(p+n*.003,LDIR), ao=aoF(p,n);
    float dc=carcass(p), dh=header(p), dd=closedD(p), da=openD(p,IA,OA,0.), db=openD(p,IB,OB,0.), dx=openD(p,IC,OC,1.);
    float dm=min(min(min(dc,dh),dd),min(min(da,db),dx));
    vec3 alb; float spec=.12; vec3 em=vec3(0.);
    vec2 id=clamp(floor((p.xy-G0)/CS),vec2(0.),NC-1.); vec2 r=p.xy-(G0+(id+.5)*CS); float zf=p.z-FZ;
    if(da==dm){ id=IA; zf+=OA; } else if(db==dm){ id=IB; zf+=OB; } else if(dx==dm){ id=IC; zf+=OC; }
    r=p.xy-(G0+(id+.5)*CS);
    vec2 uv=abs(n.x)>.6?vec2(p.z*3.,p.y*.5)+id*.37:vec2(p.x,p.y+p.z*.3)+id*.37;
    alb=wood(uv);
    if(dh==dm){ alb=COPPER*.14+vec3(.02); spec=.9; em=COPPER*(.06+.42*hd*hd); }
    else if(dm!=dc){
      vec2 lf=r-vec2(0.,.048);
      bool onFront=zf<-.012&&abs(lf.x)<.0755&&abs(lf.y)<.0315;
      if(onFront&&(abs(lf.x)>.062||abs(lf.y)>.020)){ alb=vec3(.13,.125,.118); spec=.8; }
      else if(onFront){ float h=hash12(id+2.7); alb=vec3(.36,.345,.32)*(.9+.1*vnoise(lf*200.)); alb=mix(alb,vec3(.07),typed(lf,h)*.7); spec=.05; }
      else if(length(r-vec2(0.,-.062))<.02&&zf<-.016){ alb=vec3(.09,.086,.08); spec=1.; }
      else if(dx==dm&&zf>.03&&abs(r.x)<CS.x*.5-.04){ alb=vec3(.02,.019,.018); spec=.7; }
    }
    /* index cards inside the open drawers: pale paper */
    if((da==dm||db==dm)&&zf>.03){ float inner=step(abs(r.x),CS.x*.5-.04); alb=mix(alb,vec3(.34,.325,.30)*(.85+.15*vnoise(p.xz*300.)),inner); spec=.05; }
    vec3 h=normalize(LDIR-rd); float sp=pow(max(dot(n,h),0.),spec>.5?60.:18.)*spec;
    col=alb*(KEYC*sat(dot(n,LDIR))*sh*2.1+vec3(.05,.049,.048)*(.55+.45*n.y)*ao+vec3(.018)*sat(-n.x)*ao)+KEYC*sp*sh*.35;
    vec3 dl=HP-p; float d2=dot(dl,dl);
    col+=alb*COPPER*hd*1.6*sat(dot(n,dl*inversesqrt(d2+1e-5)))/(1.+d2*22.);
    col=col*mix(.75,1.,ao)+em;
  } else if(tF<tW&&tF<20.){
    vec3 p=ro+rd*tF; vec3 n=vec3(0.,1.,0.);
    float sh=shadowS(p+n*.002,LDIR), ao=aoF(p,n);
    float g=fbm3o(vec2(p.x*.8,p.z*9.));
    vec3 alb=vec3(.026,.024,.022)*(.7+.5*g);
    float spot=smoothstep(3.6,.4,length((p.xz-vec2(-.3,-.9))*vec2(.7,1.)));
    col=alb*(KEYC*LDIR.y*sh*(.4+2.4*spot)+vec3(.035)*ao)*ao;
  } else col=bgC(rd,ro);
  float tt=hit?t:min(tF,tW);
  col=mix(col,HZ,1.-exp(-tt*.035));
  vec2 gg=vec2(0.); { vec3 d=HP-ro; float tl=dot(d,rd); float a=length(d-rd*tl)/tl; gg.y=.0004/(a*a+.0004); }
  col+=COPPER*gg.y*.09*hd*hd;
  fragColor=vec4(enc(tonemap(col*1.3)),1.);
}`,
    bed: (k) => {
      const out = k.amp(0);
      k.chain(k.src('brown'), k.filt('lowpass', 140), k.amp(.12), out);
      k.chain(k.src('pink'), k.filt('bandpass', 900, .5), k.amp(.006), out);
      const slide = (w, dur, p, open = true) => {
        const bp = k.filt('bandpass', 380, 3), g = k.amp(0); k.chain(k.src('pink', w + dur + .4), bp, g, k.pan(p), out);
        bp.frequency.setValueAtTime(open ? 300 : 520, w); bp.frequency.linearRampToValueAtTime(open ? 560 : 300, w + dur);
        g.gain.setValueAtTime(0, w); g.gain.linearRampToValueAtTime(.55, w + .08); g.gain.setValueAtTime(.55, w + dur * .7); g.gain.linearRampToValueAtTime(0, w + dur);
        const g2 = k.amp(0); k.chain(k.src('brown', w + dur + .4), k.filt('lowpass', 260), g2, out);
        g2.gain.setValueAtTime(0, w); g2.gain.linearRampToValueAtTime(.3, w + .1); g2.gain.linearRampToValueAtTime(0, w + dur);
        k.knock(w + dur, { f: 120 + k.R() * 30, gain: .05, pan: p });
      };
      const fired = [false, false];
      return { out,
        update(t) { const n = k.now();
          if (!fired[0] && t > .35 && t < 1.2) { fired[0] = true; slide(n + .02, 1, .1); }
          if (!fired[1] && t > .95 && t < 1.8) { fired[1] = true; slide(n + .02, 1, .25); } },
        beat(b, prev) { const n = k.now();
          if (b === 1 && prev === 0) slide(n + .05, 1.2, .45);
          else if (b === 0 && prev === 1) slide(n + .05, 1.1, .45, false);
          else if (b === 2 && prev < 2) { k.tone(587.33, n + .25, { gain: .05, dur: 4.5 }); k.tone(880, n + .4, { gain: .035, dur: 4.5 }); }
          else k.tone(196, n, { gain: .035 }); } };
    },
    trim: 2.3,
  };
});

/* ───────────── 4. the composing stick: setting a precise name ───────────── */
VE.define('tcai-stick', (s, L) => {
  const { portrait } = L;
  const N = 24, SPACES = [7, 15];
  const placed = (t, b) => Math.min(10, t * 4) + 8 * L.bt(b, 1) + 6 * Math.min(1, L.bt(b, 2) * 1.25);
  const lockOf = b => L.smooth(.8, 1, L.bt(b, 2));
  return { kind: '3d', grain: .045, vig: .42,
    cam: (t, b, m) => { const P = portrait(), dr = Math.min(t, 90) * .0025;
      return P ? { ro: [.15 + m[0] * .04 + dr, .9 + m[1] * .03, -.9], ta: [.3 + dr, 0, -.6], f: 1.25 }
        : { ro: [-.05 + m[0] * .08 + dr, .95 + m[1] * .05, -1.0], ta: [.14 + dr, .08, .05], f: 1.22 }; },
    src: L.COMMON + L.LAND_A + SHAPES + `
#define MAXS 110
const float SW=.05, SB=.08, SH=.22, SHO=.205, NCF=${N}., LL=${N}.*.05;
const vec3 LDIR=normalize(vec3(-.45,.8,-.4));
const vec3 CUD=normalize(vec3(.8,.3,-.45));
const vec3 KEYC=vec3(.92,.89,.85), HZ=vec3(.022,.021,.020);
const vec4 LS[4]=vec4[4](vec4(.62,0.,.24,.35),vec4(.86,0.,.34,-.5),vec4(1.1,0.,.22,1.75),vec4(1.32,0.,.38,.9));
float PL_, LK;
bool isSp(float i){ return i==${SPACES[0]}.||i==${SPACES[1]}.; }
float glyph(vec2 u, float id){
  /* an abstract, letter-like mark: two or three strokes between points of a 3 x 3 lattice, sometimes a ring */
  vec2 s=vec2(SW*.26,SB*.3);
  float d=1e5;
  for(int k=0;k<3;k++){
    float h=hash11(id*7.31+float(k)*13.7+.5);
    if(k==2&&h<.45) break;
    vec2 a=vec2(floor(hash11(h*91.7)*2.99)-1.,floor(hash11(h*53.3)*2.99)-1.);
    vec2 b=vec2(floor(hash11(h*17.9)*2.99)-1.,floor(hash11(h*29.1)*2.99)-1.);
    if(a==b) b=-a+vec2(0.,step(.5,h)*2.-1.)*step(dot(a,a),.1);
    d=min(d,seg2(u,a*s,b*s));
  }
  if(hash11(id*3.3+.9)>.72) d=min(d,ell2(u-vec2(0.,(hash11(id+4.)>.5?.4:-.4))*s,abs(vec2(.75,.45)*s)));
  return d-SW*.055; }
float sortAt(vec3 p, float i, bool face){
  float pi=sat(PL_-i);
  if(pi<=0.) return max(p.x-ceil(PL_)*SW,0.)+.004;
  float lift=1.-pi; lift=lift*lift*.3;
  vec3 l=vec3(p.x-(i+.5)*SW,p.y-lift,p.z);
  bool sp=isSp(i);
  float top=sp?SH*.7:SHO;
  float d=sdBox(l-vec3(0.,top*.5,0.),vec3(SW*.5-.0015,top*.5,SB*.5-.0015))-.001;
  if(face&&!sp&&l.y>SHO-.012) d=min(d,max(glyph(l.xz,i),abs(l.y-(SHO+.0075))-.0075));
  return d; }
float sorts(vec3 p){
  float bb=sdBox(p-vec3(LL*.5,.25,0.),vec3(LL*.5+.01,.27,SB*.5)); if(bb>.03) return bb;
  float fi=floor(p.x/SW), i=clamp(fi,0.,NCF-1.);
  float d=sortAt(p,i,true);
  float j=clamp(fi+(fract(p.x/SW)<.5?-1.:1.),0.,NCF-1.);
  if(j!=i) d=min(d,sortAt(p,j,false));
  /* the nicks line up along the front of the line */
  return max(d,-(length(vec2(p.y-.062,p.z+SB*.5))-.0065)); }
float stick(vec3 p){
  float bb=sdBox(p-vec3(LL*.5+.06,.08,-.03),vec3(LL*.5+.22,.13,.12)); if(bb>.05) return bb;
  float d=sdBox(p-vec3(LL*.5+.055,-.009,-.032),vec3(LL*.5+.135,.009,.0875))-.0015;
  d=min(d,sdBox(p-vec3(LL*.5+.055,.062,.048),vec3(LL*.5+.135,.062,.007))-.0015);
  d=min(d,sdBox(p-vec3(-.042,.07,-.032),vec3(.038,.07,.0875))-.003);
  float K=LL+.003+.12*(1.-LK);
  vec3 kq=p-vec3(K+.032,.06,-.036);
  d=min(d,sdBox(kq,vec3(.032,.06,.08))-.003);
  d=min(d,sdCylY(kq-vec3(0.,.068,-.02),.019,.01)-.002);
  float a=mix(-1.1,0.,LK); vec3 lq=kq-vec3(0.,.082,-.02); lq.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*lq.xz;
  return min(d,sdBox(lq-vec3(.065,0.,0.),vec3(.065,.005,.011))-.003); }
float loose(vec3 p){
  float bb=sdBox(p-vec3(.97,0.,.3),vec3(.5,.06,.2)); if(bb>.05) return bb;
  float d=1e5;
  for(int i=0;i<4;i++){ vec3 q=p-vec3(LS[i].x,-.018+SW*.5,LS[i].z); float c=cos(LS[i].w), s=sin(LS[i].w); q.xz=mat2(c,-s,s,c)*q.xz;
    d=min(d,sdBox(q,vec3(SH*.5,SW*.5-.0015,SB*.5-.0015))-.001); }
  return d; }
const vec3 CC=vec3(.66,.14,1.12); const float CA=.38;
vec3 toCase(vec3 p){ vec3 q=p-CC; float c=cos(CA), s=sin(CA); q.yz=mat2(c,s,-s,c)*q.yz; return q; }
float tcase(vec3 p){
  vec3 q=toCase(p);
  float bb=sdBox(q,vec3(.86,.05,.5)); if(bb>.05) return bb;
  float d=sdBox(q,vec3(.8,.03,.44))-.004;
  /* a job case: small boxes on the left, larger ones to the right, some of them double */
  bool left=q.x<-.26;
  vec2 cs=left?vec2(.0783,.08):vec2(.1175,.1257), o=left?vec2(.8,.44):vec2(.26,.44);
  vec2 n=left?vec2(11.,10.):vec2(7.,6.);
  vec2 id=clamp(floor((q.xz+o)/cs),vec2(0.),n);
  vec2 r=q.xz+o-(id+.5)*cs;
  float wide=left?0.:step(.6,hash12(floor(id*vec2(.5,1.))+.5))*step(.5,fract(id.x*.5));
  return max(d,-sdBox(vec3(r.x+wide*cs.x*.5,q.y-.014,r.y),vec3(cs.x*(.5+wide*.5)-.006,.03,cs.y*.5-.006))); }
float map(vec3 p){ return min(min(min(sorts(p),stick(p)),loose(p)),tcase(p)); }
vec3 nrm(vec3 p){ vec2 k=vec2(1.,-1.)*.0005; return normalize(k.xyy*map(p+k.xyy)+k.yyx*map(p+k.yyx)+k.yxy*map(p+k.yxy)+k.xxx*map(p+k.xxx)); }
float shadowS(vec3 ro, vec3 Ld){ float r=1., t=.006; for(int i=0;i<26;i++){ float h=map(ro+Ld*t); r=min(r,10.*h/t); t+=clamp(h,.006,.12); if(r<.004||t>1.5) break; } return sat(r); }
float aoF(vec3 p, vec3 n){ float o=0., w=1.; for(int i=1;i<=4;i++){ float h=.012*float(i); o+=(h-map(p+n*h))*w; w*=.6; } return sat(1.-4.*o); }
vec3 env(vec3 r){ return mix(HZ*.7,vec3(.004),sat(r.y*1.3))+vec3(.7,.68,.65)*smoothstep(.55,.95,dot(r,normalize(vec3(-.3,.9,.2))))*.6; }
void main(){
  vec3 ro=uRo, rd=camRay(gl_FragCoord.xy);
  PL_=min(10.,uTime*4.)+8.*bt(1.)+6.*sat(bt(2.)*1.25);
  LK=smoothstep(.8,1.,bt(2.));
  float tB=rd.y<0.?(-.018-ro.y)/rd.y:1e5;
  float tm=min(tB,12.);
  float t=.05; bool hit=false;
  for(int i=0;i<MAXS;i++){ float d=map(ro+rd*t); if(d<.0003*t){ hit=true; break; } t+=d; if(t>tm) break; }
  vec3 col; float spot;
  if(hit){
    vec3 p=ro+rd*t; vec3 n=nrm(p);
    float ds=sorts(p), dk=stick(p), dc=tcase(p);
    bool isCase=dc<min(min(ds,dk),loose(p));
    float sh=isCase?.85:shadowS(p+n*.002,LDIR), ao=isCase?1.:aoF(p,n);
    vec3 alb; float spec, rough; float cu=0.;
    if(ds<dk&&ds<loose(p)){
      float i=clamp(floor(p.x/SW),0.,NCF-1.);
      float faceY=p.y-(1.-sat(PL_-i))*(1.-sat(PL_-i))*.3;
      alb=vec3(.085,.082,.078)*(.85+.3*vnoise(p.xy*vec2(60.,300.))); spec=.7; rough=40.;
      if(faceY>SHO+.013&&n.y>.6){ alb=vec3(.26,.25,.235); spec=1.; rough=90.; }
      else if(faceY>SHO-.002) { alb=vec3(.016,.015,.014); spec=.3; }
      cu=(faceY>SHO+.013?1.:faceY>SHO-.002?.1:0.)*step(.999,sat(PL_-i))*(.12+.88*LK)*smoothstep(.3,.8,n.y);
    } else if(isCase){
      vec3 q=toCase(p);
      alb=vec3(.034,.03,.026)*(.7+.5*fbm3o(vec2(q.x*2.,q.z*30.))); spec=.15; rough=20.;
      if(q.y<-.0035) alb=mix(vec3(.012,.011,.01),vec3(.05,.048,.045),step(.55,vnoise(q.xz*380.))*.8+.2*vnoise(q.xz*900.));
    } else if(dk<loose(p)){
      alb=vec3(.12,.116,.112)*(.85+.25*vnoise(vec2(p.x*4.,p.z*400.))); spec=.9; rough=55.;
    } else { alb=vec3(.075,.072,.068); spec=.6; rough=30.; }
    spot=smoothstep(1.1,.05,length((p.xz-vec2(.62,-.02))*vec2(.62,1.2)));
    vec3 h=normalize(LDIR-rd); float sp=pow(max(dot(n,h),0.),rough)*spec;
    col=alb*(KEYC*sat(dot(n,LDIR))*sh*(.35+2.*spot)+vec3(.04)*(.55+.45*n.y)*ao)+KEYC*sp*sh*.3*(.4+.6*spot);
    col+=env(reflect(rd,n))*alb*spec*.6*ao;
    vec3 hc=normalize(CUD-rd);
    col=mix(col,col*.22+COPPER*(.45+2.4*alb)*(.6+.4*sat(dot(n,CUD)*2.))+COPPER*pow(max(dot(n,hc),0.),rough)*spec*1.5,cu);
    col*=mix(.6,1.,ao);
  } else if(tB<12.){
    vec3 p=ro+rd*tB; vec3 n=vec3(0.,1.,0.);
    float sh=shadowS(p+n*.002,LDIR), ao=aoF(p,n);
    float g=fbm3o(vec2(p.x*1.2,p.z*14.)); float g2=vnoise(vec2(p.x*9.,p.z*120.));
    vec3 alb=vec3(.03,.027,.024)*(.6+.6*g+.15*g2);
    spot=smoothstep(1.2,.05,length((p.xz-vec2(.62,-.02))*vec2(.62,1.2)));
    col=alb*(KEYC*LDIR.y*sh*(.15+2.6*spot)+vec3(.025)*ao)*ao;
    float near=exp(-pow((p.z+.06)/.12,2.))*step(-.1,p.x)*step(p.x,LL+.2);
    col+=COPPER*alb*near*LK*1.2;
    t=tB;
  } else { col=HZ*.6; t=12.; }
  col=mix(col,HZ,1.-exp(-t*.09-max(t-1.3,0.)*.5));
  fragColor=vec4(enc(tonemap(col*1.3)),1.);
}`,
    bed: (k) => {
      const out = k.amp(0);
      k.chain(k.src('brown'), k.filt('lowpass', 180), k.amp(.12), out);
      k.chain(k.src('pink'), k.filt('highpass', 2500), k.amp(.003), out);
      const click = (w, p) => { k.crackle(w, p, .16, 3800); k.tone(2300 + k.R() * 700, w, { dur: .09, gain: .008, pan: p, bright: 2 }); };
      const scrape = w => { const bp = k.filt('bandpass', 2600, 4), g = k.amp(0); k.chain(k.src('white', w + .8), bp, g, out);
        bp.frequency.setValueAtTime(2200, w); bp.frequency.linearRampToValueAtTime(3400, w + .35);
        g.gain.setValueAtTime(0, w); g.gain.linearRampToValueAtTime(.12, w + .05); g.gain.linearRampToValueAtTime(0, w + .38); };
      let last = null, locked = false;
      return { out,
        update(t, b) { const n = k.now(), P = Math.floor(placed(t, b));
          if (last === null) last = P;
          if (P > last && P - last < 8) for (let i = last; i < P; i++) click(n + .01 + (i - last) * .045, -.4 + (i / N) * .8);
          last = P;
          const lk = lockOf(b);
          if (lk > .5 && !locked) { locked = true; scrape(n); k.knock(n + .36, { f: 520, gain: .05, pan: .4 }); [293.66, 440, 587.33].forEach((f, i) => k.tone(f, n + .6 + i * .1, { gain: .045, dur: 4.5, pan: (i - 1) * .3 })); }
          if (lk < .2) locked = false; },
        beat(b, prev) { if (b < prev) k.tone(220, k.now(), { gain: .035 }); } };
    },
    trim: 2.4,
  };
});
})();

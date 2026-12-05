/* "If it's not mysterious, it's not AI": the essay's own scene types.
   ina-calc   a pocket calculator whose Copper display drains to grey ("just a computation")
   ina-chart  an old chart: applied ML is charted ground; AI sits in the fog past the edge, and the edge keeps moving
   ina-stage  a theatre: the curtain parts on machinery that explains nothing; with house: true, the lights come up on plain products
   ina-tower  the enterprise as a tower: AI only on the board floor, applied ML lit plainly below */
(() => {
'use strict';
const VE = window.VisualEssay;

/* shared GLSL for the 3D scenes */
const H3 = `
float sdRB(vec3 p, vec3 b, float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
vec2 boxHit(vec3 ro, vec3 rd, vec3 c, vec3 b){ vec3 m=1./rd; vec3 n=m*(ro-c); vec3 k=abs(m)*b; vec3 t1=-n-k, t2=-n+k;
  return vec2(max(max(t1.x,t1.y),t1.z),min(min(t2.x,t2.y),t2.z)); }
float sg(vec2 p, vec2 a, vec2 b){ vec2 pa=p-a, ba=b-a; float h=sat(dot(pa,ba)/max(dot(ba,ba),1e-6)); return length(pa-ba*h); }
/* closest angular distance from a ray to a segment, for line glows */
float raySegA(vec3 ro, vec3 rd, vec3 a, vec3 b, out float tl){
  vec3 ba=b-a, oa=ro-a; float bb=dot(ba,ba), rb=dot(rd,ba), ro_=dot(rd,oa), bo=dot(ba,oa);
  float den=bb-rb*rb; float s=den>1e-5?sat((bo-rb*ro_)/den*1.):0.;
  vec3 q=a+ba*s; tl=dot(q-ro,rd); vec3 c=ro+rd*max(tl,0.); return length(q-c)/max(tl,.05); }
float haloA(vec3 ro, vec3 rd, vec3 lp, out float tl){ vec3 d=lp-ro; tl=dot(d,rd); return length(d-rd*tl)/max(tl,.05); }
`;

/* frame a subject: on landscape screens look left of it so it sits right of the copy; on portrait, look below it so it sits above the copy */
function aim(lib, ro, C, right, up) {
  const f = lib.norm(lib.sub(C, ro)), r = lib.norm(lib.cross([0, 1, 0], f)), u = lib.cross(f, r);
  const kr = lib.portrait() ? 0 : right, ku = lib.portrait() ? up : 0;
  return [C[0] - r[0] * kr - u[0] * ku, C[1] - r[1] * kr - u[1] * ku, C[2] - r[2] * kr - u[2] * ku];
}

/* ───────────── the pocket calculator ───────────── */
const KEYSEQ = [12, 9, 8, 18, 16, 11, 10, 17, 14, 12, 23]; // 4 8 7 3 1 × 9 2 6 4 =
const STEP = .42, CYCLE = 16, OFF = 4.1, FAR = [8.2, .12, 12.5];
function calcState(t, b, lib) {
  if (b < .5) return { s: -1, key: -1, press: 0, step: -1, typing: false };
  if (b > 1.5) return { s: 10, key: -1, press: 0, step: -2, typing: false };
  const x = (t + OFF) / STEP, step = Math.floor(x), k = ((step % CYCLE) + CYCLE) % CYCLE, f = x - step;
  const key = k < KEYSEQ.length ? KEYSEQ[k] : -1;
  return { s: Math.min(k, 10), key, press: key >= 0 && f < .4 ? Math.sin(Math.PI * f / .4) : 0, step, typing: true };
}

VE.define('ina-calc', (s, lib) => {
  const C = [-.05, .08, .1];
  const camPos = (t, b, m) => { const az = .55 + Math.min(t, 90) * .0022 + m[0] * .06, el = .41 + m[1] * .03, d = (lib.portrait() ? 4.9 : 5.0) - b * .08;
    return [C[0] - Math.sin(az) * Math.cos(el) * d, C[1] + Math.sin(el) * d, C[2] - Math.cos(az) * Math.cos(el) * d]; };
  return { kind: '3d', grain: .045, vig: .42,
    cam: (t, b, m) => { const ro = camPos(t, b, m); return { ro, ta: aim(lib, ro, [C[0], C[1] + .25, C[2]], .9, 1.2), f: 2.1 }; },
    wref: k => k === 'far' ? [FAR[0], FAR[1] + .45, FAR[2]] : null,
    uni: (t, b) => { const st = calcState(t, b, lib); return [st.key, st.press, st.s + 1, 1 - lib.bt(b, 2)]; },
    src: lib.COMMON + lib.LAND_A + H3 + `
#define STEPS 80
const vec3 LK=normalize(vec3(.55,.9,.72));
const vec3 KEYC=vec3(.95,.91,.86);
const vec3 DISP=vec3(0.,.26,.84);
const vec3 FARP=vec3(${FAR.join(',')});
const vec2 PC=vec2(-1.85,.95);
const int ND[41]=int[41](1,3,7,8,4,4,6,2,9,4,2,9,4,9,1,6,8,3,2,9,2,2,6,4,7,9,9,7,5,8,3,4,4,8,9,3,4,4,1,5,4);
const int NO[7]=int[7](0,5,9,15,21,26,32); const int NL[7]=int[7](5,4,6,6,5,6,9); const int NS[7]=int[7](0,0,0,1,2,3,0);
const float RV[7]=float[7](.50,.38,.22,.10,-.02,-.14,-.31);
const vec4 SG[7]=vec4[7](vec4(-.2,.5,.2,.5),vec4(.27,.43,.27,.07),vec4(.27,-.07,.27,-.43),vec4(-.2,-.5,.2,-.5),vec4(-.27,-.07,-.27,-.43),vec4(-.27,.43,-.27,.07),vec4(-.2,0.,.2,0.));
const int DA[5]=int[5](4,8,7,3,1); const int DB[4]=int[4](9,2,6,4); const int DP[9]=int[9](4,5,1,4,4,3,9,8,4);
const int KG[24]=int[24](20,20,20,20,21,22,23,24,7,8,9,30,4,5,6,31,1,2,3,32,0,0,33,34);
int SEGS(int d){ return d==0?63:d==1?6:d==2?91:d==3?79:d==4?102:d==5?109:d==6?125:d==7?7:d==8?127:d==9?111:d==21?57:0; }
vec2 digitD(vec2 p, int d){ p.x-=p.y*.1; int m=SEGS(d); vec2 r=vec2(9.);
  for(int i=0;i<7;i++){ float s=sg(p,SG[i].xy,SG[i].zw); if(((m>>i)&1)==1) r.x=min(r.x,s); else r.y=min(r.y,s); } return r; }
int dig(int r, int s){
  if(s<0) return r==0?0:-1;
  if(s<=5){ int n=min(s+1,5); return r<n?DA[n-1-r]:-1; }
  if(s<=9){ int n=s-5; return r<n?DB[n-1-r]:-1; }
  return r<9?DP[8-r]:-1; }
/* a printed key glyph, distance in glyph units */
float glyph(vec2 p, int c){
  if(c<10||c==21) return digitD(p,c).x;
  if(c==30) return min(sg(p,vec2(-.25,-.3),vec2(.25,.3)),sg(p,vec2(-.25,.3),vec2(.25,-.3)));
  if(c==31) return sg(p,vec2(-.28,0.),vec2(.28,0.));
  if(c==32||c==22) return min(sg(p,vec2(-.28,0.),vec2(.28,0.)),sg(p,vec2(0.,-.28),vec2(0.,.28)));
  if(c==34) return min(sg(p,vec2(-.28,.13),vec2(.28,.13)),sg(p,vec2(-.28,-.13),vec2(.28,-.13)));
  if(c==33) return length(p+vec2(0.,.38))-.04;
  if(c==24) return min(sg(p,vec2(-.28,0.),vec2(.28,0.)),min(length(p-vec2(0.,.24)),length(p+vec2(0.,.24)))-.03);
  if(c==23) return min(sg(p,vec2(-.22,-.32),vec2(.22,.32)),min(length(p-vec2(-.2,.22)),length(p-vec2(.2,-.22)))-.04);
  return sg(p,vec2(-.18,0.),vec2(.18,0.)); }
float bodyD(vec3 p){ float d=sdRB(p-vec3(0.,.085,0.),vec3(.80,.085,1.25),.07); return max(d,-sdBox(p-vec3(0.,.17,.84),vec3(.60,.018,.16))); }
vec3 keyCell(vec3 p){ float ci=clamp(floor((p.x+.66)/.33),0.,3.); float rj=clamp(floor((.5425-p.z)/.285),0.,5.); return vec3(-.495+.33*ci,.40-.285*rj,rj*4.+ci); }
float keyD(vec3 p, vec3 k){ float pr=abs(k.z-uK.x)<.5?uK.y:0.; return sdRB(p-vec3(k.x,.192-pr*.022,k.y),vec3(.125,.028,.10),.032); }
float mapD(vec3 p){ return min(bodyD(p),keyD(p,keyCell(p))); }
vec3 calcN(vec3 p){ vec2 e=vec2(.0008,-.0008);
  return normalize(e.xyy*mapD(p+e.xyy)+e.yyx*mapD(p+e.yyx)+e.yxy*mapD(p+e.yxy)+e.xxx*mapD(p+e.xxx)); }
float shadowC(vec3 ro, vec3 rd){ vec2 bh=boxHit(ro,rd,vec3(0.,.12,0.),vec3(.84,.13,1.29)); if(bh.x>bh.y||bh.y<0.) return 1.;
  float res=1., t=max(bh.x,.004); for(int i=0;i<26;i++){ float h=mapD(ro+rd*t); res=min(res,9.*h/t); t+=clamp(h,.01,.12); if(res<.002||t>bh.y) break; } return sat(res); }
float aoC(vec3 p, vec3 n){ float o=0., s=1.; for(int i=1;i<=4;i++){ float h=.022*float(i*i); o+=(h-mapD(p+n*h))*s; s*=.55; } return sat(1.-o*2.2); }
float pool(vec3 p){ vec2 d=p.xz-vec2(-.35,.35); return .25+.75*exp(-dot(d,d)*.13); }
vec3 lightAll(vec3 p, vec3 n, vec3 v, vec3 alb, float gl, float spk, float sh, float occ, float g){
  float ord=1.-g, kI=mix(.42,1.15,ord)*pool(p);
  float dif=sat(dot(n,LK))*sh; vec3 h=normalize(LK+v);
  float sp=pow(sat(dot(n,h)),gl)*spk*sh*(gl+8.)/40.;
  vec3 c=alb*(KEYC*dif*kI*2.4+vec3(.05,.048,.046)*(.45+.55*n.y)*occ*mix(.45,2.2,ord))+KEYC*sp*kI;
  vec3 LF=normalize(vec3(-.65,.75,-.6)); c+=alb*KEYC*sat(dot(n,LF))*ord*.85*occ*pool(p);
  vec3 dl=DISP-p; float dd=dot(dl,dl); c+=alb*COPPER*g*(sat(dot(n,normalize(dl)))*.8+.2)*3.2/(1.+dd*18.);
  return c; }
/* the paper beside it: the same multiplication, done by hand */
float ink(vec2 q){
  float d=9.;
  int r=0; float best=9.;
  for(int i=0;i<7;i++){ float e=abs(q.y-RV[i]); if(e<best){ best=e; r=i; } }
  if(best<.05){
    float cw=.06, x1=.40-float(NS[r])*cw, v=RV[r];
    float ci=floor((x1-q.x)/cw);
    if(ci>=0.&&ci<float(NL[r])){
      vec2 lc=vec2(x1-(ci+.5)*cw,v);
      float h=hash12(vec2(ci,float(r)));
      vec2 lp=(q-lc)/vec2(cw*.9,.08);
      lp.x+=.07*sin(lp.y*5.+h*6.)-lp.y*.18; lp*=1.+.12*(h-.5);
      d=digitD(lp,ND[NO[r]+int(ci)]).x*.06;
    }
    if(r==1){ vec2 lp=(q-vec2(x1-4.6*cw,v))/.08; d=min(d,min(sg(lp,vec2(-.2,-.25),vec2(.2,.25)),sg(lp,vec2(-.2,.25),vec2(.2,-.25)))*.08); }
  }
  d=min(d,sg(q,vec2(.02,.30),vec2(.44,.30)));
  d=min(d,sg(q,vec2(-.18,-.225),vec2(.44,-.225)));
  return d; }
vec3 deskShade(vec3 p, vec3 rd, float g, float tp){
  vec3 n=vec3(0.,1.,0.), v=-rd;
  float gr=fbm(p.xz*vec2(1.2,9.)+3.)*.6+vnoise(p.xz*30.)*.4;
  vec3 alb=vec3(.020,.019,.018)*(.75+.5*gr);
  float glv=24.;
  vec2 pq=p.xz-PC; float ca=cos(-.32), sa=sin(-.32); pq=vec2(ca*pq.x-sa*pq.y,sa*pq.x+ca*pq.y);
  float paper=step(abs(pq.x),.56)*step(abs(pq.y),.75);
  if(paper>.5){
    alb=vec3(.30,.288,.27)*(.92+.08*vnoise(pq*40.));
    float rule=sat(.9-abs(fract(pq.y/.065)-.5)*.065/max(fwidth(pq.y),1e-5))*.15;
    float id=ink(pq); float iw=max(fwidth(pq.x),1e-4);
    alb=mix(alb,vec3(.035,.033,.031),sat((.0045-id)/iw+.5)*.85+rule);
    glv=6.;
  }
  float r=length(p.xz);
  float sh=r<3.2?shadowC(p+n*.002,LK):1.;
  float occ=r<2.2?aoC(p,n):1.;
  vec3 c=lightAll(p,n,v,alb,glv,paper>.5?.05:.12,sh,occ,g);
  vec2 fd=p.xz-FARP.xz; c+=alb*COPPER*bt(3.)*9.*exp(-dot(fd,fd)*.35);
  return c; }
vec3 dispShade(vec3 p, vec3 v, float g){
  float cw=.102, x0=-.51;
  float k=clamp(floor((p.x-x0)/cw),0.,9.);
  vec2 dp=vec2((p.x-(x0+(k+.5)*cw))/cw,(p.z-.84)/.17);
  int s=int(uK.z+.5)-1; int d=dig(9-int(k),s);
  vec2 sd=d>=0?digitD(dp*vec2(1.6,1.),d):vec2(9.,digitD(dp*vec2(1.6,1.),8).y);
  float fw=max(fwidth(dp.y),1e-4)*1.2, w=.075;
  float lit=sat((w-sd.x)/fw+.5), ghost=sat((w-sd.y)/fw+.5);
  float core=sat((w*.45-sd.x)/fw+.5);
  vec3 glass=vec3(.0025)+COPPER*.02*g;
  glass=mix(glass,COPPER*(4.+5.*core)+vec3(1.,.55,.25)*core*1.2,lit*g);
  glass+=COPPER*ghost*(1.-lit)*.035*g;
  vec3 lcd=vec3(.095,.093,.088)*(1.2*pool(p)+.4);
  lcd=mix(lcd,vec3(.010,.010,.009),lit*.92);
  lcd=mix(lcd,lcd*.86,ghost*(1.-lit));
  vec3 c=mix(glass,lcd,1.-g);
  float fr=.03+.5*pow(1.-sat(v.y),5.);
  c+=KEYC*fr*.05*pool(p);
  return c; }
void main(){
  vec3 ro=uRo, rd=camRay(gl_FragCoord.xy);
  float g=uK.w, ord=1.-g;
  float t=1e5; bool hit=false;
  vec2 bh=boxHit(ro,rd,vec3(0.,.12,0.),vec3(.84,.13,1.29));
  if(bh.x<bh.y&&bh.y>0.){
    float tt=max(bh.x,0.);
    for(int i=0;i<STEPS;i++){ float d=mapD(ro+rd*tt); if(d<.0004*tt+.0002){ t=tt; hit=true; break; } tt+=d*.85; if(tt>bh.y) break; }
  }
  float tp=rd.y<0.?ro.y/(-rd.y):1e5;
  vec3 bg=mix(vec3(.0035,.0033,.0032),vec3(.016,.0155,.015),ord)*(1.+.6*sat(1.-abs(rd.y)*3.));
  vec3 col=bg; float tf=60.;
  if(hit&&t<tp){
    vec3 p=ro+rd*t; vec3 n=calcN(p); vec3 v=-rd;
    float sh=shadowC(p+n*.003,LK), occ=aoC(p,n);
    vec3 kc=keyCell(p);
    float dk=keyD(p,kc), db=bodyD(p);
    bool glassHit=db<dk&&abs(p.x)<.6&&abs(p.z-.84)<.16&&p.y<.162;
    if(glassHit){ col=dispShade(p,v,g); }
    else if(dk<db){
      int id=int(kc.z+.5); int gc=KG[id];
      float ci=mod(kc.z,4.), rj=floor(kc.z/4.);
      vec3 alb=rj<1.5?vec3(.045,.043,.041):ci>2.5?vec3(.028,.027,.026):vec3(.068,.065,.062);
      if(id==23) alb=vec3(.10,.096,.09);
      vec2 kp=(p.xz-kc.xy)/.105;
      float gd=glyph(kp*vec2(1.25,1.),gc); float gw=max(fwidth(kp.x),1e-4);
      alb=mix(alb,vec3(.30,.29,.27),sat((.055-gd)/gw+.5)*step(.75,n.y)*.7);
      col=lightAll(p,n,v,alb,48.,.45,sh,occ,g);
    } else {
      float tex=vnoise(p.xz*60.)*.5+.5;
      vec3 alb=vec3(.026,.025,.024)*(.9+.2*tex);
      col=lightAll(p,n,v,alb,32.,.3,sh,occ,g);
    }
    tf=t;
  } else if(tp<60.){
    vec3 p=ro+rd*tp; col=deskShade(p,rd,g,tp); tf=tp;
  }
  col=mix(col,bg,1.-exp(-max(tf-4.,0.)*.06));
  float tl, a=raySegA(ro,rd,vec3(-.5,.17,.84),vec3(.5,.17,.84),tl);
  float occd=(hit&&t<tl-.05)?.35:1.;
  col+=COPPER*g*(.0009/(a*a+.0009)*.22+exp(-a*a/.0016)*.05)*occd;
  float far=bt(3.);
  float fa=haloA(ro,rd,FARP+vec3(0.,.12,0.),tl);
  col+=(COPPER*(exp(-fa*fa/.00002)*3.+.00012/(fa*fa+.00012)*.4)+vec3(1.,.6,.3)*exp(-fa*fa/.000004)*.8)*far*(tf>tl-1.?1.:0.);
  fragColor=vec4(enc(tonemap(col*1.25)),1.);
}`,
    trim: 1.7,
    bed(kit, S) {
      const out = kit.amp(0), R = kit.R;
      kit.chain(kit.src('brown'), kit.filt('lowpass', 130, .5), kit.amp(.10), out);
      kit.chain(kit.src('pink'), kit.filt('bandpass', 420, .4), kit.amp(.012), out);
      const wh = kit.amp(0), o = kit.osc('sine', 6850); kit.chain(o, kit.filt('bandpass', 6850, 4), wh, out); kit.lfo(.31, 9, o.frequency);
      const hum = kit.drone(out, [98, 147, 196], [.4, .22, .1], { level: 0, cutoff: 380 });
      const room = kit.amp(0); kit.chain(kit.src('pink'), kit.filt('lowpass', 900, .5), room, out);
      let last = null;
      const click = (w, hi) => { kit.crackle(w, .1, .5, hi ? 3600 : 2900); kit.crackle(w + .055 + R() * .02, .1, .32, hi ? 4200 : 3400); kit.knock(w, { f: hi ? 760 : 620, gain: .012, pan: .1 }); };
      return { out,
        update(t, b) { const st = calcState(t, b), g = 1 - kit.bt(b, 2), n = kit.now();
          wh.gain.setTargetAtTime(.012 * g, n, .25); hum.gain.setTargetAtTime(.04 * g, n, .35); room.gain.setTargetAtTime(.02 * (1 - g), n, .5);
          if (st.typing && st.step !== last && st.key >= 0) click(n + .01, st.key === 23);
          last = st.step; },
        beat(b, prev) { const n = kit.now();
          if (b === 2 && prev < 2) { const ctx = kit.ctx, os = ctx.createOscillator(), g = kit.amp(0), lp = kit.filt('lowpass', 900, 2);
            os.type = 'triangle'; os.frequency.setValueAtTime(520, n); os.frequency.exponentialRampToValueAtTime(70, n + 1.6); kit.chain(os, lp, g, out);
            g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(.05, n + .05); g.gain.exponentialRampToValueAtTime(.0005, n + 1.8); os.start(n); os.stop(n + 1.9); }
          else if (b === 3 && prev < 3) { kit.swell(out, n, { gain: .12, cutoff: 180, dur: 4 }); kit.tone(146.83, n + .3, { gain: .045, dur: 5, pan: .5 }); kit.tone(220, n + .45, { gain: .035, dur: 5, pan: .6 }); }
          else if (b === 1 && prev < 1) kit.tone(293.66, n, { gain: .05, dur: 3 });
          else kit.tone(220, n, { gain: .04 }); } };
    } };
});

/* ───────────── the chart ───────────── */
VE.define('ina-chart', (s, lib) => {
  const EDGE = s.edge || [.585, .585, .775, .89], AX = s.ax || [.70, .70, .86, .955], AY = s.ay || [.36, .36, .62, .40];
  const ROSE = s.rose || [.50, .80];
  return { kind: '2d', grain: .03, vig: .12,
    rect: (W, H) => W < H ? { x0: W * .06, y0: H * .40, x1: W * .94, y1: H - 96 } : { x0: W * .05, y0: H * .10, x1: W * .95, y1: H - 86 },
    src: lib.COMMON + lib.DIAG + `
const float W0=.15;
const vec2 ROSE=${lib.V2(ROSE)};
float isl(vec2 p, vec2 c, float r, float h){ vec2 d=(p-c)/r; return h*exp(-dot(d,d)); }
float Hf(vec2 q, float a){
  vec2 p=vec2(q.x*a,q.y);
  vec2 w=p+.07*(vec2(fbm3o(p*4.),fbm3o(p*4.+4.3))-.5);
  float h=0.;
  h=max(h,isl(w,vec2(.19*a,.29),.13,1.0));
  h=max(h,isl(w,vec2(.08*a,.14),.10,.85));
  h=max(h,isl(w,vec2(.30*a,.12),.07,.7));
  h=max(h,isl(w,vec2(.36*a,.47),.06,.7));
  h=max(h,isl(w,vec2(.50*a,.23),.075,.9));
  h=max(h,isl(w,vec2(.70*a,.36),.07,.85));
  h=max(h,isl(w,vec2(.86*a,.62),.065,.8));
  h=max(h,isl(w,vec2(.975*a,.40),.06,.75));
  return h+.035*(fbm(p*15.)-.5); }
float edgeX(float y){ return ${lib.stepsGLSL(EDGE)}+.011*sin(y*11.+1.3)+.02*(vnoise(vec2(y*7.,2.7))-.5); }
void main(){
  vec2 P=gl_FragCoord.xy; float sc=uRes.y/1080.; vec2 q=P2Q(P);
  vec2 O=Q2P(vec2(0.)), TR=Q2P(vec2(1.)), PS=TR-O; float a=PS.x/PS.y;
  sc=max(sc,min(PS.x,PS.y)/900.);
  vec3 col=CANVAS*(1.+.12*vnoise(P*.35));
  float inF=step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.);
  float h=Hf(q,a);
  float E=edgeX(q.y);
  float ch=sat((E-q.x)*PS.x/1.5+.5)*inF;
  /* on wide screens the copy sits over the top left of the chart: keep that water quiet */
  float quiet=a>1.2?1.-.8*smoothstep(.5,.4,q.x)*smoothstep(.5,.62,q.y):1.;
  float land=smoothstep(-.003,.003,h-W0)*inF;
  col=mix(col,CANVAS*2.3,land*(.25+.75*ch));
  float lv=(h-W0)/.13; float fw=max(fwidth(lv),1e-4);
  float cont=stroke(abs(fract(lv+.5)-.5)/fw,1.)*step(0.,h-W0)*step(.5,lv);
  float coast=stroke(abs(h-W0)/max(fwidth(h),1e-5),1.4*sc+.4);
  float wk=(W0-h)/.022, wl=0.;
  if(wk>0.&&wk<3.6){ float fk=max(fwidth(wk),1e-4); wl=stroke(abs(fract(wk+.5)-.5)/fk,.9)*(1.-wk/3.6)*step(.5,wk); }
  vec2 gc=P/(30.*sc), gi=floor(gc); vec2 dpos=(gi+.25+.5*vec2(hash12(gi),hash12(gi+7.1)))*30.*sc;
  float snd=stroke(length(P-dpos),2.3*sc)*step(.62,hash12(gi+3.3))*smoothstep(W0-.06,W0-.1,h)*quiet;
  vec2 R=Q2P(ROSE), dR=P-R; float rr=length(dR), ang=atan(dR.y,dR.x);
  float sect=3.14159265/8., am=mod(ang+sect*.5,sect)-sect*.5;
  float rh=stroke(abs(sin(am))*rr,1.*sc)*step(52.*sc,rr)*exp(-rr/(max(PS.x,PS.y)*.32))*step(h,W0-.01)*quiet;
  /* charted linework */
  col=mix(col,LINE2,rh*.5*ch);
  col=mix(col,LINE2,snd*.85*ch);
  col=mix(col,MUTED,wl*.45*ch);
  col=mix(col,LINE2*1.15,cont*.8*ch);
  col=mix(col,mix(MUTED,IVORY,.3),coast*ch*.9);
  /* unmapped ground: the barest hint under the fog */
  col=mix(col,LINE,(cont*.2+coast*.32)*(1.-ch)*inF);
  /* compass rose */
  float ring=min(abs(rr-40.*sc),abs(rr-46.*sc));
  col=mix(col,MUTED,stroke(ring,1.2*sc)*.8);
  float ta=mod(ang,6.2831853/32.)-3.14159265/32.;
  col=mix(col,MUTED,stroke(abs(sin(ta))*rr,1.*sc)*step(40.*sc,rr)*step(rr,46.*sc)*.7);
  float a0=mod(ang+3.14159265*.25,3.14159265*.5)-3.14159265*.25; float af=abs(a0);
  vec2 fp=vec2(cos(af),sin(af))*rr;
  vec2 A1=vec2(36.*sc,0.), B1=vec2(cos(.3927),sin(.3927))*8.*sc, C1=vec2(cos(.7854),sin(.7854))*22.*sc;
  float star=min(min(sdSeg(fp,A1,B1),sdSeg(fp,B1,C1)),min(sdSeg(fp,vec2(0.),A1),sdSeg(fp,vec2(0.),C1)));
  col=mix(col,IVORY*.75,stroke(star,1.2*sc));
  /* fog over the unmapped ground, running off the edge of the sheet */
  vec2 fq=vec2(q.x*a,q.y);
  float fn=fbm(fq*2.2+vec2(-uTime*.022,uTime*.007));
  float fn2=fbm3o(fq*5.5+fn*1.8+vec2(uTime*.012,0.));
  float bey=q.x-E;
  float wisp=smoothstep(.32,.82,fn*.55+fn2*.45);
  float fogA=smoothstep(-.012,.05,bey)*(.62+.38*wisp);
  fogA+=smoothstep(.07,0.,abs(bey+.02))*.35*smoothstep(.45,.8,fn2);
  fogA*=smoothstep(-.06,.02,q.y)*smoothstep(1.06,.98,q.y);
  vec3 fogC=mix(vec3(.016,.0155,.015),vec3(.05,.048,.045),wisp*(.6+.4*fn2));
  col=mix(col,fogC,sat(fogA)*.92);
  /* the edge of the survey */
  float de=abs(q.x-E)*PS.x;
  col=mix(col,MUTED,stroke(de,1.4*sc)*dashm(P.y,8.*sc,7.*sc)*inF*.85);
  /* neatline with a graduated border */
  vec2 cen=(O+TR)*.5; vec2 dq=abs(P-cen)-PS*.5; float dIn=max(dq.x,dq.y);
  float bw=7.*sc, fade=a>1.2?1.-.65*smoothstep(.45,.3,q.x)*smoothstep(.55,.8,q.y):1.;
  col=mix(col,LINE2*1.4,stroke(abs(dIn),1.*sc)*fade);
  col=mix(col,LINE2*1.4,stroke(abs(dIn-bw),1.2*sc)*fade);
  float along=dq.x>dq.y?P.y-O.y:P.x-O.x; float seg=PS.y/14.;
  float bars=step(.5,fract(along/seg))*step(0.,dIn)*step(dIn,bw*.45);
  col=mix(col,LINE2,bars*.8*fade);
  /* AI: Copper, always in the fog */
  vec2 Aq=vec2(${lib.stepsGLSL(AX)},${lib.stepsGLSL(AY)}); vec2 Ap=Q2P(Aq); float dA=length(P-Ap);
  col+=COPPER*.16*exp(-dA*dA/(5000.*sc*sc))*(.55+.45*fn);
  col+=COPPER*.05*exp(-dA*dA/(30000.*sc*sc));
  vec2 dir=normalize(Ap-R); float ls=length(Ap-R);
  float sl=stroke(sdSeg(P,R+dir*54.*sc,Ap-dir*18.*sc),1.4*sc)*dashm(dot(P-R,dir),7.*sc,7.*sc);
  col=mix(col,COPPER,sl*bt(1.)*.85);
  col=mix(col,COPPER,square(P,Ap,6.5*sc));
  fragColor=vec4(enc(col),1.);
}`,
    trim: 2.3,
    bed(kit, S) {
      const out = kit.amp(0), R = kit.R;
      kit.wind(out, { level: .24, base: 360, gust: .55 });
      kit.chain(kit.src('pink'), kit.filt('highpass', 2400), kit.amp(.008), out);
      const rust = kit.amp(0), rbp = kit.filt('bandpass', 2600, .8); kit.chain(kit.src('white'), kit.filt('highpass', 900), rbp, rust, out);
      let nextR = kit.now() + 1.2;
      const tick = w => { kit.knock(w, { f: 1480, gain: .014, pan: .2 }); kit.crackle(w, .2, .25, 5200); };
      const scratch = w => { for (let i = 0; i < 18; i++) kit.crackle(w + i * .07 + R() * .04, .25 + (R() - .5) * .2, .16, 4200 + R() * 2600); };
      return { out,
        update() { const n = kit.now(); if (n > nextR) { rust.gain.setTargetAtTime(.05 + R() * .05, n, .04); rust.gain.setTargetAtTime(0, n + .15 + R() * .25, .1); rbp.frequency.setTargetAtTime(1800 + R() * 2200, n, .05); nextR = n + 2.5 + R() * 5; } },
        beat(b, prev) { const n = kit.now(); tick(n);
          if (b > prev && b === 1) kit.foghorn(n + .5);
          else if (b > prev && b >= 2) { scratch(n + .25); kit.tone(196, n + .2, { gain: .04, dur: 3, pan: .4 }); }
          else kit.tone(220, n, { gain: .035 }); } };
    } };
});

/* ───────────── the theatre ───────────── */
VE.define('ina-stage', (s, lib) => {
  const house = !!s.house;
  /* gears: [x, y, z, teeth, direction, phase]; pitch radius = teeth × module / 2, so meshing gears share a contact line */
  const MOD = .104, G = [];
  const add = (x, y, z, n, dir, ph) => { G.push([x, y, z, n, dir, ph]); return G.length - 1; };
  const r = n => n * MOD / 2;
  const mesh = (i, n, deg) => { const a = G[i], d = r(a[3]) + r(n), th = deg * Math.PI / 180;
    /* phase so a tooth of gear i meets a gap of the new gear on the line of centres */
    return add(a[0] + d * Math.cos(th), a[1] + d * Math.sin(th), a[2], n, -a[4], th + Math.PI - (Math.PI - a[3] * (th - a[5])) / n); };
  add(.75, 2.45, 2.6, 24, 1, 0);
  mesh(0, 14, -28); mesh(1, 11, 58); mesh(0, 17, 152); mesh(0, 10, 252);
  add(2.75, 3.6, 4.1, 30, -1, .1);
  let ang = 0, lastT = null;
  const speed = b => .22 * lib.bt(b, 1) + .55 * lib.bt(b, 2);
  const gap = b => house ? 3.55 : .012 + 3.5 * lib.ease(lib.bt(b, 1));
  const LBL = { nerf: 0, reg: 1, recon: 3 };
  const PROD = [[-1.35, .58, 1.75, .58, .58, .58, .2], [.85, .34, 2.25, .8, .34, .55, -.12], [2.75, .78, 1.55, .44, .78, .44, .3]];
  const GLP = [.9, 1.66, .55];
  const cam = (t, b, m) => {
    const dr = Math.min(t, 90) * .008, P = lib.portrait();
    let ro, C, f;
    if (house) { const k = lib.ease(lib.bt(b, 1)); ro = [-.5 + m[0] * .4 + dr, 1.1 + k * .6 + m[1] * .15, -7.3 - k * 2.4 - (P ? 3 : 0)]; C = [.75, 1.0 + k * .35, 1.8]; f = P ? 2.0 - k * .1 : 1.95 - k * .1; }
    else { ro = [-.7 + m[0] * .5 + dr, .65 + m[1] * .2, -11.2 + b * .35 - (P ? 2 : 0)]; C = [P ? .35 : .85, 2.35, .3]; f = P ? 2.0 : 1.95; }
    return { ro, ta: aim(lib, ro, C, house ? 1.9 : 2.5, house ? 2.6 : 3.4), f };
  };
  return { kind: '3d', grain: .05, vig: .45, cam,
    wref: k => { if (k in LBL) { const g = G[LBL[k]]; return [g[0], g[1], g[2] - .1]; }
      const m = /^p(\d)$/.exec(k); if (m) { const p = PROD[+m[1]]; return [p[0], p[1] * 2 + .05, p[2]]; } return null; },
    uni: (t, b) => { if (lastT !== null && t > lastT && t - lastT < .25) ang += (t - lastT) * speed(b); lastT = t;
      return [gap(b), ang, house ? .35 + .65 * lib.bt(b, 1) : 0, house ? 0 : 1]; },
    src: lib.COMMON + lib.LAND_A + H3 + `
#define STEPS 120
#define HOUSE ${house ? 1 : 0}
const float CZ=.3, U1=4.75, AW=4.2, AH=5.2;
const vec3 KEYC=vec3(.95,.91,.86);
const vec3 KP=vec3(3.,9.5,-11.);
const vec3 GLP=${lib.V3(GLP)};
${G.map((g, i) => `const vec4 G${i}=vec4(${lib.F(g[0])},${lib.F(g[1])},${lib.F(g[2])},${lib.F(g[3])});`).join('\n')}
${PROD.map((p, i) => `const vec3 PC${i}=${lib.V3(p.slice(0, 3))}; const vec3 PB${i}=${lib.V3(p.slice(3, 6))}; const float PY${i}=${lib.F(p[6])};`).join('\n')}
float curtain(vec3 p, float g){
  float u=abs(p.x);
  if(u>U1+.2||p.y>6.5||abs(p.z-CZ)>.45) return max(max(u-U1-.1,p.y-6.4),abs(p.z-CZ)-.35);
  float wv=U1-g, gat=sat(1.-wv/U1);
  float nf=mix(9.,2.6,gat), A=.075+.07*gat;
  float k=6.2831853*nf/wv;
  float ph=(u-g)*k+p.y*.06*sin(p.x*1.3)+(p.x>0.?1.3:.2);
  float zc=CZ+A*sin(ph), sl=A*k*cos(ph);
  float d=(abs(p.z-zc)-.035)/sqrt(1.+sl*sl);
  return max(max(d,g-u),.03-p.y); }
float valance(vec3 p){
  if(abs(p.x)>4.5||p.y<4.3||abs(p.z)>.3) return max(max(abs(p.x)-4.4,4.4-p.y),abs(p.z)-.25);
  float zc=.02+.045*sin(p.x*8.), sl=.36*cos(p.x*8.);
  float d=(abs(p.z-zc)-.03)/sqrt(1.+sl*sl);
  float s=fract(p.x/1.4+.5)-.5;
  return max(max(d,4.6+.24*(1.-s*s*4.)-p.y),abs(p.x)-4.3); }
float prosc(vec3 p){
  float d=max(sdBox(p-vec3(0.,4.,-.1),vec3(14.,7.,.12)),-sdBox(p-vec3(0.,1.95,-.1),vec3(AW,3.25,.6)));
  return min(d,max(sdBox(p-vec3(0.,2.1,-.3),vec3(4.55,3.45,.08)),-sdBox(p-vec3(0.,1.95,-.3),vec3(AW,3.25,.5)))); }
/* empty stalls */
float seats(vec3 p){
  if(p.z>-2.4||p.y>.05) return max(p.z+2.5,p.y)+.04;
  float k=clamp(floor((-2.675-p.z)/1.05),0.,9.); float zc=-3.2-k*1.05;
  float xi=clamp(floor(p.x/.56+.5),-12.,12.);
  vec3 q=p-vec3(xi*.56,-1.1,zc);
  float d=sdRB(q-vec3(0.,.66,.2),vec3(.25,.34,.06),.05);
  d=min(d,sdRB(q-vec3(0.,.44,-.04),vec3(.235,.06,.21),.04));
  return min(d,sdBox(vec3(abs(q.x)-.28,q.y-.42,q.z+.02),vec3(.025,.2,.22)))*.85; }
float stageD(vec3 p){ return min(p.y+1.1,sdBox(p-vec3(0.,-.55,3.4),vec3(14.,.55,4.7))); }
float envD(vec3 p, float g){
  float d=min(stageD(p),min(7.6-p.z,7.2-abs(p.x)));
  d=min(d,prosc(p)); d=min(d,curtain(p,g)); d=min(d,valance(p));
  return min(d,seats(p)); }
float gearD(vec3 p, vec4 G, float ang){
  vec3 q=p-G.xyz; float R=G.w*${lib.F(MOD / 2)}; float r=length(q.xy);
  float dz=abs(q.z)-.07;
  if(r>R+.2) return max(r-R-.1,dz);
  float a=atan(q.y,q.x)-ang;
  float tooth=sat(cos(G.w*a)*1.8+.35);
  float d2=r-(R-.055+.105*tooth);
  float sec=6.2831853/5., as=mod(a+sec*.5,sec)-sec*.5;
  d2=max(d2,-max(max(R*.3-r,r-(R-.2)),R*.075-r*abs(sin(as))));
  return max(d2*.8,dz); }
float axle(vec3 p, vec4 G){ vec3 q=p-G.xyz; return max(length(q.xy)-.05,abs(q.z-1.)-1.); }
float boxY(vec3 p, vec3 c, vec3 b, float yaw){ vec3 q=p-c; float cs=cos(yaw), sn=sin(yaw); q.xz=vec2(cs*q.x-sn*q.z,sn*q.x+cs*q.z); return sdRB(q,b,.025); }
float propD(vec3 p){
  float d=1e5;
#if HOUSE
  if(p.z<3.4&&p.y<1.9&&abs(p.x-.7)<3.){
    d=min(d,boxY(p,PC0,PB0,PY0)); d=min(d,boxY(p,PC1,PB1,PY1)); d=min(d,boxY(p,PC2,PB2,PY2));
    vec3 gq=p-vec3(GLP.x,0.,GLP.z);
    d=min(d,max(length(gq.xz)-.022,gq.y-1.56));
    d=min(d,max(length(gq.xz)-.19,gq.y-.035));
    vec3 cq=p-GLP; float cr=length(cq.xz), ca=atan(cq.z,cq.x), sec=1.0471976, ar=mod(ca+sec*.5,sec)-sec*.5;
    d=min(d,max(length(vec2(cr*cos(ar)-.12,cr*sin(ar)))-.005,abs(cq.y)-.13));
    d=min(d,length(vec2(cr-.12,abs(cq.y)-.13))-.007);
    d=min(d,length(cq)-.07);
  }
#else
  if(p.z>1.6&&p.z<5.5&&abs(p.x-.8)<4.2&&p.y<6.){
    float ang=uK.y;
    d=min(d,gearD(p,G0,ang*${lib.F(G[0][4])}+${lib.F(G[0][5])}));
    d=min(d,gearD(p,G1,ang*${lib.F(G[1][4] * G[0][3] / G[1][3])}+${lib.F(G[1][5])}));
    d=min(d,gearD(p,G2,ang*${lib.F(G[2][4] * G[0][3] / G[2][3])}+${lib.F(G[2][5])}));
    d=min(d,gearD(p,G3,ang*${lib.F(G[3][4] * G[0][3] / G[3][3])}+${lib.F(G[3][5])}));
    d=min(d,gearD(p,G4,ang*${lib.F(G[4][4] * G[0][3] / G[4][3])}+${lib.F(G[4][5])}));
    d=min(d,gearD(p,G5,ang*${lib.F(G[5][4] * .45)}+${lib.F(G[5][5])}));
    d=min(d,min(min(axle(p,G0),axle(p,G1)),min(min(axle(p,G2),axle(p,G3)),axle(p,G4))));
    d=min(d,sdBox(p-vec3(.9,2.5,4.75),vec3(3.6,.09,.09)));
    d=min(d,sdBox(p-vec3(.9,.9,4.75),vec3(3.6,.09,.09)));
    d=min(d,sdBox(p-vec3(-2.6,2.6,4.75),vec3(.09,2.6,.09)));
    d=min(d,sdBox(p-vec3(4.2,2.6,4.75),vec3(.09,2.6,.09)));
  }
#endif
  return d; }
float mapS(vec3 p){ return min(envD(p,uK.x),propD(p)); }
vec3 nrm(vec3 p){ vec2 e=vec2(.0015,-.0015);
  return normalize(e.xyy*mapS(p+e.xyy)+e.yyx*mapS(p+e.yyx)+e.yxy*mapS(p+e.yxy)+e.xxx*mapS(p+e.xxx)); }
float aoS(vec3 p, vec3 n){ float o=0., s=1.; for(int i=1;i<=4;i++){ float h=.05*float(i*i); o+=(h-mapS(p+n*h))*s; s*=.6; } return sat(1.-o*1.2); }
float shadowS(vec3 ro, vec3 rd, float tmax){ float res=1., t=.06; for(int i=0;i<22;i++){ float h=min(propD(ro+rd*t),stageD(ro+rd*t)); res=min(res,8.*h/t); t+=clamp(h,.03,.5); if(res<.004||t>tmax) break; } return sat(res); }
float spotF(vec3 p){ vec3 L=normalize(KP-p); vec3 ax=normalize(KP-vec3(.9,2.1,.3)); return smoothstep(.958,.986,dot(L,ax)); }
void main(){
  vec3 ro=uRo, rd=camRay(gl_FragCoord.xy);
  float g=uK.x, house=uK.z, back=uK.w;
  float closed=1.-sat((g-.012)/.5), opened=1.-closed;
  float t=.05, hitT=1e5;
  for(int i=0;i<STEPS;i++){ vec3 p=ro+rd*t; float d=mapS(p); if(d<.0006*t){ hitT=t; break; } t+=d; if(t>40.) break; }
  vec3 col=vec3(0.);
  float tz=(CZ-ro.z)/rd.z; vec3 pz=ro+rd*tz;
  if(hitT<40.){
    vec3 p=ro+rd*hitT; vec3 n=nrm(p); vec3 v=-rd;
    float occ=aoS(p,n);
    vec3 L=normalize(KP-p), h=normalize(L+v);
    float key=(HOUSE==1?.5:.42)*(.3+.7*spotF(p))+house*.45;
    float dE=envD(p,g), dPr=propD(p);
    float sh=1.;
#if HOUSE
    if(dPr<dE||stageD(p)<.01) sh=shadowS(p+n*.03,L,7.);
#endif
    float dif=sat(dot(n,L))*sh;
    vec3 amb=vec3(.03,.029,.028)*(.4+.6*n.y)*occ*(1.+house*2.6);
    vec3 top=KEYC*sat(n.y*.8+.2)*house*.22*occ;
    vec3 glL=vec3(0.); float glF=0.;
#if HOUSE
    { vec3 gl=GLP-p; float gd=dot(gl,gl); glF=4./(1.+gd*1.8); glL=COPPER*sat(dot(n,normalize(gl)))*glF*(gd<20.?shadowS(p+n*.03,normalize(gl),sqrt(gd)-.25):1.); }
#endif
    if(dPr<dE){
#if HOUSE
      if(length(p-GLP)<.075){ col=COPPER*7.+vec3(1.,.62,.32)*2.5; }
      else if(p.y<1.6&&length(p.xz-GLP.xz)<.21||length(p-GLP)<.16){ col=vec3(.012)*(1.+dif*key*2.)+COPPER*.9*sat(dot(n,normalize(GLP-p)))/(1.+dot(GLP-p,GLP-p)*20.); }
      else {
        vec3 alb=vec3(.21,.20,.185)*(.92+.08*vnoise(p.xy*24.+p.z*9.));
        /* packaging: a lid seam and a band of tape */
        float bi=boxY(p,PC0,PB0,PY0)<.01?0.:boxY(p,PC1,PB1,PY1)<.01?1.:2.;
        vec3 bc=bi<.5?PC0:bi<1.5?PC1:PC2, bb=bi<.5?PB0:bi<1.5?PB1:PB2; float yw=bi<.5?PY0:bi<1.5?PY1:PY2;
        vec3 lq=p-bc; float cs=cos(yw), sn=sin(yw); lq.xz=vec2(cs*lq.x-sn*lq.z,sn*lq.x+cs*lq.z);
        float seam=smoothstep(.008,.0,abs(lq.y-bb.y+.09))*step(abs(n.y),.5);
        float tape=step(abs(lq.x),.07)*(step(bb.y-.01,lq.y)+step(abs(n.y),.5)*step(bb.y-.3,lq.y));
        alb*=1.-.45*seam; alb=mix(alb,vec3(.15,.143,.13),sat(tape)*.8);
        col=alb*(KEYC*dif*key*2.2+amb*1.1+top+glL)+KEYC*pow(sat(dot(n,h)),16.)*.03*key*sh;
      }
#else
      vec3 alb=vec3(.07,.068,.066);
      vec3 WL=normalize(vec3(-.45,.8,-.45)), wh=normalize(WL+v);
      float wk=.15+.85*bt(1.);
      col=alb*(KEYC*sat(dot(n,WL))*1.1*wk+amb*.9)+KEYC*pow(sat(dot(n,wh)),40.)*.18*wk;
      float rim=pow(1.-sat(dot(n,v)),3.);
      col+=COPPER*back*opened*(rim*.25+sat(n.z)*.25+sat(n.y)*.05);
#endif
    } else {
      float dC=curtain(p,g), dV=valance(p), dP=prosc(p), dF=stageD(p), dS=seats(p), dB=7.6-p.z, dW=7.2-abs(p.x);
      float m=min(min(min(dC,dV),min(dP,dF)),min(min(dB,dW),dS));
      if(m==dC||m==dV||m==dS){
        vec3 alb=vec3(.034,.031,.030)*(m==dS?.8:1.);
        float sheen=pow(1.-sat(dot(n,v)),2.5);
        col=alb*(KEYC*dif*key*2.6+amb*1.4+top+glL*.6)+KEYC*sheen*(.03*key+.02+house*.03)*occ;
        if(m==dC){
          float u=abs(p.x);
          col+=COPPER*back*closed*(exp(-(u-g)*6.)*.4*(.3+.7*sat(dot(n,vec3(sign(-p.x)*.7,0.,.7))))+exp(-p.y*7.)*.3);
          col+=COPPER*back*opened*exp(-(u-g)*4.)*.06*sat(-n.x*sign(p.x)+.3);
        }
        if(m==dS) col+=COPPER*back*.014*(sat(n.y)*.6+sat(n.z))*(closed+opened*.6);
      } else if(m==dF){
        vec3 alb=vec3(.010,.0095,.009);
        if(p.y>-.02){
          float pl=abs(fract(p.x/.19)-.5), id=floor(p.x/.19);
          alb=vec3(.050,.047,.044)*(.7+.5*hash11(id*3.1))*(.8+.4*fbm3o(vec2(p.x*3.,p.z*.4+id)))*(1.-smoothstep(.46,.5,pl)*.6);
        }
        col=alb*(KEYC*dif*key*2.4+amb+top+glL)+KEYC*pow(sat(dot(n,h)),30.)*.04*key*sh;
        if(p.y>-.02&&p.z<CZ+.02) col+=COPPER*back*closed*1.4*exp(-(CZ-p.z)*2.2)*smoothstep(4.3,2.5,abs(p.x));
        if(p.y>-.02&&p.z>CZ) col+=alb*COPPER*back*opened*30.*exp(-(7.6-p.z)*.5);
      } else if(m==dP){
        vec3 alb=vec3(.040,.038,.036)*(.85+.3*fbm3o(p.xy*1.5));
        col=alb*(KEYC*dif*key*2.4+amb+top)+KEYC*pow(sat(dot(n,h)),20.)*.03*key;
      } else if(m==dB){
#if HOUSE
        vec2 bq=vec2(p.x+.31*floor(p.y/.26),p.y)/vec2(.62,.26); vec2 bf=abs(fract(bq)-.5);
        float mort=smoothstep(.44,.49,max(bf.x*.84,bf.y));
        vec3 alb=vec3(.046,.043,.041)*(.82+.3*hash12(floor(bq)))*(1.-.3*mort)*(1.-.6*smoothstep(1.2,5.,p.y))*(.6+.4*exp(-p.x*p.x*.03));
        col=alb*(KEYC*dif*key*1.6+amb*1.2+top+glL*.8);
#else
        float glow=.006+.6*exp(-max(p.y,0.)*1.3)*(.35+.65*exp(-pow(p.x-1.,2.)*.08));
        col=COPPER*back*glow*(1.-.35*fbm3o(p.xy*.7+vec2(uTime*.03,0.)))*(.35+.65*opened);
#endif
      } else {
        col=vec3(.004)*(1.+house*3.);
      }
    }
    if(p.z>CZ+.05&&rd.z>0.&&abs(pz.x)<AW&&pz.y<AH){
      col+=COPPER*back*(.25+.75*opened)*.0025*min(hitT-tz,8.)*(.2+exp(-max(pz.y,0.)*.6));
    }
  }
  col=mix(col,vec3(.009,.0087,.0084)*(1.+house*2.),1.-exp(-hitT*.01));
  /* the slit of light between the curtains */
  float tl, a=raySegA(ro,rd,vec3(0.,.05,CZ-.05),vec3(0.,4.6,CZ-.05),tl);
  col+=COPPER*back*closed*(.00004/(a*a+.00004)*.35+exp(-a*a/.000012)*.5);
#if HOUSE
  float ga=haloA(ro,rd,GLP,tl);
  col+=(COPPER*(.0012/(ga*ga+.0012)*.2+.00015/(ga*ga+.00015)*.25)+vec3(1.,.62,.32)*exp(-ga*ga/.00003)*.35)*(hitT>tl-.12?1.:0.);
#endif
  fragColor=vec4(enc(tonemap(col*1.3)),1.);
}`,
    trim: house ? 2.1 : 1.45,
    bed(kit, S) {
      const out = kit.amp(0), R = kit.R;
      kit.chain(kit.src('brown'), kit.filt('lowpass', 120, .5), kit.amp(.11), out);
      kit.chain(kit.src('pink'), kit.filt('bandpass', 320, .5), kit.amp(.016), out);
      if (house) {
        const hm = kit.drone(out, [100, 200, 300], [.5, .22, .08], { level: 0, cutoff: 600 });
        const bz = kit.amp(0); kit.chain(kit.osc('sawtooth', 100), kit.filt('bandpass', 2400, 6), bz, out);
        return { out,
          update(t, b) { hm.gain.setTargetAtTime(.012 + .012 * kit.bt(b, 1), kit.now(), .4); bz.gain.setTargetAtTime(.002, kit.now(), .4); },
          beat(b, prev) { const n = kit.now();
            if (b === 1 && prev < 1) { kit.thump(n, { f0: 70, f1: 45, dur: .6, gain: .12 }); kit.knock(n + .02, { f: 240, gain: .03 }); [146.83, 220, 293.66].forEach((f, i) => kit.tone(f, n + .5 + i * .12, { gain: .05, dur: 5, pan: (i - 1) * .3 })); }
            else kit.tone(196, n, { gain: .04 }); } };
      }
      const hum = kit.drone(out, [55, 82.41, 110], [.5, .25, .1], { level: 0, cutoff: 260 });
      let next = kit.now() + .5;
      const swish = w => { const g = kit.amp(0), bp = kit.filt('bandpass', 500, .7); kit.chain(kit.src('pink', w + 3), bp, g, kit.pan(.1), out);
        bp.frequency.setValueAtTime(380, w); bp.frequency.exponentialRampToValueAtTime(1600, w + .7); bp.frequency.exponentialRampToValueAtTime(600, w + 1.8);
        g.gain.setValueAtTime(0, w); g.gain.linearRampToValueAtTime(.12, w + .35); g.gain.setTargetAtTime(0, w + 1.1, .35);
        const g2 = kit.amp(0), b2 = kit.filt('bandpass', 4200, 1.2); kit.chain(kit.src('white', w + 3), b2, g2, out);
        g2.gain.setValueAtTime(0, w); g2.gain.linearRampToValueAtTime(.025, w + .4); g2.gain.setTargetAtTime(0, w + 1.2, .3); };
      return { out,
        update(t, b) { const n = kit.now(), cl = 1 - kit.bt(b, 1), sp = speed(b);
          hum.gain.setTargetAtTime(.03 + .02 * cl, n, .4);
          if (sp > .05 && n > next - .1) { const w = Math.max(n + .01, next); kit.knock(w, { f: 560 + R() * 80, gain: .012 + .01 * sp, pan: .3 }); kit.crackle(w, .3, .1, 2600); next = w + 2 * Math.PI / (24 * sp); }
          else if (sp <= .05) next = n + .2; },
        beat(b, prev) { const n = kit.now();
          if (b === 1 && prev < 1) { swish(n); kit.thump(n + 1.3, { f0: 58, f1: 40, dur: 1.4, gain: .1 }); }
          else if (b === 2 && prev < 2) { for (let i = 0; i < 5; i++) kit.knock(n + i * .12, { f: 300 + i * 60, gain: .022, pan: .2 }); kit.tone(220, n + .4, { gain: .04, dur: 3 }); }
          else kit.tone(196, n, { gain: .04 }); } };
    } };
});

/* ───────────── the tower ───────────── */
const FH = 3.3, TOWER = [5, 44.55, 3.6];
VE.define('ina-tower', (s, lib) => {
  const C = [0, 47, 0];
  const cam = (t, b, m) => { const dr = Math.min(t, 90) * .06, P = lib.portrait();
    const ro = [-95 + m[0] * 5 + dr, 22 + m[1] * 3, -235 + dr * .4];
    return { ro, ta: aim(lib, ro, C, 30, 36), f: P ? 4.0 : 3.3 }; };
  return { kind: '3d', grain: .05, vig: .45, cam,
    wref: k => k === 'board' ? [TOWER[0] + .3, 26.5 * FH, -TOWER[2]] : k === 'strategy' ? [TOWER[0] + .3, 22.5 * FH, -TOWER[2]] : k === 'operations' ? [TOWER[0] + .3, 10 * FH, -TOWER[2]] : null,
    src: lib.COMMON + lib.LAND_A + H3 + `
#define STEPS 100
const vec3 TB=${lib.V3(TOWER)};
const float FH=${lib.F(FH)};
const vec3 SKYH=vec3(.066,.063,.06), SKYZ=vec3(.0065,.0062,.006);
float towerD(vec3 p){ return min(sdBox(p-vec3(0.,TB.y,0.),TB),sdBox(p-vec3(0.,2.*TB.y+1.8,0.),vec3(4.1,1.8,2.7))); }
float cityD(vec3 p){
  float d=sdBox(p-vec3(-30.,25.,40.),vec3(7.,25.,6.));
  d=min(d,sdBox(p-vec3(24.,31.,75.),vec3(8.,31.,7.)));
  d=min(d,sdBox(p-vec3(-58.,38.,95.),vec3(9.,38.,8.)));
  d=min(d,sdBox(p-vec3(40.,15.,30.),vec3(7.,15.,6.)));
  d=min(d,sdBox(p-vec3(70.,26.,120.),vec3(10.,26.,9.)));
  d=min(d,sdBox(p-vec3(-95.,20.,60.),vec3(11.,20.,9.)));
  d=min(d,sdBox(p-vec3(-75.,12.,-20.),vec3(14.,12.,9.)));
  return d; }
float mapT(vec3 p){ return min(p.y,min(towerD(p),cityD(p))); }
vec3 sky(vec3 rd){ float y=max(rd.y,0.); vec3 c=mix(SKYH,SKYZ,pow(y,.4));
  c+=vec3(.018,.017,.016)*smoothstep(.45,.8,fbm3o(vec2(rd.x/(rd.y+.2)*1.2,.6/(rd.y+.2))+vec2(uTime*.006,0.)))*(1.-y);
  return c; }
float onAt(float f){
  if(f>25.5) return sat(uTime*.9-.2);
  float b1=bt(1.);
  if(f>18.5) return smoothstep(0.,.08,b1-(25.-f)/7.*.45);
  return smoothstep(0.,.06,b1-.42-(18.-f)/19.*.5); }
void main(){
  vec3 ro=uRo, rd=camRay(gl_FragCoord.xy);
  float t=1., hitT=1e5;
  for(int i=0;i<STEPS;i++){ float d=mapT(ro+rd*t); if(d<.0008*t){ hitT=t; break; } t+=d; if(t>900.) break; }
  vec3 col;
  if(hitT<900.){
    vec3 p=ro+rd*hitT;
    for(int i=0;i<3;i++){ p+=rd*mapT(p); }
    hitT=length(p-ro);
    vec2 e=vec2(.02,0.);
    vec3 n=normalize(vec3(mapT(p+e.xyy)-mapT(p-e.xyy),mapT(p+e.yxy)-mapT(p-e.yxy),mapT(p+e.yyx)-mapT(p-e.yyx)));
    vec3 v=-rd;
    vec3 LD=normalize(vec3(.35,.22,1.));
    float amb=.5+.5*n.y;
    if(p.y<.1){ col=vec3(.005)*(.8+.4*fbm3o(p.xz*.05)); }
    else if(towerD(p)<.25){
      bool fx=abs(n.x)>.5;
      float u=fx?p.z+TB.z:p.x+TB.x;
      float fy=fract(p.y/FH), fl=floor(p.y/FH);
      float cw=1.25, cu=floor(u/cw), fu=fract(u/cw);
      float px=max(fwidth(u/cw),fwidth(p.y/FH));
      float gx=smoothstep(.04,.04+px*1.5,fu)*smoothstep(.96,.96-px*1.5,fu);
      float gy=smoothstep(.3,.3+px*1.5,fy)*smoothstep(.94,.94-px*1.5,fy);
      float glass=gx*gy*step(abs(n.y),.5)*step(p.y,26.95*FH);
      vec3 base=vec3(.05,.048,.046)*(.85+.25*vnoise(vec2(cu,fl)*.7));
      col=base*(vec3(.09)*amb+vec3(.1,.096,.092)*sat(dot(n,LD))*.7);
      vec3 rf=reflect(rd,n); float fr=.04+.96*pow(1.-sat(dot(n,v)),5.);
      vec3 gc=vec3(.003)+sky(rf)*(.18+fr*.7);
      float hh=hash12(vec2(cu+(fx?37.:0.),fl));
      float on=onAt(fl)*step(fl>25.5?.04:.16,hh);
      float lamp=(.6+.4*hash12(vec2(fl,cu)+5.))*(.7+.4*smoothstep(.3,.94,fy));
      vec3 em=fl>25.5?COPPER*(2.8+.8*hh):vec3(.80,.77,.71)*.36;
      gc=mix(gc,em*lamp,on);
      col=mix(col,gc,glass);
      if(fl<25.5){ float bd=26.*FH+.5-p.y; col+=base*COPPER*5.*exp(-max(bd,0.)*.5)*onAt(26.); }
      if(p.y>26.95*FH) col=base*vec3(.07)*amb+COPPER*.22*exp(-(p.y-27.*FH)*.9)*onAt(26.)*base*20.;
    } else {
      bool fx=abs(n.x)>.5;
      float u=fx?p.z:p.x;
      float fy=fract(p.y/3.4), fl=floor(p.y/3.4), cu=floor(u/2.), fu=fract(u/2.);
      col=vec3(.022,.021,.02)*(vec3(.6)*amb+.4*sat(dot(n,LD)));
      float lit=step(.985,hash12(vec2(cu,fl)+floor(p.x*.01)))*step(.3,fy)*step(fy,.9)*step(.15,fu)*step(fu,.85)*step(abs(n.y),.5);
      col+=vec3(.78,.75,.69)*.16*lit;
    }
    float fogA=1.-exp(-hitT*.0048*exp(-p.y*.008));
    col=mix(col,SKYH*1.08,fogA);
  } else col=sky(rd);
  /* the board floor's glow in the haze */
  float tl, a=raySegA(ro,rd,vec3(-TB.x,26.5*FH,-TB.z-.2),vec3(TB.x,26.5*FH,-TB.z-.2),tl);
  float vis=hitT>tl-3.?1.:.2;
  col+=COPPER*onAt(26.)*(.000012/(a*a+.000012)*.35+exp(-a*a/.00005)*.12)*vis;
  float b2=raySegA(ro,rd,vec3(TB.x+.2,26.5*FH,-TB.z),vec3(TB.x+.2,26.5*FH,TB.z),tl);
  col+=COPPER*onAt(26.)*(.000012/(b2*b2+.000012)*.15)*vis;
  fragColor=vec4(enc(tonemap(col*1.3)),1.);
}`,
    trim: 1.15,
    bed(kit, S) {
      const out = kit.amp(0), R = kit.R;
      const tr = kit.amp(.12); kit.chain(kit.src('brown'), kit.filt('lowpass', 190, .5), tr, out); kit.lfo(.045, .04, tr.gain);
      kit.wind(out, { level: .2, base: 300, gust: .6, whistle: .012 });
      const board = kit.drone(out, [55, 82.41, 110], [.5, .25, .12], { level: 0, cutoff: 300 });
      return { out,
        update(t) { board.gain.setTargetAtTime(.045 * kit.sat(t * .9 - .2), kit.now(), .5); },
        beat(b, prev) { const n = kit.now();
          if (b === 1 && prev < 1) { for (let i = 0; i < 10; i++) kit.knock(n + .1 + i * .13 + R() * .03, { f: 130 + R() * 30, gain: .028, pan: .3 + (R() - .5) * .2 }); [196, 293.66].forEach((f, i) => kit.tone(f, n + 1.5 + i * .12, { gain: .045, dur: 4, pan: .3 })); }
          else kit.tone(220, n, { gain: .04 }); } };
    } };
});
})();

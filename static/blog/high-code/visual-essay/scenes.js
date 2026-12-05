/* High-code: the unexpected path to AI democratisation. This essay's own scene types.
   hc-page    a dark field of text, seen at a low angle; a Copper cursor, a ghost completion, code that runs
   hc-ascode  a box-and-arrow diagram in a drawing tool that unrolls, box by box, into diagram-as-code
   hc-canvas  a point-and-click canvas, boxed in, beside a branching stream of text
   hc-valley  a valley at night where cursors come on one by one, then many, like a city
   Loaded between engine.js and VisualEssay.start(). */
(() => {
'use strict';
const VE = window.VisualEssay;

/* playback state for things that unfold over seconds after a beat. The engine's seek() jumps time
   or the beat; then the state snaps to the beat's end, so stills show each beat complete.
   A fresh entry at beat 0 starts from the beginning. */
function clock(ends, { fwd = 1, back = 5, catchUp = 7 } = {}) {
  const st = { C: 0, lt: null, lb: 0 };
  st.step = (t, b, stepsJS) => {
    const target = stepsJS(ends, b);
    const jump = st.lt === null || t < st.lt - 1e-6 || t - st.lt > .5 || Math.abs(b - st.lb) > .34;
    if (jump) st.C = t < .6 && b < .5 ? 0 : target;
    else {
      const dt = t - st.lt, gap = target - st.C;
      if (gap > 0) st.C = Math.min(target, st.C + dt * (gap > catchUp ? gap / 2.5 : fwd));
      else if (gap < 0) st.C = Math.max(target, st.C - dt * Math.max(back, -gap / 1.2));
    }
    st.jump = jump; st.lt = t; st.lb = b;
    return st.C;
  };
  return st;
}

/* glyph helpers shared by the text drawings: rounded boxes and capsules */
const GLYPH = `
float sdRB(vec2 p, vec2 h, float r){ vec2 q=abs(p)-h+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float sdCap(vec2 p, vec2 a, vec2 b, float r){ vec2 pa=p-a, ba=b-a; float h=sat(dot(pa,ba)/dot(ba,ba)); return length(pa-ba*h)-r; }
float sdBoxO(vec2 p, vec2 c, vec2 h){ vec2 d=abs(p-c)-h; return length(max(d,0.))+min(max(d.x,d.y),0.); }
`;

/* sound helpers. A key: a short filtered click with a little body. Air: a breath of high noise, the
   shimmer of a completion arriving. A zip: a band of noise sweeping up, an outline unrolling. */
const SND = {
  key(k, when, { centre = 2400, gain = .1, pan = 0, body = 0 } = {}) {
    k.crackle(when, pan, gain, centre);
    if (body) k.knock(when, { f: 120 + k.R() * 40, gain: body, pan });
  },
  air(k, when, { gain = .03, f = 6000, dur = .9, pan = 0 } = {}) {
    const g = k.amp(0), bp = k.filt('bandpass', f, 1.4); k.chain(k.src('white', when + dur + .2), bp, g, k.pan(pan), k.fx);
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(gain, when + dur * .35); g.gain.exponentialRampToValueAtTime(.0005, when + dur);
    bp.frequency.setValueAtTime(f * .7, when); bp.frequency.exponentialRampToValueAtTime(f * 1.25, when + dur);
  },
  zip(k, when, { gain = .03, f0 = 700, f1 = 3200, dur = .6, pan = 0 } = {}) {
    const g = k.amp(0), bp = k.filt('bandpass', f0, 2.2); k.chain(k.src('pink', when + dur + .2), bp, g, k.pan(pan), k.fx);
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(gain, when + dur * .25); g.gain.exponentialRampToValueAtTime(.0005, when + dur);
    bp.frequency.setValueAtTime(f0, when); bp.frequency.exponentialRampToValueAtTime(f1, when + dur);
  },
  /* fire fn(t) for every event time t crossed as the clock moves forward from c0 to c1 */
  cross(c0, c1, times, fn) { if (c1 <= c0) return; for (const t of times) if (t > c0 && t <= c1) fn(t); },
};

/* ───────────────────────── hc-page: the text field ─────────────────────────
   A page of text lies under a low light; rows run toward the viewer. Beat 0: a prompt is typed and the
   model's direct answer to a sum is struck through. Beat 1: the model writes code, the code runs, and the
   result arrives. Beat 2: the same move repeats down the page on its own. */
VE.define('hc-page', (s, lib) => {
  const { F } = lib;
  const LH = .62, CW = .25, NT = 8;
  const W = n => n, N = n => 100 + n, PLUS = -1, TIMES = -2, EQ = -3, ARROW = -4;
  const len = tk => tk > 100 ? tk - 100 : tk > 0 ? tk : 1;
  const rowLen = tok => tok.reduce((a, t) => a + len(t), 0) + tok.length - 1;
  /* kind: 0 prompt, 1 direct answer, 2 code, 3 result */
  const R = [];
  const at = (r, kind, ind, tok, t0, cps) => { R[r] = { kind, ind, tok, t0, cps }; return t0 + rowLen(tok) / cps; };
  let t = .35;
  t = at(0, 0, 0, [W(4), W(2), N(3), TIMES, N(4), EQ], t, 13);
  t = at(1, 1, 0, [N(6), W(5)], t + .55, 24);
  const strike = { r: 1, t: t + .5 };
  const C0 = strike.t + .5;
  t = at(3, 2, 0, [W(3), W(5), W(3)], C0 + .45, 32);
  t = at(4, 2, 1, [W(1), EQ, N(3)], t + .12, 32);
  t = at(5, 2, 1, [W(1), EQ, N(4)], t + .12, 32);
  t = at(6, 2, 1, [W(6), EQ, W(1), TIMES, W(1)], t + .12, 32);
  t = at(7, 2, 1, [W(6), W(6)], t + .12, 32);
  t = at(9, 2, 0, [W(5), W(9)], t + .3, 32);
  const runs = [{ rs: t + .35, re: t + 1.75, ra: 3, rb: 9 }];
  t = at(10, 3, 0, [ARROW, N(7)], t + 2.0, 26);
  const res = [{ r: 10, t: t + .1 }];
  const C1 = t + .7;
  /* beat 2: the models do it themselves, twice, quicker */
  t = at(12, 0, 0, [W(5), W(3), N(4), PLUS, N(3), EQ], C1 + .4, 30);
  t = at(13, 2, 0, [W(3), W(5), W(3)], t + .3, 48);
  t = at(14, 2, 1, [W(1), EQ, N(4), PLUS, N(3)], t + .08, 48);
  t = at(15, 2, 1, [W(6), W(1)], t + .08, 48);
  t = at(17, 2, 0, [W(5), W(9)], t + .2, 48);
  runs.push({ rs: t + .2, re: t + 1.0, ra: 13, rb: 17 });
  t = at(18, 3, 0, [ARROW, N(4)], t + 1.15, 30);
  res.push({ r: 18, t: t + .1 });
  t = at(20, 0, 0, [W(4), W(6), N(3), TIMES, N(2)], t + .45, 30);
  t = at(21, 2, 0, [W(3), W(5), W(3)], t + .3, 48);
  t = at(22, 2, 1, [W(6), N(3), TIMES, N(2)], t + .08, 48);
  t = at(24, 2, 0, [W(5), W(9)], t + .2, 48);
  runs.push({ rs: t + .2, re: t + .9, ra: 21, rb: 24 });
  t = at(25, 3, 0, [ARROW, N(5)], t + 1.05, 30);
  res.push({ r: 25, t: t + .1 });
  const C2 = t + .6;
  const NR = R.length;
  for (let r = 0; r < NR; r++) if (!R[r]) R[r] = { kind: 4, ind: 0, tok: [], t0: 1e4, cps: 1 };
  res.forEach((q, i) => { q.sup = res[i + 1] ? res[i + 1].t : 1e4; });
  const ends = [C0, C1, C2];
  const st = clock(ends);
  /* the cursor: after the last revealed character of the row being written */
  const cursor = C => {
    let row = 0, col = 0, typing = 0;
    for (let r = 0; r < NR; r++) {
      const q = R[r]; if (q.kind === 4 || C < q.t0) continue;
      const n = Math.min(rowLen(q.tok), Math.floor((C - q.t0) * q.cps));
      row = r; col = q.ind * 4 + n + (n >= rowLen(q.tok) && q.kind === 3 ? 2 : 0); typing = n < rowLen(q.tok) ? 1 : 0;
    }
    return { row, col, typing };
  };
  let fr = 0, frT = null;
  const upd = (t, b) => {
    const C = st.step(t, b, lib.stepsJS), cu = cursor(C);
    const goal = cu.row;
    if (st.jump || frT === null) fr = goal; else fr += (goal - fr) * (1 - Math.exp(-(t - frT) * 1.6));
    frT = t; st.cu = cu; return C;
  };
  const endX = r => (R[r].ind * 4 + rowLen(R[r].tok)) * CW;
  const toks = R.flatMap(q => { const a = q.tok.slice(0, NT); while (a.length < NT) a.push(0); return a; });
  /* the bed: a quiet room, keys for the person typing, lighter ticks and a breath of air for the model */
  const bed = k => {
    const out = k.amp(0);
    k.chain(k.src('brown'), k.filt('lowpass', 170), k.amp(.16), out);
    k.chain(k.src('pink'), k.filt('highpass', 5200), k.amp(.008), out);
    k.drone(out, [65.41, 98, 130.81], [.5, .25, .12], { level: .03, cutoff: 260 });
    let last = null;
    const shown = C => R.map(q => q.kind === 4 ? 0 : Math.max(0, Math.min(rowLen(q.tok), Math.floor((C - q.t0) * q.cps))));
    return { out,
      update() {
        const C = st.C, n = k.now();
        if (last === null || C < last.C - .01) { last = { C, s: shown(C) }; return; }
        const now = shown(C);
        R.forEach((q, r) => {
          const d = now[r] - last.s[r]; if (d <= 0) return;
          if (last.s[r] === 0 && q.kind !== 0) SND.air(k, n, { gain: .02, f: 5200 + k.R() * 1800, pan: .25 });
          for (let i = 0; i < Math.min(d, 4); i++) {
            const w = n + .005 + i * .033 / Math.min(d, 4);
            if (q.kind === 0) SND.key(k, w, { centre: 1500 + k.R() * 900, gain: .2, pan: -.15 + k.R() * .1, body: .012 });
            else SND.key(k, w, { centre: 3600 + k.R() * 2400, gain: .07, pan: .1 + k.R() * .3 });
          }
        });
        SND.cross(last.C, C, [strike.t], () => { k.knock(n, { f: 150, gain: .045 }); k.tone(185, n + .02, { gain: .025, dur: 1.4 }); });
        runs.forEach(q => { const steps = q.rb - q.ra + 1; SND.cross(last.C, C, Array.from({ length: steps }, (_, i) => q.rs + (q.re - q.rs) * i / steps), () => k.knock(n, { f: 560 + k.R() * 60, gain: .022, pan: -.35 })); });
        SND.cross(last.C, C, res.map(q => q.t), () => { k.tone(440, n, { gain: .05, dur: 2.6, pan: .2 }); k.tone(659.25, n + .07, { gain: .04, dur: 2.6, pan: .25 }); });
        last = { C, s: now };
      },
      beat(b, prev) { if (b < prev) k.tone(220, k.now(), { gain: .04 }); } };
  };
  return {
    kind: '3d', grain: .045, vig: .42, st, bed, trim: 1.5,
    cam: (t, b, m) => {
      upd(t, b);
      const P = lib.portrait(), back = lib.stepsJS([0, .15, 1], b), dr = Math.min(t, 90);
      const tz = -fr * LH + (P ? -.9 - back * 1.2 : .9 + back * 1.6);
      const tx = P ? 2.3 + back * .4 : 1.0 - back * 1.7;
      const h = (P ? 4.3 : 4.4) + back * (P ? 2.2 : 3.4), d = (P ? 2.5 : 4.6) + back * (P ? 1.8 : 3.2);
      return { ro: [tx - (P ? .25 : 1.0) + m[0] * .45 + Math.sin(dr * .05) * .15, h + m[1] * .2, tz - d + dr * .006], ta: [tx + m[0] * .12, 0, tz], f: P ? 1.9 : 1.85 };
    },
    uni: (t, b) => { const C = upd(t, b), cu = st.cu; return [C, cu.row, cu.col, cu.typing]; },
    wref: k => ({ prompt: [endX(0) + .35, 0, 0], answer: [endX(1) + .35, 0, -LH], code: [endX(6) + .35, 0, -6 * LH], result: [endX(10) + .9, 0, -10 * LH] })[k] || null,
    src: lib.COMMON + lib.LAND_A + GLYPH + `
#define NR ${NR}
#define NT ${NT}
const float LH=${F(LH)}, CW=${F(CW)};
const int KIND[NR]=int[NR](${R.map(q => q.kind).join(',')});
const int IND[NR]=int[NR](${R.map(q => q.ind).join(',')});
const float T0[NR]=float[NR](${R.map(q => F(q.t0)).join(',')});
const float CPS[NR]=float[NR](${R.map(q => F(q.cps)).join(',')});
const int TOK[${NR * NT}]=int[${NR * NT}](${toks.join(',')});
const vec4 RUN[${runs.length}]=vec4[${runs.length}](${runs.map(q => `vec4(${F(q.rs)},${F(q.re)},${q.ra}.,${q.rb}.)`).join(',')});
const vec3 RES[${res.length}]=vec3[${res.length}](${res.map(q => `vec3(${q.r}.,${F(q.t)},${F(q.sup)})`).join(',')});
const float STRIKE_T=${F(strike.t)};
const vec3 FIELD=vec3(.0105,.0099,.0093);
const vec3 FOG=vec3(.0125,.0118,.011);
int tokLen(int tk){ return tk>100?tk-100:(tk>0?tk:1); }
/* one glyph in its cell: q.x from the cell centre, q.y from the row's centre line (up the page) */
float glyph(int tk, vec2 q, float seed){
  const float BASE=-.13;
  if(tk>100) return sdRB(q-vec2(0.,BASE+.13),vec2(.07,.13),.028);
  if(tk>0){ float h=hash11(seed)>.7?.26:.18; return sdRB(q-vec2(0.,BASE+h*.5),vec2(.078,h*.5),.034); }
  q.y-=BASE+.09; float w=.017;
  if(tk==-1) return min(sdCap(q,vec2(-.07,0.),vec2(.07,0.),w),sdCap(q,vec2(0.,-.07),vec2(0.,.07),w));
  if(tk==-2) return min(sdCap(q,vec2(-.055,-.055),vec2(.055,.055),w),sdCap(q,vec2(-.055,.055),vec2(.055,-.055),w));
  if(tk==-3) return min(sdCap(q,vec2(-.075,.04),vec2(.075,.04),w),sdCap(q,vec2(-.075,-.04),vec2(.075,-.04),w));
  return min(sdCap(q,vec2(-.095,0.),vec2(.095,0.),w),min(sdCap(q,vec2(.095,0.),vec2(.035,.06),w),sdCap(q,vec2(.095,0.),vec2(.035,-.06),w)));
}
void main(){
  vec3 ro=uRo, rd=camRay(gl_FragCoord.xy);
  float t=rd.y<-1e-4?min(-ro.y/rd.y,400.):400.;
  vec2 xz=(ro+rd*t).xz;
  vec2 fw=fwidth(xz); float pix=max(max(fw.x,fw.y),1e-4);
  float C=uK.x;
  float tf=length(uTa-uRo);
  float aa=pix+abs(t-tf)*.0075;
  float detail=sat(1.6-aa/(CW*.3));
  float rowDetail=sat(1.6-aa/(LH*.28));
  /* the field: dark slate under a soft overhead light that follows the writing */
  vec2 tc=uTa.xz+vec2(1.6,-.6);
  float pool=exp(-dot(xz-tc,xz-tc)*.02);
  vec3 col=FIELD*(.75+.5*fbm3o(xz*.18+3.))*(.55+1.5*pool);
  col*=.92+.16*vnoise(xz*vec2(9.,30.));
  /* the gutter rule */
  col=mix(col,LINE*.55,sat(.5-(abs(xz.x+.32)-.006)/aa)*sat(-xz.y/LH+1.5)*smoothstep(uK.y+2.5,uK.y+.5,-xz.y/LH)*.8);
  /* rows */
  float rr=floor(-xz.y/LH+.5); int r=int(rr); float gy=xz.y+rr*LH;
  int c=int(floor(xz.x/CW)); float u=xz.x-(float(c)+.5)*CW;
  float band=smoothstep(-.17,-.12,gy)*smoothstep(.15,.1,gy);
  if(r>=0&&r<NR&&xz.x>-.2){
    int kind=KIND[r], ind=IND[r], pos=ind*4, tk=0, endc=pos;
    for(int k=0;k<NT;k++){ int v=TOK[r*NT+k]; if(v==0) break; int L=tokLen(v); if(c>=pos&&c<pos+L) tk=v; pos+=L+1; endc=pos-1; }
    float typed=(C-T0[r])*CPS[r], ord=float(c-ind*4);
    if(tk!=0&&ord<typed){
      float age=(typed-ord)/CPS[r];
      float g=sat(.5-glyph(tk,vec2(u,gy),float(r*61+c))/aa);
      g=mix(mix(.22,.5*band,rowDetail),g,detail);
      vec3 tone=kind==0?IVORY*.40:kind==1?MUTED*.62:kind==2?IVORY*.25:IVORY*.46;
      if(kind==1) tone*=1.-.6*sat((C-STRIKE_T)*3.);
      /* a newly completed glyph arrives bright and settles */
      float fresh=exp(-age*6.);
      tone=mix(tone,kind==0?IVORY*.55:IVORY*.62+COPPER*.25,fresh*(kind==0?.4:.85));
      /* code lights up as it runs */
      for(int k=0;k<${runs.length};k++){ vec4 q=RUN[k]; float pr=(C-q.x)/(q.y-q.x);
        if(kind==2&&rr>=q.z&&rr<=q.w&&pr>-.05&&pr<1.25){ float ar=q.z+floor(sat(pr)*(q.w-q.z+.999)); tone+=IVORY*.22*exp(-abs(rr-ar)*1.4)*step(rr,ar+.5)*smoothstep(1.25,1.,pr); } }
      col=mix(col,tone,g);
    }
    /* the direct answer is struck through */
    if(r==1&&C>STRIKE_T){ float sx=float(endc)*CW*sat((C-STRIKE_T)*3.);
      col=mix(col,MUTED*.62,sat(.5-(abs(gy+.005)-.017)/aa)*step(-.08,xz.x)*step(xz.x,sx+.06)); }
    /* the run marker steps down the gutter */
    for(int k=0;k<${runs.length};k++){ vec4 q=RUN[k]; float pr=(C-q.x)/(q.y-q.x);
      if(pr>0.&&pr<1.15&&rr>=q.z&&rr<=q.w){ float ar=q.z+floor(sat(pr)*(q.w-q.z+.999));
        float m=sat(.5-sdRB(vec2(xz.x+.62,gy+.02),vec2(.07,.15),.02)/aa);
        col=mix(col,COPPER*1.05,m*step(abs(rr-ar),.5)*smoothstep(1.15,1.,pr));
        col+=COPPER*.035*band*step(abs(rr-ar),.5)*smoothstep(1.15,1.,pr)*smoothstep(8.,0.,xz.x); } }
    /* each result gets a square mark; the latest is Copper */
    for(int k=0;k<${res.length};k++){ vec3 q=RES[k];
      if(rr==q.x&&C>q.y){ float on=sat((C-q.y)*5.);
        float m=sat(.5-sdRB(vec2(xz.x-(float(endc)+1.5)*CW,gy+.04),vec2(.075),.004)/aa)*on;
        col=mix(col,mix(COPPER*.95,IVORY*.3,sat((C-q.z)*2.)),m); } }
  } else if(r<0){
    /* earlier text, receding: prose and code from before this conversation */
    float hr=hash11(rr*1.37+.2), blk=hash11(floor(rr/7.)*3.1);
    if(hr>.1&&xz.x>-.2){
      int ind=blk>.5?int(hash11(rr*2.9)*2.99)*2:0, L=16+int(hash11(rr*.71)*30.), pos=ind;
      bool on=false;
      for(int k=0;k<12;k++){ int wl=2+int(hash11(rr*7.1+float(k)*1.9)*7.); if(c>=pos&&c<pos+wl) on=true; pos+=wl+1; if(pos>L) break; }
      if(on){ float g=sat(.5-glyph(3,vec2(u,gy),float(r*61+c))/aa);
        g=mix(mix(.2,.48*band,rowDetail),g,detail);
        col=mix(col,IVORY*.05*exp(rr*.03),g); }
    }
  }
  /* the Copper cursor, and its light on the page */
  vec2 cp=vec2((uK.z+.5)*CW,-uK.y*LH);
  float blink=uK.w>.5?1.:smoothstep(-.55,-.35,sin(uTime*5.93));
  float cm=sat(.5-sdRB(xz-cp-vec2(0.,-.13+.135),vec2(.085,.135),.012)/aa);
  vec2 dc=xz-cp-vec2(0.,.02);
  col+=COPPER*(.05+.05*blink)*exp(-dot(dc,dc)*1.6)+COPPER*.25*blink*exp(-dot(dc,dc)*28.);
  col=mix(col,COPPER*1.3,cm*(.15+.85*blink));
  /* depth: haze toward the far rows */
  col=mix(col,FOG,1.-exp(-max(t-5.,0.)*.045));
  vec2 sq=gl_FragCoord.xy/uRes.y;
  col+=vec3(.006,.0058,.0055)*smoothstep(.45,.85,fbm3o(sq*2.2+vec2(uTime*.02,uTime*.006)));
  fragColor=vec4(enc(tonemap(col*1.3)),1.);
}`,
  };
});

/* ───────────────────────── hc-ascode: diagrams as code ─────────────────────────
   Beat 0: a box-and-arrow diagram in a drawing tool, one box selected under the pointer.
   Beat 1: box by box, each outline unrolls into a line of text; each arrow shrinks into the arrow in its
   line. The diagram is now diagram-as-code, and a Copper cursor waits at its end.
   Beat 2: the text is input to the next step: the cursor adds a line, and the diagram drawn from the text
   gains the new box, in Copper. */
const POINTER = `
float sdPointer(vec2 p){
  vec2 v[7]=vec2[7](vec2(0.,0.),vec2(0.,-1.),vec2(.24,-.77),vec2(.4,-1.13),vec2(.56,-1.06),vec2(.4,-.7),vec2(.71,-.7));
  float d=dot(p-v[0],p-v[0]), sg=1.;
  for(int i=0,j=6;i<7;j=i,i++){ vec2 e=v[j]-v[i], w=p-v[i], b=w-e*sat(dot(w,e)/dot(e,e)); d=min(d,dot(b,b));
    bvec3 c=bvec3(p.y>=v[i].y,p.y<v[j].y,e.x*w.y>e.y*w.x); if(all(c)||all(not(c))) sg*=-1.; }
  return sg*sqrt(d); }
`;
VE.define('hc-ascode', (s, lib) => {
  const { F } = lib;
  const ARW = -4, NT = 4;
  const len = tk => tk === ARW ? 2 : tk;
  const rowLen = (ind, tok) => ind + tok.reduce((a, t) => a + len(t), 0) + tok.length - 1;
  /* the diagram: four boxes, four arrows (in the drawing tool's own units: the window is 1.3 by 1) */
  const BX = [[-.34, -.05], [.07, .2], [.07, -.3], [.47, -.05]], BH = [.105, .062];
  const ED = [[0, 1], [0, 2], [1, 3], [2, 3]];
  const rows = [[0, [5, 2]], [2, [1, 6]], [2, [1, 5]], [2, [1, 7]], [2, [1, 4]], [2, [1, ARW, 1]], [2, [1, ARW, 1]], [2, [1, ARW, 1]], [2, [1, ARW, 1]], [2, [1, ARW, 1]]];
  /* timeline, in seconds of the scene's own clock */
  const T = { frame: .1, boxes: .65, edges: 1.3, ptr: 1.55, sel: 2.1, e0: 2.7,
    fade: 2.75, head: 2.9, morph: 3.05, mstep: .5, mdur: .78, edge: 5.1, estep: .36, edur: .62, e1: 7.5,
    lay: 7.5, arrow: 8.35, render: 8.6, type: 9.75, add: 10.25, e2: 11.2 };
  const rt = [T.head, ...BX.map((_, i) => T.morph + i * T.mstep + T.mdur - .12), ...ED.map((_, j) => T.edge + j * T.estep + T.edur - .1), T.type];
  const rc = [30, 34, 34, 34, 34, 40, 40, 40, 40, 9];
  const st = clock([T.e0, T.e1, T.e2]);
  const toks = rows.flatMap(([, t]) => { const a = t.slice(); while (a.length < NT) a.push(0); return a; });
  /* the bed: a studio hush; mouse clicks in the drawing tool, a zip for each outline that unrolls,
     keys as the text arrives, and a soft chime when the diagram is drawn again from the text */
  const bed = k => {
    const out = k.amp(0);
    k.chain(k.src('brown'), k.filt('lowpass', 150), k.amp(.12), out);
    k.chain(k.src('pink'), k.filt('bandpass', 1300, .5), k.amp(.01), out);
    k.drone(out, [73.42, 110, 146.83], [.5, .22, .1], { level: .026, cutoff: 300 });
    const click = (w, p) => { SND.key(k, w, { centre: 950 + k.R() * 300, gain: .16, pan: p }); k.knock(w, { f: 260, gain: .012, pan: p }); };
    const ev = [
      ...BX.map((_, i) => [T.boxes + i * .16, w => click(w, -.1 + i * .12)]),
      ...ED.map((_, j) => [T.edges + j * .12, w => SND.zip(k, w, { gain: .012, f0: 2400, f1: 4200, dur: .3, pan: .1 })]),
      [T.sel, w => click(w, .2)],
      ...BX.map((_, i) => [T.morph + i * T.mstep, w => SND.zip(k, w, { gain: .03, dur: T.mdur, pan: -.2 + i * .12 })]),
      ...ED.map((_, j) => [T.edge + j * T.estep, w => SND.zip(k, w, { gain: .018, f0: 1200, f1: 2600, dur: T.edur, pan: .1 })]),
      [T.render, w => { k.tone(523.25, w, { gain: .035, dur: 2.4, pan: .3 }); k.tone(783.99, w + .08, { gain: .025, dur: 2.4, pan: .35 }); }],
      [T.add + .25, w => k.tone(659.25, w, { gain: .05, dur: 3, pan: .35 })],
    ];
    let last = null;
    const shown = C => rows.map(([ind, tok], r) => Math.max(0, Math.min(rowLen(ind, tok) - ind, Math.floor((C - rt[r]) * rc[r]))));
    return { out,
      update() {
        const C = st.C, n = k.now();
        if (last === null || C < last.C - .01) { last = { C, s: shown(C) }; return; }
        const now = shown(C);
        now.forEach((v, r) => { const d = v - last.s[r]; for (let i = 0; i < Math.min(d, 3); i++) SND.key(k, n + .005 + i * .011, { centre: r === 9 ? 3800 + k.R() * 1800 : 2600 + k.R() * 1600, gain: r === 9 ? .09 : .05, pan: -.1 + k.R() * .2 }); });
        ev.forEach(([t, fn]) => { if (t > last.C && t <= C) fn(n + .01); });
        last = { C, s: now };
      },
      beat(b, prev) { if (b < prev) k.tone(220, k.now(), { gain: .04 }); } };
  };
  return {
    kind: '2d', grain: .03, vig: .2, st, bed, trim: 2.1,
    rect: (W, H) => W < H ? { x0: W * .06, y0: H * .45, x1: W * .94, y1: H - 104 } : { x0: W * .45, y0: H * .14, x1: W * .95, y1: Math.min(H * .86, H - 96) },
    uni: (t, b) => [st.step(t, b, lib.stepsJS)],
    src: lib.COMMON + lib.DIAG + GLYPH + POINTER + `
#define NR ${rows.length}
#define NT ${NT}
const float CW=.03, RH=.085, Y0=.33, X0=-.56;
const int TOK[${rows.length * NT}]=int[${rows.length * NT}](${toks.join(',')});
const int IND[NR]=int[NR](${rows.map(r => r[0]).join(',')});
const int RLEN[NR]=int[NR](${rows.map(r => rowLen(r[0], r[1])).join(',')});
const float RT[NR]=float[NR](${rt.map(F).join(',')});
const float RC[NR]=float[NR](${rc.map(F).join(',')});
const vec2 BX[4]=vec2[4](${BX.map(b => `vec2(${F(b[0])},${F(b[1])})`).join(',')});
const vec2 BH=vec2(${F(BH[0])},${F(BH[1])});
const ivec2 ED[4]=ivec2[4](${ED.map(e => `ivec2(${e[0]},${e[1]})`).join(',')});
int tokLen(int tk){ return tk<0?2:tk; }
float ez(float x){ x=sat(x); return x*x*(3.-2.*x); }
float rowY(int r){ return Y0-float(r)*RH; }
/* a box outline that unrolls into a straight line from r0, length L, as m goes 0 to 1 */
float unroll(vec2 l, vec2 c, vec2 h, vec2 r0, float L, float m){
  vec2 cs[5]=vec2[5](vec2(-h.x,h.y),vec2(h.x,h.y),vec2(h.x,-h.y),vec2(-h.x,-h.y),vec2(-h.x,h.y));
  float per=4.*(h.x+h.y), acc=0., d=1e9, lift=.06*sin(3.14159*m);
  for(int k=0;k<4;k++){ vec2 a=cs[k], b=cs[k+1]; float sl=length(b-a);
    for(int j=0;j<3;j++){ float f0=float(j)/3., f1=float(j+1)/3., s0=(acc+sl*f0)/per, s1=(acc+sl*f1)/per;
      vec2 p0=mix(c+mix(a,b,f0),r0+vec2(s0*L,0.),m)+vec2(0.,lift*sin(3.14159*s0));
      vec2 p1=mix(c+mix(a,b,f1),r0+vec2(s1*L,0.),m)+vec2(0.,lift*sin(3.14159*s1));
      d=min(d,sdSeg(l,p0,p1)); }
    acc+=sl; }
  return d; }
float arrowD(vec2 l, vec2 a, vec2 b, float hs){ vec2 dir=normalize(b-a), n=vec2(-dir.y,dir.x);
  return min(sdSeg(l,a,b),min(sdSeg(l,b,b-dir*hs+n*hs*.62),sdSeg(l,b,b-dir*hs-n*hs*.62))); }
vec2 edgeA(int j){ vec2 a=BX[ED[j].x], b=BX[ED[j].y]; return a+vec2(BH.x*sign(b.x-a.x),0.); }
vec2 edgeB(int j){ vec2 a=BX[ED[j].x], b=BX[ED[j].y]; return b-vec2(BH.x*sign(b.x-a.x),0.); }
void main(){
  vec2 P=gl_FragCoord.xy; float sc=uRes.y/1080.; float C=uK.x;
  vec3 col=CANVAS;
  /* a faint ground of smoke, as on the diagram scene */
  vec2 sq=P/uRes.y;
  col*=1.+.45*smoothstep(.4,.9,fbm3o(sq*1.6+vec2(uTime*.015,uTime*.005)));
  vec2 O=Q2P(vec2(0.)), TR=Q2P(vec2(1.)), PS=TR-O;
  /* layout: the window, centred, then (beat 2) up and left with the drawn result down and right */
  float L=ez((C-${F(T.lay)})/1.);
  float k0=min(PS.x*.86/1.3,PS.y*.9);
  vec2 c0=vec2(O.x+PS.x*.5,O.y+PS.y*.06+k0*.5);
  bool port=PS.x<PS.y;
  vec2 ls=port?vec2(PS.x*.74,PS.y*.5):vec2(PS.x*.6,PS.y*.52); float k2=min(ls.x/1.3,ls.y);
  vec2 c2=vec2(O.x+k2*.65,TR.y-k2*.5);
  float k=mix(k0,k2,L); vec2 wc=mix(c0,c2,L);
  vec2 l=(P-wc)/k; float px=1./k; float w1=1.3*sc*px, w2=2.*sc*px;
  float inWin=step(abs(l.x),.65)*step(abs(l.y),.5);
  /* the window frame draws itself in */
  float fr=ez((C-${F(T.frame)})/.6);
  float per=atan(l.y,-l.x)/6.2832+.5;
  float frame=stroke(abs(sdBoxO(l,vec2(0.),vec2(.65,.5)))/px,1.4*sc)*step(per,fr);
  col=mix(col,LINE2,frame);
  col=mix(col,LINE2,stroke(abs(l.y-.42)/px,1.2*sc)*step(abs(l.x),.65)*fr);
  float dots=0.;
  for(int i=0;i<2;i++) dots=max(dots,stroke(abs(sdBoxO(l,vec2(-.6+float(i)*.045,.46),vec2(.012)))/px,1.1*sc));
  col=mix(col,LINE2,dots*fr);
  /* the drawing tool's palette and grid, which go when the diagram becomes text */
  float tool=ez((C-.5)/.4)*(1.-ez((C-${F(T.fade)})/.4));
  if(tool>.001&&inWin>0.){
    col=mix(col,LINE2,stroke(abs(l.x+.53)/px,1.2*sc)*step(l.y,.42)*tool);
    vec2 g=abs(fract((l-vec2(.0,.0))/.06+.5)-.5)*.06;
    col=mix(col,LINE2,stroke(length(g)/px,1.6*sc)*.55*step(-.53,l.x)*step(l.y,.42)*tool);
    vec2 ic=vec2(-.59,.33);
    float id=abs(sdBoxO(l,ic,vec2(.022)));
    id=min(id,abs(length(l-ic-vec2(0.,-.1))-.024));
    vec2 dq=l-ic-vec2(0.,-.2); id=min(id,abs(abs(dq.x)+abs(dq.y)-.028));
    id=min(id,arrowD(l,ic+vec2(-.024,-.32),ic+vec2(.024,-.28),.016));
    col=mix(col,MUTED,stroke(id/px,1.2*sc)*tool);
  }
  /* boxes: drawn in the tool, then unrolled into lines of text */
  for(int i=0;i<4;i++){
    float m=ez((C-(${F(T.morph)}+float(i)*${F(T.mstep)}))/${F(T.mdur)});
    float on=ez((C-(${F(T.boxes)}+float(i)*.16))/.3);
    vec2 c=BX[i]; vec2 r0=vec2(X0+2.*CW,rowY(i+1)+.002);
    float Lr=float(RLEN[i+1]-2)*CW;
    if(m<.001){
      float sd=sdBoxO(l,c,BH);
      col=mix(col,CANVAS,step(sd,0.)*on);
      col=mix(col,IVORY*.8,stroke(abs(sd)/px,1.5*sc)*on);
      /* a short label inside the box */
      col=mix(col,MUTED,stroke(sdSeg(l,c-vec2(.05,0.),c+vec2(.05*(.6+.4*hash11(float(i))),0.))/px,2.4*sc)*on*.8);
    } else {
      vec2 bmin=min(c-BH,r0)-.08, bmax=max(c+BH,r0+vec2(Lr,0.))+.08;
      if(all(greaterThan(l,bmin))&&all(lessThan(l,bmax))){
        float d=unroll(l,c,BH,r0,Lr,m);
        col=mix(col,mix(IVORY*.8,MUTED,m),stroke(d/px,1.5*sc)*(1.-ez((m-.82)/.18)));
      }
    }
  }
  /* arrows: drawn in the tool, then shrunk into the arrow of each line of text */
  for(int j=0;j<4;j++){
    float m=ez((C-(${F(T.edge)}+float(j)*${F(T.estep)}))/${F(T.edur)});
    float on=ez((C-(${F(T.edges)}+float(j)*.12))/.3);
    vec2 a=edgeA(j), b=edgeB(j); float y=rowY(j+5)-.004;
    vec2 a1=vec2(X0+(4.+.18)*CW,y), b1=vec2(X0+(6.-.18)*CW,y);
    vec2 pa=mix(a+(b-a)*.03,a1,m), pb=mix(b-(b-a)*.03,b1,m);
    float lg=mix(1.,on,step(m,.001));
    col=mix(col,mix(MUTED,MUTED,m),stroke(arrowD(l,pa,mix(pa,pb,lg),mix(.032,.016,m))/px,1.3*sc)*on);
  }
  /* the selection and the pointer */
  float sel=ez((C-${F(T.sel)})/.25)*tool;
  if(sel>.001){
    vec2 c=BX[1]; vec2 h=BH+.016;
    float ds=abs(sdBoxO(l,c,h));
    col=mix(col,MUTED,stroke(ds/px,1.*sc)*dashm((l.x+l.y)/px,5.*sc,4.*sc)*sel);
    for(int q=0;q<4;q++){ vec2 hc=c+h*vec2(q<2?-1.:1.,(q==0||q==2)?-1.:1.);
      float hd=sdBoxO(l,hc,vec2(.011));
      col=mix(col,CANVAS,step(hd,0.)*sel); col=mix(col,IVORY*.85,stroke(abs(hd)/px,1.2*sc)*sel); }
  }
  float pm=ez((C-${F(T.ptr)})/.6);
  vec2 tip=mix(vec2(.36,-.42),BX[1]+BH+vec2(.012,-.03),pm)+vec2(.004*sin(uTime*.9),.003*sin(uTime*1.3))*pm;
  float pd=sdPointer((l-tip)/.06)*.06;
  float pon=ez((C-1.4)/.3)*tool;
  col=mix(col,CANVAS,step(pd,0.)*pon);
  col=mix(col,IVORY*.9,stroke(abs(pd)/px,1.3*sc)*pon);
  /* the text: rows of glyphs */
  float rf=(Y0+RH*.5-l.y)/RH; int r=int(floor(rf));
  if(r>=0&&r<NR&&inWin>0.&&l.x>X0){
    float gy=l.y-rowY(r);
    int c=int(floor((l.x-X0)/CW)); float u=l.x-X0-(float(c)+.5)*CW;
    int pos=IND[r], tk=0, ci=0, tp=0;
    for(int q=0;q<NT;q++){ int v=TOK[r*NT+q]; if(v==0) break; int Lq=tokLen(v); if(c>=pos&&c<pos+Lq){ tk=v; ci=c-pos; tp=pos; } pos+=Lq+1; }
    float typed=(C-RT[r])*RC[r], ord=float(c-IND[r]);
    if(tk!=0&&ord<typed&&!(tk<0&&r>=5&&r<=8)){
      float d;
      if(tk>0){ float h=hash11(float(r*37+c))>.7?.036:.026; d=sdRB(vec2(u,gy+.017-h*.5),vec2(.0105,h*.5),.004); }
      else { float x0=X0+float(tp)*CW; d=arrowD(l,vec2(x0+.18*CW,rowY(r)-.004),vec2(x0+1.82*CW,rowY(r)-.004),.016)-.0035; }
      float g=sat(.5-d/px);
      float age=(typed-ord)/RC[r];
      vec3 tone=r==9?IVORY*.85:MUTED;
      tone=mix(tone,IVORY,exp(-age*5.)*.7);
      col=mix(col,tone,g);
    }
  }
  /* the Copper cursor at the end of the text */
  float cOn=ez((C-${F(T.e1 - .5)})/.3);
  float tr=ez((C-${F(T.type)})/.08);
  float crow=mix(8.,9.,tr);
  float ccol=mix(8.,2.+min(floor(max(C-${F(T.type)},0.)*${F(rc[9])}),6.)+1.,tr);
  vec2 cp=vec2(X0+(ccol+.5)*CW,rowY(int(crow))+.002);
  float typing=step(${F(T.type)},C)*step(C,${F(T.type + 7 / rc[9])});
  float blink=max(typing,smoothstep(-.55,-.35,sin(uTime*5.93)));
  col=mix(col,COPPER,sat(.5-sdBoxO(l,cp,vec2(.0115,.019))/px)*cOn*blink);
  /* beat 2: the arrow to the next step, and the diagram drawn from the text */
  float on2=ez((C-${F(T.arrow - .3)})/.4);
  if(on2>.001){
    vec2 rs=port?vec2(PS.x*.64,PS.y*.38):vec2(PS.x*.5,PS.y*.38); float kr=min(rs.x/1.3,rs.y);
    vec2 rcn=vec2(TR.x-kr*.65,O.y+PS.y*.04+kr*.5);
    vec2 s0=wc+vec2(.65,-.2)*k, s1=vec2(rcn.x-kr*.2,s0.y), s2=vec2(s1.x,rcn.y+kr*.5+8.*sc);
    float ap=ez((C-${F(T.arrow)})/.5);
    float seg1=length(s1-s0), seg2=length(s2-s1), tot=seg1+seg2, prog=ap*tot;
    vec2 e1=s0+(s1-s0)*sat(prog/seg1), e2=s1+(s2-s1)*sat((prog-seg1)/seg2);
    float ad=min(sdSeg(P,s0,e1),prog>seg1?sdSeg(P,s1,e2):1e9);
    if(ap>.98) ad=min(ad,arrowD(P,s1,s2,9.*sc));
    col=mix(col,MUTED,stroke(ad,1.3*sc)*on2);
    vec2 rl=(P-rcn)/kr; float rpx=1./kr;
    const vec2 RB[5]=vec2[5](vec2(-.47,0.),vec2(-.13,.25),vec2(-.13,-.25),vec2(.2,0.),vec2(.5,0.));
    const vec2 RH2=vec2(.095,.065);
    col=mix(col,LINE2,stroke(abs(sdBoxO(rl,vec2(0.),vec2(.65,.5)))/rpx,1.2*sc)*ez((C-${F(T.render - .2)})/.4));
    for(int i=0;i<4;i++){
      float o=ez((C-(${F(T.render)}+float(i)*.16))/.3);
      float sd=sdBoxO(rl,RB[i],RH2);
      col=mix(col,IVORY*.8,stroke(abs(sd)/rpx,1.4*sc)*o);
      col=mix(col,MUTED,stroke(sdSeg(rl,RB[i]-vec2(.045,0.),RB[i]+vec2(.045*(.6+.4*hash11(float(i))),0.))/rpx,2.2*sc)*o*.8);
    }
    for(int j=0;j<4;j++){ int ia=ED[j].x, ib=ED[j].y; vec2 a=RB[ia], b=RB[ib];
      float o=ez((C-(${F(T.render + .55)}+float(j)*.1))/.3);
      vec2 aa=a+vec2(RH2.x,0.), bb=b-vec2(RH2.x,0.);
      col=mix(col,MUTED,stroke(arrowD(rl,aa,mix(aa,bb,o),.03)/rpx,1.2*sc)*step(.01,o)); }
    float ne=ez((C-${F(T.add)})/.5);
    vec2 da=RB[3]+vec2(RH2.x,0.), db=RB[4]-vec2(RH2.x,0.);
    col=mix(col,COPPER,stroke(arrowD(rl,da,mix(da,db,ne),.03)/rpx,1.6*sc)*step(.01,ne));
    float sdE=sdBoxO(rl,RB[4],RH2);
    float pe=atan(rl.y-RB[4].y,-(rl.x-RB[4].x))/6.2832+.5;
    col=mix(col,COPPER,stroke(abs(sdE)/rpx,1.8*sc)*step(pe,ez((C-${F(T.add + .25)})/.5)));
    col=mix(col,COPPER,stroke(sdSeg(rl,RB[4]-vec2(.045,0.),RB[4]+vec2(.03,0.))/rpx,2.2*sc)*ez((C-${F(T.add + .7)})/.3)*.9);
  }
  fragColor=vec4(enc(col),1.);
}`,
  };
});

/* ───────────────────────── hc-canvas: low-code against high-code ─────────────────────────
   Beat 0: a stream of text in Copper, branching and composing as it goes.
   Beat 1: a point-and-click canvas, boxed in: a pointer drags widgets into place one at a time.
   Beat 2: the stream branches further. Beat 3: the canvas turns into text; the box dissolves and the stream
   fills the drawing. */
VE.define('hc-canvas', (s, lib) => {
  const { F } = lib;
  /* tracks of text: [u0, u1, uS, uM, vA, vB, vM, reveal start, reveal time] in lane units */
  const TK = [
    [.02, .21, 9, 9, 0, 0, 0, .15, .6],
    [.2, .62, .2, .54, 0, .6, .3, .7, .9], [.2, .62, 9, .54, 0, 0, .3, .7, .9], [.2, .97, .2, 9, 0, -.6, -.6, .7, 1.5], [.62, .97, 9, 9, .3, .3, .3, 1.55, .8],
    [.7, .97, .7, 9, .3, .6, .6, 4.75, .8], [.42, .97, .42, 9, -.6, -.9, -.9, 4.85, 1.1], [.3, .97, .3, 9, -.6, -.3, -.3, 5.0, 1.2],
    [.08, .97, .08, 9, 0, .9, .9, 7.9, 1.6],
  ];
  const T = { e0: 2.5, frame: 2.6, e1: 4.6, e2: 6.7, dis: 6.8, e3: 9.8 };
  const st = clock([T.e0, T.e1, T.e2, T.e3]);
  /* the pointer's loop: one widget every TC seconds, four widgets, a pause, then again */
  const TC = 3.2, CYC = 4 * TC + 1.6, OFF = 1.0;
  /* the bed: a warm pad under the stream of text, its quick soft ticks; the canvas's slow mouse clicks
     and the scuff of a drag; and when the canvas becomes text, a swell */
  const bed = k => {
    const out = k.amp(0);
    const pad = k.drone(out, [110, 164.81, 220], [.4, .25, .14], { level: .03, cutoff: 620 }); k.lfo(.07, .008, pad.gain);
    k.chain(k.src('brown'), k.filt('lowpass', 140), k.amp(.09), out);
    const scuff = k.amp(0); k.chain(k.src('pink'), k.filt('bandpass', 700, .8), scuff, out);
    let last = null, nextTick = k.now() + .3, lastPh = null;
    return { out,
      update(t) {
        const C = st.C, n = k.now();
        const grown = TK.filter(q => C > q[7] + q[8] * .5).length;
        const rate = 3 + grown * 2.2;
        let guard = 0;
        while (nextTick < n + .12 && guard++ < 8) { const w = Math.max(nextTick, n + .005); SND.key(k, w, { centre: 4200 + k.R() * 2600, gain: .035 + k.R() * .02, pan: .1 + k.R() * .5 }); nextTick = w + (.4 + k.R() * .9) / rate; }
        const cin = C > T.frame && C < T.dis;
        const ph = (t + OFF) % CYC, kc = Math.floor(ph / TC), f = (ph / TC) % 1;
        if (cin && lastPh !== null && kc < 4) {
          const lk = Math.floor(lastPh / TC), lf = (lastPh / TC) % 1;
          const crossed = x => (lk === kc && lf < x && f >= x) || (lk !== kc && f >= x && x < .5);
          if (crossed(.22) || crossed(.84)) { SND.key(k, n + .01, { centre: 1000 + k.R() * 250, gain: .16, pan: -.25 }); k.knock(n + .01, { f: 240, gain: .012, pan: -.25 }); }
        }
        scuff.gain.setTargetAtTime(cin && kc < 4 && f > .3 && f < .84 ? .014 : 0, n, .08);
        if (last !== null && T.dis > last && T.dis <= C) { k.swell(out, n, { gain: .16, cutoff: 260, dur: 3 }); [146.83, 220, 293.66].forEach((fq, i) => k.tone(fq, n + .3 + i * .12, { gain: .045, dur: 4, pan: (i - 1) * .3 })); }
        last = C; lastPh = ph;
      },
      beat(b, prev) { if (b < prev) k.tone(220, k.now(), { gain: .04 }); else if (b === 2) k.tone(293.66, k.now(), { gain: .04, dur: 2.6, pan: .3 }); } };
  };
  return {
    kind: '2d', grain: .03, vig: .2, st, TC, CYC, OFF, bed, trim: 2.4,
    rect: (W, H) => W < H ? { x0: W * .06, y0: H * .45, x1: W * .94, y1: H - 100 } : { x0: W * .45, y0: H * .12, x1: W * .95, y1: Math.min(H * .87, H - 92) },
    uni: (t, b) => [st.step(t, b, lib.stepsJS)],
    src: lib.COMMON + lib.DIAG + GLYPH + POINTER + `
#define NK ${TK.length}
const float TC=${F(TC)}, CYC=${F(CYC)}, OFF=${F(OFF)};
const vec4 TU[NK]=vec4[NK](${TK.map(k => `vec4(${k.slice(0, 4).map(F).join(',')})`).join(',')});
const vec3 TV[NK]=vec3[NK](${TK.map(k => `vec3(${k.slice(4, 7).map(F).join(',')})`).join(',')});
const vec2 TR_[NK]=vec2[NK](${TK.map(k => `vec2(${F(k[7])},${F(k[8])})`).join(',')});
float ez(float x){ x=sat(x); return x*x*(3.-2.*x); }
float dez(float x){ return (x<0.||x>1.)?0.:6.*x*(1.-x); }
const vec2 SLOT[4]=vec2[4](vec2(-.47,-.04),vec2(-.13,-.04),vec2(.21,-.04),vec2(.55,-.04));
const vec2 WH=vec2(.11,.075);
vec2 icon(int k){ return vec2(-.85,.22-float(k)*.15); }
float iconD(vec2 q, int k){
  if(k==0) return abs(sdBoxO(q,vec2(0.),vec2(.032,.024)));
  if(k==1) return abs(length(q)-.03);
  if(k==2) return abs(abs(q.x)+abs(q.y)-.034);
  return abs(sdBoxO(q,vec2(0.),vec2(.036,.018)))+0.*q.x; }
float arrowD(vec2 l, vec2 a, vec2 b, float hs){ vec2 dir=normalize(b-a), n=vec2(-dir.y,dir.x);
  return min(sdSeg(l,a,b),min(sdSeg(l,b,b-dir*hs+n*hs*.62),sdSeg(l,b,b-dir*hs-n*hs*.62))); }
void main(){
  vec2 P=gl_FragCoord.xy; float sc=uRes.y/1080.; float C=uK.x;
  vec3 col=CANVAS;
  vec2 sq=P/uRes.y;
  col*=1.+.45*smoothstep(.4,.9,fbm3o(sq*1.6+vec2(uTime*.015,uTime*.005)));
  vec2 O=Q2P(vec2(0.)), TRp=Q2P(vec2(1.)), PS=TRp-O;
  /* ── the low-code canvas ── */
  float gone=ez((C-${F(T.dis)})/.9);
  float cin=ez((C-${F(T.frame)})/.6)*(1.-gone);
  float wk=min(PS.x*.98/1.9,PS.y*.42); vec2 wc=vec2(O.x+.95*wk+PS.x*.005,O.y+PS.y*.755);
  vec2 l=(P-wc)/wk; float px=1./wk;
  float lp=ez((C-${F(T.frame)})/.7);
  float per=atan(l.y,-l.x)/6.2832+.5;
  if(cin>.001||gone<.999){
    float dsh=mix(1.,dashm((l.x+l.y*1.3)/px,7.*sc,5.*sc),ez((C-${F(T.dis)})/.3));
    float fa=cin*dsh;
    col=mix(col,LINE2,stroke(abs(sdBoxO(l,vec2(0.),vec2(.95,.5)))/px,1.4*sc)*step(per,lp)*fa);
    col=mix(col,LINE2,stroke(abs(l.y-.4)/px,1.2*sc)*step(abs(l.x),.95)*fa);
    col=mix(col,LINE2,stroke(abs(l.x+.75)/px,1.2*sc)*step(l.y,.4)*step(-.5,l.y)*fa);
    /* the canvas inside the tool: a box within the box */
    float ci=sdBoxO(l,vec2(.09,-.03),vec2(.79,.39));
    col=mix(col,LINE2,stroke(abs(ci)/px,1.1*sc)*fa*.9);
    vec2 g=abs(fract(l/.05+.5)-.5)*.05;
    col=mix(col,LINE2,stroke(length(g)/px,1.5*sc)*.5*step(ci,0.)*fa);
    for(int i=0;i<2;i++) col=mix(col,LINE2,stroke(abs(sdBoxO(l,vec2(-.9+float(i)*.045,.45),vec2(.011)))/px,1.1*sc)*fa);
    for(int k=0;k<4;k++) col=mix(col,MUTED,stroke(iconD(l-icon(k),k)/px,1.2*sc)*fa);
  }
  /* the pointer's loop */
  float ph=mod(uTime+OFF,CYC); int kc=int(floor(ph/TC)); float f=fract(ph/TC);
  float reset=1.-ez((ph-(CYC-.6))/.5);
  vec2 rest=vec2(.62,-.36);
  vec2 ptip=rest; float drag=0.; vec2 dpos=vec2(0.); int dk=-1;
  if(kc<4){
    vec2 from=kc==0?rest:SLOT[kc-1]+vec2(.06,-.05);
    vec2 ic=icon(kc)+vec2(.006,-.008), sl=SLOT[kc]+vec2(.03,-.03);
    if(f<.22) ptip=mix(from,ic,ez(f/.22));
    else if(f<.3) ptip=ic;
    else if(f<.84){ ptip=mix(ic,sl,ez((f-.3)/.54)); drag=1.; }
    else ptip=sl+vec2(.01,-.01)*ez((f-.84)/.16);
    dk=kc; dpos=ptip-vec2(.03,-.03);
  }
  float press=step(.22,f)*step(f,.3)+step(.84,f)*step(f,.9);
  /* widgets: placed, dragged, then (beat 3) turned into text that falls into the stream */
  for(int k=0;k<4;k++){
    float placed=(k<kc||(k==kc&&f>.86)||kc>=4)?reset:0.;
    placed=mix(placed,1.,gone);
    float tx=ez((C-(${F(T.dis + .1)}+float(k)*.14))/.45);
    float fall=ez((C-(${F(T.dis + .45)}+float(k)*.14))/.9);
    vec2 c=SLOT[k]+vec2(0.,-fall*1.1);
    float sd=sdBoxO(l,c,WH);
    float a=placed*(gone>.001?1.:cin)*(1.-fall);
    if(a>.001){
      col=mix(col,CANVAS,step(sd,0.)*a*(1.-tx));
      col=mix(col,IVORY*.78,stroke(abs(sd)/px,1.4*sc)*a*(1.-tx));
      col=mix(col,MUTED,stroke(iconD(l-c,k)/px,1.2*sc)*a*(1.-tx));
      /* as text: a short row of Copper glyphs where the widget was */
      vec2 q=l-c; float cw=.034; float n=floor(q.x/cw+3.5);
      vec2 cq=vec2(q.x-(n-3.)*cw,q.y);
      float h=hash11(n+float(k)*9.)>.65?.05:.036;
      float gd=sdRB(cq-vec2(0.,h*.5-.02),vec2(.0105,h*.5),.004);
      col=mix(col,COPPER*.9,sat(.5-gd/px)*step(0.,n)*step(n,6.)*step(.2,hash11(n*1.7+float(k)))*tx*a);
    }
    if(k>0&&k<=kc+1){
      float on=(k<kc||(k==kc&&f>.86)||kc>=4)?reset:0.; on=mix(on,1.,gone)*(gone>.001?1.-ez((C-${F(T.dis + .1)})/.4):cin);
      vec2 a0=SLOT[k-1]+vec2(WH.x,0.), b0=SLOT[k]-vec2(WH.x,0.);
      col=mix(col,MUTED,stroke(arrowD(l,a0,b0,.03)/px,1.2*sc)*on);
    }
  }
  if(dk>=0&&drag>0.){
    float sd=sdBoxO(l,dpos,WH);
    col=mix(col,IVORY*.6,stroke(abs(sd)/px,1.2*sc)*dashm((l.x-l.y)/px,5.*sc,4.*sc)*cin*reset);
  }
  float pd=sdPointer((l-ptip)/(.07*(1.-.12*press)))*.07;
  float pa=cin*reset;
  col=mix(col,CANVAS,step(pd,0.)*pa);
  col=mix(col,IVORY*.9,stroke(abs(pd)/px,1.3*sc)*pa);
  /* ── the text stream ── */
  float ex=ez((C-${F(T.dis + .3)})/1.3);
  float lyc=O.y+PS.y*mix(.235,.5,ex), lh2=PS.y*mix(.19,.43,ex);
  float u=(P.x-O.x)/PS.x;
  float cw=max(PS.y*.021,7.*sc), xh=cw*.72, asc=cw*1.02, gw=cw*.31;
  float speed=cw*3.2;
  for(int i=0;i<NK;i++){
    vec4 tu=TU[i]; vec3 tv=TV[i]; vec2 tr=TR_[i];
    float grow=ez((C-tr.x)/tr.y); if(grow<.001) continue;
    float ue=mix(tu.x,tu.y,grow);
    if(u<tu.x-.02||u>ue+.03) continue;
    float xs=(u-tu.z)/.08, xm=(u-tu.w)/.08;
    float v=mix(mix(tv.x,tv.y,ez(xs)),tv.z,ez(xm));
    float dv=((tv.y-tv.x)*dez(xs)*(1.-ez(xm))+(tv.z-mix(tv.x,tv.y,ez(xs)))*dez(xm))/.08;
    float slope=dv*lh2/PS.x;
    float y=lyc+v*lh2, dy=P.y-y, d=abs(dy)/sqrt(1.+slope*slope);
    float flt=1.-sat(abs(slope)*6.);
    float inU=step(tu.x,u)*step(u,ue);
    /* the line itself where it bends, glyphs where it runs straight */
    col=mix(col,COPPER*.8,stroke(d,1.4*sc)*(1.-flt)*inU);
    float xg=P.x-uTime*speed-float(i)*31.7;
    float n=floor(xg/cw), cu=xg-(n+.5)*cw;
    float hh=hash11(n*1.31+float(i)*7.7)>.72?asc:xh;
    float word=step(.18,hash11(n*.73+float(i)*3.1))*step(.06,fract(n*.137+float(i)*.31));
    float gd=sdRB(vec2(cu,dy+xh*.5-hh*.5),vec2(gw,hh*.5),cw*.12);
    float ga=sat(.5-gd)*word*flt*step(tu.x+.012,u)*step(u,ue-.012);
    col=mix(col,COPPER*.85,ga);
    /* a Copper cursor writes at the head of each line */
    if(tu.y>.9||grow<.999){
      vec2 hc=vec2(O.x+ue*PS.x+cw*.6,y+(asc-xh)*.5-.0);
      float blink=grow<.999?1.:smoothstep(-.55,-.35,sin(uTime*5.93+float(i)*1.7));
      float hd=sdRB(P-hc,vec2(cw*.36,asc*.62),1.);
      col=mix(col,COPPER*1.15,sat(.5-hd)*blink*flt);
    }
  }
  fragColor=vec4(enc(col),1.);
}`,
  };
});

/* ───────────────────────── hc-valley: more programmers ─────────────────────────
   A valley at night, seen from a hill. Beat 0: one Copper cursor blinks on the plain. Beat 1: a few dozen
   more come on around it, one by one, as warm ivory lights. Beat 2: then many, out to the far ridges, like
   a city at nightfall; their light warms the haze. The first cursor stays the only Copper. */
VE.define('hc-valley', (s, lib) => {
  const { F, V3 } = lib;
  const HERO = [3.2, 10.5], R = 22;
  const T = { e0: 2.6, e1: 7.0, e2: 13.2 };
  const st = clock([T.e0, T.e1, T.e2], { catchUp: 9 });
  const ez = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  const act = C => C < T.e0 ? 0 : C < T.e1 ? .25 * ez((C - T.e0 - .2) / 3.8) : .25 + 1.4 * Math.pow(Math.min(1, Math.max(0, (C - T.e1 - .1) / 5.6)), 1.7);
  st.act = act;
  let lastC = -1;
  /* the bed: wind on the hill and a low hum that grows with the lights; each cursor that comes on makes a
     tiny click, so the city arrives as a rising chorus of them */
  const bed = k => {
    const out = k.amp(0);
    k.wind(out, { level: .26, base: 300, gust: .45 });
    k.drone(out, [55, 82.41], [.5, .22], { level: .022, cutoff: 200 });
    const hum = k.drone(out, [110, 146.83, 220], [.35, .22, .12], { level: 0, cutoff: 420 });
    let lastA = null, lastT = null, debt = 0, heroOn = false;
    return { out,
      update(t, b) {
        const C = st.C, A = act(C), n = k.now();
        hum.gain.setTargetAtTime(.032 * Math.min(1, A / 1.2), n, .8);
        if (!heroOn && C > .35 && C < 2) { heroOn = true; k.tone(587.33, n, { gain: .035, dur: 2.2, pan: .2 }); }
        if (lastA !== null && A > lastA && t > lastT) {
          debt += Math.min(70 * (t - lastT), 2000 * A * (A - lastA));
          let guard = 0;
          while (debt >= 1 && guard++ < 6) { debt -= 1; SND.key(k, n + .005 + k.R() * .03, { centre: 2600 + k.R() * 4400, gain: .03 + k.R() * .04, pan: -.1 + k.R() * .8 }); }
        }
        lastA = A; lastT = t;
      },
      beat(b, prev) {
        const n = k.now();
        if (b < prev) k.tone(196, n, { gain: .04 });
        else if (b === 1) k.tone(293.66, n, { gain: .045, dur: 3, pan: .2 });
        else if (b === 2) [146.83, 220, 293.66, 440].forEach((f, i) => k.tone(f, n + .2 + i * .14, { gain: .042, dur: 5, pan: -.3 + i * .2 }));
      } };
  };
  return {
    kind: '3d', grain: .05, vig: .45, st, R, HERO, bed, trim: 1.9,
    cam: (t, b, m) => {
      const P = lib.portrait(), dr = Math.min(t, 90), up = lib.stepsJS([0, .15, .6], b);
      return P ? { ro: [-.2 + m[0] * .3 + dr * .006, 8.2 + up, -2.6 + dr * .01], ta: [3.1 + m[0] * .1, -7.6, 15.5], f: 1.75 }
        : { ro: [-2.6 + m[0] * .5 + dr * .008, 3.3 + m[1] * .15 + up * .8, -5.0 + dr * .012], ta: [3.6 + m[0] * .15, .55 + up * .1, 16], f: 1.8 };
    },
    uni: (t, b) => { const C = st.step(t, b, lib.stepsJS); return [act(C), ez((C - .3) / .6), C, lib.portrait() ? 1 : 0]; },
    src: lib.COMMON + lib.LAND_A + `
#define STEPS 150
const float STEPK=.55; const float TMAX=95.;
${lib.AIR({ ldir: [-.3, .22, 1], gdir: [-.25, .05, 1], sun: [.16, .155, .15], skya: [.016, .0155, .015], skyH: [.034, .032, .031], skyZ: [.0026, .0025, .0024], glow: [.075, .062, .052], haze: [.019, .018, .017], hazeSun: [.042, .038, .034], dens: .034, fall: .2, sheet: 7, sheetY: 1.2 })}
const vec2 HERO=vec2(${F(HERO[0])},${F(HERO[1])});
const float R=${F(R)}, CS=.55;
const vec3 LAMP=vec3(.84,.75,.62), WARM=vec3(.80,.69,.56);
float vx(float z){ return 2.6+3.2*sin(z*.045+.6); }
float macro(vec2 p){
  float h=.22*fbm3o(p*.11+1.7)-.1;
  float side=abs(p.x-vx(p.y));
  h+=3.2*smoothstep(10.,24.,side)*(.55+.5*vnoise(p*.07));
  h+=7.5*smoothstep(40.,72.,p.y)*(.25+.9*fbm3o(p*.035+3.));
  h=smax(h,spire(p,vec2(-6.5,-3.),7.5,3.4,1.15),1.2);
  return h; }
float tH(vec2 p, int oct){ float m=macro(p); float a=0., b=.5; vec2 q=p*.7;
  for(int i=0;i<6;i++){ if(i>=oct) break; a+=b*(vnoise(q)-.5); b*=.5; q=M2*q*2.03; }
  return m+a*(.12+.22*sat(m*.4)); }
float tM(vec2 p){ return tH(p,3); }
float tD(vec2 p){ return tH(p,6); }
float pSDF(vec3 p){ return 1e5; }
` + lib.LAND_B + `
/* how many people write here: the valley floor, in clusters */
float dens(vec2 p){ float side=abs(p.x-vx(p.y));
  vec2 dh=p-HERO;
  return min(1.,smoothstep(12.,5.,side)*(.12+.88*smoothstep(.42,.66,fbm3o(p*.075+4.)))+.7*exp(-dot(dh,dh)*.03))*smoothstep(-3.,3.,p.y)*smoothstep(50.,30.,p.y); }
void main(){
  vec3 ro=uRo, rd=camRay(gl_FragCoord.xy);
  float s=max(uRes.x*.75,min(uRes.y,uRes.x*1.05)); float PIX=2./(s*uFocal);
  float isP; float t=march(ro,rd,TMAX,isP);
  float A=uK.x, heroOn=uK.y;
  vec3 col; float tHit=t; vec3 p=ro+rd*t;
  bool hit=t<TMAX;
  if(!hit){ col=sky(rd); t=TMAX*1.4; tHit=1e5; }
  else{
    vec3 n=tNormal(p.xz,t);
    float grit=.8+.4*vnoise(p.xz*9.);
    vec3 alb=vec3(.03,.029,.028)*grit;
    float dif=sat(dot(n,LDIR));
    col=alb*(SUNC*dif*2.4+SKYA*(.6+.4*n.y)*1.6);
  }
  /* the cursors: a vertical Copper block on the ground in some cells; lit in order of distance from the first */
  vec3 glow=vec3(0.);
  vec2 ref=(hit?p.xz:ro.xz+normalize(rd.xz)*60.)-normalize(rd.xz)*CS*.8;
  vec2 cb=floor(ref/CS);
  float tb=uTime;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
    vec2 cid=cb+vec2(i,j);
    float h1=hash12(cid*1.37+.4), h2=hash12(cid*2.11+7.1), h3=hash12(cid*.71+3.3);
    vec2 c=(cid+.5+(vec2(h1,h2)-.5)*.62)*CS;
    float key=length(c-HERO)/R+.05*h2;
    float lit=step(h3,dens(c)*.42)*step(key,A)*step(.002,length(c-HERO)-.6);
    if(lit<.5) continue;
    float fresh=exp(-(A-key)*60.);
    float bl=smoothstep(-.6,-.4,sin(tb*(4.4+2.4*h1)+h2*40.));
    float I=(.6+.4*bl)*(1.+1.2*fresh)*(.65+.6*h1);
    vec3 c3=vec3(c.x,tM(c),c.y);
    vec3 nr=normalize(vec3(ro.x-c.x,0.,ro.z-c.y)); vec3 sd=vec3(-nr.z,0.,nr.x);
    float den=dot(rd,nr); if(den>-1e-4) continue;
    float tc=dot(c3-ro,nr)/den;
    if(tc>0.&&tc<tHit+.4){
      vec3 q=ro+rd*tc-c3; float u=dot(q,sd), v=q.y;
      float pw=tc*PIX; vec2 hs=vec2(.032,.06);
      float hw=max(hs.x,pw*.6), hh=max(hs.y,pw*.6), e=hs.x*hs.y/(hw*hh);
      float bx=max(abs(u)-hw,abs(v-hh)-hh);
      float cov=sat(.5-bx/pw);
      float r=max(bx,0.)/pw;
      glow+=LAMP*I*(cov*.6*sqrt(e)+(.05*exp(-r*.6)+.006/(1.+r*r*.03))*sqrt(e))*exp(-tc*.045);
    }
  }
  /* each light makes a small pool on the ground around it */
  if(hit){ vec2 cg=floor(p.xz/CS);
    for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
      vec2 cid=cg+vec2(i,j);
      float h1=hash12(cid*1.37+.4), h2=hash12(cid*2.11+7.1), h3=hash12(cid*.71+3.3);
      vec2 c=(cid+.5+(vec2(h1,h2)-.5)*.62)*CS;
      float key=length(c-HERO)/R+.05*h2;
      if(h3>dens(c)*.42||key>A||length(c-HERO)<.6) continue;
      vec2 dl=c-p.xz;
      glow+=LAMP*(.65+.6*h1)*.055*exp(-dot(dl,dl)*28.)*exp(-length(p-ro)*.045);
    } }
  /* the first cursor, a little larger, blinking as a cursor does */
  {
    vec3 c3=vec3(HERO.x,tM(HERO),HERO.y);
    float bl=smoothstep(-.55,-.35,sin(uTime*5.93));
    float I=heroOn*(.35+.65*bl)*1.45;
    vec3 nr=normalize(vec3(ro.x-c3.x,0.,ro.z-c3.z)); vec3 sd=vec3(-nr.z,0.,nr.x);
    float tc=dot(c3-ro,nr)/dot(rd,nr);
    if(tc>0.&&tc<tHit+.4){
      vec3 q=ro+rd*tc-c3; float u=dot(q,sd), v=q.y;
      float pw=tc*PIX; vec2 hs=vec2(.075,.135)*(1.+.5*uK.w);
      float bx=max(abs(u)-hs.x,abs(v-hs.y)-hs.y);
      float r=max(bx,0.)/pw;
      glow+=COPPER*I*(sat(.5-bx/pw)*2.1+.5*exp(-r*.3)+.08/(1.+r*r*.003));
    }
    if(hit){ vec3 dl=c3+vec3(0.,.12,0.)-p; glow+=COPPER*I*1.2/(1.+dot(dl,dl)*3.); }
  }
  col=atmos(col,ro,rd,t);
  /* the lit valley warms the haze above it, and the sky over it */
  vec2 fp=hit?p.xz:ro.xz+normalize(rd.xz)*40.;
  float L=dens(fp)*sat((A-length(fp-HERO)/R)*3.);
  float hz=hit?(1.-exp(-t*.03)):exp(-max(rd.y,0.)*18.);
  col+=WARM*.022*L*hz;
  if(!hit){ vec2 fq=ro.xz+normalize(rd.xz)*24.; col+=WARM*.02*dens(fq)*sat((A-length(fq-HERO)/R)*2.)*exp(-max(rd.y,0.)*9.); }
  col+=glow;
  fragColor=vec4(enc(tonemap(col*1.3)),1.);
}`,
  };
});

})();

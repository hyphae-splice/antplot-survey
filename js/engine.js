// Antplot engine: bit sources, the walk, silhouette reading, shape families, bit features,
// small models, breeding, survey and share-link helpers. Pure functions, no DOM: shared by
// the page (js/app.js), the survey worker, the research scripts and the tests.

import shapeModel from './shape-model.js';
import shapeNames from './shape-names.js';
const DX=[0,1,0,-1],DY=[-1,0,1,0];
const CAP=12e6,MAXSTEPS=40e6;
const odd=n=>{while(n>1&&n%2===0)n/=2;return n};
const gcd=(a,b)=>{while(b){[a,b]=[b,a%b]}return a};
function fracSource(p,q){
  p=odd(p);let m=odd(q);const g=gcd(p,m);p/=g;m/=g;
  if(m===1)return {pre:Uint8Array.from(p.toString(2),c=>+c),per:null};
  const I=Math.floor(p/m);let r=p%m;
  const pre=I>0?Uint8Array.from(I.toString(2),c=>+c):new Uint8Array(0);
  if(I===0){while(r*2<m)r*=2}
  const rs=r;let a=new Uint8Array(1024),P=0;
  do{r*=2;let b=0;if(r>=m){r-=m;b=1}
     if(P===a.length){if(P>=CAP)break;const z=new Uint8Array(P*2);z.set(a);a=z}
     a[P++]=b}while(r!==rs);
  if(r!==rs){const z=new Uint8Array(pre.length+P);z.set(pre);z.set(a.subarray(0,P),pre.length);return {pre:z,per:null,trunc:true}}
  return {pre,per:a.slice(0,P)};
}
function analyse(src,lineReps){
  if(!src.per)return {kind:'finite'};
  const per=src.per;let x=0,y=0,d=0;
  for(let i=0;i<per.length;i++){d=per[i]?(d+1)&3:(d+3)&3;x+=DX[d];y+=DY[d]}
  const h=d,P=per.length;
  if(h===1||h===3)return {kind:'4',h,P,dx:x,dy:y,reps:4};
  if(h===2)return {kind:'2',h,P,dx:x,dy:y,reps:2};
  if(x===0&&y===0)return {kind:'1',h,P,dx:0,dy:0,reps:1};
  const ext=Math.max(Math.abs(x),Math.abs(y));
  let reps=lineReps||Math.max(3,Math.min(Math.ceil(60000/P),Math.ceil(700/ext),400));
  return {kind:'line',h,P,dx:x,dy:y,reps};
}
function advance(src,st,count,cells,W,ox,oy){
  const pre=src.pre,per=src.per,PL=pre.length,P=per?per.length:0;
  let x=st.x,y=st.y,d=st.d,i=st.i,j=P&&i>=PL?(i-PL)%P:0,x0=st.x0,x1=st.x1,y0=st.y0,y1=st.y1;
  for(let k=0;k<count;k++){
    let b;
    if(i<PL)b=pre[i];else{if(!P)break;b=per[j];if(++j===P)j=0}
    i++;
    if(cells)cells[(y+oy)*W+x+ox]=b?2:1;
    else{if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
    d=b?(d+1)&3:(d+3)&3;x+=DX[d];y+=DY[d];
  }
  Object.assign(st,{x,y,d,i,x0,x1,y0,y1});
}
const fresh=d0=>({x:0,y:0,d:d0,i:0,x0:0,x1:0,y0:0,y1:0});
function plan(src,d0,lineReps){
  const an=analyse(src,lineReps);
  const steps=Math.min(src.pre.length+(src.per?src.per.length*an.reps:0),MAXSTEPS);
  const st=fresh(d0);advance(src,st,steps,null);
  return {src,an,steps,d0,W:st.x1-st.x0+1,H:st.y1-st.y0+1,ox:-st.x0,oy:-st.y0};
}
function paint(p,upto){const c=new Uint8Array(p.W*p.H);advance(p.src,fresh(p.d0),upto??p.steps,c,p.W,p.ox,p.oy);return c}

/* silhouette reading */
function shape(p,px){
  const {W,H}=p,N=W*H;
  let area=0;for(let i=0;i<N;i++)if(px[i])area++;
  const seen=new Uint8Array(N),q=new Int32Array(N);let qh=0,qt=0;
  const push=i=>{if(!seen[i]&&!px[i]){seen[i]=1;q[qt++]=i}};
  for(let x=0;x<W;x++){push(x);push((H-1)*W+x)}for(let y=0;y<H;y++){push(y*W);push(y*W+W-1)}
  while(qh<qt){const i=q[qh++],x=i%W,y=(i-x)/W;if(x>0)push(i-1);if(x<W-1)push(i+1);if(y>0)push(i-W);if(y<H-1)push(i+W)}
  let holes=0,edge=0;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;
    if(!px[i]){if(!seen[i])holes++;continue}
    if(x===0||y===0||x===W-1||y===H-1||!px[i-1]||!px[i+1]||!px[i-W]||!px[i+W])edge++}
  const cx=(W-1)/2,cy=(H-1)/2,c0=Math.round(cy)*W+Math.round(cx);let core=0;
  if(!px[c0]&&!seen[c0]){const s2=new Uint8Array(N);let h=0,t=0;q[t++]=c0;s2[c0]=1;
    while(h<t){const i=q[h++],x=i%W,y=(i-x)/W;core++;
      for(const j of [x>0?i-1:-1,x<W-1?i+1:-1,y>0?i-W:-1,y<H-1?i+W:-1])if(j>=0&&!s2[j]&&!px[j]&&!seen[j]){s2[j]=1;q[t++]=j}}}
  const B=72,bins=Array.from({length:B},()=>[]);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(px[y*W+x]){const dx=x-cx,dy=y-cy;bins[Math.floor((Math.atan2(dy,dx)+Math.PI)/(2*Math.PI)*B)%B].push(Math.hypot(dx,dy))}
  const prof=new Float32Array(B),mass=new Float32Array(B);
  bins.forEach((a,i)=>{mass[i]=a.length;if(a.length){a.sort((u,v)=>u-v);prof[i]=a[Math.floor(a.length*.8)]}});
  const smooth=a=>a.map((v,i)=>(a[(i+B-2)%B]+a[(i+B-1)%B]+v+a[(i+1)%B]+a[(i+2)%B])/5);
  const sm=smooth(prof),ms=smooth(mass);
  const mm=a=>{let lo=1e9,hi=0;for(const v of a){if(v>hi)hi=v;if(v<lo)lo=v}return hi?lo/hi:1};
  const depth=mm(sm),massDepth=mm(ms);
  const G=24,S=Math.max(W,H),A=new Float32Array(G*G),gx0=(S-W)/2,gy0=(S-H)/2;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(px[y*W+x]){A[Math.min(G-1,Math.floor((y+gy0)/S*G))*G+Math.min(G-1,Math.floor((x+gx0)/S*G))]++}
  const sim=f=>{let d=0,s=0;for(let y=0;y<G;y++)for(let x=0;x<G;x++){const a=A[y*G+x],b=A[f(x,y)];d+=Math.abs(a-b);s+=a+b}return s?1-d/s:1};
  const m=G-1;
  const mirror=Math.max(sim((x,y)=>y*G+m-x),sim((x,y)=>(m-y)*G+x),sim((x,y)=>x*G+y),sim((x,y)=>(m-x)*G+m-y));
  const R=Math.max(1,S/2),rings=new Float32Array(8);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(px[y*W+x])rings[Math.min(7,Math.floor(Math.hypot(x-cx,y-cy)/R*8))]++;
  const harm=[];for(let k=1;k<=8;k++){let re=0,im=0;for(let i=0;i<B;i++){const a=2*Math.PI*k*i/B;re+=ms[i]*Math.cos(a);im+=ms[i]*Math.sin(a)}harm.push(Math.hypot(re,im)/(area||1))}
  const twist=1-polarMirror(W,H,px);
  return {area,fill:area/N,hole:core/N,holes:holes/N,depth,massDepth,mirror,twist,size:S,
    intricacy:edge/(2*Math.sqrt(Math.PI*area)||1),
    desc:[...Array.from(rings,v=>v/(area||1)),...harm,area/N,holes/N,core/N,depth,massDepth,mirror]};
}
/* Twist: 1 minus the best mirror match about ANY axis through the centre, read on a polar grid
   (6 rings × 144 angles, each ring normalised so thin outer arms count as much as the core).
   The grid mirror above only tests four fixed axes, so a cross tilted off them looks twisted and
   a slightly twisted pinwheel can still match one of them. 0 = mirror-true; pinwheels run higher. */
function polarMirror(W,H,px){const RB=6,AB=144,cx=(W-1)/2,cy=(H-1)/2,R=Math.max(1,Math.max(W,H)/2),M=Array.from({length:RB},()=>new Float64Array(AB));
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(px[y*W+x]){const a=(Math.atan2(y-cy,x-cx)+Math.PI)/(2*Math.PI)*AB,rb=Math.min(RB-1,Math.floor(Math.hypot(x-cx,y-cy)/R*RB)),a0=Math.floor(a)%AB,f=a-Math.floor(a);M[rb][a0]+=1-f;M[rb][(a0+1)%AB]+=f}
  for(const m of M){const c=Float64Array.from(m);let t=0;for(let i=0;i<AB;i++){m[i]=(c[(i+AB-1)%AB]+2*c[i]+c[(i+1)%AB])/4;t+=m[i]}if(t)for(let i=0;i<AB;i++)m[i]/=t}
  let best=0;for(let t=0;t<AB;t++){let d=0,s=0;for(const m of M)for(let i=0;i<AB;i++){const j=((t-i)%AB+AB)%AB;d+=Math.abs(m[i]-m[j]);s+=m[i]+m[j]}const v=s?1-d/s:1;if(v>best)best=v}
  return best}
const FAM={cross:'Cross',ringcross:'Ringed cross',pinwheel:'Pinwheel',ring:'Ring',wheel:'Pierced wheel',star:'Rosette',disc:'Disc',knot:'Knot',frieze:'Frieze',seed:'Seed',scatter:'Scatter'};
const FAMNOTE={cross:'Deep arms, mirror-true: Greek cross, cross pattée, chakana',ringcross:'Arms around an open centre: ringed or Celtic cross',pinwheel:'Arms that twist one way: Brigid’s cross, lauburu',ring:'An open enclosure: labyrinth, wreath',wheel:'A disc pierced with holes: sun cross, endless knot',star:'Spiky but compact: rosette, star',disc:'A dense, rounded tile',knot:'Two-fold turn: Solomon’s knot, Pictish double disc',frieze:'Drifts away in a repeating band: meander, border',seed:'Too small to read',scatter:'No repeat: a random walk'};
const SHAPES=['cross','ringcross','pinwheel','ring','wheel','star','disc'];   // the seven a 4-fold loop can be
// what the learned namer sees: the rule measurements, ring masses, and the 4th and 8th angular harmonics
// (the others are zero for a 4-fold loop, so they would only add rounding noise)
const shapeFeat=s=>[s.hole,s.holes,s.depth,s.massDepth,s.mirror,s.twist,s.fill,s.intricacy,Math.log2(s.size),...s.desc.slice(0,8),s.desc[11],s.desc[15]];
/* the hand-written rules: used for plates unlike any labelled one, and as the yardstick in research/ */
function ruleFamily(an,s){
  if(an.kind==='line')return 'frieze';
  if(an.kind==='finite')return 'scatter';
  if(s.size<14)return 'seed';
  if(an.kind==='2'||an.kind==='1')return 'knot';
  const deep=s.depth<0.5||(s.depth<0.66&&s.massDepth<0.34);
  if(deep)return s.twist>0.22?'pinwheel':s.hole>0.03?'ringcross':'cross';
  if(s.hole>0.08)return 'ring';
  if(s.twist>0.23)return 'pinwheel';
  if(s.holes>0.09||s.hole>0.025)return 'wheel';
  if(s.massDepth<0.45)return 'star';
  return 'disc';
}
/* Naming a 4-fold loop. research/shape-model.py writes both data files. In order:
     'eye'   this very plate (or a turned or mirrored copy) was labelled by hand, so it keeps that name
     'dino'  1/n with n up to 30,001: the name DINOv3, a pretrained image model, gave it offline
     'model' a small model on the measurements above, taught by the labels and by DINOv3's confident names
     'rules' not a 4-fold loop, or unlike every labelled plate
   Returns [name, runner-up or null, how]. A runner-up means the call was close; without one, 'dino' and
   'model' names matched the hand labels about 84% of the time on random plates they weren't trained on. */
const CLOSE=0.4;
const dinoNames=new Map(shapeNames.split(' ').map(t=>{const [k,v]=t.split(':');return [parseInt(k,36),v]}));
function familyPair(an,s,n){
  const rule=ruleFamily(an,s),v=SHAPES.indexOf(rule),M=shapeModel;
  if(v<0)return [rule,null,'rules'];
  const D=M.mu.length,z=shapeFeat(s).map((x,k)=>(x-M.mu[k])/M.sd[k]),o=M.bias.slice();let near=0,hit=0;
  for(let i=0;i<M.Z.length;i++){const a=M.Z[i];let d=0;for(let k=0;k<D;k++){const t=a[k]-z[k];d+=t*t}
    const w=Math.exp(-M.g*d/D);if(w>near){near=w;hit=i}for(let j=0;j<o.length;j++)o[j]+=M.W[j][i]*w}
  if(near>0.9999)return [SHAPES[+M.L[hit]],null,'eye'];
  const d=n&&dinoNames.get(n);if(d)return [SHAPES[+d[0]],d[1]?SHAPES[+d[1]]:null,'dino'];
  if(near<M.near)return [rule,null,'rules'];
  o[v]+=M.vote;
  const ord=o.map((x,j)=>j).sort((a,b)=>o[b]-o[a]);
  return [SHAPES[ord[0]],o[ord[0]]-o[ord[1]]<CLOSE?SHAPES[ord[1]]:null,'model'];
}
// n is optional: pass it when the plate is 1/n
const family=(an,s,n)=>familyPair(an,s,n)[0];
function symCat(an,s){
  if(an.kind==='line')return 'band';
  if(an.kind==='2'||an.kind==='1')return 'two';
  if(an.kind!=='4')return 'none';
  return s.twist<0.15?'mirror':s.twist>0.22?'twist':'four';
}
const SYM={mirror:'4-fold, mirrored',four:'4-fold',twist:'4-fold, twisted',two:'2-fold',band:'Translation (frieze)',none:'None'};
const complexity=(an,s)=>Math.log2(Math.max(2,an.P||2))*s.intricacy;
function langtonBits(N){
  const S=2048,g=new Uint8Array(S*S),o=new Uint8Array(N);let x=S/2,y=S/2,d=0,i=0;
  while(i<N){const q=y*S+x;if(g[q]){g[q]=0;o[i]=0;d=(d+3)&3}else{g[q]=1;o[i]=1;d=(d+1)&3}i++;x+=DX[d];y+=DY[d];if(x<0||y<0||x>=S||y>=S)break}
  return o.subarray(0,i);
}
function parseBits(t,fmtSel){
  t=t.replace(/0x/gi,'');
  const binOnly=t.replace(/[^01]/g,''),hex=t.replace(/[^0-9a-fA-F]/g,'');
  const useBin=fmtSel==='bin'||(fmtSel==='auto'&&hex.length&&/^[01]+$/.test(hex));
  if(useBin)return Uint8Array.from(binOnly,c=>+c);
  let s='';for(const c of hex)s+=parseInt(c,16).toString(2).padStart(4,'0');
  return Uint8Array.from(s,c=>+c);
}
const dist2=(a,b)=>{let d=0;for(let i=0;i<a.length;i++)d+=(a[i]-b[i])**2;return d};
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function bitFeat(per){
  const P=per.length,f=[Math.log2(P)];let ones=0;for(const b of per)ones+=b;f.push(ones/P);
  const tri=new Float64Array(8),quad=new Float64Array(16);
  for(let i=0;i<P;i++){const a=per[i],b=per[(i+1)%P],c=per[(i+2)%P],d=per[(i+3)%P];tri[a*4+b*2+c]++;quad[a*8+b*4+c*2+d]++}
  f.push(...Array.from(tri,v=>v/P),...Array.from(quad,v=>v/P));
  let runs=1,r1=0,r0=0,cur1=0,cur0=0;for(let i=0;i<P;i++){if(i&&per[i]!==per[i-1])runs++;if(per[i]){cur1++;cur0=0}else{cur0++;cur1=0}r1=Math.max(r1,cur1);r0=Math.max(r0,cur0)}
  f.push(runs/P,Math.log2(1+r1),Math.log2(1+r0));
  for(const lag of [1,2,3,4,8]){let s=0;for(let i=0;i<P;i++)s+=(per[i]*2-1)*(per[(i+lag)%P]*2-1);f.push(s/P)}
  let h=0,hx=0,hn=0;for(const b of per){h+=b?1:-1;if(h>hx)hx=h;if(h<hn)hn=h}f.push((hx-hn)/Math.sqrt(P),((h%4)+4)%4===1?1:0);
  return f;
}
function solveLin(A,b){const n=b.length;for(let i=0;i<n;i++){let p=i;for(let r=i+1;r<n;r++)if(Math.abs(A[r][i])>Math.abs(A[p][i]))p=r;[A[i],A[p]]=[A[p],A[i]];[b[i],b[p]]=[b[p],b[i]];
  for(let r=i+1;r<n;r++){const f=A[r][i]/A[i][i];for(let c=i;c<n;c++)A[r][c]-=f*A[i][c];b[r]-=f*b[i]}}
  const x=new Array(n).fill(0);for(let i=n-1;i>=0;i--){let t=b[i];for(let c=i+1;c<n;c++)t-=A[i][c]*x[c];x[i]=t/A[i][i]}return x}
function stdz(rows){const D=rows[0].x.length,mu=new Float64Array(D),sd=new Float64Array(D);
  for(const o of rows)o.x.forEach((v,i)=>mu[i]+=v/rows.length);for(const o of rows)o.x.forEach((v,i)=>sd[i]+=(v-mu[i])**2/rows.length);
  for(let i=0;i<D;i++)sd[i]=Math.sqrt(sd[i])||1;return x=>{const z=x.map((v,i)=>(v-mu[i])/sd[i]);z.push(1);return z}}
function ridgeFit(rows,z){const D=z(rows[0].x).length,A=Array.from({length:D},()=>new Array(D).fill(0)),b=new Array(D).fill(0);
  for(const o of rows){const v=z(o.x),y=Math.log2(o.w);for(let i=0;i<D;i++){b[i]+=v[i]*y;for(let j=0;j<D;j++)A[i][j]+=v[i]*v[j]}}
  for(let i=0;i<D-1;i++)A[i][i]+=1;const w=solveLin(A,b);return x=>{const v=z(x);let t=0;for(let i=0;i<D;i++)t+=v[i]*w[i];return t}}
function softmaxTrain(rows,z,cls,ep=150){const C=cls.length,Z=rows.map(o=>({v:z(o.x),y:cls.indexOf(o.fam)})),D=Z[0].v.length,W=Array.from({length:C},()=>new Float64Array(D));
  const pr=v=>{const t=W.map(w=>{let a=0;for(let i=0;i<D;i++)a+=w[i]*v[i];return a}),m=Math.max(...t),e=t.map(u=>Math.exp(u-m)),q=e.reduce((a,c)=>a+c,0);return e.map(u=>u/q)};
  for(let e=0;e<ep;e++){const G=Array.from({length:C},()=>new Float64Array(D));
    for(const o of Z){const p=pr(o.v);for(let c=0;c<C;c++){const d=p[c]-(c===o.y?1:0);for(let i=0;i<D;i++)G[c][i]+=d*o.v[i]}}
    for(let c=0;c<C;c++)for(let i=0;i<D;i++)W[c][i]-=.3*(G[c][i]/Z.length+(i<D-1?1e-3*W[c][i]:0))}
  return x=>pr(z(x))}
const msd=a=>{const m=a.reduce((s,v)=>s+v,0)/a.length;return [m,Math.sqrt(a.reduce((s,v)=>s+(v-m)**2,0)/a.length)]};
/* ---------- breeding ---------- */
// Cross two repeating bit strings. how: splice | uniform | blocks | xor; mut: flip probability; oddLen: keep 4-fold
function mate(a,b,R,{how='splice',mut=0.01,oddLen=true,cap=30001}={}){
  const A=a.length,B=b.length;let c;
  if(how==='splice'){const i=1+Math.floor(R()*(A-1)),j=Math.floor(R()*(B-1));c=new Uint8Array(i+B-j);c.set(a.subarray(0,i));c.set(b.subarray(j),i)}
  else if(how==='uniform'){const L=Math.round((A+B)/2);c=new Uint8Array(L);for(let k=0;k<L;k++)c[k]=R()<.5?a[k%A]:b[k%B]}
  else if(how==='blocks'){const L=Math.max(A,B),bl=4+Math.floor(R()*28);c=new Uint8Array(L);for(let k=0;k<L;k++)c[k]=(Math.floor(k/bl)&1)?b[k%B]:a[k%A]}
  else{const L=Math.max(A,B);c=new Uint8Array(L);for(let k=0;k<L;k++)c[k]=a[k%A]^b[k%B]}
  for(let k=0;k<c.length;k++)if(R()<mut)c[k]^=1;
  if(c.length>cap)c=c.slice(0,cap);
  if(oddLen&&c.length%2===0)c=c.slice(0,c.length-1);
  if(c.length<9){const z=new Uint8Array(9);z.set(c);c=z}
  return c;
}

/* ---------- survey: the kind of 1/q without storing bits ---------- */
// One pass of base-2 long division of 1/q, walking the ant as it goes.
// Returns {kind:'4'|'2'|'line'|'1', P (period), k (ones), h (net turn)}.
function quickKind(q){
  q=odd(q);if(q===1)return {kind:'line',P:1,k:0,h:3};
  let r=1;while(r*2<q)r*=2;const rs=r;let P=0,k=0,x=0,y=0,d=0;
  do{r*=2;let b=0;if(r>=q){r-=q;b=1;k++}d=b?(d+1)&3:(d+3)&3;x+=DX[d];y+=DY[d];P++}while(r!==rs);
  const h=d;
  return {kind:h===1||h===3?'4':h===2?'2':(x===0&&y===0?'1':'line'),P,k,h};
}
const mulmod=(a,b,m)=>{const ah=Math.floor(a/65536),al=a%65536;return ((ah*b%m)*65536+al*b)%m};
function powmod(b,e,m){let r=1;b%=m;while(e>0){if(e%2===1)r=mulmod(r,b,m);b=mulmod(b,b,m);e=Math.floor(e/2)}return r}
// The order of 2 mod an odd prime p is odd exactly when 2^(odd part of p-1) ≡ 1 (mod p).
function orderOfTwoIsOdd(p){let m=p-1;while(m%2===0)m/=2;return powmod(2,m,p)===1}
function primesUpTo(N){const s=new Uint8Array(N+1),out=[];for(let i=2;i<=N;i++){if(!s[i]){out.push(i);for(let j=i*i;j<=N;j+=i)s[j]=1}}return out}
const HASSE=7/24;

/* ---------- shareable links ---------- */
// Hash format: tokens joined by '-'. Source: n<int> | f<p>x<q> | b<len>x<hex>. Options: v<view> p<palette> d<0-3> w<repeat> g<gap> t<0|1>
function bitsToHex(bits){let h='';for(let i=0;i<bits.length;i+=4){let v=0;for(let j=0;j<4;j++)v=v*2+(bits[i+j]||0);h+=v.toString(16)}return h}
function hexToBits(hex,len){const out=new Uint8Array(len);for(let i=0;i<len;i++){const v=parseInt(hex[i>>2],16);out[i]=(v>>(3-(i&3)))&1}return out}
const VIEWS=['px','chart','weave'],REPEATS=['straight','halfdrop','brick','mirror','rotate'];
function encodeState(st){
  const t=[];
  if(st.src.n)t.push('n'+st.src.n);else if(st.src.p)t.push('f'+st.src.p+'x'+st.src.q);else if(st.src.bits)t.push('b'+st.src.bits.length+'x'+bitsToHex(st.src.bits));
  if(st.view&&st.view!=='px')t.push('v'+st.view);
  if(st.pal&&st.pal!=='granite')t.push('p'+st.pal);
  if(st.d)t.push('d'+st.d);
  if(st.view==='weave'){if(st.rep&&st.rep!=='straight')t.push('w'+st.rep);if(st.gap!=null&&st.gap!==4)t.push('g'+st.gap);if(st.tex===false)t.push('t0')}
  return t.join('-');
}
function decodeState(h){
  let m;
  if((m=/^n-(\d+)$/.exec(h)))return {src:{n:+m[1]}};          // links from earlier versions
  if((m=/^f-(\d+)-(\d+)$/.exec(h)))return {src:{p:+m[1],q:+m[2]}};
  const st={};
  for(const tok of h.split('-')){
    if((m=/^n(\d+)$/.exec(tok)))st.src={n:+m[1]};
    else if((m=/^f(\d+)x(\d+)$/.exec(tok)))st.src={p:+m[1],q:+m[2]};
    else if((m=/^b(\d+)x([0-9a-f]+)$/.exec(tok))){const len=+m[1];if(len>0&&len<=4*m[2].length)st.src={bits:hexToBits(m[2],len)}}
    else if((m=/^v([a-z]+)$/.exec(tok))&&VIEWS.includes(m[1]))st.view=m[1];
    else if((m=/^p([a-z]+)$/.exec(tok)))st.pal=m[1];
    else if((m=/^d([0-3])$/.exec(tok)))st.d=+m[1];
    else if((m=/^w([a-z]+)$/.exec(tok))&&REPEATS.includes(m[1]))st.rep=m[1];
    else if((m=/^g(\d+)$/.exec(tok)))st.gap=Math.min(40,+m[1]);
    else if(tok==='t0')st.tex=false;else if(tok==='t1')st.tex=true;
  }
  return st.src?st:null;
}

/* ---------- silhouette matching (shape steering) ---------- */
// Visited squares resampled into a G×G square box around the centre: each cell holds the inked share (0–1).
function silhouetteGrid(cells,W,H,G=32){
  const S=Math.max(W,H),A=new Float32Array(G*G),n=new Float32Array(G*G),ox=(S-W)/2,oy=(S-H)/2;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=Math.min(G-1,Math.floor((y+oy)/S*G))*G+Math.min(G-1,Math.floor((x+ox)/S*G));if(cells[y*W+x])A[i]++}
  const per=(S/G)**2;for(let i=0;i<A.length;i++)A[i]=Math.min(1,A[i]/Math.max(1,per));
  return A;
}
// Soft overlap Σmin/Σmax of two G×G grids, best over the 8 rotations and reflections of b.
function maskSim(a,b,G=32){
  const m=G-1,maps=[(x,y)=>[x,y],(x,y)=>[m-y,x],(x,y)=>[m-x,m-y],(x,y)=>[y,m-x],(x,y)=>[m-x,y],(x,y)=>[x,m-y],(x,y)=>[y,x],(x,y)=>[m-y,m-x]];
  let best=0;
  for(const f of maps){let lo=0,hi=0;for(let y=0;y<G;y++)for(let x=0;x<G;x++){const [u,v]=f(x,y),p=a[y*G+x],q=b[v*G+u];lo+=Math.min(p,q);hi+=Math.max(p,q)}const s=hi?lo/hi:0;if(s>best)best=s}
  return best;
}

// 3 × 3 box blur of a G×G grid: makes the comparison tolerant of one-square offsets and thin strokes.
function blur3(a,G=32){const o=new Float32Array(G*G);for(let y=0;y<G;y++)for(let x=0;x<G;x++){let t=0,n=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const u=x+dx,v=y+dy;if(u>=0&&v>=0&&u<G&&v<G){t+=a[v*G+u];n++}}o[y*G+x]=t/n}return o}
// Shape score used by steering: blurred silhouettes, best over rotations and reflections.
const shapeScore=(sil,targetBlurred,G=32)=>maskSim(blur3(sil,G),targetBlurred,G);


/* ---------- grid statistics (run in js/grid-worker.js; pure, so tests can call them) ---------- */
// Z: flat Float64Array of n rows × D columns (standardised signatures)
// uniqueness: root-mean-square distance to each row's three nearest neighbours; keeps the best three, no sorting
function uniqRaw(Z,n,D){const out=new Float64Array(n);if(n<2)return out;
  const b=new Float64Array(n*3).fill(Infinity);
  for(let i=0;i<n;i++){const oi=i*D;for(let j=i+1;j<n;j++){const oj=j*D;let d=0;for(let k=0;k<D;k++){const t=Z[oi+k]-Z[oj+k];d+=t*t}
      for(const r of [i,j]){const o=r*3;if(d<b[o+2]){if(d<b[o+1]){b[o+2]=b[o+1];if(d<b[o]){b[o+1]=b[o];b[o]=d}else b[o+1]=d}else b[o+2]=d}}}}
  for(let i=0;i<n;i++){const o=i*3,a=b[o],c=isFinite(b[o+1])?b[o+1]:a,e=isFinite(b[o+2])?b[o+2]:a;out[i]=Math.sqrt((a+c+e)/3)}
  return out}
// k-means++ seeded by rng(seed), up to 40 rounds; returns cluster index per row
function kmeans(Z,n,D,K,seed=7){const R=rng(seed),C=new Float64Array(K*D),as=new Int32Array(n),d2=(i,c)=>{let d=0;for(let k=0;k<D;k++){const t=Z[i*D+k]-C[c*D+k];d+=t*t}return d};
  const first=Math.floor(R()*n);for(let k=0;k<D;k++)C[k]=Z[first*D+k];
  const near=new Float64Array(n).fill(Infinity);
  for(let c=1;c<K;c++){let tot=0;for(let i=0;i<n;i++){const d=d2(i,c-1);if(d<near[i])near[i]=d;tot+=near[i]}
    let t=R()*tot,i=0;while(i<n-1&&(t-=near[i])>0)i++;for(let k=0;k<D;k++)C[c*D+k]=Z[i*D+k]}
  as.fill(-1);const S=new Float64Array(K*D),cnt=new Int32Array(K);
  for(let it=0;it<40;it++){let moved=0;
    for(let i=0;i<n;i++){let b=0,bd=Infinity;for(let c=0;c<K;c++){const d=d2(i,c);if(d<bd){bd=d;b=c}}if(as[i]!==b){as[i]=b;moved++}}
    S.fill(0);cnt.fill(0);for(let i=0;i<n;i++){const c=as[i];cnt[c]++;for(let k=0;k<D;k++)S[c*D+k]+=Z[i*D+k]}
    for(let c=0;c<K;c++)if(cnt[c])for(let k=0;k<D;k++)C[c*D+k]=S[c*D+k]/cnt[c];
    if(!moved&&it)break}
  return as}
// first two principal axes by power iteration; returns [x0,y0,x1,y1,...]
function pca2(Z,n,D){const cov=new Float64Array(D*D);
  for(let i=0;i<n;i++){const o=i*D;for(let a=0;a<D;a++){const za=Z[o+a];if(!za)continue;for(let b=0;b<D;b++)cov[a*D+b]+=za*Z[o+b]/n}}
  const axes=[];for(let ax=0;ax<2;ax++){let v=Float64Array.from({length:D},(_,i)=>Math.sin(i+1+ax));
    for(let it=0;it<80;it++){const w=new Float64Array(D);for(let a=0;a<D;a++){let t=0;for(let b=0;b<D;b++)t+=cov[a*D+b]*v[b];w[a]=t}
      for(const u of axes){let d=0;for(let a=0;a<D;a++)d+=w[a]*u[a];for(let a=0;a<D;a++)w[a]-=d*u[a]}
      let m=0;for(let a=0;a<D;a++)m+=w[a]*w[a];m=Math.sqrt(m)||1;for(let a=0;a<D;a++)w[a]/=m;v=w}
    axes.push(v)}
  const out=new Float64Array(2*n);for(let i=0;i<n;i++){let x=0,y=0;for(let k=0;k<D;k++){x+=Z[i*D+k]*axes[0][k];y+=Z[i*D+k]*axes[1][k]}out[2*i]=x;out[2*i+1]=y}
  return out}

export {uniqRaw,kmeans,pca2};
export {DX,DY,CAP,MAXSTEPS,odd,gcd,fracSource,analyse,advance,fresh,plan,paint,shape,FAM,FAMNOTE,SHAPES,shapeFeat,ruleFamily,family,familyPair,symCat,SYM,complexity,
  langtonBits,parseBits,dist2,rng,bitFeat,solveLin,stdz,ridgeFit,softmaxTrain,msd,
  mate,quickKind,powmod,orderOfTwoIsOdd,primesUpTo,HASSE,bitsToHex,hexToBits,encodeState,decodeState,VIEWS,REPEATS,silhouetteGrid,maskSim,blur3,shapeScore};

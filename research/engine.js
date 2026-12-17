const DX=[0,1,0,-1],DY=[-1,0,1,0];
const CAP=12e6, MAXSTEPS=40e6, BLACK=0xFF161616, WHITE=0xFFF3F1EA;
const odd=n=>{while(n>1&&n%2===0)n/=2;return n};
const gcd=(a,b)=>{while(b){[a,b]=[b,a%b]}return a};
function fracSource(p,q){
  p=odd(p);let m=odd(q);const g=gcd(p,m);p/=g;m/=g;
  if(m===1){return {pre:Uint8Array.from(p.toString(2),c=>+c),per:null}}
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
function analyse(src){
  if(!src.per)return {kind:'finite'};
  const per=src.per;let x=0,y=0,d=0;
  for(let i=0;i<per.length;i++){d=per[i]?(d+1)&3:(d+3)&3;x+=DX[d];y+=DY[d]}
  const h=d,P=per.length;
  if(h===1||h===3)return {kind:'4',h,P,dx:x,dy:y,reps:4};
  if(h===2)return {kind:'2',h,P,dx:x,dy:y,reps:2};
  if(x===0&&y===0)return {kind:'1',h,P,dx:0,dy:0,reps:1};
  const ext=Math.max(Math.abs(x),Math.abs(y));
  let reps=Math.ceil(60000/P);reps=Math.min(reps,Math.ceil(700/ext),400);reps=Math.max(reps,3);
  return {kind:'line',h,P,dx:x,dy:y,reps};
}
function totalSteps(src,an){return Math.min(src.pre.length+(src.per?src.per.length*an.reps:0),MAXSTEPS)}
function advance(src,st,count,paint){
  const pre=src.pre,per=src.per,PL=pre.length,P=per?per.length:0;
  let x=st.x,y=st.y,d=st.d,i=st.i,j=P&&i>=PL?(i-PL)%P:0;
  let x0=st.x0,x1=st.x1,y0=st.y0,y1=st.y1;
  const px=paint&&paint.px,W=paint&&paint.W,ox=paint&&paint.ox,oy=paint&&paint.oy;
  for(let k=0;k<count;k++){
    let b;
    if(i<PL)b=pre[i];else{if(!P)break;b=per[j];if(++j===P)j=0}
    i++;
    if(px)px[(y+oy)*W+x+ox]=b?BLACK:WHITE;
    else{if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
    d=b?(d+1)&3:(d+3)&3;x+=DX[d];y+=DY[d];
  }
  Object.assign(st,{x,y,d,i,x0,x1,y0,y1});
}
const fresh=d0=>({x:0,y:0,d:d0,i:0,x0:0,x1:0,y0:0,y1:0});
function plan(src,d0){
  const an=analyse(src),steps=totalSteps(src,an);
  const st=fresh(d0);advance(src,st,steps,null);
  return {src,an,steps,d0,W:st.x1-st.x0+1,H:st.y1-st.y0+1,ox:-st.x0,oy:-st.y0};
}
function paint(p,upto){
  const px=new Uint32Array(p.W*p.H);
  const st=fresh(p.d0);advance(p.src,st,upto??p.steps,{px,W:p.W,ox:p.ox,oy:p.oy});
  return px;
}
/* shape reading: silhouette metrics on the visited mask */
function shape(p,px){
  const {W,H}=p,N=W*H,an=p.an;
  let area=0;for(let i=0;i<N;i++)if(px[i])area++;
  // flood unvisited from the border: what is left unvisited is enclosed (holes)
  const seen=new Uint8Array(N),q=new Int32Array(N);let qh=0,qt=0;
  const push=i=>{if(!seen[i]&&!px[i]){seen[i]=1;q[qt++]=i}};
  for(let x=0;x<W;x++){push(x);push((H-1)*W+x)}for(let y=0;y<H;y++){push(y*W);push(y*W+W-1)}
  while(qh<qt){const i=q[qh++],x=i%W,y=(i-x)/W;if(x>0)push(i-1);if(x<W-1)push(i+1);if(y>0)push(i-W);if(y<H-1)push(i+W)}
  let holes=0,edge=0,mixed=0,pairs=0;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,v=px[i];
    if(!v){if(!seen[i])holes++;continue}
    if(x===0||y===0||x===W-1||y===H-1||!px[i-1]||!px[i+1]||!px[i-W]||!px[i+W])edge++;
    if(x<W-1&&px[i+1]){pairs++;if(px[i+1]!==v)mixed++}
    if(y<H-1&&px[i+W]){pairs++;if(px[i+W]!==v)mixed++}}
  // the hole that holds the centre, if any
  const cx=(W-1)/2,cy=(H-1)/2;let core=0;
  const c0=Math.round(cy)*W+Math.round(cx);
  if(!px[c0]&&!seen[c0]){const s2=new Uint8Array(N);let h=0,t=0;q[t++]=c0;s2[c0]=1;
    while(h<t){const i=q[h++],x=i%W,y=(i-x)/W;core++;
      for(const j of [x>0?i-1:-1,x<W-1?i+1:-1,y>0?i-W:-1,y<H-1?i+W:-1])if(j>=0&&!s2[j]&&!px[j]&&!seen[j]){s2[j]=1;q[t++]=j}}}
  // radial profile: furthest painted square in each of 72 directions
  const B=72,bins=Array.from({length:B},()=>[]);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(px[y*W+x]){const dx=x-cx,dy=y-cy;bins[Math.floor((Math.atan2(dy,dx)+Math.PI)/(2*Math.PI)*B)%B].push(Math.hypot(dx,dy))}
  const prof=new Float32Array(B),mass=new Float32Array(B);
  bins.forEach((a,i)=>{mass[i]=a.length;if(a.length){a.sort((u,v)=>u-v);prof[i]=a[Math.floor(a.length*.8)]}});
  const smooth=a=>a.map((v,i)=>(a[(i+B-2)%B]+a[(i+B-1)%B]+v+a[(i+1)%B]+a[(i+2)%B])/5);
  const sm=smooth(prof),ms=smooth(mass);
  let mx=0,mn=1e9;for(const v of sm){if(v>mx)mx=v;if(v<mn)mn=v}
  let Mx=0,Mn=1e9;for(const v of ms){if(v>Mx)Mx=v;if(v<Mn)Mn=v}
  const depth=mx?mn/mx:1,massDepth=Mx?Mn/Mx:1;
  // coarse grid in a square box around the centre, for mirror tests
  const G=24,S=Math.max(W,H),A=new Float32Array(G*G),ox=(S-W)/2,oy=(S-H)/2;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(px[y*W+x]){const gx=Math.min(G-1,Math.floor((x+ox)/S*G)),gy=Math.min(G-1,Math.floor((y+oy)/S*G));A[gy*G+gx]++}
  const sim=f=>{let d=0,s=0;for(let y=0;y<G;y++)for(let x=0;x<G;x++){const a=A[y*G+x],b=A[f(x,y)];d+=Math.abs(a-b);s+=a+b}return s?1-d/s:1};
  const m=G-1;
  const mirror=Math.max(sim((x,y)=>y*G+m-x),sim((x,y)=>(m-y)*G+x),sim((x,y)=>x*G+y),sim((x,y)=>(m-x)*G+m-y));
  const rot=sim((x,y)=>(m-x)*G+y);
  // rotation- and mirror-free descriptor: radial mass rings + angular harmonics
  const R=Math.max(1,Math.max(W,H)/2),rings=new Float32Array(8);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(px[y*W+x]){rings[Math.min(7,Math.floor(Math.hypot(x-cx,y-cy)/R*8))]++}
  const harm=[];for(let k=1;k<=8;k++){let re=0,im=0;for(let i=0;i<B;i++){const a=2*Math.PI*k*i/B;re+=ms[i]*Math.cos(a);im+=ms[i]*Math.sin(a)}harm.push(Math.hypot(re,im)/(area||1))}
  const desc=[...Array.from(rings,v=>v/(area||1)),...harm,area/N,holes/N,core/N,depth,massDepth];
  return {holes:holes/N,intricacy:edge/(2*Math.sqrt(Math.PI*area)||1),texture:pairs?mixed/pairs:0,desc,area,fill:area/N,hole:core/N,depth,massDepth,mirror,rot,aspect:Math.min(W,H)/Math.max(W,H),size:Math.max(W,H)};
}
const FAM={frieze:'Frieze',knot:'Knot',ring:'Ring',wheel:'Pierced wheel',ringcross:'Ringed cross',cross:'Cross',pinwheel:'Pinwheel',star:'Rosette',disc:'Disc',seed:'Seed',scatter:'Scatter'};
function family(an,s){
  if(an.kind==='line')return 'frieze';
  if(an.kind==='finite')return 'scatter';
  if(s.size<14)return 'seed';
  if(an.kind==='2'||an.kind==='1')return 'knot';
  const deep=s.depth<0.5||(s.depth<0.66&&s.massDepth<0.34);
  if(deep)return s.mirror<0.55?'pinwheel':s.hole>0.03?'ringcross':'cross';
  if(s.hole>0.08)return 'ring';
  if(s.mirror<0.5)return 'pinwheel';
  if(s.holes>0.09||s.hole>0.025)return 'wheel';
  if(s.massDepth<0.45)return 'star';
  return 'disc';
}
if(typeof module!=='undefined')module.exports={fracSource,analyse,plan,paint,shape,family,FAM};

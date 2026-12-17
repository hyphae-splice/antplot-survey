import fs from 'fs';const data=JSON.parse(fs.readFileSync(new URL('./data.json',import.meta.url)));
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function solve(A,b){const n=b.length;for(let i=0;i<n;i++){let p=i;for(let r=i+1;r<n;r++)if(Math.abs(A[r][i])>Math.abs(A[p][i]))p=r;[A[i],A[p]]=[A[p],A[i]];[b[i],b[p]]=[b[p],b[i]];
 for(let r=i+1;r<n;r++){const f=A[r][i]/A[i][i];for(let c=i;c<n;c++)A[r][c]-=f*A[i][c];b[r]-=f*b[i]}}
 const x=new Array(n).fill(0);for(let i=n-1;i>=0;i--){let s=b[i];for(let c=i+1;c<n;c++)s-=A[i][c]*x[c];x[i]=s/A[i][i]}return x}
function std(tr){const D=tr[0].x.length,mu=new Float64Array(D),sd=new Float64Array(D);for(const o of tr)o.x.forEach((v,i)=>mu[i]+=v/tr.length);for(const o of tr)o.x.forEach((v,i)=>sd[i]+=(v-mu[i])**2/tr.length);for(let i=0;i<D;i++)sd[i]=Math.sqrt(sd[i])||1;return x=>[...x.map((v,i)=>(v-mu[i])/sd[i]),1]}
function ridge(tr,z,lam=1){const D=z(tr[0].x).length,A=Array.from({length:D},()=>new Float64Array(D)),b=new Float64Array(D);
 for(const o of tr){const v=z(o.x),y=Math.log2(o.size);for(let i=0;i<D;i++){b[i]+=v[i]*y;for(let j=0;j<D;j++)A[i][j]+=v[i]*v[j]}}for(let i=0;i<D-1;i++)A[i][i]+=lam;
 const w=solve(A.map(r=>Array.from(r)),Array.from(b));return x=>z(x).reduce((s,v,i)=>s+v*w[i],0)}
function softmax(tr,z,cls,ep=150){const C=cls.length,D=z(tr[0].x).length,W=Array.from({length:C},()=>new Float64Array(D));const Z=tr.map(o=>({v:z(o.x),y:cls.indexOf(o.fam)}));
 const pr=v=>{const s=W.map(w=>w.reduce((a,c,i)=>a+c*v[i],0)),m=Math.max(...s),e=s.map(t=>Math.exp(t-m)),t=e.reduce((a,b)=>a+b,0);return e.map(x=>x/t)};
 for(let e=0;e<ep;e++){const G=Array.from({length:C},()=>new Float64Array(D));for(const o of Z){const p=pr(o.v);for(let c=0;c<C;c++){const d=p[c]-(c===o.y?1:0);for(let i=0;i<D;i++)G[c][i]+=d*o.v[i]}}
  for(let c=0;c<C;c++)for(let i=0;i<D;i++)W[c][i]-=.3*(G[c][i]/Z.length+(i<D-1?1e-3*W[c][i]:0))}return x=>{const p=pr(z(x));return cls[p.indexOf(Math.max(...p))]}}
const ms=a=>{const m=a.reduce((s,v)=>s+v,0)/a.length;return [m,Math.sqrt(a.reduce((s,v)=>s+(v-m)**2,0)/a.length)]};
const f=([m,s])=>(100*m).toFixed(0)+'±'+(100*s).toFixed(0);
for(const N of [100,250,500,1000,2000,4000]){
 const reps=N<=500?8:N<=2000?4:2;const R={sa:[],sb:[],r2:[],fe:[],fa:[],fb:[]};
 for(let rep=0;rep<reps;rep++){const g=rng(rep*97+N);const sub=data.slice().sort(()=>g()-.5).slice(0,N);sub.forEach((o,i)=>o.fold=i%5);
  let sok=0,sbase=0,sst=0,sse=0,errs=[],fok=0,fbase=0,fn=0;
  for(let k=0;k<5;k++){const tr=sub.filter(o=>o.fold!==k),te=sub.filter(o=>o.fold===k);const z=std(tr),pred=ridge(tr,z);
   const med=tr.map(o=>o.size).sort((a,b)=>a-b)[tr.length>>1],my=tr.reduce((s,o)=>s+Math.log2(o.size),0)/tr.length;
   for(const o of te){const p=pred(o.x),y=Math.log2(o.size);sse+=(p-y)**2;sst+=(y-my)**2;errs.push(Math.abs(p-y));if((p>Math.log2(med))===(o.size>med))sok++;}
   const big=te.filter(o=>o.size>med).length;sbase+=Math.max(big,te.length-big);
   const tr4=tr.filter(o=>o.k==='4'),te4=te.filter(o=>o.k==='4');const cnt={};for(const o of tr4)cnt[o.fam]=(cnt[o.fam]||0)+1;const cls=Object.keys(cnt).filter(c=>cnt[c]>=6);
   if(cls.length>=2&&te4.length){const z4=std(tr4),cl=softmax(tr4.filter(o=>cls.includes(o.fam)),z4,cls);const common=Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0][0];
    for(const o of te4){fn++;if(cl(o.x)===o.fam)fok++;if(o.fam===common)fbase++}}}
  R.sa.push(sok/N);R.sb.push(sbase/N);R.r2.push(1-sse/sst);errs.sort((a,b)=>a-b);R.fe.push(2**errs[errs.length>>1]);R.fa.push(fok/fn);R.fb.push(fbase/fn)}
 console.log('N',N,'reps',reps,'| size acc',f(ms(R.sa)),'base',f(ms(R.sb)),'| R2',f(ms(R.r2)),'| median width error x',ms(R.fe)[0].toFixed(2),'| family acc',f(ms(R.fa)),'base',f(ms(R.fb)))}

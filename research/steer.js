import * as E from '../js/engine.js';import fs from 'fs';const {bitFeat}=E;const data=JSON.parse(fs.readFileSync(new URL('./data.json',import.meta.url)));
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function solve(A,b){const n=b.length;for(let i=0;i<n;i++){let p=i;for(let r=i+1;r<n;r++)if(Math.abs(A[r][i])>Math.abs(A[p][i]))p=r;[A[i],A[p]]=[A[p],A[i]];[b[i],b[p]]=[b[p],b[i]];for(let r=i+1;r<n;r++){const f=A[r][i]/A[i][i];for(let c=i;c<n;c++)A[r][c]-=f*A[i][c];b[r]-=f*b[i]}}const x=new Array(n).fill(0);for(let i=n-1;i>=0;i--){let s=b[i];for(let c=i+1;c<n;c++)s-=A[i][c]*x[c];x[i]=s/A[i][i]}return x}
const D=data[0].x.length,mu=new Float64Array(D),sd=new Float64Array(D);for(const o of data)o.x.forEach((v,i)=>mu[i]+=v/data.length);for(const o of data)o.x.forEach((v,i)=>sd[i]+=(v-mu[i])**2/data.length);for(let i=0;i<D;i++)sd[i]=Math.sqrt(sd[i])||1;
const z=x=>[...x.map((v,i)=>(v-mu[i])/sd[i]),1];const A=Array.from({length:D+1},()=>new Array(D+1).fill(0)),b=new Array(D+1).fill(0);
for(const o of data){const v=z(o.x),y=Math.log2(o.size);for(let i=0;i<=D;i++){b[i]+=v[i]*y;for(let j=0;j<=D;j++)A[i][j]+=v[i]*v[j]}}for(let i=0;i<D;i++)A[i][i]+=1;
const w=solve(A,b),pred=bits=>z(bitFeat(bits)).reduce((s,v,i)=>s+v*w[i],0);
const four=data.filter(o=>o.k==='4');const R=rng(5);
function child(a,bb){const i=1+Math.floor(R()*(a.length-1)),j=Math.floor(R()*(bb.length-1));let c=new Uint8Array(i+bb.length-j);c.set(a.subarray(0,i));c.set(bb.subarray(j),i);for(let k=0;k<c.length;k++)if(R()<.01)c[k]^=1;if(c.length>30001)c=c.slice(0,30001);if(c.length%2===0)c=c.slice(0,-1);return c}
const width=bits=>{const p=E.plan({pre:new Uint8Array(0),per:bits},0);return Math.max(p.W,p.H)};
for(const T of [25,50,100,200]){const res={rand:[],steer:[],oracle:[],hyb:[]};
 for(let t=0;t<60;t++){const pa=E.fracSource(1,four[Math.floor(R()*four.length)].n).per,pb=E.fracSource(1,four[Math.floor(R()*four.length)].n).per;
  const C=Array.from({length:40},()=>child(pa,pb)),pr=C.map(pred),act=C.map(width),err=a=>Math.abs(Math.log2(a/T));
  res.rand.push(err(act[0]));res.steer.push(err(act[pr.map(p=>Math.abs(p-Math.log2(T))).reduce((bi,v,i,arr)=>v<arr[bi]?i:bi,0)]));res.oracle.push(Math.min(...act.map(err)));
  const C2=Array.from({length:300},()=>child(pa,pb)),p2=C2.map(pred),top=p2.map((p,i)=>[Math.abs(p-Math.log2(T)),i]).sort((a,b)=>a[0]-b[0]).slice(0,10);res.hyb.push(Math.min(...top.map(([,i])=>err(width(C2[i])))))}
 const s=a=>{a.sort((x,y)=>x-y);const hit=a.filter(v=>v<Math.log2(1.25)).length/a.length;return '×'+(2**a[a.length>>1]).toFixed(2)+' hit '+Math.round(hit*100)+'%'};
 console.log('target',T,'| unsteered',s(res.rand),'| model-steered',s(res.steer),'| draw 40',s(res.oracle),'| shortlist 300→draw 10',s(res.hyb))}

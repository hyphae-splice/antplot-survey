// Shape-steered breeding experiment: four fitness variants against five atlas glyphs, plus the best existing 1/n plate.
// Needs research/glyph-alpha.json from glyph-alpha.py.
import fs from 'fs';
import {fracSource,plan,paint,silhouetteGrid,maskSim,mate,rng,analyse} from '../js/engine.js';
const A=JSON.parse(fs.readFileSync(new URL('./glyph-alpha.json',import.meta.url)));const G=32;
function mask(key,thr){const a=A[key],m=new Float32Array(G*G);for(let y=0;y<128;y++)for(let x=0;x<128;x++)m[(y>>2)*G+(x>>2)]+=a[y*128+x]/255/16;
  let x0=G,x1=-1,y0=G,y1=-1;for(let y=0;y<G;y++)for(let x=0;x<G;x++)if(m[y*G+x]>.05){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
  const W=x1-x0+1,H=y1-y0+1,c=new Uint8Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++)c[y*W+x]=m[(y+y0)*G+x+x0]>thr?1:0;return silhouetteGrid(c,W,H,G)}
const blur=a=>{const o=new Float32Array(G*G);for(let y=0;y<G;y++)for(let x=0;x<G;x++){let s=0,n=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const u=x+dx,v=y+dy;if(u>=0&&v>=0&&u<G&&v<G){s+=a[v*G+u];n++}}o[y*G+x]=s/n}return o};
const sil=bits=>{const p=plan({pre:new Uint8Array(0),per:bits},0);return silhouetteGrid(paint(p),p.W,p.H,G)};
function evolve(target,fit,seed,{rand=false,gens=6,cands=24}){const R=rng(seed);let pool=[fracSource(1,18439).per,fracSource(1,4943).per];let best0=null,best=0;
  for(let g=0;g<gens;g++){const kids=[];for(let i=0;i<8;i++){const a=pool[Math.floor(R()*pool.length)],b=pool[Math.floor(R()*pool.length)];let bb=null,bs=-1;
      for(let c=0;c<cands;c++){const how=rand?['splice','uniform','blocks','xor'][Math.floor(R()*4)]:'splice',mut=rand?0.005+R()*0.025:0.01;const ch=mate(a,b,R,{how,mut});const s=fit(sil(ch));if(s>bs){bs=s;bb=ch}}kids.push([bs,bb])}
    kids.sort((x,y)=>y[0]-x[0]);if(g===0)best0=kids[0][0];best=Math.max(best,kids[0][0]);pool=kids.slice(0,4).map(k=>k[1])}
  return [best0,best]}
const targets=['ringcross','chakana','pattee','brigid','suncross'];
// reference: best existing 1/n plate (4-fold, n<12000)
const plates=[];for(let n=1001;n<12001;n+=2){const s=fracSource(1,n);if(analyse(s).kind!=='4')continue;const p=plan(s,0);if(p.W*p.H>4e6)continue;plates.push([n,silhouetteGrid(paint(p),p.W,p.H,G)])}
console.log(plates.length,'reference plates');
for(const t of targets){const mHard=mask(t,.35),mSoft=mask(t,.15),bS=blur(mSoft);
  const plain=s=>maskSim(s,mHard,G);const soft=s=>maskSim(s,mSoft,G);const blurred=s=>maskSim(blur(s),bS,G);
  const res={};for(const [name,fit,opt] of [['base',plain,{}],['softmask',soft,{}],['blur',blurred,{}],['blur+rand',blurred,{rand:true}]]){
    let a0=0,a1=0,ap=0;for(const seed of [1,2,3]){const [b0,b1]=evolve(null,fit,seed,opt);a0+=b0/3;a1+=b1/3}res[name]=a0.toFixed(2)+'→'+a1.toFixed(2)}
  let bestRef=[0,0];for(const [n,s] of plates){const v=maskSim(blur(s),bS,G);if(v>bestRef[1])bestRef=[n,v]}
  console.log(t,JSON.stringify(res),'best existing (blur metric): 1/'+bestRef[0],bestRef[1].toFixed(2))}

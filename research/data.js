import * as E from '../js/engine.js';import fs from 'fs';const {bitFeat}=E;const out=[];const t0=Date.now();
for(let n=1001;n<50001;n+=2){const src=E.fracSource(1,n),an=E.analyse(src);if(an.kind!=='4'&&an.kind!=='2')continue;
 const p=E.plan(src,0);if(p.W*p.H>4e6)continue;const s=E.shape(p,E.paint(p));const fam=E.family(an,s);if(fam==='seed')continue;
 out.push({n,k:an.kind,fam,size:Math.max(p.W,p.H),P:an.P,x:bitFeat(src.per)})}
fs.writeFileSync(new URL('./data.json',import.meta.url),JSON.stringify(out));console.log(out.length,'plates',Date.now()-t0,'ms');

import fs from 'fs';const data=JSON.parse(fs.readFileSync(new URL('./data.json',import.meta.url))).filter(o=>o.k==='4');
const D=data[0].x.length,mu=new Float64Array(D),sd=new Float64Array(D);for(const o of data)o.x.forEach((v,i)=>mu[i]+=v/data.length);for(const o of data)o.x.forEach((v,i)=>sd[i]+=(v-mu[i])**2/data.length);
for(const o of data)o.z=o.x.map((v,i)=>(v-mu[i])/(Math.sqrt(sd[i])||1));
const cut=Math.floor(data.length*.75),sub=data.slice(0,cut),te=data.slice(cut);const cnt={};for(const o of sub)cnt[o.fam]=(cnt[o.fam]||0)+1;const common=Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0][0];
for(const K of [1,15,51]){let ok=0;for(const o of te){const ds=sub.map(s=>[s.fam,s.z.reduce((a,v,i)=>a+(v-o.z[i])**2,0)]).sort((a,b)=>a[1]-b[1]).slice(0,K);const v={};for(const [f] of ds)v[f]=(v[f]||0)+1;if(Object.entries(v).sort((a,b)=>b[1]-a[1])[0][0]===o.fam)ok++}
console.log('kNN k',K,'acc',(ok/te.length).toFixed(3))}
console.log('baseline',(te.filter(o=>o.fam===common).length/te.length).toFixed(3),cnt);
// does period length alone carry family? group by P bins
const bins={};for(const o of data){const b=Math.min(5,Math.floor(Math.log2(o.P)/2.5));bins[b]=bins[b]||{};bins[b][o.fam]=(bins[b][o.fam]||0)+1}console.log(JSON.stringify(bins));

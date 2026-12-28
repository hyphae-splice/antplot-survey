// Write every labelled plate's cells, measurements and rule name for research/embeddings.py.
import fs from 'fs';import * as E from '../js/engine.js';
const out=[];for(const [f,src] of [['v1','v1'],['v2-random','random'],['v2-showpieces','show']])for(const l of fs.readFileSync(new URL(`../data/labels-claude-${f}.csv`,import.meta.url),'utf8').trim().split('\n').slice(1)){
  const [n,label]=l.split(','),s=E.fracSource(1,+n),p=E.plan(s,0),c=E.paint(p),sh=E.shape(p,c);out.push({n:+n,label,src,rule:E.ruleFamily(E.analyse(s),sh),x:E.shapeFeat(sh),W:p.W,H:p.H,c:Array.from(c)})}
fs.writeFileSync(process.argv[2],JSON.stringify(out));console.log(out.length,'labelled plates');
// a second path also gets every other 4-fold 1/n with n up to 30,001, for research/shape-model.py
if(process.argv[3]){const have=new Set(out.map(r=>r.n)),pool=[];
  for(let n=3;n<=30001;n+=2){if(have.has(n))continue;const s=E.fracSource(1,n);if(E.analyse(s).kind!=='4')continue;const p=E.plan(s,0),c=E.paint(p),sh=E.shape(p,c);if(sh.size<14)continue;pool.push({n,x:E.shapeFeat(sh),rule:E.ruleFamily({kind:'4'},sh),W:p.W,H:p.H,c:Array.from(c)})}
  fs.writeFileSync(process.argv[3],JSON.stringify(pool));console.log(pool.length,'unlabelled plates')}

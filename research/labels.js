// Compare hand labels (data/labels-*.csv) with the rule-based ruleFamily(), then re-tune the rule's thresholds
// on half the labels and score the result on the other half. Run: node research/labels.js [csv]
import fs from 'fs';
import {fracSource,analyse,plan,paint,shape,ruleFamily} from '../js/engine.js';
const file=process.argv[2]||new URL('../data/labels-claude-v1.csv',import.meta.url);
// accepts this repo's n,label files or the page's download (fraction,your_label,...); 1/n plates only
const [head,...body]=fs.readFileSync(file,'utf8').trim().split('\n'),cols=head.split(','),ci=cols.includes('your_label')?[cols.indexOf('fraction'),cols.indexOf('your_label')]:[cols.indexOf('n'),cols.indexOf('label')];
const F0=['cross','ringcross','pinwheel','ring','wheel','star','disc'];
const rows=body.map(l=>l.split(',')).map(c=>{const f=c[ci[0]],m=/^1\/(\d+)$/.exec(f);return {n:m?+m[1]:+f,label:c[ci[1]],ok:!f.includes('/')||!!m}}).filter(r=>r.ok&&r.n>1&&F0.includes(r.label));
const F=['cross','ringcross','pinwheel','ring','wheel','star','disc'];
for(const r of rows){const s=fracSource(1,r.n),an=analyse(s),p=plan(s,0);r.sh=shape(p,paint(p));r.an=an;r.rule=ruleFamily(an,r.sh)}
// the same decision list as ruleFamily(), with its cut points as parameters (DEF must match engine.js)
const DEF={d1:.5,d2:.66,m1:.34,twA:.22,holeA:.03,ring:.08,twB:.23,holes:.09,holeB:.025,star:.45};
const fam=(s,t)=>{const deep=s.depth<t.d1||(s.depth<t.d2&&s.massDepth<t.m1);
  if(deep)return s.twist>t.twA?'pinwheel':s.hole>t.holeA?'ringcross':'cross';
  if(s.hole>t.ring)return 'ring';if(s.twist>t.twB)return 'pinwheel';
  if(s.holes>t.holes||s.hole>t.holeB)return 'wheel';if(s.massDepth<t.star)return 'star';return 'disc'};
const acc=(rs,t)=>rs.filter(r=>fam(r.sh,t)===r.label).length/rs.length;
const conf=(rs,t)=>{const M={};for(const a of F){M[a]={};for(const b of F)M[a][b]=0}for(const r of rs)M[r.label][fam(r.sh,t)]++;return M};
const show=M=>{console.log('label \\ rule  '+F.map(f=>f.slice(0,6).padStart(7)).join(''));for(const a of F)console.log(a.padEnd(13)+F.map(b=>String(M[a][b]).padStart(7)).join(''))};
// coordinate search: nudge one cut point at a time while training accuracy improves
const tune=rs=>{let t={...DEF},best=acc(rs,t);for(let pass=0;pass<6;pass++){let moved=false;
  for(const k of Object.keys(t))for(const f of [.7,.8,.9,.95,1.05,1.1,1.25,1.4]){const u={...t,[k]:+(t[k]*f).toFixed(4)},a=acc(rs,u);if(a>best+1e-9){best=a;t=u;moved=true}}
  if(!moved)break}return t};
for(const r of rows)if(fam(r.sh,DEF)!==r.rule)throw new Error('DEF has drifted from ruleFamily() at 1/'+r.n);
console.log(`${rows.length} labels; rule agrees on ${(100*acc(rows,DEF)).toFixed(1)}%`);show(conf(rows,DEF));
// two-fold check: tune on one half, score on the other, both ways
const A=rows.filter((_,i)=>i%2===0),B=rows.filter((_,i)=>i%2===1);let hold=0,base=0;
for(const [tr,te] of [[A,B],[B,A]]){const t=tune(tr);hold+=acc(te,t)*te.length;base+=acc(te,DEF)*te.length}
console.log(`held-out: current thresholds ${(100*base/rows.length).toFixed(1)}%, re-tuned ${(100*hold/rows.length).toFixed(1)}%`);
const T=tune(rows);console.log('tuned on all labels:',JSON.stringify(T),`→ ${(100*acc(rows,T)).toFixed(1)}%`);show(conf(rows,T));

// a learned alternative: softmax on the 30-number silhouette signature plus the rule's own measures, 5-fold cross-validated
import {stdz,softmaxTrain} from '../js/engine.js';
const feat=r=>[...r.sh.desc,r.sh.hole,r.sh.holes,r.sh.depth,r.sh.massDepth,r.sh.mirror,r.sh.twist,r.sh.fill,r.sh.intricacy,Math.log2(r.sh.size)];
let hit=0;const K=5;const pred=[];
for(let k=0;k<K;k++){const tr=rows.filter((_,i)=>i%K!==k).map(r=>({x:feat(r),fam:r.label})),te=rows.filter((_,i)=>i%K===k);
  const z=stdz(tr),m=softmaxTrain(tr,z,F);for(const r of te){const p=m(feat(r));const g=F[p.indexOf(Math.max(...p))];pred.push([r,g]);if(g===r.label)hit++}}
console.log(`softmax on silhouette features, 5-fold: ${(100*hit/rows.length).toFixed(1)}% (majority class alone: ${(100*Math.max(...F.map(f=>rows.filter(r=>r.label===f).length))/rows.length).toFixed(1)}%)`);

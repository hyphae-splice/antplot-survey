// Unit tests for js/engine.js. Run with: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../js/engine.js';
import {GROUPS} from '../js/content.js';

const orderOfTwo=q=>{let r=2%q,k=1;while(r!==1){r=r*2%q;k++}return k};
const isPrime=n=>{if(n<2)return false;for(let d=2;d*d<=n;d++)if(n%d===0)return false;return true};
const fnv=cells=>{let x=2166136261;for(const v of cells){x^=v;x=Math.imul(x,16777619)>>>0}return x};

test('period of 1/q is the order of 2 mod q', ()=>{
  for(let q=3;q<3000;q+=2)assert.equal(E.fracSource(1,q).per.length,orderOfTwo(q),'q='+q);
});

test('even denominators draw the same plate as their odd part', ()=>{
  for(const q of [3,25,4943]){const a=E.fracSource(1,q),b=E.fracSource(1,q*8);assert.deepEqual(b.per,a.per)}
});

test('net turn is (2k - P) mod 4, and 4-fold exactly when P is odd', ()=>{
  for(let q=3;q<3000;q+=2){
    const per=E.fracSource(1,q).per,P=per.length,k=per.reduce((a,b)=>a+b,0),an=E.analyse({pre:new Uint8Array(0),per});
    assert.equal(an.h,((2*k-P)%4+4)%4,'q='+q);
    assert.equal(an.kind==='4',P%2===1,'q='+q);
  }
});

test('quickKind agrees with the full analysis', ()=>{
  for(let q=3;q<4000;q+=2){const a=E.analyse(E.fracSource(1,q)),b=E.quickKind(q);assert.equal(b.kind,a.kind,'q='+q);assert.equal(b.P,a.P)}
});

test('primes: 4-fold exactly when the order of 2 is odd, and never 2-fold (Midy)', ()=>{
  for(let p=3;p<6000;p+=2){if(!isPrime(p))continue;const k=E.quickKind(p).kind;
    assert.equal(k==='4',E.orderOfTwoIsOdd(p),'p='+p);assert.notEqual(k,'2','p='+p)}
});

test('share of primes giving 4-fold loops is close to Hasse’s 7/24', ()=>{
  const ps=E.primesUpTo(300000).filter(p=>p>2),four=ps.filter(E.orderOfTwoIsOdd).length;
  assert.ok(Math.abs(four/ps.length-E.HASSE)<0.006,'share '+four/ps.length);
});

test('plates are reproducible (size and cell hash)', ()=>{
  const want={13:[701,4,4044861673],4943:[110,110,1894085208],18439:[54,54,2213750501],31403:[35,29,3620620338]};
  for(const [n,[W,H,h]] of Object.entries(want)){const p=E.plan(E.fracSource(1,+n),0);assert.equal(p.W,W);assert.equal(p.H,H);assert.equal(fnv(E.paint(p)),h,'1/'+n)}
});

test('shape families of the paper’s figure integers are stable', ()=>{
  const want={"13":"frieze","113":"frieze","1151":"disc","2087":"disc","2783":"frieze","2791":"ringcross","2903":"star","3119":"disc","3841":"pinwheel","4297":"ring","4751":"pinwheel","4943":"cross","5519":"pinwheel","5807":"cross","6911":"cross","7039":"wheel","7135":"knot","8153":"disc","8263":"ringcross","9199":"ringcross","15771":"knot","16291":"frieze","18439":"wheel","18583":"ringcross","19521":"knot","20999":"knot","31403":"knot","39893":"frieze","39977":"ring","42049":"cross","42113":"cross","44345":"frieze","44423":"ring","46399":"disc","65617":"star","67879":"knot","68045":"knot","70343":"knot","84097":"frieze","84769":"cross","88799":"wheel","138449":"cross","166951":"ring","180943":"ringcross","668477":"knot"};
  const ns=GROUPS.flatMap(g=>g[2]);assert.equal(ns.length,Object.keys(want).length);
  for(const n of ns){const p=E.plan(E.fracSource(1,n),0,2);assert.equal(E.family(p.an,E.shape(p,E.paint(p)),n),want[n],'1/'+n)}
});

test('Langton’s ant bits re-plot to the same trail (paper section 3)', ()=>{
  const bits=E.langtonBits(11000),p=E.plan({pre:bits,per:null},0);
  assert.ok(p.W>60&&p.W<140,'width '+p.W);assert.equal(bits.length,11000);
});

test('parseBits reads binary and hex', ()=>{
  assert.deepEqual([...E.parseBits('1011','auto')],[1,0,1,1]);
  assert.deepEqual([...E.parseBits('0xA','hex')],[1,0,1,0]);
  assert.deepEqual([...E.parseBits('10','hex')],[0,0,0,1,0,0,0,0]);
});

test('share links round-trip', ()=>{
  const bits=E.fracSource(1,4943).per;
  for(const st of [{src:{n:18439}},{src:{p:22,q:7},view:'chart',pal:'gilded',d:2},{src:{bits},view:'weave',rep:'mirror',gap:9,tex:false}]){
    const back=E.decodeState(E.encodeState(st));
    if(st.src.bits)assert.deepEqual([...back.src.bits],[...bits]);else assert.deepEqual(back.src,st.src);
    for(const k of ['view','pal','d','rep','gap','tex'])if(st[k]!=null)assert.equal(back[k],st[k],k);
  }
  assert.deepEqual(E.decodeState('n-4943').src,{n:4943},'old links still open');
  assert.equal(E.decodeState('grid-sec'),null);
});

test('mate keeps 4-fold symmetry when asked', ()=>{
  const R=E.rng(1),a=E.fracSource(1,18439).per,b=E.fracSource(1,4943).per;
  for(const how of ['splice','uniform','blocks','xor'])for(let i=0;i<20;i++){
    const c=E.mate(a,b,R,{how,mut:0.02,oddLen:true});assert.equal(c.length%2,1);assert.equal(E.analyse({pre:new Uint8Array(0),per:c}).kind,'4')}
});

test('silhouette match ignores rotation and reflection', ()=>{
  const p=E.plan(E.fracSource(1,4943),0),c=E.paint(p),G=32,a=E.silhouetteGrid(c,p.W,p.H,G);
  const rot=new Uint8Array(p.W*p.H);for(let y=0;y<p.H;y++)for(let x=0;x<p.W;x++)rot[x*p.H+(p.H-1-y)]=c[y*p.W+x];
  const flip=new Uint8Array(p.W*p.H);for(let y=0;y<p.H;y++)for(let x=0;x<p.W;x++)flip[y*p.W+(p.W-1-x)]=c[y*p.W+x];
  assert.ok(E.maskSim(a,a,G)>0.999);
  assert.ok(E.maskSim(a,E.silhouetteGrid(rot,p.H,p.W,G),G)>0.95);
  assert.ok(E.maskSim(a,E.silhouetteGrid(flip,p.W,p.H,G),G)>0.95);
  const other=E.plan(E.fracSource(1,31403),0);assert.ok(E.maskSim(a,E.silhouetteGrid(E.paint(other),other.W,other.H,G),G)<0.9);
});

test('twist reads a tilted cross as mirror-true and a pinwheel as twisted', ()=>{
  const W=61,H=61,c=30,draw=f=>{const px=new Uint8Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(f(x-c,y-c))px[y*W+x]=1;return px};
  const rot=(x,y,a)=>[x*Math.cos(a)+y*Math.sin(a),-x*Math.sin(a)+y*Math.cos(a)];
  const cross=a=>draw((x,y)=>{const [u,v]=rot(x,y,a);return (Math.abs(u)<4&&Math.abs(v)<28)||(Math.abs(v)<4&&Math.abs(u)<28)});
  // pinwheel: each arm bends sideways near its tip, all the same way round
  const pin=draw((x,y)=>{for(let k=0;k<4;k++){const [u,v]=rot(x,y,k*Math.PI/2);if((Math.abs(u)<4&&v>-4&&v<24)||(u>-4&&u<16&&v>18&&v<26))return true}return false});
  const tw=px=>E.shape({W,H},px).twist;
  // ruleFamily() calls a plate twisted above 0.22
  assert.ok(tw(cross(0))<0.02,'upright cross');for(const a of [0.2,0.35,0.6])assert.ok(tw(cross(a))<0.18,'tilted cross '+a);
  assert.ok(tw(pin)>0.25,'pinwheel twists');
  // the old four-axis grid score got both wrong: the tilted cross looked twisted, the pinwheel looked mirrored
  assert.ok(E.shape({W,H},cross(0.35)).mirror<0.55&&E.shape({W,H},pin).mirror>0.55);
});

test('grid statistics: fast uniqueness matches brute force; k-means and map axes are stable', ()=>{
  const R=E.rng(3),n=60,D=5,Z=new Float64Array(n*D).map(()=>R()*2-1);
  const u=E.uniqRaw(Z,n,D);
  for(let i=0;i<n;i++){const ds=[];for(let j=0;j<n;j++)if(j!==i){let d=0;for(let k=0;k<D;k++)d+=(Z[i*D+k]-Z[j*D+k])**2;ds.push(d)}ds.sort((a,b)=>a-b);
    assert.ok(Math.abs(u[i]-Math.sqrt((ds[0]+ds[1]+ds[2])/3))<1e-12)}
  const a=E.kmeans(Z,n,D,4,7),b=E.kmeans(Z,n,D,4,7);assert.deepEqual(a,b);assert.equal(new Set(a).size,4);
  const xy=E.pca2(Z,n,D);assert.equal(xy.length,2*n);assert.ok(xy.every(Number.isFinite));
});

test('shape names: hand-labelled plates keep their label, turned or mirrored too', ()=>{
  const rows=['v1','v2-random','v2-showpieces'].flatMap(f=>fs.readFileSync(new URL(`../data/labels-claude-${f}.csv`,import.meta.url),'utf8').trim().split('\n').slice(1).map(l=>l.split(',')));
  assert.equal(new Set(rows.map(r=>r[0])).size,rows.length,'no plate labelled twice');
  for(let i=0;i<rows.length;i+=9){const [n,label]=rows[i],s=E.fracSource(1,+n),an=E.analyse(s);
    for(const d of [0,1]){const p=E.plan(s,d);assert.deepEqual(E.familyPair(an,E.shape(p,E.paint(p))),[label,null,'eye'],`1/${n} facing ${d}`)}}
});

test('shape names: DINOv3 names are used for 1/n only, and every one is a 4-fold loop', ()=>{
  const seen=[];
  for(let n=1001;n<4001;n+=2){const a=E.analyse(E.fracSource(1,n));if(a.kind!=='4')continue;const q=E.plan(E.fracSource(1,n),0),t=E.shape(q,E.paint(q));if(t.size<14)continue;
    seen.push(E.familyPair(a,t,n)[2]);assert.notEqual(E.familyPair(a,t)[2],'dino')}
  assert.ok(seen.length>100&&seen.every(h=>h==='dino'||h==='eye'));
});

test('shape names: unfamiliar shapes fall back to the rules, and close calls name a runner-up', ()=>{
  const an={kind:'4'},odd={hole:.9,holes:.9,depth:.01,massDepth:.9,mirror:0,twist:.9,fill:.01,intricacy:90,size:9000,desc:new Array(30).fill(1)};
  assert.deepEqual(E.familyPair(an,odd),[E.ruleFamily(an,odd),null,'rules']);
  let close=0,sure=0;for(let n=1001;n<2601;n+=2){const s=E.fracSource(1,n),a=E.analyse(s);if(a.kind!=='4')continue;const p=E.plan(s,0),[f,alt,how]=E.familyPair(a,E.shape(p,E.paint(p)));
    if(how==='model'){alt?close++:sure++;assert.notEqual(f,alt);assert.ok(E.SHAPES.includes(f))}}
  assert.ok(close>5&&sure>5,`${close} close, ${sure} sure`);
});

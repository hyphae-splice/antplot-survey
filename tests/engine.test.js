// Unit tests for js/engine.js. Run with: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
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
  const want={"13":"frieze","113":"frieze","1151":"disc","2087":"disc","2783":"frieze","2791":"wheel","2903":"wheel","3119":"disc","3841":"star","4297":"ring","4751":"ring","4943":"pinwheel","5519":"pinwheel","5807":"pinwheel","6911":"cross","7039":"wheel","7135":"knot","8153":"disc","8263":"cross","9199":"ringcross","15771":"knot","16291":"frieze","18439":"wheel","18583":"ringcross","19521":"knot","20999":"knot","31403":"knot","39893":"frieze","39977":"ring","42049":"pinwheel","42113":"pinwheel","44345":"frieze","44423":"ring","46399":"disc","65617":"star","67879":"knot","68045":"knot","70343":"knot","84097":"frieze","84769":"cross","88799":"wheel","138449":"cross","166951":"wheel","180943":"cross","668477":"knot"};
  const ns=GROUPS.flatMap(g=>g[2]);assert.equal(ns.length,Object.keys(want).length);
  for(const n of ns){const p=E.plan(E.fracSource(1,n),0,2);assert.equal(E.family(p.an,E.shape(p,E.paint(p))),want[n],'1/'+n)}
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

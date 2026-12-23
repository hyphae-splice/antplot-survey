// Survey worker: classifies 1/n without drawing, off the page's main thread.
import {quickKind,orderOfTwoIsOdd,primesUpTo} from './engine.js';

const CODE={line:0,'4':1,'2':2,'1':3};

function scan(N){
  const M=Math.floor((N-1)/2),P=new Uint32Array(M),O=new Uint32Array(M),K=new Uint8Array(M),H=new Uint8Array(M);
  const BN=20,bins=Array.from({length:BN},(_,i)=>({lo:Math.floor(3+i*(N-3)/BN),hi:Math.floor(3+(i+1)*(N-3)/BN),total:0,'4':0,'2':0,line:0,'1':0}));
  const counts={'4':0,'2':0,line:0,'1':0};let t=Date.now();
  for(let i=0;i<M;i++){
    const n=3+2*i,r=quickKind(n);P[i]=r.P;O[i]=r.k;K[i]=CODE[r.kind];H[i]=r.h;counts[r.kind]++;
    const b=bins[Math.min(BN-1,Math.floor((n-3)/(N-3)*BN))];b.total++;b[r.kind]++;
    if(Date.now()-t>150){t=Date.now();postMessage({type:'progress',job:'scan',frac:i/M})}
  }
  postMessage({type:'progress',job:'scan',frac:1});
  postMessage({type:'scan',N,total:M,counts,bins,P,O,K,H},[P.buffer,O.buffer,K.buffer,H.buffer]);
}

function primes(N){
  const ps=primesUpTo(N),points=[];let four=0,total=0,next=100,t=Date.now();
  for(let i=0;i<ps.length;i++){
    const p=ps[i];if(p===2)continue;
    total++;if(orderOfTwoIsOdd(p))four++;
    if(p>=next){points.push([p,four/total]);next=Math.ceil(next*1.15)}
    if(Date.now()-t>150){t=Date.now();postMessage({type:'progress',job:'primes',frac:i/ps.length})}
  }
  points.push([ps[ps.length-1],four/total]);
  postMessage({type:'progress',job:'primes',frac:1});
  postMessage({type:'primes',N,four,total,points});
}

onmessage=e=>{const d=e.data;if(d.type==='scan')scan(d.N);else if(d.type==='primes')primes(d.N)};

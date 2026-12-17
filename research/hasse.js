// share of primes p whose antplot of 1/p is a 4-fold loop (period = ord_p(2) odd) vs Hasse's 7/24
import * as E from '../js/engine.js';
const N=3e6,sieve=new Uint8Array(N+1);const primes=[];for(let i=2;i<=N;i++){if(!sieve[i]){primes.push(i);for(let j=i*i;j<=N;j+=i)sieve[j]=1}}
const mulmod=(a,b,m)=>{const ah=Math.floor(a/65536),al=a%65536;return ((ah*b%m)*65536+al*b)%m};
const powmod=(b,e,m)=>{let r=1;b%=m;while(e>0){if(e&1)r=mulmod(r,b,m);b=mulmod(b,b,m);e=Math.floor(e/2)}return r};
let odd=0,n=0;const marks=[1e4,1e5,1e6,3e6];let mi=0;
for(const p of primes){if(p===2)continue;n++;let m=p-1;while(m%2===0)m/=2;if(powmod(2,m,p)===1)odd++;
  if(p>marks[mi]){console.log('primes below',marks[mi],': 4-fold share',(odd/n).toFixed(4),'(7/24 =',(7/24).toFixed(4)+')');mi++}}
console.log('primes below',N,':',(odd/n).toFixed(4),'of',n);
// cross-check against the drawn kind for small primes
let agree=0,tot=0;for(const p of primes){if(p<3||p>20000)continue;const k=E.analyse(E.fracSource(1,p)).kind;let m=p-1;while(m%2===0)m/=2;const pred=powmod(2,m,p)===1;tot++;if((k==='4')===pred)agree++}
console.log('drawn-kind check, primes 3–20000:',agree,'of',tot,'agree');
// all odd n (not just primes): share of 4-fold, 2-fold, line
const c={};for(let q=3;q<200001;q+=2){const k=E.analyse(E.fracSource(1,q)).kind;c[k]=(c[k]||0)+1}console.log('odd n < 200000:',JSON.stringify(c));

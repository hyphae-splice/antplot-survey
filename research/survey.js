// Writes the survey dataset: every odd n from 3 to 199,999 with its period, ones, net turn and kind,
// plus the share of primes giving 4-fold loops at checkpoints up to 10 million.
import fs from 'fs';
import {quickKind,orderOfTwoIsOdd,primesUpTo} from '../js/engine.js';
const dir=new URL('../data/',import.meta.url);fs.mkdirSync(dir,{recursive:true});
const name={'4':'4-fold','2':'2-fold',line:'frieze','1':'closed'},count={'4':0,'2':0,line:0,'1':0};
let csv='n,period,ones,net_turn_degrees,kind\n';
for(let n=3;n<200000;n+=2){const r=quickKind(n);count[r.kind]++;csv+=`${n},${r.P},${r.k},${r.h*90},${name[r.kind]}\n`}
fs.writeFileSync(new URL('kinds-odd-n-3-to-199999.csv',dir),csv);
console.log('odd n < 200,000:',count);
const ps=primesUpTo(1e7);let four=0,total=0,next=100;let out='primes_below,odd_primes,four_fold,share\n';
for(const p of ps){if(p===2)continue;total++;if(orderOfTwoIsOdd(p))four++;if(p>=next){out+=`${next},${total},${four},${(four/total).toFixed(6)}\n`;next*=10}}
out+=`10000000,${total},${four},${(four/total).toFixed(6)}\n`;
fs.writeFileSync(new URL('primes-four-fold-share.csv',dir),out);
console.log(out);

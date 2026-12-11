function bitFeat(per){
  const P=per.length,f=[Math.log2(P)];let ones=0;for(const b of per)ones+=b;f.push(ones/P);
  const tri=new Float64Array(8),quad=new Float64Array(16);
  for(let i=0;i<P;i++){const a=per[i],b=per[(i+1)%P],c=per[(i+2)%P],d=per[(i+3)%P];tri[a*4+b*2+c]++;quad[a*8+b*4+c*2+d]++}
  f.push(...Array.from(tri,v=>v/P),...Array.from(quad,v=>v/P));
  let runs=1,r1=0,r0=0,cur1=0,cur0=0;for(let i=0;i<P;i++){if(i&&per[i]!==per[i-1])runs++;if(per[i]){cur1++;cur0=0}else{cur0++;cur1=0}r1=Math.max(r1,cur1);r0=Math.max(r0,cur0)}
  f.push(runs/P,Math.log2(1+r1),Math.log2(1+r0));
  for(const lag of [1,2,3,4,8]){let s=0;for(let i=0;i<P;i++)s+=(per[i]*2-1)*(per[(i+lag)%P]*2-1);f.push(s/P)}
  let h=0,hx=0,hn=0;for(const b of per){h+=b?1:-1;if(h>hx)hx=h;if(h<hn)hn=h}f.push((hx-hn)/Math.sqrt(P),((h%4)+4)%4===1?1:0);
  return f;
}
module.exports={bitFeat};

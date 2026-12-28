// Antplot explorer: the page's interface. The engine (pure functions) lives in engine.js.
import {DX,DY,CAP,MAXSTEPS,odd,gcd,fracSource,analyse,advance,fresh,plan,paint,shape,FAM,FAMNOTE,familyPair,symCat,SYM,complexity,
  langtonBits,parseBits,dist2,rng,bitFeat,solveLin,stdz,ridgeFit,softmaxTrain,msd,
  mate,quickKind,orderOfTwoIsOdd,primesUpTo,HASSE,encodeState,decodeState,silhouetteGrid,maskSim,blur3,shapeScore,uniqRaw,kmeans,pca2} from './engine.js';
import {GLYPH,ATLAS,PICKS,GROUPS} from './content.js';
/* ================= engine ================= */
const $=id=>document.getElementById(id);
const fmt=n=>Math.round(n).toLocaleString('en-US');
const sleep=()=>new Promise(r=>setTimeout(r,0));


/* ================= palettes & colour ================= */
const PALS=[
 {k:'granite',name:'Granite',bg:'#2c5263',a:'#161616',b:'#f3f1ea',fab:'#3b6274',light:false},
 {k:'vellum',name:'Blackwork',bg:'#efe6d2',a:'#2a2420',b:null,fab:'#efe6d2',light:true},
 {k:'chalk',name:'Chalk',bg:'#1d2b31',a:null,b:'#eef0ea',fab:'#22333a',light:false},
 {k:'gilded',name:'Gilded',bg:'#1a1410',a:'#5b3b22',b:'#e2b65b',fab:'#2a1f17',light:false},
 {k:'assisi',name:'Assisi red',bg:'#ece3d0',a:'#1d1d1d',b:'#b23a2e',fab:'#ece3d0',light:true}];
const u32=h=>{if(!h)return 0;const v=parseInt(h.slice(1),16);return (0xFF<<24|(v&255)<<16|(v>>8&255)<<8|v>>16)>>>0};
const GRAN=[0,u32('#f3f1ea'),u32('#161616')];
function colorize(cells,W,H,pal){
  const img=new ImageData(W,H),o=new Uint32Array(img.data.buffer),lut=[0,u32(pal.b),u32(pal.a)];
  for(let i=0;i<cells.length;i++)o[i]=lut[cells[i]];return img;
}
function thumbCanvas(cells,W,H,size=144){
  const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');
  g.fillStyle='#2c5263';g.fillRect(0,0,size,size);
  const o=document.createElement('canvas');o.width=W;o.height=H;
  const img=new ImageData(W,H),u=new Uint32Array(img.data.buffer);for(let i=0;i<cells.length;i++)u[i]=GRAN[cells[i]];
  o.getContext('2d').putImageData(img,0,0);
  let k=Math.min((size-12)/W,(size-12)/H);if(k>1)k=Math.floor(k);g.imageSmoothingEnabled=k<1;
  g.drawImage(o,(size-W*k)/2,(size-H*k)/2,W*k,H*k);return c;
}
function cloneCanvas(c){const d=document.createElement('canvas');d.width=c.width;d.height=c.height;d.getContext('2d').drawImage(c,0,0);return d}

/* ================= big-number worker ================= */
const wsrc=`
function pi(N){const one=1n<<BigInt(N+40);const at=x=>{const X=BigInt(x),xx=X*X;let p=one/X,s=0n,k=1n,neg=false;while(p>0n){const t=p/k;s=neg?s-t:s+t;neg=!neg;p/=xx;k+=2n}return s};return ((16n*at(5)-4n*at(239))>>40n).toString(2).slice(0,N)}
function eu(N){const one=1n<<BigInt(N+40);let t=one,s=0n,k=1n;while(t>0n){s+=t;t/=k;k++}return (s>>40n).toString(2).slice(0,N)}
function fa(n){let f=1n;for(let i=2;i<=n;i++)f*=BigInt(i);return f.toString(2).replace(/0+$/,'')||'1'}
onmessage=e=>{const {k,n,id}=e.data;const s=k==='pi'?pi(n):k==='e'?eu(n):fa(n);const b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i)-48;postMessage({id,b},[b.buffer])}`;
let worker=null,wid=0;const wcb={};
function big(k,n){
  if(!worker){worker=new Worker(URL.createObjectURL(new Blob([wsrc],{type:'text/javascript'})));worker.onmessage=e=>{const f=wcb[e.data.id];delete wcb[e.data.id];f&&f(e.data.b)}}
  return new Promise(res=>{wcb[++wid]=res;worker.postMessage({k,n,id:wid})});
}

/* ================= stage ================= */
const cv=$('cv'),ctx=cv.getContext('2d'),stage=$('stage'),off=document.createElement('canvas'),octx=off.getContext('2d');
let curKey=null,cur=null,view={s:1,tx:0,ty:0},pal=PALS[0],vmode='px',d0=0,mode='recip',anim=null,store={},mainJob=0,curShape=null;
try{store=JSON.parse(localStorage.getItem('antplot2')||'{}')}catch(e){}
function save(){try{localStorage.setItem('antplot2',JSON.stringify({d0,pal:pal.k,vmode,relief:$('relief').checked}))}catch(e){}}
function size(){const r=stage.getBoundingClientRect(),k=devicePixelRatio||1;cv.width=Math.round(r.width*k);cv.height=Math.round(r.height*k);draw()}
function fit(){if(!cur)return;const r=stage.getBoundingClientRect();if(vmode==='weave'){if(!wv.st)buildWeave();let s=Math.min(r.width,r.height)/(Math.max(wv.SW,wv.SH)*2.2);if(s>1)s=Math.floor(s);view={s,tx:r.width/2-wv.SW*s/2,ty:r.height/2-wv.SH*s/2};return draw()}let s=Math.min(r.width/cur.W,(r.height-80)/cur.H)*.94;const k=devicePixelRatio||1;if(s>1)s=Math.floor(s*k)/k;view={s,tx:(r.width-cur.W*s)/2,ty:(r.height-cur.H*s)/2+26};draw()}
function stageBg(){return vmode==='chart'?'#fbfaf6':vmode==='weave'?pal.fab:pal.bg}
function recolor(){if(!cur)return;octx.putImageData(colorize(cur.cells,cur.W,cur.H,pal),0,0);wv.st=null}
function draw(){const k=devicePixelRatio||1;stage.classList.toggle('light',vmode==='chart'||pal.light);paintScene(ctx,k,cv.width/k,cv.height/k,view,true)}
function paintScene(g,k,r,hgt,V,live){
  g.setTransform(1,0,0,1,0,0);g.fillStyle=stageBg();g.fillRect(0,0,r*k,hgt*k);
  if(!cur)return;g.setTransform(k,0,0,k,0,0);
  const s=V.s;
  if(vmode==='weave')return drawWeave(g,r,hgt,V);
  if(vmode==='px'||s<4){
    g.imageSmoothingEnabled=s<1;
    if($('relief').checked&&vmode==='px'){g.shadowColor='rgba(0,0,0,.55)';g.shadowOffsetX=Math.max(1,s*.35);g.shadowOffsetY=Math.max(1,s*.35);g.shadowBlur=Math.max(2,s*.6)}
    g.drawImage(off,V.tx,V.ty,cur.W*s,cur.H*s);g.shadowColor='transparent';
    if(vmode!=='px'&&live)drawNote('Zoom in to see the chart');
    return;
  }
  const x0=Math.max(0,Math.floor(-V.tx/s)),y0=Math.max(0,Math.floor(-V.ty/s));
  const x1=Math.min(cur.W,Math.ceil((r-V.tx)/s)),y1=Math.min(cur.H,Math.ceil((hgt-V.ty)/s));
  const c=cur.cells,W=cur.W;
  {
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const v=c[y*W+x];if(!v)continue;const px=V.tx+x*s,py=V.ty+y*s;
      if(v===2){g.fillStyle='#2b2b2b';g.fillRect(px,py,s,s)}
      else{g.fillStyle='#e9e5da';g.fillRect(px,py,s,s);g.fillStyle='#8a8170';g.beginPath();g.arc(px+s/2,py+s/2,Math.max(1,s*.13),0,7);g.fill()}}
    for(let pass=0;pass<2;pass++){g.strokeStyle=pass?'#6c6c6c':'#cfcabd';g.lineWidth=pass?1.4:.6;g.beginPath();
      for(let x=x0;x<=x1;x++){if((x%10===0)!==!!pass)continue;const X=Math.round(V.tx+x*s)+.5;g.moveTo(X,V.ty+y0*s);g.lineTo(X,V.ty+y1*s)}
      for(let y=y0;y<=y1;y++){if((y%10===0)!==!!pass)continue;const Y=Math.round(V.ty+y*s)+.5;g.moveTo(V.tx+x0*s,Y);g.lineTo(V.tx+x1*s,Y)}
      g.stroke()}
    if(s>=9){g.fillStyle='#5b5b5b';g.font='11px Inter,sans-serif';g.textAlign='center';
      for(let x=Math.ceil(x0/10)*10;x<=x1;x+=10)g.fillText(x,V.tx+x*s,Math.max(14,V.ty-6));
      g.textAlign='right';for(let y=Math.ceil(y0/10)*10;y<=y1;y+=10)g.fillText(y,Math.max(30,V.tx-6),V.ty+y*s+4)}
  }
}
/* weave: the plate as a repeating textile */
const wv={type:'straight',gap:4,st:null,SW:0,SH:0,can:document.createElement('canvas')};
function buildWeave(){
  if(!cur)return;const {W,H,cells}=cur,g=wv.gap;
  let TW=W+g,TH=H+g;if(wv.type==='rotate'){TW=TH=Math.max(TW,TH)}
  const base=new Uint8Array(TW*TH),ox=Math.floor((TW-W)/2),oy=Math.floor((TH-H)/2);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)base[(y+oy)*TW+x+ox]=cells[y*W+x];
  const get=(x,y)=>base[y*TW+x];let SW=TW,SH=TH,f;
  if(wv.type==='straight')f=(x,y)=>get(x,y);
  else if(wv.type==='halfdrop'){SW=2*TW;f=(x,y)=>x<TW?get(x,y):get(x-TW,(y+(TH>>1))%TH)}
  else if(wv.type==='brick'){SH=2*TH;f=(x,y)=>y<TH?get(x,y):get((x+(TW>>1))%TW,y-TH)}
  else if(wv.type==='mirror'){SW=2*TW;SH=2*TH;f=(x,y)=>get(x<TW?x:2*TW-1-x,y<TH?y:2*TH-1-y)}
  else{SW=SH=2*TW;const T=TW;f=(x,y)=>{const qx=x<T?0:1,qy=y<T?0:1,u=x%T,v=y%T;
    if(!qx&&!qy)return get(u,v);if(qx&&!qy)return get(v,T-1-u);if(qx&&qy)return get(T-1-u,T-1-v);return get(T-1-v,u)}}
  const st=new Uint8Array(SW*SH);for(let y=0;y<SH;y++)for(let x=0;x<SW;x++)st[y*SW+x]=f(x,y);
  Object.assign(wv,{st,SW,SH});wv.can.width=SW;wv.can.height=SH;
  const img=new ImageData(SW,SH),o=new Uint32Array(img.data.buffer),lut=[u32(pal.fab),u32(pal.b||pal.fab),u32(pal.a||pal.fab)];
  for(let i=0;i<st.length;i++)o[i]=lut[st[i]];wv.can.getContext('2d').putImageData(img,0,0);
}
function drawWeave(g,r,hgt,V){
  if(!wv.st)buildWeave();const s=V.s,{SW,SH,st}=wv;
  if(s<5||!$('wtex').checked){g.imageSmoothingEnabled=s<1;const pt=g.createPattern(wv.can,'repeat');pt.setTransform(new DOMMatrix().translate(V.tx,V.ty).scale(s));g.fillStyle=pt;g.fillRect(0,0,r,hgt);return}
  const cols=[pal.fab,pal.b||pal.fab,pal.a||pal.fab];
  const x0=Math.floor(-V.tx/s),y0=Math.floor(-V.ty/s),x1=Math.ceil((r-V.tx)/s),y1=Math.ceil((hgt-V.ty)/s);
  for(let v=0;v<3;v++){g.fillStyle=cols[v];
    for(let y=y0;y<y1;y++){const row=((y%SH)+SH)%SH*SW;for(let x=x0;x<x1;x++)if(st[row+((x%SW)+SW)%SW]===v)g.fillRect(V.tx+x*s,V.ty+y*s,s+.5,s+.5)}}
  const e=s*.16;g.fillStyle='rgba(0,0,0,.28)';
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const px=V.tx+x*s,py=V.ty+y*s;if((x+y)&1){g.fillRect(px,py,e,s);g.fillRect(px+s-e,py,e,s)}else{g.fillRect(px,py,s,e);g.fillRect(px,py+s-e,s,e)}}
  g.fillStyle='rgba(255,255,255,.16)';
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const px=V.tx+x*s,py=V.ty+y*s;if((x+y)&1)g.fillRect(px+s*.42,py+e,s*.16,s-2*e);else g.fillRect(px+e,py+s*.42,s-2*e,s*.16)}
}
function drawNote(t){ctx.font='13px Inter,sans-serif';ctx.fillStyle=pal.light||vmode==='chart'?'#17252c':'#eef0ea';ctx.textAlign='right';ctx.fillText(t,cv.width/(devicePixelRatio||1)-14,26)}
const ro=new ResizeObserver(()=>{size();fit()});ro.observe(stage);
function msg(t){$('msg').hidden=!t;$('msg').textContent=t||''}

let curMeta=null,curLabel=null;
function fillDl(el,rows){el.innerHTML='';for(const [k,v] of rows){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v;el.append(dt,dd)}}
const oneOver=key=>+(/^1\/(\d+)$/.exec(key||'')||[])[1]||0;   // '1/n' → n
// how sure the shape name is, in a few words
const howNamed=(an,alt,how)=>an.kind!=='4'?'':how==='eye'?'Named by eye':alt?'Close call: could also be '+FAM[alt].toLowerCase():how==='dino'?'Named by DINOv3, an image model':how==='rules'?'Unlike the labelled plates, so named by rule':'';
const rarer=r=>'rarer than '+Math.min(99,r.uniqP)+'% of this scan';
function show(src,label,meta){
  stopAnim();curKey=meta&&meta.key||null;shareSrc=meta&&meta.share||null;$('linkout').hidden=true;curMeta=meta||null;curLabel=label instanceof Node?label.cloneNode(true):label;
  const p=plan(src,d0);
  if(p.W*p.H>36e6){msg('Too large to draw ('+fmt(p.W)+' × '+fmt(p.H)+')');return}
  p.cells=paint(p);cur=p;off.width=p.W;off.height=p.H;recolor();
  $('tag').innerHTML='';$('tag').append(label);
  msg(src.trunc?'Period longer than '+fmt(CAP)+' bits: showing a prefix only':'');
  const an=p.an;curShape=null;let fam=an.kind==='finite'?'scatter':null,alt=null,how=null;
  if(an.kind!=='finite'&&p.W*p.H<6e6){
    const mp=an.kind==='line'?plan(src,d0,2):p,mc=an.kind==='line'?paint(mp):p.cells;
    curShape=shape(mp,mc);[fam,alt,how]=familyPair(an,curShape,oneOver(curKey));
  }
  $('kind').textContent=FAM[fam]||'–';$('kalt').textContent=howNamed(an,alt,how);
  cv.setAttribute('aria-label','Antplot of '+$('tag').textContent+(fam?', '+(FAM[fam]||'').toLowerCase():'')+', '+p.W+' by '+p.H+' squares');$('ksub').textContent=FAMNOTE[fam]||'';$('ktip').hidden=!FAMNOTE[fam];
  // the short list, then everything else under "More measurements"
  const rows=[],more=[];
  if(an.P)rows.push(['Symmetry',curShape?SYM[symCat(an,curShape)]:'—']);
  rows.push(['Size',fmt(p.W)+' × '+fmt(p.H)+' squares']);
  if(an.P){rows.push(['Repeat',fmt(an.P)+' bits']);
    more.push(['Turn per repeat',['0°','90° right','180°','90° left'][an.h]+(an.kind==='line'?', drift '+an.dx+', '+an.dy:'')]);
    if(curShape){more.push(['Twist',curShape.twist.toFixed(2)+(curShape.twist>0.22?' (twisted)':curShape.twist<0.15?' (mirror-true)':'')],['Complexity',complexity(an,curShape).toFixed(1)]);
      const rec=meta&&meta.key&&catIndex.get(meta.key);if(rec&&rec.uniqP!=null)more.push(['Uniqueness',rarer(rec)]);
      if(model&&src.per&&an.kind!=='line'&&src.per.length<200000)more.push(['Width guessed from bits','≈ '+Math.round(model.width(src.per))+' (actual '+Math.max(p.W,p.H)+')'])}}
  else if(src.pre.length)rows.push(['Length',fmt(src.pre.length)+' bits']);
  fillDl($('info'),rows);fillDl($('info2'),more);$('measbox').hidden=!more.length;
  const bb=src.per||src.pre;let s='';for(let i=0;i<Math.min(bb.length,200);i++)s+=bb[i];
  $('bits').textContent=(src.per?(src.pre.length?'…then repeating: ':'repeating: '):'')+s+(bb.length>200?'…':'');
  fit();updateHash();
}
/* pan, zoom, pinch */
const ptrs=new Map();let drag=null,pinch=null;
stage.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;stage.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(ptrs.size===1)drag={x:e.clientX,y:e.clientY,tx:view.tx,ty:view.ty};
  if(ptrs.size===2){const [a,b]=[...ptrs.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),s:view.s};drag=null}
  stage.style.cursor='grabbing'});
stage.addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId))return;ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pinch&&ptrs.size===2){const [a,b]=[...ptrs.values()],r=stage.getBoundingClientRect();zoomAt(pinch.s*Math.hypot(a.x-b.x,a.y-b.y)/pinch.d/view.s,(a.x+b.x)/2-r.left,(a.y+b.y)/2-r.top)}
  else if(drag){view.tx=drag.tx+e.clientX-drag.x;view.ty=drag.ty+e.clientY-drag.y;draw()}});
const up=e=>{ptrs.delete(e.pointerId);if(ptrs.size<2)pinch=null;if(!ptrs.size){drag=null;stage.style.cursor=''}};
stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',up);
function zoomAt(f,cx,cy){const s=Math.max(.02,Math.min(80,view.s*f));f=s/view.s;view.tx=cx-(cx-view.tx)*f;view.ty=cy-(cy-view.ty)*f;view.s=s;draw()}
stage.addEventListener('wheel',e=>{e.preventDefault();const r=stage.getBoundingClientRect();zoomAt(e.deltaY<0?1.15:1/1.15,e.clientX-r.left,e.clientY-r.top)},{passive:false});
stage.addEventListener('dblclick',fit);
const mid=()=>{const r=stage.getBoundingClientRect();return [r.width/2,r.height/2]};
$('zin').onclick=()=>zoomAt(1.4,...mid());$('zout').onclick=()=>zoomAt(1/1.4,...mid());$('zfit').onclick=fit;

/* trace: progress follows the clock, so every plate takes about the same time whatever its length */
function endAnim(){const a=anim;anim=null;$('trace').textContent='▶ Trace the ant';$('skip').hidden=true;if(a&&a.done)a.done()}
function stopAnim(){if(!anim)return;cancelAnimationFrame(anim.raf);if(cur){cur.cells=paint(cur);recolor();draw()}endAnim()}
function traceAnt(ms,done){
  if(!cur)return done&&done();stopAnim();
  const st=fresh(cur.d0);cur.cells.fill(0);$('trace').textContent='■ Stop';$('skip').hidden=false;anim={done};const t0=performance.now();
  const tick=()=>{const u=Math.min(1,(performance.now()-t0)/ms),want=Math.ceil(cur.steps*u*u*(3-2*u));
    if(want>st.i){advance(cur.src,st,want-st.i,cur.cells,cur.W,cur.ox,cur.oy);recolor();draw()}
    if(st.i<cur.steps)anim.raf=requestAnimationFrame(tick);else endAnim()};
  recolor();draw();anim.raf=requestAnimationFrame(tick);
}
$('trace').onclick=()=>{if(anim)stopAnim();else if(cur)traceAnt(+$('speed').value)};
$('skip').onclick=stopAnim;
$('copyimg').onclick=async()=>{
  stopAnim();try{const blob=await new Promise(r=>cv.toBlob(r,'image/png'));await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);msg('Image copied');setTimeout(()=>msg(''),1500)}
  catch(e){msg('Copying images is not allowed here; take a screenshot instead');setTimeout(()=>msg(''),2500)}
};

/* ================= sources & controls ================= */
let shareSrc=null;
const shareState=()=>shareSrc?encodeState({src:shareSrc,view:vmode,pal:pal.k,d:d0,rep:wv.type,gap:wv.gap,tex:$('wtex').checked}):'';
function updateHash(){try{const h=shareState();history.replaceState(null,'',h?'#'+h:location.pathname+location.search)}catch(e){}}
const PUBLIC='https://hyphae-splice.github.io/antplot-survey/';
const shareBase=()=>/(^|\.)github\.io$|^localhost$|^127\.0\.0\.1$/.test(location.hostname)?location.origin+location.pathname:PUBLIC;
async function copyLink(state){
  if(!state){msg('This plate has no repeat to put in a link: Langton’s ant, factorials, π, e and random bits are not shareable');setTimeout(()=>msg(''),3000);return}
  const url=shareBase()+'#'+state;
  try{await navigator.clipboard.writeText(url);msg('Link copied');setTimeout(()=>msg(''),1800)}
  catch(e){const o=$('linkout');o.value=url;o.hidden=false;o.focus();o.select();msg('Copy the link from the box under Save or share')}
}
$('copylink').onclick=()=>copyLink(shareState());
function recip(n){if(mode!=='recip')setMode('recip',false);n=Math.max(1,Math.floor(+n)||1);$('n').value=n;const m=odd(n);
  const lab=document.createDocumentFragment();lab.append('1/'+n);if(m!==n){const sm=document.createElement('small');sm.textContent='same plate as 1/'+m;lab.append(sm)}
  show(fracSource(1,n),lab,{key:'1/'+m,share:{n}})}
function stepOdd(dir){if(playing)flip();else ++mainJob;let n=odd(+$('n').value||1)+2*dir;if(n<1)n=1;recip(n)}
const SEEK=[['4','Any 4-fold loop'],['2','Any 2-fold loop'],['line','Frieze (line)'],...['cross','ringcross','pinwheel','ring','wheel','star','disc'].map(f=>['f:'+f,FAM[f]])];
$('seekf').innerHTML=SEEK.map(([v,t])=>`<option value="${v}">${t}</option>`).join('');
function matches(n,want){
  const src=fracSource(1,n),an=analyse(src);
  if(!want.startsWith('f:'))return an.kind===want;
  if(an.kind!=='4'&&an.kind!=='2')return false;
  const p=plan(src,0);if(p.W*p.H>4e6)return false;return familyPair(an,shape(p,paint(p)),odd(n))[0]===want.slice(2);
}
async function seek(){
  const id=++mainJob,want=$('seekf').value;let n=odd(+$('n').value||1)+2,tried=0;
  while(id===mainJob){const t0=performance.now();
    while(performance.now()-t0<40){if(matches(n,want)){if(id===mainJob)recip(n);return}n+=2;tried++}
    msg('Searching… n = '+fmt(n));if(tried>40000){msg('Nothing within 40,000 numbers; try again to keep going');$('n').value=n;return}await sleep()}
}
async function surprise(){
  const id=++mainJob;
  for(let t=0;t<3000&&id===mainJob;t++){const n=2*Math.floor(Math.random()*60000)+1001;
    const an=analyse(fracSource(1,n));if(an.kind==='4'&&an.P>400){recip(n);return}if(t%50===49)await sleep()}
}
async function run(){
  stopAnim();const id=++mainJob;
  if(mode==='recip')recip($('n').value);
  else if(mode==='frac'){const p=Math.floor(+$('fp').value),q=Math.floor(+$('fq').value);if(!(p>0&&q>0&&p<2**45&&q<2**45))return msg('p and q must be positive whole numbers below 2⁴⁵');let pp=odd(p),qq=odd(q);const gg=gcd(pp,qq);pp/=gg;qq/=gg;show(fracSource(p,q),p+'/'+q,{key:pp+'/'+qq,share:{p,q}})}
  else if(mode==='langton'){show({pre:langtonBits(+$('lsteps').value),per:null},'Langton’s ant')}
  else if(mode==='fact'){const n=Math.min(20000,Math.max(1,Math.floor(+$('fn').value)||1));$('fn').value=n;msg('Computing '+n+'! …');const b=await big('f',n);if(id===mainJob)show({pre:b,per:null},n+'!')}
  else if(mode==='const'){const k=$('cname').value,N=+$('cbits').value;msg('Computing '+fmt(N)+' bits …');const b=await big(k,N);if(id===mainJob)show({pre:b,per:null},k==='pi'?'π':'e')}
  else if(mode==='rand'){const L=+$('rlen').value,b=new Uint8Array(L);crypto.getRandomValues(b);for(let i=0;i<L;i++)b[i]&=1;show({pre:b,per:null},'Random')}
  else if(mode==='custom'){const b=parseBits($('ctext').value,$('cfmt').value);if(!b.length)return msg('Enter some binary or hex digits');show($('crep').checked?{pre:new Uint8Array(0),per:b}:{pre:b,per:null},'Your bits',$('crep').checked&&b.length<=30001?{share:{bits:b}}:null)}
}
function press(group,el){for(const x of group.children)x.setAttribute('aria-pressed',x===el)}
function setMode(m,go=true){mode=m;press($('tabs'),[...$('tabs').children].find(b=>b.dataset.m===m));for(const s of document.querySelectorAll('.mode'))s.hidden=s.dataset.m!==m;if(go)run()}
$('tabs').onclick=e=>{const b=e.target.closest('button');if(b)setMode(b.dataset.m)};
$('dirs').onclick=e=>{const b=e.target.closest('button');if(!b)return;d0=+b.dataset.d;press($('dirs'),b);save();stopAnim();if(cur)reshow(false);updateHash()};
function reshow(keepView){if(!cur||anim)return;const v={...view};show(cur.src,typeof curLabel==='string'?curLabel:curLabel.cloneNode(true),curMeta);if(keepView){view=v;draw()}}
$('pals').innerHTML=PALS.map(p=>`<button data-p="${p.k}">${p.name}</button>`).join('');
function setPal(k){pal=PALS.find(p=>p.k===k)||PALS[0];queueMicrotask(updateHash);press($('pals'),[...$('pals').children].find(b=>b.dataset.p===pal.k));recolor();draw();save()}
function setView(v){const was=vmode;vmode=v;queueMicrotask(updateHash);press($('views'),[...$('views').children].find(b=>b.dataset.v===v));$('wopts').hidden=v!=='weave';if(v==='weave'||was==='weave'){wv.st=null;fit()}else if(v!=='px'&&cur&&view.s<6){const [cx,cy]=mid();zoomAt(Math.max(1,10/view.s),cx,cy)}else draw();save()}
$('pals').onclick=e=>{const b=e.target.closest('button');if(b)setPal(b.dataset.p)};
$('views').onclick=e=>{const b=e.target.closest('button');if(b)setView(b.dataset.v)};
$('relief').onchange=()=>{draw();save()};
$('nprev').onclick=()=>stepOdd(-1);$('nnext').onclick=()=>stepOdd(1);$('n').onchange=()=>recip($('n').value);
$('seek').onclick=seek;$('surprise').onclick=surprise;
$('fgo').onclick=run;$('cgo').onclick=run;$('rgo').onclick=run;
$('fprev').onclick=()=>{$('fn').value=Math.max(1,+$('fn').value-1);run()};$('fnext').onclick=()=>{$('fn').value=+$('fn').value+1;run()};$('fn').onchange=run;
for(const [id,out] of [['lsteps','lsv'],['cbits','cbv'],['rlen','rlv']]){$(id).oninput=()=>$(out).textContent=fmt(+$(id).value);$(id).onchange=run}
$('cname').onchange=run;
addEventListener('keydown',e=>{
  if(e.target.matches('input,textarea,select'))return;const k=e.key;
  if(mode==='recip'&&(k==='ArrowRight'||k==='ArrowLeft')){e.preventDefault();if(e.shiftKey&&k==='ArrowRight')seek();else stepOdd(k==='ArrowRight'?1:-1)}
  if(mode==='fact'&&(k==='ArrowRight'||k==='ArrowLeft')){e.preventDefault();(k==='ArrowRight'?$('fnext'):$('fprev')).click()}
});
const toPlate=()=>$('stage-sec').scrollIntoView({behavior:'smooth',block:'start'});
function open(n){if(mode!=='recip')setMode('recip',false);recip(n);toPlate()}
function openFrac(p,q){if(p===1)return open(q);setMode('frac',false);$('fp').value=p;$('fq').value=q;run();toPlate()}

/* ================= thumbnails (lazy queue) ================= */
const queue=[];
function plate(n,label,note,cls='th',px=144){
  const b=document.createElement('button');b.className=cls;b.title='Open 1/'+n;
  const c=document.createElement('canvas');c.width=c.height=px;const g=c.getContext('2d');g.fillStyle='#2c5263';g.fillRect(0,0,px,px);b.append(c);
  const s=document.createElement('span');s.textContent=label||'1/'+n;b.append(s);
  if(note){const em=document.createElement('em');em.textContent=note;b.append(em)}
  b.onclick=()=>open(n);
  queue.push(()=>{const p=plan(fracSource(1,n),0);if(p.W*p.H<20e6)g.drawImage(thumbCanvas(paint(p),p.W,p.H,px),0,0)});
  return b;
}
function pump(){const f=queue.shift();if(!f)return;f();setTimeout(pump,0)}

/* ================= classification grid ================= */
let cat=[],catIndex=new Map(),gpos=null,gjob=0,sel={r:null,c:null},sortKey='uniq',ZS=null,CL=[],model=null;
const CLCOL=['#cfdc6e','#e07a5f','#7fb7be','#f2cc8f','#b39ddb','#81b29a','#f28482','#9ad1d4','#d4a373','#a3b18a','#e5989b','#8ecae6'];
const AX={
  shape:{name:'Shape',cats:r=>r.fam,order:['cross','ringcross','pinwheel','ring','wheel','star','disc','knot','frieze','seed'],label:k=>FAM[k]},
  sym:{name:'Symmetry',cats:r=>r.sym,order:['mirror','four','twist','two','band'],label:k=>SYM[k]},
  cx:{name:'Complexity',q:'cxQ',label:k=>['Plain','Simple','Moderate','Intricate','Ornate'][k]},
  size:{name:'Size',q:'sizeQ',label:k=>['Tiny','Small','Medium','Large','Huge'][k]},
  uniq:{name:'Uniqueness',q:'uniqQ',label:k=>['Common','Familiar','Distinct','Rare','Singular'][k]},
  clu:{name:'Cluster (learned)',cats:r=>r.clu,get order(){return CL.map((c,i)=>i)},label:k=>CL[k]?CL[k].name:'—'}};
function fillAxes(){for(const id of ['gy','gx']){const v=$(id).value;$(id).innerHTML=Object.entries(AX).filter(([k])=>k!=='clu'||CL.length).map(([k,a])=>`<option value="${k}">${a.name}</option>`).join('');$(id).value=v&&(v!=='clu'||CL.length)?v:(id==='gy'?'shape':'cx')}}
fillAxes();$('gy').value='shape';$('gx').value='cx';
const keyOf=(ax,r)=>AX[ax].q?r[AX[ax].q]:AX[ax].cats(r);
const keysOf=ax=>AX[ax].q?[0,1,2,3,4]:AX[ax].order;
const fracLabel=(p,q)=>p+'/'+q;
function record(p,q){
  const src=fracSource(p,q),an=analyse(src,2);
  if(an.kind==='finite')return null;
  const pl=plan(src,0,2);if(pl.W*pl.H>8e6)return null;
  const cells=paint(pl),s=shape(pl,cells),[fam,alt,how]=familyPair(an,s,p===1?q:0);
  return {p,q,key:fracLabel(p,q),src,an,s,fam,alt,how,sym:symCat(an,s),size:Math.max(pl.W,pl.H),cx:complexity(an,s),thumb:thumbCanvas(cells,pl.W,pl.H,96)};
}
function quint(key,qkey){const v=cat.map(r=>r[key]).sort((a,b)=>a-b);const cut=[.2,.4,.6,.8].map(f=>v[Math.floor(f*(v.length-1))]);for(const r of cat){let q=0;while(q<4&&r[key]>cut[q])q++;r[qkey]=q}}
const zOf=d=>d.map((v,i)=>(v-ZS.mu[i])/(ZS.sd[i]||1));
/* the all-pairs work (uniqueness, k-means, map axes) runs in js/grid-worker.js; if a worker can't start, it runs here instead */
let gw=null,gwSeq=0;const gwWait=new Map();
function gwInline(m){if(m.type==='uniq')return {u:uniqRaw(m.Z,m.n,m.D)};return {as:kmeans(m.Z,m.n,m.D,m.K,m.seed),xy:pca2(m.Z,m.n,m.D)}}
function gridCalc(m){
  if(gw===null){try{gw=new Worker(new URL('./grid-worker.js',import.meta.url),{type:'module'});
      gw.onmessage=e=>{const w=gwWait.get(e.data.id);if(!w)return;gwWait.delete(e.data.id);e.data.error?w.rej(new Error(e.data.error)):w.res(e.data)};
      gw.onerror=e=>{e.preventDefault&&e.preventDefault();const waiting=[...gwWait.values()];gwWait.clear();gw.terminate();gw=false;for(const w of waiting)w.res(gwInline(w.m))}}
    catch(e){gw=false}}
  if(!gw)return Promise.resolve(gwInline(m));
  return new Promise((res,rej)=>{const id=++gwSeq;gwWait.set(id,{res,rej,m});gw.postMessage({...m,id})})}
const flatZ=()=>{const D=cat[0].z.length,Z=new Float64Array(cat.length*D);cat.forEach((r,i)=>Z.set(r.z,i*D));return {Z,n:cat.length,D}};
async function scoreUniq(){
  const D=cat[0].s.desc.length,mu=new Float64Array(D),sd=new Float64Array(D);
  for(const r of cat)r.s.desc.forEach((v,i)=>mu[i]+=v/cat.length);
  for(const r of cat)r.s.desc.forEach((v,i)=>sd[i]+=(v-mu[i])**2/cat.length);
  ZS={mu,sd:sd.map(Math.sqrt)};for(const r of cat)r.z=zOf(r.s.desc);
  const list=cat,{u}=await gridCalc({type:'uniq',...flatZ()});if(list!==cat)return false;
  cat.forEach((r,i)=>r.uraw=u[i]);
  const sorted=cat.map(r=>r.uraw).sort((a,b)=>a-b);
  for(const r of cat){let lo=0,hi=sorted.length;while(lo<hi){const m=(lo+hi)>>1;if(sorted[m]<r.uraw)lo=m+1;else hi=m}r.uniqP=Math.round(100*lo/Math.max(1,sorted.length-1))}
  quint('uraw','uniqQ');return true
}
function gridSrcUI(){const v=$('gsrc').value;$('gpl').hidden=v!=='p';$('gstartl').textContent=v==='k'?'Denominator n':'Start at n'}
$('gsrc').onchange=gridSrcUI;
async function build(fresh){
  const id=++gjob,mode=$('gsrc').value;
  if(fresh||!gpos){cat=[];catIndex=new Map();sel={r:null,c:null};CL=[];fillAxes();
    const st=Math.max(3,Math.floor(+$('gstart').value)||1001);
    gpos={mode,p:mode==='p'?Math.max(2,Math.floor(+$('gp').value)||3):1,q:mode==='k'?odd(st):odd(st),k:1,seen:new Set(),from:null}}
  $('gprog').parentElement.classList.remove('done');const N=+$('gcount').value,keep=$('gkind').value,loops=keep!=='all';let done=0,dupes=0;
  const next=()=>{if(gpos.mode==='k'){if(gpos.k>=gpos.q)return null;const k=gpos.k;gpos.k+=2;return gcd(k,gpos.q)===1?[k,gpos.q]:false}
    const q=gpos.q;gpos.q+=2;if(gpos.mode==='p'&&(q<=gpos.p||gcd(gpos.p,q)>1))return false;return [gpos.p,q]};
  while(done<N&&id===gjob){const t0=performance.now();
    while(done<N&&performance.now()-t0<30){const f=next();if(f===null){done=N;break}done++;if(!f)continue;
      if(gpos.from===null)gpos.from=fracLabel(...f);gpos.to=fracLabel(...f);
      if(loops){const k=analyse(fracSource(...f)).kind;if(k!=='4'&&!(keep==='loops'&&k==='2'))continue}
      const r=record(...f);if(!r||(loops&&r.fam==='seed'))continue;
      const sig=r.s.desc.map(v=>v.toFixed(3)).join();if(gpos.seen.has(sig)){dupes++;continue}gpos.seen.add(sig);
      cat.push(r);catIndex.set(r.key,r)}
    $('gprog').style.width=(100*done/N)+'%';$('gstat').textContent='Scanning '+(gpos.to||'')+' … '+fmt(cat.length)+' plates kept';
    await sleep()}
  if(id!==gjob)return;$('gprog').parentElement.classList.add('done');
  if(!cat.length){$('gstat').textContent=keep==='4'?'No 4-fold loops in that run. Try “All loops” under Scan options.':'No plates found in that run.';drawGrid();drawTable();return}
  quint('cx','cxQ');quint('size','sizeQ');
  $('gstat').textContent='Comparing '+fmt(cat.length)+' plates…';
  if(!await scoreUniq()||id!==gjob)return;
  $('gstat').textContent=fmt(cat.length)+' plates, '+gpos.from+' to '+gpos.to+(keep==='4'?' (4-fold loops, tiny ones dropped)':loops?' (loops only, tiny ones dropped)':'')+(dupes?', '+dupes+' repeats of an identical plate skipped':'')+'.';
  trainModel();await cluster();if(id===gjob){drawGrid();drawTable()}
}
function tapRec(r,weave=$('gtap').value==='weave'){openFrac(r.p,r.q);if(weave)setView('weave')}
function drawGrid(){
  const ya=$('gy').value,xa=$('gx').value,yk=keysOf(ya),xk=keysOf(xa),mx=$('mx');
  const buckets=new Map();for(const r of cat){const k=keyOf(ya,r)+'|'+keyOf(xa,r);(buckets.get(k)||buckets.set(k,[]).get(k)).push(r)}
  const rowsUsed=yk.filter(y=>cat.some(r=>keyOf(ya,r)===y)),colsUsed=xk.filter(x=>cat.some(r=>keyOf(xa,r)===x));
  mx.style.gridTemplateColumns=`150px repeat(${colsUsed.length},minmax(110px,1fr))`;mx.innerHTML='';
  const max=Math.max(1,...[...buckets.values()].map(v=>v.length));
  const corner=document.createElement('div');corner.className='h';corner.textContent=AX[ya].name+' ↓ · '+AX[xa].name+' →';mx.append(corner);
  for(const x of colsUsed){const b=document.createElement('button');b.className='h';b.innerHTML='<b></b>';b.firstChild.textContent=AX[xa].label(x);b.append(cat.filter(r=>keyOf(xa,r)===x).length+' plates');
    b.setAttribute('aria-pressed',sel.r===null&&sel.c===x);b.onclick=()=>{sel={r:null,c:x};drawGrid();drawTable()};mx.append(b)}
  for(const y of rowsUsed){
    const h=document.createElement('button');h.className='rh';h.innerHTML='<b></b>';h.firstChild.textContent=AX[ya].label(y);h.append(cat.filter(r=>keyOf(ya,r)===y).length+' plates');
    h.setAttribute('aria-pressed',sel.r===y&&sel.c===null);h.onclick=()=>{sel={r:y,c:null};drawGrid();drawTable()};mx.append(h);
    for(const x of colsUsed){const list=(buckets.get(y+'|'+x)||[]).slice().sort((a,b)=>b.uraw-a.uraw);
      const c=document.createElement('button');c.className='cell heat'+Math.min(4,Math.ceil(4*list.length/max))+(list.length?'':' e');
      c.setAttribute('aria-label',AX[ya].label(y)+', '+AX[xa].label(x)+': '+list.length+' plates');
      c.setAttribute('aria-pressed',sel.r===y&&sel.c===x);c.dataset.col=AX[xa].label(x);
      for(const r of list.slice(0,4)){const t=cloneCanvas(r.thumb);t._r=r;t.title=r.key;c.append(t)}
      if(list.length){const t=document.createElement('span');t.className='ct';t.textContent=list.length;c.append(t)}
      c.onclick=e=>{if($('gtap').value==='weave'&&e.target._r)return tapRec(e.target._r);sel={r:y,c:x};drawGrid();drawTable()};mx.append(c)}
  }
}
const FIRST=24;let tabRows=FIRST,shownKey=null;
function drawTable(keep){if(!keep){tabRows=FIRST;shownKey=null}
  const ya=$('gy').value,xa=$('gx').value;
  const list=cat.filter(r=>(sel.r===null||keyOf(ya,r)===sel.r)&&(sel.c===null||keyOf(xa,r)===sel.c));
  const symRank={mirror:0,four:1,twist:2,two:3,band:4};
  const by={uniq:(a,b)=>b.uraw-a.uraw,cx:(a,b)=>b.cx-a.cx,size:(a,b)=>b.size-a.size,sym:(a,b)=>symRank[a.sym]-symRank[b.sym]||a.s.twist-b.s.twist,n:(a,b)=>a.q-b.q||a.p-b.p}[sortKey];
  list.sort(by);
  const parts=[];if(sel.r!==null)parts.push(AX[ya].label(sel.r));if(sel.c!==null)parts.push(AX[xa].label(sel.c));
  $('selt').textContent=(parts.length?parts.join(' · '):'All plates')+' — '+list.length;
  const box=$('gtab');box.innerHTML='';
  for(const r of list.slice(0,tabRows)){
    const b=document.createElement('button');b.className='pt';b.append(cloneCanvas(r.thumb),r.key);b.setAttribute('aria-label',r.key+', '+FAM[r.fam]);b.setAttribute('aria-expanded',false);
    b.onclick=()=>{if($('gtap').value==='weave')return tapRec(r);const was=shownKey===r.key;closeDetail();if(!was){shownKey=r.key;b.setAttribute('aria-expanded',true);b.after(detail(r))}};
    box.append(b)}
  const note=$('gtabnote');note.textContent='';
  if(list.length>tabRows){note.append('Showing '+tabRows+' of '+list.length+'. ');const b=document.createElement('button');b.id='gtabmore';b.textContent='Show '+Math.min(48,list.length-tabRows)+' more';b.onclick=()=>{tabRows+=48;shownKey=null;drawTable(true)};note.append(b)}
}
function closeDetail(){shownKey=null;for(const e of $('gtab').querySelectorAll('.pd'))e.remove();for(const e of $('gtab').querySelectorAll('[aria-expanded=true]'))e.setAttribute('aria-expanded',false)}
/* a plate's details open as a full-width row under it (the grid packs densely, so the row above stays full) */
function detail(r){
  const d=document.createElement('div');d.className='pd';const big=document.createElement('canvas');big.width=big.height=380;
  const p=plan(r.src,0,2);big.getContext('2d').drawImage(thumbCanvas(paint(p),p.W,p.H,380),0,0);
  const t=document.createElement('div'),k=document.createElement('div');k.className='kind';k.textContent=r.key+' · '+FAM[r.fam];
  const dl=document.createElement('dl');fillDl(dl,[...(howNamed(r.an,r.alt,r.how)?[['Shape name',howNamed(r.an,r.alt,r.how)]]:[]),['Symmetry',SYM[r.sym]],['Width',fmt(r.size)+' squares'],['Complexity',r.cx.toFixed(1)],['Uniqueness',rarer(r)]]);
  const row=document.createElement('div');row.className='row';
  const mk=(txt,f,c)=>{const b=document.createElement('button');b.textContent=txt;if(c)b.className=c;b.onclick=f;row.append(b)};
  mk('Open plate',()=>tapRec(r,false),'pri');mk('Weave it',()=>tapRec(r,true));mk('Close',closeDetail);
  t.append(k,dl,row);d.append(big,t);return d;
}
$('gbuild').onclick=()=>build(true);$('gmore').onclick=()=>build(false);
$('gy').onchange=$('gx').onchange=()=>{sel={r:null,c:null};drawGrid();drawTable()};
$('gsort').onchange=()=>{sortKey=$('gsort').value;drawTable()};
function findFamily(f){$('gy').value='shape';if($('gx').value==='shape')$('gx').value='cx';sel={r:f,c:null};
  // knots and friezes are left out of the default 4-fold scan
  const need=f==='frieze'?'all':f==='knot'?'loops':null,have=$('gkind').value,widen=need&&have!=='all'&&have!==need;if(widen)$('gkind').value=need;
  goto('grid-sec');if(cat.length&&!widen){drawGrid();drawTable()}else build(true).then(()=>{sel={r:f,c:null};drawGrid();drawTable()})}

/* ================= pattern intelligence ================= */
/* 3 · look-alikes */
function lookalikes(){
  if(!cat.length){$('likestat').textContent='Build the Explore grid first: the look-alikes come from that scan.';return}
  if(!curShape){$('likestat').textContent='The current plate has no repeat to compare.';return}
  const z=zOf(curShape.desc),key=curKey;
  const list=cat.filter(r=>r.key!==key).map(r=>({r,d:Math.sqrt(dist2(z,r.z))})).sort((a,b)=>a.d-b.d).slice(0,12);
  $('likes').innerHTML='';$('likestat').textContent='Closest of '+fmt(cat.length)+' plates in the scan to '+$('tag').firstChild.textContent+'. Lower distance means more alike.';
  for(const {r,d} of list){const b=document.createElement('button');b.className='th';b.append(cloneCanvas(r.thumb));
    const s=document.createElement('span');s.textContent=r.key;const em=document.createElement('em');em.textContent=FAM[r.fam]+' · distance '+d.toFixed(2);b.append(s,em);b.onclick=()=>tapRec(r);$('likes').append(b)}
}
$('like').onclick=()=>{lookalikes();goto('ml-sec')};$('like2').onclick=lookalikes;
/* 4 · clusters and map */
let cluJob=0;
async function cluster(){
  if(cat.length<12){CL=[];fillAxes();drawLegend();drawMap();return}
  const job=++cluJob,list=cat,K=Math.min(+$('kk').value,Math.floor(cat.length/3));
  const {as,xy}=await gridCalc({type:'cluster',...flatZ(),K,seed:7});
  if(job!==cluJob||list!==cat)return;
  cat.forEach((r,i)=>{r.clu=as[i];r.mx=xy[2*i];r.my=xy[2*i+1]});
  const mean=(a,f)=>a.reduce((s,r)=>s+f(r),0)/Math.max(1,a.length);
  const G={size:mean(cat,r=>r.size),cx:mean(cat,r=>r.cx),mir:mean(cat,r=>-r.s.twist),hol:mean(cat,r=>r.s.holes+r.s.hole)};
  const SDv={size:Math.sqrt(mean(cat,r=>(r.size-G.size)**2))||1,cx:Math.sqrt(mean(cat,r=>(r.cx-G.cx)**2))||1,mir:Math.sqrt(mean(cat,r=>(-r.s.twist-G.mir)**2))||1,hol:Math.sqrt(mean(cat,r=>(r.s.holes+r.s.hole-G.hol)**2))||1};
  const PL={cross:'crosses',ringcross:'ringed crosses',pinwheel:'pinwheels',ring:'rings',wheel:'pierced wheels',star:'rosettes',disc:'discs',knot:'knots',frieze:'friezes',seed:'seeds'};
  CL=[];for(let k=0;k<K;k++){const m=cat.filter(r=>r.clu===k);if(!m.length){CL.push({name:'Empty',n:0});continue}
    const fc={};for(const r of m)fc[r.fam]=(fc[r.fam]||0)+1;const fam=Object.entries(fc).sort((a,b)=>b[1]-a[1])[0][0];
    const tr=[['size',mean(m,r=>r.size),['Small','Large']],['cx',mean(m,r=>r.cx),['Plain','Ornate']],['mir',mean(m,r=>-r.s.twist),['Twisted','Mirrored']],['hol',mean(m,r=>r.s.holes+r.s.hole),['Solid','Open']]]
      .map(([k2,v,w])=>[(v-G[k2])/SDv[k2],w]).sort((a,b)=>Math.abs(b[0])-Math.abs(a[0]))[0];
    CL.push({name:tr[1][tr[0]>0?1:0]+' '+PL[fam],n:m.length,col:CLCOL[k%CLCOL.length]})}
  const seen={};for(const c of CL){if(seen[c.name]){seen[c.name]++;c.name+=' '+['','II','III','IV','V'][Math.min(4,seen[c.name]-1)]}else seen[c.name]=1}
  fillAxes();drawLegend();drawMap();
}
function drawLegend(){$('legend').innerHTML='';CL.forEach((c,k)=>{if(!c.n)return;const b=document.createElement('button');b.innerHTML='<i></i>';b.firstChild.style.background=c.col;b.append(c.name+' · '+c.n);
  b.onclick=()=>{$('gy').value='clu';if($('gx').value==='clu')$('gx').value='cx';sel={r:k,c:null};drawGrid();drawTable();goto('grid-sec')};$('legend').append(b)})}
let mapHit=[],mapHover=null;
function drawMap(){
  const c=$('map'),box=$('mapbox'),k=devicePixelRatio||1,w=box.clientWidth,h=box.clientHeight;c.width=w*k;c.height=h*k;
  const g=c.getContext('2d');g.setTransform(k,0,0,k,0,0);g.fillStyle='#15232a';g.fillRect(0,0,w,h);mapHit=[];
  if(!CL.length){g.fillStyle='#a8b9be';g.font='15px Inter,sans-serif';g.fillText(cat.length?'Too few plates to map':'Waiting for the grid scan…',20,30);return}
  const xs=cat.map(r=>r.mx),ys=cat.map(r=>r.my),lo=a=>a.slice().sort((p,q)=>p-q)[Math.floor(a.length*.02)],hi=a=>a.slice().sort((p,q)=>p-q)[Math.floor(a.length*.98)];
  const x0=lo(xs),x1=hi(xs),y0=lo(ys),y1=hi(ys),T=Math.max(22,Math.min(44,Math.sqrt(w*h/cat.length)*.8)),pad=T/2+8;
  for(const r of cat.slice().sort((a,b)=>a.uraw-b.uraw)){
    const x=pad+(Math.min(x1,Math.max(x0,r.mx))-x0)/((x1-x0)||1)*(w-2*pad),y=pad+(Math.min(y1,Math.max(y0,r.my))-y0)/((y1-y0)||1)*(h-2*pad);
    g.fillStyle=CL[r.clu].col;g.fillRect(x-T/2-2,y-T/2-2,T+4,T+4);g.drawImage(r.thumb,x-T/2,y-T/2,T,T);mapHit.push({x,y,T,r})}
  if(mapHover){const {x,y,T,r}=mapHover,S=120;let bx=Math.min(w-S-10,x+T/2+6),by=Math.min(h-S-44,Math.max(6,y-S/2));
    g.fillStyle='#0d171ccc';g.fillRect(bx-6,by-6,S+12,S+48);g.drawImage(r.thumb,bx,by,S,S);g.fillStyle='#eef0ea';g.font='600 13px Inter,sans-serif';g.fillText(r.key,bx,by+S+16);
    g.fillStyle='#a8b9be';g.font='12px Inter,sans-serif';g.fillText(CL[r.clu].name,bx,by+S+32)}
}
const pickAt=e=>{const b=$('mapbox').getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;for(let i=mapHit.length-1;i>=0;i--){const m=mapHit[i];if(Math.abs(m.x-x)<=m.T/2&&Math.abs(m.y-y)<=m.T/2)return m}return null};
$('mapbox').onpointermove=e=>{const m=pickAt(e);if(m!==mapHover){mapHover=m;drawMap()}};
$('mapbox').onpointerleave=()=>{mapHover=null;drawMap()};
$('mapbox').onclick=e=>{const m=pickAt(e);if(m)tapRec(m.r)};
const mro=new ResizeObserver(()=>drawMap());mro.observe($('mapbox'));
$('recl').onclick=async()=>{if(cat.length){await cluster();drawGrid();drawTable()}};$('kk').onchange=$('recl').onclick;
/* 6 · shape from bits alone */
let trainJob=0;
async function trainModel(){
  const id=++trainJob;
  const data=cat.filter(r=>r.src.per&&(r.an.kind==='4'||r.an.kind==='2')&&r.fam!=='seed'&&r.src.per.length<200000);
  if(data.length<60){model=null;$('predout').textContent='Need at least 60 loop plates to train; scan more numbers.';return}
  $('predout').textContent='Training on '+fmt(data.length)+' plates…';await sleep();
  const rows=data.map((r,i)=>({x:bitFeat(r.src.per),w:r.size,fam:r.fam,four:r.an.kind==='4',key:r.key}));
  const R=rng(3),order=rows.map((o,i)=>[R(),i]).sort((a,b)=>a[0]-b[0]);order.forEach(([,i],k)=>rows[i].fold=k%5);
  const M={r2:[],err:[],lg:[],lgb:[],fa:[],fb:[]};
  for(let k=0;k<5;k++){
    $('predout').textContent='Cross-validating: fold '+(k+1)+' of 5…';await sleep();if(id!==trainJob)return;
    const tr=rows.filter(o=>o.fold!==k),te=rows.filter(o=>o.fold===k),z=stdz(tr),pw=ridgeFit(tr,z);
    const my=tr.reduce((a,o)=>a+Math.log2(o.w),0)/tr.length,med=tr.map(o=>o.w).sort((a,b)=>a-b)[tr.length>>1];
    let sse=0,sst=0,ok=0;const errs=[];for(const o of te){const p=pw(o.x),y=Math.log2(o.w);sse+=(p-y)**2;sst+=(y-my)**2;errs.push(Math.abs(p-y));if((p>Math.log2(med))===(o.w>med))ok++}
    errs.sort((a,b)=>a-b);const big=te.filter(o=>o.w>med).length;
    M.r2.push(1-sse/sst);M.err.push(2**errs[errs.length>>1]);M.lg.push(ok/te.length);M.lgb.push(Math.max(big,te.length-big)/te.length);
    const tr4=tr.filter(o=>o.four),te4=te.filter(o=>o.four),cnt={};for(const o of tr4)cnt[o.fam]=(cnt[o.fam]||0)+1;
    const cls=Object.keys(cnt).filter(c=>cnt[c]>=6);
    if(cls.length>=2&&te4.length>=5){const z4=stdz(tr4),f=softmaxTrain(tr4.filter(o=>cls.includes(o.fam)),z4,cls),common=Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0][0];
      let fo=0,fb=0;for(const o of te4){const p=f(o.x);if(cls[p.indexOf(Math.max(...p))]===o.fam)fo++;if(o.fam===common)fb++}M.fa.push(fo/te4.length);M.fb.push(fb/te4.length)}
  }
  // final models on everything
  const z=stdz(rows),pw=ridgeFit(rows,z);
  if(id!==trainJob)return;
  model={width:per=>2**pw(bitFeat(per)),widthLog:feat=>pw(feat)};
  const out=$('predout');out.innerHTML='';const pc=([m,sd])=>Math.round(m*100)+'% ± '+Math.round(sd*100);
  const block=(big,title,lines)=>{const d=document.createElement('div');d.style.marginTop='14px';const h=document.createElement('div');h.className='row';h.style.alignItems='baseline';
    const b=document.createElement('span');b.className='big2';b.textContent=big;const t=document.createElement('span');t.textContent=' '+title;h.append(b,t);d.append(h);
    for(const l of lines){const p=document.createElement('p');p.className='hint';p.textContent=l;d.append(p)}out.append(d)};
  const [e]=msd(M.err);
  block('R² '+msd(M.r2)[0].toFixed(2),'width from bits, '+fmt(rows.length)+' plates, five-fold cross-validation',
    ['Typical miss ×'+e.toFixed(2)+' (half of all guesses land within '+Math.round((e-1)*100)+'% of the true width). Spread of R² across folds: ± '+msd(M.r2)[1].toFixed(2)+'.',
     'As a large-or-small call: '+pc(msd(M.lg))+' right, against '+pc(msd(M.lgb))+' for always guessing the commoner answer.']);
  if(M.fa.length){const [fa]=msd(M.fa),[fb]=msd(M.fb),g=fa-fb;
    block(pc(msd(M.fa)),'shape family of 4-fold loops, against '+pc(msd(M.fb))+' for always guessing the commonest family',
      [(g>.08?'The bits carry some shape information in this scan.':(g>.02?'Only a little better than':'No better than')+' the baseline.')+' In a larger offline test (9,716 loops, n up to 50,000), neither this classifier nor a non-linear nearest-neighbour one beat the baseline at any scan size: which shape a number makes is not written plainly in its bits, echoing the paper’s observation that no obvious link between an integer and its antplot’s shape has been found.'])}
  reshow(true);
}
$('train').onclick=()=>{if(cat.length)trainModel()};

/* ================= curator's picks ================= */

const FEATURED=7;   // one large and six small fill two rows
PICKS.forEach(([n,note],i)=>i<FEATURED?$('picks').append(plate(n,'1/'+n,note,'gp'+(i?'':' big1'),i?480:960)):$('picks2').append(plate(n,'1/'+n,note,'th',288)));

/* ================= symbol atlas ================= */



for(const [g,name,when,text,fam,echo,eg] of ATLAS){
  const c=document.createElement('article');c.className='card';
  c.tabIndex=0;c.setAttribute('aria-label',name+': '+text+' Antplot echo: '+FAM[fam]+'. '+echo);
  c.innerHTML=`<div class="gl"><svg viewBox="0 0 100 100" aria-hidden="true">${GLYPH[g]}</svg><div><h3></h3><div class="when"></div></div></div><span class="ihint" aria-hidden="true">i</span><div class="more" aria-hidden="true"><h3></h3><p></p><div class="echo"></div></div><div class="acts"></div>`;
  c.querySelectorAll('h3').forEach(h=>h.textContent=name);c.querySelector('.when').textContent=when;c.querySelector('.more p').textContent=text;
  c.querySelector('.echo').textContent='Antplot echo: '+FAM[fam]+'. '+echo;
  const acts=c.querySelector('.acts');
  for(const n of eg){const b=document.createElement('button');b.textContent='1/'+n;b.onclick=()=>open(n);acts.append(b)}
  const f=document.createElement('button');const nm=FAM[fam].toLowerCase();f.textContent='Find '+nm+(/(s|x|ch|sh)$/.test(nm)?'es':'s');f.onclick=()=>findFamily(fam);acts.append(f);
  const bt=document.createElement('button');bt.textContent='Breed towards this';bt.onclick=()=>aimAt(g);acts.append(bt);
  $('atlas').append(c);
}

/* ================= stitch & weave ================= */
const TEX=[
 ['Counted cross-stitch','Since the Middle Ages','X-shaped stitches laid in a raster, each one placed by counting the threads of an even-weave cloth such as Aida, sold by how many squares fit an inch.','One antplot square is one cross. Pattern-chart view gives the chart to work from,.',()=>{setView('chart');open(4943)},'Chart 1/4943'],
 ['Blackwork','Tudor England, 16th century','Black silk on white linen in counted geometric fillings. Its double-running (Holbein) stitch makes a line that looks the same on both sides.','The Blackwork palette keeps only the dark squares, as Agate did for his section dividers.',()=>{setPal('vellum');setView('px');open(19759)},'Blackwork 1/19759'],
 ['Berlin wool work charts','Berlin, early 1800s','Designs printed on squared “point paper” with a symbol per square, then coloured by hand, so amateurs could work a picture by counting.','Pattern-chart view draws the same kind of sheet, ruled in tens and numbered.',()=>{setView('chart');open(2207)},'Chart 1/2207'],
 ['Jacquard punched cards','Lyon, 1801','A chain of punched cards, one card per row, decides which warp threads lift for each pass of the shuttle; Babbage later borrowed the idea.','An antplot is driven the same way: each hole or blank, a 1 or 0, decides the next move.',()=>{setMode('custom',false);$('ctext').value='4F279E5E87B785EF0BD30CF349';$('crep').checked=true;$('cfmt').value='hex';run();toPlate()},'Feed it a card'],
 ['Weaving drafts and drawdowns','Hand-loom notation','A drawdown is a grid in which a black square marks warp on top and a white square weft on top, so weaving is binary at heart.','Granite view is a drawdown: black and white squares, nothing in between.',()=>{setPal('granite');setView('px');open(32359)},'Drawdown 1/32359'],
 ['Fair Isle','Shetland, 18th century on','Stranded knitting with only two colours per round, worked in bands of OXO motifs and small “peerie” patterns.','Frieze plates make two-colour bands that repeat like a Fair Isle border.',()=>{setPal('assisi');setView('px');open(2783)},'Band 1/2783'],
 ['Kilim','Anatolia, Persia, the Caucasus','Flat, slit-woven rugs whose technique forces angular motifs; many are protective, such as crosses that quarter the evil eye.','The square grid forces antplots into the same stepped geometry.',()=>{setPal('assisi');setView('px');open(69599)},'Kilim 1/69599']];
for(const [name,when,text,link,act,lab] of TEX){
  const c=document.createElement('article');c.className='card';
  c.tabIndex=0;c.setAttribute('aria-label',name+': '+text+' '+link);
  c.innerHTML='<h3></h3><div class="when"></div><span class="ihint" aria-hidden="true">i</span><div class="more" aria-hidden="true"><h3></h3><p></p><div class="echo"></div></div><div class="acts"><button></button></div>';
  c.querySelectorAll('h3').forEach(h=>h.textContent=name);c.querySelector('.when').textContent=when;c.querySelector('.more p').textContent=text;c.querySelector('.echo').textContent=link;
  const b=c.querySelector('button');b.textContent=lab;b.onclick=act;$('tex').append(c);
}

/* ================= paper gallery ================= */

for(const [t,f,ns] of GROUPS){
  const g=document.createElement('div');g.className='grp';const h=document.createElement('h3');h.textContent=t+' ';const sp=document.createElement('span');sp.textContent='· '+f;h.append(sp);g.append(h);
  const w=document.createElement('div');w.className='thumbs';for(const n of ns)w.append(plate(n));g.append(w);$('gallery').append(g);
}


/* ================= weave options ================= */
$('wrep').onclick=e=>{const b=e.target.closest('button');if(!b)return;wv.type=b.dataset.w;press($('wrep'),b);wv.st=null;fit();updateHash()};
$('wgap').oninput=()=>{wv.gap=+$('wgap').value;$('wgv').textContent=wv.gap;wv.st=null;draw()};$('wgap').onchange=()=>{fit();updateHash()};
$('wtex').onchange=()=>{draw();updateHash()};

/* ================= downloads ================= */
let dl=null;
const slugName=()=>'antplot-'+($('tag').firstChild?$('tag').firstChild.textContent:'plate').replace(/[^0-9a-zA-Z]+/g,'-').replace(/^-|-$/g,'')+'-'+vmode;
async function saveFile(name,data){
  if(!dl)return msg('Downloads are not available in this view');
  try{await dl.save({filename:name,data});msg('Saved '+name)}catch(e){msg(e&&e.code==='declined'?'Download cancelled':'Could not save the file ('+(e&&e.code||'error')+')')}
  setTimeout(()=>msg(''),2500);
}
function exportPNG(){
  if(!cur)return;stopAnim();let w,h,V;
  if(vmode==='weave'){if(!wv.st)buildWeave();const s=Math.max(2,Math.min(12,Math.floor(4000/(3*Math.max(wv.SW,wv.SH)))));w=3*wv.SW*s;h=3*wv.SH*s;V={s,tx:0,ty:0}}
  else{const s=vmode==='px'?Math.max(1,Math.min(16,Math.floor(4000/Math.max(cur.W,cur.H)))):Math.max(10,Math.min(24,Math.floor(6000/Math.max(cur.W,cur.H))));
    const m=vmode==='chart'?40:Math.max(8,s*2);w=cur.W*s+2*m;h=cur.H*s+2*m;V={s,tx:m,ty:m}}
  if(w*h>120e6)return msg('Too large to export as PNG; try SVG');
  const c=document.createElement('canvas');c.width=w;c.height=h;paintScene(c.getContext('2d'),1,w,h,V,false);
  c.toBlob(b=>saveFile(slugName()+'.png',b),'image/png');
}
function exportSVG(){
  if(!cur)return;stopAnim();
  let cells=cur.cells,W=cur.W,H=cur.H;
  if(vmode==='weave'){if(!wv.st)buildWeave();W=3*wv.SW;H=3*wv.SH;cells=new Uint8Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++)cells[y*W+x]=wv.st[(y%wv.SH)*wv.SW+x%wv.SW]}
  const U=10,m=vmode==='chart'?30:vmode==='weave'?0:10,parts=[];
  const runs=(val)=>{let d='';for(let y=0;y<H;y++){let x=0;while(x<W){if(cells[y*W+x]!==val){x++;continue}let e=x;while(e<W&&cells[y*W+e]===val)e++;d+=`M${m+x*U} ${m+y*U}h${(e-x)*U}v${U}h${-(e-x)*U}z`;x=e}}return d};
  const bg=stageBg();parts.push(`<rect width="${W*U+2*m}" height="${H*U+2*m}" fill="${bg}"/>`);
  if(vmode==='chart'){parts.push(`<path d="${runs(1)}" fill="#e9e5da"/>`,`<path d="${runs(2)}" fill="#2b2b2b"/>`);
    let thin='',bold='';for(let x=0;x<=W;x++)(x%10?(t=>thin+=t):(t=>bold+=t))(`M${m+x*U} ${m}V${m+H*U}`);for(let y=0;y<=H;y++)(y%10?(t=>thin+=t):(t=>bold+=t))(`M${m} ${m+y*U}H${m+W*U}`);
    parts.push(`<path d="${thin}" stroke="#cfcabd" stroke-width=".6" fill="none"/>`,`<path d="${bold}" stroke="#6c6c6c" stroke-width="1.4" fill="none"/>`);
    for(let x=0;x<=W;x+=10)parts.push(`<text x="${m+x*U}" y="${m-8}" font-size="9" text-anchor="middle" fill="#5b5b5b" font-family="sans-serif">${x}</text>`);
    for(let y=10;y<=H;y+=10)parts.push(`<text x="${m-6}" y="${m+y*U+3}" font-size="9" text-anchor="end" fill="#5b5b5b" font-family="sans-serif">${y}</text>`)}
  else{const a=vmode==='weave'?pal.a||pal.fab:pal.a,b=vmode==='weave'?pal.b||pal.fab:pal.b;if(b)parts.push(`<path d="${runs(1)}" fill="${b}"/>`);if(a)parts.push(`<path d="${runs(2)}" fill="${a}"/>`)}
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W*U+2*m} ${H*U+2*m}" width="${(W*U+2*m)/2}" height="${(H*U+2*m)/2}" shape-rendering="crispEdges">${parts.join('')}</svg>`;
  saveFile(slugName()+'.svg',svg);
}
$('dlpng').onclick=exportPNG;$('dlsvg').onclick=exportSVG;
if(window.claude&&typeof window.claude.use==='function'){window.claude.use('downloads').then(d=>{dl=d;$('dlrow').hidden=!d;if(!d){$('dlnote').textContent='Downloads are not available in this view.';$('dlnote').hidden=false}}).catch(()=>{$('dlnote').textContent='Downloads are not available in this view.';$('dlnote').hidden=false})}
else{dl={save:async({filename,data})=>{const b=data instanceof Blob?data:new Blob([data]),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);return {status:'saved'}}};$('dlrow').hidden=false}

/* ================= flipbook ================= */
let playing=false;
async function flip(){
  if(playing){playing=false;++mainJob;$('play').textContent='▶ Flipbook';return}
  const id=++mainJob;playing=true;$('play').textContent='■ Stop flipbook';
  let n=odd(+$('n').value||1);
  while(id===mainJob){
    const want=$('playf').value;n+=2;
    if(want!=='all'){const w=want==='4'?'4':$('seekf').value;const t0=performance.now();
      while(!matches(n,w)){n+=2;if(performance.now()-t0>40){await sleep();if(id!==mainJob)break}}}
    if(id!==mainJob)break;recip(n);
    await new Promise(r=>setTimeout(r,+$('playspd').value))}
  playing=false;$('play').textContent='▶ Flipbook';
}
$('play').onclick=flip;

/* ================= breeding lab ================= */
const PAR={A:null,B:null};let kids=[],gen=0;
function bitsOf(src){return src.per?src.per:src.pre}
function parsePar(t){const m=/^\s*(\d+)\s*\/\s*(\d+)\s*$/.exec(t);if(!m)return null;const p=+m[1],q=+m[2];if(!(p>0&&q>0))return null;const src=fracSource(p,q);return src.per?{bits:src.per,label:p+'/'+q}:null}
function drawPlate(canvas,bits){const g=canvas.getContext('2d'),S=canvas.width;g.fillStyle='#2c5263';g.fillRect(0,0,S,S);
  const p=plan({pre:new Uint8Array(0),per:bits},0);if(p.W*p.H>20e6)return p;g.drawImage(thumbCanvas(paint(p),p.W,p.H,S),0,0);return p}
function setPar(k,par){if(!par){$('bstat').textContent='Parent '+k+' must be a fraction such as 1/4943 with a repeating part.';return}PAR[k]=par;$(k==='A'?'pain':'pbin').value=par.label;drawPlate($(k==='A'?'pa':'pb'),par.bits)}
$('pain').onchange=()=>setPar('A',parsePar($('pain').value));$('pbin').onchange=()=>setPar('B',parsePar($('pbin').value));
const stagePar=()=>cur&&cur.src.per?{bits:cur.src.per,label:$('tag').firstChild?$('tag').firstChild.textContent:'current plate'}:null;
$('pause').onclick=()=>setPar('A',stagePar());$('pbuse').onclick=()=>setPar('B',stagePar());
const mateUI=(a,b,R)=>mate(a,b,R,{how:$('bx').value,mut:+$('bmut').value/100,oddLen:$('bsym').checked});
function showKids(){
  $('kids').innerHTML='';
  kids.forEach(k=>{const d=document.createElement('div');d.className='kid'+(k.kept?' kept':'');
    const ob=document.createElement('button');ob.className='kopen';ob.setAttribute('aria-label','Open '+k.label);
    const c=document.createElement('canvas');c.width=c.height=180;ob.append(c);ob.onclick=()=>{show({pre:new Uint8Array(0),per:k.bits},k.label,{share:{bits:k.bits}});toPlate()};
    d.append(ob);const sp=document.createElement('span');d.append(sp);
    const kb=document.createElement('div');kb.className='kb';
    const mk=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.onclick=f;kb.append(b);return b};
    const kpb=mk(k.kept?'♥ Kept':'♡ Keep',()=>{k.kept=!k.kept;showKids()});kpb.setAttribute('aria-pressed',!!k.kept);
    mk('Link',()=>copyLink(encodeState({src:{bits:k.bits},view:vmode,pal:pal.k,d:d0,rep:wv.type,gap:wv.gap,tex:$('wtex').checked})));
    mk('→ A',()=>{PAR.A={bits:k.bits,label:k.label};$('pain').value=k.label;drawPlate($('pa'),k.bits)});mk('→ B',()=>{PAR.B={bits:k.bits,label:k.label};$('pbin').value=k.label;drawPlate($('pb'),k.bits)});
    d.append(kb);$('kids').append(d);
    const p=drawPlate(c,k.bits),an=p.an;k.w=Math.max(p.W,p.H);
    sp.textContent=k.label+' · '+fmt(k.bits.length)+' bits · '+(an.kind==='4'?'4-fold':an.kind==='2'?'2-fold':an.kind==='line'?'frieze':'closed')+' · '+k.w+' wide'+(k.target?' (aim '+k.target+')':'')+(k.sim!=null?' · match '+Math.round(k.sim*100):'')});
  const kept=kids.filter(k=>k.kept).length;
  let line='Generation '+gen+'. '+kept+' kept.'+(kept<2?' Keep two or more to breed from them.':'');
  const fresh=kids.filter(k=>k.gen===gen&&k.target);
  if(fresh.length){const T=fresh[0].target,m=fresh.map(k=>Math.abs(Math.log2(k.w/T))).sort((a,b)=>a-b),hit=m.filter(v=>v<Math.log2(1.25)).length;
    line+=' This generation: '+hit+' of '+fresh.length+' within ±25% of '+T+' squares; median miss ×'+(2**m[m.length>>1]).toFixed(2)+'.'}
  $('bstat').textContent=line;
}
const widthOf=bits=>{const p=plan({pre:new Uint8Array(0),per:bits},0);return Math.max(p.W,p.H)};
let breedJob=0;
async function breed(fromKept){
  const id=++breedJob,R=rng(Date.now()&0xffffff);
  let pool=fromKept?kids.filter(k=>k.kept).map(k=>({bits:k.bits,label:k.label})):[PAR.A,PAR.B];
  if(pool.some(x=>!x)||pool.length<2){$('bstat').textContent=fromKept?'Keep at least two children first.':'Set both parents first.';return}
  const aim=$('baim').value,steer=aim==='width',T=+$('btw').value,strat=$('bstrat').value;
  const target=aim==='shape'?await targetMask():null;if(aim==='shape'&&!target){$('bstat').textContent='Choose a target shape first.';return}
  if(steer&&strat!=='draw'&&!model){$('bstat').textContent='The width model is still training on the grid scan; try again in a moment, or choose “Draw all 40”.';return}
  gen++;const g=gen,keep=fromKept?kids.filter(k=>k.kept):[],next=[],LT=Math.log2(T);
  for(let i=0;i<8;i++){
    if(aim!=='none'){$('bstat').textContent='Breeding child '+(i+1)+' of 8, aiming for '+(steer?T+' squares':'the '+targetName())+'…';await sleep();if(id!==breedJob)return}
    const a=pool[Math.floor(R()*pool.length)];let b=pool[Math.floor(R()*pool.length)];if(pool.length>1)while(b===a)b=pool[Math.floor(R()*pool.length)];
    let bits;
    let sim=null;
    if(aim==='shape'){let best=-1;for(let c=0;c<40;c++){const cand=mateUI(a.bits,b.bits,R),sc=simOf(cand,target);if(sc>best){best=sc;bits=cand}}sim=best}
    else if(!steer)bits=mateUI(a.bits,b.bits,R);
    else{const N=strat==='hyb'?300:40,C=Array.from({length:N},()=>mateUI(a.bits,b.bits,R));
      if(strat==='draw')bits=C.map(c=>[Math.abs(Math.log2(widthOf(c))-LT),c]).sort((x,y)=>x[0]-y[0])[0][1];
      else{const sc=C.map(c=>[Math.abs(model.widthLog(bitFeat(c))-LT),c]).sort((x,y)=>x[0]-y[0]);
        bits=strat==='model'?sc[0][1]:sc.slice(0,10).map(([,c])=>[Math.abs(Math.log2(widthOf(c))-LT),c]).sort((x,y)=>x[0]-y[0])[0][1]}}
    next.push({bits,label:'Gen '+g+' · '+(i+1),kept:false,gen:g,target:steer?T:null,sim:sim??(target?simOf(bits,target):null)})}
  for(const k of keep)if(target)k.sim=simOf(k.bits,target);
  kids=[...keep.map(k=>({...k,kept:true})),...next].slice(-16);showKids();return true;
}
/* shape targets: an atlas glyph or the stage plate, as a 32 × 32 silhouette */
const maskCache=new Map();let stageMask=null;
function glyphMask(key){
  if(maskCache.has(key))return maskCache.get(key);
  const pr=new Promise(res=>{const S=128,svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${S}" height="${S}">${GLYPH[key].replaceAll('currentColor','#000')}</svg>`;
    const img=new Image();img.onload=()=>{const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');g.drawImage(img,0,0,S,S);
      const d=g.getImageData(0,0,S,S).data,G=32,k=S/G,m=new Float32Array(G*G);
      for(let y=0;y<S;y++)for(let x=0;x<S;x++)m[Math.floor(y/k)*G+Math.floor(x/k)]+=d[(y*S+x)*4+3]/255/(k*k);
      // crop to the glyph's own box so size does not matter, as for plates
      let x0=G,x1=-1,y0=G,y1=-1;for(let y=0;y<G;y++)for(let x=0;x<G;x++)if(m[y*G+x]>.05){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
      const W=x1-x0+1,H=y1-y0+1,cells=new Uint8Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++)cells[y*W+x]=m[(y+y0)*G+x+x0]>.15?1:0;
      res(silhouetteGrid(cells,W,H,32))};img.onerror=()=>res(null);img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)});
  maskCache.set(key,pr);return pr;
}
function simOf(bits,target){const p=plan({pre:new Uint8Array(0),per:bits},0);if(p.W*p.H>4e6)return 0;return shapeScore(silhouetteGrid(paint(p),p.W,p.H,32),blur3(target))}
const targetName=()=>{const o=$('bshape').selectedOptions[0];return o?o.textContent.toLowerCase():'shape'};
async function targetMask(){const v=$('bshape').value;if(v==='stage'){if(!cur||!cur.cells)return null;stageMask=silhouetteGrid(cur.cells,cur.W,cur.H,32);return stageMask}return v?glyphMask(v):null}
async function closestInScan(){const t=await targetMask();if(!t)return;if(!cat.length){$('bstat').textContent='Build the Explore grid first: the search runs over its plates.';return}
  const tb=blur3(t);let best=null,bs=-1;for(const r of cat){if(!r.src.per||r.an.kind==='line')continue;const p=plan(r.src,0);if(p.W*p.H>4e6)continue;const v=shapeScore(silhouetteGrid(paint(p),p.W,p.H,32),tb);if(v>bs){bs=v;best=r}}
  if(!best)return;setPar('A',{bits:best.src.per,label:best.key});$('bstat').textContent='Closest plate in the scan to the '+targetName()+': '+best.key+' (match '+Math.round(bs*100)+'). It is now Parent A.'}
async function drawTarget(){const m=await targetMask(),c=$('bshapec'),g=c.getContext('2d');g.fillStyle='#2c5263';g.fillRect(0,0,64,64);if(!m)return;
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){const v=m[y*32+x];if(v>0){g.fillStyle=`rgba(243,241,234,${Math.min(1,v)})`;g.fillRect(x*2,y*2,2,2)}}}
let evolving=false;
async function autoEvolve(){
  if(evolving){evolving=false;++breedJob;$('bauto').textContent='Evolve 10 generations';return}
  if($('baim').value!=='shape'){$('baim').value='shape';aimUI()}
  evolving=true;$('bauto').textContent='■ Stop';const hist=[];
  const first=await breed(false);if(!first){evolving=false;$('bauto').textContent='Evolve 10 generations';return}
  for(let g=0;g<10&&evolving;g++){
    const ranked=kids.slice().sort((a,b)=>(b.sim||0)-(a.sim||0));ranked.forEach((k,i)=>k.kept=i<4);
    hist.push(ranked[0].sim||0);if(g===9)break;
    const ok=await breed(true);if(!ok)break}
  evolving=false;$('bauto').textContent='Evolve 10 generations';showKids();
  if(hist.length)$('bstat').textContent='Best match with the '+targetName()+' by generation: '+hist.map(v=>Math.round(v*100)).join(' → ')+' (out of 100). The four best are kept; breed on from them or open the top child.';
}
function aimUI(){const v=$('baim').value;$('bsteerbox').hidden=v!=='width';$('bshapebox').hidden=v!=='shape';if(v==='shape')drawTarget()}
function aimAt(g){$('baim').value='shape';$('bshape').value=g;aimUI();goto('breed-sec')}
$('breed').onclick=()=>breed(false);$('evolve').onclick=()=>breed(true);
$('baim').onchange=aimUI;$('bshape').onchange=drawTarget;$('bauto').onclick=autoEvolve;$('bclose').onclick=closestInScan;
$('bshape').innerHTML='<option value="stage">The current plate</option>'+ATLAS.map(a=>`<option value="${a[0]}">${a[1]}</option>`).join('');$('bshape').value='ringcross';
$('btw').oninput=()=>$('btv').textContent=$('btw').value;
$('bmut').oninput=()=>$('bmv').textContent=(+$('bmut').value).toFixed(1);
setPar('A',parsePar($('pain').value));setPar('B',parsePar($('pbin').value));



/* ================= tips ================= */
function placeTip(t){const tt=t.querySelector('.tipt');if(!tt)return;tt.style.setProperty('--dx','0px');requestAnimationFrame(()=>{const r=tt.getBoundingClientRect();let dx=0;
  if(r.right>innerWidth-8)dx=innerWidth-8-r.right;if(r.left+dx<8)dx=8-r.left;tt.style.setProperty('--dx',dx+'px')})}
document.addEventListener('click',e=>{const t=e.target.closest('.tip');
  for(const o of document.querySelectorAll('.tip.on'))if(o!==t)o.classList.remove('on');
  if(!t)return;if(e.target.closest('.tipt')&&!e.target.closest('a'))e.preventDefault();else{e.preventDefault();t.classList.toggle('on');placeTip(t)}});
document.addEventListener('pointerover',e=>{const t=e.target.closest&&e.target.closest('.tip');if(t)placeTip(t)});
document.addEventListener('focusin',e=>{const t=e.target.closest&&e.target.closest('.tip');if(t)placeTip(t)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')for(const o of document.querySelectorAll('.tip.on'))o.classList.remove('on')});

/* ================= labelling ================= */
const LABF=['cross','ringcross','pinwheel','ring','wheel','star','disc','knot'];
let labels={};try{labels=JSON.parse(localStorage.getItem('antplot-labels')||'{}')}catch(e){}
let labQueue=[],labCur=null,labHist=[],labClearArm=false;
const saveLabels=()=>{try{localStorage.setItem('antplot-labels',JSON.stringify(labels))}catch(e){}};
$('labbtns').innerHTML=LABF.map((f,i)=>`<button data-f="${f}">${i+1} · ${FAM[f]}</button>`).join('');
function labRefill(){const R=rng(17),pool=cat.filter(r=>r.fam!=='frieze'&&r.fam!=='seed'&&!labels[r.key]);labQueue=pool.map(r=>[R(),r]).sort((a,b)=>a[0]-b[0]).map(x=>x[1])}
function labNext(){
  if(!labQueue.length)labRefill();labCur=labQueue.shift()||null;const c=$('labc'),g=c.getContext('2d');g.fillStyle='#2c5263';g.fillRect(0,0,320,320);
  if(!labCur){$('labq').textContent=cat.length?'Every plate in this scan is labelled':'Waiting for the grid scan…';return}
  const p=plan(labCur.src,0,2);g.drawImage(thumbCanvas(paint(p),p.W,p.H,320),0,0);$('labq').textContent=labCur.key;c.setAttribute('aria-label','Plate '+labCur.key+' to label');
}
function labPick(f){if(!labCur)return;const r=labCur;labels[r.key]={you:f,rule:r.fam,size:r.size,mirror:+r.s.mirror.toFixed(3),twist:+r.s.twist.toFixed(3),depth:+r.s.depth.toFixed(3),hole:+r.s.hole.toFixed(4),holes:+r.s.holes.toFixed(4)};labHist.push(r);saveLabels();
  $('labfb').textContent=f?'You: '+FAM[f]+' · page: '+FAM[r.fam]+(f===r.fam?' ✓':' ✗'):'Skipped';labNext();labReport()}
function labReport(){
  const L=Object.entries(labels).filter(([,v])=>v.you);const out=$('labout');out.innerHTML='';if(!L.length){out.textContent='No labels yet.';return}
  const agree=L.filter(([,v])=>v.you===v.rule).length;
  const h=document.createElement('p');h.style.margin='0';h.textContent=`${L.length} labelled · the page agrees with you on ${agree} (${Math.round(100*agree/L.length)}%).`;out.append(h);
  const conf={};for(const [,v] of L)if(v.you!==v.rule){const k=v.you+'|'+v.rule;conf[k]=(conf[k]||0)+1}
  const top=Object.entries(conf).sort((a,b)=>b[1]-a[1]).slice(0,5);
  if(top.length){const t=document.createElement('table');t.innerHTML='<thead><tr><th>You said</th><th>Page said</th><th class="num">Times</th></tr></thead><tbody></tbody>';
    for(const [k,n] of top){const [a,b]=k.split('|'),tr=document.createElement('tr');for(const [v,c] of [[FAM[a],''],[FAM[b],''],[n,'num']]){const td=document.createElement('td');td.textContent=v;if(c)td.className=c;tr.append(td)}t.tBodies[0].append(tr)}out.append(t)}
}
$('labbtns').onclick=e=>{const b=e.target.closest('button');if(b)labPick(b.dataset.f)};
$('labskip').onclick=()=>labPick(null);
$('labundo').onclick=()=>{const r=labHist.pop();if(!r)return;delete labels[r.key];saveLabels();if(labCur)labQueue.unshift(labCur);labCur=null;labQueue.unshift(r);labNext();labReport();$('labfb').textContent='Undone'};
$('labcsv').onclick=()=>{const L=Object.entries(labels).filter(([,v])=>v.you);if(!L.length)return msg('No labels to download yet');
  const csv='fraction,your_label,page_label,width,mirror,depth,centre_hole,holes,twist\n'+L.map(([k,v])=>[k,v.you,v.rule,v.size,v.mirror,v.depth,v.hole,v.holes,v.twist??''].join(',')).join('\n')+'\n';saveFile('antplot-labels.csv',csv)};
$('labclear').onclick=()=>{if(!labClearArm){labClearArm=true;$('labclear').textContent='Press again to clear';setTimeout(()=>{labClearArm=false;$('labclear').textContent='Clear my labels'},3000);return}
  labels={};labHist=[];saveLabels();labClearArm=false;$('labclear').textContent='Clear my labels';labRefill();labNext();labReport()};
$('labbox').addEventListener('toggle',()=>{if($('labbox').open){if(!labCur)labNext();labReport()}});
addEventListener('keydown',e=>{if(!$('labbox').open||e.target.matches('input,textarea,select')||e.metaKey||e.ctrlKey||e.altKey)return;const i=+e.key;if(i>=1&&i<=LABF.length){const r=$('labbox').getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight){e.preventDefault();labPick(LABF[i-1])}}});

/* ================= survey: lines and loops ================= */
let svWorker=null,svData=null,spData=null,svRunning=false;
const KCOL={'4':'var(--k4)','2':'var(--k2)','line':'var(--kl)','1':'var(--k1)'},KNAME={'4':'4-fold loops','2':'2-fold loops','line':'Friezes','1':'Closed after one repeat'};
function svw(){if(!svWorker){svWorker=new Worker(new URL('./survey-worker.js',import.meta.url),{type:'module'});svWorker.onmessage=svMsg;svWorker.onerror=()=>{msg('The survey worker could not start in this view');svRunning=false}}return svWorker}
function svMsg(e){const d=e.data;
  if(d.type==='progress'){const b=$(d.job==='scan'?'svprog':'spprog');b.parentElement.classList.remove('done');b.style.width=(100*d.frac)+'%'}
  else if(d.type==='scan'){$('svprog').parentElement.classList.add('done');svData=d;svRunning=false;$('svgo').textContent='Scan';$('svcsv').disabled=false;svStats();drawSv()}
  else if(d.type==='primes'){$('spprog').parentElement.classList.add('done');spData=d;$('spgo').textContent='Count';spStats();drawSp()}}
function stat(el,items){el.innerHTML='';for(const [v,l] of items){const d=document.createElement('div'),b=document.createElement('b');b.textContent=v;d.append(b,l);el.append(d)}}
const pct=(a,b)=>(100*a/b).toFixed(1)+'%';
function svStats(){const c=svData.counts,T=svData.total;stat($('svstats'),[[pct(c['4'],T),'4-fold'],[pct(c['2'],T),'2-fold'],[pct(c.line,T),'friezes'],[fmt(T),'odd n scanned']])}
function spStats(){const d=spData;stat($('spstats'),[[pct(d.four,d.total),'give 4-fold loops'],[(100*7/24).toFixed(2)+'%','Hasse’s 7/24'],['0','give 2-fold loops'],[fmt(d.total),'odd primes']])}
function drawSv(){const svg=$('svsvg'),W=svg.clientWidth,H=svg.clientHeight;if(!svData||!W)return;const B=svData.bins,n=B.length,pl=40,pb=24,pt=6,w=(W-pl-8)/n;let o='';
  for(let i=0;i<n;i++){let y=pt;const tot=B[i].total||1;for(const k of ['4','2','1','line']){const h=(H-pt-pb)*B[i][k]/tot;o+=`<rect x="${(pl+i*w+1).toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(1,w-2).toFixed(1)}" height="${h.toFixed(1)}" fill="${KCOL[k]}"><title>${fmt(B[i].lo)}–${fmt(B[i].hi)}: ${KNAME[k]} ${pct(B[i][k],tot)}</title></rect>`;y+=h}}
  for(const f of [0,.5,1]){const y=pt+(H-pt-pb)*(1-f);o+=`<text x="${pl-6}" y="${y+4}" text-anchor="end" font-size="11" fill="currentColor">${f*100}%</text>`}
  const ticks=W<520?[0,n-1]:[0,Math.floor(n/2),n-1];for(const i of ticks)o+=`<text x="${pl+i*w+w/2}" y="${H-6}" text-anchor="middle" font-size="11" fill="currentColor">${fmt(B[i].hi)}</text>`;
  svg.style.color='var(--mute)';svg.innerHTML=o}
function drawSp(){const svg=$('spsvg'),W=svg.clientWidth,H=svg.clientHeight;if(!spData||!W)return;const P=spData.points,pl=44,pb=24,pt=8,lx=Math.log10(P[0][0]),hx=Math.log10(P[P.length-1][0]),lo=.24,hi=.34;
  const X=v=>pl+(Math.log10(v)-lx)/(hx-lx)*(W-pl-10),Y=v=>pt+(hi-Math.min(hi,Math.max(lo,v)))/(hi-lo)*(H-pt-pb);
  let o=`<line x1="${pl}" x2="${W-10}" y1="${Y(7/24)}" y2="${Y(7/24)}" stroke="var(--mute)" stroke-dasharray="5 4"/>`;
  o+=`<path d="${P.map((q,i)=>(i?'L':'M')+X(q[0]).toFixed(1)+' '+Y(q[1]).toFixed(1)).join('')}" fill="none" stroke="var(--k4)" stroke-width="2.5"/>`;
  for(const v of [.25,7/24,.33])o+=`<text x="${pl-6}" y="${Y(v)+4}" text-anchor="end" font-size="11" fill="currentColor">${(v*100).toFixed(v===7/24?1:0)}%</text>`;
  const lab=v=>v>=1e6?(v/1e6)+'M':v>=1e3?(v/1e3)+'k':String(v);
  for(let e=Math.ceil(lx);e<=Math.floor(hx);e++)if(W>=520||e%2===0)o+=`<text x="${X(10**e)}" y="${H-6}" text-anchor="middle" font-size="11" fill="currentColor">${lab(10**e)}</text>`;
  svg.style.color='var(--mute)';svg.innerHTML=o}
const svro=new ResizeObserver(()=>{drawSv();drawSp()});svro.observe($('svfig'));svro.observe($('spfig'));
$('svgo').onclick=()=>{if(svRunning){svWorker.terminate();svWorker=null;svRunning=false;$('svgo').textContent='Scan';return}svRunning=true;$('svgo').textContent='■ Stop';$('svcsv').disabled=true;svw().postMessage({type:'scan',N:+$('svN').value})};
$('spgo').onclick=()=>{$('spgo').textContent='Counting…';svw().postMessage({type:'primes',N:+$('spN').value})};
$('svcsv').onclick=()=>{if(!svData)return;const {P,K,H}=svData,names=['line','4','2','1'];let csv='n,period,ones,net_turn_degrees,kind\n';
  for(let i=0;i<P.length;i++){const n=3+2*i,kind=names[K[i]];csv+=n+','+P[i]+','+svData.O[i]+','+H[i]*90+','+(kind==='4'?'4-fold':kind==='2'?'2-fold':kind==='1'?'closed':'frieze')+'\n'}
  saveFile('antplot-kinds-odd-n-to-'+(3+2*(P.length-1))+'.csv',csv)};
let svStarted=false;
const svio=new IntersectionObserver(es=>{if(svStarted)return;for(const e of es)if(e.isIntersecting&&$('survey-sec').open){svStarted=true;$('spgo').click();if(!svData)$('svgo').click();svio.disconnect()}});svio.observe($('survey-sec'));
$('survey-sec').addEventListener('toggle',e=>{if(e.target.open&&!svStarted){svStarted=true;$('spgo').click();if(!svData)$('svgo').click();svio.disconnect()}});

/* ================= collapsible sections ================= */
let foldState={};try{foldState=JSON.parse(localStorage.getItem('antplot-folds')||'{}')}catch(e){}
const folds=[...document.querySelectorAll('details.fold,details.pfold')];
for(const d of folds){const k=d.dataset.k;if(k in foldState)d.open=foldState[k];
  d.addEventListener('toggle',()=>{foldState[k]=d.open;try{localStorage.setItem('antplot-folds',JSON.stringify(foldState))}catch(e){}
    if(d.open&&d.querySelector('#mapbox'))drawMap();if(d.open&&d.querySelector('#mx')&&cat.length)drawGrid()})}
function goto(id){const el=$(id);if(!el)return;if(id==='stage-sec'){scrollTo({top:0,behavior:'smooth'});return}const top=el.matches('details.pfold')?el.closest('details.fold'):el.querySelector('details.fold');if(top&&!top.open)top.open=true;if(el.matches('details.pfold'))el.open=true;el.scrollIntoView({behavior:'smooth',block:'start'})}
for(const a of document.querySelectorAll('nav a[href^="#"]'))a.addEventListener('click',e=>{e.preventDefault();goto(a.getAttribute('href').slice(1))});
/* ================= start ================= */
if(store.d0!=null){d0=store.d0;press($('dirs'),[...$('dirs').children].find(x=>+x.dataset.d===d0))}
$('relief').checked=!!store.relief;
setPal(store.pal||'granite');vmode=['px','chart','weave'].includes(store.vmode)?store.vmode:'px';press($('views'),[...$('views').children].find(b=>b.dataset.v===vmode));
gridSrcUI();$('wopts').hidden=vmode!=='weave';
size();
function route(first){
  const h=decodeURIComponent(location.hash.slice(1));
  if(h&&$(h)&&($(h).querySelector('details.fold')||$(h).matches('details.pfold'))){goto(h);if(first)recip(18439);return}
  const st=h?decodeState(h):null;
  if(!st){if(first)recip(18439);return}
  if(st.pal)setPal(st.pal);
  if(st.d!=null){d0=st.d;press($('dirs'),[...$('dirs').children].find(x=>+x.dataset.d===d0))}
  if(st.rep){wv.type=st.rep;press($('wrep'),[...$('wrep').children].find(x=>x.dataset.w===st.rep))}
  if(st.gap!=null){wv.gap=st.gap;$('wgap').value=st.gap;$('wgv').textContent=st.gap}
  if(st.tex!=null)$('wtex').checked=st.tex;
  if(st.view){vmode=st.view;press($('views'),[...$('views').children].find(b=>b.dataset.v===vmode));$('wopts').hidden=vmode!=='weave';wv.st=null}
  if(st.src.n)recip(st.src.n);
  else if(st.src.p){setMode('frac',false);$('fp').value=st.src.p;$('fq').value=st.src.q;run()}
  else if(st.src.bits)show({pre:new Uint8Array(0),per:st.src.bits},'Shared plate',{share:{bits:st.src.bits}});
}
const plain=!location.hash;   // no plate or section asked for
route(true);addEventListener('hashchange',()=>route(false));
/* open with the ant drawing the first plate, then start the heavier work; links, reduced motion and hidden tabs skip it */
let begun=false;const begin=()=>{if(begun)return;begun=true;pump();build(true)};
if(plain&&document.visibilityState==='visible'&&!matchMedia('(prefers-reduced-motion:reduce)').matches){setTimeout(begin,4500);traceAnt(3500,begin)}
else begin();

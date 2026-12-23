// Grid worker: uniqueness, clustering and the cluster map's axes, off the page's main thread.
// These compare every plate with every other, so a scan of a few thousand plates would otherwise pause the page.
import {uniqRaw,kmeans,pca2} from './engine.js';

onmessage=({data:m})=>{
  const {id,Z,n,D}=m;
  try{
    if(m.type==='uniq'){const u=uniqRaw(Z,n,D);postMessage({id,u},[u.buffer]);return}
    if(m.type==='cluster'){const as=kmeans(Z,n,D,m.K,m.seed),xy=pca2(Z,n,D);postMessage({id,as,xy},[as.buffer,xy.buffer]);return}
  }catch(e){postMessage({id,error:String(e&&e.message||e)})}
};

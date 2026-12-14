/* v2.10.0 alpha — independent GLB cache. No changes to archaeological geometry. */
(function(global){
'use strict';
const catalog=[
{key:'oak',local:'assets/models/trees/oak.glb',remote:'https://cdn.mint.gg/owned-artifacts/dc23d494e16be7bd24a4010be4a2c0d2c6d86efe483ed426f7488a080bd140b3',source:'https://mint.gg/free-3d-models/old-oak-tree',license:'CC0-1.0'},
{key:'linden',local:'assets/models/trees/linden.glb',remote:'https://cdn.mint.gg/owned-artifacts/7f85dccc99f7192e2d98f5a77402094e0141f8df6c4fe1b579b3ef2c591bd2b3',source:'https://mint.gg/free-3d-models/linden-tree',license:'CC0-1.0'},
{key:'hazel',local:'assets/models/trees/hazel.glb',remote:'https://cdn.mint.gg/owned-artifacts/9e365e799e6ac9d19fe53b105474a1ddd70ddf1a0f2bdbf7fd4a37929cf1c3eb',source:'https://mint.gg/free-3d-models/hazelnut-tree',license:'CC0-1.0'}];
const maxBytes=12*1024*1024;
function validateGLB(bytes){
 const d=new DataView(bytes);
 if(bytes.byteLength<20||bytes.byteLength>maxBytes||d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==bytes.byteLength)throw Error('Neplatný GLB 2.0');
 const size=d.getUint32(12,true);
 if(d.getUint32(16,true)!==0x4e4f534a||size>bytes.byteLength-20)throw Error('Neplatná GLB JSON část');
 const j=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,size)));
 if([...(j.buffers||[]),...(j.images||[])].some(x=>x.uri&&!x.uri.startsWith('data:')))throw Error('Asset musí být samostatný GLB');
 if(!(j.meshes||[]).length||j.skins?.length||j.animations?.length)throw Error('Pouze statické modely');
 return j;
}
let loaderPromise;
function ensureLoader(B){
 if(B.SceneLoader.IsPluginForExtensionAvailable('.glb'))return Promise.resolve();
 if(!loaderPromise)loaderPromise=new Promise((resolve,reject)=>{
  const el=document.createElement('script');let done=false;
  const finish=err=>{if(done)return;done=true;clearTimeout(timer);el.onload=el.onerror=null;if(err){el.remove();reject(Error(err))}else resolve()};
  const timer=setTimeout(()=>finish('Časový limit glTF loaderu'),12000);
  el.src='https://cdn.jsdelivr.net/npm/babylonjs-loaders@8.0.0/babylonjs.loaders.min.js';
  el.onload=()=>finish(B.SceneLoader.IsPluginForExtensionAvailable('.glb')?null:'glTF loader není registrován');
  el.onerror=()=>finish('glTF loader nedostupný');document.head.appendChild(el);
 }).catch(e=>{loaderPromise=null;throw e});
 return loaderPromise;
}
class AssetManager{
 constructor(B,scene,allowRemote){this.B=B;this.scene=scene;this.allowRemote=allowRemote;this.cache=new Map();this.controllers=new Set();this.dead=false;}
 async fetchGLB(url){
  if(this.dead)throw Error('Scéna uvolněna');
  const ctl=new AbortController();this.controllers.add(ctl);const timer=setTimeout(()=>ctl.abort(),16000);
  try{
   const r=await fetch(url,{signal:ctl.signal,credentials:'omit'});
   if(!r.ok||Number(r.headers.get('content-length'))>maxBytes)throw Error('GLB nedostupný nebo příliš velký');
   let bytes;
   if(r.body?.getReader){const reader=r.body.getReader(),chunks=[];let total=0;while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>maxBytes){await reader.cancel();throw Error('GLB překročil limit 12 MB')}chunks.push(value)}const a=new Uint8Array(total);let off=0;for(const c of chunks){a.set(c,off);off+=c.byteLength}bytes=a.buffer;}else bytes=await r.arrayBuffer();
   validateGLB(bytes);return bytes;
  }finally{clearTimeout(timer);this.controllers.delete(ctl)}
 }
 get(spec){
  if(!this.cache.has(spec.key)){const promise=this.load(spec).catch(e=>{this.cache.delete(spec.key);throw e});this.cache.set(spec.key,promise)}
  return this.cache.get(spec.key);
 }
 async load(spec){
  await ensureLoader(this.B);let bytes;
  let cache=null;try{cache=await global.caches?.open('vinor-botanical-v1')}catch(e){}
  try{bytes=await this.fetchGLB(spec.local)}catch(localError){
   try{const hit=await cache?.match(spec.remote);if(hit){bytes=await hit.arrayBuffer();validateGLB(bytes);}}catch(e){bytes=null;try{await cache?.delete(spec.remote)}catch(e){}}
   if(!bytes){if(!this.allowRemote()||this.dead)throw localError;bytes=await this.fetchGLB(spec.remote);try{await cache?.put(spec.remote,new Response(bytes,{headers:{'Content-Type':'model/gltf-binary'}}))}catch(e){}}
  }
  if(this.dead)throw Error('Scéna uvolněna');
  const file=new File([bytes],spec.key+'.glb',{type:'model/gltf-binary'});
  const c=await this.B.SceneLoader.LoadAssetContainerAsync('',file,this.scene,undefined,'.glb');
  if(this.dead){c.dispose();throw Error('Scéna uvolněna')}
  const triangles=c.meshes.reduce((sum,m)=>sum+(m.getTotalIndices?.()||m.getTotalVertices?.()||0)/3,0);
  if(!Number.isFinite(triangles)||triangles<1||triangles>60000){c.dispose();throw Error('Asset mimo limit 60 000 trojúhelníků')}
  return c;
 }
 dispose(){this.dead=true;for(const ctl of this.controllers)ctl.abort();for(const p of this.cache.values())p.then(c=>c.dispose()).catch(()=>{});this.cache.clear()}
}
global.VinorAssets={AssetManager,catalog,validateGLB};
})(window);
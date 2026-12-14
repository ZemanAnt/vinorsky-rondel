/* v2.10.3 – terrain surface classification; visual only. */
(function(root){
"use strict";
function surface(x,z,depth,gateDistance,path,field){
 if(depth < -0.035) return 7;
 if(path || field || (gateDistance<1.35 && Math.hypot(x,z)<65)) return 6;
 return 0;
}
function material(B,scene,k){
 const m=new B.PBRMaterial("terrain-"+k,scene);
 m.albedoColor=B.Color3.White();m.metallic=0;m.roughness=.96;
 m.backFaceCulling=false;m.useVertexColors=true;m.specularIntensity=.18;
 const n=128, data=new Uint8Array(n*n*4);
 let seed=8123+k;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
 seed=(Math.imul(seed,1664525)+1013904223)>>>0;
 const grain=seed/4294967296;
 const wave=.5+.5*Math.sin(2*Math.PI*(y*(k===7?8:3)/n+.12*Math.sin(x*2*Math.PI/n)));
 const v=Math.round(255*(.72+.16*grain+.12*wave));
 const i=4*(y*n+x);data[i]=data[i+1]=data[i+2]=v;data[i+3]=255;
 }
 m.albedoTexture=B.RawTexture.CreateRGBATexture(data,n,n,scene,true,false,B.Texture.TRILINEAR_SAMPLINGMODE);
 m.albedoTexture.anisotropicFilteringLevel=8;
 const id=k===6?"dirt":"brown_mud_dry";
 const base="https://dl.polyhaven.org/file/ph-assets/Textures/png/1k/"+id+"/"+id;
 let disposed=false;
 m.onDisposeObservable.add(()=>{disposed=true;});
 function load(suffix,linear){
  return new Promise((resolve,reject)=>{
   let t,done=false;
   const finish=err=>{if(done)return;done=true;clearTimeout(timer);if(err||disposed){t?.dispose();reject(Error(err||"Disposed"));}else resolve(t);};
   const timer=setTimeout(()=>finish("Timeout"),15000);
   try{t=new B.Texture(base+suffix,scene,false,false,B.Texture.TRILINEAR_SAMPLINGMODE,()=>Promise.resolve().then(()=>finish()),()=>Promise.resolve().then(()=>finish("Texture unavailable")));t.gammaSpace=!linear;t.anisotropicFilteringLevel=8;}catch(e){finish(e.message);}
  });
 }
 void Promise.allSettled([load("_diff_1k.png",false),load("_nor_gl_1k.png",true),load("_rough_1k.png",true)]).then(results=>{
  if(disposed){for(const r of results)if(r.status==="fulfilled")r.value.dispose();return;}
  const [color,normal,rough]=results;
  if(color.status==="fulfilled"){m.albedoTexture?.dispose();m.albedoTexture=color.value;}
  if(normal.status==="fulfilled"){m.bumpTexture=normal.value;m.bumpTexture.level=.65;}
  if(rough.status==="fulfilled"){m.metallicTexture=rough.value;m.metallic=0;m.roughness=1;m.useRoughnessFromMetallicTextureGreen=true;m.useRoughnessFromMetallicTextureAlpha=false;m.useMetallnessFromMetallicTextureBlue=false;}
  m.metadata={terrainAsset:id,loaded:results.map(r=>r.status==="fulfilled")};
  root.dispatchEvent(new Event("vinor-terrain-ready"));
 });
 return m;
}
root.VinorTerrain=Object.freeze({surface,material,version:"2.10.3"});
})(typeof window!=="undefined"?window:globalThis);

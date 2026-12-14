/* v2.10.2 – terrain surface classification; visual only. */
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
 return m;
}
root.VinorTerrain=Object.freeze({surface,material,version:"2.10.2"});
})(typeof window!=="undefined"?window:globalThis);

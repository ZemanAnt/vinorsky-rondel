/* v3.1.0 – terrain surface classification; visual only. */
(function(root){
"use strict";
function surface(x,z,depth,gateDistance,path,field){
 const edge=.5+.25*Math.sin(x*4.1+z*2.7)+.25*Math.sin(z*7.3-x*3.2);
 if(depth < -0.025-edge*.045) return 7;
 if(path || field || (gateDistance<1.05+edge*.65 && Math.hypot(x,z)<65)) return 6;
 return 0;
}
function noise(x,z){const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz;const h=(a,b)=>{let n=Math.imul(a,374761393)+Math.imul(b,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295};const u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);return (h(ix,iz)*(1-u)+h(ix+1,iz)*u)*(1-v)+(h(ix,iz+1)*(1-u)+h(ix+1,iz+1)*u)*v}
function tint(x,z,depth=0,gateDistance=100){
 const broad=noise(x*.09,z*.09),medium=noise(x*.65,z*.65),fine=noise(x*4,z*4);
 const edge=Math.max(0,1-Math.abs(gateDistance-1.35)/.8);
 const shade=.79+.16*broad+.09*medium+.035*fine-.035*edge;
 const soil=Math.min(1,Math.max(0,-depth*2));
 return [shade*(1+.035*soil),shade*(1-.055*soil-.025*edge),shade*(1-.10*soil-.045*edge)];
}
function material(B,scene,k){
 const m=new B.PBRMaterial("terrain-"+k,scene);
 m.albedoColor=B.Color3.White();m.metallic=0;m.roughness=.96;
 m.backFaceCulling=false;m.useVertexColors=true;m.specularIntensity=.18;
 const n=256, data=new Uint8Array(n*n*4), normal=new Uint8Array(n*n*4), heights=new Float32Array(n*n);
 let seed=8123+k;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
 seed=(Math.imul(seed,1664525)+1013904223)>>>0;
 const grain=seed/4294967296;
 const wave=.5+.5*Math.sin(2*Math.PI*(y*(k===7?8:3)/n+.12*Math.sin(x*2*Math.PI/n)));
 const relief=.45*noise(x/13,y/13)+.25*noise(x/4,y/4)+.20*grain+.10*wave; heights[y*n+x]=relief; const v=Math.round(255*(.59+.40*relief));
 const i=4*(y*n+x);data[i]=data[i+1]=data[i+2]=v;data[i+3]=255;
 }
 m.albedoTexture=B.RawTexture.CreateRGBATexture(data,n,n,scene,true,false,B.Texture.TRILINEAR_SAMPLINGMODE);
 m.albedoTexture.anisotropicFilteringLevel=8;
 const H=(x,y)=>heights[((y+n)%n)*n+(x+n)%n];for(let y=0;y<n;y++)for(let x=0;x<n;x++){const dx=(H(x-1,y)-H(x+1,y))*.9,dy=(H(x,y-1)-H(x,y+1))*.9,L=Math.hypot(dx,dy,1),i=4*(y*n+x);normal[i]=128+127*dx/L;normal[i+1]=128+127*dy/L;normal[i+2]=128+127/L;normal[i+3]=255;}m.bumpTexture=B.RawTexture.CreateRGBATexture(normal,n,n,scene,true,false,B.Texture.TRILINEAR_SAMPLINGMODE);m.bumpTexture.gammaSpace=false;m.bumpTexture.level=.65;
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
  if(normal.status==="fulfilled"){m.bumpTexture?.dispose();m.bumpTexture=normal.value;m.bumpTexture.level=.65;}
  if(rough.status==="fulfilled"){m.metallicTexture=rough.value;m.metallic=0;m.roughness=1;m.useRoughnessFromMetallicTextureGreen=true;m.useRoughnessFromMetallicTextureAlpha=false;m.useMetallnessFromMetallicTextureBlue=false;}
  m.metadata={terrainAsset:id,loaded:results.map(r=>r.status==="fulfilled")};
  root.dispatchEvent(new Event("vinor-terrain-ready"));
 });
 return m;
}
function details({grass,ground,ditch,gateXY,landscapePath,field,quality,blob,rgb}){
 let seed=10527;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const count=quality==="mobile"?180:quality==="high"?1300:650;
 for(let i=0;i<count;i++){
 const a=rnd()*Math.PI*2,r=8+Math.sqrt(rnd())*62,x=Math.cos(a)*r,z=Math.sin(a)*r;
 if(ditch(x,z)<-.08||field(x,z)||(x<-38&&x>-80&&z>-40&&z<8))continue;
 const y=ground(x,z)+.012,sz=.025+rnd()*.075;
 if(landscapePath(x,z)||gateXY(x,z)<1.5&&r<62||rnd()<.34){blob(grass,x,y,z,sz,sz*.42,sz*.73,rgb(["817966","9c8b72","706d60"][i%3]),2,5,2);continue;}
 const dx=Math.cos(a)*sz,dz=Math.sin(a)*sz,col=rgb(["887044","a58b50","75613a"][i%3]);
 grass.tri([x-dx,y,z-dz],[x+dz,y+.018,z-dx],[x+dx,y,z+dz],col,2,[0,1,0]);
 grass.tri([x-dx,y,z-dz],[x+dx,y,z+dz],[x-dz,y+.009,z+dx],col,2,[0,1,0]);
 }
}
function meadow({grass,ground,ditch,gateXY,landscapePath,field,quality,rgb}){
 let seed=10631;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const count=quality==="mobile"?180:quality==="high"?1200:600;
 for(let i=0;i<count;i++){
 const a=rnd()*Math.PI*2,r=29+Math.sqrt(rnd())*42,x=Math.cos(a)*r,z=Math.sin(a)*r;
 if(ditch(x,z)<-.03||field(x,z)||landscapePath(x,z)||gateXY(x,z)<2.4&&r<65||(x<-38&&x>-80&&z>-40&&z<8))continue;
 for(let j=0;j<5;j++){
 const xx=x+(rnd()-.5)*.45,zz=z+(rnd()-.5)*.45,y=ground(xx,zz),t=rnd()*Math.PI*2,h=.18+rnd()*.44,w=.012+rnd()*.018,dx=Math.cos(t)*w,dz=Math.sin(t)*w,bx=Math.sin(t)*h*.35,bz=-Math.cos(t)*h*.35;
 const col=rgb(["647a3c","83934b","a6a16a"][j%3]);
 const p=[xx-dx,y,zz-dz],q=[xx+dx,y,zz+dz],u=[xx+bx*.3-dx*.65,y+h*.55,zz+bz*.3-dz*.65],v=[xx+bx*.3+dx*.65,y+h*.55,zz+bz*.3+dz*.65];
 grass.tri(p,q,v,col,5,[0,1,0]);grass.tri(p,v,u,col,5,[0,1,0]);grass.tri(u,v,[xx+bx,y+h,zz+bz],col,5,[0,1,0]);
 }
 }
}
root.VinorTerrain=Object.freeze({surface,tint,noise,material,details,meadow,version:"3.1.0"});
})(typeof window!=="undefined"?window:globalThis);

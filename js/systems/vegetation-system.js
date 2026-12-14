/* v2.10.0 alpha — replace individual trees, keep fallbacks until each GLB succeeds. */
(function(global){
'use strict';
class VegetationSystem{
 constructor(B,scene,shadow,allowRemote){this.B=B;this.scene=scene;this.shadow=shadow;this.manager=new global.VinorAssets.AssetManager(B,scene,allowRemote);this.nodes=new Map();this.active=new Set();this.generation=0;this.dead=false;this.visible=true}
 clear(){this.generation++;for(const root of this.nodes.values())this.remove(root);this.nodes.clear();this.active.clear()}
 remove(root){for(const m of root.getChildMeshes())this.shadow.removeShadowCaster(m,false);root.dispose(false,false)}
 create(container,point){
  const B=this.B,root=new B.TransformNode('asset-tree-'+point.slot,this.scene);
  try{
   const entries=container.instantiateModelsToScene(n=>'tree-'+point.slot+'-'+n,false,{doNotInstantiate:false});
   for(const node of entries.rootNodes)node.parent=root;
   root.computeWorldMatrix(true);for(const mesh of root.getChildMeshes())mesh.computeWorldMatrix(true);
   const bounds=root.getHierarchyBoundingVectors(true);
   const h=bounds.max.y-bounds.min.y;
   if(!Number.isFinite(h)||h<.01)throw Error('Neplatná výška GLB');
   const scale=point.h/h,center=new B.Vector3((bounds.min.x+bounds.max.x)/2,bounds.min.y,(bounds.min.z+bounds.max.z)/2);
   const pivot=new B.TransformNode('asset-pivot-'+point.slot,this.scene);pivot.parent=root;
   for(const n of entries.rootNodes)n.parent=pivot;
   pivot.position.copyFrom(center.scale(-1));root.scaling.setAll(scale);root.rotation.y=point.rot;root.position.set(point.x,point.y,point.z);
   for(const m of root.getChildMeshes()){m.receiveShadows=true;m.isPickable=false;m.renderingGroupId=1;if(m.getTotalVertices()>0)this.shadow.addShadowCaster(m,false)}
   root.setEnabled(this.visible);return root;
  }catch(e){this.remove(root);throw e}
 }
 async rebuild(points,onChange){
  this.clear();const generation=this.generation;let failures=0;
  onChange(0,points.length,0);
  for(const spec of global.VinorAssets.catalog){
   const selected=points.filter(p=>p.species===spec.key);if(!selected.length)continue;
   if(this.dead||generation!==this.generation)return;
   try{
    const c=await this.manager.get(spec);
    if(this.dead||generation!==this.generation)return;
    for(const point of selected){try{const root=this.create(c,point);this.nodes.set(point.slot,root);this.active.add(point.slot)}catch(e){failures++;console.warn('GLB instance',e)}}
   }catch(e){if(this.dead||generation!==this.generation)return;failures+=selected.length;console.warn('GLB',spec.key,e)}
   if(this.dead||generation!==this.generation)return;onChange(this.active.size,points.length,failures)
  }
 }
 setVisible(value){if(value===this.visible)return;this.visible=value;for(const n of this.nodes.values())n.setEnabled(value)}
 dispose(){this.dead=true;this.clear();this.manager.dispose()}
}
global.VinorVegetation={VegetationSystem};
})(window);
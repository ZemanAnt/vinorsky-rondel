import {mkdir,writeFile} from 'node:fs/promises';
const ids=['bark_brown_01','brown_mud_dry','roof_thatch'];
let failed=0;
for(const id of ids){
 try{
 const api=await fetch('https://api.polyhaven.com/files/'+id,{signal:AbortSignal.timeout(20000)});
 if(!api.ok)throw Error('Asset HTTP '+api.status);
 const files=await api.json();
 const maps=[['diff','diff'],['nor_gl','nor_gl'],['rough','rough']];
 const staged=[];
 for(const [key,suffix] of maps){
 const url=files[key]?.['1k']?.png?.url;
 if(!url||!url.startsWith('https://'))throw Error('Missing '+key);
 const r=await fetch(url,{signal:AbortSignal.timeout(30000)});
 if(!r.ok)throw Error('HTTP '+r.status);
 const b=Buffer.from(await r.arrayBuffer());
 if(b.length<24||b.length>16*1024*1024||b.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw Error('Invalid PNG');
 staged.push([suffix,b]);
 }
 const dir='assets/textures/architecture/'+id;
 await mkdir(dir,{recursive:true});
 for(const [suffix,b] of staged)await writeFile(dir+'/'+id+'_'+suffix+'_1k.png',b);
 console.log('Installed',id);
 }catch(e){failed++;console.error(id,e.message);}
}
process.exitCode=failed?1:0;

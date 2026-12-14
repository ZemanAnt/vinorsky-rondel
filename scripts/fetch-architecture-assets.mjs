import {mkdir,writeFile} from 'node:fs/promises';
const ids=['bark_brown_01','brown_mud_dry','roof_thatch'];
const catalog=await fetch('https://api.polyhaven.com/assets?t=textures').then(r=>r.json());
let failed=0;
for(const id of ids){
 try{
 const source=id==='roof_thatch'?Object.keys(catalog).find(k=>/thatch/i.test(k)):id;
 if(!source)throw Error('No verified thatch asset');
 const api=await fetch('https://api.polyhaven.com/files/'+source,{signal:AbortSignal.timeout(20000)});
 if(!api.ok)throw Error('Asset HTTP '+api.status);
 const files=await api.json();
 const maps=[['diff','diff'],['nor_gl','nor_gl'],['rough','rough']];
 const staged=[];
 for(const [key,suffix] of maps){
 const actual=Object.keys(files).find(k=>k.toLowerCase()===key||k.toLowerCase().endsWith('_'+key)|| (key==='diff'&&/diffuse|albedo|base.?color/i.test(k)));
 const variants=files[actual]?.['1k'];
 console.log(id,key,'available:',Object.keys(files),'formats:',Object.keys(variants||{}));
 const url=variants?.png?.url||variants?.jpg?.url||variants?.jpeg?.url;
 const ext=variants?.png?.url?'png':'jpg';
 if(!url||!url.startsWith('https://'))throw Error('Missing '+key);
 const r=await fetch(url,{signal:AbortSignal.timeout(30000)});
 if(!r.ok)throw Error('HTTP '+r.status);
 const b=Buffer.from(await r.arrayBuffer());
 if(b.length<24||b.length>16*1024*1024||(ext==='png'?b.subarray(0,8).toString('hex')!=='89504e470d0a1a0a':b.subarray(0,2).toString('hex')!=='ffd8'))throw Error('Invalid PNG');
 staged.push([suffix,b,ext]);
 }
 const dir='assets/textures/architecture/'+id;
 await mkdir(dir,{recursive:true});
 for(const [suffix,b,ext] of staged)await writeFile(dir+'/'+id+'_'+suffix+'_1k.'+ext,b);
 console.log('Installed',id);
 }catch(e){failed++;console.error(id,e.message);}
}
process.exitCode=failed?1:0;

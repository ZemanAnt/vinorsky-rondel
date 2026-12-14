import {mkdir,writeFile} from 'node:fs/promises';
import {dirname} from 'node:path';
const catalog=[
  {
    "key": "oak",
    "local": "assets/models/trees/oak.glb",
    "remote": "https://cdn.mint.gg/owned-artifacts/dc23d494e16be7bd24a4010be4a2c0d2c6d86efe483ed426f7488a080bd140b3"
  },
  {
    "key": "linden",
    "local": "assets/models/trees/linden.glb",
    "remote": "https://cdn.mint.gg/owned-artifacts/7f85dccc99f7192e2d98f5a77402094e0141f8df6c4fe1b579b3ef2c591bd2b3"
  },
  {
    "key": "hazel",
    "local": "assets/models/trees/hazel.glb",
    "remote": "https://cdn.mint.gg/owned-artifacts/9e365e799e6ac9d19fe53b105474a1ddd70ddf1a0f2bdbf7fd4a37929cf1c3eb"
  }
];
let failed=0;
for(const a of catalog){try{const r=await fetch(a.remote,{signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('HTTP '+r.status);const b=Buffer.from(await r.arrayBuffer());if(b.length<20||b.length>12*1024*1024||b.readUInt32LE(0)!==0x46546c67||b.readUInt32LE(4)!==2||b.readUInt32LE(8)!==b.length)throw Error('Invalid GLB');const n=b.readUInt32LE(12);if(n>b.length-20||b.readUInt32LE(16)!==0x4e4f534a)throw Error('Invalid JSON chunk');const j=JSON.parse(b.subarray(20,20+n).toString());if(!j.meshes?.length||j.animations?.length||j.skins?.length||[...(j.buffers||[]),...(j.images||[])].some(x=>x.uri&&!x.uri.startsWith('data:')))throw Error('Unsupported asset');await mkdir(dirname(a.local),{recursive:true});await writeFile(a.local,b);console.log(a.local,b.length);}catch(e){failed++;console.error(a.key,e.message);}}
process.exitCode=failed?1:0;

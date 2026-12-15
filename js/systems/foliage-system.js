/* v3.7.0 — realistická procedurální vegetace pro původní WebGL renderer.
   Stromy: větvená kůra s hladkými normálami + listové karty s alfa maskou (atlas kreslený za běhu).
   Formát vrcholu shodný s enginem: pozice(3) normála(3) barva(3) druh(1).
   Listová karta: druh 20..20.95 (zlomek = otevřenost koruny / AO), barva.rg = UV atlasu, barva.b = odstín. */
(function(global){
'use strict';
const PI=Math.PI,VERSION='3.11.0';
function rng(seed){let a=(seed>>>0)||1;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const perp=d=>norm(cross(d,Math.abs(d[1])>.92?[1,0,0]:[0,1,0]));
function rotate(v,k,a){const c=Math.cos(a),s=Math.sin(a);return add(add(mul(v,c),mul(cross(k,v),s)),mul(k,dot(k,v)*(1-c)))}
function vtx(o,p,n,c,k){o.push(p[0],p[1],p[2],n[0],n[1],n[2],c[0],c[1],c[2],k)}
function randUnit(R){const z=R()*2-1,a=R()*2*PI,r=Math.sqrt(1-z*z);return[r*Math.cos(a),z,r*Math.sin(a)]}

/* ---------- Atlas listů (2×2 dlaždice: dub, lípa, líska, hustý shluk) ---------- */
let atlasCache=null;
const LEAF={
 oak:t=>{const e=Math.pow(Math.sin(PI*Math.pow(t,.9)),.85)*(.5+.55*t);return e*(.58+.42*Math.abs(Math.sin(t*PI*4.6+.35)))},
 linden:t=>Math.pow(Math.sin(PI*Math.pow(t,.55)),.8)*(1+.2*Math.exp(-t*9))*(1+.03*Math.sin(t*75)),
 hazel:t=>Math.pow(Math.sin(PI*Math.pow(t,.65)),.75)*(1+.05*Math.abs(Math.sin(t*58)))
};
function hsl(h,s,l,a=1){return'hsla('+h.toFixed(1)+','+s.toFixed(1)+'%,'+clamp(l,2,96).toFixed(1)+'%,'+a+')'}
function leafPath(shape,L,W,asym){const p=new Path2D(),N=30,pet=L*.13,f=LEAF[shape],right=[],left=[];for(let k=0;k<=N;k++){const t=k/N,w=W*L*f(t),y=-(pet+t*L);right.push([w,y]);left.push([-w*asym,y])}p.moveTo(0,-pet);for(const q of right)p.lineTo(q[0],q[1]);for(let k=left.length-1;k>=0;k--)p.lineTo(left[k][0],left[k][1]);p.closePath();return{p,pet}}
function drawLeaf(g,x,y,ang,L,W,shape,col,R,fine){
 g.save();g.translate(x,y);g.rotate(ang+PI/2);
 const{p,pet}=leafPath(shape,L,W,shape==='linden'?1.1:1+(R()-.5)*.08);
 const gr=g.createLinearGradient(0,-pet,0,-pet-L);gr.addColorStop(0,hsl(col[0]+4,col[1]-4,col[2]-5));gr.addColorStop(.45,hsl(col[0],col[1],col[2]+3));gr.addColorStop(1,hsl(col[0]-3,col[1],col[2]));
 g.fillStyle=gr;g.fill(p);
 if(fine){g.save();g.clip(p);g.fillStyle='rgba(8,18,0,'+(.10+R()*.1).toFixed(2)+')';g.fillRect(-L,-L*1.6,L,L*1.7);
  g.strokeStyle=hsl(col[0]-8,col[1]-12,col[2]+20,.55);g.lineWidth=Math.max(1,L*.022);g.beginPath();g.moveTo(0,-pet);g.lineTo(0,-pet-L*.96);g.stroke();
  g.strokeStyle=hsl(col[0]-6,col[1]-10,col[2]+14,.28);g.lineWidth=Math.max(.7,L*.012);g.beginPath();
  for(let v=1;v<7;v++){const t=v/7.5,yy=-pet-t*L,w=W*L*LEAF[shape](Math.min(1,t+.09));g.moveTo(0,yy);g.lineTo(w*.92,yy-L*.1);g.moveTo(0,yy);g.lineTo(-w*.92,yy-L*.1)}g.stroke();
  g.fillStyle='rgba(255,255,230,'+(.03+R()*.05).toFixed(2)+')';g.fillRect(0,-L*1.6,L,L*1.7);g.restore();}
 g.strokeStyle='rgba(78,70,40,.9)';g.lineWidth=Math.max(1,L*.03);g.beginPath();g.moveTo(0,0);g.lineTo(0,-pet);g.stroke();
 g.restore();
}
function stemLine(R,x,y,a,len,n,curv){const pts=[[x,y]];for(let i=0;i<n;i++){a+=(R()-.5)*curv;x+=Math.cos(a)*len/n;y+=Math.sin(a)*len/n;pts.push([x,y])}return pts}
function strokeStem(g,pts,w0,w1){for(let i=1;i<pts.length;i++){g.lineWidth=lerp(w0,w1,i/pts.length);g.beginPath();g.moveTo(pts[i-1][0],pts[i-1][1]);g.lineTo(pts[i][0],pts[i][1]);g.stroke()}}
function along(pts,t){const s=t*(pts.length-1),i=Math.min(pts.length-2,Math.floor(s)),f=s-i,a=pts[i],b=pts[i+1];return{x:lerp(a[0],b[0],f),y:lerp(a[1],b[1],f),ang:Math.atan2(b[1]-a[1],b[0]-a[0])}}
function paintTwigTile(g,S,sp,R){
 const cfg=[{shape:'oak',L:[44,70],W:.34,hue:[86,102],sat:[30,46],lit:[17,28]},{shape:'linden',L:[46,66],W:.46,hue:[74,90],sat:[40,54],lit:[24,34]},{shape:'hazel',L:[46,68],W:.44,hue:[80,96],sat:[36,48],lit:[22,31]}][sp];
 g.lineCap='round';g.strokeStyle='#4d3d2a';
 const main=stemLine(R,S*.5,S*.985,-PI/2+(R()-.5)*.25,S*.8,8,.18);strokeStem(g,main,7,2);
 const stems=[main],leaves=[];
 const nl=sp===0?6:7;
 for(let i=0;i<nl;i++){const t=.18+.66*i/(nl-1),q=along(main,t),side=i%2?1:-1,a=q.ang+side*(.55+R()*.45),len=S*(.2+R()*.13)*(1-t*.45);let lat=stemLine(R,q.x,q.y,a,len,4,.3);lat=lat.map(p=>[clamp(p[0],62,S-62),clamp(p[1],62,S-50)]);g.lineWidth=3;strokeStem(g,lat,3.2,1.1);stems.push(lat)}
 const col=()=>{let l=lerp(cfg.lit[0],cfg.lit[1],R());if(R()<.06)l+=8;return[lerp(cfg.hue[0],cfg.hue[1],R())-(R()<.04?18:0),lerp(cfg.sat[0],cfg.sat[1],R()),l]};
 const len=()=>lerp(cfg.L[0],cfg.L[1],R());
 for(const s of stems){const isMain=s===main;
  if(sp===0){const tip=along(s,1);const n=4+Math.floor(R()*3);for(let k=0;k<n;k++)leaves.push([tip.x,tip.y,tip.ang+(k/(n-1)-.5)*2.4+(R()-.5)*.3,len()]);for(let t=isMain?.3:.35;t<.9;t+=.22){const q=along(s,t);leaves.push([q.x,q.y,q.ang+(R()<.5?1:-1)*(.6+R()*.6),len()*.85])}}
  else{let side=1;for(let t=isMain?.12:.25;t<=1.001;t+=isMain?.085:.17){const q=along(s,t);side=-side;leaves.push([q.x,q.y,q.ang+side*(sp===1?.95+R()*.4:.7+R()*.45)+(sp===1?.25:0),len()*(.75+.25*t)])}const tip=along(s,1);leaves.push([tip.x,tip.y,tip.ang+(R()-.5)*.3,len()])}
 }
 for(let i=leaves.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[leaves[i],leaves[j]]=[leaves[j],leaves[i]]}
 for(const l of leaves)drawLeaf(g,l[0],l[1],l[2],l[3],cfg.W,cfg.shape,col(),R,true);
}
function paintClumpTile(g,S,R){
 const cx=S*.5,cy=S*.5,R0=S*.43,ph=R()*6,ph2=R()*6,rad=a=>R0*(.8+.12*Math.sin(3*a+ph)+.08*Math.sin(7*a+ph2));
 g.lineCap='round';g.strokeStyle='rgba(60,48,34,.9)';
 for(let i=0;i<9;i++){const a=-PI/2+(R()-.5)*2.6,pts=stemLine(R,cx,cy+R0*.75,a,rad(a)*.9,4,.4);g.lineWidth=3;strokeStem(g,pts,4,1)}
 const items=[];
 for(let i=0;i<1100;i++){const a=R()*2*PI,rr=Math.sqrt(R()),r=rad(a)*rr;let x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r*.92;
  const hole=Math.sin(x*.045+ph)*Math.sin(y*.05+ph2)+Math.sin(x*.11-y*.07+ph*2)*.5;if(hole>.8&&rr<.85)continue;
  const shade=clamp(rr*.55+(1-y/S)*.55-.1+(R()-.5)*.15,0,1);items.push([x,y,a,shade])}
 items.sort((p,q)=>p[3]-q[3]);
 for(const it of items){const l=10+it[3]*22+(R()-.5)*4;drawLeaf(g,it[0],it[1],it[2]+(R()-.5)*1.6,20+R()*16,.42,R()<.5?'hazel':'linden',[82+R()*14,34+R()*14,l],R,false)}
}

function blade(g,x,y,len,lean,w,col,R){const N=9,tipx=x+lean*len,cx=x+lean*len*.25,cy=y-len*.55,L=[],Rr=[];for(let k=0;k<=N;k++){const t=k/N,mt=1-t,px=mt*mt*x+2*mt*t*cx+t*t*tipx,py=mt*mt*y+2*mt*t*cy+t*t*(y-len*(1-Math.abs(lean)*.25)),ww=w*(1-t)*(1-t*.15);L.push([px-ww,py]);Rr.push([px+ww,py])}g.beginPath();g.moveTo(L[0][0],L[0][1]);for(const q of L)g.lineTo(q[0],q[1]);for(let k=Rr.length-1;k>=0;k--)g.lineTo(Rr[k][0],Rr[k][1]);g.closePath();const gr=g.createLinearGradient(0,y,0,y-len);gr.addColorStop(0,hsl(col[0]+6,col[1]-6,col[2]-9));gr.addColorStop(.6,hsl(col[0],col[1],col[2]));gr.addColorStop(1,hsl(col[0]-8,col[1]-4,col[2]+8));g.fillStyle=gr;g.fill()}
const gauss=R=>(R()+R()+R()-1.5)/1.5;
function grassCol(R,dry){if(R()<dry)return[46+R()*12,28+R()*14,42+R()*14];return[84+R()*22,34+R()*22,20+R()*17]}
function paintGrassTile(g,S,R,n,hMin,hMax,dry,flat=false){const bl=[];for(let i=0;i<n;i++){const x=flat?S*(.04+.92*R()):clamp(S*.5+gauss(R)*S*.27,S*.08,S*.92),len=S*lerp(hMin,hMax,Math.pow(R(),flat?1.6:.8)),lean=flat?(R()-.5)*.45:(x-S*.5)/S*.9+(R()-.5)*.35;bl.push([x,len,lean,lerp(3.5,8,R()),grassCol(R,dry)])}bl.sort((a,b)=>a[4][2]-b[4][2]);for(const b of bl)blade(g,b[0],S*.995,b[1],b[2],b[3],b[4],R)}
function flowerHead(g,x,y,type,R){
 if(type===0){g.fillStyle='#e8c41e';for(let k=0;k<5;k++){const a=k*1.2566;g.beginPath();g.ellipse(x+Math.cos(a)*6,y+Math.sin(a)*6,6,4.5,a,0,7);g.fill()}g.fillStyle='#b88a10';g.beginPath();g.arc(x,y,3,0,7);g.fill()}
 else if(type===1){for(let k=0;k<26;k++){const a=R()*7,r=Math.sqrt(R())*17;g.fillStyle=R()<.5?'#f1ede0':'#e4dcc8';g.beginPath();g.arc(x+Math.cos(a)*r,y+Math.sin(a)*r*.45,3.2,0,7);g.fill()}}
 else if(type===2){g.fillStyle='#3d4d22';g.beginPath();g.arc(x,y+5,7,0,7);g.fill();g.strokeStyle='#8a4fa0';g.lineWidth=2;for(let k=0;k<16;k++){const a=-PI+k/15*PI;g.beginPath();g.moveTo(x,y+2);g.lineTo(x+Math.cos(a)*12,y+Math.sin(a)*12-2);g.stroke()}}
 else if(type===3){g.fillStyle='#6e74c8';for(let k=0;k<3;k++){const yy=y+k*16,xx=x+(k%2?7:-7);g.beginPath();g.moveTo(xx-7,yy-8);g.quadraticCurveTo(xx-9,yy+6,xx-3,yy+8);g.lineTo(xx+3,yy+8);g.quadraticCurveTo(xx+9,yy+6,xx+7,yy-8);g.closePath();g.fill()}}
 else if(type===4){g.fillStyle='#fbfbf4';for(let k=0;k<14;k++){const a=k*.4488;g.beginPath();g.ellipse(x+Math.cos(a)*9,y+Math.sin(a)*9,7,2.4,a,0,7);g.fill()}g.fillStyle='#e7b81f';g.beginPath();g.arc(x,y,4.5,0,7);g.fill()}
 else{for(let k=0;k<18;k++){const a=R()*7,r=R()*8;g.fillStyle=R()<.5?'#d68aa0':'#efd8de';g.beginPath();g.arc(x+Math.cos(a)*r,y+Math.sin(a)*r,3,0,7);g.fill()}}}
function paintFlowerTile(g,S,R){paintGrassTile(g,S,R,85,.22,.62,.12);const fl=[];for(let i=0;i<11;i++){const x=clamp(S*.5+gauss(R)*S*.3,S*.12,S*.88),h=S*lerp(.35,.86,R());fl.push([x,h,Math.floor(R()*6),(R()-.5)*.25])}
 for(const f of fl){const tx=f[0]+f[3]*f[1],ty=S*.995-f[1];g.strokeStyle=hsl(88,34,30);g.lineWidth=2.6;g.beginPath();g.moveTo(f[0],S*.995);g.quadraticCurveTo(f[0]+f[3]*f[1]*.2,S-f[1]*.6,tx,ty);g.stroke();g.fillStyle=hsl(90,32,28);g.beginPath();g.ellipse(f[0]+f[3]*f[1]*.15,S-f[1]*.35,10,3,f[3]-.6,0,7);g.fill();flowerHead(g,tx,ty,f[2],R)}
 paintGrassTile(g,S,R,25,.12,.3,.1)}
function paintCerealTile(g,S,R){paintGrassTile(g,S,R,22,.15,.4,.55);const st=[];for(let i=0;i<17;i++)st.push([clamp(S*.5+gauss(R)*S*.26,S*.1,S*.9),S*lerp(.62,.93,R()),(R()-.5)*.18]);st.sort(()=>R()-.5);
 for(const s of st){const x=s[0],h=s[1],tx=x+s[2]*h,ty=S*.995-h;g.strokeStyle=hsl(44,42,52);g.lineWidth=3.2;g.beginPath();g.moveTo(x,S*.995);g.quadraticCurveTo(x+s[2]*h*.3,S-h*.5,tx,ty+72);g.stroke();
  g.fillStyle=hsl(50,40,46);g.beginPath();g.moveTo(x+s[2]*h*.25,S-h*.35);g.quadraticCurveTo(x+s[2]*h*.25+28*(R()<.5?1:-1),S-h*.42,x+s[2]*h*.25+44*(R()<.5?1:-1),S-h*.25);g.lineTo(x+s[2]*h*.25+3,S-h*.33);g.fill();
  const ang=Math.atan2(-72,-s[2]*30);for(let k=0;k<9;k++){const t=k/9,ex=tx+(ty+72-ty)*0+s[2]*8*t,ey=ty+72-t*72,side=k%2?1:-1;g.fillStyle=hsl(42+R()*6,52,46+R()*12);g.beginPath();g.ellipse(ex+side*3.5,ey,4.6,8,side*.35,0,7);g.fill();g.strokeStyle=hsla2(44,45,62,.8);g.lineWidth=1;g.beginPath();g.moveTo(ex+side*4,ey-5);g.lineTo(ex+side*(10+R()*6),ey-36-R()*18);g.stroke()}}}
function hsla2(h,s,l,a){return hsl(h,s,l,a)}
function paintTallTile(g,S,R){paintGrassTile(g,S,R,95,.45,.98,.3);for(let i=0;i<9;i++){const x=clamp(S*.5+gauss(R)*S*.3,S*.1,S*.9),h=S*lerp(.7,.97,R()),lean=(R()-.5)*.2,tx=x+lean*h,ty=S*.995-h;g.strokeStyle=hsl(48,30,48);g.lineWidth=2;g.beginPath();g.moveTo(x,S*.995);g.quadraticCurveTo(x+lean*h*.3,S-h*.5,tx,ty);g.stroke();
 for(let k=0;k<14;k++){const t=k/14,px=tx-lean*h*.15*t,py=ty+t*h*.28,d=(k%2?1:-1)*(10+R()*16)*(1-t*.5);g.strokeStyle=hsla2(i%3?40:330,i%3?30:18,i%3?55:42,.9);g.lineWidth=1.2;g.beginPath();g.moveTo(px,py);g.lineTo(px+d,py-8-R()*10);g.stroke();g.fillStyle=hsla2(i%3?42:320,30,i%3?60:40,.9);g.beginPath();g.ellipse(px+d,py-8,2.4,4,0,0,7);g.fill()}}}
function atlas(){
 if(atlasCache)return atlasCache;
 const S=512,NW=S*4,NH=S*2,N=NW;let data;
 try{
  const cv=document.createElement('canvas');cv.width=NW;cv.height=NH;const g=cv.getContext('2d',{willReadFrequently:true});const R=rng(37011);
  for(let t=0;t<8;t++){const ox=(t%4)*S,oy=Math.floor(t/4)*S;g.save();g.beginPath();g.rect(ox+4,oy+4,S-8,S-8);g.clip();g.translate(ox,oy);if(t<3)paintTwigTile(g,S,t,R);else if(t===3)paintClumpTile(g,S,R);else if(t===4)paintGrassTile(g,S,R,240,.22,.9,.05,true);else if(t===5)paintFlowerTile(g,S,R);else if(t===6)paintCerealTile(g,S,R);else paintTallTile(g,S,R);g.restore()}
  const img=g.getImageData(0,0,NW,NH);data=new Uint8Array(img.data.buffer.slice(0));
  for(let t=0;t<8;t++){const ox=(t%4)*S,oy=Math.floor(t/4)*S;let r=0,gg=0,b=0,n=0;for(let y=oy;y<oy+S;y+=2)for(let x=ox;x<ox+S;x+=2){const i=4*(y*N+x);if(data[i+3]>200){r+=data[i];gg+=data[i+1];b+=data[i+2];n++}}n=n||1;r/=n;gg/=n;b/=n;
   for(let y=oy;y<oy+S;y++)for(let x=ox;x<ox+S;x++){const i=4*(y*N+x),a=data[i+3];if(a<250){const f=a/255;data[i]=Math.round(lerp(r,data[i],f));data[i+1]=Math.round(lerp(gg,data[i+1],f));data[i+2]=Math.round(lerp(b,data[i+2],f))}}}
 }catch(e){console.warn('Atlas listů',e);data=new Uint8Array(4*4*4);for(let i=0;i<16;i++){data[4*i]=70;data[4*i+1]=96;data[4*i+2]=44;data[4*i+3]=255}atlasCache={size:4,w:4,h:4,data};return atlasCache}
 atlasCache={size:NW,w:NW,h:NH,data};return atlasCache;
}

/* ---------- Geometrie ---------- */
function path(start,dir,len,n,gnarl,trop,tw,R){const pts=[start];let d=dir,p=start;for(let i=1;i<=n;i++){d=norm(add(add(d,mul([R()-.5,(R()-.5)*.6,R()-.5],gnarl)),mul(trop,tw)));p=add(p,mul(d,len/n));pts.push(p)}return{pts,dir:d}}
function sample(pts,t){const s=clamp(t,0,1)*(pts.length-1),i=Math.min(pts.length-2,Math.floor(s)),f=s-i;return{p:add(pts[i],mul(sub(pts[i+1],pts[i]),f)),d:norm(sub(pts[i+1],pts[i]))}}
function tube(o,pts,r0,r1,col,seg,R,opt={}){
 const n=pts.length;let u=perp(norm(sub(pts[1],pts[0])));const rings=[],phase=R()*6.28;
 for(let i=0;i<n;i++){const ti=norm(sub(pts[Math.min(i+1,n-1)],pts[Math.max(i-1,0)]));u=norm(sub(u,mul(ti,dot(u,ti))));const w=cross(ti,u),t=i/(n-1),ring=[];
  let r=lerp(r0,r1,Math.pow(t,opt.taperPow||1));
  for(let j=0;j<=seg;j++){const a=j/seg*2*PI,dir=add(mul(u,Math.cos(a)),mul(w,Math.sin(a)));let rr=r;
   if(opt.flare){const f=Math.pow(1-clamp(t*opt.flareLen,0,1),3);rr*=1+f*(opt.flare+.55*opt.flare*Math.max(0,Math.sin(5*a+phase)))}
   if(opt.lobes)rr*=1+opt.lobes*Math.sin(4*a+phase+t*3)+opt.lobes*.6*Math.sin(9*a+phase);
   const p=add(pts[i],mul(dir,rr));let c=mul(col,.9+.16*Math.sin(a*3+phase+i));
   if(opt.moss){const m=clamp(-dir[2]*.8+.25,0,1)*clamp(1-(p[1]-opt.base)/opt.mossH,0,1)*opt.moss;c=[lerp(c[0],.30,m),lerp(c[1],.36,m),lerp(c[2],.17,m)]}
   ring.push([p,dir,c])}rings.push(ring)}
 for(let i=0;i<n-1;i++)for(let j=0;j<seg;j++){const a=rings[i][j],b=rings[i+1][j],c=rings[i+1][j+1],d=rings[i][j+1];
  vtx(o,a[0],a[1],a[2],1);vtx(o,b[0],b[1],b[2],1);vtx(o,c[0],c[1],c[2],1);vtx(o,a[0],a[1],a[2],1);vtx(o,c[0],c[1],c[2],1);vtx(o,d[0],d[1],d[2],1)}
}
function tileUV(tile){return[(tile%4)*.25+.003,Math.floor(tile/4)*.5+.006,.244,.488]}
function emitCard(o,attach,up,right,size,tile,tint,crown,lift=.44){
 const[u0,v0,su,s]=tileUV(tile),h=size*.5,center=add(attach,mul(up,size*lift));
 const C=[[add(add(center,mul(right,-h)),mul(up,-h)),u0,v0+s],[add(add(center,mul(right,-h)),mul(up,h)),u0,v0],[add(add(center,mul(right,h)),mul(up,h)),u0+su,v0],[add(add(center,mul(right,h)),mul(up,-h)),u0+su,v0+s]];
 let cn=norm(cross(right,up));const vs=C.map(([p,u,v])=>{const q=[(p[0]-crown.c[0])/crown.r[0],(p[1]-crown.c[1])/crown.r[1],(p[2]-crown.c[2])/crown.r[2]],e=Math.hypot(q[0],q[1],q[2]),ns=norm([q[0]/crown.r[0],q[1]/crown.r[1],q[2]/crown.r[2]]);const facing=dot(cn,ns)<0?mul(cn,-1):cn,n=norm(add(mul(ns,.74),mul(facing,.26)));const open=clamp((e-.2)/.85,0,1),ao=clamp((.16+.84*open)*(.7+.3*(ns[1]*.5+.5)),0,1);return[p,n,[u,v,tint],20+ao*.95]});
 for(const i of [0,1,2,0,2,3])vtx(o,vs[i][0],vs[i][1],vs[i][2],vs[i][3]);
}
function crownOf(specs,pad){const c=[0,0,0];for(const s of specs)for(let k=0;k<3;k++)c[k]+=s.at[k]/specs.length;const r=[pad,pad,pad];for(const s of specs)for(let k=0;k<3;k++)r[k]=Math.max(r[k],Math.abs(s.at[k]-c[k])+pad*.6);return{c,r}}
function cardBasis(dir,R,upBias,spread){const up=norm(add(add(dir,[0,upBias,0]),mul(randUnit(R),spread)));let right=norm(cross(up,randUnit(R)));if(!Number.isFinite(right[0]))right=perp(up);return{up,right}}

const SPECIES=[
 {name:'oak',bark:[.47,.42,.36],trunk:[.30,.38],r0:[.17,.026],prim:[5,7],pEl:[.25,.75],pLen:[.40,.55],gn:.55,trop:[0,1,0],tw:.05,secN:[4,5],secT:.28,secA:[.55,1.0],twA:[.5,.95],card:1.75,tile:0,moss:.5,lobes:.05},
 {name:'linden',bark:[.54,.52,.47],trunk:[.78,.88],r0:[.15,.022],prim:[9,12],pEl:[.35,.85],pLen:[.30,.38],gn:.22,trop:[0,1,0],tw:.11,secN:[3,5],secT:.25,secA:[.45,.85],twA:[.45,.85],card:1.6,tile:1,moss:.2,lobes:.025},
 {name:'hazel',bark:[.56,.48,.39],trunk:[0,0],r0:[.04,.007],prim:[6,9],pEl:[1.02,1.38],pLen:[.78,.95],gn:.25,trop:[0,-.4,0],tw:.035,secN:[4,5],secT:.16,secA:[.5,.95],twA:[.5,.9],card:1.15,tile:2,moss:0,lobes:0}
];
function tree(out,o){
 const R=rng(o.seed),sp=SPECIES[o.species],h=o.h,q=o.quality,hi=q==='high',mob=q==='mobile',near=o.near!==false;
 const base=[o.x,o.y,o.z],tubesA=[],tubesB=[],specs=[];const barkC=mul(sp.bark,.85+.3*R());
 const seg=(lvl)=>lvl===0?(hi?12:mob?7:9):lvl===1?(hi?8:mob?5:6):lvl===2?(hi?5:4):3;
 const r0=sp.r0[0]+h*sp.r0[1];let primaries=[];
 const twigBranch=(sec,cardScale)=>{
  const nT=2+Math.floor(R()*2);for(let k=0;k<nT;k++){const t=.4+.6*(k+R()*.5)/nT,s=sample(sec.pts,t),ax=rotate(perp(s.d),s.d,R()*2*PI),d=norm(add(rotate(s.d,ax,lerp(sp.twA[0],sp.twA[1],R())),[0,.15,0])),L=sec.len*(.38+.2*R()),pp=path(s.p,d,L,2,.5,[0,-.3,0],.05,R);
   if(hi&&near)tube(tubesB,pp.pts,sec.r*.45*(1-t*.4),.008,barkC,3,R);
   const tip=pp.pts[pp.pts.length-1];specs.push({at:tip,dir:pp.dir,size:cardScale*(.85+.35*R())});
   if(!mob&&R()<.75)specs.push({at:pp.pts[1],dir:norm(add(pp.dir,mul(randUnit(R),.6))),size:cardScale*(.7+.3*R())})}
  const tip=sec.pts[sec.pts.length-1];specs.push({at:tip,dir:sec.dir,size:cardScale*(.9+.3*R())});
 };
 const cardScale=sp.card*Math.sqrt(h/(o.species===2?5:9))*(mob?1.25:1);
 const secondaries=(pr,lenF)=>{const nS=sp.secN[0]+Math.floor(R()*(sp.secN[1]-sp.secN[0]+1))-(mob?1:0);for(let k=0;k<nS;k++){const t=sp.secT+(1-sp.secT)*(k+.3+R()*.6)/nS,s=sample(pr.pts,t),ax=rotate(perp(s.d),s.d,k*2.39996+R()),d=norm(add(rotate(s.d,ax,lerp(sp.secA[0],sp.secA[1],R())),[0,.12,0])),L=pr.len*lenF*(.42+.22*R())*(1-.35*t),pp=path(s.p,d,L,3,sp.gn,sp.trop,sp.tw,R);const r=lerp(pr.r0,pr.r1,t)*.62;
  if(near||!mob)tube(tubesB,pp.pts,r,r*.35,barkC,seg(2),R);twigBranch({pts:pp.pts,dir:pp.dir,len:L,r},cardScale);for(const ft of mob?[.55]:[.35,.7]){const f=sample(pp.pts,ft);specs.push({at:add(f.p,mul(randUnit(R),cardScale*.18)),dir:norm(add(f.d,mul(randUnit(R),.9))),size:cardScale*(.75+.3*R())})}}if(!mob)for(const ft of [.7,.92]){const f=sample(pr.pts,ft);specs.push({at:f.p,dir:norm(add(f.d,mul(randUnit(R),.8))),size:cardScale*(.8+.3*R())})}};
 if(o.species===2){
  const n=sp.prim[0]+Math.floor(R()*(sp.prim[1]-sp.prim[0]+1))-(mob?1:0);
  for(let i=0;i<n;i++){const az=i*2.39996+R()*.8,el=lerp(sp.pEl[0],sp.pEl[1],R()),d=norm([Math.cos(az)*Math.cos(el),Math.sin(el),Math.sin(az)*Math.cos(el)]),L=h*lerp(sp.pLen[0],sp.pLen[1],R()),st=add(base,[Math.cos(az)*.12*R(),-.05,Math.sin(az)*.12*R()]),out_=[Math.cos(az)*.5,-.35,Math.sin(az)*.5],pp=path(st,d,L,5,sp.gn,out_,.07,R),r=r0*(.75+.4*R());
   tube(tubesA,pp.pts,r,r*.3,barkC,seg(1),R);primaries.push({pts:pp.pts,dir:pp.dir,len:L,r0:r,r1:r*.3})}
  for(const p of primaries)secondaries(p,.6);
 }else{
  const tl=h*lerp(sp.trunk[0],sp.trunk[1],R()),lean=norm([(R()-.5)*.14+(o.leanX||0),1,(R()-.5)*.14+(o.leanZ||0)]),trunk=path(base,lean,tl,o.species===0?5:7,o.species===0?.22:.07,[0,1,0],.02,R);trunk.pts[0]=add(base,[0,-.15,0]);
  tube(tubesA,trunk.pts,r0,r0*(o.species===0?.72:.45),barkC,seg(0),R,{flare:o.species===0?.55:.38,flareLen:5,lobes:sp.lobes,moss:sp.moss,base:o.y,mossH:h*.25});
  if(near&&hi&&R()<.8){for(let k=0;k<5;k++){const a=k*1.2566+R()*.5,d=norm([Math.cos(a),-.35,Math.sin(a)]),st=add(base,[0,.22,0]),en=add(st,mul(d,r0*2.1));en[1]=(o.ground?o.ground(en[0],en[2]):o.y)-.12;const mid=add(st,mul(sub(en,st),.5));mid[1]=lerp(st[1],en[1],.35);tube(tubesA,[st,mid,en],r0*.62,r0*.22,mul(barkC,.9),6,R)}}
  const n=sp.prim[0]+Math.floor(R()*(sp.prim[1]-sp.prim[0]+1))-(mob?1:0);
  for(let i=0;i<n;i++){const t=o.species===0?.72+.28*i/Math.max(1,n-1):.3+.62*i/Math.max(1,n-1),s=sample(trunk.pts,t),az=i*2.39996+R()*.7,el=lerp(sp.pEl[0],sp.pEl[1],R())+(o.species===1?t*.35:0),d=norm([Math.cos(az)*Math.cos(el),Math.sin(el),Math.sin(az)*Math.cos(el)]),L=h*lerp(sp.pLen[0],sp.pLen[1],R())*(o.species===1?(1.15-.8*t):1),pp=path(s.p,d,L,4,sp.gn,sp.trop,sp.tw,R),r=lerp(r0,r0*.6,t)*(o.species===0?.62:.42)*(.85+.25*R());
   tube(tubesA,pp.pts,r,r*.28,barkC,seg(1),R);primaries.push({pts:pp.pts,dir:pp.dir,len:L,r0:r,r1:r*.28})}
  if(o.species===1){const top=trunk.pts[trunk.pts.length-1],pp=path(top,trunk.dir,h*.16,2,.2,[0,1,0],.1,R);tube(tubesA,pp.pts,r0*.42,.02,barkC,seg(1),R);primaries.push({pts:pp.pts,dir:pp.dir,len:h*.22,r0:r0*.4,r1:.02})}
  for(const p of primaries)secondaries(p,o.species===0?.75:.8);
 }
 const crown=crownOf(specs,cardScale*.6),tint=o.tint??R(),cards=[];
 for(const s of specs){const{up,right}=cardBasis(s.dir,R,.55,.55),tv=clamp(tint+(R()-.5)*.25,0,1);emitCard(cards,s.at,up,right,s.size,sp.tile,tv,crown);if(near&&!mob&&R()<(hi?.8:.45)){const r2=rotate(right,up,PI/2+(R()-.5)*.6);emitCard(cards,s.at,up,r2,s.size*.9,sp.tile,tv,crown)}}
 const start=out.length;for(const a of [tubesA,cards])for(let i=0;i<a.length;i++)out.push(a[i]);const lodVerts=(out.length-start)/10;const dst=o.detailOut||out;for(let i=0;i<tubesB.length;i++)dst.push(tubesB[i]);
 return{lodVerts,crown,detailVerts:tubesB.length/10};
}
function shrub(out,o){
 const R=rng(o.seed),q=o.quality,hi=q==='high',mob=q==='mobile',h=o.h,specs=[],tubes=[],bark=[.40,.34,.27];
 const n=mob?4:hi?8:6,tile=R()<.3?2:3,cs=.85*Math.sqrt(h/1.5)*(mob?1.3:1);
 for(let i=0;i<n;i++){const az=i*2.39996+R(),el=.75+R()*.6,d=norm([Math.cos(az)*Math.cos(el),Math.sin(el),Math.sin(az)*Math.cos(el)]),L=h*(.75+.45*R()),st=[o.x+Math.cos(az)*.1,o.y-.04,o.z+Math.sin(az)*.1],pp=path(st,d,L,3,.35,[Math.cos(az)*.4,-.4,Math.sin(az)*.4],.12,R);
  if(!mob)tube(tubes,pp.pts,.022,.006,bark,hi?4:3,R);
  for(let k=1;k<=3;k++)if(k===3||R()<.8)specs.push({at:pp.pts[k],dir:norm(add(pp.dir,mul(randUnit(R),.5))),size:cs*(.8+.35*R())})}
 for(let k=0;k<(mob?3:hi?9:6);k++){const a=R()*2*PI,e=R()*1.2,rr=h*(.25+.3*R());specs.push({at:[o.x+Math.cos(a)*rr*Math.cos(e),o.y+.08+h*.55*Math.sin(e),o.z+Math.sin(a)*rr*Math.cos(e)],dir:norm([Math.cos(a)*Math.cos(e),.6+Math.sin(e),Math.sin(a)*Math.cos(e)]),size:cs*(.75+.3*R())})}
 const crown={c:[o.x,o.y+h*.45,o.z],r:[h*.75,h*.6,h*.75]},cards=[],tint=o.tint??R();
 for(const s of specs){const{up,right}=cardBasis(s.dir,R,.7,.5);emitCard(cards,s.at,up,right,s.size,tile,clamp(tint+(R()-.5)*.3,0,1),crown,.36)}
 for(let i=0;i<cards.length;i++)out.push(cards[i]);const dst=o.detailOut||out;for(let i=0;i<tubes.length;i++)dst.push(tubes[i]);
}
function distant(out,o){
 const R=rng(o.seed),h=o.h,w=o.w,mob=o.quality==='mobile',hi=o.quality==='high',tubes=[],cards=[],crosses=[];
 tube(tubes,[[o.x,o.y-.1,o.z],[o.x+(R()-.5)*.3,o.y+h*.4,o.z+(R()-.5)*.3],[o.x,o.y+h*.62,o.z]],.2+h*.01,.07,[.30,.26,.21],5,R);
 const crown={c:[o.x,o.y+h*.66,o.z],r:[w,h*.36,w]},n=mob?6:hi?15:10,tint=o.tint??R();
 for(let i=0;i<n;i++){const u=randUnit(R),rr=.35+.55*Math.pow(R(),.7),at=[crown.c[0]+u[0]*w*rr,crown.c[1]+u[1]*h*.3*rr-h*.06,crown.c[2]+u[2]*w*rr];const up=norm([u[0]*.35,1,u[2]*.35]),a=R()*PI,right=norm([Math.cos(a),0,Math.sin(a)]),size=w*(.95+.45*R());
  const tl=o.tile==null?3:(R()<.5?3:o.tile);emitCard(cards,at,up,right,size,tl,clamp(tint+(R()-.5)*.25,0,1),crown,0);if(!mob)emitCard(crosses,at,up,norm(cross(up,right)),size*.85,tl,clamp(tint+(R()-.5)*.25,0,1),crown,0)}
 for(const a of [tubes,cards])for(let i=0;i<a.length;i++)out.push(a[i]);const dst=o.detailOut||out;for(let i=0;i<crosses.length;i++)dst.push(crosses[i]);
}


/* ---------- Přízemní karty: tráva, květy, obilí, vysoká tráva ---------- */
function groundCard(o,x,y,z,w,h,ang,tile,tint,cross=true,bend=0,flip=false){let[u0,v0,su,sv]=tileUV(tile);if(flip){u0+=su;su=-su}const quads=cross?[ang,ang+PI/2+(Math.sin(ang*7)*.3)]:[ang];
 for(const a of quads){const rx=Math.cos(a)*w*.5,rz=Math.sin(a)*w*.5,bx=Math.cos(a+PI/2)*bend,bz=Math.sin(a+PI/2)*bend,dl=norm([-Math.cos(a)*.38,1,-Math.sin(a)*.38]),dr=norm([Math.cos(a)*.38,1,Math.sin(a)*.38]);
  const P=[[x-rx,y-.02,z-rz,u0,v0+sv,0],[x-rx+bx,y+h,z-rz+bz,u0,v0,1],[x+rx+bx,y+h,z+rz+bz,u0+su,v0,1],[x+rx,y-.02,z+rz,u0+su,v0+sv,0]];
  for(const i of [0,1,2,0,2,3]){const q=P[i];vtx(o,[q[0],q[1],q[2]],i<2?dl:dr,[q[3],q[4],tint],20+(q[5]?.95:.02))}}}
const FIELDS=[[-54,27,18,16,.12],[-56,-56,17,13,-.25],[56,29,16,14,.22]];
function fieldInfo(x,z){let best=null;FIELDS.forEach((F,i)=>{const[cx,cz,rx,rz,a]=F,X=x-cx,Z=z-cz,u=(X*Math.cos(a)+Z*Math.sin(a))/rx,v=(-X*Math.sin(a)+Z*Math.cos(a))/rz,ed=1+.075*Math.sin(x*.43+z*.22)+.04*Math.cos(z*.67),e=(Math.pow(Math.abs(u),4)+Math.pow(Math.abs(v),4))/ed;if(e<1&&(!best||e<best.e)){const s=clamp(Math.floor((u+1)*1.5),0,2);best={i,u,v,e,rx,rz,state:(s+i)%3,balk:Math.min(Math.abs(u+1/3),Math.abs(u-1/3))*rx}}});return best}
function stump(o,x,y,z,r,h,R,charred){const bark=charred?[.16,.14,.12]:[.38,.32,.26];tube(o,[[x,y-.12,z],[x+(R()-.5)*.03,y+h*.5,z+(R()-.5)*.03],[x,y+h,z]],r,r*.92,bark,10,R,{flare:.7,flareLen:2.2,lobes:.04});
 const top=y+h,seg=10,ph=R()*6;const cut=charred?[.12,.10,.09]:[.66,.55,.40];for(let j=0;j<seg;j++){const a0=j/seg*2*PI,a1=(j+1)/seg*2*PI,p0=[x+Math.cos(a0)*r*.95,top+(Math.sin(a0*2+ph))*.02,z+Math.sin(a0)*r*.95],p1=[x+Math.cos(a1)*r*.95,top+(Math.sin(a1*2+ph))*.02,z+Math.sin(a1)*r*.95],c=[x,top+.015,z];vtx(o,c,[0,1,0],mul(cut,1.08),1);vtx(o,p0,[0,1,0],mul(cut,.82),1);vtx(o,p1,[0,1,0],mul(cut,.82),1)}
 for(let k=0;k<3;k++){const a=k*2.1+R(),st=[x+Math.cos(a)*r*.7,y+.05,z+Math.sin(a)*r*.7],en=[x+Math.cos(a)*r*2.6,y-.12,z+Math.sin(a)*r*2.6];tube(o,[st,en],r*.38,r*.1,mul(bark,.9),5,R)}}
function meadow(out,env){
 const R=rng(7171),q=env.quality,hi=q==='high',mob=q==='mobile',count=mob?34000:hi?130000:80000,E=env.edgeR||(()=>120),CS=16,cells=new Map(),dest=out;
 for(let i=0;i<count;i++){const a=R()*2*PI,rr=Math.sqrt(R()),x=Math.cos(a)*rr*150,z=Math.sin(a)*rr*150,rc=Math.hypot(x,z),lim=E(x,z)-3;if(rc>lim)continue;
  const r=env.rad(x,z);if(env.ditch(x,z)<-.1||env.landscapePath(x,z)||env.gateXY(x,z)<2&&r<62||env.field(x,z))continue;const yard=Math.pow((x+59)/25,2)+Math.pow((z+16)/28,2);if(yard<1.25&&R()>clamp((yard-.55)/.7,0,1))continue;
  if(r<24&&R()<.9)continue;const fade=1-.72*clamp((rc-62)/(lim-62),0,1);if(R()>fade)continue;
  const cv=env.canopyAt?env.canopyAt(x,z):0;if(cv>.3&&R()<cv*.95)continue;const patch=env.meadowPatch?env.meadowPatch(x,z):.6;if(r>32&&R()>.5+.5*patch)continue;
  const y=env.ground(x,z),dRim=env.ditch(x,z),rim=dRim>-.1&&dRim<.06&&r>30,flowers=.03+.28*clamp(Math.sin(x*.09+1.3)*Math.sin(z*.07+.4)*1.6-.2,0,1)*patch,nearEdge=rc>lim-9;
  let tile=4,h=(.24+.24*patch)*(.75+.5*R()),w=1.1+.6*R();
  if(rim||cv>.12||nearEdge&&R()<.5||R()<.03){tile=7;h=h*1.6+.1;w*=1.05}else if(r>30&&R()<flowers){tile=5;h=.36+.22*R();w=.6+.3*R()}
  const ck=Math.floor((x+160)/CS)*64+Math.floor((z+160)/CS);let cb=cells.get(ck);if(!cb){cb=global.VinorVertexStore?new global.VinorVertexStore(1024):[];cells.set(ck,cb)}out=cb;groundCard(out,x,y,z,w,h,R()*PI,tile,tile===4?clamp(.12+.38*patch+(R()-.5)*.2,0,1):clamp(.3+.55*patch+(R()-.5)*.3,0,1),!mob||R()<.45,(R()-.5)*.07,R()<.5)}
 const ranges=[];for(const [ck,cb] of cells){const gx=Math.floor(ck/64),gz=ck%64,start=dest.length/10;if(dest.append)dest.append(cb);else for(let i=0;i<cb.length;i++)dest.push(cb[i]);ranges.push({start,count:cb.length/10,x:gx*CS-160+CS/2,y:.5,z:gz*CS-160+CS/2})}return ranges;
}
function fields(out,env){
 const R=rng(5151),mob=env.quality==='mobile',hi=env.quality==='high',st=mob?1.7:1;
 FIELDS.forEach((F,fi)=>{const[cx,cz,rx,rz,a]=F,ca=Math.cos(a),sa=Math.sin(a);
  for(let lv=-rz;lv<rz;lv+=.7)for(let lu=-rx;lu<rx;lu+=.42*st){const ju=lu+(R()-.5)*.25,jv=lv+.175+(R()-.5)*.1,x=cx+ju*ca-jv*sa,z=cz+ju*sa+jv*ca,f=fieldInfo(x,z);if(!f||f.i!==fi||f.e>.88||f.balk<.6)continue;
   const y=env.ground(x,z);if(f.state===2){if(R()<.08)continue;groundCard(out,x,y,z,.5+.2*R(),.75+.3*R(),a+(R()-.5)*.6,6,.55+.3*R(),!mob,(R()-.5)*.1)}else if(f.state===1&&R()<.8){groundCard(out,x,y,z,.32+.12*R(),.2+.12*R(),a+(R()-.5)*.8,4,.15+.25*R(),!mob)}}
  // vysoká tráva a plevel na mezích a okrajích pole
  const nP=mob?90:hi?240:160;for(let k=0;k<nP;k++){const t=k/nP*2*PI,ct=Math.cos(t),s_=Math.sin(t),u=Math.sign(ct)*Math.sqrt(Math.abs(ct)),v=Math.sign(s_)*Math.sqrt(Math.abs(s_)),off=1.03+.06*R(),lu=u*rx*off,lv=v*rz*off,x=cx+lu*ca-lv*sa,z=cz+lu*sa+lv*ca;if(env.landscapePath(x,z)||(x<-38&&x>-80&&z>-40&&z<8))continue;groundCard(out,x,env.ground(x,z),z,.6+.3*R(),.55+.35*R(),R()*PI,R()<.2?5:7,.3+.4*R(),true)}
  for(const bu of [-1/3,1/3])for(let lv=-rz*.95;lv<rz*.95;lv+=mob?1.2:.6){const lu=bu*rx+(R()-.5)*.3,x=cx+lu*ca-lv*sa,z=cz+lu*sa+lv*ca,f=fieldInfo(x,z);if(!f||f.e>.9)continue;groundCard(out,x,env.ground(x,z),z,.45+.2*R(),.35+.25*R(),R()*PI,R()<.25?5:7,.3+.4*R(),!mob)}
  // pařezy po mýcení
  for(let k=0;k<(mob?3:6);k++){const lu=(R()-.5)*1.6*rx,lv=(R()-.5)*1.6*rz,x=cx+lu*ca-lv*sa,z=cz+lu*sa+lv*ca,f=fieldInfo(x,z);if(!f||f.e>.8)continue;stump(out,x,env.ground(x,z),z,.16+.14*R(),.22+.3*R(),R,R()<.45)}});
 // pařezy na pastvině u okraje lesa
 if(env.edgeR)for(let k=0,n=0;k<400&&n<(mob?10:hi?34:22);k++){const a=R()*2*PI,e=env.edgeR(Math.cos(a)*100,Math.sin(a)*100),r=e-6-R()*30,x=Math.cos(a)*r,z=Math.sin(a)*r;if(env.rad(x,z)<45||env.field(x,z)||env.landscapePath(x,z)||env.gateXY(x,z)<4||(x<-36&&x>-82&&z>-42&&z<10))continue;if(env.canopyAt&&env.canopyAt(x,z)>.35)continue;n++;stump(out,x,env.ground(x,z),z,.14+.18*R(),.18+.35*R(),R,R()<.3)}
}
/* ---------- Ekologické rozmístění: lesní okraj, keřový lem, háje, solitéry ---------- */
const MAP=512,HALF=256;
function edgeR(x,z){const a=Math.atan2(z,x);return 132+14*Math.sin(2*a+1.1)+9*Math.sin(5*a+2.3)+5*Math.sin(9*a+.4)+3*Math.sin(17*a+4.1)}
function layout(env){
 const q=env.quality,hi=q==='high',mob=q==='mobile',items=[],R=rng(4242);
 const inMap=(x,z)=>Math.abs(x)<252&&Math.abs(z)<252;
 const free=(x,z,m=0)=>{const r=env.rad(x,z);if(r<39+m)return false;if(env.field(x,z)||m&&(env.field(x+m,z)||env.field(x-m,z)||env.field(x,z+m)||env.field(x,z-m)))return false;if(x<-38+m&&x>-80-m&&z>-40-m&&z<8+m)return false;if(env.gateXY(x,z)<4+m&&r<62)return false;if(env.landscapePath(x,z)||m&&(env.landscapePath(x+m*.7,z)||env.landscapePath(x,z+m*.7)))return false;return true};
 const jgrid=(cell,seed,fn)=>{const G=rng(seed);for(let gx=-252;gx<252;gx+=cell)for(let gz=-252;gz<252;gz+=cell){const x=gx+G()*cell,z=gz+G()*cell;fn(x,z,G)}};
 const pickSp=(G,w)=>{const v=G();return v<w[0]?0:v<w[0]+w[1]?1:2};
 // 1) okraj lesa – detailní stromy
 jgrid(hi?8:mob?12:10,1101,(x,z,G)=>{const r=Math.hypot(x,z),e=edgeR(x,z),d=r-e;if(d<-3||d>13||!inMap(x,z)||!free(x,z,2))return;if(G()>.85)return;const sp=pickSp(G,[.5,.32]);items.push({type:'tree',x,z,species:sp,h:sp===2?4+G()*3.5:9+G()*6,zone:'edge',lean:.07})});
 // 2) lesní interiér – zjednodušené koruny
 if(env.forest)jgrid(hi?9:mob?13:10.5,2202,(x,z,G)=>{const r=Math.hypot(x,z),d=r-edgeR(x,z);const a=Math.atan2(z,x),outer=238+9*Math.sin(3*a+.7)+6*Math.sin(7*a+2.1);if(d<=13||!inMap(x,z)||r>outer+G()*10)return;const h=11+G()*7;items.push({type:'forest',x,z,h,w:h*(.24+G()*.12),tile:G()<.6?3:G()<.65?0:1})});
 // 3) keřový lem na okraji lesa
 jgrid(hi?3.3:mob?6:4.3,3303,(x,z,G)=>{const r=Math.hypot(x,z),d=r-edgeR(x,z);if(d<-10||d>2||!inMap(x,z)||!free(x,z,1))return;const p=1-Math.abs(d+4)/7;if(G()>.35+.6*p)return;items.push({type:'shrub',x,z,h:1.3+G()*1.2})});
 // 4) háje v pastvině
 const groves=[];for(let t=0;t<400&&groves.length<(mob?2:4);t++){const a=R()*2*PI,r=55+R()*45,x=Math.cos(a)*r,z=Math.sin(a)*r;if(!free(x,z,12)||r>edgeR(x,z)-25||groves.some(g=>Math.hypot(g.x-x,g.z-z)<55))continue;groves.push({x,z,rad:7+R()*6})}
 for(const g of groves){const n=mob?4:hi?9:7;for(let i=0;i<n;i++){const a=i*2.39996+R(),rr=g.rad*Math.sqrt((i+.5)/n),x=g.x+Math.cos(a)*rr,z=g.z+Math.sin(a)*rr;if(!free(x,z,1))continue;const sp=i===0?0:pickSp(R,[.45,.3]);items.push({type:'tree',x,z,species:sp,h:sp===2?3.5+R()*3:(i===0?11:7)+R()*5,zone:'grove'})}
  for(let i=0;i<(mob?4:hi?12:8);i++){const a=R()*2*PI,rr=g.rad*(.85+R()*.45),x=g.x+Math.cos(a)*rr,z=g.z+Math.sin(a)*rr;if(free(x,z,.5))items.push({type:'shrub',x,z,h:1.1+R()*1.1})}}
 // 5) solitéry – staré duby a lípy na pastvě
 const sol=[];for(let t=0;t<600&&sol.length<(mob?5:hi?10:8);t++){const a=R()*2*PI,r=46+R()*70,x=Math.cos(a)*r,z=Math.sin(a)*r;if(!free(x,z,6)||r>edgeR(x,z)-15||groves.some(g=>Math.hypot(g.x-x,g.z-z)<g.rad+18)||sol.some(s=>Math.hypot(s.x-x,s.z-z)<26))continue;sol.push({x,z});const sp=R()<.72?0:1;items.push({type:'tree',x,z,species:sp,h:10+R()*4,zone:'solitary'});
  for(let k=0;k<(R()<.6?2:0);k++){const b=R()*2*PI,d=3+R()*3;if(free(x+Math.cos(b)*d,z+Math.sin(b)*d,.5))items.push({type:'shrub',x:x+Math.cos(b)*d,z:z+Math.sin(b)*d,h:1+R()*.8})}}
 // 6) roztroušené keře v pastvině (víc u okraje)
 for(let t=0;t<(mob?60:hi?220:140);t++){const a=R()*2*PI,r=42+R()*95,x=Math.cos(a)*r,z=Math.sin(a)*r,e=edgeR(x,z);if(r>e-8||!free(x,z,1))continue;if(R()>.25+.75*Math.pow(clamp((r-42)/(e-50),0,1),2))continue;items.push({type:'shrub',x,z,h:.9+R()*1})}
 // mapa korun a lesní hrabanky (1 m/px, ±256 m): R = zastínění korunami, G = lesní půda
 const map=new Uint8Array(MAP*MAP*4),cov=new Float32Array(MAP*MAP);
 const splat=(x,z,rad,v)=>{const cx=x+HALF,cz=z+HALF,r0=Math.ceil(rad+1);for(let j=Math.max(0,Math.floor(cz-r0));j<=Math.min(MAP-1,Math.ceil(cz+r0));j++)for(let i=Math.max(0,Math.floor(cx-r0));i<=Math.min(MAP-1,Math.ceil(cx+r0));i++){const d=Math.hypot(i+.5-cx,j+.5-cz)/rad;if(d>=1)continue;const w=v*(1-d*d)*(1-d*d)*1.6,k=j*MAP+i;cov[k]=Math.max(cov[k],Math.min(1,w))}};
 for(const it of items){if(it.type==='tree')splat(it.x,it.z,it.h*(it.species===1?.32:it.species===2?.4:.44)+1.5,1);else if(it.type==='forest')splat(it.x,it.z,it.w*1.25+1,1);else splat(it.x,it.z,it.h*.75+.6,.55)}
 for(let j=0;j<MAP;j++)for(let i=0;i<MAP;i++){const x=i+.5-HALF,z=j+.5-HALF,k=j*MAP+i,d=Math.hypot(x,z)-edgeR(x,z),forestFloor=clamp((d+5)/16,0,1),o=4*k;map[o]=Math.round(255*cov[k]);map[o+1]=Math.round(255*forestFloor*forestFloor*(3-2*forestFloor));map[o+2]=0;map[o+3]=255}
 const canopyAt=(x,z)=>{const i=Math.floor(x+HALF),j=Math.floor(z+HALF);if(i<0||j<0||i>=MAP||j>=MAP)return 1;return Math.max(cov[j*MAP+i],map[4*(j*MAP+i)+1]/255)};
 return{items,map,mapSize:MAP,mapHalf:HALF,canopyAt,edgeR};
}
/* ---------- Babylon.js: stejný atlas pro alfa-testovaný materiál ---------- */
function babylonMaterial(B,scene){const a=atlas(),tex=B.RawTexture.CreateRGBATexture(a.data,a.w||a.size,a.h||a.size,scene,true,false,B.Texture.TRILINEAR_SAMPLINGMODE);tex.hasAlpha=true;tex.gammaSpace=true;tex.anisotropicFilteringLevel=4;const m=new B.PBRMaterial('foliage-cards',scene);m.albedoTexture=tex;m.useAlphaFromAlbedoTexture=true;m.transparencyMode=B.PBRMaterial.PBRMATERIAL_ALPHATEST;m.alphaCutOff=.45;m.backFaceCulling=false;m.twoSidedLighting=true;m.metallic=0;m.roughness=.7;m.useVertexColors=true;m.environmentIntensity=.35;m.specularIntensity=.08;try{m.subSurface.isTranslucencyEnabled=true;m.subSurface.translucencyIntensity=.55;m.subSurface.tintColor=new B.Color3(.6,.85,.3)}catch(e){}return m}
function cardColor(tint,kind){const ao=clamp((kind-20)/.95,0,1),lo=[.82,.92,.78],hi=[1.12,1.06,.86],f=(.38+.7*ao)*.92;return[0,1,2].map(i=>(lo[i]+(hi[i]-lo[i])*tint)*f)}
global.VinorFoliage={version:VERSION,atlas,tree,shrub,distant,layout,edgeR,meadow,fields,fieldInfo,stump,babylonMaterial,cardColor};
})(window);

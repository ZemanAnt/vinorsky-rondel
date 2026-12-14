/* Original modular hypothetical Neolithic longhouse, metres. No external model dependency. */
(function(global){
'use strict';
const layout=[[-55,-13,15,5.6],[-69,-27,13,5.2],[-47,-30,10,4.7]];
function build(m,x,y,z,L,W,api){
 const {rgb,tint,limb,box}=api, wall=2.2,ridge=4.5;
 const wood=rgb('806044'),clay=rgb('bca17d'),straw=rgb('b49b5c'),dark=rgb('4d3a26');
 const A=(u,v,w)=>[x+u,y+v,z+w];
 const beam=(a,b,r=.075,r2=r)=>limb(m,A(...a),A(...b),r,r2,wood,7,1);
 const panel=(a,b,c,d,col=clay,k=2)=>m.quad(A(...a),A(...b),A(...c),A(...d),col,k);
 const hash=(i,j)=>{let v=Math.sin(i*127.1+j*311.7+L*17.3)*43758.5453;return v-Math.floor(v)};
 const door=-2,half=.48;
 for(const sign of [-1,1]){
  const zz=sign*W/2;
  for(let i=0;i<Math.ceil(L/.42);i++){
   const a=-L/2+i*.42,b=Math.min(L/2,a+.42);
   const segments=sign===1?[[a,Math.min(b,door-half)],[Math.max(a,door+half),b]]:[[a,b]];
   for(const [lo,hi] of segments){if(hi<=lo)continue;
    for(let j=0;j<8;j++){
     let h0=j*wall/8,h1=(j+1)*wall/8,offset=sign*(.012+.014*hash(i,j));
     panel([lo,h0,zz+offset],[hi,h0,zz+offset],[hi,h1,zz+offset],[lo,h1,zz+offset],tint(clay,.87+.23*hash(i,j)));
    }
   }
   if(sign===1&&b>door-half&&a<door+half)panel([Math.max(a,door-half),1.83,zz],[Math.min(b,door+half),1.83,zz],[Math.min(b,door+half),wall,zz],[Math.max(a,door-half),wall,zz]);
  }
  for(let u=-L/2;u<=L/2+.001;u+=L/Math.ceil(L/1.35)){if(sign===1&&Math.abs(u-door)<half+.09)continue;beam([u,0,zz],[u,wall+.06,zz],.11,.085);}
  beam([-L/2,wall,zz],[L/2,wall,zz],.105);
 }
 for(let sign of [-1,1]){
  const xx=sign*L/2;
  panel([xx,0,-W/2],[xx,0,W/2],[xx,wall,W/2],[xx,wall,-W/2]);
  m.tri(A(xx,wall,-W/2),A(xx,wall,W/2),A(xx,ridge,0),tint(clay,.91),2);
  for(let j=-2;j<=2;j++){let v=j*W/4,h=ridge-(ridge-wall)*Math.abs(v)/(W/2);beam([xx,0,v],[xx,h,v],.09,.065)}
 }
 for(let u of [door-half,door+half])beam([u,0,W/2+.035],[u,1.93,W/2+.035],.11);
 beam([door-half,1.88,W/2+.035],[door+half,1.88,W/2+.035],.095);
 // Open entrance; dark interior floor, not a painted black door.
 box(m,x,y-.045,z,L-.14,.045,W-.12,dark,2);
 for(let u=-L/2;u<=L/2+.001;u+=L/Math.ceil(L/1.55)){
  beam([u,0,0],[u,ridge,0],.13,.09);
  for(let sign of [-1,1])beam([u,wall-.02,sign*W/2],[u,ridge,0],.095,.06);
  beam([u,wall,-W/2],[u,wall,W/2],.085);
 }
 beam([-L/2-.4,ridge,0],[L/2+.4,ridge,0],.12,.10);
 const eave=W/2+.53, span=L+.9;
 for(let sign of [-1,1]){
  const roof=(u,t,extra=0)=>[u,ridge+.12-(ridge-wall+.20)*t+extra,sign*eave*t];
  panel(roof(-span/2,0),roof(span/2,0),roof(span/2,1),roof(-span/2,1),tint(straw,.85),4);
  // Overlapping thatch courses, varying bundle widths and irregular eaves.
  const rows=12, cols=Math.ceil(span/.16);
  for(let j=rows-1;j>=0;j--)for(let i=0;i<cols;i++){
   const u=-span/2+i*span/cols,u1=u+span/cols+.018,t0=j/rows,t1=Math.min(1.035,(j+1.6)/rows),h=.035+.02*hash(i,j);
   const col=tint(straw,.73+.43*hash(i,j+13));
   panel(roof(u,t0,h),roof(u1,t0,h),roof(u1,t1,h+.015),roof(u,t1,h+.015),col,4);
   if(i%2===0){const mid=u+.045;m.tri(A(...roof(mid,t0,h+.012)),A(...roof(mid+.025,t1,h+.024)),A(...roof(mid-.018,t1,h+.024)),tint(col,1.13),4)}
  }
 }
 for(let i=0;i<Math.ceil(span/.17);i++){
  let u=-span/2+i*.17;
  panel([u,ridge+.18,-.21],[u+.18,ridge+.18,-.21],[u+.18,ridge+.24,0],[u,ridge+.24,0],tint(straw,.85+.3*hash(i,44)),4);
  panel([u,ridge+.24,0],[u+.18,ridge+.24,0],[u+.18,ridge+.18,.21],[u,ridge+.18,.21],tint(straw,.85+.3*hash(i,45)),4);
 }
}
global.VinorSettlement={layout,build};
})(window);
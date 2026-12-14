/* Original modular hypothetical Neolithic longhouse, metres. No external model dependency. */
(function(global){
'use strict';
const layout=[[-55,-13,15,5.6],[-69,-27,13,5.2],[-47,-30,10,4.7]];
function build(m,x,y,z,L,W,api){
 const {rgb,tint,limb,box}=api, wall=2.2,ridge=4.5;
 const wood=rgb('695039'),clay=rgb('c1a17a'),straw=rgb('9e884e'),dark=rgb('4d3a26');
 const A=(u,v,w)=>[x+u,y+v,z+w];
 const beam=(a,b,r=.075,r2=r)=>limb(m,A(...a),A(...b),r,r2,wood,7,7);
 const panel=(a,b,c,d,col=clay,k=8)=>m.quad(A(...a),A(...b),A(...c),A(...d),col,k);
 const hash=(i,j)=>{let v=Math.sin(i*127.1+j*311.7+L*17.3)*43758.5453;return v-Math.floor(v)};
 const door=-2,half=.48;
 const cord=rgb('85704a');
 function binding(u,h,v,r){
  for(let j=0;j<3;j++)for(let i=0;i<8;i++){
   const a=i*Math.PI/4,b=(i+1)*Math.PI/4,yy=h+(j-1)*.025;
   limb(m,A(u+Math.cos(a)*r,yy,v+Math.sin(a)*r),A(u+Math.cos(b)*r,yy+.003,v+Math.sin(b)*r),.009,.009,cord,4,1);
  }
 }
 // Hypothetical exposed woven repair panels, not evidence of exact wall finish.
 for(const side of [-1,1]){
 const u0=L/2-1.05,zz=side*(W/2+.045);
 for(let i=0;i<6;i++){const u=u0+i*.14;beam([u,.03,zz],[u,.39,zz],.018,.014);}
 for(let j=0;j<5;j++)for(let i=0;i<5;i++){
 const u=u0+i*.14,h=.065+j*.067,off=side*.018*((i+j)%2?1:-1);
 beam([u,h,zz+off],[u+.14,h+.008,zz-off],.012,.011);
 }
 }

 for(const sign of [-1,1]){
  const zz=sign*W/2;
  for(let i=0;i<Math.ceil(L/.42);i++){
   const a=-L/2+i*.42,b=Math.min(L/2,a+.42);
   const segments=sign===1?[[a,Math.min(b,door-half)],[Math.max(a,door+half),b]]:[[a,b]];
   for(const [lo,hi] of segments){if(hi<=lo)continue;
    for(let j=0;j<8;j++){
     let h0=j*wall/8,h1=(j+1)*wall/8,offset=sign*(.012+.006*hash(i,j));
     panel([lo,h0,zz+offset],[hi,h0,zz+offset],[hi,h1,zz+offset],[lo,h1,zz+offset],tint(clay,(.77+.22*hash(i,j))*(.82+.18*Math.min(1,h0/.65))));
    }
   }
   if(sign===1&&b>door-half&&a<door+half)panel([Math.max(a,door-half),1.83,zz],[Math.min(b,door+half),1.83,zz],[Math.min(b,door+half),wall,zz],[Math.max(a,door-half),wall,zz]);
  }
  for(let u=-L/2;u<=L/2+.001;u+=L/Math.ceil(L/2.5)){if(sign===1&&Math.abs(u-door)<half+.09)continue;beam([u,0,zz-sign*.045],[u,wall+.06,zz-sign*.045],.085,.065);}
  beam([-L/2,wall,zz],[L/2,wall,zz],.105);
 }
 for(let sign of [-1,1]){
  const xx=sign*L/2;
  panel([xx,0,-W/2],[xx,0,W/2],[xx,wall,W/2],[xx,wall,-W/2]);
  m.tri(A(xx,wall,-W/2),A(xx,wall,W/2),A(xx,ridge,0),tint(clay,.91),8);
  for(let j=-2;j<=2;j++){let v=j*W/4,h=ridge-(ridge-wall)*Math.abs(v)/(W/2);beam([xx,0,v],[xx,h,v],.09,.065)}
 }
 for(let u of [door-half,door+half])beam([u,0,W/2+.035],[u,1.93,W/2+.035],.11);
 beam([door-half,1.88,W/2+.035],[door+half,1.88,W/2+.035],.095);
 // Hypothetical entrance threshold and sheltered work surface.
 beam([door-half, .06,W/2],[door+half,.06,W/2],.065);
 for(let sign of [-1,1]){
 const zz=sign*(W/2+.018);
 for(let i=0;i<Math.ceil(L/.35);i++){
 const u=-L/2+i*.35;if(sign===1&&Math.abs(u-door)<half+.25)continue;
 const h=.12+.15*hash(i,61);
 panel([u,.015,zz],[Math.min(u+.35,L/2),.015,zz],[Math.min(u+.35,L/2),h,zz],[u,h,zz],tint(clay,.65+.12*hash(i,62)),8);
 }
 }
 // Hypothetical domestic furnishings; all dimensions in metres.
 const earth=rgb('70543b'),pottery=rgb('946344'),ash=rgb('51483b');
 function vessel(u,v,r,h){
 const type=h/r>2.3?0:h/r>1.7?1:2;
 const rings=[[[0,.48],[.12,.78],[.48,1],[.8,.85],[1,.65]],[[0,.46],[.18,.72],[.58,1],[.86,.94],[1,.82]],[[0,.45],[.22,.72],[.7,.96],[1,1]]][type];
 const n=32, rim=rings[rings.length-1][1], clayColor=tint(pottery,.85+.25*hash(Math.round(u*100),220));
 const p=(k,t)=>[u+Math.cos(t)*r*rings[k][1],rings[k][0]*h,v+Math.sin(t)*r*rings[k][1]];
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){
 const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;
 panel(p(j,a),p(j,b),p(j+1,b),p(j+1,a),tint(clayColor,.94+.12*hash(i,j+72)),10);
 }
 for(let i=0;i<n;i++){const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;const inner=(t,hh,rr)=>[u+Math.cos(t)*r*rr,hh,v+Math.sin(t)*r*rr];
 panel(inner(a,h,rim),inner(b,h,rim),inner(b,h-.015,rim*.86),inner(a,h-.015,rim*.86),clayColor,10);
 panel(inner(a,h-.015,rim*.86),inner(b,h-.015,rim*.86),inner(b,h*.55,.45),inner(a,h*.55,.45),dark,10);
 m.tri(A(u,h*.55,v),A(...inner(a,h*.55,.45)),A(...inner(b,h*.55,.45)),dark,10,[0,1,0]);
 }
 // Dark surface marks approximate paired impressed strokes; not actual carved cavities.
 if(type!==2){const mark=tint(clayColor,.48);for(let i=0;i<32;i++){const t=i*2*Math.PI/32;for(let pair=0;pair<2;pair++){const a=t+pair*.035,hh=.56+.07*(i%4<2?i%4:3-i%4);const point=(ang,f)=>{let j=0;while(j<rings.length-2&&f>rings[j+1][0])j++;let k=(f-rings[j][0])/(rings[j+1][0]-rings[j][0]);let rr=r*(rings[j][1]*(1-k)+rings[j+1][1]*k)+.002;return [u+Math.cos(ang)*rr,h*f,v+Math.sin(ang)*rr]};panel(point(a,hh),point(a+.019,hh),point(a+.027,hh+.028),point(a+.008,hh+.028),mark,10);}}}
 }
 // Household objects: illustrative regional Neolithic forms, not excavated house inventories.
 const stone=rgb('77796b'), grain=rgb('c5a36a'), basket=rgb('947449');
 const workU=L*.32,workV=-W/2+.85;
 box(m,x+workU,y+.12,z+workV,.65,.22,.38,stone,13);
 limb(m,A(workU-.22,.26,workV),A(workU+.22,.26,workV),.075,.065,tint(stone,.8),13,10);
 for(let i=0;i<24;i++){let a=hash(i,181)*6.283,r=hash(i,182)*.15;box(m,x+workU+Math.cos(a)*r,y+.24,z+workV+Math.sin(a)*r,.018,.012,.009,grain,13);}
 const bu=-L*.32,bv=W/2-.65;
 for(let j=0;j<8;j++)for(let i=0;i<16;i++){let a=i*Math.PI/8,b=(i+1)*Math.PI/8,h=.035+j*.034,r=.19+j*.009;limb(m,A(bu+r*Math.cos(a),h,bv+r*Math.sin(a)),A(bu+r*Math.cos(b),h,bv+r*Math.sin(b)),.018,.018,tint(basket,.8+.3*hash(i,j+190)),12,6);}
 for(let i=0;i<18;i++){let a=i*Math.PI/9;limb(m,A(bu+.19*Math.cos(a),.02,bv+.19*Math.sin(a)),A(bu+.26*Math.cos(a),.29,bv+.26*Math.sin(a)),.009,.009,basket,12,5);}
 if(L>12){box(m,x+L*.32,y+.39,z+W/2-.65,.24,.055,.10,stone,13);beam([L*.32-.2,.41,W/2-.65],[L*.32+.25,.41,W/2-.65],.025);}
 else {vessel(L*.32,W/2-.65,.28,.45);}
 const hearthX=L*.16;
 for(let i=0;i<4;i++){const a=i*Math.PI/4;beam([hearthX-.27*Math.cos(a),.045,-.27*Math.sin(a)],[hearthX+.27*Math.cos(a),.08,.27*Math.sin(a)],.035,.025);}
 const mat=rgb('aa925e');
 for(const side of [-1,1]){const v=side*(W/2-.65),u=-L*.32;panel([u-.85,.025,v-.32],[u-.85,.025,v+.32],[u+.85,.025,v+.32],[u+.85,.025,v-.32],mat,12);
 for(let j=0;j<20;j++){const q=u-.85+j*.085;panel([q,.028,v-.32],[q,.028,v+.32],[q+.035,.028,v+.32],[q+.035,.028,v-.32],tint(mat,.78+.2*hash(j,160)),12);}
 }

 for(let i=0;i<20;i++){const a=i*Math.PI/10,b=(i+1)*Math.PI/10;m.tri(A(hearthX,.018,0),A(hearthX+.57*Math.cos(a),.018,.43*Math.sin(a)),A(hearthX+.57*Math.cos(b),.018,.43*Math.sin(b)),tint(ash,.8+.3*hash(i,82)),2,[0,1,0]);}
 for(let i=0;i<5;i++)vessel(-L*.32+i*.52,-W/2+.55,.16+.09*hash(i,83),.32+.25*hash(i,84));
 for(let side of [-1,1]){
 const v=side*(W/2-.65),u=L*.32;
 box(m,x+u,y+.33,z+v,1.8,.09,.55,wood,1);
 for(let d of [-.7,.7])for(let w of [-.18,.18])beam([u+d,0,v+w],[u+d,.33,v+w],.055);
 }
 for(let i=0;i<5;i++){const u=-L*.3+i*.14;beam([u,.12,-W/2-.55],[u+.7,.12,-W/2-.55],.065);}
 vessel(door+.9,W/2+.65,.22,.38);
 // Open entrance; dark interior floor, not a painted black door.
 panel([-L/2,.012,-W/2],[-L/2,.012,W/2],[L/2,.012,W/2],[L/2,.012,-W/2],earth,11);
 for(let u=-L/2;u<=L/2+.001;u+=L/Math.ceil(L/1.55)){
  beam([u,0,0],[u,ridge,0],.13,.09);
  for(let sign of [-1,1])beam([u,wall-.02,sign*W/2],[u,ridge,0],.095,.06);
  beam([u,wall,-W/2],[u,wall,W/2],.085);binding(u,ridge-.10,0,.115);for(const side of [-1,1])binding(u,wall-.04,side*W/2,.105);
 }
 beam([-L/2-.4,ridge,0],[L/2+.4,ridge,0],.12,.10);
 // Hypothetical roof purlins and diagonal bracing.
 for(const sign of [-1,1]){
 for(const t of [.32,.66]){const v=sign*W/2*t,h=ridge-(ridge-wall)*t;beam([-L/2-.2,h,v],[L/2+.2,h,v],.065,.055);}
 for(const u of [-L/2+.2,L/2-.2]){const dir=u<0?1:-1;beam([u,wall-.72,sign*W/2],[u+dir*.85,wall,sign*W/2],.055,.045);}
 for(let i=0;i<Math.ceil(L/.42);i++){const u=-L/2+i*.42;if(sign===1&&Math.abs(u-door)<half+.25)continue;const h=.16+.18*hash(i,120);for(let j=0;j<3;j++){const v=sign*(W/2+.023+j*.004);beam([u,.04+j*.055,v],[Math.min(u+.29,L/2),Math.min(h,.11+j*.055),v],.012,.009);}}
 }

 if(api.hideRoof)return;
 const eave=W/2+.53, span=L+.9;
 for(let sign of [-1,1]){
  const roof=(u,t,extra=0)=>[u,ridge+.12-(ridge-wall+.20)*t+extra,sign*eave*t];
  panel(roof(-span/2,0),roof(span/2,0),roof(span/2,1),roof(-span/2,1),tint(straw,.85),9);
 // Thick eaves and gable edges, hypothetical thatch construction.
 for(let i=0;i<Math.ceil(span/.18);i++){const u=-span/2+i*.18,v=Math.min(span/2,u+.18),h=.14+.07*hash(i,145);panel(roof(u,1,.045),roof(v,1,.045),roof(v,1,-h),roof(u,1,-h),tint(straw,.64+.24*hash(i,146)),9);}
 for(const u of [-span/2,span/2])for(let j=0;j<12;j++){const a=j/12,b=(j+1)/12;panel(roof(u,a,.035),roof(u,b,.035),roof(u,b,-.15),roof(u,a,-.15),tint(straw,.72+.18*hash(j,147)),9);}

  // Overlapping thatch courses, varying bundle widths and irregular eaves.
  const rows=9, cols=Math.ceil(span/.19);
  for(let j=rows-1;j>=0;j--)for(let i=0;i<cols;i++){
   const u=-span/2+i*span/cols,u1=u+span/cols+.018,t0=j/rows,t1=Math.min(1.035+.022*(hash(i,90)-.5),(j+1.6)/rows),h=.035+.02*hash(i,j);
   const col=tint(straw,.78+.27*hash(i,j+13)+.08*Math.sin(i*.27+j*.8));
   panel(roof(u,t0,h),roof(u1,t0,h),roof(u1,t1,h+.015),roof(u,t1,h+.015),col,9);
   for(let f=0;f<3;f++){const mid=u+.025+f*.048,shift=(hash(i*3+f,j)-.5)*.045; m.tri(A(...roof(mid,t0,h+.012)),A(...roof(mid+shift+.009,t1,h+.024)),A(...roof(mid+shift-.009,t1,h+.024)),tint(col,.85+.25*hash(i*3+f,j+5)),4)}
   if(j===rows-1){const end=1.015+.025*hash(i,71);panel(roof(u,.985,h),roof(u1,.985,h),roof(u1,end,h-.035),roof(u,end,h-.035),tint(col,.78),9);}
  }
 }
 for(let i=0;i<Math.ceil(span/.17);i++){
  let u=-span/2+i*.17;
  panel([u,ridge+.18,-.21],[u+.18,ridge+.18,-.21],[u+.18,ridge+.24,0],[u,ridge+.24,0],tint(straw,.85+.3*hash(i,44)),9);
  panel([u,ridge+.24,0],[u+.18,ridge+.24,0],[u+.18,ridge+.18,.21],[u,ridge+.18,.21],tint(straw,.85+.3*hash(i,45)),9);
 }
}
global.VinorSettlement={layout,build,version:'3.2.7'};
})(window);
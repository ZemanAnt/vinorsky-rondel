/* Native Visual Engine 4 Fusion: shared frame policy, no Babylon dependency. */
(function(g){'use strict';
const profiles=Object.freeze({mobile:Object.freeze({pixel:1,shadowSamples:9}),balanced:Object.freeze({pixel:1.35,shadowSamples:25}),high:Object.freeze({pixel:1.8,shadowSamples:25})});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
function frame(quality,dpr,sun){const p=profiles[quality]||profiles.balanced;const day=.025+.975*smooth(-.23,.19,sun[1]);return {pixel:Math.min(Math.max(1,dpr||1),p.pixel),day,sky:[.035,.055,.10].map((v,i)=>v+([.67,.73,.68][i]-v)*day),shadowSamples:p.shadowSamples};}
g.VinorVisual4=Object.freeze({version:'3.3.0',profiles,frame});
})(window);
import{rutherfordImpactState,type RutherfordInputs}from'./rutherfordImpact';
export type RutherfordPoint=[number,number,number];
/** Fixed presentation conversion across all b/E settings: 2500 fm maps to five scene units. */
export const rutherfordSceneUnitsPerFm=.002;
const metresToScene=rutherfordSceneUnitsPerFm*1e15;
interface PathPoint{position:RutherfordPoint;seconds:number}
const pathCache=new Map<string,PathPoint[]>();
function pathFor(s:ReturnType<typeof rutherfordImpactState>){
 const key=`${s.inputs.energyMeV}:${s.inputs.impactFm}`;let cached=pathCache.get(key);
 if(!cached){cached=Array.from({length:257},(_,i)=>{const h=-s.hMax+2*s.hMax*i/256,ch=Math.cosh(h),sh=Math.sinh(h),u=s.aM*(s.eccentricity+ch),w=s.aM*s.beta*sh,relative=s.timeScaleSeconds*(s.eccentricity*sh+h),fraction=(relative+s.totalFlightSeconds/2)/s.totalFlightSeconds;return{position:[(-u+s.beta*w)/s.eccentricity*metresToScene,(s.beta*u+w)/s.eccentricity*metresToScene,0]as RutherfordPoint,seconds:i===0?40:i===256?160:40+120*fraction}});if(pathCache.size>=8)pathCache.delete(pathCache.keys().next().value!);pathCache.set(key,cached);}
 return cached.map(p=>({seconds:p.seconds,position:[...p.position]as RutherfordPoint}));
}
export function rutherfordImpactGeometry(inputs:RutherfordInputs){
 const state=rutherfordImpactState(inputs),position:RutherfordPoint=[state.positionM[0]*metresToScene,state.positionM[1]*metresToScene,0],path=pathFor(state),vx=state.renderVelocityMS[0],vy=state.renderVelocityMS[1],force=state.renderForceN,norm=Math.hypot(...force);
 const velocityTip:RutherfordPoint=[position[0]+vx/2e7*.9,position[1]+vy/2e7*.9,position[2]],forceTip:RutherfordPoint=norm?[position[0]+force[0]/norm*.6,position[1]+force[1]/norm*.6,position[2]]:[...position];
 return{state,path,position,velocityTip,forceTip,showPacket:state.launched,showVectors:state.inFlight,packetRadius:Math.min(.04,state.radiusM*metresToScene*.2),nucleusSymbolRadius:.02,cutoffScene:5,impactAsymptoteScene:inputs.impactFm*rutherfordSceneUnitsPerFm,
  predictedClosestPosition:[-state.aM*(state.eccentricity+1)/state.eccentricity*metresToScene,state.aM*state.beta*(state.eccentricity+1)/state.eccentricity*metresToScene,0]as RutherfordPoint,
  vectorScale:'Velocity arrows: 0.9 scene units per 20000000 m/s. Force arrows show direction only; consult the numerical force. Symbols are enlarged and not physical radii.'};
}
/** Clip real sampled segments to a fixed inspection square without inventing connectors. */
export function clipRutherfordPath(points:RutherfordPoint[],halfSpan:number):RutherfordPoint[][]{
 if(!Number.isFinite(halfSpan)||halfSpan<=0||points.some(p=>p.length!==3||p.some(v=>!Number.isFinite(v))))throw new RangeError('Finite path and positive inspection bounds required');
 const parts:RutherfordPoint[][]=[];
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],dx=b[0]-a[0],dy=b[1]-a[1];let lo=0,hi=1,valid=true;
  for(const[p,q]of[[-dx,a[0]+halfSpan],[dx,halfSpan-a[0]],[-dy,a[1]+halfSpan],[dy,halfSpan-a[1]]]){if(p===0){if(q<0){valid=false;break}}else{const t=q/p;if(p<0)lo=Math.max(lo,t);else hi=Math.min(hi,t);if(lo>hi){valid=false;break}}}
  if(!valid)continue;const at=(t:number)=>a.map((v,j)=>v+(b[j]-v)*t)as RutherfordPoint,start=at(lo),end=at(hi),last=parts.at(-1);
  if(Math.hypot(...end.map((v,j)=>v-start[j]))<1e-12)continue;
  if(last&&Math.hypot(...last.at(-1)!.map((v,j)=>v-start[j]))<1e-10)last.push(end);else parts.push([start,end]);
 }return parts;
}
/** SVG symbol floors are display sizes, reduced on very small scales to avoid false collisions. */
export function rutherfordSvgRadii(g:Pick<ReturnType<typeof rutherfordImpactGeometry>,'nucleusSymbolRadius'|'packetRadius'>,unit:number){
 if(!Number.isFinite(unit)||unit<=0)throw new RangeError('Positive finite SVG scale required');
 const floorScale=Math.min(1,unit/49);return{nucleus:Math.max(1.4*floorScale,g.nucleusSymbolRadius*unit),packet:Math.max(.7*floorScale,g.packetRadius*unit)};
}

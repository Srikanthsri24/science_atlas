import{defaultPolymerNetwork,polymerNetworkState,type PolymerNetworkInputs}from './polymerNetwork';
export type NetworkPoint=[number,number,number];
export interface NetworkEdge{a:number;b:number;permanent:boolean}
/** Original schematic topology: not atomic coordinates or a fitted molecular network. */
export function polymerTopology(network:boolean,strain:number,magnification=10){
 if(!Number.isFinite(strain)||strain<0||strain>=.1||!Number.isFinite(magnification)||magnification<1||magnification>10)throw new RangeError('Small strain and 1–10 display magnification required');
 const stretch=1+magnification*strain,transverse=1/Math.sqrt(stretch),points:NetworkPoint[]=[],edges:NetworkEdge[]=[];
 for(let chain=0;chain<4;chain++)for(let bead=0;bead<10;bead++){
  const x=(chain%2?1:-1)*.5+.13*Math.sin(bead*1.8+chain),y=(bead/9-.5)*2,z=(chain<2?-1:1)*.35+.1*Math.cos(bead*1.3+chain);
  points.push([x*transverse,y*stretch,z*transverse]);if(bead)edges.push({a:chain*10+bead-1,b:chain*10+bead,permanent:false});
 }
 if(network)for(let chain=0;chain<3;chain++)for(const bead of [2,7])edges.push({a:chain*10+bead,b:(chain+1)*10+bead,permanent:true});
 return{points,edges,stretch,transverse,magnification,scope:'Schematic chain topology under an affine illustration. Displacement magnification is equal for both panels; topology is not atomic geometry or a derivation of the selected mechanical moduli. Crosslinks persist at every model temperature. Apparent shape changes are driven by the computed macroscopic strain, not molecular dynamics.'};
}
export function polymerNetworkGeometry(raw:PolymerNetworkInputs,portrait=false,magnification=10){
 const state=polymerNetworkState(raw);
 const panels=state.panels.map((p,i)=>({model:p,topology:polymerTopology(i===1,p.strain,magnification),offset:(portrait?[0,i? -3.5:3.5,0]:[i?3.1:-3.1,0,0])as NetworkPoint,
  // Scene length units are explicitly a magnified display, physical mm stay in state.
  gaugeDisplay:2.3*(1+magnification*p.strain),physicalGaugeMm:p.currentLengthMm,colour:i?'#b99afa':'#6acbd9'}));
 const bounds={min:(portrait?[-2.8,-6.8,-1.8]:[-5.9,-3.3,-1.8])as NetworkPoint,max:(portrait?[2.8,6.8,1.8]:[5.9,3.3,1.8])as NetworkPoint};
 return{state,panels,portrait,magnification,bounds};
}
export const polymerNetworkGuideDuration=180;
export function polymerNetworkGuide(seconds:number){
 if(!Number.isFinite(seconds)||seconds<0||seconds>180)throw new RangeError('Guide duration0–180seconds');
 const elapsedSeconds=seconds<15?0:seconds<105?(seconds-15)*2:180+(seconds-105)*5.6;
 const caption=seconds<15?'Apply the same small tensile stress to both selected references. Distinguish separate chains from a permanently crosslinked, already cured network.':seconds<60?'Hold the load. Both specimens creep; the equilibrium spring limits the cured-network response in this model. A thermoset is not perfectly rigid.':seconds<105?'Observe extension and record physical millimetres separately from the tenfold display displacement. The topology inset is schematic, not molecular dynamics.':seconds<145?'Remove the load. Both recover an instantaneous elastic component. The terminal reference retains viscous extension; the network continues delayed recovery.':'Compare stored elastic energy, dissipated work and residual extension. Heating changes selected mobility, not permanent crosslinks; glass transition, curing and degradation are not simulated.';
 return{seconds,inputs:{...defaultPolymerNetwork,elapsedSeconds},caption};
}

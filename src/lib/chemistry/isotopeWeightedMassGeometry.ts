import{isotopeWeightedMassState,type IsotopeInputs}from'./isotopeWeightedMass';
export type IsotopePoint=[number,number,number];
/** One immutable metres-to-scene conversion across all elements, populations, B and U. */
export const isotopeSceneScale=10;
export const isotopeFieldBounds=Object.freeze({xMin:0,xMax:.42,yMin:0,yMax:.84});
export function isotopeWeightedMassGeometry(inputs:IsotopeInputs){
 const state=isotopeWeightedMassState(inputs),scale=isotopeSceneScale;
 const paths=state.isotopes.map(a=>{
  const points:IsotopePoint[]=Array.from({length:97},(_,i)=>{const theta=i/96*Math.PI;return[i===0||i===96?0:a.radiusM*Math.sin(theta)*scale,a.radiusM*(1-Math.cos(theta))*scale,0]});
  const position:IsotopePoint=[a.positionM[0]*scale,a.positionM[1]*scale,.08];
  const arrow=(v:[number,number],length:number):IsotopePoint=>{const norm=Math.hypot(...v);return norm?[position[0]+v[0]/norm*length,position[1]+v[1]/norm*length,position[2]]:[...position]};
  return{label:a.label,color:a.color,points,position,visible:a.count>0,showMarker:a.launched,velocityTip:arrow(a.velocityMS,.65),forceTip:arrow(a.magneticForceN,.5),showVectors:a.inFlight,impact:[0,a.impactHeightM*scale,.08]as IsotopePoint};
 });
 // Inset is deliberately a separate enlarged detector scale, never used for the main apparatus.
 const active=state.isotopes.filter(a=>a.count>0),heights=(active.length?active:state.isotopes).map(a=>a.impactHeightM),lo=Math.min(...heights),hi=Math.max(...heights),span=Math.max(.002,hi-lo),mid=(lo+hi)/2;
 const detector=state.isotopes.map(a=>({label:a.label,color:a.color,count:a.collectedCount,assignedCount:a.count,impactM:a.impactHeightM,insetFraction:.5+(a.impactHeightM-mid)/(span*1.4)}));
 return{state,paths,detector,insetBoundsM:[mid-span*.7,mid+span*.7]as[number,number],fieldBounds:isotopeFieldBounds,scale};
}

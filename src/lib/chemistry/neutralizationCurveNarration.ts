import {neutralizationCurve,programmedVolume,type CurveInputs} from './neutralizationCurve';
export function curveNarration(inputs:CurveInputs){
 if(inputs.seconds<30)return 'Record the initial burette reading and sample preparation. The graph uses arrived volume; aliquots still in air are not part of the receiving solution.';
 if(inputs.plannedMl===0)return 'No-addition control: no aliquot leaves the burette, no titrant arrives and sample pH stays at its initial value. This run cannot provide an observed equivalence bracket.';
 if(inputs.sampleMolL===0)return 'Water-sample control: added strong titrant changes pH, but there is no nonzero sample amount from which to infer an equivalence.';
 if(inputs.titrantMolL===0)return 'Water-titrant control: the sample is diluted. No opposite strong reagent is supplied, so no equivalence or sample concentration can be inferred.';
 if(inputs.seconds<210.45)return 'Follow release, flight and arrival separately. Save pH observations near the steep change. The selected fine region is a dosing choice; it is not automatically the true equivalence.';
 return 'Delivery has finished. Use saved observations to bracket neutrality and report a finite-volume estimate. A known model prediction cannot replace missing observations.';
}
export function curveApparatus(inputs:CurveInputs){
 const q=neutralizationCurve(inputs),waterHeight=(inputs.sampleMl+q.arrivedMl)/100*2.4;
 const flowing=inputs.seconds>=30&&inputs.seconds<210&&programmedVolume(inputs,Math.min(240,inputs.seconds+.001))>programmedVolume(inputs);
 return{meniscusY:10-q.readingMl/50*6,waterHeight,stopcockAngle:flowing?Math.PI/2:0,droplets:q.droplets.map(d=>({...d,y:3.6-(3.6-.15-waterHeight)*d.fraction*d.fraction}))};
}

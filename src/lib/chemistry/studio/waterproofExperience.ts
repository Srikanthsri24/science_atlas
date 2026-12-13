import{waterproofState,type WaterproofSample}from'../waterproof';
/** Centimetre reference apparatus. Only the upper area enters the drainage law. */
export const barrierGeometry={upperAreaCm2:5,collectorAreaCm2:20,upperBottomCm:4,upperHeightCm:8.6,collectorBottomCm:0,collectorHeightCm:2.15}as const;
export function barrierExperience(sample:WaterproofSample,time:number,initialMl:number,punctured:boolean){const q=waterproofState(sample,time,initialMl,barrierGeometry.upperAreaCm2,punctured);return{...q,upperRadiusCm:Math.sqrt(barrierGeometry.upperAreaCm2/Math.PI),collectorRadiusCm:Math.sqrt(barrierGeometry.collectorAreaCm2/Math.PI),upperWaterHeightCm:q.remainingMl/barrierGeometry.upperAreaCm2,collectorWaterHeightCm:q.collectedMl/barrierGeometry.collectorAreaCm2}}

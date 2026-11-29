import {fuelCalorimetryState,defaultFuelCalorimetry,type FuelCalorimetryInputs} from './fuelCalorimetry';
export type CalorimetryVector=[number,number,number];
export type CalorimetryStation='heat'|'weigh-before'|'weigh-after';
export function fuelCalorimetryGeometry(raw:FuelCalorimetryInputs,station:CalorimetryStation='heat',portrait=false){
 const state=fuelCalorimetryState(raw),q=state.inputs;
 if(!['heat','weigh-before','weigh-after'].includes(station))throw new RangeError('Choose a calorimeter station');
 if(station==='weigh-before'&&q.seconds!==0)throw new RangeError('Before weighing needs an unburned preparation');
 if(station==='weigh-after'&&state.remainingFuelG!==0)throw new RangeError('After weighing requires exhausted, unlit reference fuel');
 const canBase:CalorimetryVector=portrait?[0,8,0]:[2,5,0];
 const balance:CalorimetryVector=portrait?[0,-3,0]:[-7,0,0];
 const heatBurner:CalorimetryVector=[canBase[0],canBase[1]-4.8,0];
 const burner:CalorimetryVector=station==='heat'?heatBurner:[balance[0],balance[1]+.8,0];
 // Can radius3cm and scene scale1.5cm/unit; 1g≈1cm³ is a stated drawing
 // approximation only. It does not enter the thermal energy calculation.
 const cmPerUnit=1.5,canRadiusCm=3,waterHeight=q.waterG/(Math.PI*canRadiusCm**2)/cmPerUnit;
 const waterTop=canBase[1]+waterHeight;
 const flameVisible=station==='heat'&&state.burning;
 const flame=Array.from({length:17},(_,i)=>{const u=i/16;return{radius:(.44*(1-u)+.025)*(1+.08*Math.sin(q.seconds*17+u*8)),position:[burner[0]+.08*u*Math.sin(q.seconds*11+u*5),burner[1]+1.8+u*2.5,0] as CalorimetryVector}});
 const thermometerBase:CalorimetryVector=[canBase[0]+.65,canBase[1]+.4,.9];
 const thermometerTop:CalorimetryVector=[thermometerBase[0],canBase[1]+8,.9];
 const thermometerColumn=.4+6*(state.temperatureC-20)/40;
 const ticks=[20,30,40,50,60].map(temperature=>({temperature,position:[thermometerBase[0]+.35,thermometerBase[1]+.4+6*(temperature-20)/40,.9] as CalorimetryVector}));
 const stirrer:CalorimetryVector=[canBase[0]-.7,canBase[1]+.55,.4];
 const stirrerAngle=q.seconds*2.3;
 const heatMarkers=Array.from({length:7},(_,i)=>({id:i,visible:flameVisible,position:[canBase[0]+.65*Math.sin(i*2.4),canBase[1]-2.9+((q.seconds*.7+i/7)%1)*2.5,.3] as CalorimetryVector}));
 const scaleReadingG=station==='weigh-before'?state.beforeBurnerG:station==='weigh-after'?state.afterBurnerG:null;
 return{state,station,canBase,balance,burner,heatBurner,waterHeight,waterTop,canRadius:2,canHeight:7,flameVisible,flame,thermometerBase,thermometerTop,thermometerColumn,ticks,stirrer,stirrerAngle,heatMarkers,scaleReadingG,
  fuelGaugeFraction:state.remainingFuelG/.4,
  bounds:{min:[portrait?-6.5:-12,portrait?-5:-2,-3] as CalorimetryVector,max:[portrait?6.5:9,portrait?18:15,4] as CalorimetryVector},
  scope:'Cutaway copper-coloured can and stirred water illustrate one well-mixed temperature. Water height uses an approximate1g/cm³ drawing conversion and a3cm inner radius; thermal mass uses grams directly. Thermometer column is a labelled20–60°C virtual scale, not flame temperature. The same unlit burner moves to the balance only for before/fully exhausted after readings. Rising markers and flame flicker are explanatory, not CFD or heat-radiation calibration.'};
}
export const fuelCalorimetryGuideDuration=180;
export function fuelCalorimetryGuide(seconds:number){
 if(!Number.isFinite(seconds)||seconds<0||seconds>180)throw new RangeError('Guide time0–180seconds');
 const index=Math.min(1,Math.floor(seconds/90)),local=seconds-index*90,fuel=index===0?'methanol':'ethanol';
 const station:CalorimetryStation=local<10?'weigh-before':local<80?'heat':'weigh-after';
 const physicalSeconds=local<10?0:local<70?(local-10)/60*100:local<80?100+(local-70)*2:120;
 const inputs:FuelCalorimetryInputs={...defaultFuelCalorimetry,fuel,seconds:physicalSeconds};
 const caption=local<10?'Weigh the unlit virtual burner before heating. Keep fuel mass, water mass and can heat capacity the same for both fuels.':local<70?'Follow fuel consumption, rising water temperature and heat escaping. Water and copper-coloured can both store captured energy.':local<80?'The finite fuel has been exhausted. The flame stops, but the water and can continue losing heat to the surroundings.':'Weigh the exhausted unlit burner and record the water temperature. Calculate water heat per gram, then distinguish this apparent reading from the reference heat and the known model heat losses.';
 return{seconds,localSeconds:local,inputs,station,caption};
}

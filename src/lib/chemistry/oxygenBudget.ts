import {combustionChannels,channelFormation} from './combustionChannels';
import{decimalRatio as R,ratioAdd as add,ratioSubtract as sub,ratioMultiply as mul,ratioDivide as div,ratioCompare as cmp,ratioNumber as num}from'./stoichiometricRational';
const zero=R(0),one=R(1),two=R(2),half=R(.5);
const sum=(...items:ReturnType<typeof R>[])=>items.reduce(add,zero);
/** Formal methane product-allocation family, not a chemical-yield predictor.
 * Reacted hydrogen is assigned to H2O(g); carbon fractions select CO2/CO/C. */
export interface OxygenBudgetInputs{fuelMmol:number;oxygenMmol:number;co2Fraction:number;coFraction:number;conversion:number}
export const defaultOxygenBudget:OxygenBudgetInputs={fuelMmol:1,oxygenMmol:1.5,co2Fraction:0,coFraction:1,conversion:1};
export function validateOxygenBudget(raw:unknown):OxygenBudgetInputs{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new TypeError('Explicit oxygen-budget preparation required');
 const q=raw as OxygenBudgetInputs;
 for(const[key,max]of[['fuelMmol',2],['oxygenMmol',5],['co2Fraction',1],['coFraction',1],['conversion',1]]as const)
  if(typeof q[key]!=='number'||!Number.isFinite(q[key])||q[key]<0||q[key]>max)throw new RangeError(key);
 if(cmp(add(R(q.co2Fraction),R(q.coFraction)),one)>0)throw new RangeError('Carbon fractions must sum to at most one');
 if((q.fuelMmol>0&&q.fuelMmol<1e-12)||(q.oxygenMmol>0&&q.oxygenMmol<1e-12))throw new RangeError('Nonzero preparation amounts must be at least1e-12mmol');
 return{fuelMmol:q.fuelMmol,oxygenMmol:q.oxygenMmol,co2Fraction:q.co2Fraction,coFraction:q.coFraction,conversion:q.conversion};
}
export type MixturePoint=[co2Fraction:number,coFraction:number];
/** Analytic intersection of x>=0,y>=0,x+y<=1 with x+y/2<=b.
 * The polygon includes zero-area valid boundary points; zero fuel is undefined. */
export function oxygenBudgetRegion(fuelMmol:number,oxygenMmol:number){
 validateOxygenBudget({...defaultOxygenBudget,fuelMmol,oxygenMmol});
 if(fuelMmol===0)return{oxygenPerFuel:null,budget:null,vertices:[] as MixturePoint[],area:null,coverage:null,status:'undefined: no prepared fuel' as const};
 const f=R(fuelMmol),o=R(oxygenMmol),b=div(sub(o,f),f),oxygenPerFuel=num(div(o,f)),budget=num(b);
 if(cmp(b,zero)<0)return{oxygenPerFuel,budget,vertices:[] as MixturePoint[],area:0,coverage:0,status:'no full-conversion mixture in this family' as const};
 if(cmp(b,zero)===0)return{oxygenPerFuel,budget,vertices:[[0,0]] as MixturePoint[],area:0,coverage:0,status:'only the carbon-reference allocation' as const};
 if(cmp(b,one)>=0)return{oxygenPerFuel,budget,vertices:[[0,0],[1,0],[0,1]] as MixturePoint[],area:.5,coverage:1,status:'all selected allocations fit the oxygen budget' as const};
 const low=cmp(b,half)<=0;
 const vertices:MixturePoint[]=low?[[0,0],[budget,0],[0,num(mul(two,b))]]:[[0,0],[budget,0],[num(sub(mul(two,b),one)),num(sub(two,mul(two,b)))],[0,1]];
 const areaExact=low?mul(b,b):sub(half,mul(sub(one,b),sub(one,b)));
 return{oxygenPerFuel,budget,vertices,area:num(areaExact),coverage:num(mul(two,areaExact)),status:'restricted full-conversion allocations' as const};
}
export function oxygenBudgetState(raw:unknown){
 const q=validateOxygenBudget(raw),region=oxygenBudgetRegion(q.fuelMmol,q.oxygenMmol);
 const f=R(q.fuelMmol),o=R(q.oxygenMmol),x=R(q.co2Fraction),y=R(q.coFraction),c=R(q.conversion);
 const carbon=sub(one,add(x,y)),r=add(one,add(x,mul(half,y))),demand=mul(f,r);
 const possible=q.fuelMmol===0?null:cmp(o,demand)>=0;
 const cap=possible?f:cmp(f,div(o,r))<=0?f:div(o,r),extent=mul(cap,c),used=mul(extent,r);
 const fuelLeft=sub(f,extent),oxygenLeft=sub(o,used),co2=mul(extent,x),co=mul(extent,y),solid=mul(extent,carbon),water=mul(two,extent);
 const enthalpy=sub(sum(mul(x,R(combustionChannels.complete.formationKJmol)),mul(y,R(combustionChannels['carbon-monoxide'].formationKJmol)),mul(two,R(channelFormation.waterGas))),R(channelFormation.methane));
 const carbonFraction=num(carbon),requiredRatio=num(r),oxygenForAllMmol=num(demand),selectedFullConversionPossible=possible,capacityMmol=num(cap),extentMmol=num(extent),oxygenLimited=q.fuelMmol>0&&!possible;
 const oxygenUsedMmol=num(used),fuelRemainingMmol=num(fuelLeft),oxygenRemainingMmol=num(oxygenLeft),co2Mmol=num(co2),coMmol=num(co),carbonMmol=num(solid),waterGasMmol=num(water),deltaHKJmol=num(enthalpy),releaseJ=num(mul(sub(zero,enthalpy),extent));
 const before={C:num(f),H:num(mul(R(4),f)),O:num(mul(two,o))};
 const after={C:num(sum(fuelLeft,co2,co,solid)),H:num(add(mul(R(4),fuelLeft),mul(two,water))),O:num(sum(mul(two,oxygenLeft),mul(two,co2),co,water))};
 return{inputs:q,region,carbonFraction,requiredRatio,oxygenForAllMmol,selectedFullConversionPossible,capacityMmol,extentMmol,oxygenLimited,oxygenUsedMmol,fuelRemainingMmol,oxygenRemainingMmol,co2Mmol,coMmol,carbonMmol,waterGasMmol,deltaHKJmol,releaseJ,before,after,
 scope:'Explicit carbon allocation and prescribed conversion within an all-reacted-hydrogen-to-gas-water family. Oxygen supply constrains balances but does not determine real CO/soot yield, equilibrium, flame colour, temperature or rate. Graphite is an elemental thermochemical reference, not calibrated real soot. A point outside the full-conversion region can still describe partial conversion with unreacted methane. Region area is a geometric fraction, not a probability of a product mixture. Stoichiometric inputs use their canonical decimal values with exact rational balances before conversion to display numbers.'};
}

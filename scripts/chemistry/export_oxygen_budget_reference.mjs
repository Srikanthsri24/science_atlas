import{writeFileSync}from'node:fs';import{loadTs}from'../../tests/load-ts.mjs';
const M=await loadTs('src/lib/chemistry/oxygenBudget.ts'),G=await loadTs('src/lib/chemistry/oxygenBudgetGeometry.ts'),cases=[];
const add=input=>cases.push({input,output:M.oxygenBudgetState(input)});
for(const fuelMmol of [0,.125,1,2])for(const oxygenMmol of [0,1e-12,.5,1,1.5,2,5])for(const co2Fraction of [0,.25,.5,.75,1])for(const coFraction of [0,.25,.5,.75,1])if(co2Fraction+coFraction<=1)for(const conversion of [0,.1,1])add({fuelMmol,oxygenMmol,co2Fraction,coFraction,conversion});
for(const oxygenMmol of [1-1e-12,1,1+1e-12,1.5-1e-12,1.5,1.5+1e-12,2-1e-12,2,2+1e-12])for(const [co2Fraction,coFraction] of [[0,0],[0,1],[.5,0],[1,0]])add({fuelMmol:1,oxygenMmol,co2Fraction,coFraction,conversion:1});
for(let i=0;i<=100;i++)for(const coFraction of [0,(100-i)/100]){
 const co2Fraction=i/100,oxygenMmol=Number((1+co2Fraction+.5*coFraction).toFixed(3));
 add({fuelMmol:1,oxygenMmol,co2Fraction,coFraction,conversion:1});
}
let seed=130;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
for(let i=0;i<500;i++){const co2Fraction=random(),coFraction=(1-co2Fraction)*random();add({fuelMmol:2*random(),oxygenMmol:5*random(),co2Fraction,coFraction,conversion:i%2?1:random()});}
for(let guideSeconds=0;guideSeconds<=180;guideSeconds+=.5){const input=G.oxygenBudgetGuide(guideSeconds).inputs;cases.push({input,output:M.oxygenBudgetState(input),guideSeconds});}
writeFileSync(process.argv[2],JSON.stringify({cases}));console.log(`Exported ${cases.length} oxygen-budget cases including361guide samples`);

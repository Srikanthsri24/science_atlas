import test from'node:test';import assert from'node:assert/strict';import{loadTs}from'./load-ts.mjs';
const M=await loadTs('src/lib/chemistry/fuelCalorimetryGeometry.ts'),C=await loadTs('src/lib/chemistry/fuelCalorimetry.ts');
test('water, immersed bulb and thermometer remain inside supported apparatus ranges',()=>{
 for(const portrait of [false,true])for(const waterG of [50,250])for(const seconds of [0,50,100,240]){
  const g=M.fuelCalorimetryGeometry({...C.defaultFuelCalorimetry,waterG,seconds},'heat',portrait);
  assert.ok(g.waterHeight>0&&g.waterHeight<g.canHeight);assert.ok(g.thermometerBase[1]<g.waterTop);assert.ok(g.thermometerColumn>0&&g.thermometerColumn<6.5);
  for(const p of [g.canBase,g.balance,g.burner,g.thermometerBase,g.thermometerTop,...g.flame.map(x=>x.position)])p.forEach((v,i)=>assert.ok(v>=g.bounds.min[i]&&v<=g.bounds.max[i]));
 }
});
test('the single burner is never weighed while its reference fuel is burning',()=>{
 const q=C.defaultFuelCalorimetry;
 const before=M.fuelCalorimetryGeometry(q,'weigh-before');assert.equal(before.flameVisible,false);assert.equal(before.scaleReadingG,100.2);
 assert.throws(()=>M.fuelCalorimetryGeometry({...q,seconds:50},'weigh-after'));
 assert.throws(()=>M.fuelCalorimetryGeometry({...q,seconds:50},'weigh-before'));
 const after=M.fuelCalorimetryGeometry({...q,seconds:120},'weigh-after');assert.equal(after.flameVisible,false);assert.equal(after.scaleReadingG,100);assert.equal(after.state.burnedG,.2);
});
test('three-minute guide includes two complete heat/cool/weigh investigations',()=>{
 assert.equal(M.fuelCalorimetryGuideDuration,180);
 for(const offset of [0,90]){
  const before=M.fuelCalorimetryGuide(offset+5),hot=M.fuelCalorimetryGuide(offset+40),cool=M.fuelCalorimetryGuide(offset+75),after=M.fuelCalorimetryGuide(offset+85);
  assert.equal(before.station,'weigh-before');assert.equal(hot.inputs.seconds,50);assert.equal(cool.inputs.seconds,110);assert.equal(after.station,'weigh-after');
  for(const g of [before,hot,cool,after])assert.doesNotThrow(()=>M.fuelCalorimetryGeometry(g.inputs,g.station));
 }
 assert.equal(M.fuelCalorimetryGuide(180).inputs.fuel,'ethanol');
 for(const t of [-1,181,NaN])assert.throws(()=>M.fuelCalorimetryGuide(t));
});

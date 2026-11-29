import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTs } from './load-ts.mjs';
const M=await loadTs('src/lib/chemistry/combustionChannelsGeometry.ts');
test('all symbolic channels retain every distinct atom at both endpoints',()=>{
 for(const channel of ['complete','carbon-monoxide','solid-carbon']) for(const portrait of [false,true]) {
  for(const conversion of [0,.1,.5,.9,1]) {
   const g=M.combustionChannelGeometry({channel,fuelMmol:1,oxygenMmol:2,conversion},portrait);
   assert.equal(g.atoms.filter(a=>a.element==='C').length,2);assert.equal(g.atoms.filter(a=>a.element==='H').length,8);
   assert.equal(g.atoms.filter(a=>a.element==='O').length,channel==='complete'?8:channel==='carbon-monoxide'?6:4);
   assert.equal(new Set(g.atoms.map(a=>a.id)).size,g.atoms.length);
   assert.equal(new Set(g.atoms.map(a=>JSON.stringify(a.target))).size,g.atoms.length);
   for(const bond of g.productBonds){const a=g.atoms.find(a=>a.id===bond.from),b=g.atoms.find(a=>a.id===bond.to);assert.ok(!(a.element==='H'&&b.element==='H'),'water must have O–H connectivity, never H–H');}
   for(const a of g.atoms){assert.ok(a.position.every(Number.isFinite));a.position.forEach((v,i)=>assert.ok(v-a.radius>=g.bounds.min[i]&&v+a.radius<=g.bounds.max[i]));if(conversion===0)assert.deepEqual(a.position,a.source.position);if(conversion===1)assert.deepEqual(a.position,a.target.position);}
  }
 }
});
test('three-minute guide includes actual changing progress and each selected channel',()=>{
 assert.equal(M.combustionChannelGuideDuration,180);
 for(let i=0;i<3;i++){
  const start=M.combustionChannelGuide(i*60+10),middle=M.combustionChannelGuide(i*60+30),end=M.combustionChannelGuide(i*60+50);
  assert.equal(start.conversion,0);assert.equal(middle.conversion,.5);assert.equal(end.conversion,1);assert.equal(start.channel,end.channel);
 }
 assert.equal(M.combustionChannelGuide(180).conversion,1);
 for(const t of [-1,181,NaN,Infinity]) assert.throws(()=>M.combustionChannelGuide(t));
});

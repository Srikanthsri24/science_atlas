import test from'node:test';import assert from'node:assert/strict';import{loadTs}from'./load-ts.mjs';
const{moleCountingGeometry:g}=await loadTs('src/lib/chemistry/moleCountingGeometry.ts');const{defaultMoleCounting:d}=await loadTs('src/lib/chemistry/moleCounting.ts');
test('transfer markers begin at release, follow the stated flight delay and stop after final arrival',()=>{
 for(const seconds of [0,29.99,110.75,125,180])assert.equal(g({...d,seconds}).samples[0].packets.length,0);
 const a=g({...d,seconds:30.5}).samples[0];assert.ok(a.packets.length>0);assert.equal(a.receivedFraction,0);
 for(const p of a.packets){assert.ok(p.age>=0&&p.age<.75);assert.ok(p.position[0]>=a.source[0]&&p.position[0]<=a.receiver[0]);assert.ok(p.position[1]>=a.receiver[1]&&p.position[1]<=a.source[1]);}
});
test('empty stocks show no transfer or normalized specimen inventory',()=>{
 const a=g({...d,massG:0,seconds:50}).samples;assert.ok(a.every(a=>a.packets.length===0&&a.sourceFraction===0&&a.receivedFraction===0));
});
test('normalized liquid fill and solid aggregate volume encode mass fraction without an implied density assay',()=>{
 const a=g({...d,seconds:50}).samples[0];assert.ok(Math.abs(a.sourceAggregateScale**3-a.sourceFraction)<1e-12);assert.ok(Math.abs(a.receivedAggregateScale**3-a.receivedFraction)<1e-12);
});
test('whole transfer sweep is finite, bounded and keeps the references spatially separate',()=>{
 for(let seconds=0;seconds<=180;seconds+=.25){const s=g({...d,seconds});assert.equal(s.samples[1].z-s.samples[0].z,4.4);for(const a of s.samples){for(const v of [...a.source,...a.receiver,a.sourceFraction,a.receivedFraction])assert.ok(Number.isFinite(v));assert.ok(a.sourceFraction>=0&&a.sourceFraction<=1&&a.receivedFraction>=0&&a.receivedFraction<=1);for(const p of a.packets)assert.equal(p.position[2],a.z);}}
});

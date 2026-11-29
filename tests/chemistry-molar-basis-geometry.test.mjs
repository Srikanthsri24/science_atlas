import test from 'node:test';import assert from 'node:assert/strict';import {loadTs} from './load-ts.mjs';
const m=await loadTs('src/lib/chemistry/molarBasis.ts');const {molarBasisGeometry:g}=await loadTs('src/lib/chemistry/molarBasisGeometry.ts');
test('the supported transfer path starts at the outlet and lands inside the receiver',()=>{
 let active=0;
 for(let seconds=0;seconds<=200;seconds+=.1){const a=g({...m.defaultMolarBasis,seconds});
  for(const p of a.packets){active++;assert(p.progress>=0&&p.progress<1);assert(p.position.every(Number.isFinite));assert(p.position[0]>=a.source[0]&&p.position[0]<=a.receiver[0]);assert(p.position[1]>=a.receiver[1]&&p.position[1]<=a.source[1]);assert.equal(p.position[2],0);}
  assert(Math.abs(a.sourceAggregateScale**3-a.sourceFraction)<1e-12);assert(Math.abs(a.receivedAggregateScale**3-a.receivedFraction)<1e-12);
  if(seconds<30||seconds>=120.8)assert.equal(a.packets.length,0);
 }assert(active>20000);
});
test('empty stocks do not emit representative material',()=>{for(const seconds of[0,30,60,120,200]){const a=g({...m.defaultMolarBasis,massG:0,seconds});assert.equal(a.packets.length,0);assert.equal(a.sourceFraction,0);assert.equal(a.receivedFraction,0);}});
test('formula bars preserve the full known molar basis while their separate display assembles',()=>{
 for(const specimen of Object.keys(m.molarReferenceForms))for(const seconds of[0,135,140,150,170,200]){
  const a=g({...m.defaultMolarBasis,specimen,seconds});assert(Math.abs(a.formulaBars.reduce((s,c)=>s+c.fullWidth,0)-3.2)<1e-12);
  assert(Math.abs(a.formulaBars.reduce((s,c)=>s+c.assembledWidth,0)-3.2*a.state.assembledDisplayMolarGmol/a.state.form.molarMassGmol)<1e-12);
  assert(a.formulaBars.every(c=>c.assembledWidth>=0&&c.assembledWidth<=c.fullWidth+1e-14));
 }
});
test('analysis-only form and purity switches leave material geometry unchanged',()=>{
 const q={...m.defaultMolarBasis,seconds:78,purity:.65};const a=g(q),b=g({...q,assumedForm:'pentahydrate',applyPurity:false});
 for(const key of['source','receiver','packets','sourceFraction','receivedFraction','sourceAggregateScale','receivedAggregateScale','materialColor'])assert.deepEqual(a[key],b[key]);
});

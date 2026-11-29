import test from 'node:test';import assert from 'node:assert/strict';import{loadTs}from './load-ts.mjs';
const M=await loadTs('src/lib/chemistry/tiltedBeaker.ts');
const near=(a,b,t=1e-7)=>assert.ok(Math.abs(a-b)<=t,`${a} vs ${b} (tol ${t})`);
// Independent integration across axial height, using circular-segment areas.
function reference(theta,level,r=3,h=10){
 if(theta===0)return Math.PI*r*r*Math.max(0,Math.min(h,level));
 const s=Math.sin(theta),c=theta===Math.PI/2?0:Math.cos(theta);
 const segment=y=>{const x=(y*c-level)/s;if(x<=-r)return Math.PI*r*r;if(x>=r)return 0;return r*r*Math.acos(x/r)-x*Math.sqrt(r*r-x*x);};
 const n=20000,dy=h/n;let sum=segment(0)+segment(h);
 for(let i=1;i<n;i++)sum+=(i%2?4:2)*segment(i*dy);return sum*dy/3;
}
test('quadrature integrates polynomials through degree 31',()=>{
 for(let n=0;n<=31;n++)near(M.integrateBeakerSection(x=>x**n,-1,1),n%2?0:2/(n+1),2e-14);
});
test('tilted liquid volume agrees with independent circular-segment integration',()=>{
 for(const theta of [0,.01,.2,.7,1.2,1.55,Math.PI/2])for(const level of [-3,-1,0,1,3,7,10,13])near(M.volumeBelowHorizontal(theta,level),reference(theta,level),2e-6);
});
test('free surface and pouring angle conserve each prescribed volume',()=>{
 for(const volume of [0,1e-8,.01,1,10,50,100,180,Math.PI*90]){
  const angle=M.tiltForPourVolume(volume),lip=10*Math.cos(angle)-3*Math.sin(angle);
  near(M.volumeBelowHorizontal(angle,lip),volume);
  for(const theta of [0,.1,.5,1,1.5,Math.PI/2]){
   const level=M.heightForTiltedVolume(volume,theta);near(M.volumeBelowHorizontal(theta,level),volume);
   assert.ok(level>=-3*Math.sin(theta)-1e-12&&level<=10*Math.cos(theta)+3*Math.sin(theta)+1e-12);
  }
 }
});
test('invalid vessel states are rejected',()=>{
 for(const args of [[-1,0],[2,0],[0,NaN],[0,1,0],[0,1,3,-1]])assert.throws(()=>M.volumeBelowHorizontal(...args));
 for(const volume of [-1,NaN,300]){assert.throws(()=>M.tiltForPourVolume(volume));assert.throws(()=>M.heightForTiltedVolume(volume,0));}
});
test('horizontal cap vertices lie inside the tilted vessel and on the requested plane',()=>{
 for(const theta of [0,1e-9,.01,.5,1,1.5,Math.PI/2])for(const volume of [.001,1,50,180,280]){
  const level=M.heightForTiltedVolume(volume,theta),points=M.horizontalBeakerCap(theta,level);
  assert.ok(points.length>=8);
  for(const [wx,wy,z]of points){
   near(wy,level,1e-12);
   const x=wx*Math.cos(theta)-wy*Math.sin(theta),y=wx*Math.sin(theta)+wy*Math.cos(theta);
   assert.ok(y>=-1e-10&&y<=10+1e-10,`axial ${y}`);assert.ok(x*x+z*z<=9+1e-10,`radial ${x*x+z*z}`);
  }
 }
 assert.deepEqual(M.horizontalBeakerCap(0,-1),[]);assert.deepEqual(M.horizontalBeakerCap(Math.PI/2,3),[]);
 assert.throws(()=>M.horizontalBeakerCap(0,1,3,10,2));
});

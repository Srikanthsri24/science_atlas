/** Quasi-static horizontal liquid surfaces in a clockwise-tilted cylindrical vessel.
 * Lengths cm, volumes cm³ (= mL), angles radians. Ignores meniscus and solids.
 * Local base y=0; world y = local y cos(theta) - local x sin(theta).
 */
const HALF_PI = Math.PI / 2;
const nodes: {x:number;w:number}[] = [];
for(let i=0;i<8;i++){
 let z=Math.cos(Math.PI*(i+.75)/16.5), derivative=0;
 for(let j=0;j<30;j++){
  let a=1,b=z;
  for(let n=2;n<=16;n++){const c=((2*n-1)*z*b-(n-1)*a)/n;a=b;b=c;}
  derivative=16*(z*b-a)/(z*z-1);
  const next=z-b/derivative;
  if(Math.abs(next-z)<2e-16){z=next;break;}z=next;
 }
 let a=1,b=z;
 for(let n=2;n<=16;n++){const c=((2*n-1)*z*b-(n-1)*a)/n;a=b;b=c;}
 derivative=16*(z*b-a)/(z*z-1);
 const w=2/((1-z*z)*derivative*derivative);
 nodes.push({x:z,w},{x:-z,w});
}
export function integrateBeakerSection(f:(x:number)=>number,a:number,b:number):number{
 if(a===b)return 0;
 const mid=(a+b)/2,half=(b-a)/2;
 return half*nodes.reduce((s,n)=>s+n.w*f(mid+half*n.x),0);
}
function dimensions(theta:number,r:number,h:number){
 if(![theta,r,h].every(Number.isFinite)||theta<0||theta>HALF_PI||r<=0||h<=0)throw new RangeError('Finite angle 0–π/2 and positive vessel dimensions required');
}
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
export function volumeBelowHorizontal(theta:number,level:number,r=3,h=10):number{
 dimensions(theta,r,h);if(!Number.isFinite(level))throw new RangeError('Finite horizontal level required');
 const capacity=Math.PI*r*r*h,s=Math.sin(theta),c=theta===HALF_PI?0:Math.cos(theta);
 if(theta===0)return Math.PI*r*r*clamp(level,0,h);
 if(level<=-r*s)return 0;if(level>=h*c+r*s)return capacity;
 const area=(p:number)=>2*r*r*Math.cos(p)**2;
 if(c<1e-12){const start=Math.asin(clamp(-level/(r*s),-1,1));return h*integrateBeakerSection(area,start,HALF_PI);}
 const bottom=Math.asin(clamp(-level/(r*s),-1,1));
 const top=Math.asin(clamp((h*c-level)/(r*s),-1,1));
 return integrateBeakerSection(p=>area(p)*clamp((level+r*Math.sin(p)*s)/c,0,h),bottom,top)
  +h*integrateBeakerSection(area,top,HALF_PI);
}
function volumeCheck(volume:number,r:number,h:number){
 if(!Number.isFinite(volume)||volume<0||volume>Math.PI*r*r*h)throw new RangeError('Liquid volume must fit the vessel');
}
/** Angle whose lowest open rim just touches the requested remaining volume. */
export function tiltForPourVolume(volume:number,r=3,h=10):number{
 dimensions(0,r,h);volumeCheck(volume,r,h);
 if(volume===0)return HALF_PI;if(volume===Math.PI*r*r*h)return 0;
 let lo=0,hi=HALF_PI;
 for(let i=0;i<60;i++){const t=(lo+hi)/2,lip=h*Math.cos(t)-r*Math.sin(t);
  if(volumeBelowHorizontal(t,lip,r,h)>volume)lo=t;else hi=t;
 }
 return (lo+hi)/2;
}
export function heightForTiltedVolume(volume:number,theta:number,r=3,h=10):number{
 dimensions(theta,r,h);volumeCheck(volume,r,h);
 const s=Math.sin(theta),c=theta===HALF_PI?0:Math.cos(theta);
 let lo=-r*s,hi=h*c+r*s;
 if(volume===0)return lo;if(volume===Math.PI*r*r*h)return hi;
 for(let i=0;i<60;i++){const mid=(lo+hi)/2;if(volumeBelowHorizontal(theta,mid,r,h)<volume)lo=mid;else hi=mid;}
 return (lo+hi)/2;
}
export type BeakerPoint = readonly [number,number,number];
/** Horizontal cap boundary, in world coordinates relative to the vessel base.
 * Straight edges at the base/rim and curved wall edges share the actual cylinder.
 * No cap is returned at a tangent with zero cross-sectional area.
 */
export function horizontalBeakerCap(theta:number,level:number,r=3,h=10,samples=96):BeakerPoint[]{
 dimensions(theta,r,h);
 if(!Number.isFinite(level)||!Number.isInteger(samples)||samples<8||samples>1024)throw new RangeError('Finite level and 8–1024 cap samples required');
 const s=Math.sin(theta),c=theta===HALF_PI?0:Math.cos(theta);
 if(level<=-r*s||level>=h*c+r*s)return [];
 if(theta===0)return Array.from({length:samples},(_,i)=>{const p=i*2*Math.PI/samples;return [r*Math.cos(p),level,r*Math.sin(p)] as const;});
 const front:BeakerPoint[]=[],back:BeakerPoint[]=[];
 if(c>=.5){
  const lo=Math.max(-r,-level/s),hi=Math.min(r,(h*c-level)/s);
  if(hi<=lo)return [];
  // Cosine sampling resolves the curved wall near x=±r.
  for(let i=0;i<=samples;i++){
   const x=lo+(hi-lo)*(1-Math.cos(Math.PI*i/samples))/2;
   const y=(level+x*s)/c,z=Math.sqrt(Math.max(0,r*r-x*x)),wx=x*c+y*s;
   front.push([wx,level,z]);back.push([wx,level,-z]);
  }
 }else{
  const lo=c===0?0:Math.max(0,(level-r*s)/c),hi=c===0?h:Math.min(h,(level+r*s)/c);
  if(hi<=lo)return [];
  for(let i=0;i<=samples;i++){
   const y=lo+(hi-lo)*(1-Math.cos(Math.PI*i/samples))/2;
   const x=(y*c-level)/s,z=Math.sqrt(Math.max(0,r*r-x*x)),wx=x*c+y*s;
   front.push([wx,level,z]);back.push([wx,level,-z]);
  }
 }
 return [...front,...back.reverse()];
}

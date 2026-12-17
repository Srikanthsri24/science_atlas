import{useId,type KeyboardEvent}from 'react';
import{type oilCleanupGeometry,type CleanupVector}from '../../../lib/chemistry/oilCleanupGeometry';
type Geometry=ReturnType<typeof oilCleanupGeometry>;
const fmt=(v:number)=>Number(v.toPrecision(5)).toString();
/** Original front sectional diagram; the independent 3D geometry sets every phase level. */
export default function OilCleanupDiagram({g,portrait,labels=true,transparent=true,markers=true,scope="whole",onInspect}:{g:Geometry;portrait:boolean;labels?:boolean;transparent?:boolean;markers?:boolean;scope?:string;onInspect:(id:string)=>void}){
 const id=useId().replace(/:/g,''),w=portrait?720:1280,h=portrait?1280:720;
 const k=portrait?20:17,oy=portrait?1040:560,xy=(p:CleanupVector)=>[w/2+p[0]*k,oy-p[1]*k];
 const d=g.donor,r=g.receiver,s=g.state,[dx,dy]=xy(d.base),[rx,ry]=xy(r.base),[bx,by]=xy(g.balanceBase);
 const centre=scope==='donor'?d.base:scope==='receiver'?r.base:scope==='balance'?g.balanceBase:scope==='material'?g.material:[0,0,0]as CleanupVector;const [cx,cy]=xy([centre[0],centre[1]+(scope==='balance'?2:scope==='material'?0:6),0]);const vb=scope==='whole'?`0 0 ${w} ${h}`:`${cx-9*k} ${cy-12*k} ${18*k} ${24*k}`;const pick=(id:string)=>({role:'button',tabIndex:0,'aria-label':`Inspect oil ${id}`,onClick:()=>onInspect(id),onKeyDown:(e:KeyboardEvent)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onInspect(id)}}});
 const donorTransform=`translate(${dx} ${dy}) rotate(${d.angle*180/Math.PI})`;
 const waterY=xy([0,d.waterLevel,0])[1],totalY=xy([0,d.totalLevel,0])[1];
 const glass=transparent?.035:.2,ink='#dceaf4',muted='#a7c3d5';
 return <svg viewBox={vb} width="100%" height="100%" role="group" aria-label="Oil cleanup sectional diagram: surface-retaining material lifted to a balance, then upper oil layer poured into a separate receiver">
 <defs>
 <linearGradient id={`${id}-metal`}><stop stopColor="#314d63"/><stop offset=".45" stopColor="#afc6d5"/><stop offset="1" stopColor="#49677b"/></linearGradient>
 <linearGradient id={`${id}-oil`}><stop stopColor="#f4bf4e"/><stop offset="1" stopColor="#c98920"/></linearGradient>
 <linearGradient id={`${id}-water`} x2="0" y2="1"><stop stopColor="#58b9dc" stopOpacity=".55"/><stop offset="1" stopColor="#287997" stopOpacity=".8"/></linearGradient>
 <clipPath id={`${id}-donor`} clipPathUnits="userSpaceOnUse"><rect x={-3*k} y={-10*k} width={6*k} height={10*k} transform={donorTransform}/></clipPath>
 <clipPath id={`${id}-scope`}><rect x={scope==='whole'?0:cx-9*k} y={scope==='whole'?0:cy-12*k} width={scope==='whole'?w:18*k} height={scope==='whole'?h:24*k}/></clipPath></defs><g clipPath={`url(#${id}-scope)`}>
 <text x={w/2} y="36" textAnchor="middle" fill={ink} fontSize={portrait?23:27}>OIL CLEANUP · FOLLOW BOTH PHASES</text>
 <text x={w/2} y="64" textAnchor="middle" fill={muted} fontSize={portrait?14:17}>Front section · horizontal surfaces from conserved cylindrical volumes</text>
 {/* Recovery gantry is held above the rim; wire/clamp follows the selected recovered fraction. */}
 <path d={`M ${bx-3.6*k} ${by} V ${xy([0,d.base[1]+17,0])[1]} H ${dx+k}`} stroke="#7797ad" strokeWidth="3" fill="none"/>
 {s.inputs.sorbentG>0&&(()=>{const[x,y]=xy(g.material);return <g><line x1={x} x2={x} y1={xy([0,d.base[1]+17,0])[1]} y2={y-.6*k} stroke="#b4c9d7" strokeWidth="1.8"/><path d={`M ${x-.6*k} ${y-.15*k} V ${y-.5*k} H ${x+.6*k} V ${y-.15*k}`} stroke="#bdced9" strokeWidth="3" fill="none"/></g>})()}
 {/* Raised cradle holds the beaker base while it tips clockwise. */}
 <g stroke="#7797ad" fill="none" strokeWidth="4"><path d={`M ${dx-2*k} ${dy+15} H ${dx+2*k} M ${dx} ${dy+15} V ${dy+8*k} M ${dx-3*k} ${dy+8*k} H ${dx+3*k}`}/><circle cx={dx} cy={dy} r="7" fill="#b4cbd8"/></g>
 <g clipPath={`url(#${id}-donor)`}>
 {d.waterMl>0&&<rect x="0" y={waterY} width={w} height={h} fill={`url(#${id}-water)`}/>}
 {d.oilMl>0&&<rect x="0" y={totalY} width={w} height={Math.max(0,waterY-totalY)} fill={`url(#${id}-oil)`} fillOpacity=".88"/>}
 {d.waterMl>0&&<line x1="0" x2={w} y1={waterY} y2={waterY} stroke="#8ed5eb" strokeWidth="2"/>}
 {d.oilMl>0&&<line x1="0" x2={w} y1={totalY} y2={totalY} stroke="#ffe49b" strokeWidth="2"/>}
 </g>
 <g transform={donorTransform} {...pick('donor')}><path d={`M ${-3*k} ${-10*k} V 0 H ${3*k} V ${-10*k}`} fill="#bbdeec" fillOpacity={glass} stroke="#b8d2e2" strokeWidth="2.5"/>
 {[50,100,150,200,250].map(ml=>{const y=-ml/(Math.PI*9)*k;return <line key={ml} x1={2.45*k} x2={3*k} y1={y} y2={y} stroke="#bad3df" strokeWidth="1.4"/>})}</g>
 <g {...pick('receiver')}><rect x={rx-3*k} y={ry-10*k} width={6*k} height={10*k} fill="#b7d8e8" fillOpacity={glass} stroke="#b8d2e2" strokeWidth="2.5"/>
 {r.waterMl>0&&<rect x={rx-3*k+1} y={ry-r.waterHeight*k} width={6*k-2} height={r.waterHeight*k} fill={`url(#${id}-water)`}/>}
 {r.oilMl>0&&<rect x={rx-3*k+1} y={ry-r.totalHeight*k} width={6*k-2} height={(r.totalHeight-r.waterHeight)*k} fill={`url(#${id}-oil)`}/>}
 <line x1={rx-3*k} x2={rx+3*k} y1={ry} y2={ry} stroke="#c5dce7" strokeWidth="4"/></g>
 {/* Balance and thin non-swelling reference surface tile. */}
 <g {...pick('balance')}><rect x={bx-3.5*k} y={by-2*k} width={7*k} height={2*k} rx="8" fill={`url(#${id}-metal)`}/><line x1={bx} x2={bx} y1={by-2*k} y2={by-3*k} stroke="#bcd1dd" strokeWidth="5"/><rect x={bx-2.7*k} y={by-3.2*k} width={5.4*k} height={.2*k} rx="3" fill="#a4c1d2"/>
 <rect x={bx-2.6*k} y={by-1.6*k} width={5.2*k} height={1.1*k} rx="4" fill="#102b32"/>
 <text x={bx} y={by-.82*k} fill="#84e1bd" textAnchor="middle" fontSize={portrait?13:14}>{s.balanceWetG===null?'RECOVER FIRST':`${fmt(s.balanceWetG)} g`}</text>
 </g>{g.immersedMaterialVisible&&(()=>{const[x,y]=xy(g.immersedMaterial),half=1.3*g.immersedMaterialScale*k;return <g {...pick('material')}><rect x={x-half} y={y-.13*k} width={2*half} height={.26*k} rx="3" fill="#475b67" stroke="#b5cad5"/><line x1={x-half} x2={x+half} y1={y-.16*k} y2={y-.16*k} stroke="#e8b34a" strokeWidth={1+4*g.coatingFraction}/></g>})()}
 {g.materialVisible&&(()=>{const[x,y]=xy(g.material),half=1.3*g.materialScale*k;return <g {...pick('material')}><rect x={x-half} y={y-.13*k} width={2*half} height={.26*k} rx="3" fill="#475b67" stroke="#b5cad5"/><line x1={x-half+2} x2={x+half-2} y1={y-.16*k} y2={y-.16*k} stroke="#e8b34a" strokeWidth={1+4*g.coatingFraction}/>{markers&&g.material[1]>d.base[1]+10&&<line x1={x} x2={x} y1={y-.3*k} y2={y-1.5*k} stroke="#b4cddb" strokeWidth="3"/>}</g>})()}
 {markers&&g.stream.filter(p=>p.visible).map(p=>{const[x,y]=xy(p.position);return <ellipse key={p.id} cx={x} cy={y} rx="3" ry="5" fill={g.streamPhase==='oil'?'#efc463':'#73cce8'}/>})}
 {labels&&<>
 <text x={dx-4*k} y={dy-11.8*k} fill={ink} fontSize="17" textAnchor="middle">Contact / top pour</text>
 <text x={rx} y={ry+1.5*k} fill={ink} fontSize="17" textAnchor="middle">Receiver</text>
 <text x={rx} y={ry+2.7*k} fill={muted} fontSize="14" textAnchor="middle">{fmt(r.oilMl)} mL oil · {fmt(r.waterMl)} mL water</text>
 <text x={bx} y={by+1.4*k} fill={ink} fontSize="16" textAnchor="middle">Recovered material</text>
 </>}
 <g opacity={scope==='whole'?1:0} transform={`translate(${portrait?35:50} ${h-95})`}><rect width={portrait?650:1180} height="66" rx="12" fill="#172f43" stroke="#3e6079"/>
 <circle cx="20" cy="20" r="5" fill="#e9b144"/><text x="34" y="25" fill={ink} fontSize={portrait?14:17}>Oil: donor {fmt(d.oilMl)} mL · receiver {fmt(r.oilMl)} mL · on recovered material {fmt(s.recoveredOilG)} g</text>
 <circle cx="20" cy="45" r="5" fill="#5ebddd"/><text x="34" y="50" fill={muted} fontSize={portrait?14:17}>Water: donor {fmt(d.waterMl)} mL · receiver {fmt(r.waterMl)} mL · carried film {fmt(s.recoveredWaterMl)} mL</text></g>
 </g></svg>;
}

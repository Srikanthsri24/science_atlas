import{useId}from 'react';
import type{polymerComparisonGeometry}from '../../lib/chemistry/polymerChainGeometry';
import type{PolymerVector}from '../../lib/chemistry/polymerChainMotion';
type Geometry=ReturnType<typeof polymerComparisonGeometry>;
const f=(v:number)=>Number(v.toPrecision(4)).toString();
/** Original microscopic statistical-chain view, not an anatomical/atomic photograph. */
export default function PolymerChainDiagram({g,labels=true,endVector=true,rms=true,trails=true}:{g:Geometry;labels?:boolean;endVector?:boolean;rms?:boolean;trails?:boolean}){
 const fieldId=useId().replace(/:/g,'')+'-polymer-field';
 const portrait=g.portrait,w=portrait?720:1280,h=portrait?1280:720;
 const stageTop=110,stageHeight=portrait?780:340,spanX=g.bounds.max[0]-g.bounds.min[0],spanY=g.bounds.max[1]-g.bounds.min[1],scale=Math.min((w-100)/spanX,stageHeight/spanY);
 const xy=(p:PolymerVector)=>[w/2+p[0]*scale,stageTop+stageHeight/2-p[1]*scale];
 const plotY=portrait?1040:550,plotHalf=portrait?72:61,plotScale=plotHalf/(g.centreProjectionRadiusNm||1),font=portrait?17:20;
 return <svg viewBox={`0 0 ${w} ${h}`} width="100%" height="100%" role="img" aria-label="Two statistical polymer chains at equal nanometre scale, with separate projected centre-of-mass paths">
 <defs><radialGradient id={fieldId}><stop stopColor="#1d3d58"/><stop offset="1" stopColor="#102333"/></radialGradient></defs>
 <rect width={w} height={h} fill="#102333"/><text x={w/2} y="34" textAnchor="middle" fill="#e7eff9" fontSize={portrait?24:28}>CHAIN LENGTH · MOTION AND MEMORY</text>
 <text x={w/2} y="66" textAnchor="middle" fill="#aac7db" fontSize={portrait?16:18}>Common nm scale · each main panel follows its centre of mass</text>
 {g.panels.map(panel=>{const[x,y]=xy(panel.offset),rr=g.radiusNm*scale,points=panel.points.map(xy),first=points[0],last=points.at(-1)!;return <g key={panel.id}>
 <circle cx={x} cy={y} r={rr*1.08} fill={`url(#${fieldId})`}/>
 {rms&&<circle cx={x} cy={y} r={Math.sqrt(panel.state.meanRg2Nm2)*scale} fill="none" stroke={panel.colour} strokeOpacity=".4" strokeDasharray="5 5" strokeWidth="1.5"/>}
 <polyline points={points.map(p=>p.join(',')).join(' ')} fill="none" stroke={panel.colour} strokeOpacity=".8" strokeWidth="3" strokeLinejoin="round"/>
 {points.map((p,i)=><circle key={i} cx={p[0]} cy={p[1]} r={Math.max(1.5,g.beadRadiusNm*scale)} fill={i===0?'#f4cd6a':i===points.length-1?'#eec7ef':panel.colour} stroke="#e1edf8" strokeWidth=".65"/>)}
 {endVector&&<line x1={first[0]} y1={first[1]} x2={last[0]} y2={last[1]} stroke="#f0c96a" strokeDasharray="4 4" strokeWidth="1.5"/>}
 <path d={`M ${x-5} ${y} h 10 M ${x} ${y-5} v 10`} stroke="#e8f0f8" strokeOpacity=".65"/>
 {labels&&<><text x={x} y={y-rr-27} textAnchor="middle" fill={panel.colour} fontSize={font}>{panel.title} · {panel.state.inputs.beadCount} beads</text>
 <text x={x} y={y+rr+25} textAnchor="middle" fill="#d8e8f5" fontSize={portrait?15:17}>Sample Rg² {f(panel.sample.sampleRg2Nm2)} nm²</text>
 <text x={x} y={y+rr+47} textAnchor="middle" fill="#a8c6da" fontSize={portrait?14:16}>Expected Rg² {f(panel.state.meanRg2Nm2)} nm²</text></>}
 </g>})}
 <text x={w/2} y={portrait?955:485} textAnchor="middle" fill="#c2d9e8" fontSize={portrait?16:18}>{g.panels[1].sample.interpolated?'Interpolated drawing':'Stored stochastic sample'} · {f(g.panels[1].sample.timeNs)} ns</text>
 <text x={w/2} y={portrait?982:511} textAnchor="middle" fill="#9ebed4" fontSize={portrait?14:16}>XY centre paths · common scale · dashed circles show projected ensemble RMS</text>
 {g.panels.map((panel,i)=>{const x=w*(i===0?.25:.75),y=plotY+plotHalf,trail=panel.centreTrail.map(t=>[x+t.position[0]*plotScale,y-t.position[1]*plotScale]),r=Math.sqrt(panel.state.centreMsd2DNm2)*plotScale;return <g key={panel.id}>
 <rect x={x-plotHalf-8} y={y-plotHalf-8} width={2*plotHalf+16} height={2*plotHalf+16} rx="10" fill="#142d42" stroke="#365a73"/>
 <path d={`M ${x-plotHalf} ${y} H ${x+plotHalf} M ${x} ${y-plotHalf} V ${y+plotHalf}`} stroke="#45677d" strokeWidth=".7"/>
 {rms&&r>0&&<circle cx={x} cy={y} r={r} fill="none" stroke={panel.colour} strokeOpacity=".5" strokeDasharray="3 3"/>}
 {trails&&trail.length>1&&<polyline points={trail.map(p=>p.join(',')).join(' ')} fill="none" stroke={panel.colour} strokeWidth="1.6"/>}
 {trail.length>0&&<circle cx={trail.at(-1)![0]} cy={trail.at(-1)![1]} r="2.5" fill={panel.colour}/>}
 <text x={x} y={y-plotHalf-17} textAnchor="middle" fill={panel.colour} fontSize={portrait?14:16}>{panel.state.inputs.beadCount} beads · D {f(panel.state.diffusionNm2Ns)} nm²/ns</text>
 </g>})}
 <text x={w/2} y={h-15} textAnchor="middle" fill="#9fbed3" fontSize={portrait?14:16}>Statistical units, not chemical-bond geometry · projected paths omit z displacement</text>
 </svg>;
}

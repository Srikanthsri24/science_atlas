import{useId,type KeyboardEvent}from'react';import type{polymerNetworkGeometry}from'../../../lib/chemistry/polymerNetworkGeometry';
type Geometry=ReturnType<typeof polymerNetworkGeometry>;const f=(n:number)=>Number(n.toPrecision(4)).toString();
/** Original paired micro-tensile apparatus. Display displacement is explicitly magnified. */
export default function PolymerNetworkDiagram({g,labels=true,topology=true,scope="whole",onInspect}:{g:Geometry;labels?:boolean;topology?:boolean;scope?:string;onInspect:(id:string)=>void}){
 const id=useId().replace(/:/g,'')+'-network',w=g.portrait?720:1280,h=g.portrait?1280:720;
 const focus=scope.startsWith('network')?1:0,cx=g.portrait?w/2:(focus?.75:.25)*w,cy=g.portrait?110+focus*560:120,topologyOnly=scope.endsWith('-topology'),vb=scope==='whole'?[0,0,w,h]:topologyOnly?[cx+102-125,cy+255-135,250,320]:[cx-280,cy-25,560,545];const pick=(value:string)=>({role:'button',tabIndex:0,'aria-label':`Inspect ${value} network view`,onClick:(e:{stopPropagation:()=>void})=>{e.stopPropagation();onInspect(value)},onKeyDown:(e:KeyboardEvent)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();onInspect(value)}}});
 return <svg viewBox={vb.join(' ')} role="group" aria-label="Two load-controlled polymer creep specimens with permanent-network topology, equal displacement magnification and physical extension readouts">
 <defs><linearGradient id={id}><stop stopColor="#486178"/><stop offset=".4" stopColor="#d5e3eb"/><stop offset=".6" stopColor="#91a8b9"/><stop offset="1" stopColor="#3a5268"/></linearGradient><radialGradient id={id+'-room'}><stop stopColor="#203f56"/><stop offset="1" stopColor="#0d1c2d"/></radialGradient><clipPath id={id+'-scope'}><rect x={vb[0]} y={vb[1]} width={vb[2]} height={vb[3]}/></clipPath></defs><g clipPath={`url(#${id}-scope)`}>
 <rect width={w} height={h} fill={`url(#${id}-room)`}/><text opacity={scope==='whole'?1:0} x={w/2} y="35" textAnchor="middle" fill="#edf3fa" fontSize="26">POLYMER NETWORKS · CREEP AND RECOVERY</text><text opacity={scope==='whole'?1:0} x={w/2} y="64" textAnchor="middle" fill="#b7cfdf" fontSize="17">Same applied stress · isothermal {g.state.inputs.temperatureK} K · display displacement ×{g.magnification}</text>
 {g.panels.map((panel,i)=>{const cx=g.portrait?w/2:(i?.75:.25)*w,cy=g.portrait?110+i*560:120,p=panel.model,base=cy+430,top=cy+120,length=180*(1+g.magnification*p.strain),bottom=top+length,ax=cx-110,tx=cx+102,ty=cy+255;return <g key={p.id} {...pick(p.id)}>
 <rect x={cx-270} y={cy-15} width="540" height="520" rx="22" fill="#142d41" stroke="#35536a"/>
 <text x={cx} y={cy+20} fill={panel.colour} textAnchor="middle" fontSize="23">{i?'Cured-network reference':'Terminal Maxwell reference'}</text>
 {labels&&<text x={cx} y={cy+49} fill="#b7cfdf" textAnchor="middle" fontSize="16">{i?'Permanent connections remain':'Separate chains · terminal-flow model'}</text>}
 <ellipse cx={ax} cy={base+10} rx="92" ry="12" fill="#071322" opacity=".65"/>
 {[-72,72].map(dx=><rect key={dx} x={ax+dx-6} y={top-32} width="12" height={base-top+25} rx="5" fill={`url(#${id})`}/>)}
 <rect x={ax-87} y={top-37} width="174" height="20" rx="5" fill={`url(#${id})`}/><rect x={ax-93} y={base-5} width="186" height="19" rx="5" fill={`url(#${id})`}/>
 <rect x={ax-18} y={top} width="36" height="180" fill="none" stroke="#b5cbd9" strokeDasharray="4 4" opacity=".4"/><rect x={ax-14} y={top} width="28" height={length} rx="8" fill={panel.colour} opacity=".8" stroke="#e1edf5"/>
 {[top,bottom].map((y,j)=><g key={j}><rect x={ax-39} y={y-10} width="78" height="20" rx="4" fill={`url(#${id})`} stroke="#8198aa"/><line x1={ax-30} x2={ax+30} y1={y} y2={y} stroke="#253b50" strokeWidth="4"/></g>)}
 <line x1={ax+49} x2={ax+49} y1={top} y2={bottom} stroke={panel.colour} strokeDasharray="4 4"/><path d={`M${ax+43},${top}h12 M${ax+43},${bottom}h12`} stroke={panel.colour}/>
 <line x1={ax} y1={bottom+13} x2={ax} y2={bottom+42} stroke={g.state.forceN>0?'#f0cc70':'#617d91'} strokeWidth="3"/>
 {g.state.forceN>0&&<path d={`M${ax-7},${bottom+35}l7,10 7,-10`} fill="none" stroke="#f0cc70" strokeWidth="3"/>}
 <text x={ax} y={base+20} fill="#d4e5f0" textAnchor="middle" fontSize="17">Load {f(g.state.forceN)} N</text>
 {topology&&<g {...pick(p.id+'-topology')}><rect x={tx-92} y={ty-110} width="184" height="228" rx="14" fill="#0d2133" stroke="#46657c"/>
 {panel.topology.edges.map((e,j)=>{const a=panel.topology.points[e.a],b=panel.topology.points[e.b];return <line key={j} x1={tx+a[0]*66} y1={ty-a[1]*66} x2={tx+b[0]*66} y2={ty-b[1]*66} stroke={e.permanent?'#efc969':panel.colour} strokeWidth={e.permanent?3:2} strokeDasharray={e.permanent?'4 2':undefined}/>})}
 {panel.topology.points.map((v,j)=><circle key={j} cx={tx+v[0]*66} cy={ty-v[1]*66} r="3.2" fill={panel.colour}/>)}
 <text x={tx} y={ty+142} fill="#adc8da" textAnchor="middle" fontSize="15">Schematic topology</text><text x={tx} y={ty+163} fill="#adc8da" textAnchor="middle" fontSize="14">{i?'Gold: permanent bridges':'No permanent bridges shown'}</text></g>}
 <text x={cx} y={cy+477} fill="#edf3fa" textAnchor="middle" fontSize="21">Physical extension {f(p.extensionMm)} mm · strain {f(p.strain*100)}%</text>
 </g>})}
 <text opacity={scope==='whole'?1:0} x={w/2} y={h-43} fill="#d2e3ed" textAnchor="middle" fontSize="18">{g.state.loaded?'LOAD HELD':'LOAD REMOVED · RECOVERY'} · model time {f(g.state.inputs.elapsedSeconds)} s</text><text opacity={scope==='whole'?1:0} x={w/2} y={h-17} fill="#a8c3d5" textAnchor="middle" fontSize="15">Selected mechanical references · not a named-polymer, curing or melting prediction</text>
 </g></svg>;
}

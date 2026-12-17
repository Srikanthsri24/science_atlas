import{useEffect,useMemo,useRef,useState,type KeyboardEvent,type MouseEvent}from'react';
import{Canvas,useThree}from'@react-three/fiber';
import{CanvasTexture,DoubleSide,SRGBColorSpace}from'three';
import{BenchLine,type BenchVector}from'../ScienceBenchPrimitives';
import{biodegradationGeometry,type BioVector}from'../../../lib/chemistry/biodegradationGeometry';
import type{BiodegradationInputs}from'../../../lib/chemistry/biodegradation';
import Camera from './SoapDemandCamera';
const f=(n:number)=>Number(n.toPrecision(5)).toString(),short=(n:number)=>Number(n.toPrecision(3)).toString();
const poolNames:Record<string,string>={coarse:'Coarse',fine:'Fine',biomass:'Biomass',respired:'CO₂–C'};
function BioTag({text,position,width=4}:{text:string;position:BenchVector;width?:number}){
 // Reuse each GPU texture and refresh changing numeric labels at most ~6Hz.
 // Geometry and notebook state retain the current model values every frame.
 const invalidate=useThree(s=>s.invalidate);const resource=useMemo(()=>{const canvas=document.createElement('canvas');canvas.width=192;canvas.height=72;const ctx=canvas.getContext('2d')!,texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;return{ctx,texture}},[]);
 const lastDraw=useRef(0);
 useEffect(()=>{const draw=()=>{const x=resource.ctx;x.fillStyle='#10273e';x.fillRect(0,0,192,72);x.font='42px system-ui';const n=x.measureText(text).width;x.font=`${Math.min(42,42*176/Math.max(1,n))}px system-ui`;x.fillStyle='#e5f1ff';x.textAlign='center';x.textBaseline='middle';x.fillText(text,96,36);resource.texture.needsUpdate=true;invalidate();lastDraw.current=performance.now()};const delay=Math.max(0,160-(performance.now()-lastDraw.current));if(!delay){draw();return}const timer=setTimeout(draw,delay);return()=>clearTimeout(timer)},[text,resource,invalidate]);
 useEffect(()=>()=>resource.texture.dispose(),[resource]);return <sprite position={position} scale={[width,width*72/192,1]}><spriteMaterial map={resource.texture} depthTest={false}/></sprite>;
}
export default function CarbonPathwaysViewer({q,portrait,mode,displaySeconds,reset:externalReset=0}:{q:BiodegradationInputs;portrait:boolean;mode:'2D'|'3D';displaySeconds:number;reset?:number}){
 const[scope,setScope]=useState('whole');
 const[labels,setLabels]=useState(true),[cutaway,setCutaway]=useState(true),[flow,setFlow]=useState(true),[reset,setReset]=useState(0);
 const g=biodegradationGeometry(q,portrait,displaySeconds);
 const lane=scope.startsWith('persistent')?g.vessels[1]:g.vessels[0],base=lane.base,isPools=scope.endsWith('-pools'),isTrap=scope.endsWith('-trap'),radius=scope==='whole'?null:isPools?4:isTrap?3.7:6.8;
 const centre:BenchVector=scope==='whole'?[0,portrait?6:2,0]:isPools?[base[0],base[1]-1.6,0]:isTrap?[lane.trap[0],base[1]+2,0]:[base[0],base[1]+1.7,0];
 const bounds=useMemo(()=>{const b=biodegradationGeometry(q,portrait).bounds;return radius?[-1,1].flatMap(x=>[-1,1].flatMap(y=>[-1,1].map(z=>[centre[0]+x*radius,centre[1]+y*radius,z*2]as BenchVector))):[b.min[0],b.max[0]].flatMap(x=>[b.min[1]-.6,b.max[1]].flatMap(y=>[b.min[2],b.max[2]].map(z=>[x,y,z]as BenchVector)))},[portrait,scope]);
 const plan={target:centre,offset:[5,3,30]as BenchVector},vessels=scope==='whole'?g.vessels:[lane];
 const pick=(id:string)=>({role:'button',tabIndex:0,'aria-label':`Inspect ${id} carbon account`,onClick:(e:MouseEvent)=>{e.stopPropagation();setScope(id)},onKeyDown:(e:KeyboardEvent)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();setScope(id)}}});
 const w=portrait?720:1280,h=portrait?1280:720,k=portrait?43:40,oy=portrait?930:470;
 const xy=(p:BioVector)=>[w/2+p[0]*k,oy-p[1]*k];
 const line=(points:BioVector[])=>points.map(p=>xy(p).join(',')).join(' ');
 return <div className="cp-view"><div className="fibre-tools"><button aria-pressed={labels} onClick={()=>setLabels(v=>!v)}>Carbon labels</button><button aria-pressed={cutaway} onClick={()=>setCutaway(v=>!v)}>Vessel transparency</button><button aria-pressed={flow} onClick={()=>setFlow(v=>!v)}>Air-route markers</button>{mode==='3D'&&<button onClick={()=>setReset(v=>v+1)}>Reset carbon-lab camera</button>}</div>
 <div className="bio-live"><span>Incubation <strong>{f(q.days)} days</strong></span>{g.state.lanes.map(r=><span key={r.id}>{r.label} <strong>{r.mineralizedPercent===null?'Undefined':`${f(r.mineralizedPercent)}%`} CO₂ carbon</strong></span>)}</div>
 <div className="fibre-visual cp-frame" style={{aspectRatio:portrait?'9/16':'16/9'}}><div className="cp-scientific">{mode==='2D'?<svg viewBox={radius?`${xy(centre)[0]-radius*k} ${xy(centre)[1]-radius*k} ${radius*k*2} ${radius*k*2}`:`0 0 ${w} ${h}`} width="100%" height="100%" role="group" aria-label="Paired aerated reference vessels with carbon pools and matched-background CO2 mass accounts">
 <defs><linearGradient id="bio-metal"><stop stopColor="#4a657a"/><stop offset=".5" stopColor="#b8cbd7"/><stop offset="1" stopColor="#456278"/></linearGradient></defs><text opacity={scope==='whole'?1:0} x={w/2} y="32" textAnchor="middle" fill="#dcebf7" fontSize={portrait?22:27}>BREAKING APART ≠ MINERALIZING CARBON</text>
 {vessels.map(v=>{const[x,y]=xy(v.base),[tx,ty]=xy(v.trap);return <g key={v.lane.id} {...pick(v.lane.id)}>
 <rect x={x-1.6*k} y={y-4.8*k} width={3.2*k} height={4.8*k} rx="14" fill="#a8d7e5" fillOpacity={cutaway?.035:.15} stroke="#9bb4c7" strokeWidth="2"/>
 <rect x={x-1.5*k} y={y-3.8*k} width={3*k} height={3.7*k} rx="8" fill="#65a3bf" fillOpacity={cutaway?.12:.3}/><ellipse cx={x} cy={y-4.8*k} rx={1.7*k} ry="8" fill="url(#bio-metal)"/><ellipse cx={x} cy={y} rx={1.7*k} ry="8" fill="url(#bio-metal)"/>
 {v.coarse.filter(p=>p.scale>0).map(p=>{const[a,b]=xy(p.position);return <rect key={p.id} x={a-p.scale*k/2} y={b-p.scale*k/2} width={p.scale*k} height={p.scale*k} rx="2" fill="#d5bd8e" stroke="#8d7551"/>})}
 {v.fine.filter(p=>p.radius>0).map(p=>{const[a,b]=xy(p.position);return <circle key={p.id} cx={a} cy={b} r={p.radius*k} fill="#d5bd8e"/>})}
 {v.biomass.filter(p=>p.radius>0).map(p=>{const[a,b]=xy(p.position);return <ellipse key={p.id} cx={a} cy={b} rx={p.radius*k*1.5} ry={p.radius*k} fill="#92d7bc"/>})}
 <polyline points={line(v.inlet)} fill="none" stroke="#8dabbf" strokeWidth="4"/><polyline points={line(v.outlet)} fill="none" stroke="#8dabbf" strokeWidth="4"/>
 {flow&&v.flow.map(p=>{const[a,b]=xy(p.position);return <circle key={p.id} cx={a} cy={b} r="4" fill="#92d9e6"/>})}
 <rect x={x-4.45*k} y={y-5.9*k} width={.9*k} height={1.1*k} rx="7" fill="url(#bio-metal)" stroke="#afc6d5"/>
 <rect {...pick(v.lane.id+'-trap')} x={tx-.55*k} y={ty-3*k} width={1.1*k} height={3*k} rx="9" fill="#91b5c7" fillOpacity=".12" stroke="#9cb4c7"/><ellipse cx={tx} cy={ty-3*k} rx={.6*k} ry="5" fill="url(#bio-metal)"/>
 <rect x={tx+.8*k} y={ty-4*k} width="7" height={4*k} fill="#29465c"/><rect x={tx+.8*k} y={ty-v.gaugeHeight*k} width="7" height={v.gaugeHeight*k} fill="#8ecfe3"/><line x1={tx+.65*k} x2={tx+1.15*k} y1={ty-v.blankGaugeHeight*k} y2={ty-v.blankGaugeHeight*k} stroke="#edba88" strokeWidth="3"/>
 {labels&&<><text x={x} y={y-6.6*k} textAnchor="middle" fill={v.lane.colour} fontSize="21">{v.lane.label}</text><text x={x-4*k} y={y-6.3*k} textAnchor="middle" fill="#b6ccdc" fontSize="13">CO₂-free air</text><text x={tx} y={ty-4.5*k} textAnchor="middle" fill="#cfe7f4" fontSize="16">{f(v.lane.grossCapturedMg)} mg CO₂</text><text x={tx} y={ty-3.8*k} textAnchor="middle" fill="#edba88" fontSize="14">Blank {f(v.lane.blankMg)} mg</text></>}
 {v.pools.map(p=>{const[a,b]=xy(p.base);return <g key={p.id} {...pick(v.lane.id+'-pools')}><rect x={a-.25*k} y={b-2*k} width={.5*k} height={2*k} fill="#203c51" stroke="#526f85"/><rect x={a-.25*k} y={b-p.height*k} width={.5*k} height={p.height*k} fill={p.colour}/>{labels&&<><text x={a} y={b+18} textAnchor="middle" fill="#e4edf8" fontSize="14" textLength={Math.min(1.25*k,short(p.amount).length*8)} lengthAdjust="spacingAndGlyphs">{short(p.amount)}</text><text x={a} y={b+38} textAnchor="middle" fill={p.colour} fontSize="12">{poolNames[p.id]}</text></>}</g>})}
 </g>})}<text opacity={scope==='whole'?1:0} x={w/2} y={h-18} textAnchor="middle" fill="#bcd3e4" fontSize={portrait?15:19}>Bars: mg C · illustrative rates · carbon, not total dry mass</text>
 </svg>:<Canvas frameloop="demand" orthographic dpr={[1,1.5]} camera={{position:[5,3,30],near:.01,far:1000}} gl={{preserveDrawingBuffer:true}}><color attach="background" args={['#102333']}/><ambientLight intensity={1.1}/><directionalLight position={[3,15,10]} intensity={2.5}/><Camera plan={plan} points={bounds} reset={reset+externalReset}/>
 {vessels.map(v=>{const[x,y]=v.base;return <group key={v.lane.id} onClick={e=>{e.stopPropagation();setScope(v.lane.id)}}>
 <mesh position={[x,y+2.4,0]}><cylinderGeometry args={[1.6,1.6,4.8,48,1,true]}/><meshPhysicalMaterial color="#b6d9e7" transparent opacity={cutaway?.07:.24} roughness={.12} depthWrite={false} side={DoubleSide}/></mesh>
 <mesh position={[x,y+1.9,0]}><cylinderGeometry args={[1.48,1.48,3.7,48]}/><meshPhysicalMaterial color="#629bb6" transparent opacity={cutaway?.08:.22} roughness={.16} depthWrite={false}/></mesh>
 {[0,4.8].map(a=><mesh key={a} position={[x,y+a,0]}><cylinderGeometry args={[1.7,1.7,.18,48]}/><meshStandardMaterial color="#7894a8" metalness={.8} roughness={.25}/></mesh>)}
 {v.coarse.filter(p=>p.scale>0).map(p=><mesh key={p.id} position={p.position} scale={p.scale} rotation={[.1*p.id,.3*p.id,.1]}><boxGeometry args={[1,1,1]}/><meshStandardMaterial color="#d5bd8e" roughness={.9}/></mesh>)}
 {v.fine.filter(p=>p.radius>0).map(p=><mesh key={p.id} position={p.position} scale={p.radius}><sphereGeometry args={[1,8,6]}/><meshStandardMaterial color="#d5bd8e" roughness={.9}/></mesh>)}
 {v.biomass.filter(p=>p.radius>0).map(p=><mesh key={p.id} position={p.position} scale={[p.radius*1.5,p.radius,p.radius]}><sphereGeometry args={[1,12,8]}/><meshStandardMaterial color="#92d7bc" roughness={.7}/></mesh>)}
 {[v.inlet,v.outlet].flatMap((path,j)=>path.slice(1).map((p,i)=><BenchLine key={`${j}-${i}`} a={path[i]} b={p} radius={.05} color="#8dabbf"/>))}
 {flow&&v.flow.map(p=><mesh key={p.id} position={p.position}><sphereGeometry args={[.09,8,6]}/><meshBasicMaterial color="#92d9e6"/></mesh>)}
 <mesh position={[x-4,y+5.35,0]}><cylinderGeometry args={[.45,.45,1.1,24]}/><meshStandardMaterial color="#7995a9" metalness={.7}/></mesh>
 <mesh position={[v.trap[0],v.trap[1]+1.5,0]} onClick={e=>{e.stopPropagation();setScope(v.lane.id+'-trap')}}><cylinderGeometry args={[.55,.55,3,32,1,true]}/><meshPhysicalMaterial color="#acd3e4" transparent opacity={.12} roughness={.2} side={DoubleSide} depthWrite={false}/></mesh>
 {[0,3].map(a=><mesh key={a} position={[v.trap[0],v.trap[1]+a,0]}><cylinderGeometry args={[.6,.6,.12,32]}/><meshStandardMaterial color="#7894a8" metalness={.8}/></mesh>)}
 <BenchLine a={v.gauge} b={[v.gauge[0],v.gauge[1]+4,0]} radius={.07} color="#29465c"/>{v.gaugeHeight>0&&<mesh position={[v.gauge[0],v.gauge[1]+v.gaugeHeight/2,.2]} scale={[1,v.gaugeHeight,1]}><cylinderGeometry args={[.05,.05,1,8]}/><meshBasicMaterial color="#8ecfe3"/></mesh>}<BenchLine a={[v.gauge[0]-.2,v.gauge[1]+v.blankGaugeHeight,.3]} b={[v.gauge[0]+.2,v.gauge[1]+v.blankGaugeHeight,.3]} radius={.035} color="#edba88"/>
 {labels&&<><BioTag text={v.lane.label} position={[x,y+6.6,0]} width={5}/><BioTag text="CO₂-free air" position={[x-4,y+6.3,0]} width={2.8}/><BioTag text={`${f(v.lane.grossCapturedMg)} mg CO₂`} position={[v.trap[0],y+4.5,0]} width={3.5}/><BioTag text={`Blank ${f(v.lane.blankMg)} mg`} position={[v.trap[0],y+3.5,0]} width={3.5}/></>}
 {v.pools.map(p=><group key={p.id} onClick={e=>{e.stopPropagation();setScope(v.lane.id+'-pools')}}><mesh position={[p.base[0],p.base[1]+1,-.15]}><boxGeometry args={[.5,2,.15]}/><meshStandardMaterial color="#203c51"/></mesh>{p.height>0&&<mesh position={[p.base[0],p.base[1]+p.height/2,.05]} scale={[1,p.height,1]}><boxGeometry args={[.4,1,.18]}/><meshStandardMaterial color={p.colour}/></mesh>}{labels&&<><BioTag text={short(p.amount)} position={[p.base[0],p.base[1]-.45,.2]} width={1.7}/><BioTag text={poolNames[p.id]} position={[p.base[0],p.base[1]-1.05,.2]} width={1.7}/></>}</group>)}
 </group>})}
 </Canvas>}</div></div><label className="cp-scope">Inspect<select aria-label="Carbon pathways inspection scope" value={scope} onChange={e=>setScope(e.target.value)}><option value="whole">Matched references</option><option value="susceptible">Susceptible reference vessel</option><option value="persistent">Persistent reference vessel</option><option value="susceptible-pools">Susceptible carbon pools</option><option value="persistent-pools">Persistent carbon pools</option><option value="susceptible-trap">Susceptible CO₂ account</option><option value="persistent-trap">Persistent CO₂ account</option></select></label><div className="bio-inspector">{g.state.lanes.map(r=><span key={r.id}><strong>{r.label}:</strong> substrate {f(r.substrateMgC)} · biomass {f(r.biomassMgC)} · respiratory CO₂ carbon {f(r.respiredMgC)} mg C</span>)}</div><small>{g.scope} {g.state.scope}</small></div>;
}

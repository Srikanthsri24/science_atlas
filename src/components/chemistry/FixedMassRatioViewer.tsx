import {useMemo,useState}from'react';
import {Canvas}from'@react-three/fiber';
import {DoubleSide}from'three';
import {BenchStudio,BenchTag,BenchLine,type BenchVector}from'./ScienceBenchPrimitives';
import {fixedRatioGeometry}from'../../lib/chemistry/fixedMassRatioGeometry';
import type{FixedMassRatioInputs}from'../../lib/chemistry/fixedMassRatio';
import './fixedMassRatio.css';
const f=(v:number|null)=>v===null?'Unavailable':v.toFixed(3)+' g';
export default function FixedMassRatioViewer({inputs,mode,portrait}:{inputs:FixedMassRatioInputs;mode:'2D'|'3D';portrait:boolean}){
 const g=fixedRatioGeometry(inputs),[reset,setReset]=useState(0),[labels,setLabels]=useState(true),[focus,setFocus]=useState<'paired'|'A'|'B'>('paired');
 const plan=useMemo(()=>({target:[0,.8,focus==='A'?-2.3:focus==='B'?2.3:0] as BenchVector,offset:portrait?[20,15,4] as BenchVector:[10,13,19] as BenchVector}),[portrait,focus]);
 const points=useMemo<BenchVector[]>(()=>[-6,6].flatMap(x=>[-.65,2.5].flatMap(y=>(focus==='paired'?[-3.3,3.3]:focus==='A'?[-3.25,-1.35]:[1.35,3.25]).map(z=>[x,y,z] as BenchVector))),[focus]);
 return <div className={`ratio148-view ${portrait?'ratio148-portrait':''}`}>
 <div className="ratio148-view-controls"><button onClick={()=>setLabels(v=>!v)} aria-pressed={labels}>Apparatus labels</button><label>Inspect <select aria-label="Reduction apparatus focus" value={focus} onChange={e=>setFocus(e.target.value as 'paired'|'A'|'B')}><option value="paired">Paired bench</option><option value="A">Reference A</option><option value="B">Reference B</option></select></label>{mode==='3D'&&<button onClick={()=>setReset(v=>v+1)}>Reset paired bench camera</button>}</div>
 {mode==='2D'?<svg viewBox={portrait?(focus==='paired'?'0 0 660 850':'0 0 660 440'):(focus==='paired'?'0 0 1000 560':'0 0 1000 330')} role="img" aria-label="Paired copper oxide reduction references with moving boats, cooled balances and water collectors">
 <defs><linearGradient id="ratio148-metal"><stop stopColor="#506879"/><stop offset=".45" stopColor="#dde9ee"/><stop offset="1" stopColor="#435d72"/></linearGradient></defs>
 <rect width="100%" height="100%" fill="#102336"/>
 {g.samples.filter(a=>focus==='paired'||a.id===focus).map((a,i)=>{const y=portrait?140+i*310:130+i*210,xscale=portrait?43:70,x=(v:number)=>portrait?315+v*xscale:490+v*xscale,bx=x(a.boat[0]);return <g key={a.id}>
 <text x="24" y={y-65} fill="#e5f1ff" fontSize="21">REFERENCE {a.id} · {g.state.samples.find(s=>s.id===a.id)!.initialMassG} g CuO</text>
 <rect x={x(-4)-55} y={y+22} width="110" height="47" rx="8" fill="#334c62"/>
 <rect x={x(-4)-47} y={y+30} width="94" height="30" rx="4" fill="#082a25"/>
 <text x={x(-4)} y={y+50} textAnchor="middle" fill="#98f8cd" fontSize="13">{a.readout===null?'AWAY / WAIT':f(a.readout)}</text>
 <path d={`M${x(-4)-55} ${y+36}h110`} stroke="url(#ratio148-metal)" strokeWidth="7"/>
 <rect x={x(-.5)} y={y-12} width={xscale*3} height="42" rx="16" fill="#b2ddea" fillOpacity=".08" stroke="#83bfd1" strokeWidth="2"/>
 <rect x={x(.4)} y={y+32} width={xscale*1.2} height="20" rx="4" fill={a.glow>0?'#eb8156':'#4c6172'} fillOpacity={.35+a.glow*.6}/>
 <path d={`M${x(2.5)} ${y+8}L${x(4.6)} ${y+8}v30`} fill="none" stroke="#9fbfcf" strokeWidth="3"/>
 <rect x={x(4.6)-18} y={y+32} width="36" height="54" rx="5" fill="#b8e4ef" fillOpacity=".12" stroke="#9fbfcf"/>
 <rect x={x(4.6)-15} y={y+83-a.collectionFill*45} width="30" height={a.collectionFill*45} fill="#57c7d7" fillOpacity=".8"/>
 <g transform={`translate(${bx},${y-(a.boat[1]-.62)*50})`}>
 <path d="M-27 1L-21 12H21L27 1" fill="url(#ratio148-metal)" stroke="#c6e0e8"/>
 {a.oxideScale>0&&<ellipse cx="-9" cy="0" rx={20*a.oxideScale} ry={10*a.oxideScale} fill="#242731" stroke="#657488"/>}
 {a.copperScale>0&&<ellipse cx="11" cy="1" rx={20*a.copperScale} ry={10*a.copperScale} fill="#d58c5f" stroke="#f2ba87"/>}
 </g>
 {a.packets.map((p,j)=><g key={j} transform={`translate(${x(p.position[0])},${y+8+(.9-p.position[1])*35})`}><circle r="5" fill="#f16f6e"/><circle cx="-5" cy="-4" r="3" fill="#edf6ff"/><circle cx="5" cy="-4" r="3" fill="#edf6ff"/></g>)}
 {labels&&<><text x={x(-4)} y={y+112} textAnchor="middle" fill="#b3cddd" fontSize="15">Cooled balance</text><text x={x(1)} y={y-30} textAnchor="middle" fill="#b3cddd" fontSize="15">CuO → Cu</text><text x={x(4.6)} y={y+112} textAnchor="middle" fill="#b3cddd" fontSize="14">Water trap</text></>}
 </g>})}
 <text x="24" y={portrait?(focus==='paired'?790:390):(focus==='paired'?520:300)} fill="#9cb8cd" fontSize={portrait?16:17}>Black: CuO · Copper: Cu · Water markers: qualitative</text>
 </svg>:<Canvas orthographic camera={{position:[10,13,19],near:.1,far:200}} aria-label="Interactive three-dimensional paired reduction apparatus">
 <color attach="background" args={['#102336']}/><ambientLight intensity={.8}/><directionalLight position={[2,8,6]} intensity={3}/><BenchStudio plan={plan} points={points} reset={reset}/>
 <mesh position={[0,-.45,focus==='A'?-2.3:focus==='B'?2.3:0]}><boxGeometry args={[12,.3,focus==='paired'?8:2.3]}/><meshStandardMaterial color="#293f50" roughness={.5}/></mesh>
 {g.samples.filter(a=>focus==='paired'||a.id===focus).map(a=><group key={a.id}>
 <mesh position={[-4,-.05,a.boat[2]]}><boxGeometry args={[1.7,.5,1.4]}/><meshStandardMaterial color="#3d5365" metalness={.5} roughness={.3}/></mesh>
 <mesh position={[-4,.02,a.boat[2]+.71]}><boxGeometry args={[1.3,.26,.035]}/><meshStandardMaterial color="#082a25" roughness={.3}/></mesh>{[-.5,.5].map(dx=><mesh key={dx} position={[-4+dx,.02,a.boat[2]+.74]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.05,.05,.04,16]}/><meshStandardMaterial color="#69cfc1"/></mesh>)}<mesh position={[-4,.52,a.boat[2]]}><boxGeometry args={[1.8,.12,1.5]}/><meshStandardMaterial color="#afc5ce" metalness={.8} roughness={.2}/></mesh>
 <mesh position={[1,.85,a.boat[2]]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.58,.58,3.5,48,1,true]}/><meshPhysicalMaterial color="#b9dfed" transparent opacity={.15} depthWrite={false} side={DoubleSide} roughness={.1}/></mesh>
 <BenchLine a={[-.65,.54,a.boat[2]-.24]} b={[2.65,.54,a.boat[2]-.24]} radius={.04}/><BenchLine a={[-.65,.54,a.boat[2]+.24]} b={[2.65,.54,a.boat[2]+.24]} radius={.04}/>{[-.5,.5].map(dx=><BenchLine key={dx} a={[1+dx,-.25,a.boat[2]-.55]} b={[1+dx,-.25,a.boat[2]+.55]} radius={.07} color="#1b2833"/>)}<mesh position={[1,.08,a.boat[2]]}><boxGeometry args={[1.5,.5,1.4]}/><meshStandardMaterial color="#4c5763" emissive="#ff752c" emissiveIntensity={a.glow*.8}/></mesh>
 <group position={a.boat}><mesh><boxGeometry args={[.85,.08,.55]}/><meshStandardMaterial color="#bdcbd0" metalness={.7} roughness={.25}/></mesh>
 {[-.27,.27].map(z=><mesh key={z} position={[0,.08,z]}><boxGeometry args={[.9,.2,.04]}/><meshStandardMaterial color="#bdcbd0" metalness={.7}/></mesh>)}
 {a.oxideScale>0&&<mesh position={[-.15,.17,0]} scale={[a.oxideScale,a.oxideScale*.6,a.oxideScale]}><sphereGeometry args={[.27,24,16]}/><meshStandardMaterial color="#25262c" roughness={.9}/></mesh>}
 {a.copperScale>0&&<mesh position={[.17,.16,0]} scale={[a.copperScale,a.copperScale*.6,a.copperScale]}><sphereGeometry args={[.27,24,16]}/><meshStandardMaterial color="#b87648" metalness={.75} roughness={.33}/></mesh>}
 </group>
 <BenchLine a={[4.6,.9,a.boat[2]]} b={[5.5,.9,a.boat[2]]} radius={.04} color="#9cb8c6"/><BenchLine a={[2.75,.9,a.boat[2]]} b={[4.6,.9,a.boat[2]]} radius={.055} color="#a4d0df"/><BenchLine a={[4.6,.9,a.boat[2]]} b={[4.6,.45,a.boat[2]]} radius={.055} color="#a4d0df"/>
 <mesh position={[4.6,.25,a.boat[2]]}><cylinderGeometry args={[.4,.4,1,40,1,true]}/><meshPhysicalMaterial color="#b9dfed" transparent opacity={.2} depthWrite={false} side={DoubleSide}/></mesh>
 {a.collectionFill>0&&<mesh position={[4.6,-.22+a.collectionFill*.35,a.boat[2]]}><cylinderGeometry args={[.34,.34,a.collectionFill*.7,32]}/><meshStandardMaterial color="#43b7cf" transparent opacity={.8}/></mesh>}
 {a.packets.map((p,j)=><group key={j} position={p.position}><mesh><sphereGeometry args={[.07,12,8]}/><meshStandardMaterial color="#f07572"/></mesh>{[-.07,.07].map(x=><mesh key={x} position={[x,.05,0]}><sphereGeometry args={[.045,10,8]}/><meshStandardMaterial color="#eef8ff"/></mesh>)}</group>)}
 {labels&&<><BenchTag text={`${a.id} · ${f(a.readout)}`} position={[-4,1.8,a.boat[2]]} width={3.4}/><BenchTag text="CuO → Cu" position={[1,2.2,a.boat[2]]} width={2.5}/><BenchTag text="Water trap" position={[4.4,1.9,a.boat[2]]} width={2.6}/></>}
 </group>)}
 </Canvas>}
 <div className="ratio148-readouts">{g.state.samples.map(a=><div key={a.id}><strong>{a.id}: {f(a.currentBalanceReadG)}</strong><span>Cu {a.copperG.toFixed(3)} g · CuO {a.unreactedOxideG.toFixed(3)} g</span><span>Collected H₂O {a.waterCollectedG.toFixed(3)} g</span></div>)}</div>
 </div>;
}

import{useMemo,useState}from'react';import{Canvas}from'@react-three/fiber';import{DoubleSide}from'three';
import{BenchStudio,BenchTag,BenchLine,type BenchVector}from'./ScienceBenchPrimitives';
import{moleCountingGeometry}from'../../lib/chemistry/moleCountingGeometry';
import{moleCountingDisplay as f}from'../../lib/chemistry/moleCountingRecord';
import type{MoleCountingInputs,MoleMaterial}from'../../lib/chemistry/moleCounting';
import'./moleCounting.css';
function Entity({material}:{material:MoleMaterial}){
 if(material==='water')return <group><mesh><sphereGeometry args={[.23,28,20]}/><meshStandardMaterial color="#ed726c" roughness={.3}/></mesh>{[-1,1].map(sign=><group key={sign}><BenchLine a={[0,0,0]} b={[sign*.34,.26,0]} radius={.045} color="#d3e7ef"/><mesh position={[sign*.34,.26,0]}><sphereGeometry args={[.15,24,16]}/><meshStandardMaterial color="#eff8ff" roughness={.2}/></mesh></group>)}</group>;
 if(material==='salt')return <group>{[-.25,.25].flatMap((x,i)=>[-.25,.25].flatMap((y,j)=>[-.25,.25].map((z,k)=><mesh key={`${i}${j}${k}`} position={[x,y,z]}><sphereGeometry args={[(i+j+k)%2?.17:.12,24,16]}/><meshStandardMaterial color={(i+j+k)%2?'#75ceaa':'#a998ef'} roughness={.3}/></mesh>)))}</group>;
 return <mesh><sphereGeometry args={[.32,36,24]}/><meshStandardMaterial color={material==='copper'?'#c98f60':'#475561'} metalness={material==='copper'?.65:.1} roughness={.3}/></mesh>;
}
function Granules({position,scale,color}:{position:BenchVector;scale:number;color:string}){return scale>0?<group position={position} scale={scale}>{Array.from({length:14},(_,i)=><mesh key={i} position={[Math.sin(i*2.4)*.22,.13+Math.floor(i/5)*.16,Math.cos(i*2.4)*.22]} rotation={[i*.3,i*.7,i*.2]}><icosahedronGeometry args={[.12,1]}/><meshStandardMaterial color={color} roughness={.65} metalness={color==='#c28555'?.4:0}/></mesh>)}</group>:null;}
export default function MoleCountingViewer({inputs,mode,portrait}:{inputs:MoleCountingInputs;mode:'2D'|'3D';portrait:boolean}){
 const g=moleCountingGeometry(inputs),[focus,setFocus]=useState('paired'),[labels,setLabels]=useState(true),[reset,setReset]=useState(0);
 const zFocus=focus==='A'?-2.2:focus==='B'?2.2:0;
 const plan=useMemo(()=>({target:[0,1.2,zFocus]as BenchVector,offset:portrait?[20,15,4]as BenchVector:[10,13,19]as BenchVector}),[portrait,zFocus]);
 const points=useMemo<BenchVector[]>(()=>[-5.3,5.3].flatMap(x=>[-1,4].flatMap(y=>(focus==='paired'?[-3.3,3.3]:[zFocus-1.1,zFocus+1.1]).map(z=>[x,y,z]as BenchVector))),[focus,zFocus]);
 return <div className="mole149-view"><div className="mole149-view-controls"><button aria-pressed={labels} onClick={()=>setLabels(v=>!v)}>Apparatus labels</button><label>Inspect <select aria-label="Mole-counting apparatus focus" value={focus} onChange={e=>setFocus(e.target.value)}><option value="paired">Paired references</option><option value="A">Reference A</option><option value="B">Reference B</option></select></label>{mode==='3D'&&<button onClick={()=>setReset(v=>v+1)}>Reset counting bench camera</button>}</div>
 {mode==='2D'?<svg viewBox={portrait?(focus==='paired'?'0 0 660 850':'0 0 660 440'):(focus==='paired'?'0 0 1000 630':'0 0 1000 340')} role="img" aria-label="Two reference samples transferring onto gross-reading balances beside specified-entity schematic cards">
 <defs><linearGradient id="mole149-metal"><stop stopColor="#46647b"/><stop offset=".45" stopColor="#d6e6ee"/><stop offset="1" stopColor="#4a6074"/></linearGradient></defs><rect width="100%" height="100%" fill="#102336"/>
 {g.samples.filter(a=>focus==='paired'||a.reference===focus).map((a,i)=>{const s=g.state.samples.find(s=>s.reference===a.reference)!,y=portrait?130+i*320:110+i*280,scale=portrait?49:77,x=(v:number)=>(portrait?300:460)+v*scale,sy=(v:number)=>y+(2.35-v)*42;return <g key={a.reference}>
 <text x="24" y={y-82} fill="#e5f1ff" fontSize={portrait?28:23}>{a.reference} · {s.material.name} · {s.material.formula}</text>
 <path d={`M${x(-4.2)} ${y+96}V${y-52}H${x(-3.4)}`} fill="none" stroke="url(#mole149-metal)" strokeWidth="7"/>
 <rect x={x(-3.4)-21} y={y-62} width="42" height="62" rx="8" fill="#b7dce9" fillOpacity=".1" stroke="#9dcbd8"/>
 <rect x={x(-3.4)-17} y={y-4-a.sourceFraction*48} width="34" height={a.sourceFraction*48} rx="3" fill={a.color}/>
 <path d={`M${x(-3.4)} ${y}h24`} fill="none" stroke="#b5d5e2" strokeWidth="3"/>
 <rect x={x(-1.4)-31} y={y+43} width="62" height="57" rx="7" fill="#b7dce9" fillOpacity=".1" stroke="#a6cbd8"/>
 <rect x={x(-1.4)-27} y={y+95-a.receivedFraction*44} width="54" height={a.receivedFraction*44} fill={a.color} fillOpacity=".85"/>
 <path d={`M${x(-1.4)-43} ${y+102}h86`} stroke="url(#mole149-metal)" strokeWidth="7"/>
 <rect x={x(-1.4)-52} y={y+107} width="104" height="38" rx="7" fill="#334f66"/>
 <rect x={x(-1.4)-45} y={y+112} width="90" height="26" rx="3" fill="#082e28"/>
 <text x={x(-1.4)} y={y+130} fill="#9df2cd" textAnchor="middle" fontSize={portrait?20:14}>{s.balanceDisplayG===null?'WAIT':f(s.balanceDisplayG)+' g'}</text>
 {a.packets.map((p,j)=><circle key={j} cx={x(p.position[0])} cy={sy(p.position[1])} r={s.materialId==='water'?3:3.5} fill={a.color}/>)}
 <path d={`M${x(-.4)} ${y+76}H${x(1.2)}`} stroke="#8e93e8" strokeWidth="2" strokeDasharray="5 5"/>
 <rect x={x(2.7)-55} y={y-14} width="110" height="112" rx="12" fill="#173a52" stroke={a.entityEmphasis?'#b8a4ff':'#446880'} strokeWidth="2"/>
 {s.materialId==='water'?<g transform={`translate(${x(2.7)},${y+40})`}><path d="M-21-17L0 0L21-17" stroke="#bdd4e2" strokeWidth="5"/><circle r="15" fill="#ed726c"/><circle cx="-21" cy="-17" r="9" fill="#f5fbff"/><circle cx="21" cy="-17" r="9" fill="#f5fbff"/></g>:s.materialId==='salt'?<g>{[0,1].flatMap(layer=>[0,1].flatMap(row=>[0,1].map(col=><circle key={`${layer}${row}${col}`} cx={x(2.7)+(col-.5)*30+(layer-.5)*12} cy={y+40+(row-.5)*30-(layer-.5)*12} r={(row+col+layer)%2?10:7} fill={(row+col+layer)%2?'#75ceaa':'#aa98ef'}/>)))}</g>:<circle cx={x(2.7)} cy={y+40} r="23" fill={a.color} stroke="#8eabbc"/>}
 <text x={x(2.7)} y={y+84} fill="#c3d7e5" fontSize={portrait?14:12} textAnchor="middle">{s.materialId==='salt'?'IONIC FRAGMENT':'SCHEMATIC ONLY'}</text>
 {labels&&<><text x={x(-3.4)} y={y+58} textAnchor="middle" fill="#c3d7e5" fontSize={portrait?20:16}>Stock</text><text x={x(-1.4)} y={y+168} textAnchor="middle" fill="#c3d7e5" fontSize={portrait?20:16}>Gross reading</text><text x={x(2.7)} y={y+124} textAnchor="middle" fill="#c3d7e5" fontSize={portrait?20:16}>{s.material.entity}</text></>}
 </g>})}<text x="24" y={portrait?(focus==='paired'?820:410):(focus==='paired'?610:325)} fill="#9db9cc" fontSize={portrait?18:16}>Fill = mass fraction · Entity cards are representatives</text>
 </svg>:<Canvas orthographic camera={{near:.1,far:200,position:[10,13,19]}} aria-label="Interactive three-dimensional sample transfer and entity-counting bench"><color attach="background" args={['#102336']}/><ambientLight intensity={.8}/><directionalLight position={[1,8,6]} intensity={3}/><BenchStudio plan={plan} points={points} reset={reset}/>
 <mesh position={[0,-.45,zFocus]}><boxGeometry args={[10.5,.3,focus==='paired'?7.2:2.3]}/><meshStandardMaterial color="#2b4153" roughness={.5}/></mesh>
 {g.samples.filter(a=>focus==='paired'||a.reference===focus).map(a=>{const s=g.state.samples.find(s=>s.reference===a.reference)!;return <group key={a.reference}>
 <BenchLine a={[-4.2,-.3,a.z-.3]} b={[-4.2,3.3,a.z-.3]} radius={.065}/><BenchLine a={[-4.2,3.1,a.z-.3]} b={[-3.4,3.1,a.z]} radius={.065}/>
 <mesh position={[-3.4,2.85,a.z]}><cylinderGeometry args={[.38,.38,1,48,1,true]}/><meshPhysicalMaterial color="#b5dcea" transparent opacity={.16} side={DoubleSide} depthWrite={false}/></mesh>
 {s.materialId!=='water'?<Granules position={[-3.4,2.35,a.z]} scale={a.sourceAggregateScale} color={a.color}/>:a.sourceFraction>0&&<mesh position={[-3.4,2.37+a.sourceFraction*.4,a.z]}><cylinderGeometry args={[.32,.32,a.sourceFraction*.8,36]}/><meshStandardMaterial color={a.color} roughness={s.materialId==='water'?.1:.6}/></mesh>}
 <mesh position={[-3.4,2.35,a.z]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[.38,48]}/><meshStandardMaterial color="#8da7b7" side={DoubleSide} metalness={.6}/></mesh><mesh position={[-3.1,2.35,a.z]}><sphereGeometry args={[.095,16,12]}/><meshStandardMaterial color="#516e83"/></mesh><mesh position={[-3.1,2.53,a.z]} rotation={[0,0,inputs.seconds>=30&&inputs.seconds<110?Math.PI/2:0]}><boxGeometry args={[.04,.3,.04]}/><meshStandardMaterial color="#b4a1ef"/></mesh><BenchLine a={[-3.4,2.35,a.z]} b={[-3.1,2.35,a.z]} radius={.055}/>
 <mesh position={[-1.4,.07,a.z]}><boxGeometry args={[1.6,.5,1.3]}/><meshStandardMaterial color="#3f576b" metalness={.4} roughness={.3}/></mesh><mesh position={[-1.4,.37,a.z]}><boxGeometry args={[1.7,.12,1.4]}/><meshStandardMaterial color="#d0e0e6" metalness={.8} roughness={.2}/></mesh>
 <mesh position={[-1.4,.9,a.z]}><cylinderGeometry args={[.48,.48,.95,48,1,true]}/><meshPhysicalMaterial color="#c0dfeb" transparent opacity={.16} side={DoubleSide} depthWrite={false}/></mesh>
 <mesh position={[-1.4,.43,a.z]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[.48,48]}/><meshPhysicalMaterial color="#d5ebf4" transparent opacity={.25} side={DoubleSide} depthWrite={false}/></mesh>
 {s.materialId!=='water'?<Granules position={[-1.4,.45,a.z]} scale={a.receivedAggregateScale} color={a.color}/>:a.receivedFraction>0&&<mesh position={[-1.4,.45+a.receivedFraction*.4,a.z]}><cylinderGeometry args={[.42,.42,a.receivedFraction*.8,40]}/><meshStandardMaterial color={a.color} roughness={s.materialId==='water'?.1:.6}/></mesh>}
 <mesh position={[-1.4,.05,a.z+.66]}><boxGeometry args={[1.25,.24,.035]}/><meshStandardMaterial color="#082e28"/></mesh>
 {a.packets.map((p,j)=><mesh key={j} position={p.position}><sphereGeometry args={[.055,12,8]}/><meshStandardMaterial color={a.color} roughness={.4}/></mesh>)}
 <mesh position={[2.7,.2,a.z]}><boxGeometry args={[2.3,.2,1.5]}/><meshStandardMaterial color="#274358" emissive="#7064b9" emissiveIntensity={a.entityEmphasis?.4:0}/></mesh><group position={a.entityCenter}><Entity material={s.materialId}/></group>
 <BenchLine a={[0,.4,a.z]} b={[1.1,.4,a.z]} radius={.035} color="#9695ed"/>
 {labels&&<><BenchTag text={`${a.reference} stock · ${f(s.stockG)} g`} position={[-3.4,3.65,a.z]} width={3.3}/><BenchTag text={s.balanceDisplayG===null?'Balance · wait':`Balance · ${f(s.balanceDisplayG)} g`} position={[-1.4,-.45,a.z+.8]} width={3.3}/><BenchTag text={s.materialId==='salt'?'NaCl network fragment':s.material.entitySingular} position={[2.7,2.1,a.z]} width={3.8}/></>}
 </group>})}</Canvas>}
 <div className="mole149-readouts">{g.state.samples.map(a=><div key={a.reference}><strong>{a.reference} · {a.material.formula} · {a.material.entity}</strong><span>Received {f(a.receivedG)} g · {f(a.currentAmountMol)} mol</span><span>Estimate ≈ {f(a.currentEntityEstimate)}</span></div>)}</div>
 </div>;
}

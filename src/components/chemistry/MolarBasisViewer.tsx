import{useMemo,useState}from'react';
import{Canvas}from'@react-three/fiber';import{DoubleSide}from'three';
import{BenchStudio,BenchLine,type BenchVector}from'./ScienceBenchPrimitives';
import{molarBasisGeometry}from'../../lib/chemistry/molarBasisGeometry';
import{molarBasisDisplay as f}from'../../lib/chemistry/molarBasisRecord';
import type{MolarBasisInputs}from'../../lib/chemistry/molarBasis';
import BenchTag from './MolarBasisTag';
import'./molarBasis.css';
function Pile({position,scale,color}:{position:BenchVector;scale:number;color:string}){
 return scale>0?<group position={position} scale={scale}>{Array.from({length:22},(_,i)=><mesh key={i} position={[Math.sin(i*2.4)*.31,.1+Math.floor(i/8)*.14,Math.cos(i*2.4)*.3]} rotation={[i*.3,i*.7,i*.2]}><icosahedronGeometry args={[.12,1]}/><meshStandardMaterial color={color} roughness={.65}/></mesh>)}</group>:null;
}
const colors=['#b7a1fa','#6ed5ca','#eabf72','#7dbcf2'];
export default function MolarBasisViewer({inputs,mode,portrait}:{inputs:MolarBasisInputs;mode:'2D'|'3D';portrait:boolean}){
 const g=molarBasisGeometry(inputs),s=g.state,[labels,setLabels]=useState(true),[reset,setReset]=useState(0),[focus,setFocus]=useState('whole');
 const plan=useMemo(()=>({target:portrait?[0,focus==='balance'?5:focus==='formula'?.6:3,0]as BenchVector:[focus==='balance'?-2.4:focus==='formula'?2.5:0,1.5,0]as BenchVector,offset:portrait?[5,6,24]as BenchVector:[9,12,19]as BenchVector}),[portrait,focus]);
 const points=useMemo<BenchVector[]>(()=> (portrait?[-3.4,3.4]:focus==='balance'?[-4.5,-.3]:focus==='formula'?[.3,5.6]:[-4.5,5.6]).flatMap(x=>(portrait?(focus==='balance'?[2,8.3]:focus==='formula'?[-2,3.5]:[-2,8.3]):[-1.4,4.7]).flatMap(y=>[-1,1].map(z=>[x,y,z]as BenchVector))),[focus,portrait]);
 const balance=s.balanceDisplayG===null?'WAIT':f(s.balanceDisplayG)+' g';
 const x=(v:number)=>245+(v+3.4)*53,y=(v:number)=>330-v*65;
 return <div className="molar150-view"><div className="molar150-tools"><button aria-pressed={labels} onClick={()=>setLabels(v=>!v)}>Apparatus labels</button><label>Inspect <select aria-label="Formula weighing focus" value={focus} onChange={e=>setFocus(e.target.value)}><option value="whole">Whole investigation</option><option value="balance">Weighing apparatus</option><option value="formula">Formula ledger</option></select></label>{mode==='3D'&&<button onClick={()=>setReset(v=>v+1)}>Reset formula bench camera</button>}</div>
 {mode==='2D'?<svg role="img" aria-label="Prepared specimen moving from a supported dispenser to a weighing receiver, beside a separate formula contribution ledger" viewBox={portrait?'0 0 720 850':'0 0 1000 500'}>
 <defs><linearGradient id="molar150-steel"><stop stopColor="#435e76"/><stop offset=".5" stopColor="#cfe5ee"/><stop offset="1" stopColor="#4c687e"/></linearGradient></defs><rect width="100%" height="100%" fill="#102336"/>
 {focus!=='formula'&&<g transform={portrait?'translate(-100,15)':'translate(-90,20)'}>
 <text x="145" y="46" fill="#edf4fa" fontSize="23">{s.form.formula} · prepared reference</text>
 <path d={`M${x(-4.3)} 338V80H${x(-3.4)}`} stroke="url(#molar150-steel)" strokeWidth="8" fill="none"/>
 <rect x={x(-3.4)-23} y="88" width="46" height="92" rx="8" fill="#b8e0ed" fillOpacity=".1" stroke="#95bdce"/>
 <rect x={x(-3.4)-19} y={176-g.sourceFraction*78} width="38" height={g.sourceFraction*78} fill={g.materialColor} rx="4"/>
 <path d={`M${x(-3.4)} 180v12h14`} fill="none" stroke="#a8c5d5" strokeWidth="4"/>
 <rect x={x(-1.4)-40} y="248" width="80" height="81" rx="7" fill="#c0e4ef" fillOpacity=".1" stroke="#a4cad9"/>
 <rect x={x(-1.4)-35} y={325-g.receivedFraction*65} width="70" height={g.receivedFraction*65} fill={g.materialColor} fillOpacity=".85"/>
 <path d={`M${x(-1.4)-55} 335h110`} stroke="url(#molar150-steel)" strokeWidth="8"/><rect x={x(-1.4)-65} y="341" width="130" height="48" rx="9" fill="#354f66"/><rect x={x(-1.4)-57} y="348" width="114" height="31" rx="4" fill="#092f29"/>
 <text x={x(-1.4)} y="371" textAnchor="middle" fill="#a3f4d5" fontSize="20">{balance}</text>
 {g.packets.map((p,i)=><circle key={i} cx={x(p.position[0])} cy={y(p.position[1])+48} r="3" fill={g.materialColor}/>)}
 {labels&&<><text x="145" y="415" fill="#c9dfed" fontSize="18">Supplied tare: 12.5 g · grid {inputs.gridG} g</text><text x="145" y="442" fill="#a5bdce" fontSize="16">Fill encodes mass fraction, not volume</text></>}
 </g>}
 {focus!=='balance'&&<g transform={portrait?'translate(75,480)':'translate(500,70)'}><rect x="0" y="0" width="425" height="300" rx="18" fill="#18384e" stroke="#49677f"/><text x="20" y="35" fill="#f1f4fb" fontSize="22">Formula-contribution ledger</text><text x="20" y="63" fill="#c7d7e7" fontSize="18">{s.form.formula} · M = {f(s.form.molarMassGmol)}</text>
 {g.formulaBars.map((c,i)=><g key={c.element}><text x="20" y={99+i*43} fill="#e2edf7" fontSize="18">{c.coefficient}{c.element}</text><rect x="87" y={82+i*43} width={c.fullWidth*65} height="22" fill="#29495e" rx="4"/><rect x="87" y={82+i*43} width={c.assembledWidth*65} height="22" fill={colors[i%4]} rx="4"/><text x="310" y={99+i*43} fill="#e0edf7" fontSize="16">{f(c.contributionGmol)}</text></g>)}
 <text x="20" y="284" fill="#b4cce0" fontSize="16">g mol⁻¹ · accounting, not a structure</text></g>}
 <text x="25" y={portrait?830:480} fill="#adc6d8" fontSize="17">Physical {f(inputs.seconds)} s · settled reading available from 135 s</text></svg>:
 <Canvas orthographic camera={{near:.1,far:200,position:[9,12,19]}} aria-label="Rotatable three-dimensional formula weighing bench"><color attach="background" args={['#102336']}/><ambientLight intensity={.8}/><directionalLight position={[1,8,6]} intensity={3}/><BenchStudio plan={plan} points={points} reset={reset}/>
 {portrait?<>{focus!=='formula'&&<mesh position={[0,3.2,0]}><boxGeometry args={[5.2,.3,2.3]}/><meshStandardMaterial color="#2b4153" roughness={.5}/></mesh>}{focus!=='balance'&&<mesh position={[0,-1.3,0]}><boxGeometry args={[6,.3,2.3]}/><meshStandardMaterial color="#2b4153" roughness={.5}/></mesh>}</>:<mesh position={[0,-.3,0]}><boxGeometry args={[10,.3,2.3]}/><meshStandardMaterial color="#2b4153" roughness={.5}/></mesh>}
 {focus!=='formula'&&<group position={portrait?[2.4,3.5,0]:[0,0,0]}><BenchLine a={[-4.2,-.15,-.35]} b={[-4.2,4,-.35]}/><BenchLine a={[-4.2,3.8,-.35]} b={[-3.4,3.8,0]}/>
 <mesh position={[-3.4,3.5,0]}><cylinderGeometry args={[.45,.45,1,48,1,true]}/><meshPhysicalMaterial color="#c1e5ee" transparent opacity={.18} side={DoubleSide} depthWrite={false}/></mesh>
 <mesh position={[-3.4,3,0]}><cylinderGeometry args={[.47,.1,.14,48]}/><meshStandardMaterial color="#9aadb9" metalness={.65}/></mesh>
 {inputs.specimen==='water'?g.sourceFraction>0&&<mesh position={[-3.4,3.07+g.sourceFraction*.42,0]}><cylinderGeometry args={[.4,.4,g.sourceFraction*.84,48]}/><meshStandardMaterial color={g.materialColor} roughness={.1}/></mesh>:<Pile position={[-3.4,3.05,0]} scale={g.sourceAggregateScale} color={g.materialColor}/>}
 <mesh position={[-1.4,.22,0]}><boxGeometry args={[1.8,.5,1.4]}/><meshStandardMaterial color="#4b6175" metalness={.4}/></mesh><mesh position={[-1.4,.54,0]}><cylinderGeometry args={[.8,.8,.12,48]}/><meshStandardMaterial color="#a5becb" metalness={.75} roughness={.22}/></mesh>
 <mesh position={[-1.4,1.09,0]}><cylinderGeometry args={[.65,.65,1,48,1,true]}/><meshPhysicalMaterial color="#c1e5ee" transparent opacity={.16} side={DoubleSide} depthWrite={false}/></mesh>
 {inputs.specimen==='water'?g.receivedFraction>0&&<mesh position={[-1.4,.61+g.receivedFraction*.42,0]}><cylinderGeometry args={[.59,.59,g.receivedFraction*.84,48]}/><meshStandardMaterial color={g.materialColor} roughness={.1}/></mesh>:<Pile position={[-1.4,.61,0]} scale={g.receivedAggregateScale} color={g.materialColor}/>}
 {g.packets.map((p,i)=><mesh key={i} position={p.position}><sphereGeometry args={[.035,12,10]}/><meshStandardMaterial color={g.materialColor}/></mesh>)}
 <BenchTag text={balance} position={[-1.4,.35,1]} width={1.6}/>{labels&&<><BenchTag text="Supplied tare 12.5 g" position={[-2.8,-1.05,0]} width={3.5}/><BenchTag text={s.form.formula+' · stock'} position={[-3.4,4.3,0]} width={3}/></>}</group>}
 {focus!=='balance'&&<group position={portrait?[-2.8,-1,0]:[0,0,0]}><mesh position={[2.8,1.8,-.25]}><boxGeometry args={[5.5,3.5,.15]}/><meshStandardMaterial color="#193b51"/></mesh>{g.formulaBars.map((c,i)=><group key={c.element}><mesh position={[1.4+c.fullWidth/2,.8+i*.65,-.12]}><boxGeometry args={[c.fullWidth,.28,.08]}/><meshStandardMaterial color="#355268"/></mesh>{c.assembledWidth>0&&<mesh position={[1.4+c.assembledWidth/2,.8+i*.65,0]}><boxGeometry args={[c.assembledWidth,.28,.15]}/><meshStandardMaterial color={colors[i%4]} roughness={.35}/></mesh>}{labels&&<><BenchTag text={`${c.coefficient}${c.element}`} position={[.85,.8+i*.65,.1]} width={.85}/><BenchTag text={f(c.contributionGmol)} position={[5.15,.8+i*.65,.1]} width={1.2}/></>}</group>)}<BenchTag text={`${s.form.formula} · M ${f(s.form.molarMassGmol)}`} position={[2.8,3.8,0]} width={4.4}/><BenchTag text="Molar contributions · not a crystal" position={[2.8,-.6,0]} width={4.8}/></group>}
 </Canvas>}
 <div className="molar150-readouts"><div><strong>Reference mass budget</strong><span>Stock {f(s.stockG)} g · flight {f(s.inFlightG)} g</span><span>Received {f(s.receivedG)} g · target {f(s.targetComponentG)} g</span></div><div><strong>{s.eligible?`Correct amount ${f(s.observedCorrectAmountMol)} mol`:'Observed amount pending'}</strong><span>Known fraction {f(inputs.purity)} · M {f(s.form.molarMassGmol)} g mol⁻¹</span><span>Assumed formula {s.assumed.formula}: {s.eligible?f(s.observedAssumedAmountMol)+' mol':'pending'}</span></div></div></div>;
}

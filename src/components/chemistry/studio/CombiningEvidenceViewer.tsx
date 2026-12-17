import {useEffect,useMemo,useState}from'react';
import {Canvas,useThree}from'@react-three/fiber';import Camera from'./SoapDemandCamera';
import {DoubleSide,CanvasTexture,SRGBColorSpace}from'three';
import {BenchTag,BenchLine,type BenchVector}from'../ScienceBenchPrimitives';
import {fixedRatioGeometry}from'../../../lib/chemistry/fixedMassRatioGeometry';
import type{FixedMassRatioInputs}from'../../../lib/chemistry/fixedMassRatio';
import './combiningEvidenceStudio.css';
const f=(v:number|null)=>v===null?'Unavailable':v.toFixed(3)+' g';
function BalanceLCD({value,z}:{value:number|null;z:number}){const invalidate=useThree(v=>v.invalidate),texture=useMemo(()=>{const c=document.createElement('canvas');c.width=768;c.height=150;let t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;return t},[]);useEffect(()=>{let x=(texture.image as HTMLCanvasElement).getContext('2d')!;x.fillStyle='#082a25';x.fillRect(0,0,768,150);x.fillStyle='#98f8cd';x.textAlign='center';x.textBaseline='middle';x.font='65px monospace';x.fillText(value===null?'AWAY / WAIT':value.toFixed(3)+' g',384,80,730);texture.needsUpdate=true;invalidate()},[value,texture,invalidate]);useEffect(()=>()=>texture.dispose(),[texture]);return <mesh position={[-4,.02,z+.735]}><planeGeometry args={[1.4,1.4*150/768]}/><meshBasicMaterial map={texture} toneMapped={false}/></mesh>}
function PorousSolid({scale,copper=false}:{scale:number;copper?:boolean}){return scale>0?<group scale={[scale,scale*.65,scale]}>{Array.from({length:18},(_,i)=>{const a=i*2.399,r=.15*Math.sqrt((i+.5)/18);return <mesh key={i} position={[Math.cos(a)*r,.04+.06*(i%3),Math.sin(a)*r]} rotation={[i*.4,i*.7,i*.2]}><dodecahedronGeometry args={[.095,0]}/><meshStandardMaterial color={copper?(i%3===0?'#d29a6e':'#a56a45'):(i%3===0?'#39404b':'#202630')} metalness={copper?.7:.12} roughness={copper?.36:.9}/></mesh>})}</group>:null}
export default function FixedMassRatioViewer({inputs,mode,portrait,reset:externalReset=0}:{inputs:FixedMassRatioInputs;reset?:number;mode:'2D'|'3D';portrait:boolean}){
 const g=fixedRatioGeometry(inputs),[reset,setReset]=useState(0),[labels,setLabels]=useState(true),[focus,setFocus]=useState('paired'),[cutaway,setCutaway]=useState(true),[markers,setMarkers]=useState(true);
 const id=focus.startsWith('A')?'A':focus.startsWith('B')?'B':null,balanceScope=focus.endsWith('balance'),trapScope=focus.endsWith('trap'),z=id==='A'?-2.3:id==='B'?2.3:0;
 const plan=useMemo(()=>({target:[balanceScope?-4:trapScope?4.6:0,balanceScope?.2:trapScope?.4:.8,z]as BenchVector,offset:balanceScope?[.1,.2,20]as BenchVector:trapScope?[2,2,15]as BenchVector:portrait?[20,15,4]as BenchVector:[10,13,19]as BenchVector}),[portrait,z,balanceScope,trapScope]);
 const points=useMemo<BenchVector[]>(()=> (balanceScope?[-5.2,-2.8]:trapScope?[3.9,5.7]:[-6,6]).flatMap(x=>(balanceScope?[-.35,1.6]:trapScope?[-.3,1.6]:[-.65,2.7]).flatMap(y=>(id?[z-.9,z+.9]:[-3.3,3.3]).map(v=>[x,y,v]as BenchVector))),[id,z,balanceScope,trapScope]);
 return <div className={`ratio148-view ${portrait?'ratio148-portrait':''}`}>
 <div className="ratio148-view-controls"><button onClick={()=>setLabels(v=>!v)} aria-pressed={labels}>Apparatus labels</button><label>Inspect <select aria-label="Reduction apparatus focus" value={focus} onChange={e=>setFocus(e.target.value)}><option value="paired">Paired bench</option><option value="A">Reference A</option><option value="B">Reference B</option><option value="A-balance">A cooled balance</option><option value="B-balance">B cooled balance</option><option value="A-trap">A water trap</option><option value="B-trap">B water trap</option></select></label><button disabled={balanceScope} aria-label='Water markers' aria-pressed={markers} onClick={()=>setMarkers(v=>!v)}>Water markers</button>{mode==='3D'&&<button disabled={balanceScope||trapScope} aria-label='Cutaway tube' aria-pressed={cutaway} onClick={()=>setCutaway(v=>!v)}>Cutaway tube</button>}{mode==='3D'&&<button onClick={()=>setReset(v=>v+1)}>Reset paired bench camera</button>}</div>
 {mode==='2D'?<div className='ratio148-stage'><svg viewBox={balanceScope?(portrait?'75 80 150 230':'135 70 160 240'):trapScope?(portrait?'450 80 130 230':'735 70 160 240'):portrait?(focus==='paired'?'0 0 660 850':'0 0 660 440'):(focus==='paired'?'0 0 1000 560':'0 0 1000 330')} role="img" aria-label="Paired copper oxide reduction references with moving boats, cooled balances and water collectors">
 <defs><linearGradient id="ratio148-metal"><stop stopColor="#506879"/><stop offset=".45" stopColor="#dde9ee"/><stop offset="1" stopColor="#435d72"/></linearGradient></defs>
 <rect width="100%" height="100%" fill="#102336"/>
 {g.samples.filter(a=>id===null||a.id===id).map((a,i)=>{const y=portrait?140+i*310:130+i*210,xscale=portrait?43:70,x=(v:number)=>portrait?315+v*xscale:490+v*xscale,bx=x(a.boat[0]);return <g key={a.id}>
 <text x="24" y={y-65} fill="#e5f1ff" fontSize="21">REFERENCE {a.id} · {g.state.samples.find(s=>s.id===a.id)!.initialMassG} g CuO</text>
 <rect role='button' tabIndex={0} aria-label={`Inspect reference ${a.id} balance`} onClick={()=>setFocus(a.id+'-balance')} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setFocus(a.id+'-balance')}}} x={x(-4)-55} y={y+22} width="110" height="47" rx="8" fill="#334c62"/>
 <rect x={x(-4)-47} y={y+30} width="94" height="30" rx="4" fill="#082a25"/>
 <text x={x(-4)} y={y+50} textAnchor="middle" fill="#98f8cd" fontSize="13">{a.readout===null?'AWAY / WAIT':f(a.readout)}</text>
 <path d={`M${x(-4)-55} ${y+36}h110`} stroke="url(#ratio148-metal)" strokeWidth="7"/>
 <rect x={x(-.5)} y={y-12} width={xscale*3} height="42" rx="16" fill="#b2ddea" fillOpacity=".08" stroke="#83bfd1" strokeWidth="2"/>
 <rect x={x(.4)} y={y+32} width={xscale*1.2} height="20" rx="4" fill={a.glow>0?'#eb8156':'#4c6172'} fillOpacity={.35+a.glow*.6}/>
 <path d={`M${x(2.5)} ${y+8}L${x(4.6)} ${y+8}v30`} fill="none" stroke="#9fbfcf" strokeWidth="3"/>
 <rect role='button' tabIndex={0} aria-label={`Inspect reference ${a.id} water trap`} onClick={()=>setFocus(a.id+'-trap')} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setFocus(a.id+'-trap')}}} x={x(4.6)-18} y={y+32} width="36" height="54" rx="5" fill="#b8e4ef" fillOpacity=".12" stroke="#9fbfcf"/>
 <rect x={x(4.6)-15} y={y+83-a.collectionFill*45} width="30" height={a.collectionFill*45} fill="#57c7d7" fillOpacity=".8"/>
 <g transform={`translate(${bx},${y-(a.boat[1]-.62)*50})`}>
 <path d="M-27 1L-21 12H21L27 1" fill="url(#ratio148-metal)" stroke="#c6e0e8"/>
 {a.oxideScale>0&&<ellipse cx="-9" cy="0" rx={20*a.oxideScale} ry={10*a.oxideScale} fill="#242731" stroke="#657488"/>}
 {a.copperScale>0&&<ellipse cx="11" cy="1" rx={20*a.copperScale} ry={10*a.copperScale} fill="#d58c5f" stroke="#f2ba87"/>}
 </g>
 {markers&&a.packets.map((p,j)=><g key={j} transform={`translate(${x(p.position[0])},${y+8+(.9-p.position[1])*35})`}><circle r="5" fill="#f16f6e"/><circle cx="-5" cy="-4" r="3" fill="#edf6ff"/><circle cx="5" cy="-4" r="3" fill="#edf6ff"/></g>)}
 {labels&&<><text x={x(-4)} y={y+112} textAnchor="middle" fill="#b3cddd" fontSize="15">Cooled balance</text><text x={x(1)} y={y-30} textAnchor="middle" fill="#b3cddd" fontSize="15">CuO → Cu</text><text x={x(4.6)} y={y+112} textAnchor="middle" fill="#b3cddd" fontSize="14">Water trap</text></>}
 </g>})}
 <text x="24" y={portrait?(focus==='paired'?790:390):(focus==='paired'?520:300)} fill="#9cb8cd" fontSize={portrait?16:17}>Black: CuO · Copper: Cu · Water markers: qualitative</text>
 </svg></div>:<div className="ratio148-stage"><Canvas frameloop="demand" orthographic camera={{manual:true,position:[10,13,19],near:.1,far:200}} aria-label="Interactive three-dimensional paired reduction apparatus">
 <color attach="background" args={['#102336']}/><ambientLight intensity={.8}/><directionalLight position={[2,8,6]} intensity={3}/><Camera plan={plan} points={points} reset={reset+externalReset}/>
 <mesh position={[0,-.45,z]}><boxGeometry args={[12,.3,id===null?8:2.3]}/><meshStandardMaterial color="#293f50" roughness={.5}/></mesh>
 {g.samples.filter(a=>id===null||a.id===id).map(a=><group key={a.id}>
 <group onClick={e=>{e.stopPropagation();setFocus(a.id+'-balance')}}><mesh position={[-4,-.05,a.boat[2]]}><boxGeometry args={[1.7,.5,1.4]}/><meshStandardMaterial color="#3d5365" metalness={.5} roughness={.3}/></mesh>
 <mesh position={[-4,.02,a.boat[2]+.71]}><boxGeometry args={[1.3,.26,.035]}/><meshStandardMaterial color="#082a25" roughness={.3}/></mesh>{[-.76,.76].map(dx=><mesh key={dx} position={[-4+dx,.02,a.boat[2]+.74]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.05,.05,.04,16]}/><meshStandardMaterial color="#69cfc1"/></mesh>)}<mesh position={[-4,.52,a.boat[2]]}><boxGeometry args={[1.8,.12,1.5]}/><meshStandardMaterial color="#afc5ce" metalness={.8} roughness={.2}/></mesh>
 <mesh position={[-4,.33,a.boat[2]]}><cylinderGeometry args={[.3,.3,.26,32]}/><meshStandardMaterial color='#7993a4' metalness={.75} roughness={.2}/></mesh><BalanceLCD value={a.readout} z={a.boat[2]}/></group><mesh position={[1,.85,a.boat[2]]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.58,.58,3.5,48,1,true,cutaway?Math.PI/2:0,cutaway?Math.PI:Math.PI*2]}/><meshPhysicalMaterial color="#b9dfed" transparent opacity={.15} depthWrite={false} side={DoubleSide} roughness={.1}/></mesh>
 <BenchLine a={[-.65,.54,a.boat[2]-.24]} b={[2.65,.54,a.boat[2]-.24]} radius={.04}/><BenchLine a={[-.65,.54,a.boat[2]+.24]} b={[2.65,.54,a.boat[2]+.24]} radius={.04}/>{[-.5,.5].map(dx=><BenchLine key={dx} a={[1+dx,-.25,a.boat[2]-.55]} b={[1+dx,-.25,a.boat[2]+.55]} radius={.07} color="#1b2833"/>)}<mesh position={[1,.08,a.boat[2]]}><boxGeometry args={[1.5,.5,1.4]}/><meshStandardMaterial color="#4c5763" emissive="#ff752c" emissiveIntensity={a.glow*.8}/></mesh>
 <group position={a.boat}><mesh><boxGeometry args={[.85,.08,.55]}/><meshStandardMaterial color="#bdcbd0" metalness={.7} roughness={.25}/></mesh>
 {[-.27,.27].map(z=><mesh key={z} position={[0,.08,z]}><boxGeometry args={[.9,.2,.04]}/><meshStandardMaterial color="#bdcbd0" metalness={.7}/></mesh>)}
 <group position={[-.15,.12,0]}><PorousSolid scale={a.oxideScale}/></group><group position={[.17,.12,0]}><PorousSolid scale={a.copperScale} copper/></group>
 </group>
 <BenchLine a={[4.6,.9,a.boat[2]]} b={[5.5,.9,a.boat[2]]} radius={.04} color="#9cb8c6"/><BenchLine a={[2.75,.9,a.boat[2]]} b={[4.6,.9,a.boat[2]]} radius={.055} color="#a4d0df"/><BenchLine a={[4.6,.9,a.boat[2]]} b={[4.6,.45,a.boat[2]]} radius={.055} color="#a4d0df"/>
 <mesh position={[4.6,-.255,a.boat[2]]}><cylinderGeometry args={[.4,.4,.04,40]}/><meshStandardMaterial color='#6d8b9c' metalness={.3}/></mesh><mesh onClick={e=>{e.stopPropagation();setFocus(a.id+'-trap')}} position={[4.6,.25,a.boat[2]]}><cylinderGeometry args={[.4,.4,1,40,1,true]}/><meshPhysicalMaterial color="#b9dfed" transparent opacity={.2} depthWrite={false} side={DoubleSide}/></mesh>
 {a.collectionFill>0&&<mesh position={[4.6,-.22+a.collectionFill*.35,a.boat[2]]}><cylinderGeometry args={[.34,.34,a.collectionFill*.7,32]}/><meshStandardMaterial color="#43b7cf" transparent opacity={.8}/></mesh>}
 {markers&&a.packets.map((p,j)=><group key={j} position={p.position}><mesh><sphereGeometry args={[.07,12,8]}/><meshStandardMaterial color="#f07572"/></mesh>{[-.07,.07].map(x=><mesh key={x} position={[x,.05,0]}><sphereGeometry args={[.045,10,8]}/><meshStandardMaterial color="#eef8ff"/></mesh>)}</group>)}
 {labels&&!balanceScope&&!trapScope&&<><BenchTag text={`${a.id} · ${f(a.readout)}`} position={[-4,1.8,a.boat[2]]} width={3.4}/><BenchTag text="CuO → Cu" position={[1,2.2,a.boat[2]]} width={2.5}/><BenchTag text="Water trap" position={[4.4,1.9,a.boat[2]]} width={2.6}/></>}
 </group>)}
 </Canvas></div>}
 <div className="ratio148-readouts">{g.state.phase} · A {f(g.state.samples[0].currentBalanceReadG)} · B {f(g.state.samples[1].currentBalanceReadG)} · final readings {g.state.finalWeighEligible?'eligible':'not yet observed'}</div>
 </div>;
}

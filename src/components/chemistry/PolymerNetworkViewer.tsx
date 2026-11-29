import{useMemo,useRef,useState}from'react';import{Canvas,useFrame,useThree}from'@react-three/fiber';import{Vector3,type Group}from'three';
import{BenchLine,BenchTag,BenchStudio,type BenchVector}from'./ScienceBenchPrimitives';import PolymerNetworkDiagram from'./PolymerNetworkDiagram';import{polymerNetworkGeometry,type NetworkPoint}from'../../lib/chemistry/polymerNetworkGeometry';import type{PolymerNetworkInputs}from'../../lib/chemistry/polymerNetwork';import'./polymerNetwork.css';
type Geometry=ReturnType<typeof polymerNetworkGeometry>;type Panel=Geometry['panels'][number];const f=(n:number)=>Number(n.toPrecision(5)).toString();
function Box({position,size,color,metal=false}:{position:BenchVector;size:BenchVector;color:string;metal?:boolean}){return <mesh position={position} scale={size}><boxGeometry args={[1,1,1]}/><meshStandardMaterial color={color} metalness={metal?.75:.1} roughness={metal?.25:.4}/></mesh>}
function NetworkPanel({panel,labels,topology,loaded}:{panel:Panel;labels:boolean;topology:boolean;loaded:boolean}){
 const{camera}=useThree(),root=useRef<Group>(null),labelFrame=useRef<Group>(null),anchor=useMemo(()=>new Vector3(...panel.offset),[panel.offset[0],panel.offset[1],panel.offset[2]]),top=1.5,bottom=top-panel.gaugeDisplay,x=-.9;
 useFrame(()=>{if(root.current)root.current.position.copy(anchor).applyQuaternion(camera.quaternion);if(labelFrame.current)labelFrame.current.quaternion.copy(camera.quaternion)});
 return <group ref={root}>
 <Box position={[x,-2.7,0]} size={[2.1,.18,1.1]} color="#4a6278" metal/>
 {[-.78,.78].map(dx=><Box key={dx} position={[x+dx,-.45,0]} size={[.1,4.5,.1]} color="#a5bac8" metal/>)}
 <Box position={[x,1.78,0]} size={[1.9,.18,.5]} color="#afc0cc" metal/>
 <Box position={[x,(top+bottom)/2,0]} size={[.28,panel.gaugeDisplay,.1]} color={panel.colour}/>
 {[top,bottom].map(y=><group key={y}><Box position={[x,y,.015]} size={[.8,.22,.4]} color="#99aebb" metal/><Box position={[x,y,.23]} size={[.6,.055,.025]} color="#2d4255"/></group>)}
 <BenchLine a={[x,bottom-.15,0]} b={[x,bottom-.5,0]} color={loaded?'#e9c56c':'#667e91'} radius={.025}/>
 {loaded&&<><BenchLine a={[x-.09,bottom-.38,0]} b={[x,bottom-.52,0]} color="#e9c56c" radius={.025}/><BenchLine a={[x+.09,bottom-.38,0]} b={[x,bottom-.52,0]} color="#e9c56c" radius={.025}/></>}
 {topology&&<group position={[.95,-.2,0]} scale={.65}>
 {panel.topology.edges.map((e,i)=><BenchLine key={i} a={panel.topology.points[e.a]} b={panel.topology.points[e.b]} color={e.permanent?'#efc969':panel.colour} radius={e.permanent?.027:.017}/>)}
 {panel.topology.points.map((p,i)=><mesh key={i} position={p} scale={.045}><sphereGeometry args={[1,12,8]}/><meshStandardMaterial color={panel.colour} roughness={.3}/></mesh>)}
 </group>}
 {labels&&<group ref={labelFrame}><BenchTag text={panel.model.title} position={[0,2.65,0]} width={4.8}/><BenchTag text="Micro-tensile reference · displacement magnified" position={[0,2.22,0]} width={4.8}/><BenchTag text={topology?'Inset: schematic chain topology':'Physical extension in live readout'} position={[0,-3.02,0]} width={4.8}/></group>}
 </group>;
}
export default function PolymerNetworkViewer({inputs,portrait,mode}:{inputs:PolymerNetworkInputs;portrait:boolean;mode:'2D'|'3D'}){
 const[labels,setLabels]=useState(true),[topology,setTopology]=useState(true),[magnification,setMagnification]=useState(10),[reset,setReset]=useState(0);
 const g=polymerNetworkGeometry(inputs,portrait,magnification),bounds=useMemo(()=>{const b=polymerNetworkGeometry(inputs,portrait).bounds;return[b.min[0],b.max[0]].flatMap(x=>[b.min[1],b.max[1]].flatMap(y=>[b.min[2],b.max[2]].map(z=>[x,y,z]as NetworkPoint)))},[portrait]),plan=useMemo(()=>({target:[0,0,0]as BenchVector,offset:[.2,.1,30]as BenchVector}),[]);
 return <div className="network-view"><div className="fibre-tools"><button aria-pressed={labels} onClick={()=>setLabels(v=>!v)}>Apparatus labels</button><button aria-pressed={topology} onClick={()=>setTopology(v=>!v)}>Chain topology inset</button><label>Display displacement<select aria-label="Network displacement magnification" value={magnification} onChange={e=>setMagnification(+e.target.value)}><option value="1">Actual ×1</option><option value="5">Magnified ×5</option><option value="10">Magnified ×10</option></select></label>{mode==='3D'&&<button onClick={()=>setReset(v=>v+1)}>Reset network camera</button>}</div>
 <div className="network-live"><span>{g.state.loaded?'Load held':'Load removed'} · {f(inputs.elapsedSeconds)} s</span><span>Physical force {f(g.state.forceN)} N · {inputs.temperatureK} K</span><span>Displacement ×{magnification} in both drawings</span></div>
 <div className="network-frame" style={{aspectRatio:portrait?'9/16':'16/9'}}><div className="network-display">{mode==='2D'?<PolymerNetworkDiagram g={g} labels={labels} topology={topology}/>:<Canvas orthographic dpr={[1,1.5]} camera={{position:[0,0,30],near:.01,far:1000}} gl={{preserveDrawingBuffer:true}}><color attach="background" args={['#102333']}/><ambientLight intensity={1.3}/><directionalLight position={[5,8,6]} intensity={2.5}/><BenchStudio plan={plan} points={bounds} reset={reset}/>{g.panels.map(panel=><NetworkPanel key={panel.model.id} panel={panel} labels={labels} topology={topology} loaded={g.state.loaded}/>)}</Canvas>}</div></div>
 <div className="network-inspector">{g.panels.map(p=><p key={p.model.id}><strong>{p.model.title}</strong> · physical extension {f(p.model.extensionMm)} mm · strain {f(p.model.strain*100)}% · stored energy {f(p.model.storedEnergyJm3)} J/m³ · dissipated work {f(p.model.dissipatedEnergyJm3)} J/m³</p>)}</div><small>{g.state.scope} {g.panels[1].topology.scope}</small></div>;
}

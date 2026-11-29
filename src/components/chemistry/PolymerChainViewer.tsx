import{useMemo,useRef,useState}from 'react';import{Canvas,useFrame,useThree}from '@react-three/fiber';
import{Vector3,type Group}from 'three';
import{BenchStudio,BenchLine,BenchTag,type BenchVector}from './ScienceBenchPrimitives';
import PolymerChainDiagram from './PolymerChainDiagram';
import{polymerComparisonGeometry,type PolymerComparison}from '../../lib/chemistry/polymerChainGeometry';
import './polymerChain.css';
const f=(n:number)=>Number(n.toPrecision(5)).toString();
type Panel=ReturnType<typeof polymerComparisonGeometry>['panels'][number];
/** Keep independent comparison fields separated in camera space. The coil's local
 * coordinates remain world-oriented, so orbit still reveals its actual 3D shape. */
function PolymerPanelScene({panel,r,beadRadiusNm,labels,endVector,rms}:{panel:Panel;r:number;beadRadiusNm:number;labels:boolean;endVector:boolean;rms:boolean}){
 const{camera}=useThree(),root=useRef<Group>(null),labelFrame=useRef<Group>(null);
 const anchor=useMemo(()=>new Vector3(...panel.offset),[panel.offset[0],panel.offset[1],panel.offset[2]]);
 const points=panel.points.map(p=>p.map((v,a)=>v-panel.offset[a])as BenchVector);
 useFrame(()=>{if(root.current)root.current.position.copy(anchor).applyQuaternion(camera.quaternion);if(labelFrame.current)labelFrame.current.quaternion.copy(camera.quaternion)});
 return <group ref={root}>
 {points.slice(1).map((p,i)=><BenchLine key={i} a={points[i]} b={p} color={panel.colour} radius={beadRadiusNm*.4}/>)}
 {points.map((p,i)=><mesh key={i} position={p}><sphereGeometry args={[beadRadiusNm,16,12]}/><meshStandardMaterial color={i===0?'#f0cb6a':i===points.length-1?'#edc6ef':panel.colour} roughness={.3} metalness={.12}/></mesh>)}
 {endVector&&<BenchLine a={points[0]} b={points.at(-1)!} color="#f0cb6a" radius={beadRadiusNm*.15}/>}
 {rms&&<mesh position={[0,0,0]}><sphereGeometry args={[Math.sqrt(panel.state.meanRg2Nm2),24,16]}/><meshBasicMaterial color={panel.colour} wireframe transparent opacity={.12} depthWrite={false}/></mesh>}
 <BenchLine a={[-.08*r,0,0]} b={[.08*r,0,0]} color="#dbe9f2" radius={beadRadiusNm*.12}/><BenchLine a={[0,-.08*r,0]} b={[0,.08*r,0]} color="#dbe9f2" radius={beadRadiusNm*.12}/>
 {labels&&<group ref={labelFrame}><BenchTag text={`${panel.title} · ${points.length} beads`} position={[0,1.25*r,0]} width={2.2*r}/><BenchTag text="Thermal sample · centre-following frame" position={[0,-1.2*r,0]} width={2.2*r}/><BenchTag text={rms?"Wire sphere: ensemble RMS size":"Statistical units · nanometres"} position={[0,-1.48*r,0]} width={2.2*r}/></group>}
 </group>;
}
export default function PolymerChainViewer({comparison,timeNs,portrait,mode,interpolate=false}:{comparison:PolymerComparison;timeNs:number;portrait:boolean;mode:'2D'|'3D';interpolate?:boolean}){
 const[labels,setLabels]=useState(true),[endVector,setEndVector]=useState(true),[rms,setRms]=useState(true),[trails,setTrails]=useState(true),[reset,setReset]=useState(0);
 const g=polymerComparisonGeometry(comparison,timeNs,portrait,interpolate),r=g.radiusNm;
 const bounds=useMemo(()=>{const b=polymerComparisonGeometry(comparison,0,portrait).bounds;return[b.min[0],b.max[0]].flatMap(x=>[b.min[1],b.max[1]].flatMap(y=>[b.min[2],b.max[2]].map(z=>[x,y,z]as BenchVector)))},[comparison,portrait]);
 const plan=useMemo(()=>({target:[0,0,0]as BenchVector,offset:[.3*comparison.radiusNm,.15*comparison.radiusNm,8*comparison.radiusNm]as BenchVector}),[comparison]);
 return <div className="polymer-view"><div className="fibre-tools"><button aria-pressed={labels} onClick={()=>setLabels(v=>!v)}>Chain labels</button><button aria-pressed={endVector} onClick={()=>setEndVector(v=>!v)}>End-to-end vector</button><button aria-pressed={rms} onClick={()=>setRms(v=>!v)}>Ensemble RMS size</button>{mode==='2D'&&<button aria-pressed={trails} onClick={()=>setTrails(v=>!v)}>Centre displacement traces</button>}{mode==='3D'&&<button onClick={()=>setReset(v=>v+1)}>Reset polymer camera</button>}</div>
 <div className="polymer-live"><span>{g.panels[1].sample.interpolated?'Interpolated drawing':'Stored sample'} <strong>{f(g.panels[1].sample.timeNs)} ns</strong></span><span>Reference / selected <strong>{g.panels[0].points.length} / {g.panels[1].points.length} statistical beads</strong></span></div>
 <div className="polymer-frame" style={{aspectRatio:portrait?'9/16':'16/9'}}><div className="polymer-display">{mode==='2D'?<PolymerChainDiagram g={g} labels={labels} endVector={endVector} rms={rms} trails={trails}/>:<Canvas orthographic dpr={[1,1.5]} camera={{position:[0,0,100],near:.001,far:10000}} gl={{preserveDrawingBuffer:true}}><color attach="background" args={['#102333']}/><ambientLight intensity={1.3}/><directionalLight position={[r,3*r,4*r]} intensity={2.3}/><BenchStudio plan={plan} points={bounds} reset={reset}/>
 {g.panels.map(panel=><PolymerPanelScene key={panel.id} panel={panel} r={r} beadRadiusNm={g.beadRadiusNm} labels={labels} endVector={endVector} rms={rms}/>)}
 </Canvas>}</div></div>
 <div className="polymer-inspector">{g.panels.map(panel=><span key={panel.id}><strong>{panel.title}: {panel.state.inputs.beadCount} beads</strong> · sample / expected Rg² {f(panel.sample.sampleRg2Nm2)} / {f(panel.state.meanRg2Nm2)} nm² · D {f(panel.state.diffusionNm2Ns)} nm²/ns · amplitude τ₁ {f(panel.state.amplitudeTauNs)} ns · sample centre |ΔR|² {f(panel.sample.sampleCentreDisplacement2Nm2)} nm² / ensemble 3D MSD {f(panel.state.centreMsd3DNm2)} nm² · latest stored sample {f(panel.stored.timeNs)} ns</span>)}</div><small>{g.scope} {comparison.selected.scope} Connector/marker positions use nm; displayed bead sizes are qualitative, with a 1.5px visibility minimum in 2D. RMS indicators are ensemble statistics. {mode==='3D'?'The centre displacement is reported numerically; switch to 2D for its projected path.':''}</small></div>;
}

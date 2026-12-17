import{useEffect,useLayoutEffect,useMemo,useRef,useState}from 'react';
import{Canvas,useThree}from '@react-three/fiber';
import{BufferGeometry,Float32BufferAttribute,DoubleSide,Plane,Vector3,CanvasTexture,SRGBColorSpace}from 'three';
import{BenchLine,type BenchVector}from '../ScienceBenchPrimitives';
import OilCleanupDiagram from './OilRecoveryDiagram';
import{ oilCleanupGeometry,type CleanupVector}from '../../../lib/chemistry/oilCleanupGeometry';
import type{OilCleanupInputs}from '../../../lib/chemistry/oilCleanup';
import Camera from './SoapDemandCamera';
const f=(n:number)=>Number(n.toPrecision(5)).toString();
type Geometry=ReturnType<typeof oilCleanupGeometry>;
/** Stable buffers: only vertex coordinates change as the horizontal section moves. */
function OilTag({text,position,width=6}:{text:string;position:BenchVector;width?:number}){
 const invalidate=useThree(s=>s.invalidate);const resource=useMemo(()=>{const canvas=document.createElement('canvas');canvas.width=384;canvas.height=96;const ctx=canvas.getContext('2d')!,texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;return{ctx,texture}},[]),last=useRef(0);
 useEffect(()=>{const draw=()=>{const c=resource.ctx;c.fillStyle='#10273e';c.fillRect(0,0,384,96);c.font='96px system-ui';const n=c.measureText(text).width;c.font=`${Math.min(96,96*368/Math.max(1,n))}px system-ui`;c.fillStyle='#e5f1ff';c.textAlign='center';c.textBaseline='middle';c.fillText(text,192,48);resource.texture.needsUpdate=true;invalidate();last.current=performance.now()};const delay=Math.max(0,160-(performance.now()-last.current));if(!delay){draw();return}const timer=setTimeout(draw,delay);return()=>clearTimeout(timer)},[text,resource,invalidate]);
 useEffect(()=>()=>resource.texture.dispose(),[resource]);return <sprite position={position} scale={[width,width/4,1]}><spriteMaterial map={resource.texture} depthTest={false}/></sprite>;
}
function LiquidCap({points,color}:{points:CleanupVector[];color:string}){
 const geometry=useMemo(()=>{const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(new Float32Array(2048*9),3));g.setAttribute('normal',new Float32BufferAttribute(new Float32Array(2048*9),3));return g},[]);
 useLayoutEffect(()=>{
  const positions=geometry.getAttribute('position'),normals=geometry.getAttribute('normal');
  const centre=points.reduce((a,p)=>a.map((v,i)=>v+p[i]/points.length)as CleanupVector,[0,0,0]as CleanupVector);
  for(let i=0;i<points.length;i++)for(const[j,p]of [centre,points[i],points[(i+1)%points.length]].entries()){
   positions.setXYZ(i*3+j,...p);normals.setXYZ(i*3+j,0,1,0);
  }
  geometry.setDrawRange(0,points.length*3);positions.needsUpdate=true;normals.needsUpdate=true;geometry.computeBoundingSphere();
 },[points,geometry]);
 useEffect(()=>()=>geometry.dispose(),[geometry]);
 return points.length?<mesh geometry={geometry} renderOrder={2}><meshStandardMaterial color={color} side={DoubleSide} roughness={.22}/></mesh>:null;
}
function Donor({g,transparent}:{g:Geometry;transparent:boolean}){
 const d=g.donor,waterPlanes=useMemo(()=>[new Plane(new Vector3(0,-1,0),d.waterLevel)],[d.waterLevel]);
 const oilPlanes=useMemo(()=>[new Plane(new Vector3(0,-1,0),d.totalLevel),new Plane(new Vector3(0,1,0),-d.waterLevel)],[d.totalLevel,d.waterLevel]);
 return <><group position={d.base} rotation={[0,0,-d.angle]}>
 <mesh position={[0,5,0]}><cylinderGeometry args={[3,3,10,96,1,true]}/><meshPhysicalMaterial color="#b5deed" transparent opacity={transparent?.065:.25} side={DoubleSide} depthWrite={false} roughness={.12}/></mesh>
 <mesh position={[0,.03,0]}><cylinderGeometry args={[3,3,.06,96]}/><meshPhysicalMaterial color="#c2ddea" transparent opacity={.18} depthWrite={false}/></mesh>
 {[0,10].map(y=><mesh key={y} position={[0,y,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[3,.045,8,96]}/><meshStandardMaterial color="#bbd5e2" metalness={.5}/></mesh>)}
 {d.waterMl>0&&<mesh position={[0,5,0]}><cylinderGeometry args={[3,3,10,96]}/><meshStandardMaterial color="#3c9cbd" clippingPlanes={waterPlanes} side={DoubleSide} roughness={.23}/></mesh>}
 {d.oilMl>0&&<mesh position={[0,5,0]}><cylinderGeometry args={[3,3,10,96]}/><meshStandardMaterial color="#dba83e" clippingPlanes={oilPlanes} side={DoubleSide} roughness={.25}/></mesh>}
 {[50,100,150,200,250].map(ml=><BenchLine key={ml} a={[2.5,ml/(9*Math.PI),1.7]} b={[2.9,ml/(9*Math.PI),1.7]} color="#d4e6ef" radius={.025}/>)}
 </group><LiquidCap points={d.waterCap} color="#5ebbd5"/><LiquidCap points={d.oilCap} color="#efbc50"/></>;
}
function Receiver({g,transparent}:{g:Geometry;transparent:boolean}){
 const r=g.receiver;
 return <group position={r.base}><mesh position={[0,5,0]}><cylinderGeometry args={[3,3,10,96,1,true]}/><meshPhysicalMaterial color="#bddfed" transparent opacity={transparent?.065:.25} roughness={.12} side={DoubleSide} depthWrite={false}/></mesh>
 {[0,10].map(y=><mesh key={y} position={[0,y,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[3,.045,8,96]}/><meshStandardMaterial color="#c2dbe6" metalness={.5}/></mesh>)}
 {r.waterHeight>0&&<mesh position={[0,r.waterHeight/2,0]} scale={[1,r.waterHeight,1]}><cylinderGeometry args={[3,3,1,96]}/><meshStandardMaterial color="#439fbe" roughness={.22}/></mesh>}
 {r.oilMl>0&&<mesh position={[0,(r.totalHeight+r.waterHeight)/2,0]} scale={[1,r.totalHeight-r.waterHeight,1]}><cylinderGeometry args={[3,3,1,96]}/><meshStandardMaterial color="#e6b347" roughness={.22}/></mesh>}
 <mesh position={[0,-.07,0]}><cylinderGeometry args={[3.05,3.05,.12,96]}/><meshStandardMaterial color="#a2becd" metalness={.45}/></mesh></group>;
}
export default function OilCleanupViewer({q,portrait,mode,displaySeconds,preTilt=0,pouring=false,reset:externalReset=0,suggestedScope}:{q:OilCleanupInputs;portrait:boolean;mode:'2D'|'3D';displaySeconds:number;preTilt?:number;pouring?:boolean;reset?:number;suggestedScope?:string}){
 const[scope,setScope]=useState('whole');useEffect(()=>{if(suggestedScope)setScope(suggestedScope)},[suggestedScope]);const[labels,setLabels]=useState(true),[transparent,setTransparent]=useState(true),[markers,setMarkers]=useState(true),[reset,setReset]=useState(0);
 const g=oilCleanupGeometry(q,portrait,displaySeconds,preTilt,pouring),s=g.state;
 const bounds=useMemo(()=>{const b=oilCleanupGeometry({...q,pickup:0,pourMl:0},portrait).bounds;return[b.min[0],b.max[0]].flatMap(x=>[b.min[1],b.max[1]].flatMap(y=>[b.min[2],b.max[2]].map(z=>[x,y,z]as BenchVector)))},[portrait]);
 const centre:BenchVector=scope==='donor'?[g.donor.base[0],g.donor.base[1]+6,0]:scope==='receiver'?[g.receiver.base[0],g.receiver.base[1]+6,0]:scope==='balance'?[g.balanceBase[0],g.balanceBase[1]+2,0]:scope==='material'?g.material:[0,portrait?18:14,0];const focusBounds=scope==='whole'?bounds:[-1,1].flatMap(x=>[-1,1].flatMap(y=>[-1,1].map(z=>[centre[0]+x*9,centre[1]+y*12,z*5]as BenchVector)));const plan={target:centre,offset:[9,6,55]as BenchVector};const pick=(id:string)=>(e:{delta:number;stopPropagation:()=>void})=>{if(e.delta>3)return;e.stopPropagation();setScope(id)};
 const d=g.donor,b=g.balanceBase;
 return <div className="orb-view"><div className="fibre-tools"><button aria-pressed={labels} onClick={()=>setLabels(v=>!v)}>Inventory labels</button><button aria-pressed={transparent} onClick={()=>setTransparent(v=>!v)}>Glass transparency</button><button aria-pressed={markers} onClick={()=>setMarkers(v=>!v)}>Transfer markers</button>{mode==='3D'&&<button onClick={()=>setReset(v=>v+1)}>Reset oil-cleanup camera</button>}</div>
 <div className="oil-live"><span>Contact <strong>{f(q.minutes)} min</strong></span><span>Retained on all material <strong>{f(s.retainedOilG)} g oil</strong></span><span>Receiver <strong>{f(s.actualPourMl)} mL</strong></span></div>
 <div className="fibre-visual orb-frame" style={{aspectRatio:portrait?'9/16':'16/9'}}><div className="orb-scientific">{mode==='2D'?<OilCleanupDiagram g={g} portrait={portrait} labels={labels} transparent={transparent} markers={markers} scope={scope} onInspect={setScope}/>:<Canvas frameloop="demand" orthographic dpr={[1,1.5]} camera={{position:[9,6,55],near:.01,far:1000}} gl={{preserveDrawingBuffer:true,localClippingEnabled:true}}>
 <color attach="background" args={['#102333']}/><ambientLight intensity={1.2}/><directionalLight position={[5,30,20]} intensity={2.3}/><Camera plan={plan} points={focusBounds} reset={reset+externalReset}/>
 <group onClick={pick('donor')}><Donor g={g} transparent={transparent}/></group><group onClick={pick('receiver')}><Receiver g={g} transparent={transparent}/></group>
 {/* Base-centre pivot cradle: explicit support throughout the controlled tilt. */}
 {/* Supported recovery gantry: lift vertically before travelling above the rim. */}
 <BenchLine a={[b[0]-3.6,b[1],-2]} b={[b[0]-3.6,d.base[1]+17,-2]} radius={.11} color="#7997ad"/><BenchLine a={[b[0]-3.6,d.base[1]+17,-2]} b={[d.base[0]+1,d.base[1]+17,-2]} radius={.11} color="#9eb7c8"/>
 {q.sorbentG>0&&<><BenchLine a={[g.material[0],d.base[1]+17,0]} b={[g.material[0],g.material[1]+.6,0]} radius={.035} color="#b6cbd9"/><group position={[g.material[0],g.material[1]+.35,0]}><mesh><boxGeometry args={[1.2,.16,.5]}/><meshStandardMaterial color="#b7cbd7" metalness={.7}/></mesh>{[-.5,.5].map(x=><BenchLine key={x} a={[x,0,0]} b={[x,-.3,0]} radius={.045}/>)}</group></>}
 <mesh position={[d.base[0],d.base[1]-8,0]}><boxGeometry args={[6,.4,5]}/><meshStandardMaterial color="#617e92" metalness={.6}/></mesh>
 {[-3.5,3.5].map(z=><group key={z}><BenchLine a={[d.base[0],d.base[1]-8,z]} b={[d.base[0],d.base[1],z]} radius={.12}/><BenchLine a={[d.base[0],d.base[1],z]} b={[d.base[0],d.base[1],0]} radius={.1}/></group>)}
 <mesh onClick={pick('balance')} position={[b[0],b[1]+1,0]}><boxGeometry args={[7,2,5]}/><meshStandardMaterial color="#6c899e" metalness={.5}/></mesh><BenchLine a={[b[0],b[1]+2,0]} b={[b[0],b[1]+3,0]} radius={.18}/><mesh position={[b[0],b[1]+3.1,0]}><cylinderGeometry args={[2.7,2.7,.2,48]}/><meshStandardMaterial color="#b8ceda" metalness={.6}/></mesh>
 {g.immersedMaterialVisible&&<group position={g.immersedMaterial} scale={g.immersedMaterialScale}><mesh><boxGeometry args={[2.6,.26,2.4]}/><meshStandardMaterial color="#42535e" roughness={.8}/></mesh><mesh position={[0,.135,0]}><boxGeometry args={[2.5,.02,2.3]}/><meshStandardMaterial color="#dca73e" transparent opacity={g.coatingFraction} roughness={.4}/></mesh></group>}
 {g.materialVisible&&<group position={g.material} onClick={pick('material')}><mesh><boxGeometry args={[2.6*g.materialScale,.26*g.materialScale,2.4*g.materialScale]}/><meshStandardMaterial color="#42535e" roughness={.8}/></mesh><mesh position={[0,.135*g.materialScale,0]}><boxGeometry args={[2.5*g.materialScale,.02,2.3*g.materialScale]}/><meshStandardMaterial color="#dca73e" transparent opacity={g.coatingFraction} roughness={.4}/></mesh>{markers&&g.material[1]>d.base[1]+10&&<BenchLine a={[0,.3,0]} b={[0,1.5,0]} radius={.07}/>}</group>}
 {markers&&g.stream.filter(p=>p.visible).map(p=><mesh key={p.id} position={p.position} scale={[1,1.6,1]}><sphereGeometry args={[.12,10,8]}/><meshStandardMaterial color={g.streamPhase==='oil'?'#efbd50':'#65c8e4'}/></mesh>)}
 {labels&&<><OilTag text="Surface contact / controlled top pour" position={[d.base[0]-1,d.base[1]+13,0]} width={13}/><OilTag text={`Receiver: ${f(s.receiverOilMl)} mL oil + ${f(s.receiverWaterMl)} mL water`} position={[g.receiver.base[0],g.receiver.base[1]-2,0]} width={13}/><OilTag text={s.balanceWetG===null?'Recover fully before weighing':`Wet mass ${f(s.balanceWetG)} g`} position={[b[0],b[1]-1,0]} width={10}/></>}
 </Canvas>}</div></div>
 <label className="orb-scope">Inspect<select aria-label="Oil recovery inspection scope" value={scope} onChange={e=>setScope(e.target.value)}><option value="whole">Complete experiment</option><option value="donor">Contact and controlled top pour</option><option value="receiver">Receiver phase separation</option><option value="balance">Wet-mass balance</option><option value="material">Recovered reference material</option></select></label><div className="oil-inspector"><span>Donor: {f(s.donorOilMl)} mL oil + {f(s.donorWaterMl)} mL water · tilt {f(d.angle*180/Math.PI)}°</span><span>Recovered material: {f(s.recoveredDryG)} g dry + {f(s.recoveredOilG)} g oil + {f(s.recoveredWaterMl)} mL water film</span><span>{s.oilReceiverPercent===null?'Receiver composition unavailable: no collected liquid':`Receiver oil volume fraction ${f(s.oilReceiverPercent)}%`}</span></div><small>{g.scope} {s.scope}</small></div>;
}

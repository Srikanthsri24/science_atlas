import {Canvas,useThree} from '@react-three/fiber';
import {useEffect,useLayoutEffect,useMemo,useRef} from 'react';
import {CanvasTexture,InstancedMesh,Matrix4,OrthographicCamera,PMREMGenerator,SRGBColorSpace} from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {grainExperience} from '../../../lib/chemistry/studio/grainExperience';
import {grainPacking} from '../../../lib/chemistry/grainGeometry';
export type GrainSceneProps={a:number;b:number;time:number;inspect:boolean;selected:0|1;onSelect:(n:0|1)=>void;reset:number;portrait:boolean};
type Cell=ReturnType<typeof grainExperience>['cells'][number];
function Camera({inspect,portrait,reset}:{inspect:boolean;portrait:boolean;reset:number}){
 const{camera,gl,scene,size,invalidate}=useThree();
 useEffect(()=>{const p=new PMREMGenerator(gl),r=new RoomEnvironment(),map=p.fromScene(r,.04);scene.environment=map.texture;r.dispose();p.dispose();return()=>{scene.environment=null;map.dispose()}},[gl,scene]);
 useEffect(()=>{camera.position.set(inspect?8:16,inspect?8:17,inspect?16:28);const controls=new OrbitControls(camera,gl.domElement);controls.target.set(0,inspect?1.5:3.7,0);controls.minZoom=5;controls.maxZoom=200;controls.maxPolarAngle=Math.PI*.48;controls.update();if(camera instanceof OrthographicCamera){camera.zoom=Math.min(size.width/(inspect?(portrait?6.5:14):(portrait?12:25)),size.height/(inspect?7.5:15));camera.updateProjectionMatrix()}const changed=()=>invalidate();controls.addEventListener('change',changed);invalidate();return()=>{controls.removeEventListener('change',changed);controls.dispose()}},[camera,gl,size.width,size.height,inspect,portrait,reset,invalidate]);return null;
}
function Label({text,x=0,y=0,z=0,width=3.5,color='#d9e8ee'}:{text:string;x?:number;y?:number;z?:number;width?:number;color?:string}){
 const t=useMemo(()=>{const c=document.createElement('canvas');c.width=768;c.height=128;const ctx=c.getContext('2d')!;ctx.fillStyle='#102831';ctx.fillRect(0,0,768,128);ctx.fillStyle=color;ctx.font='500 79px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,384,67,740);const texture=new CanvasTexture(c);texture.colorSpace=SRGBColorSpace;return texture},[text,color]);useEffect(()=>()=>t.dispose(),[t]);return <mesh position={[x,y,z]}><planeGeometry args={[width,width/6]}/><meshBasicMaterial map={t}/></mesh>;
}
function SugarGrains({cell}:{cell:Cell}){
 const ref=useRef<InstancedMesh>(null),packing=useMemo(()=>grainPacking(cell.grainCount),[cell.grainCount]),{invalidate}=useThree();
 useLayoutEffect(()=>{const mesh=ref.current;if(!mesh)return;const m=new Matrix4(),n=packing.n;for(let i=0;i<cell.grainCount;i++){m.makeScale(cell.sideCm,cell.sideCm,cell.sideCm);m.setPosition((i%n-(n-1)/2)*packing.pitch,packing.supportYs[Math.floor(i/(n*n))]+cell.sideCm/2,(Math.floor(i/n)%n-(n-1)/2)*packing.pitch);mesh.setMatrixAt(i,m)}mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();invalidate()},[cell.grainCount,cell.sideCm,packing,invalidate]);
 return <><instancedMesh ref={ref} args={[undefined,undefined,cell.grainCount]} castShadow><boxGeometry/><meshStandardMaterial color='#edead9' roughness={.32}/></instancedMesh>{packing.supportYs.map(y=><mesh key={y} position={[0,y-.025,0]}><boxGeometry args={[packing.n*packing.pitch+.2,.035,packing.n*packing.pitch+.2]}/><meshStandardMaterial color='#718f97' wireframe transparent opacity={.22}/></mesh>)}</>;
}
function Vessel({cell,onSelect}:{cell:Cell;onSelect:()=>void}){
 const waterH=200/(Math.PI*3.5**2);
 return <group onClick={e=>{e.stopPropagation();onSelect()}}>
  <mesh receiveShadow position={[0,-.2,0]}><boxGeometry args={[8.3,.5,8.6]}/><meshStandardMaterial color='#36525e' roughness={.35} metalness={.4}/></mesh>
  <mesh position={[0,4.3,0]}><cylinderGeometry args={[3.52,3.52,8,72,1,true]}/><meshPhysicalMaterial color='#d5f2f8' transparent opacity={.09} side={2} roughness={.12} depthWrite={false}/></mesh>
  {[.3,8.3].map(y=><mesh key={y} position={[0,y,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[3.52,.045,12,72]}/><meshStandardMaterial color='#b9d7de' roughness={.25} metalness={.6}/></mesh>)}
  <mesh position={[0,.3,0]}><cylinderGeometry args={[3.52,3.52,.1,72]}/><meshPhysicalMaterial color='#c2e3e9' transparent opacity={.16} roughness={.1}/></mesh>
  <mesh position={[0,.35+waterH/2,0]}><cylinderGeometry args={[3.5,3.5,waterH,72]}/><meshPhysicalMaterial color='#c0e8ed' transparent opacity={.08} depthWrite={false} roughness={.12}/></mesh>
  <mesh position={[0,.35+waterH,0]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[3.5,72]}/><meshPhysicalMaterial color='#c2eaf0' transparent opacity={.16} depthWrite={false} roughness={.1}/></mesh>
  <SugarGrains cell={cell}/>
  {[100,150,200].map(v=><group key={v}><mesh position={[-.55,.35+v/(Math.PI*3.5**2),3.46]}><boxGeometry args={[.55,.035,.015]}/><meshBasicMaterial color='#c3dce2'/></mesh><Label text={`${v} mL`} x={.3} y={.35+v/(Math.PI*3.5**2)} z={3.51} width={1.1}/></group>)}
  <Label text={`${cell.id} · ${cell.grainCount} grains`} y={-.16} z={4.31} color={cell.color} width={5}/>
 </group>;
}
export default function GrainWorld(p:GrainSceneProps){const s=grainExperience(p.a,p.b,p.time),magnification=3/s.maxInitialSideCm;return <div className='cx-world' role='img' aria-label={`3D sugar comparison: A ${p.a} grains, B ${p.b} grains. ${p.inspect?'Single grains at a common magnification; wireframes show initial size.':'All grains are represented on permeable support layers.'}`}>
 <Canvas orthographic shadows frameloop='demand' dpr={[1,1.5]} camera={{position:[16,17,28],zoom:20,near:.01,far:150}}><color attach='background' args={['#10242e']}/><Camera inspect={p.inspect} portrait={p.portrait} reset={p.reset}/><ambientLight intensity={.55}/><directionalLight position={[2,20,10]} intensity={2.1} castShadow shadow-mapSize={[1024,1024]} shadow-camera-left={-18} shadow-camera-right={18} shadow-camera-top={18} shadow-camera-bottom={-18} shadow-bias={-.0003}/><directionalLight position={[-16,8,-6]} intensity={1.4} color='#bedfff'/><mesh receiveShadow rotation={[-Math.PI/2,0,0]} position={[0,-.47,0]}><planeGeometry args={[160,160]}/><meshStandardMaterial color='#193741' roughness={.58} metalness={.08}/></mesh><gridHelper args={[100,100,'#32515c','#24434f']} position={[0,-.46,0]}/>
 {s.cells.map((cell,i)=>p.portrait&&p.selected!==i?null:<group key={i} position={[p.portrait?0:(i?1:-1)*(p.inspect?3.25:5.4),0,0]}>{p.inspect?<group onClick={e=>{e.stopPropagation();p.onSelect(i as 0|1)}}><mesh receiveShadow position={[0,-.14,0]}><boxGeometry args={[4,.25,4]}/><meshStandardMaterial color='#2b4954' roughness={.45}/></mesh><mesh position={[0,cell.initialSideCm*magnification/2,0]}><boxGeometry args={[cell.initialSideCm*magnification,cell.initialSideCm*magnification,cell.initialSideCm*magnification]}/><meshBasicMaterial color='#88a8b8' wireframe transparent opacity={.35}/></mesh>{cell.sideCm>0&&<mesh castShadow position={[0,cell.sideCm*magnification/2,0]}><boxGeometry args={[cell.sideCm*magnification,cell.sideCm*magnification,cell.sideCm*magnification]}/><meshStandardMaterial color='#e8e5d6' roughness={.3}/></mesh>}<Label text={`${cell.id} · ${cell.sideCm.toFixed(4)} cm`} y={-.13} z={2.01} width={3.6} color={cell.color}/></group>:<Vessel cell={cell} onSelect={()=>p.onSelect(i as 0|1)}/>}</group>)}
 </Canvas><div className='cx-world-hint'>{p.inspect?'1 grain from each sample · common magnification':p.portrait?`Cell ${s.cells[p.selected].id} · select A or B to compare`:'Every model grain shown · same spatial scale'}<span>Drag to orbit · scroll to zoom</span></div>
 </div>}

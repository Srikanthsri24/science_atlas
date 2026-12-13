import {Canvas,useThree} from '@react-three/fiber';
import {useEffect,useLayoutEffect,useMemo,useRef} from 'react';
import {CanvasTexture,InstancedMesh,Matrix4,OrthographicCamera,PMREMGenerator,SRGBColorSpace} from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {temperatureExperience} from '../../../lib/chemistry/studio/temperatureExperience';
import type {TemperatureSceneProps} from './TemperatureIllustration';

function CameraRig({inspect,reset,portrait}:{inspect:boolean;reset:number;portrait:boolean}){
 const {camera,gl,size,invalidate,scene}=useThree();
 useEffect(()=>{const pmrem=new PMREMGenerator(gl),room=new RoomEnvironment(),target=pmrem.fromScene(room,.04);scene.environment=target.texture;room.dispose();pmrem.dispose();return()=>{scene.environment=null;target.dispose()}},[gl,scene]);
 useEffect(()=>{camera.position.set(10,10,17);const orbit=new OrbitControls(camera,gl.domElement);orbit.target.set(0,inspect?1.7:2.6,0);orbit.maxPolarAngle=Math.PI*.48;orbit.minZoom=10;orbit.maxZoom=130;orbit.enableDamping=false;orbit.update();if(camera instanceof OrthographicCamera){camera.zoom=Math.min(size.width/(portrait?7.5:15.4),size.height/9.6);camera.updateProjectionMatrix()}const change=()=>invalidate();orbit.addEventListener('change',change);invalidate();return()=>{orbit.removeEventListener('change',change);orbit.dispose()}},[camera,gl,size.width,size.height,reset,inspect,portrait,invalidate]);
 return null;
}
function DigitalLabel({text,position,color='#c5e4e8',width=2.2}:{text:string;position:[number,number,number];color?:string;width?:number}){
 const texture=useMemo(()=>{const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const c=canvas.getContext('2d')!;c.fillStyle='#0c2129';c.fillRect(0,0,512,128);c.fillStyle=color;c.font='500 72px monospace';c.textAlign='center';c.textBaseline='middle';c.fillText(text,256,66,480);const t=new CanvasTexture(canvas);t.colorSpace=SRGBColorSpace;return t},[text,color]);useEffect(()=>()=>texture.dispose(),[texture]);
 return <mesh position={position}><planeGeometry args={[width,width/4]}/><meshBasicMaterial map={texture}/></mesh>;
}
function Grains({side}:{side:number}){
 const mesh=useRef<InstancedMesh>(null),{invalidate}=useThree();
 useLayoutEffect(()=>{if(!mesh.current)return;const matrix=new Matrix4();for(let i=0;i<64;i++){const x=(i%8-3.5)*.24,z=(Math.floor(i/8)-3.5)*.24;matrix.makeScale(side,side,side);matrix.setPosition(x,.4+side/2,z);mesh.current.setMatrixAt(i,matrix)}mesh.current.instanceMatrix.needsUpdate=true;mesh.current.computeBoundingSphere();invalidate()},[side,invalidate]);
 return <instancedMesh ref={mesh} args={[undefined,undefined,64]} castShadow><boxGeometry/><meshStandardMaterial color='#f1ecdc' roughness={.28} metalness={0}/></instancedMesh>;
}
function Beaker({cell,onSelect,selected}:{cell:ReturnType<typeof temperatureExperience>['cells'][number];onSelect:()=>void;selected:boolean}){
 const waterHeight=3.4;
 return <group onClick={e=>{e.stopPropagation();onSelect()}}>
  <mesh receiveShadow position={[0,-.13,0]}><boxGeometry args={[4.3,.35,4.5]}/><meshStandardMaterial color={selected?'#48666d':'#314952'} roughness={.3} metalness={.5}/></mesh>
  <mesh position={[0,.12,0]}><cylinderGeometry args={[1.9,1.9,.12,80]}/><meshStandardMaterial color='#8cabb3' roughness={.38} metalness={.7}/></mesh>
  <mesh position={[0,2.6,0]}><cylinderGeometry args={[1.65,1.65,4.65,80,1,true]}/><meshPhysicalMaterial color='#e1f6ff' transparent opacity={.105} roughness={.1} metalness={.05} depthWrite={false} side={2} envMapIntensity={1.2}/></mesh>
  {[.3,4.93].map(y=><mesh key={y} position={[0,y,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[1.65,.028,12,80]}/><meshStandardMaterial color='#b5d2db' roughness={.25} metalness={.6}/></mesh>)}
  <mesh position={[0,.3,0]}><cylinderGeometry args={[1.65,1.65,.075,80]}/><meshPhysicalMaterial color='#e1f6ff' transparent opacity={.16} roughness={.1}/></mesh>
  <mesh position={[0,.35+waterHeight/2,0]}><cylinderGeometry args={[1.61,1.61,waterHeight,80]}/><meshPhysicalMaterial color='#c3e8ed' transparent opacity={.085} roughness={.12} depthWrite={false}/></mesh>
  <mesh position={[0,.35+waterHeight,0]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[1.61,80]}/><meshPhysicalMaterial color='#b4e8ef' transparent opacity={.17} roughness={.08} depthWrite={false}/></mesh>
  <mesh position={[0,.38,0]}><cylinderGeometry args={[1.55,1.55,.025,64]}/><meshStandardMaterial color='#5c7a81' wireframe transparent opacity={.25}/></mesh>
  {cell.solidG>0&&<Grains side={.19*cell.grainScale}/>}
  {[1.5,2.6,3.7].map((y,i)=><group key={y}><mesh position={[-.52,y,1.56]}><boxGeometry args={[.42,.025,.012]}/><meshBasicMaterial color='#a6cbd4'/></mesh><DigitalLabel text={`${100+i*50}`} position={[.05,y,1.64]} width={.5}/></group>)}
  <mesh position={[1.17,3.2,.5]}><cylinderGeometry args={[.065,.065,5.7,20]}/><meshStandardMaterial color='#b0c4c7' roughness={.3} metalness={.8}/></mesh>
  <mesh position={[1.17,6.05,.5]}><boxGeometry args={[.65,.8,.23]}/><meshStandardMaterial color='#213f49' roughness={.5}/></mesh>
  <DigitalLabel text={`${cell.tempC}°`} position={[1.17,6.05,.625]} color={cell.color} width={.55}/>
  <DigitalLabel text={`${cell.id}  ${cell.tempC.toFixed(1)} °C`} position={[0,-.09,2.26]} color={cell.color} width={2.25}/>
  <mesh position={[1.65,-.08,2.28]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.09,.09,.025,20]}/><meshBasicMaterial color={cell.color}/></mesh>
 </group>;
}
function GrainInspection({cell,onSelect}:{cell:ReturnType<typeof temperatureExperience>['cells'][number];onSelect:()=>void}){
 const side=2.3*cell.grainScale;
 return <group onClick={e=>{e.stopPropagation();onSelect()}}>
  <mesh receiveShadow position={[0,-.16,0]}><boxGeometry args={[3.8,.3,3.8]}/><meshStandardMaterial color='#2f4b55' roughness={.4} metalness={.25}/></mesh>
  <mesh position={[0,1.15,0]}><boxGeometry args={[2.3,2.3,2.3]}/><meshBasicMaterial color='#819eaa' transparent opacity={.3} wireframe/></mesh>
  {side>0&&<mesh castShadow position={[0,side/2,0]}><boxGeometry args={[side,side,side]}/><meshStandardMaterial color='#e7e5d7' roughness={.3}/></mesh>}
  <DigitalLabel text={`${cell.id}  ${cell.sideCm.toFixed(4)} cm`} position={[0,-.12,1.91]} color={cell.color} width={2.8}/>
 </group>;
}
export default function TemperatureWorld(props:TemperatureSceneProps){
 const s=temperatureExperience(props.a,props.b,props.time);
 return <div className='cx-world' role='img' aria-label={`Interactive 3D ${props.inspect?'magnified grain comparison':'temperature-controlled beakers'}. Drag to rotate, scroll to zoom. A ${s.a.solidG.toFixed(2)} g solid; B ${s.b.solidG.toFixed(2)} g solid.`}>
  <Canvas orthographic shadows frameloop='demand' dpr={[1,1.5]} camera={{near:.01,far:100,position:[10,10,17],zoom:40}}>
   <color attach='background' args={['#10242e']}/><fog attach='fog' args={['#10242e',28,65]}/><CameraRig inspect={props.inspect} reset={props.reset} portrait={Boolean(props.portrait)}/>
   <ambientLight intensity={.55}/><directionalLight castShadow position={[0,13,6]} intensity={2.3} shadow-mapSize={[1024,1024]} shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={10} shadow-camera-bottom={-10} shadow-bias={-.0003}/><directionalLight position={[-9,6,-5]} intensity={1.6} color='#b8ddff'/><directionalLight position={[8,4,1]} intensity={.65} color='#ffe0bc'/>
   <mesh receiveShadow rotation={[-Math.PI/2,0,0]} position={[0,-.34,0]}><planeGeometry args={[200,200]}/><meshStandardMaterial color='#18343f' metalness={.08} roughness={.55}/></mesh>
   <gridHelper args={[80,80,'#294953','#203d48']} position={[0,-.33,0]}/>
   {s.cells.map((cell,i)=>props.portrait&&props.selected!==i?null:<group key={cell.id} position={[props.portrait?0:i?3.25:-3.25,0,0]}>{props.inspect?<GrainInspection cell={cell} onSelect={()=>props.onSelect(i as 0|1)}/>:<Beaker cell={cell} selected={props.selected===i} onSelect={()=>props.onSelect(i as 0|1)}/>}</group>)}
  </Canvas>
  <div className='cx-world-hint'>{props.inspect?'Magnified 1 of 64 grains · wireframe = initial size':props.portrait?`Cell ${s.cells[props.selected].id} · use A / B above to compare`:'Matched schematic cells · click either sample to inspect'}<span>Drag to orbit · scroll to zoom</span></div>
 </div>;
}

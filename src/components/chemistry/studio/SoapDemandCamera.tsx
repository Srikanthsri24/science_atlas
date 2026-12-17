import{useEffect,useLayoutEffect,useRef}from'react';
import{useThree}from'@react-three/fiber';
import{OrthographicCamera,PMREMGenerator,Vector3}from'three';
import{OrbitControls}from'three/examples/jsm/controls/OrbitControls.js';
import{RoomEnvironment}from'three/examples/jsm/environments/RoomEnvironment.js';
import{fitOrthographicBounds}from'../../../lib/chemistry/orthographicFraming';
import type{BenchVector}from'../ScienceBenchPrimitives';

/** Keep one input controller; a reset restores the last fitted pose, not a new controller. */
export default function Camera({plan,points,reset}:{plan:{target:BenchVector;offset:BenchVector};points:BenchVector[];reset:number}){
 const{camera,gl,scene,size,invalidate}=useThree(),controls=useRef<OrbitControls|null>(null),lastFit=useRef(''),invalidateRef=useRef(invalidate),fitKey=JSON.stringify([plan.target,plan.offset,points,Math.round(size.width),Math.round(size.height)]);invalidateRef.current=invalidate;
 useEffect(()=>{const generator=new PMREMGenerator(gl),room=new RoomEnvironment(),environment=generator.fromScene(room,.04);scene.environment=environment.texture;generator.dispose();room.dispose();return()=>{scene.environment=null;environment.dispose()}},[gl,scene]);
 useLayoutEffect(()=>{
  const control=new OrbitControls(camera,gl.domElement);controls.current=control;lastFit.current='';gl.domElement.dataset.cameraGeneration=String(Number(gl.domElement.dataset.cameraGeneration??0)+1);control.enableDamping=false;control.minZoom=.1;control.maxZoom=500;
  const describe=()=>{gl.domElement.dataset.cameraPose=[...camera.position.toArray(),camera.zoom,...control.target.toArray()].map(n=>n.toPrecision(12)).join(',');invalidateRef.current()};
  const down=(e:PointerEvent)=>{gl.domElement.dataset.cameraPointerDown=`${e.pointerType}:${e.pointerId}:${e.button}:${e.buttons}:${e.clientX}:${e.clientY}:${e.isTrusted}:${control.enabled}:${control.enableRotate}`},move=(e:PointerEvent)=>{if(e.buttons)gl.domElement.dataset.cameraPointerDrag=`${e.pointerType}:${e.pointerId}:${e.button}:${e.buttons}:${e.clientX}:${e.clientY}:${e.isTrusted}:${control.enabled}:${control.enableRotate}`},wheel=(e:WheelEvent)=>{gl.domElement.dataset.cameraWheel=JSON.stringify({count:Number(gl.domElement.dataset.cameraWheelCount??0)+1,deltaY:e.deltaY,mode:e.deltaMode,trusted:e.isTrusted,enabled:control.enabled,zoom:control.enableZoom});gl.domElement.dataset.cameraWheelCount=String(Number(gl.domElement.dataset.cameraWheelCount??0)+1)};
  control.addEventListener('change',describe);gl.domElement.addEventListener('pointerdown',down);gl.domElement.addEventListener('pointermove',move);gl.domElement.addEventListener('wheel',wheel,{passive:true});gl.domElement.dataset.cameraReady='true';
  return()=>{delete gl.domElement.dataset.cameraReady;control.removeEventListener('change',describe);gl.domElement.removeEventListener('pointerdown',down);gl.domElement.removeEventListener('pointermove',move);gl.domElement.removeEventListener('wheel',wheel);control.dispose();controls.current=null};
 },[camera,gl]);
 useLayoutEffect(()=>{
  // Hidden/measurement-only sizes must not replace the last usable fit or erase an orbit.
  const control=controls.current;if(!control||size.width<64||size.height<64||lastFit.current===fitKey)return;lastFit.current=fitKey;gl.domElement.dataset.cameraFitCount=String(Number(gl.domElement.dataset.cameraFitCount??0)+1);gl.domElement.dataset.cameraFitHistory=JSON.stringify([...JSON.parse(gl.domElement.dataset.cameraFitHistory??'[]'),fitKey].slice(-6));const target=new Vector3(...plan.target);camera.up.set(0,1,0);camera.position.copy(target.clone().add(new Vector3(...plan.offset)));camera.lookAt(target);control.target.copy(target);control.update();camera.updateMatrixWorld(true);
  const local=points.map(p=>new Vector3(...p).applyMatrix4(camera.matrixWorldInverse)),fit=fitOrthographicBounds(size.width,size.height,Math.min(...local.map(p=>p.x)),Math.max(...local.map(p=>p.x)),Math.min(...local.map(p=>p.y)),Math.max(...local.map(p=>p.y)));
  if(camera instanceof OrthographicCamera){camera.clearViewOffset();camera.zoom=fit.zoom;camera.left=-size.width/2+fit.centreX;camera.right=size.width/2+fit.centreX;camera.top=size.height/2+fit.centreY;camera.bottom=-size.height/2+fit.centreY;camera.updateProjectionMatrix()}
  control.update();control.saveState();gl.domElement.dataset.cameraTarget=JSON.stringify(plan.target);gl.domElement.dataset.cameraViewport=JSON.stringify([Math.round(size.width),Math.round(size.height)]);gl.domElement.dataset.cameraPose=[...camera.position.toArray(),camera.zoom,...control.target.toArray()].map(n=>n.toPrecision(12)).join(',');invalidateRef.current();
 },[camera,gl,fitKey]);
 useLayoutEffect(()=>{controls.current?.reset();gl.domElement.dataset.cameraReset=String(reset);gl.domElement.dataset.cameraResetCount=String(Number(gl.domElement.dataset.cameraResetCount??0)+1);invalidateRef.current()},[reset,camera,gl]);
 return null;
}

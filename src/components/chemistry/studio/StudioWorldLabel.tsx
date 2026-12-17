import{useEffect,useMemo,useRef}from'react';
import{useFrame,useThree}from'@react-three/fiber';
import{CanvasTexture,OrthographicCamera,SRGBColorSpace,type Sprite}from'three';
import type{BenchVector}from'../ScienceBenchPrimitives';
/** Orthographic annotations keep readable screen dimensions while apparatus zoom changes. */
export default function StudioWorldLabel({text,position}:{text:string;position:BenchVector}){
 const ref=useRef<Sprite>(null),canvasWidth=useThree(s=>s.size.width);
 const label=useMemo(()=>{const c=document.createElement('canvas'),ctx=c.getContext('2d')!;ctx.font='64px system-ui';c.width=Math.ceil(ctx.measureText(text).width)+32;c.height=96;ctx.font='64px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineWidth=8;ctx.strokeStyle='#102431';ctx.strokeText(text,c.width/2,48);ctx.fillStyle='#e4f0f5';ctx.fillText(text,c.width/2,48);const texture=new CanvasTexture(c);texture.colorSpace=SRGBColorSpace;return{texture,aspect:c.width/c.height}},[text]);
 useEffect(()=>()=>label.texture.dispose(),[label]);
 useFrame(({camera})=>{if(!ref.current||!(camera instanceof OrthographicCamera))return;const fontPx=Math.max(14,Math.min(26,canvasWidth*.025)),rawHeight=fontPx*96/64,factor=Math.min(1,canvasWidth*.9/(rawHeight*label.aspect)),height=rawHeight*factor/Math.max(camera.zoom,1e-6);ref.current.scale.set(height*label.aspect,height,1)});
 return <sprite ref={ref} position={position}><spriteMaterial map={label.texture} depthTest={false} depthWrite={false}/></sprite>
}

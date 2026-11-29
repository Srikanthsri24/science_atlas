import{useEffect,useMemo}from'react';import{CanvasTexture,SRGBColorSpace}from'three';
import type{BenchVector}from'./ScienceBenchPrimitives';
/** Tight-fit label texture keeps short element symbols as legible as long formula captions. */
export default function MolarBasisTag({text,position,width=5}:{text:string;position:BenchVector;width?:number}){
 const asset=useMemo(()=>{
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')!;
  ctx.font='64px system-ui';canvas.width=Math.ceil(ctx.measureText(text).width)+32;canvas.height=96;
  ctx.fillStyle='#10273e';ctx.fillRect(0,0,canvas.width,96);ctx.font='64px system-ui';ctx.fillStyle='#e5f1ff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,canvas.width/2,48);
  const texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;
  const naturalWidth=.31*canvas.width/96,factor=Math.min(1,width/naturalWidth);
  return{texture,width:naturalWidth*factor,height:.31*factor};
 },[text,width]);
 useEffect(()=>()=>asset.texture.dispose(),[asset]);
 return <sprite position={position} scale={[asset.width,asset.height,1]}><spriteMaterial map={asset.texture} depthTest={false}/></sprite>;
}

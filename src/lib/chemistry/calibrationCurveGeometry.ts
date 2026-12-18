import{calibrationState,calibrationResponse,type CalibrationInputs}from'./calibrationCurve';
export type CalibrationVector=[number,number,number];
export function calibrationGeometry(inputs:CalibrationInputs,portrait=false){const state=calibrationState(inputs),rackScale=portrait?.72:1,centreY=portrait?3.6:2.2,pathDepth=inputs.pathCm*.65,cellWidth=.65,cellHeight=1.7;
 const cells=[...state.standards.map(p=>({id:`S${p.index}`,c:p.c})),{id:'U',c:state.sampleMicroM}].map((p,i)=>({...p,x:(-3.6+i*1.2+state.rackPosition)*rackScale,y:centreY,depth:pathDepth*rackScale,width:cellWidth*rackScale,height:cellHeight*rackScale,opacity:.65*Math.min(180,p.c)/180}));
 const graph={left:portrait?-3.2:-4.4,bottom:portrait?-5.6:-3.1,width:portrait?6.4:8.8,height:portrait?4:2.7,maxC:100,maxA:1.8};
 const plot=(c:number,a:number):CalibrationVector=>[graph.left+c/graph.maxC*graph.width,graph.bottom+a/graph.maxA*graph.height,.15];
 const points=state.standards.filter(p=>p.released).map(p=>({id:p.index,position:plot(p.c,p.a),fitPosition:plot(p.c,state.fit.intercept+state.fit.slope*p.c)}));
 const fitLine=[plot(0,state.fit.intercept),plot(100,state.fit.intercept+100*state.fit.slope)];
 const aligned=cells.find(c=>Math.abs(c.x)<1e-9),beamOn=inputs.seconds>=12&&!!aligned,transmittedFraction=aligned?calibrationResponse(inputs,aligned.c).transmission:null;
 const beams=Array.from({length:10},(_,i)=>({id:i,z:(-2.3+4.6*((inputs.seconds*.5+i/10)%1))*rackScale}));
 return{state,cells,beamOn,transmittedFraction,graph,points,fitLine,plot,beams,rackScale,centreY,pathDepth,cellWidth,cellHeight,frame:portrait?{left:-6.6,right:6.6,bottom:-7,top:7.4}:{left:-8.8,right:8.8,bottom:-4.7,top:5.4}};
}

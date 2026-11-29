import{regularSolidState,type RegularSolidInputs,type SolidAxis}from'./regularSolidDensity';
export function regularSolidGeometry(inputs:RegularSolidInputs,axis:SolidAxis,contact:number,load:number){
 if(!['length','width','height','mass','budget'].includes(axis)||![contact,load].every(v=>Number.isFinite(v)&&v>=0&&v<=1))throw new RangeError('Valid measurement pose required');
 const state=regularSolidState(inputs),d=state.dimensions.map(v=>v/10),index=axis==='width'?1:axis==='height'?2:0;
 const size=(index===0?[d[0],d[2],d[1]]:index===1?[d[1],d[2],d[0]]:[d[2],d[0],d[1]])as[number,number,number];
 const opening=size[0]+(1-contact)*2.5,massMode=axis==='mass'||axis==='budget',blockCentre:[number,number,number]=massMode?[7,2+size[1]/2+(1-load)*3,0]:[3+size[0]/2,1+size[1]/2,0];
 return{state,size,index,opening,massMode,blockCentre,leftJawX:2.9,rightJawX:3+opening+.1,jawHeight:10,contact,load,bounds:[[-1,-1,-7],[16,15,7]]as[number,number,number][]};
}

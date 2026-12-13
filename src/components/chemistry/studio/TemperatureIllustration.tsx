import {useId} from 'react';
import {temperatureExperience} from '../../../lib/chemistry/studio/temperatureExperience';
export type TemperatureSceneProps={a:number;b:number;time:number;inspect:boolean;selected:0|1;onSelect:(cell:0|1)=>void;reset:number;portrait?:boolean};
export default function TemperatureIllustration({a,b,time,inspect,selected,onSelect,portrait=false}:TemperatureSceneProps){
 const id=useId().replace(/:/g,''),s=temperatureExperience(a,b,time);
 return <svg viewBox={portrait?'0 0 500 1100':'0 0 1000 620'} role='img' aria-label={`Dissolving at ${time.toFixed(1)} model seconds. Cell A ${s.a.dissolvedG.toFixed(2)} g dissolved; cell B ${s.b.dissolvedG.toFixed(2)} g. ${inspect?'Magnified grains; outline shows initial size.':'Cross-section of matched temperature-controlled cells.'}`}>
  <defs><linearGradient id={`${id}glass`}><stop stopColor='#d8f6ff' stopOpacity='.25'/><stop offset='.25' stopColor='#b4ebf7' stopOpacity='.025'/><stop offset='.8' stopColor='#b4ebf7' stopOpacity='.05'/><stop offset='1' stopColor='#dbf8ff' stopOpacity='.3'/></linearGradient><linearGradient id={`${id}water`} x2='0' y2='1'><stop stopColor='#91d4e8' stopOpacity='.16'/><stop offset='1' stopColor='#91d4e8' stopOpacity='.04'/></linearGradient><linearGradient id={`${id}grain`} x2='1' y2='1'><stop stopColor='#fffef0'/><stop offset='1' stopColor='#a8c2c9'/></linearGradient><pattern id={`${id}grid`} width='40' height='40' patternUnits='userSpaceOnUse'><path d='M40 0H0V40' fill='none' stroke='#a6c5da' strokeOpacity='.045'/></pattern></defs>
  <rect width={portrait?500:1000} height={portrait?1100:620} fill={`url(#${id}grid)`}/>
  <text x='36' y='36' fill='#91aabb' fontSize='12' letterSpacing='2'>SCIENTIFIC {inspect?'GRAIN INSPECTION':'CROSS-SECTION'}</text>
  <text x={portrait?464:964} y='36' textAnchor='end' fill='#bcd0dd' fontSize='13'>{time.toFixed(1)} model s</text>
  {s.cells.map((cell,index)=>{const x= index?650:170,cx=x+90,size=inspect?150*cell.grainScale:12*cell.grainScale;return <g key={cell.id} transform={portrait&&index?'translate(-480 450)':undefined} role='button' tabIndex={0} aria-label={`Inspect cell ${cell.id}`} onClick={()=>onSelect(index as 0|1)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect(index as 0|1)}}} style={{cursor:'pointer'}}>
   <rect x={x-64} y='60' width='308' height='418' rx='20' fill={selected===index?'#1b3540':'#122631'} stroke={selected===index?cell.color:'#28404b'} strokeWidth={selected===index?2:1}/>
   <text x={cx} y='96' textAnchor='middle' fill={cell.color} fontSize='16' fontWeight='600'>CELL {cell.id} · {cell.tempC} °C</text>
   {inspect?<><rect x={cx-75} y='175' width='150' height='150' fill='none' stroke='#6b8799' strokeDasharray='5 5'/><rect x={cx-size/2} y={325-size} width={size} height={size} fill={`url(#${id}grain)`}/><text x={cx} y='363' textAnchor='middle' fill='#bccfda' fontSize='13'>Side {cell.sideCm.toFixed(4)} cm</text><text x={cx} y='386' textAnchor='middle' fill='#8eaab9' fontSize='12'>1 of 64 grains · magnified</text></>:<>
    <path d={`M${x-12} 145 V358 Q${x-12} 378 ${x+8} 378 H${x+172} Q${x+192} 378 ${x+192} 358 V145`} fill={`url(#${id}glass)`} stroke='#bedde4' strokeOpacity='.65' strokeWidth='2'/>
    <path d={`M${x-10} 212 H${x+190} V358 Q${x+190} 376 ${x+170} 376 H${x+10} Q${x-10} 376 ${x-10} 358Z`} fill={`url(#${id}water)`}/><ellipse cx={cx} cy='212' rx='100' ry='8' fill='#b0e4ed' fillOpacity='.08' stroke='#c0e8ee' strokeOpacity='.35'/>
    {[100,150,200].map((v,i)=><g key={v}><path d={`M${x-10} ${286-i*37}h20`} stroke='#acc5d1'/><text x={x+15} y={290-i*37} fill='#8ca8b7' fontSize='10'>{v} mL</text></g>)}
    {Array.from({length:64},(_,i)=><rect key={i} x={x+36+(i%8)*14-size/2} y={365-Math.floor(i/8)*6-size} width={size} height={size} fill={`url(#${id}grain)`} opacity={.65+.35*(i%3)/2}/>)}
    <rect x={x-27} y='388' width='234' height='47' rx='9' fill='#29404c' stroke='#48606d'/><rect x={x+41} y='398' width='98' height='26' rx='4' fill='#10242d'/><text x={cx} y='417' textAnchor='middle' fill={cell.color} fontSize='17' fontFamily='monospace'>{cell.tempC.toFixed(1)} °C</text>
   </>}
   <text x={cx} y='457' textAnchor='middle' fill='#dceaf0' fontSize='14'>Solid {cell.solidG.toFixed(2)} g</text>
  </g>})}
  <g transform={portrait?'translate(0 450)':undefined}><path d={portrait?'M30 501H470':'M30 501H970'} stroke='#29424f'/><text x='36' y='530' fontSize={portrait?10:14} fill='#dceaf0'>{inspect?'The smaller grain contains less solid sugar.':'Clear sugar solutions stay colourless. The sugar is still there.'}</text>{!portrait&&<text x='36' y='555' fill='#8fa9b8' fontSize='12'>{inspect?'Dashed outline: initial size. Grain volume, not side length, is proportional to remaining mass.':'Water levels show starting solvent geometry; mixing and solution volume changes are not simulated.'}</text>}
  <text x='36' y='591' fill='#81ddd1' fontSize='13'>A · {s.a.dissolvedG.toFixed(2)} g dissolved</text><text x={portrait?464:964} y='591' textAnchor='end' fill='#f5b784' fontSize='13'>B · {s.b.dissolvedG.toFixed(2)} g dissolved</text></g>
 </svg>;
}

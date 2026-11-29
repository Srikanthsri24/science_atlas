import {useMemo,useState} from 'react';
import {Canvas} from '@react-three/fiber';
import {BenchStudio,BenchTag,BenchLine,type BenchVector} from './ScienceBenchPrimitives';
import {combustionChannelGeometry} from '../../lib/chemistry/combustionChannelsGeometry';
import type {ChannelInputs} from '../../lib/chemistry/combustionChannels';
import './combustionChannels.css';

const fmt=(n:number)=>Number(n.toPrecision(5)).toString();
export default function CombustionChannelsViewer({q,portrait,mode}:{q:ChannelInputs;portrait:boolean;mode:'2D'|'3D'}){
 const[labels,setLabels]=useState(true),[bonds,setBonds]=useState(true),[reset,setReset]=useState(0),[selected,setSelected]=useState('C-0');
 const g=combustionChannelGeometry(q,portrait),s=g.state;
 const points=useMemo(()=>{const b=combustionChannelGeometry(q,portrait).bounds;return[b.min[0],b.max[0]].flatMap(x=>[b.min[1],b.max[1]].flatMap(y=>[b.min[2],b.max[2]].map(z=>[x,y,z] as BenchVector)))},[portrait]);
 const plan=useMemo(()=>({target:[0,portrait?4:1.5,0] as BenchVector,offset:[4,2,27] as BenchVector}),[portrait]);
 const w=portrait?720:1280,h=portrait?1280:720,k=portrait?38:43;
 const xy=(p:BenchVector)=>[w/2+(p[0]+p[2]*.18)*k,(portrait?790:405)-(p[1]+p[2]*.12)*k];
 const chosen=g.atoms.find(a=>a.id===selected)??g.atoms[0];
 const lineSets=[{list:g.reactantBonds,opacity:g.reactantOpacity,side:'source' as const},{list:g.productBonds,opacity:g.productOpacity,side:'target' as const}];
 return <div className="channels-view"><div className="fibre-tools"><button aria-pressed={labels} onClick={()=>setLabels(x=>!x)}>Molecule labels</button><button aria-pressed={bonds} onClick={()=>setBonds(x=>!x)}>Connectivity strokes</button>{mode==='3D'&&<button onClick={()=>setReset(x=>x+1)}>Reset comparison camera</button>}</div>
 <div className="channels-live" aria-live="off"><span>Reacted CH₄ <strong>{fmt(s.extentMol*1000)} mmol</strong></span><span>O₂ left <strong>{fmt(s.oxygenRemainingMol*1000)} mmol</strong></span><span>H₂O(g) <strong>{fmt(s.waterGasMol*1000)} mmol</strong></span><span>Reference release <strong>{fmt(s.releasedJ)} J</strong></span></div>
 <div className="channels-frame" style={{aspectRatio:portrait?'9/16':'16/9'}}><div className="channels-display">
 {mode==='2D'?<svg width="100%" height="100%" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Conserved carbon, hydrogen and oxygen atom correspondence for the explicitly selected methane channel">
 <defs><radialGradient id="channel-carbon"><stop stopColor="#e0d5ff"/><stop offset="1" stopColor="#7564b0"/></radialGradient><radialGradient id="channel-oxygen"><stop stopColor="#ffc2c7"/><stop offset="1" stopColor="#bc4a59"/></radialGradient><radialGradient id="channel-hydrogen"><stop stopColor="#fff"/><stop offset="1" stopColor="#99b5c8"/></radialGradient></defs>
 <text x={w/2} y="32" textAnchor="middle" fill="#e0ecf7" fontSize={portrait?21:26}>TWO-METHANE ATOM CORRESPONDENCE</text>
 <text x={w/2} y="65" textAnchor="middle" fill="#c5b5ff" fontSize={portrait?19:24}>{s.channel.equation}</text>
 {[0,1].map(side=>{const p=portrait?[[-5.7,14.5,0],[-5.7,1.5,0]][side]:[[-11,7.6,0],[3,7.6,0]][side];const[x,y]=xy(p as BenchVector);return <rect key={side} x={x} y={y} width={(portrait?11.4:8)*k} height={(portrait?8.5:13)*k} rx="18" fill={side?'#192d3d':'#1f293f'} stroke="#40596f"/>})}
 {bonds&&lineSets.map(set=><g key={set.side} opacity={set.opacity}>{set.list.map((bond,i)=>{const a=g.atoms.find(a=>a.id===bond.from)!,b=g.atoms.find(a=>a.id===bond.to)!;const[x1,y1]=xy(a[set.side].position),[x2,y2]=xy(b[set.side].position);return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#bdcbd8" strokeWidth="5"/>})}</g>)}
 {g.atoms.slice().sort((a,b)=>a.position[2]-b.position[2]).map(atom=>{const[x,y]=xy(atom.position);return <g key={atom.id} role="button" tabIndex={0} aria-label={`Inspect ${atom.id}`} onClick={()=>setSelected(atom.id)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setSelected(atom.id)}}} style={{cursor:'pointer'}}><circle cx={x} cy={y} r={atom.radius*k+4} fill="none" stroke={chosen.id===atom.id?'#ffdc98':'transparent'} strokeWidth="2"/><circle cx={x} cy={y} r={atom.radius*k} fill={`url(#channel-${atom.element==='C'?'carbon':atom.element==='O'?'oxygen':'hydrogen'})`}/>{labels&&<text x={x} y={y+4} textAnchor="middle" fill="#102032" fontSize="13" fontWeight="700">{atom.element}</text>}</g>})}
 {labels&&[...new Set(g.atoms.map(a=>a.source.molecule))].map(name=>{const atom=g.atoms.find(a=>a.source.molecule===name)!;const[x,y]=xy(atom.source.position);return <text key={name} x={x} y={y-1.3*k} textAnchor="middle" fill="#adc2d5" opacity={Math.max(.18,g.reactantOpacity)} fontSize="14">{name.startsWith('methane')?'CH₄':'O₂'}</text>})}
 {labels&&[...new Set(g.atoms.map(a=>a.target.molecule))].map(name=>{const atom=g.atoms.find(a=>a.target.molecule===name)!;const[x,y]=xy(atom.target.position);return <text key={name} x={x} y={y-1.3*k} textAnchor="middle" fill="#b9dfd4" opacity={Math.max(.18,g.productOpacity)} fontSize="14">{name.startsWith('water')?'H₂O(g)':q.channel==='solid-carbon'?'C · graphite reference':s.channel.carbonProduct}</text>})}
 <text x={w/2} y={h-46} textAnchor="middle" fill="#cfdeeb" fontSize={portrait?18:22}>C: 2 · H: 8 · O: {g.atoms.filter(a=>a.element==='O').length} · every atom retained</text><text x={w/2} y={h-19} textAnchor="middle" fill="#9fb8ce" fontSize={portrait?15:17}>Symbolic mapping · not a microscopic reaction pathway</text>
 </svg>:<Canvas orthographic camera={{position:[4,2,27],near:.01,far:1000}} gl={{preserveDrawingBuffer:true}}><color attach="background" args={['#102333']}/><ambientLight intensity={1.2}/><directionalLight position={[3,10,12]} intensity={2.5}/><BenchStudio plan={plan} points={points} reset={reset}/>
 {[0,1].map(side=><mesh key={side} position={portrait?[0,side? -2.75:10.25,-.8]:[side?7:-7,1,-.8]}><boxGeometry args={portrait?[11.4,8.5,.3]:[8,13,.3]}/><meshStandardMaterial color={side?'#223d49':'#28334d'} roughness={.55} metalness={.2} transparent opacity={.22} depthWrite={false}/></mesh>)}
 {bonds&&lineSets.filter(set=>set.opacity>0).map(set=><group key={set.side}>{set.list.map((bond,i)=>{const a=g.atoms.find(a=>a.id===bond.from)!,b=g.atoms.find(a=>a.id===bond.to)!;return <BenchLine key={i} a={a[set.side].position} b={b[set.side].position} color={set.side==='source'?'#6c7c94':'#a5bdb7'} radius={.065*set.opacity}/>})}</group>)}
 {g.atoms.map(atom=><group key={atom.id} position={atom.position} onClick={e=>{e.stopPropagation();setSelected(atom.id)}}><mesh><sphereGeometry args={[atom.radius,24,16]}/><meshStandardMaterial color={atom.colour} roughness={.28} metalness={.1} emissive={atom.colour} emissiveIntensity={chosen.id===atom.id?.35:0}/></mesh></group>)}
 {labels&&<><BenchTag text={`Tracking ${chosen.id}`} position={[chosen.position[0],chosen.position[1]+1.3,chosen.position[2]]} width={4}/><BenchTag text="Selected channel · conserved atom packet" position={[0,portrait?15:9,0]} width={12}/><BenchTag text={q.channel==='solid-carbon'?'C sites: graphite reference, not gas atoms':s.channel.carbonProduct+' + H2O(g) products'} position={portrait?[0,-7,0]:[7,-6,0]} width={9}/></>}
 </Canvas>}
 </div></div><label>Track an atom<select aria-label="Combustion comparison selected atom" value={chosen.id} onChange={e=>setSelected(e.target.value)}>{g.atoms.map(a=><option key={a.id} value={a.id}>{a.id} · {a.source.molecule} → {a.target.molecule}</option>)}</select></label>
 <p className="channels-inspector"><strong>{chosen.id}</strong>: {chosen.source.molecule} → {chosen.target.molecule}. Same element and identity throughout the mapping.</p><small>{g.scope}</small></div>;
}

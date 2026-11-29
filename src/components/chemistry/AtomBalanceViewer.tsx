import { useEffect, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { CanvasTexture, SRGBColorSpace } from 'three';
import { BenchStudio, BenchLine, BenchTag, type BenchVector } from './ScienceBenchPrimitives';
import { atomBalanceGeometry } from '../../lib/chemistry/atomBalanceGeometry';
import type { AtomBalanceInputs, BalanceElement } from '../../lib/chemistry/atomBalance';
import './atomBalance.css';
const colour = { H: '#cde7f3', O: '#ed8079' };
function ElementLetter({ element, position }: { element: BalanceElement; position: BenchVector }) {
  const texture = useMemo(() => { const c = document.createElement('canvas'); c.width = c.height = 128; const ctx = c.getContext('2d')!; ctx.font = 'bold 100px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#102333'; ctx.fillText(element, 64, 68); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t; }, [element]);
  useEffect(() => () => texture.dispose(), [texture]);
  return <sprite position={position} scale={[.4, .4, 1]}><spriteMaterial map={texture} transparent depthTest={false} depthWrite={false}/></sprite>;
}
export default function AtomBalanceViewer({ q, portrait, mode }: { q: AtomBalanceInputs; portrait: boolean; mode: '2D' | '3D' }) {
  const [labels, setLabels] = useState(true), [markers, setMarkers] = useState(true), [selected, setSelected] = useState(''), [reset, setReset] = useState(0);
  const g = atomBalanceGeometry(q, portrait), s = g.state, selectedAtom = g.atoms.find(a => a.id === selected);
  const points = useMemo(() => { const b = atomBalanceGeometry({ hydrogen: 6, oxygen: 6, water: 6, mapping: 0 }, portrait).limits; return [b.min[0], b.max[0]].flatMap(x => [b.min[1], b.max[1]].flatMap(y => [b.min[2], b.max[2]].map(z => [x,y,z] as BenchVector))); }, [portrait]);
  const plan = useMemo(() => ({ target: [0, portrait ? 5 : 1, 0] as BenchVector, offset: [4, 2, 22] as BenchVector }), [portrait]);
  const w = portrait ? 720 : 1280, h = portrait ? 1280 : 720, k = portrait ? 60 : 43;
  const xy = (p: BenchVector) => [w / 2 + (p[0] + p[2] * .18) * k, (portrait ? 1020 : 435) - (p[1] + p[2] * .2) * k];
  return <div className="atom-balance-view"><div className="fibre-tools"><button aria-pressed={labels} onClick={() => setLabels(v => !v)}>Atom labels</button><button aria-pressed={markers} onClick={() => setMarkers(v => !v)}>Correspondence markers</button>{mode === '3D' && <button onClick={() => setReset(v => v + 1)}>Reset atom camera</button>}</div>
    <div className="atom-balance-frame" style={{ aspectRatio: portrait ? '9/16' : '16/9' }}><div className="atom-balance-display">
      {mode === '2D' ? <svg width="100%" height="100%" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Whole hydrogen oxygen and water molecular trays with element counts and one-to-one atom correspondences">
        <defs><radialGradient id="balance-H"><stop stopColor="#f5fcff"/><stop offset="1" stopColor="#74a4bf"/></radialGradient><radialGradient id="balance-O"><stop stopColor="#ffd5c8"/><stop offset="1" stopColor="#ba4c56"/></radialGradient></defs>
        <text x={w/2} y={32} textAnchor="middle" fontSize={portrait ? 23 : 24} fill="#d8e8f4">COUNT EACH ELEMENT · KEEP SUBSCRIPTS FIXED</text>
        {g.groups.map(group => { const [x,y] = xy([group.origin[0], group.origin[1]+1.5, 0]); return <text key={group.id} x={x} y={y} textAnchor="middle" fontSize="21" fill="#d8e8f4">{group.title} · {group.count} {group.count === 1 ? 'molecule' : 'molecules'}</text>; })}
        {g.tiles.map(tile => { const [x,y] = xy(tile.center); return <rect key={tile.id} x={x-1.1*k} y={y-.95*k} width={2.2*k} height={1.9*k} rx="10" fill="#173149" stroke="#385872"/>; })}
        {g.bonds.flatMap(bond => { const a = g.atoms.find(a => a.id === bond.from)!, b = g.atoms.find(a => a.id === bond.to)!, [ax,ay] = xy(a.position), [bx,by] = xy(b.position); return Array.from({ length: bond.order }, (_, i) => <line key={bond.from+bond.to+i} x1={ax} y1={ay+(i-(bond.order-1)/2)*7} x2={bx} y2={by+(i-(bond.order-1)/2)*7} stroke="#9cb7c7" strokeWidth="5"/>); })}
        {g.atoms.map(atom => { const [x,y] = xy(atom.position); return <g key={atom.id} onClick={() => setSelected(atom.id)}><circle cx={x} cy={y} r={atom.radius*k} fill={`url(#balance-${atom.element})`} stroke={selected===atom.id?'#b9a2ff':'#afc9d4'} strokeWidth={selected===atom.id?4:1}/>{labels && <text x={x} y={y+5} textAnchor="middle" fill="#102333" fontSize="16" fontWeight="700">{atom.element}</text>}</g>; })}
        {markers && g.markers.filter(m => m.visible).map(m => { const [x,y] = xy(m.position); return <g key={m.from}><circle cx={x} cy={y} r="14" fill="none" stroke="#a994ff" strokeWidth="3"/><text x={x} y={y+5} textAnchor="middle" fill="#f5edff" fontSize="15">{m.element}</text></g>; })}
        <text x={w/2} y={h-35} textAnchor="middle" fontSize="19" fill={s.balanced?'#81dec1':'#f1c58f'}>{s.status}</text>
      </svg> : <Canvas orthographic camera={{ position: [4,2,22], near: .01, far: 1000 }} gl={{ preserveDrawingBuffer: true }}>
        <color attach="background" args={['#102333']}/><ambientLight intensity={1.2}/><directionalLight position={[0,10,12]} intensity={2}/><BenchStudio plan={plan} points={points} reset={reset}/>
        {g.groups.map(group => <BenchTag key={group.id} text={`${group.title} · ${group.count} ${group.count === 1 ? 'molecule' : 'molecules'}`} position={[group.origin[0],group.origin[1]+1.5,.2]} width={7.5}/>)}
        {g.tiles.map(tile => <mesh key={tile.id} position={[tile.center[0],tile.center[1],-.5]}><boxGeometry args={[2.2,1.9,.12]}/><meshStandardMaterial color="#234259" metalness={.15} roughness={.6}/></mesh>)}
        {g.bonds.flatMap(bond => { const a = g.atoms.find(a => a.id===bond.from)!, b = g.atoms.find(a => a.id===bond.to)!; return Array.from({ length: bond.order }, (_, i) => { const offset = (i-(bond.order-1)/2)*.14; return <BenchLine key={bond.from+bond.to+i} a={[a.position[0],a.position[1]+offset,a.position[2]]} b={[b.position[0],b.position[1]+offset,b.position[2]]} color="#99afbd" radius={.045}/>; }); })}
        {g.atoms.map(atom => <group key={atom.id}><mesh position={atom.position} onClick={e => { e.stopPropagation(); setSelected(atom.id); }}><sphereGeometry args={[atom.radius,24,16]}/><meshStandardMaterial color={colour[atom.element]} roughness={.3} metalness={.15} emissive={selected===atom.id?'#654897':'#000000'} emissiveIntensity={.6}/></mesh>{labels && <ElementLetter element={atom.element} position={[atom.position[0],atom.position[1],atom.position[2]+atom.radius+.02]}/>}</group>)}
        {markers && g.markers.filter(m=>m.visible).map(m=><mesh key={m.from} position={m.position}><sphereGeometry args={[m.radius,16,12]}/><meshStandardMaterial color="#ae93ff" emissive="#6b43ba" emissiveIntensity={.8}/></mesh>)}
      </Canvas>}
    </div></div>
    <label>Inspect atom<select aria-label="Atom balance selected atom" value={selectedAtom?.id || ''} onChange={e => setSelected(e.target.value)}><option value="">Select a labelled atom</option>{g.atoms.map(a => <option key={a.id} value={a.id}>{a.side} · {a.id} · {a.element}</option>)}</select></label>
    <div className="fibre-footnote"><strong>{selectedAtom ? `${selectedAtom.id} · ${selectedAtom.element} · ${selectedAtom.side} side` : s.status}</strong><span>H: {s.counts.H.left} → {s.counts.H.right} · O: {s.counts.O.left} → {s.counts.O.right} · {s.pairs.length} atom correspondences</span>{g.markers.filter(m => m.visible).map(m => <span key={m.from}>Matching {m.element}: {m.from} → {m.to}{markers ? '' : ' · marker hidden'}</span>)}<small>{g.scope}</small></div>
  </div>;
}

import { combustionChannelState, type ChannelInputs, type CombustionChannel } from './combustionChannels';
export type ChannelVector = [number, number, number];
export type ChannelElement = 'C' | 'H' | 'O';
interface Site { element: ChannelElement; position: ChannelVector; molecule: string }
/** Two methane molecules give integer oxygen counts for every selected channel.
 * Geometry encodes connectivity and atom correspondence, not a reaction mechanism. */
export function combustionChannelGeometry(raw: ChannelInputs, portrait = false) {
  const state = combustionChannelState(raw), ratio = state.channel.oxygenRatio;
  const sources: Site[] = [], targets: Site[] = [];
  const origin = (side: number, i: number): ChannelVector => portrait
    ? [(i % 2 - .5) * 5, (side === 0 ? 12 : -1) - Math.floor(i / 2) * 3.3, 0]
    : [side === 0 ? -7 : 7, 6 - i * 3, 0];
  const add = (out: Site[], name: string, center: ChannelVector, offsets: [ChannelElement, ChannelVector][]) => {
    for (const [element, offset] of offsets) out.push({ element, molecule: name, position: center.map((v,i)=>v+offset[i]) as ChannelVector });
  };
  for (let i=0;i<2;i++) add(sources,`methane-${i}`,origin(0,i),[
    ['C',[0,0,0]],['H',[-.75,.65,.45]],['H',[.75,.65,.45]],['H',[0,-.75,.5]],['H',[0,0,-.85]],
  ]);
  for (let i=0;i<2*ratio;i++) {
    const center=origin(0,2+Math.floor(i/2)); center[0]+=(i%2-.5)*2.5;
    add(sources,`oxygen-${i}`,center,[['O',[-.45,0,0]],['O',[.45,0,0]]]);
  }
  for (let i=0;i<2;i++) {
    const offsets:[ChannelElement,ChannelVector][]=[['C',[0,0,0]]];
    if(raw.channel==='complete') offsets.push(['O',[-.85,0,0]],['O',[.85,0,0]]);
    if(raw.channel==='carbon-monoxide') offsets.push(['O',[.85,0,0]]);
    add(targets,`carbon-product-${i}`,origin(1,i),offsets);
  }
  for(let i=0;i<4;i++) {
    const center=origin(1,2+Math.floor(i/2));center[0]+=(i%2-.5)*2.5;
    add(targets,`water-${i}`,center,[['O',[0,0,0]],['H',[-.55,-.45,.1]],['H',[.55,-.45,.1]]]);
  }
  const counts={C:0,H:0,O:0};
  const u=raw.conversion, blend=u*u*(3-2*u);
  const atoms=sources.map((source,i)=>{
    const elementIndex=counts[source.element]++;
    const target=targets.filter(t=>t.element===source.element)[elementIndex];
    if(!target) throw new Error('Unbalanced symbolic channel');
    const position=(u===0?[...source.position]:u===1?[...target.position]:source.position.map((v,j)=>v+(target.position[j]-v)*blend)) as ChannelVector;
    if(u>0&&u<1) position[2]+=Math.sin(Math.PI*blend)*(1.4+(i%3)*.35);
    return {id:`${source.element}-${elementIndex}`,element:source.element,source,target,position,
      radius:source.element==='H'?.22:.34,colour:source.element==='H'?'#e2eff7':source.element==='O'?'#ef777f':'#b6a1ed'};
  });
  const bonds=(side:'source'|'target')=>{
    const names=[...new Set(atoms.map(a=>a[side].molecule))];
    return names.flatMap(name=>{
      const group=atoms.filter(a=>a[side].molecule===name);
      const center=group.find(a=>a.element===(name.startsWith('water')?'O':name.startsWith('oxygen')?'O':'C'))!;
      return group.filter(a=>a.id!==center.id).map(a=>({from:center.id,to:a.id}));
    });
  };
  return {state,atoms,reactantBonds:bonds('source'),productBonds:bonds('target'),reactantOpacity:Math.max(0,1-u*3),productOpacity:Math.max(0,u*3-2),
    bounds:{min:[portrait?-6.5:-12,portrait?-8:-6,-2] as ChannelVector,max:[portrait?6.5:12,portrait?16:9,4] as ChannelVector},
    scope:'Two-methane symbolic equation packet, independent of batch stock sizes. Only the oxygen consumed by the selected equation is shown here; remaining batch oxygen is in the amount accounts. Atoms move along correspondence paths, not physical reaction trajectories. Drawing distances, bond strokes and sphere sizes are schematic; graphite sites are elemental reference symbols, not isolated gaseous carbon atoms.'};
}
export const combustionChannelGuideDuration=180;
export function combustionChannelGuide(seconds:number) {
  if(!Number.isFinite(seconds)||seconds<0||seconds>combustionChannelGuideDuration) throw new RangeError('Guide time 0–180 seconds');
  const index=Math.min(2,Math.floor(seconds/60)),local=seconds-index*60;
  const channel=(['complete','carbon-monoxide','solid-carbon'] as CombustionChannel[])[index];
  const conversion=Math.max(0,Math.min(1,(local-10)/40));
  const stage=local<10?'Inspect reactants':local<50?'Track conserved atoms':'Compare products and reference heat';
  const captions:Record<CombustionChannel,string[]>={
    complete:['Inspect two methane and four oxygen molecules in the reacting equation packet. The prepared batch is 1 mmol methane and 2 mmol oxygen.', 'Follow every C, H and O atom into carbon dioxide and gas water. The paths show correspondence, not a reaction mechanism.', 'The complete channel gives 1 mmol CO₂ and 2 mmol H₂O(g), leaving no oxygen at this preparation. Standard-reference release: 802.292 J.'],
    'carbon-monoxide':['Select the CO reference channel explicitly: two methane molecules require three oxygen molecules in its whole-number equation.', 'Track carbon into CO and hydrogen into gas water. Oxygen not consumed by the selected channel remains in the batch account.', 'This selected channel gives 1 mmol CO and 2 mmol H₂O(g), with 0.5 mmol O₂ left. Reference release: 519.312 J. This is not a real exhaust prediction.'],
    'solid-carbon':['Select the graphite-reference channel: two methane molecules require two oxygen molecules in the reacting equation packet.', 'Track oxygen into gas water while carbon remains in the elemental reference product. The carbon symbols do not represent gaseous carbon atoms.', 'The selected channel gives 1 mmol graphite-reference carbon and 2 mmol H₂O(g), with 1 mmol O₂ left. Reference release: 408.782 J. Real soot is not calibrated here.'],
  };
  return {channel,conversion,stage,caption:captions[channel][local<10?0:local<50?1:2],localSeconds:local,seconds};
}

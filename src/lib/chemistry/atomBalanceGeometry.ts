import { atomBalanceState, type AtomBalanceInputs, type BalanceAtom } from './atomBalance';
export type AtomBalanceVector = [number, number, number];
export function atomBalanceGeometry(raw: AtomBalanceInputs, portrait = false) {
  const state = atomBalanceState(raw);
  const groups = [
    { id: 'h2', title: 'Hydrogen · H₂', count: raw.hydrogen, origin: (portrait ? [0, 14, 0] : [-7, 6, 0]) as AtomBalanceVector },
    { id: 'o2', title: 'Oxygen · O₂', count: raw.oxygen, origin: (portrait ? [0, 7, 0] : [-7, -2, 0]) as AtomBalanceVector },
    { id: 'water', title: 'Water · H₂O', count: raw.water, origin: (portrait ? [0, 0, 0] : [7, 2, 0]) as AtomBalanceVector },
  ];
  const tiles = groups.flatMap(group => Array.from({ length: group.count }, (_, i) => ({
    id: `${group.id}-${i}`, group: group.id,
    center: [group.origin[0] + (i % 3 - 1) * 2.6, group.origin[1] - Math.floor(i / 3) * 2.7, 0] as AtomBalanceVector,
  })));
  const atoms = [...state.reactants, ...state.products].map((atom: BalanceAtom) => {
    const tile = tiles.find(t => t.id === atom.molecule)!;
    const index = Number(atom.id.split('-').at(-1));
    // Connectivity-only shapes. Selected drawing lengths and angles are not
    // calibrated molecular dimensions, orbitals or energy-minimized structures.
    const offset: AtomBalanceVector = tile.group === 'water'
      ? index === 0 ? [0, .3, 0] : index === 1 ? [-.68, -.4, .15] : [.68, -.4, .15]
      : [index === 0 ? -.6 : .6, 0, 0];
    return { ...atom, position: tile.center.map((v, i) => v + offset[i]) as AtomBalanceVector,
      radius: atom.element === 'H' ? .24 : .33, side: tile.group === 'water' ? 'product' : 'reactant' };
  });
  const bonds = tiles.flatMap(tile => {
    const aa = atoms.filter(a => a.molecule === tile.id);
    return aa.slice(1).map(a => ({ from: aa[0].id, to: a.id, order: tile.group === 'o2' ? 2 : 1 }));
  });
  const markers = state.tokens.map(token => {
    const from = atoms.find(a => a.id === token.from)!, to = atoms.find(a => a.id === token.to)!;
    const u = token.progress, smooth = u * u * (3 - 2 * u);
    const position = (u === 0 ? [...from.position] : u === 1 ? [...to.position] : from.position.map((v, i) => v + (to.position[i] - v) * smooth)) as AtomBalanceVector;
    if (u > 0 && u < 1) position[2] += 2.5 * Math.sin(Math.PI * smooth);
    return { ...token, position, visible: u > 0 && u < 1, radius: .18 };
  });
  return { state, groups, tiles, atoms, bonds, markers,
    limits: { min: [portrait ? -5 : -12, portrait ? -5 : -7, -1] as AtomBalanceVector, max: [portrait ? 5 : 12, portrait ? 17 : 9, 3] as AtomBalanceVector },
    scope: 'Molecular trays show symbolic equation sides. Sphere size, bond lengths and bent-water drawing are schematic connectivity aids, not measured molecular dimensions or a quantum calculation. Moving small correspondence markers add no atoms to either side and do not depict a physical reaction pathway.' };
}

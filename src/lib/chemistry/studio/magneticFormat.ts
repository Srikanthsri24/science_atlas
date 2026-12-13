/** Preserve nonzero weak responses instead of rounding them to a misleading displayed zero. */
export function magneticShiftLabel(displacementM:number){if(!Number.isFinite(displacementM))throw new RangeError('Finite displacement required');const value=displacementM*1e6;return value===0?'0':Math.abs(value)<.001?value.toExponential(4):value.toFixed(6)}

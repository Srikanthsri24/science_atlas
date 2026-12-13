import {meltingDissolvingReport,type MeltingDissolvingRecord} from '../meltingDissolvingRecord';
export const sensibleHeatConvention='For sensible energy, ΔT is the sample temperature rise from 0 °C. A rise of 1 °C equals 1 K; use Q = m c ΔT. The temperature factor in the working below is this rise.';
/** Keep the version-1 records and original exact working, clarifying its thermal baseline. */
export function meltingDissolvingStudioReport(record:MeltingDissolvingRecord){
 const html=meltingDissolvingReport(record);
 return html.replace('Guide transfer time is 11.25×, manual time 1×.','The 110-second guide uses explicit staged model-clock rates and a final hold; the manual clock advances at 1× before the selected playback multiplier.').replace(/(<h2>Worked[^<]*<\/h2>)/,`$1<p>${sensibleHeatConvention}</p>`);
}

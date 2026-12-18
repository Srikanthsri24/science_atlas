/** Original pear-shaped visual model. Radii interpolate linearly between defined
 * drawing stations; exact frustum integrals calibrate 100 mL at the neck mark.
 * Drawing lengths are schematic, not a manufactured glassware specification.
 * The legacy tenfoldGeometry module remains unchanged for compatibility. */
export const ladderFlaskMark=2.2;
export const ladderFlaskStations=[
 [.28,0],[.40,.06],[.53,.16],[.64,.32],[.70,.50],[.69,.72],
 [.63,.92],[.52,1.10],[.38,1.25],[.24,1.40],[.17,1.55],[.16,1.70],[.16,2.50],
]as const;
export function ladderFlaskRadius(height:number){
 if(!Number.isFinite(height)||height<0||height>2.5)throw new RangeError('Height outside flask drawing');
 for(let i=1;i<ladderFlaskStations.length;i++){const[r0,y0]=ladderFlaskStations[i-1],[r1,y1]=ladderFlaskStations[i];if(height<=y1)return r0+(r1-r0)*(height-y0)/(y1-y0)}
 return .16;
}
function integral(height:number){let areaVolume=0;for(let i=1;i<ladderFlaskStations.length;i++){const[r0,y0]=ladderFlaskStations[i-1],[r1,y1]=ladderFlaskStations[i];if(height<=y0)break;const top=Math.min(height,y1),rt=r0+(r1-r0)*(top-y0)/(y1-y0);areaVolume+=(top-y0)*(r0*r0+r0*rt+rt*rt)/3;if(top===height)break}return areaVolume}
const calibratedVolume=integral(ladderFlaskMark);
export function ladderFlaskMlAtHeight(height:number){if(!Number.isFinite(height)||height<0||height>ladderFlaskMark)throw new RangeError('Liquid level outside calibration');return integral(height)/calibratedVolume*100}
export function ladderFlaskHeight(ml:number){if(!Number.isFinite(ml)||ml<0||ml>100)throw new RangeError('Flask volume outside 0–100 mL calibration');if(ml===0)return 0;if(ml===100)return ladderFlaskMark;let lo=0,hi=ladderFlaskMark;for(let i=0;i<64;i++){const mid=(lo+hi)/2;if(ladderFlaskMlAtHeight(mid)<ml)lo=mid;else hi=mid}return(lo+hi)/2}
export function ladderFlaskLiquidProfile(ml:number):[number,number][]{const h=ladderFlaskHeight(ml);if(h===0)return[];return[[0,0],...ladderFlaskStations.filter(([,y])=>y<h).map(([r,y])=>[r,y]as[number,number]),[ladderFlaskRadius(h),h],[0,h]]}

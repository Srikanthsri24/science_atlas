/** Exact arithmetic for finite canonical-decimal stoichiometric inputs.
 * Scientific ratios/balances are evaluated before conversion to display floats. */
export interface StoichiometricRational{n:bigint;d:bigint}
function normalized(n:bigint,d:bigint):StoichiometricRational{
 if(d===0n)throw new RangeError('Zero rational denominator');
 if(d<0n){n=-n;d=-d}
 let a=n<0n?-n:n,b=d;while(b){const next=a%b;a=b;b=next}
 return{n:n/a,d:d/a};
}
export function decimalRatio(value:number):StoichiometricRational{
 if(!Number.isFinite(value))throw new RangeError('Finite decimal input required');
 const[coefficient,exp='0']=value.toString().toLowerCase().split('e'),parts=coefficient.split('.');
 const digits=parts.join(''),power=Number(exp)-(parts[1]?.length??0);
 return normalized(BigInt(digits)*10n**BigInt(Math.max(0,power)),10n**BigInt(Math.max(0,-power)));
}
export const ratioAdd=(a:StoichiometricRational,b:StoichiometricRational)=>normalized(a.n*b.d+b.n*a.d,a.d*b.d);
export const ratioSubtract=(a:StoichiometricRational,b:StoichiometricRational)=>normalized(a.n*b.d-b.n*a.d,a.d*b.d);
export const ratioMultiply=(a:StoichiometricRational,b:StoichiometricRational)=>normalized(a.n*b.n,a.d*b.d);
export const ratioDivide=(a:StoichiometricRational,b:StoichiometricRational)=>normalized(a.n*b.d,a.d*b.n);
export function ratioCompare(a:StoichiometricRational,b:StoichiometricRational){const difference=a.n*b.d-b.n*a.d;return difference<0n?-1:difference>0n?1:0}
export function ratioNumber(a:StoichiometricRational){
 if(a.n===0n)return 0;
 const numerator=Number(a.n),denominator=Number(a.d);
 if(Number.isFinite(numerator)&&Number.isFinite(denominator))return numerator/denominator;
 const sign=a.n<0n?-1:1,n=(a.n<0n?-a.n:a.n).toString(),d=a.d.toString(),headN=n.slice(0,17),headD=d.slice(0,17);
 return Number(`${sign*Number(headN)/Number(headD)}e${n.length-headN.length-d.length+headD.length}`);
}

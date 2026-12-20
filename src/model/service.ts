// Single source of per-pass arithmetic for dispatch, calibration and review notices.
import config from '../../model.json' with {type:'json'}
const p=config.service
export const coordination=(intensity:number)=>p.meetingBase+p.meetingPerHour*intensity
export const omission=(intensity:number,c:number)=>(p.infoBase+p.infoComplex*c)/coordination(intensity)
export const processing=(percent:number,c:number)=>Math.max(1,Math.ceil((p.processBase+p.processComplex*c)*(1-p.saving*(percent/100))))
export function processingRisk(percent:number,c:number){
  const a=percent/100
  return p.errorBase+p.errorManual*(1-a)+p.errorComplex*c*a**3
}
export const reviewTime=(n:number)=>n*p.stamp
export const interception=(n:number)=>1-p.miss**n

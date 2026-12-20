import config from '../../model.json' with { type: 'json' }

// Presentation time only. The original menu timing starts after the hatch opens.
const budget = 6000
const moveDown = budget + config.executive.budgetHoverMs
export const cues = {
  unlock: 235, slide: 740, connect: 1500, shrink: 3000, menu: 5000,
  budget, moveDown, approval: moveDown + 500, click: moveDown + 680,
  return: moveDown + 1000, deploy: moveDown + 2880,
  seat: moveDown + 3810, latch: moveDown + 4180, end: moveDown + 4900,
}
export const withdrawMs = 1450
const ease=(t:number,a:number,b:number)=>{
  const x=Math.max(0,Math.min(1,(t-a)/(b-a)))
  return x*x*(3-2*x)
}
export function installation(ms:number,reduced=false){
  const {deploy,seat,latch}=cues
  const t=reduced?(ms<500?0:ms<deploy?1500:ms<latch?seat-190:cues.end):ms
  const shift=.62*ease(t,350,1120)+.38*ease(t,deploy,deploy+380)
  const kick=t-seat
  return {
    shift, hatch:ease(t,280,790), reach:ease(t,690,1390),
    rail:ease(t,deploy,deploy+480), drop:ease(t,deploy+370,seat),
    clamp:ease(t,seat-20,seat+170), latch:ease(t,seat+230,latch),
    shock:reduced||kick<0||kick>360?0:Math.sin(kick/30)*Math.exp(-kick/105),
    badge:t>=latch+55,
    rattle:!reduced&&t<340?2*Math.sin(t/17)*Math.sin(t*Math.PI/340):0
  }
}
export type Mount=ReturnType<typeof installation>
export const closed=installation(0), installed=installation(cues.end)
// The carriage only leaves once no locked pass needs it.
export function withdrawal(ms:number):Mount{
  if(ms>=withdrawMs)return closed
  return {
    ...installed,badge:false,latch:1-ease(ms,0,165),clamp:1-ease(ms,120,260),
    drop:1-ease(ms,240,790),rail:1-ease(ms,750,1030),reach:1-ease(ms,920,1230),
    hatch:1-ease(ms,1180,withdrawMs),shift:1-ease(ms,895,withdrawMs),
  }
}

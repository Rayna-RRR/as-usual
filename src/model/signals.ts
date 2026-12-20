import {config, type State} from './engine.ts'

// Display thresholds only. Inspect the oldest current wait and actual QC exits.
export function conditions(s:State){
  const queues=s.queues.map((q,index)=>{
    const count=q.length,age=count?s.minute-q[0].since:0
    const level=count>=5||(count>=2&&age>=12)?2:count>=2||age>=6?1:0
    return {index,level,count,age}
  })
  const peak=queues.slice().sort((a,b)=>b.level-a.level||b.count-a.count||b.age-a.age)[0]
  let returns=0,seen=0
  for(let i=s.events.length-1;i>=0&&seen<5;i--){
    const e=s.events[i]
    if(e.kind==='returning'||e.kind==='delivered'||e.kind==='scrapped'){
      if(!seen&&s.minute-e.minute>30)break
      seen++
      if(e.kind==='returning')returns++
    }
  }
  const quality=seen===5&&returns>=3
  const connecting=s.intervention&&s.minute<config.executive.minute&&s.minute>=config.executive.minute-2*config.minutes/config.seconds
  return {queues,peak,quality,returns,connecting,stopped:Math.max(0,s.until-s.minute)}
}

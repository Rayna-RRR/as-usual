import {config, dials, round, type State, type Task, type Settings} from './engine.ts'
import {coordination, processing, reviewTime} from './service.ts'

// Disjoint, delivery-ordered cohorts. Do not include scrap or unfinished cases.
export function recentCycles(s:State,until=s.minute){
  const delivered=s.tasks.filter(t=>t.phase==='delivered'&&t.end!<=until)
    .sort((a,b)=>b.end!-a.end!).slice(0,10)
  const mean=(batch:Task[])=>batch.length?batch.reduce((sum,t)=>sum+t.end!-t.arrived,0)/batch.length:null
  const current=mean(delivered.slice(0,5))
  const previous=delivered.length===10?mean(delivered.slice(5)):null
  return {count:Math.min(delivered.length,5),current,previous,
    delta:previous!==null&&current!==null?current-previous:null}
}

// A pass locks all three dials when it starts coordination. A command that
// was superseded before any pass entered must never produce a "used" message.
export function applied(s:State){
  if(!s.commands.length)return
  const starts=s.tasks.flatMap(t=>t.rounds.map(r=>({id:t.id,r}))).sort((a,b)=>b.r.minute-a.r.minute)
  for(let i=0;i<starts.length;i++){
    const {id,r}=starts[i]
    if(s.minute-r.minute>=12)break
    const prior=starts[i+1]?.r??s.initial
    const changed=dials.filter(k=>prior[k]!==r[k])
    if(changed.length)return {id,r,changed}
  }
}

export function baseMinutes(index:number,v:Settings,extra:number,complex=false){
  if(index===0)return coordination(v.meetings)
  if(index===1)return processing(v.automation,Number(complex))
  if(index===2)return reviewTime(v.approvals+extra)
  return config.service.inspection
}

// A returned file may already be on a different pass at the time of inspection.
function passAt(task:Task,minute:number){
  return task.rounds.filter(p=>p.minute<=minute).at(-1)!
}
export function slowStarts(s:State,index:number){
  return s.events.filter(e=>{
    if(e.kind!=='start'||e.detail!==index)return false
    const t=s.tasks[e.id-1],r=passAt(t,e.minute)
    return baseMinutes(index,r,r.extra,t.complex)>config.arrivalInterval
  }).length
}

export const windowMinutes=30
export function inspection(s:State,index:number,values=s.settings){
  const q=s.queues[index],current=s.slots[index],r=current&&round(current)
  const extra=s.extra
  const incoming=s.events.filter(e=>e.kind==='queue'&&e.detail===index)
  const since=Math.max(0,s.minute-windowMinutes+1)
  const arrivals=incoming.filter(e=>e.minute>=since)
  const prior=since>=windowMinutes?incoming.filter(e=>e.minute<since&&e.minute>=since-windowMinutes).length:null
  const complex=arrivals.filter(e=>s.tasks[e.id-1].complex).length
  const reentries=arrivals.filter(e=>s.tasks[e.id-1].arrived<e.minute && index===0)
  const queuedReturns=index===0?q.filter(t=>t.rounds.length>0):[]
  const returns=s.events.filter(e=>e.kind==='returning'||e.kind==='scrapped')
  // Defect flags are sampled at lock. Only attribute defects to a pass once QC has actually rejected it.
  const failures=returns.map(e=>{
    const pass=passAt(s.tasks[e.id-1],e.minute)
    return {id:e.id,minute:e.minute,info:pass.info,error:pass.error,scrap:e.kind==='scrapped'}
  })
  const active=s.slots[2]
  const correction=s.events.filter(e=>e.kind==='correct').length*config.service.correction+
    (active?Math.max(0,active.done-reviewTime(round(active).approvals+round(active).extra)):0)
  const locked=[...q,...(current?[current]:[])].filter(t=>{
    const pass=round(t)
    return index===0?!!(t===current&&pass.meetings!==values.meetings):index===1?pass.automation!==values.automation:index===2?
      pass.approvals!==values.approvals||pass.extra!==extra:false
  })
  // Offered work for the arrivals in the observed window, with the settings
  // they actually carried. No future correction time or future errors.
  // Waiting meeting entries have not locked their settings yet.
  const demand=index===0?null:arrivals.reduce((sum,e)=>{
    const t=s.tasks[e.id-1],pass=passAt(t,e.minute)
    return sum+baseMinutes(index,pass,pass.extra,t.complex)
  },0)
  return {index,current,r,waiting:q.length,oldest:q.length?s.minute-q[0].since:0,
    totalWait:s.waits[index],service:baseMinutes(index,values,extra),since,inflow:arrivals.length,prior,
    complex,reentries,queuedReturns,failures,correction,locked:locked.length,demand,
    stopped:index===2?Math.max(0,s.until-s.minute):0}
}

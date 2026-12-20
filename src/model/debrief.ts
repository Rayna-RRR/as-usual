import {config,stats,stations,type State} from './engine.ts'
import {evaluate,type Metrics,type Targets} from './outcome.ts'

// Keep comparisons separate from the actual command log and the victory rules.
export function difference(actual:Metrics,reference:Metrics){
  return {files:actual.delivered-reference.delivered,points:100*(actual.rate-reference.rate),
    cycle:actual.average===null||reference.average===null?null:actual.average-reference.average}
}

export function diagnose(s:State,targets:Targets){
  const m=stats(s)
  const {full,won,checks}=evaluate(m,targets)
  if(!full)return ['tooEarly','earlyTry'] as const
  if(won)return ['completeDiagnosis','tryWin'] as const
  if(!checks[1])return ['reworkWhy','tryRate'] as const
  if(m.wait&&m.bottleneck){
    const station=m.bottleneck
    const cuts=s.tasks.flatMap(t=>t.rounds)
    const suggestion=station==='meetings'&&cuts.some(r=>r.meetings>0)?'tryMeeting':
      station==='automation'&&cuts.some(r=>r.automation<config.limits.automation[1])?'tryAuto':
      station==='approvals'&&cuts.some(r=>r.approvals>0)?'tryApprove':
      station==='approvals'&&s.vetoAt!==null?'tryTiming':'tryOpen'
    return ['topWait',suggestion] as const
  }
  return [checks[0]?'overTime':'shortCount','tryOpen'] as const
}
export function logEntries(s:State){
  // s.commands includes accepted changes only. Executive precedes same-minute player commands.
  const entries=s.commands.map(c=>({minute:c.minute,key:c.key as keyof State['initial']|'veto'|'actualNotice',value:c.value}))
  if(s.intervention&&s.minute>=config.executive.minute)entries.unshift({minute:config.executive.minute,key:'actualNotice',value:config.executive.extraApprovals})
  return entries.sort((a,b)=>a.minute-b.minute)
}
export function peakWait(s:State){
  const t=Math.max(...s.waits)
  return {station:stations[s.waits.indexOf(t)],t}
}

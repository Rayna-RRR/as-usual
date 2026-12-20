import {config,dials,run,type State,type Dial} from './engine.ts'
import {better,score,evaluate,type Targets} from './outcome.ts'
import {difference} from './debrief.ts'

export function offsetInputs(s:State,key:Dial,delta:number){
  const [lo,hi]=config.limits[key]
  const shift=(n:number)=>Math.min(hi,Math.max(lo,n+delta))
  const initial={...s.initial,[key]:shift(s.initial[key])}
  const commands=s.commands.map(c=>({...c,value:c.key===key?shift(c.value):c.value}))
  return {initial,commands,seed:s.seed,cost:s.cost,draw:s.draw,intervention:s.intervention,trace:false}
}

export function neighbors(s:State,targets:Targets=config.targets){
  if(s.minute!==config.minutes)return []
  const baseline=score(s,targets)
  const results=[]
  for(const key of dials){
    const [lo,hi,step]=config.limits[key]
    for(const delta of [-step,step]){
      // An offset must change at least one effective lock, not just a late command.
      if(!s.tasks.some(t=>t.rounds.some(r=>delta<0?r[key]>lo:r[key]<hi)))continue
      const candidate=run(offsetInputs(s,key,delta),s.minute)
      const metrics=score(candidate,targets)
      const won=evaluate(metrics,targets).won
      results.push({key,delta,metrics,won,improves:better(metrics,baseline),diff:difference(metrics,baseline)})
    }
  }
  return results.sort((a,b)=>Number(b.won)-Number(a.won)||
    (better(a.metrics,b.metrics)?-1:better(b.metrics,a.metrics)?1:0))
}
export type Alternative=ReturnType<typeof neighbors>[number]

import {config, stats, type State} from './engine.ts'

export type Metrics = ReturnType<typeof stats>
export type Targets = typeof config.targets
export function evaluate(m:Metrics,targets:Targets=config.targets) {
  const checks=[m.delivered>=targets.delivered,m.rate<=targets.rate,m.average!==null&&m.average<=targets.average]
  const count=checks.filter(Boolean).length
  const full=m.minute===config.minutes
  const won=full&&count===3
  let ending:'reformer'|'stamp'|'enthusiast'|'disaster'|'backlog'|'partial'='partial'
  if(full) {
    if(won) ending='reformer'
    else if(m.wait>0&&m.bottleneck==='approvals'&&(!checks[0]||!checks[2])) ending='stamp'
    else if(m.wait>0&&m.bottleneck==='meetings'&&(!checks[0]||!checks[2])) ending='enthusiast'
    else if(!checks[1]||m.scrapped>0) ending='disaster'
    else ending='backlog'
  }
  return {checks,count,full,won,ending}
}
export function score(s:State,targets:Targets) {
  const m=stats(s)
  return {...m,count:evaluate(m,targets).count}
}
export type Score=ReturnType<typeof score>
export const better=(a:Score,b:Score)=> (a.count-b.count||a.delivered-b.delivered||
  b.rate-a.rate||(b.average??Infinity)-(a.average??Infinity))>0
export const bestKey=(seed:number,targets:Targets,version=config.version)=>
  ['bureaucracy',version,seed,targets.delivered,targets.rate,targets.average].join(':')
export function best(store:Pick<Storage,'getItem'|'setItem'>,key:string,candidate?:Score):Score|null {
  const stored=JSON.parse(store.getItem(key)??'null') as Score|null
  const old=stored?.minute===config.minutes &&
    [stored.count,stored.delivered,stored.rate,stored.average??0].every(Number.isFinite)?stored:null
  if(candidate?.minute===config.minutes&&(!old||better(candidate,old))){
    store.setItem(key,JSON.stringify(candidate))
    return candidate
  }
  return old
}

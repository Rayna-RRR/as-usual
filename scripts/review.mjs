// Additional M2.6 fixtures. Never overwrite calibration or M2.5 strategy data.
import {mkdir,writeFile} from 'node:fs/promises'
import {config,run,stats,vetoCommand} from '../src/model/engine.ts'
import {neighbors} from '../src/model/neighbors.ts'
import {inspection,recentCycles} from '../src/model/analysis.ts'
import {evaluate} from '../src/model/outcome.ts'

const loss=run(),win=run({initial:{meetings:1,automation:70,approvals:1}})
const dynamic=run({commands:[
  {minute:20,key:'automation',value:100,seq:0},
  {minute:120,key:'approvals',value:2,seq:1},
  vetoCommand(120,2),
  {minute:252,key:'automation',value:0,seq:3},
  {minute:291,key:'meetings',value:6,seq:4}
]})
function sample(s){
  const actual=stats(s)
  return {seed:s.seed,initial:s.initial,intervention:s.intervention,vetoAt:s.vetoAt,
    cost:s.cost,commands:s.commands,actual,assessment:evaluate(actual),trials:neighbors(s)}
}
function station(initial,index){
  const s=run({initial},84)
  const a=inspection(s,index)
  return {initial,index,minute:s.minute,windowStart:a.since,waiting:a.waiting,oldest:a.oldest,
    wait:a.totalWait,inflow:a.inflow,prior:a.prior,demand:a.demand,reentries:a.reentries,
    queuedReturns:a.queuedReturns.map(t=>t.id)}
}
const trend=run({},307)
const data={
  note:'Fictional simulation only. Each diff is trial minus actual. Rate differences use percentage points. See docs/model.md.',
  model:config.version,targets:config.targets,loss:sample(loss),win:sample(win),dynamic:sample(dynamic),
  cases:{trend:{...stats(trend),recent:recentCycles(trend)},
    reentry:station({meetings:2,automation:100,approvals:0},0),
    review:station({meetings:1,automation:50,approvals:4},2)}
}
await mkdir('artifacts/reproduced/review',{recursive:true})
await writeFile('artifacts/reproduced/review/review.json',JSON.stringify(data,null,2)+'\n')
console.log(data.cases)
for(const key of ['loss','win','dynamic']){
  const {actual,trials}=data[key]
  console.log(key,actual.delivered,actual.rate,actual.average)
  console.table(trials.map(t=>({key:t.key,delta:t.delta,met:t.metrics.count,won:t.won,improves:t.improves,...t.diff})))
}

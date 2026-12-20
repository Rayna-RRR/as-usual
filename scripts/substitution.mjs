import {run,stats,config,vetoCommand} from '../src/model/engine.ts'
import {evaluate,better} from '../src/model/outcome.ts'
import {seeds} from './grid.mjs'
import {mkdirSync, writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const at=config.executive.minute
const dir='artifacts/reproduced/strategy/'
mkdirSync(dir,{recursive:true})
const rows=[],groups={}
const result=(s)=>{
  const m=stats(s)
  return {...m,...evaluate(m)}
}
const contests=()=>({better:0,worse:0,tie:0,winOnlyLeft:0,winOnlyRight:0,more:0,fewer:0})
const tally=(pair,a,b)=>{
  pair[better(a,b)?'better':better(b,a)?'worse':'tie']++
  if(a.won&&!b.won)pair.winOnlyLeft++
  if(b.won&&!a.won)pair.winOnlyRight++
  if(a.delivered>b.delivered)pair.more++
  if(a.delivered<b.delivered)pair.fewer++
}
const all=()=>({pairs:0,CA:contests(),CB:contests(),BA:contests(),lateEqual:0})
const comparisons={zero:all(),positive:all()}
const brief=m=>[m.delivered,m.pending,m.scrapped,m.cycles,m.reworked,m.average,m.wait,m.bottleneck,m.won]
for(const seed of seeds)for(let meetings=0;meetings<=8;meetings++)for(let automation=0;automation<=100;automation+=10)for(let approvals=0;approvals<=4;approvals++){
  const base={seed,initial:{meetings,automation,approvals},trace:false}
  const lower=minute=>approvals?[{key:'approvals',value:approvals-1,minute,seq:0}]:[]
  const A=result(run(base)), B=result(run({...base,commands:[vetoCommand(at)]}))
  const C=result(run({...base,commands:lower(at)})), D=result(run({...base,intervention:false}))
  const late=result(run({...base,commands:lower(at+1)}))
  assert.deepEqual(C,approvals?D:A)
  const test=approvals?comparisons.positive:comparisons.zero
  test.pairs++
  tally(test.CA,C,A)
  tally(test.CB,C,B)
  tally(test.BA,B,A)
  if(brief(late).every((v,i)=>v===brief(D)[i]))test.lateEqual++
  for(const [path,m] of Object.entries({A,B,C,D,C121:late})){
    rows.push([seed,meetings,automation,approvals,path,...brief(m)].join(','))
    if(meetings===1&&[50,70].includes(automation)){
      const group=automation+'-'+approvals+'-'+path
      ;(groups[group]??=[]).push(m)
    }
  }
}
writeFileSync(dir+'cases.csv',['seed,meetings,automation,approvals,path,delivered,pending,scrap,cycles,distinctReturned,average,wait,bottleneck,won',...rows].join('\n')+'\n')
const summary={}
for(const [name,runs] of Object.entries(groups)){
  const avg=key=>Number((runs.reduce((n,v)=>n+v[key],0)/runs.length).toFixed(4))
  summary[name]={deliver:avg('delivered'),rate:avg('rate'),cycle:avg('average'),wins:runs.filter(m=>m.won).length}
}
writeFileSync(dir+'summary.json',JSON.stringify({version:config.version,seeds,at,comparisons,summary},null,2)+'\n')
console.log(rows.length,comparisons)
console.table(summary)

import {writeFileSync,mkdirSync} from 'node:fs'
import {grid,seeds} from './grid.mjs'
import {config,run,stats,vetoCommand} from '../src/model/engine.ts'
import {evaluate} from '../src/model/outcome.ts'

const folder='artifacts/reproduced/experiments/'
mkdirSync(folder,{recursive:true})
function csv(name,rows) {
  writeFileSync(folder+name+'.csv',[Object.keys(rows[0]),...rows.map(r=>Object.values(r))].map(row=>row.join(',')).join('\n')+'\n')
}
const json=(name,data)=>writeFileSync(folder+name+'.json',JSON.stringify(data,null,2)+'\n')
const records=[]
const at=config.executive.minute
const cases=[
  ['A', [0,1,2,3,4].map(r=>[r,1,50,r,false])],
  ['B', [0,25,50,75,100].map(a=>[a,1,a,1,false])]
]
// Include a congested case and a bypass case to challenge conclusions on the baseline.
for(const [index,initial] of [config.baseline,{meetings:1,automation:70,approvals:2},config.initial].entries()){
  const {meetings:m,automation:a,approvals:r}=initial
  const id=letter=>letter+(index||'')
  cases.push([id('C'),[['off',m,a,r,false],['on',m,a,r,true]]],
    [id('D'),['none',at,240,360,450].map(t=>[t,m,a,r,true,t])],
    [id('E'),[12,24,36,48].map(cost=>[cost,m,a,r,true,at,cost])])
}
for(const [experiment,variants] of cases)for(const [variant,meetings,automation,approvals,intervention,veto='none',cost=config.vetoMinutes] of variants){
  for(const seed of seeds) {
    const initial={meetings,automation,approvals}
    const s=run({initial,seed,intervention,cost,commands:veto==='none'?[]:[vetoCommand(veto)]})
    const m=stats(s)
    records.push({experiment,variant,seed,...initial,intervention,veto,cost,...m,downtime:s.downtime,blocked:s.blocked,won:evaluate(m).won})
  }
}
csv('experiments',records)
const fields=['delivered','pending','scrapped','cycles','rate','average','wait','blocked','won']
function summary(rows) {
  const obj={}
  for(const f of fields){
    const values=rows.map(r=>Number(r[f]))
    obj[f]={mean:values.reduce((a,b)=>a+b,0)/values.length,min:Math.min(...values),max:Math.max(...values)}
  }
  return obj
}
const groups=Object.entries(Object.groupBy(records,r=>r.experiment+'-'+r.variant))
const table=groups.map(([key,rows])=>({key,base:rows[0],summary:summary(rows)}))
json('summary',table)
const cell=(n,i=1)=>Number(n.toFixed(i))
const lines=['# 五组模拟实验 · 全部条件','', '每格依次为 1978 值、30 批均值与最小至最大值。返工件占比单位为百分比。平均周期单位为模拟分钟。','',
'|实验与条件|交付|未结|返工次数|返工件占比 %|平均周期|30 批胜局|','|---|---|---|---|---|---|---|']
for(const {key,base,summary} of table){
 const cells=['delivered','pending','cycles','rate','average'].map(f=>{
    const v=summary[f],k=f==='rate'?100:1
    return cell(base[f]*k,2)+' / '+cell(v.mean*k,2)+' ['+cell(v.min*k,2)+'–'+cell(v.max*k,2)+']'
 })
 lines.push('|'+[key,...cells,Math.round(summary.won.mean*seeds.length)].join('|')+'|')
}
writeFileSync(folder+'results.md',lines.join('\n')+'\n')
const gridRows=[],bySeed=[]
const contrasts={better:0,worse:0,equal:0,winOnlyVeto:0,winOnlyAccept:0}
for(const seed of seeds){
 const off=grid(seed,{intervention:false}),on=grid(seed),veto=grid(seed,{commands:[vetoCommand(at)]})
 const wins=rows=>rows.filter(m=>evaluate(m).won).length
 bySeed.push({seed,off:wins(off),on:wins(on),veto:wins(veto)})
 for(let i=0;i<on.length;i++){
   const a=on[i],b=veto[i]
   contrasts[b.delivered>a.delivered?'better':b.delivered<a.delivered?'worse':'equal']++
   if(evaluate(b).won&&!evaluate(a).won)contrasts.winOnlyVeto++
   if(evaluate(a).won&&!evaluate(b).won)contrasts.winOnlyAccept++
   for(const [path,m] of [['A',off[i]],['B',a],['C',b]])gridRows.push({path,...m,won:evaluate(m).won})
 }
}
csv('grid',gridRows)
csv('wins',bySeed)
json('calibration',{seeds,config,contrasts,bySeed})
const commands=[{minute:37,seq:1,key:'automation',value:80},{minute:180,seq:2,key:'approvals',value:2},{minute:290,seq:3,key:'meetings',value:0}]
const replay=[]
for(const until of [119,240,480])for(const path of ['A','B','C']){
  const inputs={seed:config.seed,initial:config.initial,intervention:path!=='A',commands:path==='C'?[...commands,vetoCommand(240,4)]:commands}
  const s=run(inputs,until)
  replay.push({until,path,inputs,metrics:stats(s),events:s.events})
}
json('replay',replay)
console.log({records:records.length,grid:gridRows.length,contrasts})

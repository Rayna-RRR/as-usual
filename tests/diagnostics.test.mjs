import {test} from 'node:test'
import assert from 'node:assert/strict'
import {run,stats,config,create,step,audit,vetoCommand,round} from '../src/model/engine.ts'
import {inspection,recentCycles,applied} from '../src/model/analysis.ts'
import {neighbors,offsetInputs} from '../src/model/neighbors.ts'
import {evaluate,score,better} from '../src/model/outcome.ts'
import {difference} from '../src/model/debrief.ts'
import {reviewTime} from '../src/model/service.ts'

const change=(minute,key,value,seq=0)=>({minute,key,value,seq})
test('Lock follows the next pass, never a superseded input or a still pending adjustment',()=>{
  const commands=[change(1,'automation',0),change(2,'automation',50),change(7,'meetings',3),change(7,'automation',0,1)]
  assert.equal(applied(run({commands},10)),undefined)
  const s=run({commands},12)
  const a=applied(s)
  assert.equal(a.id,3)
  assert.deepEqual(a.changed,['meetings','automation'])
  assert.equal(a.r.minute,12)
  assert.equal(round(s.slots[1]).automation,50)
  assert.equal(inspection(s,1).locked,1)
  assert.equal(applied(run({commands},24)),undefined)
})

test('True zero-review bypass never passes through the review queue or acquires a stamp',()=>{
  const s=run({intervention:false,initial:{meetings:0,automation:0,approvals:0}})
  assert.equal(s.events.some(e=>e.kind==='queue'&&e.detail===2),false)
  assert.equal(s.busy[2],0)
  assert.ok(s.tasks.every(t=>!t.extraStamps&&!t.localStamps))
  assert.equal(s.tasks[0].work[0],s.tasks[0].rounds.length)
})

test('Station ages, inflows, held work, corrections and queue totals agree with audits',()=>{
  const s=create({initial:{meetings:1,automation:100,approvals:4}})
  const commands=[change(120,'approvals',0),vetoCommand(132)]
  for(let n=1;n<=300;n++){
    step(s,commands)
    if(n%11!==0&&n!==132)continue
    for(let i=0;i<4;i++){
      const a=inspection(s,i)
      assert.equal(a.totalWait,s.tasks.reduce((sum,t)=>sum+audit(s,t.id).waits[i],0))
      assert.equal(a.waiting,s.tasks.filter(t=>t.phase==='queue'&&t.station===i).length)
      assert.equal(a.oldest,Math.max(0,...s.queues[i].map(t=>n-t.since)))
      assert.equal(a.inflow,s.events.filter(e=>e.kind==='queue'&&e.detail===i&&e.minute>n-30).length)
      assert.equal(a.current,s.slots[i])
      if(i!==2)continue
      assert.equal(a.stopped,Math.max(0,s.until-n))
      const total=s.tasks.reduce((sum,t)=>sum+reviewTime(t.localStamps+t.extraStamps),0)
      const partial=a.current&&a.current.done<reviewTime(a.r.approvals+a.r.extra)?a.current.done%config.service.stamp:0
      assert.equal(a.correction,s.busy[2]-total-partial)
      if(n===132)assert.ok(a.locked>0)
    }
  }
})
test('Re-entry intake counts repeat visits, QC never discloses a future rejection',()=>{
  const initial={meetings:2,automation:100,approvals:0}
  const s=run({initial},84)
  const a=inspection(s,0)
  assert.ok(a.queuedReturns.length)
  assert.equal(a.reentries.length,a.inflow-s.events.filter(e=>e.kind==='arrive'&&e.minute>=a.since).length)
  for(const t of a.queuedReturns)assert.ok(s.events.some(e=>e.id===t.id&&e.kind==='returning'&&e.minute<t.since))
  const fails=inspection(s,3).failures
  assert.equal(fails.length,s.cycles+s.scrapped)
  assert.ok(fails.every(e=>e.error||e.info))
  assert.equal(inspection(run({initial},1),3).failures.length,0)
})
test('No deliveries, tiny samples, disjoint five-delivery means and improving while missing goal',()=>{
  const s=create()
  assert.deepEqual(recentCycles(s),{count:0,current:null,previous:null,delta:null})
  assert.equal(evaluate(stats(s)).checks[2],false)
  while(s.minute<307){
    step(s)
    const a=recentCycles(s)
    const times=s.events.filter(e=>e.kind==='delivered').map(e=>e.minute-s.tasks[e.id-1].arrived)
    const mean=values=>values.length?values.reduce((a,b)=>a+b,0)/values.length:null
    assert.equal(a.count,Math.min(times.length,5))
    assert.equal(a.current,mean(times.slice(-5)))
    assert.equal(a.previous,times.length>=10?mean(times.slice(-10,-5)):null)
    assert.equal(stats(s).average,mean(times))
    if(times.length<10)assert.equal(a.delta,null)
  }
  assert.ok(recentCycles(s).delta<0&&stats(s).average>config.targets.average)
  assert.deepEqual(recentCycles(s,119),recentCycles(run({},119)))
})

test('Dynamic whole-series shifts clamp, retain veto, intervention, seed, order and times',()=>{
  const s=run({seed:2004,commands:[change(20,'automation',100),change(120,'approvals',2),
    vetoCommand(120,1),change(252,'automation',0),change(252,'automation',30,1),change(291,'meetings',6)]})
  const base=JSON.stringify(s)
  const input=offsetInputs(s,'automation',10)
  assert.equal(input.initial.automation,60)
  assert.deepEqual(input.commands.map(c=>c.value),[100,2,1,10,40,6])
  assert.deepEqual(input.commands.map(c=>[c.minute,c.seq,c.key]),s.commands.map(c=>[c.minute,c.seq,c.key]))
  const all=neighbors(s)
  assert.equal(all.length,6)
  assert.deepEqual(all,neighbors(s))
  for(const trial of all){
    const t=run(offsetInputs(s,trial.key,trial.delta))
    assert.deepEqual([t.vetoAt,t.cost,t.intervention,t.minute,t.seed],[s.vetoAt,s.cost,s.intervention,s.minute,s.seed])
    assert.deepEqual(t.tasks.map(a=>[a.id,a.complex,a.arrived]),s.tasks.map(a=>[a.id,a.complex,a.arrived]))
    assert.deepEqual(trial.metrics,score(t,config.targets))
    assert.deepEqual(trial.diff,difference(stats(t),stats(s)))
    assert.equal(trial.won,evaluate(stats(t)).won)
    assert.equal(trial.improves,better(trial.metrics,score(s,config.targets)))
  }
  assert.equal(JSON.stringify(s),base)
})
test('Trials are final-only, distinct, ranked and skip directions changing no locked settings',()=>{
  assert.deepEqual(neighbors(run({},479)),[])
  const initial={meetings:0,automation:100,approvals:0}
  const trials=neighbors(run({initial,commands:[change(480,'approvals',2)]}))
  assert.equal(trials.length,3)
  assert.equal(new Set(trials.map(t=>t.key)).size,3)
  for(let i=1;i<trials.length;i++)assert.ok(!better(trials[i].metrics,trials[i-1].metrics))
  const winner=run({initial:{meetings:1,automation:70,approvals:1}})
  assert.ok(evaluate(stats(winner)).won)
  assert.ok(neighbors(winner).every(a=>!a.improves))
})

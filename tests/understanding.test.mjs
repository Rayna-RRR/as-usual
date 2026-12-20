import {test} from 'node:test'
import assert from 'node:assert/strict'
import {config,run,stats,compare,vetoCommand} from '../src/model/engine.ts'
import {coordination,omission,processing,processingRisk,interception,reviewTime} from '../src/model/service.ts'
import {conditions} from '../src/model/signals.ts'
import {difference,logEntries,diagnose} from '../src/model/debrief.ts'
import {Shift} from '../src/controller/shift.ts'
import {seeds} from '../scripts/grid.mjs'
import copy from '../copy.json' with {type:'json'}

test('Calibration handoff retains only settings, no business events or record writes',()=>{
  const g=new Shift()
  let writes=0
  const storage=()=>({getItem:()=>null,setItem:()=>writes++})
  for(let k=0;k<=8;k++){
    g.adjust('meetings',k)
    g.adjust('automation',10*k)
    g.adjust('approvals',k%5)
    g.tick(180000)
    g.syncRecord(storage)
    assert.equal(g.state,undefined)
    assert.deepEqual(g.pending,[])
  }
  assert.equal(writes,0)
  assert.equal(g.tickMs,0)
  g.start()
  g.tick(29000)
  const initial={meetings:8,automation:80,approvals:3}
  assert.deepEqual(g.state,run({initial},116))
})
test('Per-pass numbers reflect intensity, rounding plateaus and nonlinear complexity risk',()=>{
  for(let c=0;c<=1;c++){
    for(let m=1;m<=8;m++){
      assert.equal(coordination(m)-coordination(m-1),2)
      assert.ok(omission(m,c)<omission(m-1,c))
    }
    for(let a=10;a<=100;a+=10)assert.ok(processing(a,c)<=processing(a-10,c))
  }
  assert.equal(coordination(3),7)
  assert.equal(processing(50,0),5)
  assert.ok(processingRisk(10,1)<processingRisk(0,1))
  assert.ok(processingRisk(90,1)>processingRisk(50,1))
  assert.ok(processingRisk(90,0)<processingRisk(50,0))
  for(let i=0;i<5;i++){
    assert.ok(interception(i+1)>interception(i))
    assert.equal(reviewTime(i+1)-reviewTime(i),2)
  }
  assert.equal(interception(0),0)
  assert.equal(reviewTime(5),10)
})
test('Pressure thresholds use real waits, recent inspection events and scheduled connection',()=>{
  for(const [minute,level] of [[1,0],[16,1],[80,2]]){
    const s=run({initial:{...config.initial,meetings:8}},minute)
    const before=stats(s)
    const data=conditions(s)
    assert.equal(data.queues[0].level,level)
    assert.equal(data.queues[0].count,s.queues[0].length)
    assert.deepEqual(stats(s),before)
  }
  const s=run({initial:{meetings:0,automation:0,approvals:0}},106)
  assert.equal(conditions(s).quality,true)
  assert.equal(conditions(s).returns,3)
  for(const t of [111,112,119,120])assert.equal(conditions(run({},t)).connecting,t>=112&&t<120)
})
test('Substitution at minute 120 matches no intervention only when a local layer exists',()=>{
  for(const seed of seeds)for(let approvals=0;approvals<=4;approvals++){
    const base={initial:{meetings:1,automation:70,approvals},seed}
    const cmd={key:'approvals',minute:120,seq:0,value:Math.max(0,approvals-1)}
    const s=run({...base,commands:[cmd]})
    assert.equal(s.extra,1)
    assert.equal(s.downtime,0)
    assert.equal(s.vetoAt,null)
    assert.deepEqual(stats(s),stats(run({...base,intervention:!approvals})))
    assert.equal(logEntries(s)[0].key,'actualNotice')
  }
})
test('Review and paired comparison cover success, failure, early shift and undefined sample',()=>{
  const initial={meetings:1,automation:70,approvals:2}
  const a=run({initial,commands:[vetoCommand(120)]})
  const d=difference(stats(a),compare(a)[1])
  assert.equal(d.files,4)
  assert.equal(d.cycle.toFixed(2),'-7.82')
  assert.equal(d.points,1.25)
  assert.equal(diagnose(a,config.targets)[0],'completeDiagnosis')
  assert.equal(diagnose(run({initial}),config.targets)[0],'topWait')
  const b=run({commands:[vetoCommand(120)]})
  assert.equal(difference(stats(b),compare(b)[1]).files,-5)
  const early=run({},110)
  assert.equal(diagnose(early,config.targets)[0],'tooEarly')
  assert.deepEqual(difference(stats(early),compare(early)[0]),{files:0,points:0,cycle:0})
  assert.equal(difference(stats(run({},1)),stats(a)).cycle,null)
})
test('Both dictionaries have the same keys and template arguments',()=>{
  const tokens=v=>Array.from(v.matchAll(/\{(\w+)\}/g),m=>m[1]).sort()
  assert.deepEqual(Object.keys(copy.zh).sort(),Object.keys(copy.en).sort())
  for(const key of Object.keys(copy.zh))assert.deepEqual(tokens(copy.zh[key]),tokens(copy.en[key]),key)
})

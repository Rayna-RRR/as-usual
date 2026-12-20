import {test} from 'node:test'
import assert from 'node:assert/strict'
import {audit,config,create,run,stats,step,round,draw} from '../src/model/engine.ts'

const clean=()=>.99
function balance(s,t) {
  const a=audit(s,t.id)
  assert.equal(a.waiting+a.travel+a.work.reduce((x,y)=>x+y,0),a.total)
  assert.ok([...a.waits,...a.work,a.travel].every(n=>n>=0))
}
test('990 shifts · each tick conserved, FIFO, nonnegative and terminal once',()=>{
  for(let m=0;m<=8;m++)for(let a=0;a<=100;a+=10)for(let r=0;r<=4;r++){
    const initial={meetings:m,automation:a,approvals:r}
    const pair=[true,false].map(intervention=>{
      const s=create({initial,intervention})
      for(;;){
        const live=s.queues.reduce((sum,q)=>sum+q.length,0)+s.slots.filter(Boolean).length+s.returning.length
        assert.equal(live+s.delivered+s.scrapped,s.tasks.length)
        assert.equal(s.tasks.length,Math.min(80,Math.floor(s.minute/6)+1))
        for(const t of s.tasks) {
          if(t.returns>2||t.since>s.minute||t.done<0||t.done>t.duration)assert.fail('time/return invariant')
        }
        if(s.minute===119) s.before=stats(s)
        if(s.minute===480)break
        step(s)
      }
      const active=[...s.queues.flat(),...s.slots.filter(Boolean),...s.returning]
      assert.equal(new Set(active).size,active.length)
      for(const t of s.tasks)balance(s,t)
      const ids=s.events.filter(e=>['delivered','scrapped'].includes(e.kind)).map(e=>e.id)
      assert.equal(new Set(ids).size,ids.length)
      assert.equal(ids.length,s.delivered+s.scrapped)
      assert.equal(s.events.filter(e=>e.kind==='executive').length,Number(intervention))
      assert.deepEqual(stats(run({initial,intervention,trace:false})),stats(s))
      return s
    })
    assert.deepEqual(pair[0].before,pair[1].before)
    assert.deepEqual(pair[0].tasks.map(t=>t.complex),pair[1].tasks.map(t=>t.complex))
  }
})
test('fixtures · 3+5+2+1, scrap after two returns, partial stamps',()=>{
  const initial=config.baseline
  const s=run({initial,draw:clean},11)
  assert.equal(audit(s,1).total,11)
  assert.deepEqual(audit(s,1).work,[3,5,2,1])
  assert.equal(audit(run({initial,draw:clean},9),1).localStamps,0)
  assert.equal(audit(run({initial,draw:clean},10),1).localStamps,1)
  const bad=run({intervention:false,draw:(_s,_id,_p,key)=>key==='info'?0:.99},80)
  const t=bad.tasks[0]
  assert.equal(t.phase,'scrapped')
  assert.equal(t.returns,2)
  assert.equal(t.rounds.length,3)
  assert.equal(bad.events.filter(e=>e.kind==='arrive'&&e.id===1).length,1)
  assert.equal(stats(bad).average,null)
})
test('determinism, ordering, per-pass lock and audits at all minutes',()=>{
  const commands=[{minute:120,key:'approvals',seq:2,value:4},{minute:120,key:'approvals',seq:1,value:0},{minute:124,key:'automation',seq:3,value:0}]
  const s=create({draw:clean})
  for(let i=1;i<=480;i++){
    step(s,commands)
    for(const t of s.tasks)balance(s,t)
    if(i===120){
      const r=round(s.slots[0])
      assert.equal(r.approvals+r.extra,5)
      assert.equal(round(s.tasks[19]).extra,0)
    }
  }
  assert.deepEqual(s,run({draw:clean,commands}))
  assert.deepEqual(stats(run({initial:config.baseline})),stats(run({initial:{meetings:1,automation:50,approvals:1}})))
  const old=run({initial:{...config.initial,meetings:3}},120)
  assert.equal(round(old.slots[0]).minute,119)
  assert.equal(round(old.slots[0]).extra,0)
  assert.equal(round(run({draw:clean,commands:[commands[1]]},120).slots[0]).extra,1)
  assert.ok(run({draw:()=>0}).tasks.some(t=>t.rounds.some(r=>!r.extra)&&t.rounds.some(r=>r.extra)))
  assert.notEqual(draw(1978,1,0,'info'),draw(1978,1,1,'info'))
})

import {grid,seeds} from '../scripts/grid.mjs'
import {evaluate,best,bestKey,better,score} from '../src/model/outcome.ts'
test('B · frozen goals, five reachable endings, no early win or empty cycle pass',()=>{
  const rows=grid(1978)
  const outcomes=rows.map(m=>evaluate(m))
  assert.equal(new Set(outcomes.map(o=>o.ending)).size,5)
  assert.equal(outcomes.filter(o=>o.won).length,12)
  for(const o of outcomes) assert.equal(o.ending==='reformer',o.won)
  for(const seed of seeds) assert.ok(grid(seed).some(m=>evaluate(m).won))
  const m=rows.find(m=>evaluate(m).won)
  assert.equal(evaluate({...m,minute:479}).won,false)
  assert.equal(evaluate({...m,average:null}).checks[2],false)
})
test('B · personal best ordering, scope and completeness',()=>{
  const map=new Map()
  const storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)}
  const s=run(), key=bestKey(1978,config.targets)
  const a=score(s,config.targets)
  assert.equal(best(storage,key,{...a,minute:479}),null)
  assert.deepEqual(best(storage,key,a),a)
  for(const b of [{count:a.count+1,delivered:1},{delivered:a.delivered+1},{rate:a.rate-.01},{average:a.average-1}]){
    assert.ok(better({...a,...b},a))
  }
  assert.deepEqual(best(storage,key,{...a,count:0}),a)
  assert.equal(best(storage,bestKey(1979,config.targets)),null)
  assert.notEqual(key,bestKey(1978,config.targets,'x'))
  assert.notEqual(key,bestKey(1978,{...config.targets,average:99}))
})
import {vetoCommand,compare,snapshot} from '../src/model/engine.ts'
import {Shift,minuteMs} from '../src/controller/shift.ts'
test('C · interruption at minute 120, once only, simultaneous dial and bypass',()=>{
  const commands=[vetoCommand(119),vetoCommand(120,2),vetoCommand(120,4),vetoCommand(124)]
  const s=run({commands,draw:clean},120)
  assert.equal(s.events.filter(e=>e.kind==='veto').length,1)
  assert.equal(s.events.filter(e=>e.kind==='executive').length,1)
  assert.equal(s.vetoAt,120)
  assert.equal(round(s.slots[0]).extra,0)
  for(let n=0;n<24;n++)step(s,commands)
  assert.equal(s.downtime,24)
  assert.equal(s.blocked,0)
  assert.equal(s.delivered,23)
  assert.equal(s.tasks.length,25)
  assert.equal(s.events.filter(e=>e.kind==='veto').length,1)
  assert.equal(run({commands,intervention:false}).vetoAt,null)
  assert.equal(run({commands:[vetoCommand(473)]}).downtime,7)
})
test('C · preemption retains completed stamps, remaining service, old locks and no time leakage',()=>{
  const initial={meetings:1,automation:50,approvals:2}
  const s=run({initial,draw:clean},120)
  while(!s.slots[2]||s.slots[2].done!==2||!round(s.slots[2]).extra)step(s)
  const t=s.slots[2],at=s.minute+1,arrivals=s.tasks.length
  step(s,[vetoCommand(at)])
  assert.equal(t.done,3)
  assert.equal(t.localStamps,1)
  assert.equal(t.extraStamps,0)
  assert.equal(snapshot(s).legacy,true)
  for(let i=1;i<=24;i++){
    step(s)
    assert.equal(t.done,3)
    for(const job of s.tasks)balance(s,job)
  }
  assert.equal(s.tasks.length,arrivals+4)
  assert.ok(s.queues[2].length>=3)
  assert.equal(t.stopped,24)
  assert.equal(s.blocked,24)
  for(let j=0;j<3;j++)step(s)
  assert.equal(t.extraStamps,1)
  assert.equal(t.localStamps,2)
  while(s.minute<480)step(s)
  assert.deepEqual(s,run({initial,draw:clean,commands:[vetoCommand(at)]}))
  assert.equal(s.waits.reduce((a,b)=>a+b),s.tasks.reduce((a,b)=>a+audit(s,b.id).waiting,0))
  assert.ok(s.tasks.flatMap(t=>t.rounds).every(r=>r.minute<at||!r.extra))
  assert.equal(snapshot(s).legacy,false)
})
test('C · frame partition, frozen tick, inputs, replay, compare',()=>{
  const play=dt=>{
    const g=new Shift()
    g.start()
    while(!g.paused)g.tick(dt)
    assert.equal(g.state.minute,120)
    g.tick(5000)
    assert.equal(g.state.minute,120)
    g.adjust('approvals',2)
    g.resolve(true)
    while(!g.finished)g.tick(dt)
    return g.state
  }
  const s=play(1000/60)
  for(const dt of [1000/30,1000/144,minuteMs*12,120000])assert.deepEqual(s,play(dt))
  assert.equal(round(s.tasks.find(t=>t.rounds[0]?.minute>=120)).extra,0)
  assert.deepEqual(s,run({commands:s.commands}))
  const paths=compare(s)
  assert.deepEqual(paths[2],stats(s))
  assert.deepEqual(paths[0],stats(run({intervention:false,commands:s.commands.slice(0,1)})))
  assert.deepEqual(paths[1],stats(run({commands:s.commands.slice(0,1)})))
  assert.deepEqual(compare(run({},119))[0],compare(run({},119))[2])
})

test('C · retry resets veto and clock, same input stream, new seed, minute of completion',()=>{
  const game=new Shift()
  game.start()
  game.tick(30000)
  game.resolve(true)
  game.tick(90000)
  const types=game.state.tasks.map(t=>t.complex)
  game.reset(false)
  game.start()
  assert.equal(game.state.vetoAt,null)
  game.tick(30000)
  game.resolve(false)
  game.tick(90000)
  assert.deepEqual(game.state.tasks.map(t=>t.complex),types)
  game.reset(true)
  game.start()
  game.tick(30000)
  game.resolve(false)
  game.tick(90000)
  assert.notDeepEqual(game.state.tasks.map(t=>t.complex),types)
  const s=run({initial:config.baseline,draw:clean},120)
  while(!s.slots[2]||s.slots[2].done+1!==s.slots[2].duration)step(s)
  const t=s.slots[2]
  step(s,[vetoCommand(s.minute+1)])
  assert.equal(t.station,3)
  assert.equal(t.stopped,0)
  assert.equal(s.slots[2],null)
  assert.equal(s.events.filter(e=>e.id===t.id&&e.kind==='finish'&&e.detail===2).length,1)
})

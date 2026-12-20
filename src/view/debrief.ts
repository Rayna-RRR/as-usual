import {format as f,word as w} from '../i18n'
import {config,stats,stations,type State} from '../model/engine'
import {inspection,slowStarts} from '../model/analysis'
import {neighbors,type Alternative} from '../model/neighbors'
import {evaluate,type Metrics,type Targets} from '../model/outcome'
import {difference,peakWait,logEntries} from '../model/debrief'

const size=(n:number)=>Math.abs(n)<.01?w('smallDiff'):Number(Math.abs(n).toFixed(2))
export function narrative(s:State,paths:Metrics[]){
  if(s.minute<config.executive.minute)return w('vsBefore')
  const used=s.vetoAt!==null
  const {files,points,cycle}=difference(stats(s),paths[used?1:0])
  const heading=`<b>${w(used?'vsObey':'vsUnchanged')}</b><br>`
  if(files===0&&points===0&&cycle===0)return heading+w('unchanged')
  const del=files===0?w('sameFiles'):f(files>0?'plusFiles':'minusFiles',{n:Math.abs(files)})
  const avg=cycle===null?w('noMean'):cycle===0?w('sameCycle'):f(cycle>0?'plusCycle':'minusCycle',{n:size(cycle)})
  const rate=points===0?w('sameRate'):f(points>0?'plusRate':'minusRate',{n:size(points)})
  return heading+[del,avg,rate].join(w('joiner'))+w('period')
}
// Completed shifts are immutable. Reopening or translating a ticket reuses its trials.
const cache=new WeakMap<State,Alternative[]>()
const signed=(x:number)=>x===0?'0':(x>0?'+':'−')+size(x)
const label=(a:Alternative)=>w(a.key==='approvals'?'local':a.key)+' '+signed(a.delta)+(a.key==='automation'?' '+w('ppShort'):'')
const deltas=({diff:d}:Alternative)=>signed(d.files)+' / '+signed(d.points)+' '+w('ppShort')+' / '+
  (d.cycle===null?'—':signed(d.cycle)+' '+w('mins'))

function alternatives(rows:Alternative[],won:boolean){
  return `<details class="neighbors"><summary>${w('whatIf')}　${f('whatCount',{n:rows.length})}</summary>
    <p>${w('simulated')} · ${f('whatRule',{n:config.minutes})}</p>
    <b>${w('fromActual')}</b>
    ${rows.map(a=>`<div class="scenario"><strong>${label(a)}</strong><b>${w(a.won?(won?'stillWin':'changedWin'):(won?'changedLoss':'stillLoss'))} · ${a.metrics.count}/3</b>
    <span>${deltas(a)}</span></div>`).join('')}
    <p>${w('rankRule')} ${w('ticketNote')}</p></details>`
}
export function evidence(s:State,won:boolean,quality:boolean){
  const delivered=s.tasks.filter(t=>t.phase==='delivered')
  const wait=peakWait(s)
  const avgWait=delivered.length?Number((delivered.reduce((sum,t)=>sum+t.waits.reduce((a,b)=>a+b,0),0)/delivered.length).toFixed(2)):0
  if(won)return f('successRecipe',{n:delivered.filter(t=>!t.returns).length,
    fix:s.events.filter(e=>e.kind==='correct').length,t:avgWait})
  const notes:string[]=[]
  if(wait.t)notes.push(f('topObservation',{station:w(wait.station),t:wait.t}))
  if(!quality){
    const failures=inspection(s,3).failures
    notes.push(f('qualityClue',{i:failures.filter(a=>a.info).length,e:failures.filter(a=>a.error).length}))
  }else if(wait.t){
    const slow=slowStarts(s,stations.indexOf(wait.station))
    if(slow)notes.push(f('loadClue',{n:slow}))
    else if(avgWait)notes.push(f('waitClue',{n:avgWait}))
    else notes.push(w('noKnown'))
  }
  return notes.join(' ')||w('noKnown')
}

export function review(s:State,targets:Targets){
  const m=stats(s)
  const {won,checks,full}=evaluate(m,targets)
  if(!full)return `<div class="review-note">${f('tooEarly',{n:m.pending})} ${w('earlyTry')}</div>`
  const gaps:string[]=[]
  if(!checks[0])gaps.push(f('shortFiles',{n:targets.delivered-m.delivered}))
  if(!checks[1])gaps.push(f('highRate',{n:size((m.rate-targets.rate)*100)}))
  if(!checks[2])gaps.push(m.average===null?w('noAvg'):f('overMean',{n:size(m.average-targets.average)}))
  const rows=cache.get(s)??neighbors(s,targets)
  cache.set(s,rows)
  const top=rows[0]
  const trial=top?.improves?f('replayBest',{shift:label(top),n:top.metrics.count})+
    '<br>'+f('gapMore',{d:signed(top.diff.files),r:signed(top.diff.points)+' '+w('ppShort'),
      a:top.diff.cycle===null?'—':signed(top.diff.cycle)+' '+w('mins')}):w('noGain')
  return `<div class="review-note">
    ${gaps.length?`<p class="miss"><strong>${w('distance')}</strong>　${gaps.join(' · ')}</p>`:''}
    <p><b>${w('checked')}</b> ${evidence(s,won,checks[1])}</p>
    <p><b>${w(top?.improves?'neighborLead':'whatIf')}</b> ${trial}</p>
  </div>${alternatives(rows,won)}`
}
export function commands(s:State){
  const v=s.initial
  return `<details><summary>${w('inputLog')}</summary><p>${w('initialSet')} · ${w('meetings')} ${v.meetings}${w('tier')} / ${w('automation')} ${v.automation}% / ${w('local')} ${v.approvals}</p>
    ${logEntries(s).map(e=>`<div>${e.minute} ${w('mins')} · ${w(e.key)} ${e.key==='veto'?'':e.value}${e.key==='automation'?'%':e.key==='meetings'?w('tier'):''}</div>`).join('')}</details>`
}

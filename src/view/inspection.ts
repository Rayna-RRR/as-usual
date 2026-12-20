import {format as f,word as w} from '../i18n'
import type {Shift} from '../controller/shift'
import {config,dials,stations,type Settings} from '../model/engine'
import {baseMinutes,inspection,windowMinutes} from '../model/analysis'
import {processing,reviewTime} from '../model/service'
import {button,row,minutes,pad} from './paper'

const rules=(index:number,v:Settings,extra:number)=>[
  v.meetings+w('tier'),v.automation+'%',extra?f('reviewRule',{n:v.approvals,m:extra}):w('local')+' '+v.approvals,w('inspection')
][index]

function observations(a:ReturnType<typeof inspection>,game:Shift){
  const s=game.state!,v=game.settings
  const notes:string[]=[]
  const window=s.minute-a.since+1
  if(a.index===0){
    if(a.reentries.length||a.queuedReturns.length)notes.push(f('returnLoad',{n:a.reentries.length,q:a.queuedReturns.length}))
    if(a.queuedReturns.length)notes.push(f('returnQueue',{id:pad(a.queuedReturns[0].id)}))
  }
  if(a.index===1)notes.push(f('mixInfo',{n:a.complex,m:a.inflow-a.complex}))
  if(a.index===2){
    if(a.stopped)notes.push(f('holdReason',{n:a.stopped}))
    else if(s.blocked)notes.push(f('afterHalt',{n:s.blocked}))
    if(v.approvals)notes.push(f('localLoad',{n:reviewTime(v.approvals)}))
    if(s.extra)notes.push(f('execBurden',{n:reviewTime(s.extra)}))
    if(!s.extra&&!v.approvals)notes.push(w('noLayers'))
    if(a.correction)notes.push(f('spentFix',{n:a.correction}))
  }
  if(a.index===3){
    const failed=a.failures
    notes.push(failed.length?f('rejectInfo',{n:failed.length,i:failed.filter(d=>d.info).length,
      e:failed.filter(d=>d.error).length,r:s.cycles,s:s.scrapped}):w('noReject'))
  }
  if(a.locked)notes.push(f('earlierRules',{n:a.locked}))
  if(a.service>config.arrivalInterval)notes.push(w('capacityGap'))
  if(a.prior!==null&&a.inflow>a.prior)notes.push(f('moreHere',{n:a.inflow-a.prior}))
  if(window===windowMinutes&&a.demand!==null&&a.demand>window)notes.push(f('incomingWork',{t:a.demand,n:window}))
  else if(a.waiting&&!a.stopped&&a.service<=config.arrivalInterval&&!a.queuedReturns.length&&!(a.prior!==null&&a.inflow>a.prior))notes.push(w('uncertain'))
  else if(!a.waiting)notes.push(w('noLine'))
  return notes.join(' ')
}

export function stationSheet(game:Shift,index:number){
  const s=game.state,v=game.settings,extra=s?.extra??0
  const a=s?inspection(s,index,v):null
  const base=baseMinutes(index,v,extra)
  const t=a?.current,r=a?.r
  const state=a?.stopped?w('onHold'):t?w('working'):w('stationIdle')
  const fixing=t&&r&&index===2&&t.done>=reviewTime(r.approvals+r.extra)
  const status=t?'#'+pad(t.id)+' · '+(fixing&&!a?.stopped?w('correction'):state)+' · '+t.done+' / '+minutes(fixing||index!==2?t.duration:reviewTime(r!.approvals+r!.extra)):state
  const knobs=(index===3?dials:[dials[index]]).map(k=>w(k==='approvals'?'local':k)).join(' / ')
  const hint=w((['deskHint','stationHint','reviewHint','qcHint'] as const)[index])
  return `<article class="service-sheet ${index===3?'qc-sheet':''}">
    <h2>${w(stations[index])} · ${w('checkStation')}</h2>
    ${a?row('current',status):''}
    ${r&&index!==3?row('lockedRules',rules(index,r,r.extra)):''}
    ${a?row('queue',a.waiting)+(a.waiting?row('oldest',minutes(a.oldest)):'')+row('sumWait',minutes(a.totalWait))+'<hr>':''}
    ${index!==3?row('baseRule',rules(index,v,extra)):''}
    ${row('serviceNext',index===1?f('workMix',{n:base,m:processing(v.automation,1)}):f('workUnit',{t:base}))}
    ${row('extPace',minutes(config.arrivalInterval))}
    ${a&&s?`<div class="pair"><span>${f('flowNow',{a:a.since,b:s.minute})}</span><b>${f('entries',{n:a.inflow})}</b></div>
      ${a.prior===null?'':`<div class="pair"><span>${f('prevFlow',{n:windowMinutes})}</span><b>${f('entries',{n:a.prior})}</b></div>`}`:''}
    <div class="findings"><b>${w(a?'checked':'calibration')}</b> ${a?observations(a,game):w('noTrace')}</div>
    ${row('linked',knobs)}<p>${hint}</p>
    <footer>${t?button('audit','task-'+t.id):''}${button('close','close',true)}</footer>
  </article>`
}

import {word as w, type Key} from '../i18n'
import {audit, round, stations, snapshot, type State} from '../model/engine'
import './paper.css'

export const button=(key:Key,action:string=key,primary=false)=>`<button data-act="${action}" class="${primary?'primary':''}">${w(key)}</button>`
export const row=(key:Key,value:string|number)=>`<div class="pair"><span>${w(key)}</span><b>${value}</b></div>`
export const minutes=(n:number)=>n+' '+w('mins')
export const pad=(n:number)=>String(n).padStart(3,'0')
export function history(s:State,id:number){
  const changed=!!s.extra||s.vetoAt!==null
  const t=audit(s,id), r=round(t)
  const phase=w(t.phase==='working'&&t.station===2&&snapshot(s).stopped?'onHold':t.phase)
  const stage=t.phase==='working'||t.phase==='queue'?w(stations[t.station]):phase
  return `<h2>${w('audit')} № ${pad(t.id)}</h2>
    ${row('type',w(t.complex?'complex':'standard'))}${row('stage',stage)}${row('current',phase)}
    ${row('arrival',minutes(t.arrived))}${row('total',minutes(t.total))}
    <hr>${row('waiting',minutes(t.waiting))}${t.stopped?row('vetoWait',minutes(t.stopped)):''}${row('meetings',minutes(t.work[0]))}
    ${row('automation',minutes(t.work[1]))}${row('approvalTime',minutes(t.work[2]))}
    ${row('inspection',minutes(t.work[3]))}${row('returning',minutes(t.travel))}
    <hr>${row('localStamps',t.localStamps)}${changed?row('extraStamps',t.extraStamps):''}${row('reworked',t.returns)}
    ${r?row('lockedRules',r.meetings+w('tier')+' / '+r.automation+'% / '+r.approvals+(changed?' + '+r.extra:'')):''}
    <p>${w(t.defect?'issue':s.events.some(e=>e.id===id&&e.kind==='correct')?'fix':'clear')}</p>
    ${t.rounds.length?`<details><summary>${w('passLog')} × ${t.rounds.length}</summary><p>${w(changed?'passHelp':'passLocal')}</p>
    ${t.rounds.map((v,i)=>row('turn',(i+1)+' · '+minutes(v.minute)+' · '+v.meetings+w('tier')+' / '+v.automation+'% / '+v.approvals+(changed?' + '+v.extra:''))).join('')}</details>`:''}
    <footer>${button('tasks')}${button('close','close',true)}</footer>`
}
export function archiveLink(){
  return `<div class="archive"><button data-act="executiveLog" aria-describedby="log-help">${w('executiveLog')}</button><span id="log-help">${w('viewHint')}</span></div>`
}
export function log(s:State){
  return `<h2>${w('tasks')} · ${s.tasks.length}</h2><div class="log">`+
    s.tasks.slice().sort((a,b)=>Number(a.end!==undefined)-Number(b.end!==undefined)).map(t=>
      `<button data-act="task-${t.id}"><b>#${pad(t.id)}</b> ${w(t.complex?'complex':'standard')}
      <span>${t.phase==='working'||t.phase==='queue'?w(stations[t.station])+' · ':''}${w(t.phase)}</span></button>`
    ).join('')+`</div><footer>${button('close')}</footer>`
}
export function paper(content:string,seed:number) {
  return `<section><header><b>${w('game')}</b>${content.includes('class="appointment"')?'<button class="sound" id="paper-sound"></button>':''}<button data-act="lang">${w('chinese')} / ${w('english')}</button><button data-act="close" aria-label="${w('close')}">×</button></header>
    <div class="meta">${w('sim')} · ${w('seed')} ${seed}</div>${content}
    <small>${w('notice')}</small></section>`
}

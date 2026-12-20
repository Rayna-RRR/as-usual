import {recentCycles} from '../model/analysis'
import {commands,narrative,review} from './debrief'
import {word as w,format as f} from '../i18n'
import type {Shift} from '../controller/shift'
import {compare,config, stats} from '../model/engine'
import {evaluate,type Metrics} from '../model/outcome'
import {button,row,minutes} from './paper'

const pct=(r:number)=>Number((r*100).toFixed(2))+'%'
const mean=(m:Metrics)=>m.average===null?'—':m.average.toFixed(2)
const labels=['delivered','rate','avg'] as const
export const actual=(m:Metrics)=>[String(m.delivered),pct(m.rate),mean(m)]
export function goals(g:Shift){
  const t=g.targets
  return ['≥ '+t.delivered,'≤ '+pct(t.rate),'≤ '+minutes(t.average)]
}
function bestLine(g:Shift){
  const record=g.record
  if(record===undefined)return row('best',w('recordOff'))
  return record?row('best',record.count+'/3 · '+actual(record).join(' / ')):''
}
export function directive(g:Shift){
  const {delivered,rate,average}=g.targets
  const v=g.settings
  return `<article class="appointment">
    <div class="agency">${w('agency')}<i></i> № 001</div>
    <h2>${w('appointment')}</h2>
    <strong>${w('appointed')}</strong><p>${w('former')}</p>
    <b>${f('assignment',{h:config.minutes/60,n:config.minutes/config.arrivalInterval})}</b>
    <div class="orders"><b>${w('mandate')}</b>
      <ol><li>${f('deliverGoal',{n:delivered})}</li><li>${f('rateGoal',{r:pct(rate)})}</li><li>${f('avgGoal',{t:average})}</li></ol>
    </div>
    <div class="terms"><span>${w('freedom')}<br>${w('inspectionHint')}</span><b>${w('noBudget')}</b></div>
    <footer>${button('learn','calibrate',true)}${button('direct','start')}</footer>
    <div class="setup">${w('setup')}　${w('meetings')} ${v.meetings}${w('tier')} · ${w('automation')} ${v.automation}% · ${w('approvals')} ${v.approvals}</div>
    ${bestLine(g)}${button('intro')}
    </article>`
}
export function receipt(g:Shift) {
  const s=g.state!,m=stats(s)
  const {won,count,full,checks,ending}=evaluate(m,g.targets)
  const goal=goals(g),value=actual(m)
  const changed=s.minute>=config.executive.minute
  const stamps=s.tasks.reduce((n,t)=>n+t.extraStamps,0)
  const title=g.finished?w(full?won?'success':'failure':'early'):w('summary')
  return `<div class="headline">${title} · ${count}/3</div>
    ${g.finished?`<h2>${w(ending)}</h2><p>${w(`${ending}Line`)}</p>`:`<h2>${w('targets')}</h2>`}
    ${labels.map((label,i)=>`<div class="metric ${checks[i]?'good':'miss'}">${row(label,value[i]+(i===2&&m.average!==null?' '+w('mins'):'')+' / '+goal[i])}<small>${w(checks[i]?'passed':'unmet')}</small></div>`).join('')}
    ${!m.delivered?`<p>${w('noDelivery')}</p>`:''}
    ${g.finished?review(s,g.targets):'<p>'+recent(s,s.minute)+'<br>'+w('recentInfo')+'</p>'}
    <hr>${row('currentRun',minutes(s.minute))} ${changed?row('veto',s.vetoAt===null?w('unused'):w('used')+' · '+minutes(s.vetoAt)):''}
    ${g.finished?`<details><summary>${w('detailLog')}</summary>`:''}
    ${row('pending',m.pending)}${row('scrapped',m.scrapped)}
    ${row('reworked',m.cycles)}${row('bottleneck',m.bottleneck?w(m.bottleneck):'—')}${row('sumWait',minutes(m.wait))}
    ${changed?'<hr>'+row('reviewEvent',minutes(config.executive.minute))+row('extraStamps',stamps)
      +row('cost',minutes(s.downtime))+row('blocked',minutes(s.blocked)):''}${bestLine(g)}
    ${g.finished?'</details>':''}${commands(s)}
    ${g.finished?'':`<p>${w('endHint')}</p>`}
    ${full&&g.finished?'<div class="export-row">'+button('savePNG','export')+'<span role="status" class="export-status"></span></div>':''}
    <footer>${button('compare')}${button('tasks')}${g.finished?button('newShift')+button('retry','retry',true):button('settle')+button('close','close',true)}</footer>
    ${full&&g.finished?'<div class="system-status">'+w('systemStatus')+'</div>':''}`
}
function recent(s:NonNullable<Shift['state']>,until:number){
  const {count,current,delta}=recentCycles(s,until)
  const value=current===null?w('noRecent'):f('recentN',{n:count})+' '+Number(current.toFixed(2))+' '+w('mins')
  const trend=delta===null?'':` · ${w('priorFive')} ${delta<0?'↓':delta>0?'↑':'='}${Number(Math.abs(delta).toFixed(2))}`
  return `<span class="recent ${delta!==null&&delta<0?'improving':''}" title="${w('recentInfo')}">${value}${trend}</span>`
}
export function updateProgress(g:Shift,rack:HTMLElement,frozen?:Metrics){
  const s=g.state
  if(!s){
    rack.innerHTML=labels.map((key,i)=>`<span>${w(key)} ${goals(g)[i]}</span>`).join('')
    return
  }
  const m=frozen??stats(s), checks=evaluate(m,g.targets).checks
  const value=actual(m), goal=goals(g)
  rack.innerHTML=labels.map((key,i)=>`<span class="${checks[i]?'lit':''}">${checks[i]?'✓':'○'} ${w(key)} ${value[i]} / ${goal[i]}</span>`).join('')+recent(s,m.minute)
}

export function comparison(g:Shift) {
  const s=g.state!,m=stats(s),paths=compare(s)
  if(s.minute<config.executive.minute)return `<h2>${w('compare')}</h2><p>${w('beforeCheck')}</p>
    ${row('delivered',m.delivered)}${row('rate',pct(m.rate))}${row('avg',mean(m))}
    <footer>${button('report')}${button('close')}</footer>`
  const a=paths[0]
  const delta=(n:number)=> (n>0?'+':'')+Number(n.toFixed(2))
  return `<div class="headline">${w('simulated')} · ${w(s.minute===config.minutes?'fullShift':g.finished?'early':'summary')}</div><h2>${w('compare')}</h2>
    <div class="review-note">${narrative(s,paths)}</div>
    <p>${w('compareHint').replace('{t}',String(s.minute)).replace('{v}',String(s.vetoAt??config.executive.minute))}</p>
    ${paths.map((v,i)=>`<div class="path"><b>${w((['planA','planB','planC'] as const)[i])}</b>
      ${row('delivered',v.delivered+' · '+w('pending')+' '+v.pending+' · '+w('scrapped')+' '+v.scrapped)}
      ${row('rate',pct(v.rate)+' · '+w('avg')+' '+mean(v)+(v.average===null?'':' '+w('mins')))}</div>`).join('')}
    <hr><b>${w('vsZero')}</b>${row('difference',delta(m.delivered-a.delivered))}${row('deltaRate',delta((m.rate-a.rate)*100)+' '+w('pp'))}
    ${row('deltaCycle',m.average!==null&&a.average!==null?delta(m.average-a.average)+' '+w('mins'):'—')}
    <p>${w('rateInfo')} ${w('ticketNote')}</p><footer>${button('report')}${button('close')}</footer>`
}

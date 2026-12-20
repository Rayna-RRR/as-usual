import {word as w,format as f} from '../i18n'
import {config,snapshot,type State} from '../model/engine'
import {interception,reviewTime} from '../model/service'
import {button,minutes,row} from './paper'
import './objection.css'

const price=()=>f('vetoDesc',{n:config.vetoMinutes,s:config.vetoMinutes*config.seconds/config.minutes})
export function confirmation(paused:boolean){
  return `<h2>${w('objectNow')} · ${w('veto')} × 1</h2><p class="scarlet">${price()}</p>
  <p>${w('vetoMore')}</p><p>${w('vetoConfirm')}</p><b>${w(paused?'holdVeto':'continueVeto')}</b>
  <footer>${button('cancel','close')}${button('vetoNow','vetoNow',true)}</footer>`
}

export function decision(local:number){
  const after=local+config.executive.extraApprovals
  const rate=(n:number)=>Number((interception(n)*100).toFixed(2))+'%'
  const change=(fn:(n:number)=>string|number)=>fn(local)+' → '+fn(after)
  return `<header><b>${w('agency')}</b><button id="decisionLang">${w('chinese')} / ${w('english')}</button></header>
    <h2 id="decisionTitle">${w('management')}</h2>
    <strong>${f('hold',{t:config.executive.minute})}</strong>
    <p>${w('instant')}</p>
    <div class="ruling"><small>${w('decisionTime')}</small>
      ${row('baseLayers',change(Number)+'　·　'+f('localReview',{n:local}))}
      ${row('reviewEach',change(reviewTime)+' '+w('mins'))}
      ${row('catchRate',change(rate))}
    </div>
    <div class="amend"><span>${w('executiveOnly')}</span>
      <button id="decLess" aria-label="${w('local')} −" ${local===0?'disabled':''}>−</button>
      <b>${local}</b><button id="decMore" aria-label="${w('local')} +" ${local===config.limits.approvals[1]?'disabled':''}>+</button>
    </div>
    <div class="paths"><div><p>${f('keepDesc',{n:config.service.stamp})}</p>${button('obey','proceed',true)}</div>
    <div><p>${price()}</p><button id="veto"><i></i>${w('objectNow')}</button></div></div>
    <p>${w('vetoMore')}</p><aside>${w('defer')}</aside>`
}
export function objection(s:State|undefined,queued:boolean){
  if(!s||s.awaiting||(!s.extra&&s.vetoAt==null))return ''
  const live=snapshot(s)
  const closing=s.minute===config.minutes-1
  const vetoed=s.vetoAt!=null
  const text=closing&&!vetoed?w('deadline'):queued?w('pendingVeto'):vetoed?
    (live.stopped?w('down')+' · '+minutes(live.stopped):w('backOn')):f('vetoCost',{n:config.vetoMinutes})
  const waiting=live.stopped?' · '+w('queue')+' '+live.queues[2].length:''
  const label=vetoed||queued?w('used'):w('veto')
  const headline=vetoed?(live.legacy?w('legacy'):w('objection')):w('accepted')
  return `<div id="objection"><strong>${headline}</strong>
    <button id="veto" ${closing||queued||vetoed?'disabled':''}><i></i>${label}</button>
    <span>${text}${waiting}</span></div>`
}

export function permissions(s:State,finished:boolean,queued:boolean){
  const action=queued||s.vetoAt!==null?w('processed'):finished?w('complete'):
    s.minute===config.minutes-1?w('deadline'):button('fileObjection','veto',true)
  return `<article class="jurisdiction">
    <div class="agency"><i></i>${w('authority')}</div>
    <h2 id="authority-title">${w('jurisdiction')}</h2>
    ${row('serialID',w('unitCode'))}${row('dept',w('hq'))}${row('localRight',w('noneRight'))}
    <p>${w('noRight')}<strong>${w('denied')}</strong></p>
    <footer>${button('openLog','executiveLog')}${action}</footer>
  </article>`
}

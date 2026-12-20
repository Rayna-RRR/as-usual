import {config,stations,type Dial,type State} from '../model/engine'
import {coordination,interception,omission,processing,processingRisk,reviewTime} from '../model/service'
import {applied} from '../model/analysis'
import {pad} from './paper'
import {conditions} from '../model/signals'
import type {Shift} from '../controller/shift'
import {format as f,word as w} from '../i18n'

type Hint={key:Dial,from:number}
const pct=(p:number)=>Number((p*100).toFixed(2))+'%'
const dialIds=['meetings','automation','approval']
function explain(h:Hint,g:Shift){
  const {key,from}=h,to=g.settings[key],extra=g.state?.extra??0
  const change=(fn:(v:number)=>string|number,suffix='')=>
    (from===to?'':fn(from)+' → ')+fn(to)+suffix
  const title=w(key)+' '+change(n=>n+(key==='automation'?'%':key==='meetings'?w('tier'):''))
  const per=(fn:(n:number)=>number)=>change(fn,' '+w('mins'))
  const risk=(fn:(n:number)=>number)=>change(n=>pct(fn(n)))
  const [tip,time,chance]=key==='meetings'?
    [w('meetTip'),w('coordEach')+' '+per(coordination),w('omitRisk')+' '+risk(v=>omission(v,1))]:
    key==='automation'?
    [w('autoTip'),w('autoEach')+' '+per(v=>processing(v,1)),w('autoRisk')+' '+risk(v=>processingRisk(v,1))]:
    [f('approvalTip',{n:config.service.stamp}),w('reviewEach')+' '+per(v=>reviewTime(v+extra)),w('catchRate')+' '+risk(v=>interception(v+extra))]
  const numbers=`<b>${time}　·　${chance}</b>`
  return {title,tip,numbers,info:numbers+' '+(extra&&key==='approvals'?w('extra')+' +1　':'')+w('effective')}
}

export function guidance(host:HTMLElement,game:Shift){
  const rig=host.querySelector<HTMLElement>('.rig')!
  const strip=document.createElement('div')
  strip.id='bulletin'
  strip.setAttribute('role','status')
  host.append(strip)
  const bays=[245,541,805,1108].map((x,i)=>{
    const el=document.createElement('div')
    el.className='bay'
    el.style.left=x+'px'
    el.style.width=[286,254,293,247][i]+'px'
    rig.append(el)
    return el
  })
  let hint:Hint|undefined,expiry=0,inspecting=-1
  function inspect(i:number){
    if(i===inspecting)return
    inspecting=i
    if(i>=0)hint=undefined
    render()
  }
  // Announce an episode once. Bay lights always reflect the current queue.
  let episode='',tracked:State|undefined
  const cooldown=new Map<string,number>()
  function announce(s:State,key:string){
    if(s!==tracked){tracked=s;cooldown.clear();episode=''}
    if(!key){episode='';return false}
    if(episode===key)return true
    if(s.minute<(cooldown.get(key)??0)){episode='';return false}
    cooldown.set(key,s.minute+20)
    episode=key
    return true
  }
  function show(key:Dial,from=game.settings[key]){
    if(game.finished||game.state?.awaiting)return
    hint={key,from}
    expiry=performance.now()+5500
    render()
  }
  const inputs=host.querySelectorAll<HTMLElement>('.dial, [data-dial]')
  for(const el of inputs){
    const name=el.dataset.dial||el.id
    const key=(name==='approval'?'approvals':name) as Dial
    el.setAttribute('aria-describedby','bulletin')
    for(const event of ['focus','pointerenter','pointerdown']){
      el.addEventListener(event,()=>{
        if(hint?.key!==key)show(key)
      })
    }
  }
  function expire(now:number){
    if(hint&&now>=expiry){hint=undefined; render()}
  }
  function clear(){hint=undefined}
  function message(level:string,title:string,line:string,detail=''){
    const markup=`<strong>${title}</strong><div>${line}${detail?`<small>${detail}</small>`:''}</div>`
    strip.dataset.level=level
    if(strip.innerHTML!==markup)strip.innerHTML=markup
  }
  function render(){
    const s=game.state
    const hidden=host.dataset.mode!=='preview'||game.finished||!!s?.awaiting
    strip.hidden=hidden
    const data=s&&!hidden?conditions(s):null
    const used=s&&!hidden?applied(s):undefined
    const activeUse=used&&used.changed.filter(k=>game.settings[k]===used.r[k])
    const returning=s&&(s.queues[0].some(t=>t.rounds.length)||s.returning.length||s.slots[0]?.returns)
    const chain=!!s&&!hidden&&!!(returning||(inspecting===0||inspecting===3)&&s.events.some(e=>e.kind==='returning'&&s.minute-e.minute<30))
    rig.classList.toggle('returns',!!data?.quality||chain)
    bays.forEach((el,i)=>{
      const q=data?.queues[i], stopped=i===2&&data?.stopped
      const linked=inspecting===i||inspecting===3&&i<3
      const active=!hidden&&(inspecting>=0?linked:hint?.key===stations[i]||activeUse?.some(k=>k===stations[i]))
      if(used&&activeUse?.some(k=>k===stations[i]))el.dataset.lock=f('activationTag',{id:pad(used.id)})
      else delete el.dataset.lock
      el.classList.toggle('examined',!hidden&&inspecting===i)
      el.classList.toggle('involved',!!active)
      el.classList.toggle('recirculating',i===0&&chain)
      el.dataset.signal=stopped?'offline':q?.level===2?'heavy':q?.level?'light':i===3&&data?.quality?'quality':active?'dial':''
      const marker=stopped?w('alarmStop'):q?.level===2?w('jamHigh'):i===3&&data?.quality?f('qualityN',{n:data.returns}):''
      if(el.textContent!==marker)el.textContent=marker
      const input=i<3?document.getElementById(dialIds[i]):null
      if(input)input.classList.toggle('selected-dial',!!active)
    })
    if(hidden)return
    if(inspecting>=0)return message('normal',w('checkStation'),s?f('inspectCue',{station:w(stations[inspecting]),n:s.queues[inspecting].length}):w('noTrace'))
    if(used&&activeUse?.length&&(!hint||activeUse.includes(hint.key))&&!data?.stopped){
      const values=activeUse.map(k=>k==='approvals'?
        w('local')+' '+used.r.approvals+(used.r.extra?' · '+w('accepted'):''):
        w(k)+' '+used.r[k]+(k==='automation'?'%':w('tier'))).join(' / ')
      const detail=hint?explain(hint,game).numbers:w('tipRunning')
      return message('normal',w('inUse'),f('lockedAt',{t:used.r.minute,id:pad(used.id),values}),detail)
    }
    if(hint){
      const {title,tip,info}=explain(hint,game)
      return message('help',title,tip,info)
    }
    if(!s||!data)return message('help',w('calibration'),w(innerWidth/innerHeight<=.8?'guideTouch':'guide'),w('practice'))
    operational(s,data)
  }
  function operational(s:State,{stopped,peak,quality,returns}:ReturnType<typeof conditions>){
    if(stopped)return message('stop',w('down'),w('reviewing'),f('stopDetail',{t:stopped,n:s.queues[2].length,p:Number(!!s.slots[2])}))
    if(s.vetoAt!==null&&s.minute-s.until<12)return message('normal',w('backOn'),w('resumeNote'))
    const queue=f('jamText',{station:w(stations[peak.index]),n:peak.count,t:peak.age})
    const key=quality?'quality':peak.level?peak.index+'-'+peak.level:''
    if(!announce(s,key))return message('normal',w(key?'controls':'liveReady'),w('tipRunning'),w('tipShare'))
    if(quality)return message('high',w('qualityWarn'),f('qualityText',{n:returns}),peak.level?queue:w('tipShare'))
    if(peak.level)return message(peak.level===2?'high':'low',w(peak.level===2?'jamHigh':'jamLow'),queue,
      peak.index===0&&peak.level===2&&s.settings.meetings>=3?w('memo'):w('tipRunning'))

  }
  return {show,clear,expire,render,inspect}
}

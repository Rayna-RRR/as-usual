import {download} from './view/export'
import {MachineSound} from './audio/machine'
import {soundSwitch} from './audio/switch'
import './view/polish.css'
import {opening, firstVisit} from './view/opening'
import {stationSheet} from './view/inspection'
import './view/diagnostics.css'
import {guidance} from './view/guidance'
import './view/authority.css'
import {confirmation,permissions,objection,decision as ruling} from './view/objection'
import { comparison,directive,receipt,updateProgress } from './view/goals'
import './style.css'
import './view/experience.css'
import { cues, closed, installed, installation, withdrawal, withdrawMs } from './controller/timeline'
import { Session, type Mode } from './controller/session'
import { Shift, minuteMs } from './controller/shift'
import { config, round, type Dial } from './model/engine'
import { translate, word, type Language } from './i18n'
import { a2 } from './view/a2'
import { backdrop, executive } from './view/executive'
import { paper, archiveLink, history, log, minutes } from './view/paper'

const app = document.querySelector<HTMLElement>('#app')!
app.innerHTML = backdrop+'<div id="guard"></div><div id="connection" hidden role="status" data-word="connection"></div><dialog id="ruling" aria-labelledby="decisionTitle"></dialog><dialog id="paper"></dialog>'
const get = (id:string)=>document.getElementById(id)!
const machine=get('machine')
const slip=get('paper') as HTMLDialogElement
const notice=get('ruling') as HTMLDialogElement
const session=new Session()
const game=new Shift()
const storage=()=>localStorage
game.syncRecord(storage)
const skin=a2()
let language:Language='zh'
const url=new URL(location.href)
const accessKey='bureaucracy:executiveLog:v1'
let unlocked=false
try{unlocked=localStorage.getItem(accessKey)==='1'}catch{/* memory only */}
try{if(sessionStorage.getItem('language')==='en')language='en'}catch{/* default language */}
if(url.searchParams.get('lang')==='en'||url.searchParams.get('lang')==='zh')language=url.searchParams.get('lang') as Language
let focus:HTMLElement|null=null
let previous:Mode|undefined
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
session.reduced=reduce.matches
const listeners=new AbortController()
const {signal}=listeners
const sound=new MachineSound()
const paintSound=soundSwitch(app,sound,signal)
app.querySelector('.compact')!.insertAdjacentHTML('beforeend','<button hidden id="mobile-unit" data-word="unitCode"></button>')
let last=performance.now()
let animation=0
let page=''
let realFilm=false
let directPreview=false
let withdraw=-1
let vetoSource=''
let lastGuard=''
let pointer:MouseEvent|undefined
document.addEventListener('pointerdown',e=>{pointer=e},{signal})
document.addEventListener('keydown',()=>{pointer=undefined},{signal})

function display(action:string) {
  const s=game.state
  if(action==='veto'&&page!=='veto')vetoSource=page
  if(action==='permissions')slip.setAttribute('aria-labelledby','authority-title')
  else slip.removeAttribute('aria-labelledby')
  if(page!==action){
    sound.clear()
    if(action==='veto')sound.hit('open')
    else if(action==='report'||action==='directive'&&!intro.active){
      sound.hit('print')
      if(!reduce.matches)get('feed-slip').animate([{translate:'0 -9px'},{translate:'0 4px'},{translate:'0 0'}],{duration:410,easing:'steps(9)'})
    }
  }
  page=action
  if(action.startsWith('station-')){
    const i=Number(action.slice(-1))
    slip.dataset.side=i<2?'right':'left'
    slip.innerHTML=paper(stationSheet(game,i),game.seed)
    if(!slip.open)slip.showModal()
    guide.inspect(i)
    slip.scrollTop=0
    return
  }
  delete slip.dataset.side
  guide.inspect(-1)
  if(!s||action==='veto'){
    slip.innerHTML=paper(action==='veto'?confirmation(game.paused&&!s?.awaiting):directive(game)+(unlocked?archiveLink():''),game.seed)
    paintSound()
    if(!slip.open)slip.showModal()
    slip.scrollTop=0
    return
  }
  let content=''
  if(action==='permissions')content=permissions(s,game.finished,game.vetoQueued)
  if(action==='compare')content=comparison(game)
  if(action==='tasks')content=log(s)+(unlocked?archiveLink():'')
  if(action.startsWith('task-'))content=history(s,Number(action.slice(5)))
  if(action==='report')content=receipt(game)+(unlocked?archiveLink():'')
  slip.innerHTML=paper(content,game.seed)
  if(!slip.open)slip.showModal()
  slip.scrollTop=0
}
function dismiss(){
  if(page==='veto'&&vetoSource==='permissions'){
    sound.hit('close')
    display('permissions')
    slip.querySelector<HTMLButtonElement>('[data-act=veto]')?.focus()
  }else close()
}
function close(){
  if(page==='veto')sound.hit('close')
  page=''
  slip.close()
  delete slip.dataset.side
  guide.inspect(-1)
  last=performance.now()
}
function adjust(key:Dial,value:number){
  if(session.mode!=='preview')return
  const old=game.settings[key]
  game.adjust(key,value)
  if(game.settings[key]!==old)sound.hit(key)
  else if(value!==old&&!reduce.matches){
    get('head-'+(['meetings','automation','approvals'].indexOf(key))).animate([{translate:'0 0'},{translate:'0 2px'},{translate:'0 0'}],{duration:130})
  }
  session.adjust(game.settings.approvals)
  guide.show(key,old)
  draw(true)
}
function beginIntervention(formal=true){
  if(session.mode==='film')return
  if(page)close()
  sound.clear()
  focus=document.activeElement as HTMLElement
  realFilm=formal
  desk.origin(pointer)
  guide.clear()
  session.begin()
  last=performance.now()
  draw(true)
}
function restore(){
  if(session.mode!=='film')return
  sound.clear()
  const formal=realFilm
  realFilm=false
  session.restore()
  draw(true)
  if(formal&&notice.open&&!unlocked){
    unlocked=true
    try{localStorage.setItem(accessKey,'1')}catch{/* current session only */}
  }
  if(directPreview){
    directPreview=false
    display('directive')
  }else if(!formal)focus?.focus({preventScroll:true})
  focus=null
  last=performance.now()
}
function localize(){
  translate(app,language)
  paintSound()
  skin.localize()
  desk.localize()
  draw(true)
  if(page){
    const selected=(document.activeElement as HTMLElement)?.dataset.act
    const offset=slip.scrollTop
    const expanded=Array.from(slip.querySelectorAll('details'),d=>d.open)
    display(page)
    slip.querySelectorAll('details').forEach((d,i)=>d.open=expanded[i])
    if(selected)slip.querySelector<HTMLButtonElement>(`[data-act="${selected}"]`)?.focus({preventScroll:true})
    slip.scrollTop=offset
  }
}
function changeLanguage(){
  language=language==='zh'?'en':'zh'
  try{sessionStorage.setItem('language',language)}catch{/* private browsing */}
  localize()
}
function start(){
  if(session.mode!=='preview')return
  close()
  guide.clear()
  if(!game.finished&&!game.state?.awaiting){
    sound.clear()
    sound.hit(game.state&&!game.paused?'stop':'start')
  }
  if(!game.state)game.start()
  else if(game.state.awaiting)game.resolve()
  else if(!game.finished)game.paused=!game.paused
  else display('report')
  draw(true)
}
function openTasks(){
  if(game.state&&!game.state.awaiting&&session.mode==='preview')display('tasks')
}
skin.mount(machine,{adjust,openTasks,changeLanguage,selectTask:id=>{if(!game.state?.awaiting)display('task-'+id)}})
const guide=guidance(app,game)
const desk=executive()
function updateDecision(show:boolean){
  if(!show){if(notice.open){notice.close();notice.replaceChildren();guide.clear()}return}
  const focusId=notice.contains(document.activeElement)?document.activeElement?.id:''
  const scroll=notice.scrollTop
  notice.innerHTML=ruling(game.settings.approvals)
  if(!notice.open)notice.showModal()
  else if(focusId){
    const button=document.getElementById(focusId) as HTMLButtonElement|null
    if(button?.disabled)get(focusId==='decMore'?'decLess':'decMore').focus()
    else button?.focus({preventScroll:true})
  }
  notice.scrollTop=scroll
}
notice.addEventListener('cancel',e=>e.preventDefault())
notice.addEventListener('click',e=>{
  const b=(e.target as Element).closest('button')
  if(!b)return
  if(b.id==='decisionLang')changeLanguage()
  if(b.id==='decLess'||b.id==='decMore')adjust('approvals',game.settings.approvals+(b.id==='decMore'?1:-1))
  if(b.id==='veto')display('veto')
  if(b.dataset.act==='proceed')start()
})
// Guard clicks work with mouse, touch and keyboard. Redrawing a guard must stay silent.
for(const type of ['pointerover','focusin','pointerout','focusout']){
  app.addEventListener(type,e=>{
    const b=(e.target as Element).closest<HTMLButtonElement>('#veto:enabled')
    if(!b||b.contains((e as FocusEvent).relatedTarget as Node|null))return
    sound.hit(type==='pointerover'||type==='focusin'?'open':'close',.16)
  },{signal})
}
const intro=opening(app,slip,()=>display('directive'))
function replay(){
  sound.clear()
  close()
  intro.begin(reduce.matches,sound.needsGesture)
}
// The first frame is the document itself. Start its clock only after the
// trusted gesture has reached the sound switch's capture listener.
for(const id of ['intro-play','intro-quiet'])get(id).onclick=()=>{
  if(!intro.waiting)return
  last=performance.now()
  intro.play(id==='intro-quiet')
}
function endIntro(){
  sound.clear()
  intro.done()
  draw(true)
}
get('intro-skip').onclick=endIntro
get('intro-lang').onclick=()=>{changeLanguage();intro.frame(0)}

const rack=document.createElement('button')
rack.id='progress'
rack.onclick=()=>display('report')
machine.querySelector('.rig')!.append(rack)
function draw(force=false){
  const {mode,local,reduced,filmTime}=session
  const changed=previous!==mode
  const s=game.state
  const playing=s && (mode==='preview'||realFilm)
  const decision=!!s?.awaiting&&!realFilm
  const film=mode==='film'
  get('connection').hidden=!film||filmTime<cues.connect||filmTime>=cues.shrink
  const mount=film?installation(filmTime,reduced):undefined
  if(changed||force){
    app.dataset.mode=machine.dataset.mode=mode
    machine.inert=mode==='film'||intro.active
    for(const d of machine.querySelectorAll<HTMLButtonElement>('.dial')) d.disabled=game.finished
    previous=mode
    if(changed&&mode==='film')get('skip').focus({preventScroll:true})
  }
  if(changed||force||mode==='film')desk.frame(mode==='film'?filmTime:-1,reduced)
  if(mount){
    const base=realFilm&&game.before?game.before:{...session.frame(),settings:game.settings}
    skin.render({...base,mount},0)
  }else if(s){
    const frame=game.frame(reduced)
    if(game.finished&&s.vetoAt!==null&&!frame.extra)withdraw=withdrawMs
    if(!frame.extra&&s.vetoAt!==null&&withdraw<0){
      withdraw=session.reduced?withdrawMs:0
      sound.hit('unlock')
    }
    const t=frame.live.slots[2]
    const first=!!t&&!frame.live.stopped&&!!round(t).extra&&
      Math.floor(t.done/config.service.stamp)===round(t).approvals&&!s.tasks.some(task=>task.extraStamps)
    skin.render({...frame,first,mount:frame.extra?installed:withdraw<0?closed:withdrawal(withdraw)},reduced?0:game.tickMs/minuteMs)
    get('unit').hidden=get('mobile-unit').hidden=decision||!frame.extra
  }else if(changed||force||!reduced)skin.render({...session.frame(),mount:closed,settings:game.settings},0)
  if(film||!s)get('unit').hidden=get('mobile-unit').hidden=true
  if(film){
    const text=mount?.badge?word('localCount').replace('{n}',String(local)):
      realFilm?word('remaining')+' · '+minutes(config.minutes-s!.minute):word('logMode')
    if(get('status').textContent!==text)get('status').textContent=text
  }
  if(changed||force){
    updateProgress(game,rack,realFilm?game.before?.live:undefined)
    const showGoals=!!playing||(!s&&mode==='preview')
    get('mobile-progress').hidden=rack.hidden=!showGoals
    if(showGoals)get('mobile-progress').innerHTML=rack.innerHTML
    rack.title=word(s?'report':'appointment')
    rack.disabled=decision
    const guard=film||game.finished?'':objection(s,game.vetoQueued)
    if(guard!==lastGuard){
      const refocus=document.activeElement?.id==='veto'
      get('guard').innerHTML=lastGuard=guard
      if(refocus)document.getElementById('veto')?.focus()
    }
    updateDecision(decision)
    guide.render()
    for(const id of ['unit','mobile-unit'])get(id).setAttribute('aria-label',word('unitHint'))
    get('exit').hidden=realFilm
    get('report').title=word(s?'report':'appointment')
    get('report').setAttribute('aria-label',get('report').title)
    get('mobile-start').textContent=word(playing?(game.paused?'resume':game.finished?'resultBtn':'stop'):'start')
    get('mobile-print').textContent=word(s?'report':'appointment')
    for(const name of ['meetings','automation'] as const){
      get('mobile-'+name).textContent=word(name)+' '+game.settings[name]+(name==='meetings'?word('tier'):'%')
    }
    for(const b of app.querySelectorAll<HTMLButtonElement>('.compact [data-dial]'))b.disabled=game.finished
    get('mobile-tasks').toggleAttribute('disabled',decision)
    get('mobile-print').toggleAttribute('disabled',decision)
    get('report').toggleAttribute('disabled',decision)
    get('task-book').toggleAttribute('disabled',decision)
    get('mobile-progress').toggleAttribute('disabled',decision)
    const status=decision?word('localCount').replace('{n}',String(local)):playing?
      (game.finished?word('complete'):(game.paused?word('paused'):word('remaining'))+' · '+minutes(config.minutes-s.minute)):word('routine')
    const label=playing?(game.paused?'resume':game.finished?'resultBtn':'stop'):'start'
    if(!film)get('status').textContent=get('hint').textContent=(playing&&!decision?word('sim')+' · ':'')+status
    get('start').textContent=word(label)
    get('start').setAttribute('aria-label',word(label))
    get('start').title=word(label)
    get('skip').textContent=word(realFilm?'skipReal':'skip')
    get('stop').toggleAttribute('disabled',!playing||game.finished)
    get('task-book').hidden=get('mobile-tasks').hidden=!playing
    get('mobile-tasks').textContent=word('tasks')
    machine.classList.toggle('braked',!!s&&game.paused&&!s.awaiting&&mode==='preview')
    get('number').textContent=word('approvals')+' '+local
    for(const b of app.querySelectorAll<HTMLButtonElement>('.compact [data-dial]'))
      b.setAttribute('aria-label',word(b.dataset.dial as Dial)+b.textContent)

  }
}
function step(now:number){
  const dt=Math.max(0,now-last)
  last=now
  if(!document.hidden&&!page)guide.expire(now)
  if(!document.hidden&&intro.active){
    if(!intro.waiting)intro.frame(dt)
    if(intro.time>=2200||!intro.active) {
      desk.frame(-1,session.reduced)
      if(intro.active){
        session.tick(Math.min(dt,intro.time-2200))
        draw()
        intro.powerUp()
      }else draw(true)
    }
  }else if(!document.hidden&&!page){
    if(session.mode==='preview'&&game.state){
      if(!game.paused&&!game.finished){
        if(withdraw>=0&&withdraw<withdrawMs){
          const before=withdraw
          withdraw=session.reduced?withdrawMs:Math.min(withdrawMs,withdraw+dt)
          if(before<240&&withdraw>=240&&withdraw<600)sound.hit('lift')
          if(withdraw===withdrawMs)sound.hit('latch')
        }
        const prev=game.state.minute
        game.tick(dt)
        if(game.state.awaiting)beginIntervention()
        draw(prev!==game.state.minute)
        if(game.finished){
          game.syncRecord(storage)
          display('report')
        }
      }
    }else{
      session.tick(dt)
      if(session.mode==='film'&&session.filmTime>=cues.end)restore()
      else draw()
    }
  }
  if(!intro.waiting&&!intro.silent)sound.frame(game,session,intro.time,page)
  animation=requestAnimationFrame(step)
}
document.addEventListener('visibilitychange',()=>{last=performance.now()},{signal})
window.addEventListener('resize',()=>{
  draw(true)
  if(intro.active)intro.frame(0)
},{signal})
reduce.addEventListener('change',()=>{session.reduced=reduce.matches;if(intro.active&&reduce.matches)endIntro();draw(true)},{signal})
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return
  e.preventDefault()
  if(intro.active)endIntro()
  else if(page)dismiss()
  else if(session.mode!=='preview')restore()
  else if(withdraw>=0&&withdraw<withdrawMs){withdraw=withdrawMs;draw(true)}
  else if(game.state&&!game.finished&&!game.state.awaiting)start()
},{signal})
slip.addEventListener('cancel',e=>{e.preventDefault();dismiss()})
slip.addEventListener('click',e=>{
  const action=(e.target as Element).closest('button')?.dataset.act
  if(!action)return
  if(intro.active)endIntro()
  if(action==='export'){
    const button=slip.querySelector<HTMLButtonElement>('[data-act=export]')!
    button.disabled=true
    sound.hit('print')
    void download(game).catch(()=>{
      const error=slip.querySelector('.export-status')
      if(error)error.textContent=word('exportFail')
    }).finally(()=>{button.disabled=false})
    return
  }
  if(action==='intro')return replay()
  if(action==='executiveLog'){
    if(unlocked&&!game.state?.awaiting)beginIntervention(false)
    return
  }
  if(action==='calibrate'||action==='close'){
    dismiss()
    if(!game.state&&session.mode==='preview')guide.clear()
    guide.render()
  }
  else if(action==='lang')changeLanguage()
  else if(action==='start')start()
  else if(action==='vetoNow'){
    close()
    const hold=game.paused&&!game.state?.awaiting
    game.resolve(true)
    if(hold)game.paused=true
    guide.clear()
    draw(true)
  }
  else if(action==='settle'){
    game.finished=true
    game.paused=false
    draw(true)
    display('report')
  }else if(action==='newShift'||action==='retry'){
    guide.clear()
    withdraw=-1
    game.reset(action==='newShift')
    game.syncRecord(storage)
    draw(true)
    display('directive')
  }
  else display(action)
})
get('start').addEventListener('click',start)
get('stop').addEventListener('click',start)
get('report').addEventListener('click',()=>display('report'))
function inspect(index:number){
  if(!game.state?.awaiting&&session.mode==='preview'&&!page)display('station-'+index)
}
for(const b of app.querySelectorAll<HTMLElement>('[data-station]')){
  const index=Number(b.dataset.station)
  b.onclick=()=>inspect(index)
  b.onfocus=()=>{if(!page)guide.inspect(index)}
  b.onblur=()=>{if(!page)guide.inspect(-1)}
}
const rig=machine.querySelector<HTMLElement>('.rig')!
rig.addEventListener('click',e=>{
  if((e.target as Element).closest('button,[data-task]'))return
  const rect=rig.getBoundingClientRect()
  const x=1600*(e.clientX-rect.left)/rect.width,y=900*(e.clientY-rect.top)/rect.height
  if(x>=245&&x<=1355&&y>=269&&y<=618)inspect(x<536?0:x<800?1:x<1103?2:3)
})
get('lang').addEventListener('click',changeLanguage)
get('exit').addEventListener('click',restore)
get('skip').addEventListener('click',restore)
for(const id of ['unit','mobile-unit'])get(id).onclick=()=>{
  if(game.state&&!game.state.awaiting&&session.mode==='preview'&&!page&&!get(id).hidden)display('permissions')
}
get('guard').addEventListener('click',e=>{
  const b=(e.target as Element).closest('button')
  if(b?.id==='veto')display('veto')

})
get('mobile-progress').onclick=()=>{if(!game.state?.awaiting)display('report')}
get('mobile-start').onclick=start
get('mobile-print').onclick=()=>display('report')
for(const b of app.querySelectorAll<HTMLButtonElement>('.compact [data-dial]')){
  const key=b.dataset.dial as Dial
  b.onclick=()=>adjust(key,game.settings[key]+Number(b.value)*config.limits[key][2])
}
get('mobile-lang').addEventListener('click',changeLanguage)
get('mobile-tasks').addEventListener('click',openTasks)

// A single static dither tile keeps the enamel and printed desktop slightly grainy.
const tile = document.createElement('canvas')
tile.width = tile.height = 160
const ctx = tile.getContext('2d')!
const grain = ctx.createImageData(tile.width, tile.height)
let noise = 137
for (let p = 0; p < grain.data.length; p += 4) {
  noise = Math.imul(1664525, noise) + 1013904223 | 0
  grain.data.fill(noise >>> 24, p, p + 3)
  grain.data[p + 3] = 255
}
ctx.putImageData(grain, 0, 0)
app.style.setProperty('--grain', `url("${tile.toDataURL()}")`)
localize()
if(url.searchParams.get('preview')==='executive'){
  directPreview=true
  url.searchParams.delete('preview','executive')
  window.history.replaceState(window.history.state,'',url)
  beginIntervention(false)
}else if(firstVisit())replay()
animation = requestAnimationFrame(step)
if (import.meta.hot) import.meta.hot.dispose(() => {
  cancelAnimationFrame(animation)
  listeners.abort()
  skin.dispose()
})

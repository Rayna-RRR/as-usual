import {config,type Dial} from '../../model/engine'
import type {Controls} from '../skin'

const feel={
  meetings:{pitch:21,notch:.62,k:34,drop:2.5},
  automation:{pitch:17,notch:.34,k:46,drop:1.8},
  approvals:{pitch:20,notch:.84,k:28,drop:3.6}
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
export function wireDial(key:Dial,dial:HTMLElement,index:number,controls:Controls,signal:AbortSignal){
  const [,max,step]=config.limits[key],last=max/step
  const {pitch,notch,k,drop}=feel[key]
  const needle=document.getElementById('needle-'+index)!
  const head=document.getElementById('head-'+index)!
  dial.classList.add('dial')
  for(const [attr,value] of Object.entries({role:'slider','aria-valuemin':'0','aria-valuemax':String(max)}))dial.setAttribute(attr,value)

  let drag:{id:number,x:number,y:number,moved:boolean,raw:number}|undefined
  let tick=-1,position=0,velocity=0,frame=0,stamp=0,ignoreClick=false
  const bound=(n:number)=>Math.max(0,Math.min(last,n))
  const paint=(n:number)=>needle.setAttribute('transform','rotate('+(260*n/last-130)+')')
  function settle(now:number){
    frame=0
    // Closed-form underdamped step. Position is in detents, time in seconds.
    const t=Math.max(0,(now-stamp)/1000),x=position-tick
    stamp=now
    const decay=Math.exp(-k*t),freq=k*1.08,c=Math.cos(freq*t),s=Math.sin(freq*t)
    const b=(velocity+k*x)/freq
    position=tick+decay*(x*c+b*s)
    velocity=decay*freq*(b*c-x*s)-k*(position-tick)
    if(reduced.matches||Math.abs(position-tick)+Math.abs(velocity)/k<.002){
      velocity=0;position=tick
    }else frame=requestAnimationFrame(settle)
    paint(position)
  }
  function spring(){
    cancelAnimationFrame(frame)
    stamp=performance.now()
    if(reduced.matches)settle(stamp)
    else frame=requestAnimationFrame(settle)
  }
  function sync(n:number){
    dial.setAttribute('aria-valuenow',String(n))
    const next=n/step
    if(tick===next)return
    const first=tick<0
    tick=next
    if(first){position=tick;paint(tick)}
    else if(!drag)spring()
  }
  function limit(dir:number){
    if(reduced.matches)return
    head.getAnimations().forEach(a=>a.cancel())
    head.animate([{translate:'0 0'},{translate:dir*1.6+'px 1px'},{translate:'0 0'}],{duration:125})
  }
  function set(next:number){
    if(bound(next)===tick){if(next!==tick)limit(Math.sign(next-tick));return}
    controls.adjust(key,bound(next)*step)
  }
  function release(e?:PointerEvent){
    if(!drag||e&&e.pointerId!==drag.id)return
    const {id,moved}=drag
    ignoreClick=moved||e?.type!=='pointerup'
    drag=undefined
    if(dial.hasPointerCapture(id))dial.releasePointerCapture(id)
    head.removeAttribute('transform')
    dial.removeAttribute('data-held')
    velocity=0
    spring()
  }
  dial.addEventListener('keydown',e=>{
    const keys:Record<string,number>={ArrowUp:tick+1,ArrowRight:tick+1,ArrowDown:tick-1,ArrowLeft:tick-1,Home:0,End:last}
    if(Object.hasOwn(keys,e.key)){e.preventDefault();release();set(keys[e.key])}
  },{signal})
  dial.addEventListener('pointerdown',e=>{
    if(e.button!==0||drag||!e.isPrimary)return
    dial.setPointerCapture(e.pointerId)
    cancelAnimationFrame(frame)
    ignoreClick=false
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,raw:tick}
    dial.dataset.held=''
    if(!reduced.matches)head.setAttribute('transform','translate(0 '+drop+')')
  },{signal})
  dial.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId||!dial.hasPointerCapture(e.pointerId))return
    const distance=e.clientX-drag.x+drag.y-e.clientY
    if(!drag.moved&&Math.abs(distance)<4)return
    drag.moved=true
    drag.x=e.clientX;drag.y=e.clientY
    const raw=drag.raw+distance/(pitch*(e.shiftKey?3:1))
    if(raw!==bound(raw)&&raw!==drag.raw&&drag.raw===bound(drag.raw))limit(Math.sign(distance))
    drag.raw=Math.max(-.12,Math.min(last+.12,raw))
    const n=Math.round(bound(raw))
    // Commit all crossed detents synchronously, including coalesced pointer moves.
    const from=tick
    for(let i=1;i<=Math.abs(n-from);i++)set(from+i*Math.sign(n-from))
    position=reduced.matches?tick:drag.raw-notch*Math.sin(drag.raw*Math.PI*2)/(Math.PI*2)
    paint(position)
  },{signal})
  dial.addEventListener('pointerup',release,{signal})
  dial.addEventListener('pointercancel',release,{signal})
  dial.addEventListener('lostpointercapture',release,{signal})
  window.addEventListener('blur',()=>release(),{signal})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)release()},{signal})
  dial.addEventListener('click',e=>{
    if(!ignoreClick||!e.detail)set(tick+1)
    ignoreClick=false
  },{signal})
  signal.addEventListener('abort',()=>cancelAnimationFrame(frame))
  return {sync,cancel:()=>release()}
}

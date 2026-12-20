import {word} from '../i18n'
import {press} from './a2/tools'
import './opening.css'

const clamp=(n:number)=>Math.min(1,Math.max(0,n))
const ease=(t:number,start:number,end:number)=>{
  const x=clamp((t-start)/(end-start))
  return x*x*(3-2*x)
}
export function firstVisit(){
  try{
    if(sessionStorage.getItem('seen-intro'))return false
  }catch{/* Private browsing can block storage. */}
  return true
}
function seen(){
  try{sessionStorage.setItem('seen-intro','1')}catch{/* Session storage is optional. */}
}

export function opening(host:HTMLElement, slip:HTMLDialogElement, issue:()=>void){
  const rig=host.querySelector<HTMLElement>('.rig')!
  const stage=document.createElement('div')
  stage.id='opening'
  stage.hidden=true
  stage.innerHTML=`<div id="form"><section>
    <header><i></i><b data-word="ministry"></b><strong>№ 001–A</strong></header>
    <aside><span data-word="form"></span><i></i></aside>
    <h1><span data-word="requestOne"></span><br><span data-word="requestTwo"></span></h1>
    <div class="signature"><b data-word="sign"></b><strong id="ink" data-word="permit"></strong></div>
    <footer><span data-word="copies"></span><b data-word="game"></b></footer>
    </section></div>
    <svg width="100%" height="100%"><g id="tool">${press(2).replaceAll('id="','id="cine-')}</g></svg>
    <div id="intro-choice" hidden>
      <button id="intro-play" data-word="stampWithSound"></button>
      <button id="intro-quiet" data-word="quietOpening"></button>
    </div>
    <button id="intro-lang" data-name="language"></button><button id="intro-skip" data-word="skip"></button>`
  host.append(stage)
  const item=(id:string)=>document.getElementById(id)!
  const choice=item('intro-choice')
  let time=-1
  let silent=false
  function play(quiet=false){
    choice.hidden=true
    silent=quiet
    seen()
    item('intro-skip').focus({preventScroll:true})
  }
  function done(){
    if(!choice.hidden)seen()
    choice.hidden=true
    silent=false
    time=-1
    stage.hidden=true
    host.classList.remove('opening')
    rig.parentElement!.inert=false
    slip.style.transform=slip.style.clipPath=''
    if(!slip.open)issue()
  }
  function frame(ms:number){
    time+=ms
    if(time>=4000){done();return}
    const t=time,w=innerWidth,h=innerHeight
    stage.hidden=t>=3000
    item("form").hidden=t>=2200
    item("tool").style.visibility=t>=2200?"hidden":"visible"
    if(t<2200){
      // Match the close-up to the third die's contact point in the 1600×900 rig.
      const z=ease(t,1200,2200), base=Math.min(w/1600,h/900), start=Math.min(w/72,h/43)
      const size=start*Math.pow(base/start,z)
      const x=w/2+182*base*z
      const shake=t<780?0:Math.sin((t-780)/12)*Math.exp((780-t)/60)*h*.026
      const y=h*.75+shake+z*(26*base-.25*h-(w/h<=.8?118:0))
      rig.style.transform=`translate(${x-982*size}px,${y-476*size}px) scale(${size})`
      const drop=clamp((t-390)/390)**2-ease(t,824,1100)
      const lift=Math.max(0,h*.87/start-33)*(1-drop)*(1-ease(t,1200,1610))
      item('tool').setAttribute('transform',`translate(${x} ${y}) scale(${size}) translate(0 ${-476-lift})`)
      item('cine-die2').setAttribute('transform',`translate(0 ${33*drop})`)
      item('cine-spring2').setAttribute('transform',`translate(0 376) scale(1 ${1+33*drop/32}) translate(0 -376)`)
      item('cine-impact2').style.opacity=t>=780&&t<835?'1':'0'
      item('form').style.transform=`translateY(${shake}px) scale(${size/start*(1+Math.abs(shake)*4/h)})`
      item('form').style.opacity=String(1-ease(t,1350,1700))
      item('ink').style.visibility=t>=780?'visible':'hidden'
      item('intro-lang').textContent=document.documentElement.lang==='zh'?word('english'):word('chinese')
    }else host.classList.remove('opening')
    if(t>=3000){
      if(!slip.open)issue()
      const feed=ease(t,3000,3550), k=1-ease(t,3460,4000)
      const scale=Math.min(w/1600,h/900)
      // Keep the emerging edge anchored to the printer before lifting the paper.
      const factor=105*scale/slip.offsetWidth
      const top=250*scale-(w/h<=.8?118:0)+(.5-feed)*factor*slip.offsetHeight
      slip.style.transform=`translate(${485*scale*k}px,${top*k}px) scale(${1-(1-factor)*k}) rotate(${-5*k*(1-k)}deg)`
      slip.style.clipPath=`inset(0 0 ${(1-feed)*100}% 0)`
    }
  }
  // Test each idle head without posting any business event.
  function powerUp(){
    for(let i=0;i<4;i++){
      const u=(time-2510-i*88)/220
      if(u>0&&u<1){
        item('lamp'+i).setAttribute('opacity','1')
        item('die'+i).setAttribute('transform','translate(0 '+(8*Math.sin(Math.PI*u))+')')
      }
    }
  }
  return {powerUp,get active(){return time>=0},get time(){return time},done,frame,play,
    get waiting(){return !choice.hidden},
    get silent(){return silent},
    begin(reduced:boolean,waitForSound:boolean){
      choice.hidden=!waitForSound
      if(!waitForSound)seen()
      if(reduced){done();return}
      host.classList.add('opening')
      rig.parentElement!.inert=true
      time=0
      frame(0)
      item(waitForSound?'intro-play':'intro-skip').focus({preventScroll:true})
    }}
}

import type {MachineSound} from './machine'
import {word} from '../i18n'
export function soundSwitch(host:HTMLElement,mixer:MachineSound,signal:AbortSignal){
  const svg=`<svg viewBox="0 0 26 24" aria-hidden="true" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
    <path d="M2 9H7L13 4V20L7 15H2Z" fill="currentColor" stroke-linejoin="round"/>
    <path class="wave" d="M17 9q3 3 0 6M21 5q6 7 0 14"/><path class="mute" d="M17 9l6 6m0-6-6 6"/></svg>`
  function paint(){
    host.querySelectorAll<HTMLButtonElement>('.sound').forEach(b=>{
      b.title=word(mixer.unavailable?'noSound':mixer.muted?'soundOff':mixer.needsGesture?'enableSound':'soundOn')
      b.setAttribute('aria-label',b.title)
      b.setAttribute('aria-pressed',String(!mixer.needsGesture&&!mixer.muted&&!mixer.unavailable))
      b.disabled=mixer.unavailable
      if(!b.childElementCount)b.innerHTML=svg
      if(b.id==='film-sound')b.dataset.prompt=mixer.needsGesture?word('enableSound'):''
    })
  }
  host.insertAdjacentHTML('beforeend','<button class="sound" id="sound"></button>')
  host.querySelector('.compact')!.insertAdjacentHTML('beforeend','<button class="sound" id="mobile-sound"></button>')
  host.querySelector('#actions')!.insertAdjacentHTML('beforeend','<button class="sound" id="film-sound"></button>')
  const unlock=(e:Event)=>{
    if(!e.isTrusted||(e.target as Element).closest?.('.sound,#intro-quiet,#intro-lang'))return
    const pending=mixer.needsGesture
    mixer.unlock()
    if(pending)paint()
  }
  for(const type of ['pointerdown','keydown','touchend','click'])document.addEventListener(type,unlock,{capture:true,signal})
  host.addEventListener('click',e=>{
    if(!(e.target as Element).closest('.sound'))return
    if(mixer.needsGesture)mixer.unlock()
    else mixer.toggle()
    paint()
  },{signal})
  document.addEventListener('visibilitychange',()=>mixer.visibility(),{signal})
  window.addEventListener('pagehide',()=>mixer.clear(),{signal})
  signal.addEventListener('abort',()=>mixer.dispose())
  return paint
}

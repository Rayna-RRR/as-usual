import {bindMount,carriage} from './mount'
import {processingRisk} from '../../model/service'
import {wireDial} from './dial'
import { dials,round,stations } from '../../model/engine'
import settings from '../../../model.json' with { type: 'json' }
import { word } from '../../i18n'
import type { Skin } from '../skin'
import { finishes, repeat } from './parts'
import { panel } from './console'
import { framing, housing } from './shell'
import { capsule, conveyor, drum, inspection, rework } from './transport'
import { press, robot } from './tools'
import { bindMotion, cargo, manualDesk } from './motion'
import './machine.css'

const at = (x: number, y: number, w: number, h: number) => `style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"`
const hit = (key: string, x: number, y: number, w: number) =>
  `<button class="hit" id="${key}" data-name="${key}" ${at(x, y, w, 100)}></button>`

function artwork() {
  return `<svg viewBox="0 0 1600 900" aria-hidden="true" stroke-linejoin="round">
    <defs>${finishes}${capsule()}
      <clipPath id="chambers"><rect x="245" y="269" width="1110" height="350" rx="11"/></clipPath>
      <clipPath id="pressBay"><rect x="803" y="315" width="299" height="162"/></clipPath>
      <clipPath id="tubeEnds"><rect x="266" y="320" width="1070" height="289"/></clipPath>
    </defs>
    ${housing()}
    <g clip-path="url(#chambers)">
      <g id="return-pipe">${rework()}</g>${drum()}${conveyor(545, 247)}${conveyor(807, 289)}${inspection()}

      ${robot(manualDesk+'<g clip-path="url(#tubeEnds)">' + cargo + '</g>')}
      <g clip-path="url(#pressBay)">${repeat(4, press)}${carriage}</g>
      ${framing()}
    </g>
    ${panel()}
  </svg>`
}
const buttons = `
  ${[245,541,805,1108].map((x,i)=>`<button class="port" id="station${i}" data-station="${i}" ${at(x,269,[286,254,293,247][i]-47,46)}><svg viewBox="0 0 24 24"><path d="M22 4a7 7 0 0 1-9 9l-8 9-4-4 9-8A7 7 0 0 1 19 2l-5 5 3 2Z"/></svg></button>`).join('')}
  <span class="mode" id="direct"></span><span class="mode" id="power"></span><span class="mode" id="route"></span>
  ${[529,791,1092,1348].map((x,i)=>`<button class="q" data-station="${i}" id="queue${i}" hidden style="left:${x-38}px"></button>`).join('')}
  <div class="readout"><i></i><span id="status" role="status"></span></div>
  <button id="start" class="key" data-word="start" data-name="start"></button>
  <button id="task-book" class="key"><span data-word="tasks"></span></button>
  <button hidden id="unit" class="hit" ${at(1042,315,56,133)}></button>
  <button id="language" data-name="language" class="hit" ${at(1192, 175, 173, 67)}></button>
  ${hit('meetings', 240, 655, 102)}${hit('automation', 348, 655, 105)}
  <button id="approval" class="hit" role="slider" aria-valuemin="0" aria-valuemax="4"
    data-name="slot" ${at(458, 655, 114, 100)}></button>
  ${hit('stop', 1096, 656, 94)}${hit('report', 1201, 656, 173)}`

export function a2(): Skin {
  let position:ReturnType<typeof bindMount>
  let rig: HTMLElement, move: ReturnType<typeof bindMotion>
  const listeners = new AbortController()
  const find = (selector: string) => rig.querySelector<HTMLElement>(selector)!
  let prev = ''
  let wheels:ReturnType<typeof wireDial>[]
  return {
    mount(host, controls) {
      host.innerHTML = `<div class="rig">${artwork()}${buttons}<div id="small"></div></div>`
      rig = host.querySelector<HTMLElement>('.rig')!
      const { signal } = listeners
      position=bindMount(rig.querySelector('svg')!)
      move = bindMotion(rig.querySelector('svg')!)
      find('#language').addEventListener('click', controls.changeLanguage, { signal })
      find('#task-book').addEventListener('click', controls.openTasks, {signal})
      wheels=dials.map((key,i)=>wireDial(key,find(key==='approvals'?'#approval':'#'+key),i,controls,signal))
      rig.addEventListener('pointerdown',e=>{
        const id=Number((e.target as Element).closest('[data-task]')?.getAttribute('data-task'))
        if(id && e.button===0){e.preventDefault(); controls.selectTask(id)}
      },{signal})
    },
    localize() {
      const english = document.documentElement.lang === 'en'
      find('#toggle').setAttribute('transform', `rotate(${english ? 24 : -24})`)
      find('#dial-0').textContent = settings.initial.meetings + word('tier')
      find('#dial-1').textContent = settings.initial.automation + '%'

      rig.querySelectorAll<HTMLElement>('.dial').forEach(d=>d.title=word('precision'))
      stations.forEach((name,i)=>{
        const b=find('#station'+i)
        b.title=word(name)+' · '+word('checkStation')
        b.setAttribute('aria-label',b.title)
      })
      const centers = [393, 670, 951, 1232]
      rig.querySelectorAll<SVGTextElement>('svg [data-word][fill="#fffaea"]').forEach((el, i) => {
        const cx = centers[i] - (el.getComputedTextLength() + 9) / 2
        el.parentElement!.setAttribute('transform', `translate(${cx} 292)`)
      })
      prev = ''
    },
    render(frame,alpha) {
      if(rig.parentElement?.inert)wheels.forEach(w=>w.cancel())
      move(frame,alpha,frame.mount.shift)
      position(frame.mount)
      rig.classList.toggle('first-contact',!!frame.first)
      rig.classList.toggle('independent',!!frame.executive&&!frame.local)
      rig.classList.toggle('retiring',!!frame.live?.legacy&&!frame.executive)
      rig.classList.toggle('lit-unit',frame.mount.badge)
      const values=frame.settings??settings.initial
      const { local, extra, counts } = frame
      const key = [local,extra>0,values.meetings,values.automation,frame.live?.minute,frame.executive,frame.live?.stopped,...counts].join('-')
      if (key === prev) return
      prev = key
      dials.slice(0,2).forEach((key,i)=>{
        const value=values[key]
        wheels[i].sync(value)
        find('#dial-'+i).textContent=value+(i?'%':word('tier'))

      })
      for(let i=0;i<4;i++){
        const q=find('#queue'+i), size=frame.live?.queues[i].length??0
        q.hidden=!size
        q.textContent=word('queueTag')+size
        q.title=word('queue')+' '+size
      }
      const [meet,process,review,qc]=frame.live?.slots??[]
      const power=process?round(process).automation:values.automation
      const direct=(meet?round(meet).meetings:values.meetings)===0
      const bypass=qc&&round(qc).approvals+round(qc).extra===0
      const rules=review?round(review):null
      find('#direct').textContent=direct?word('directPass'):''
      find('#power').textContent=power?word('autoMode')+' '+power+'%'+(power>=80?' · '+word('complexRisk')+' '+Number((processingRisk(power,1)*100).toFixed(2))+'%':''):word('manual')
      find('#power').dataset.risk=String(power>=80)
      find('#route').textContent=bypass?word('bypass')+' · #'+qc.id:
        rules?word('local')+' '+rules.approvals+(rules.extra?' · '+word('accepted'):''):
        !local&&!(frame.executive??extra)?word('bypass'):!local?word('extra'):''
      find('#dial-2').textContent = String(local)
      wheels[2].sync(local)
      counts.forEach((n,i)=>String(n).padStart(5,'0').split('').forEach((d,j)=>{
        const digit=find(`#count-${i}-${j}`)
        if(digit.textContent===d)return
        if(frame.live&&!frame.reduced&&digit.textContent){
          digit.getAnimations().forEach(a=>a.cancel())
          digit.animate([{transform:'translateY(-7px) scaleY(.4)',opacity:.25},{transform:'translateY(1.4px) scaleY(1.075)',opacity:1,offset:.72},{transform:'none'}],
            {duration:130,delay:(4-j)*18,easing:'ease-out'})
        }
        digit.textContent=d
      }))
    },
    dispose() { listeners.abort(); rig.remove() }
  }
}

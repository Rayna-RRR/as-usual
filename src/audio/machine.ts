import {Mixer} from './mixer'
import {config,round,type State} from '../model/engine'
import {conditions} from '../model/signals'
import {beatMs} from '../model/preview'
import {minuteMs,type Shift} from '../controller/shift'
import type {Session} from '../controller/session'
import {cues} from '../controller/timeline'

// Only consume edges of the active clock. Never enqueue past cues on resume.
export class MachineSound extends Mixer{
  private state?:State
  private cursor=0
  private position=0
  private scene=''
  private time=-1
  private alarmAt=-1
  private level=0
  frame(game:Shift,session:Session,intro:number,page:string){
    if(document.hidden)return
    const s=game.state,mode=session.mode
    const scene=intro>=0?'intro':page?'paper':mode==='film'?'film':
      !s?'trial':game.finished||game.paused?'idle':'live'
    if(s!==this.state){
      this.state=s;this.cursor=0;this.position=0;this.level=0;this.alarmAt=-1
    }
    if(scene!==this.scene){
      this.scene=scene;this.time=-1
    }
    if(scene==='live'&&s){
      this.live(s,s.minute+game.tickMs/minuteMs)
      return
    }
    if(scene==='paper'||scene==='idle'){this.bed(0,0,0);return}
    const t=scene==='intro'?intro:scene==='film'?session.filmTime:session.frame().elapsed
    const crossing=(at:number,name:string)=>{
      if(this.time<at&&t>=at&&t-at<200)this.hit(name)
    }
    if(scene==='intro'){
      this.bed(t>=2200&&t<3000 ? .65 : 0,0,0)
      crossing(780,'slam');crossing(855,'paper');crossing(3000,'print')
    }else if(scene==='film'){
      this.bed(t<cues.connect?.46:t<cues.menu?.14:0,0,0)
      crossing(cues.unlock,'unlock');crossing(cues.slide,'rail');crossing(cues.connect,'connect')
      crossing(cues.menu,'mouse');crossing(cues.click,'mouse');crossing(cues.deploy,'rail')
      crossing(cues.seat,'deploy');crossing(cues.latch,'latch')
    }else{
      const power=game.settings.automation
      this.bed(.5,game.settings.meetings ? .35 : 0,.4)
      if(this.time>=0&&!session.reduced){
        const beat=(phase:number,name:string)=>{
          if(Math.floor(t/beatMs-phase)>Math.floor(this.time/beatMs-phase))this.hit(name)
        }
        if(power){beat(.24,'servo');beat(.32,'grip');beat(.73,'release')}
        if(session.local){beat(.46,'stamp');beat(.58,'spring')}
      }
    }
    this.time=t
  }
  private live(s:State,t:number){
    const prior=this.position
    const [meeting,auto,review]=s.slots
    this.bed(.85,(meeting&&round(meeting).meetings) ? .9 : 0,auto||(review&&s.minute>=s.until)?1:.38)
    const cross=(at:number,name:string)=>{if(prior<at&&at<=t&&t-at<1)this.hit(name)}
    if(auto&&round(auto).automation){
      cross(auto.since+auto.duration*.025,'servo')
      cross(auto.since+auto.duration*.14,'grip')
      cross(auto.since+auto.duration*.89,'release')
    }
    if(review&&s.minute>=s.until){
      const r=round(review),stamp=config.service.stamp
      const n=Math.floor(review.done/stamp)
      if(n<r.approvals+r.extra){
        const base=s.minute-review.done%stamp
        cross(base+.68*stamp,n===r.approvals?'seal':'stamp')
        cross(base+.84*stamp,'spring')
      }
    }
    for(;this.cursor<s.events.length;this.cursor++){
      const event=s.events[this.cursor]
      if(s.minute-event.minute>1)continue
      switch(event.kind){
        case 'returning':this.hit('return');this.hit('count');break
        case 'delivered':this.hit('delivered');this.hit('count');break
        case 'arrive':case 'scrapped':this.hit('count');break
        case 'veto':this.hit('disconnect');break
        case 'restart':this.hit('start');break
      }
    }
    if(Math.floor(prior)!==s.minute){
      const {peak,quality}=conditions(s)
      if(quality)this.hit('quality',8)
      if(peak.level>this.level||peak.level===2&&s.minute>=this.alarmAt){
        this.hit(peak.level===2?'danger':'backlog',6)
        this.alarmAt=s.minute+48
      }
      this.level=peak.level
    }
    this.position=t
  }
}

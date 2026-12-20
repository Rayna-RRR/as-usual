import {best, bestKey, score, type Score} from '../model/outcome.ts'
import { config, create, step, snapshot, resolveIntervention, vetoCommand, type Command, type Dial, type State } from '../model/engine.ts'

export const minuteMs = 1000 * config.seconds / config.minutes

export class Shift {
  targets = {...config.targets}
  seed = config.seed
  settings = {...config.initial}
  state?:State
  paused = false
  finished = false
  pending:Command[] = []
  tickMs = 0
  seq = 0
  before?:ReturnType<Shift['frame']>

  record:Score|null|undefined=null
  syncRecord(storage:()=>Storage){
    try {
      const entry=this.finished && this.state?score(this.state,this.targets):undefined
      this.record=best(storage(),bestKey(this.seed,this.targets),entry)
    }catch{this.record=undefined}
  }
  reset(different:boolean) {
    if(different) this.seed=(this.seed+1)>>>0
    this.state=undefined
    this.before=undefined
    this.record=null
    this.finished=this.paused=false
    this.pending=[]
    this.tickMs=0
    this.targets={...config.targets}
  }
  start() {
    this.state = create({seed:this.seed,initial:this.settings})
    this.pending = []
    this.tickMs = this.seq = 0
    this.finished = this.paused = false
  }
  adjust(key:Dial, value:number) {
    if(this.finished) return
    const [min,max,delta]=config.limits[key]
    const next=Math.max(min,Math.min(max,Math.round(value/delta)*delta))
    if(next===this.settings[key]) return
    this.settings[key]=next
    if(this.state) this.pending.push({key,value:next,minute:this.state.minute+Number(!this.state.awaiting),seq:this.seq++})
  }
  get vetoQueued() { return this.pending.some(c=>c.key==='veto') }
  resolve(veto=false) {
    const s=this.state
    if(!s||this.finished) return
    if(veto&&s.extra&&!this.vetoQueued) this.pending.push(vetoCommand(s.minute+Number(!s.awaiting),this.seq++))
    if(s.awaiting){
      resolveIntervention(s,this.pending)
      this.before=undefined
      this.pending=[]
    }
    this.paused=false
  }
  tick(dt:number) {
    const s=this.state
    if(!s || this.paused || this.finished) return
    this.tickMs+=dt
    while(this.tickMs>=minuteMs) {
      this.tickMs-=minuteMs
      if(s.minute===config.executive.minute-1)this.before=structuredClone(this.frame(false))
      step(s,this.pending,true)
      if(s.awaiting){
        this.paused=true
        this.tickMs=0
        break
      }
      this.pending.length=0
      if(s.minute===config.minutes){
        this.finished=true
        this.tickMs=0
        break
      }
    }
  }
  frame(reduced:boolean) {
    const s=this.state!
    const live=snapshot(s)
    return {live, executive:s.extra, settings:this.settings, elapsed:s.minute*minuteMs, reduced, local:this.settings.approvals,
      extra:s.extra||Number(live.legacy), counts:[s.delivered,s.cycles,live.pending]}
  }
}

import {renderSound} from './forge'

const pref='bureaucracy.audioMuted'
const ambience=['motor','drum','belt']
type Voice={source:AudioBufferSourceNode,gain:GainNode}
function fade(gain:GainNode,target:number,time=.016){
  const t=gain.context.currentTime
  gain.gain.cancelScheduledValues(t)
  gain.gain.setTargetAtTime(target,t,time)
}
export class Mixer {
  private context?:AudioContext
  private output?:GainNode
  private clips=new Map<string,AudioBuffer>()
  private active=new Set<Voice>()
  private loops=new Map<string,Voice>()
  private last=new Map<string,number>()
  private tooth=0
  private mix=''
  muted=false
  unavailable=typeof AudioContext==='undefined'
  constructor(){
    try{this.muted=localStorage.getItem(pref)==='1'}catch{/* private mode */}
  }
  get needsGesture(){return !this.context&&!this.unavailable&&!this.muted}
  unlock(){
    if(this.unavailable||this.muted||document.hidden)return
    try{
      if(!this.context){
        const ctx=this.context=new AudioContext({latencyHint:'interactive'})
        this.output=ctx.createGain()
        this.output.gain.value=.74
        this.output.connect(ctx.destination)
      }
      if(this.context.state!=='running')void this.context.resume().catch(()=>{})
    }catch{this.unavailable=true}
  }
  toggle(){
    this.muted=!this.muted
    try{localStorage.setItem(pref,this.muted?'1':'0')}catch{/* session only */}
    if(!this.muted)this.unlock()
    if(this.output)fade(this.output,this.muted?0:.74,.009)
    if(this.muted)this.clear()
    else this.hit('open')
  }
  private voice(name:string,loop:boolean,delay=0){
    const ctx=this.context!
    const source=ctx.createBufferSource(),gain=ctx.createGain()
    if(!this.clips.has(name))this.clips.set(name,renderSound(ctx,name))
    source.buffer=this.clips.get(name)!
    source.loop=loop
    if(!loop&&['servo','grip','release','stamp','spring','count','delivered'].includes(name)){
      // Small material variation only. No draws from the business engine.
      source.playbackRate.value=.975+.05*Math.sin(ctx.currentTime*13.3)
    }
    gain.gain.value=loop?0:1
    source.connect(gain).connect(this.output!)
    const voice={source,gain}
    source.onended=()=>{
      this.active.delete(voice)
      source.disconnect()
      gain.disconnect()
      source.onended=null
    }
    this.active.add(voice)
    source.start(ctx.currentTime+delay)
    return voice
  }
  hit(name:string,cooldown=.045){
    const ctx=this.context
    if(!ctx||this.muted||document.hidden||this.unavailable)return
    const t=ctx.currentTime
    const dial=['meetings','automation','approvals'].includes(name)
    if(!dial&&t-(this.last.get(name)??-100)<cooldown)return
    if(this.active.size>=24)return
    this.last.set(name,t)
    if(dial)this.tooth=Math.min(t+.16,Math.max(t,this.tooth+.015))
    this.voice(name,false,dial?this.tooth-t:0)
  }
  bed(motor:number,drum:number,belt:number){
    if(!this.context||this.unavailable||this.muted||document.hidden)return
    const levels=[motor,drum,belt],key=levels.join()
    if(this.mix===key)return
    this.mix=key
    ambience.forEach((name,i)=>{
      const level=levels[i]
      let voice=this.loops.get(name)
      if(!voice&&level>0){
        voice=this.voice(name,true)
        this.loops.set(name,voice)
      }
      if(!voice)return
      fade(voice.gain,level,.035)
      if(!motor){
        voice.source.stop(this.context!.currentTime+.18)
        this.loops.delete(name)
      }
    })
  }
  clear(){
    this.mix=''
    this.tooth=0
    this.last.clear()
    this.loops.clear()
    for(const voice of this.active){
      fade(voice.gain,0,.006)
      voice.source.stop(voice.source.context.currentTime+.035)
    }
  }
  visibility(){
    if(document.hidden){
      this.clear()
      void this.context?.suspend().catch(()=>{})
    }else if(this.context)this.unlock()
  }
  dispose(){
    this.clear()
    void this.context?.close()
    this.clips.clear()
  }
}

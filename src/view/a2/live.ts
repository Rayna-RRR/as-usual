import {config, round, type Live, type Task, type Settings} from '../../model/engine'
import {word} from '../../i18n'

type Rig = {
  pose:(key:string,x:number,y:number,r?:number,sx?:number,sy?:number)=>void
  attr:(id:string,key:string,value:string|number)=>void
  arm:(x:number,y:number,grip:number)=>void
  show:(id:string,on:boolean)=>void
}
const clamp=(x:number)=>Math.min(1,Math.max(0,x))
const smooth=(x:number)=>clamp(x)**2*(3-2*clamp(x))
export function liveMotion({pose,attr,show,arm}:Rig,live:Live,alpha:number,extra:number,settings:Settings,executive:number) {
  const [meeting,auto,review,qc]=live.slots
  const progress=(t:Task|null)=>t?(t.done+alpha)/t.duration:0
  let visible=0
  function place(i:number,t:Task|null,x:number,y:number,r=0,sx=.72,sy=.9) {
    if(!t)return
    const id='cargo'+i
    visible|=1<<i
    show(id,true)
    attr(id,'data-task',t.id)
    attr(id,'aria-label',word('task')+' '+t.id)
    pose(id,x,y,r,sx,sy)
    show('seal'+i,(!!t.rounds.length && !t.defect && t.station===3 && !!(t.localStamps+t.extraStamps)))
    show('band'+i,t.complex)
    show('fault'+i,t.defect)
  }
  const direct=(meeting?round(meeting).meetings:settings.meetings)===0
  const spin=direct?0:smooth(progress(meeting))*180
  attr('wheel','transform',`rotate(${spin})`)
  function pocket(i:number,t:Task|null,a:number){
    const angle=a*Math.PI/180
    place(i,t,399+84*Math.cos(angle),456+84*Math.sin(angle),a-90,1,1)
  }
  if(direct)place(0,meeting,305+167*smooth(progress(meeting)),456+42*progress(meeting))
  else pocket(0,meeting,210+spin)
  live.queues[0].slice(0,4).forEach((t,i)=>pocket(i+1,t,150+spin-i*60))
  const a=progress(auto),power=auto?round(auto).automation:settings.automation
  const feed=smooth(a/.13),source=auto?.waits[1]?576:472
  show('manualDesk',!power)
  if(!power){
    arm(659,380,0)
    pose('slide',0,-17)
    pose('pen',auto?34*a:0,auto?Math.sin(a*30)*3:-10)
    place(5,auto,source+(727-source)*feed+9*smooth((a-.9)*10),493,0,.79,.91)
  }else{
    const x=648+88*smooth((a-.20)/(.66-.0019*power))
    const lift=(6+.2*power)*(smooth((a-.14)/.21)-smooth((a-.67)/.20))
    arm(auto?x:736,399,auto?smooth((a-.065)/.08)*(1-smooth((a-.87)/.095)):0)
    pose('slide',0,auto?-lift-17*(1-smooth(a/.105)+smooth((a-.94)/.06)):-17)
    place(5,auto,x-(1-feed)*(648-source),493-lift,0,.79,.91)
  }
  const positions=[848-16*extra,915-24*extra,982-32*extra,1049-40*extra,1070]
  const rules=review?round(review):null
  const stamp=config.service.stamp
  const n=review?Math.floor(review.done/stamp):-1
  const index=rules && n<rules.approvals+rules.extra?(n<rules.approvals?n:4):-1
  const part=review?(review.done%stamp+(live.stopped?0:alpha))/stamp:0
  const previous=n===0?736:positions[Math.min(n-1,3)]
  const target=index<0?positions[rules?.extra?4:Math.max(0,(rules?.approvals??1)-1)]:positions[index]
  place(6,review,index<0?target:previous+(target-previous)*smooth(part*3),493,0,.66,.91)
  for(let i=0;i<5;i++){
    const down=index===i && !live.stopped ? smooth((part-.36)/.32)*(1-smooth((part-.81)/.19)) : 0
    const contact=down>.99
    const rebound=index===i&&!live.stopped?Math.sin(Math.PI*clamp((part-.91)/.09)):0
    const drop=33*down+(contact?1.7*Math.sin(Math.PI*clamp((part-.68)/.13)):0)-1.35*rebound
    if(contact&&review)pose('cargo6',target,494,0,.67,.86)
    show('lamp'+i,!live.stopped && (i===4?!!(executive||rules?.extra):i<(rules?.approvals??settings.approvals)))
    pose('press'+i,positions[i],0,0,i===4?.88:1,1)
    pose('die'+i,0,drop)
    attr('spring'+i,'transform',`translate(0 376) scale(1 ${1+drop/32}) translate(0 -376)`)
    show('impact'+i,down>.99)
  }
  const q=progress(qc)
  pose('probe',0,0,36-14*Math.sin(q*Math.PI))
  attr('scan','opacity',.65*Math.sin(q*Math.PI))
  if(qc){
    const r=round(qc)
    const from=r.extra?positions[4]:r.approvals?positions[r.approvals-1]:736
    const inbound=smooth(q/.38),outbound=smooth((q-.68)/.32)
    const reject=qc.defect
    place(7,qc,from+(1154-from)*inbound+outbound*(reject?-3:106),
      493-99*inbound+outbound*(reject?57:69),29*inbound+outbound*(reject?61:-29),.94,.94)
  }
  const back=live.returning[0]
  if(back){
    const f=(live.minute-back.since+alpha)/config.service.returnTrip
    const down=smooth(f/.17),left=smooth((f-.13)/.81),up=smooth((f-.91)/.09)
    place(8,back,1151-691*left,451+129*down-60*up,90*(1-smooth((f-.12)/.06)+smooth((f-.91)/.07)),.7,.75)
  }
  const out=live.latest
  if(out)place(9,out,out.phase==='delivered'?1260+64*clamp((live.minute-out.end!+alpha)/3):1290,out.phase==='delivered'?463:556,0,.92,.94)
  place(10,live.queues[1][0],576,493,0,.6)
  place(11,live.queues[2][0],1055,550,0,.62,.66)
  for(let i=0;i<12;i++)if(!(visible&(1<<i))){
    show('cargo'+i,false)
    attr('cargo'+i,'data-task','')
    attr('cargo'+i,'aria-label','')
  }
}

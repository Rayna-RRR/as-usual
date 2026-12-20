import {coordination, omission, processing, processingRisk, reviewTime, interception} from './service.ts'
import config from '../../model.json' with { type: 'json' }

export { config }
export type Settings = typeof config.initial
export type Dial = keyof Settings
export const stations = ['meetings','automation','approvals','inspection'] as const
export const dials: Dial[] = ['meetings','automation','approvals']
export type Command = {minute:number, seq:number, key:Dial|'veto', value:number}
export type Phase = 'queue'|'working'|'returning'|'delivered'|'scrapped'
type Round = Settings & {
  minute:number, extra:number, info:boolean, error:boolean, correct:boolean
}
export type Task = {
  id:number, complex:boolean, arrived:number, end?:number, phase:Phase, station:number,
  rounds:Round[], since:number, work:number[], waits:number[], travel:number,
  duration:number, done:number, localStamps:number, extraStamps:number,
  returns:number, defect:boolean, stopped:number
}
type Entry = {minute:number, kind:string, id:number, detail:number}
export type Options = {
  initial?:Settings, seed?:number, intervention?:boolean, commands?:Command[],
  cost?:number, draw?:typeof draw, trace?:boolean
}
export type State = {
  seed:number, initial:Settings, settings:Settings, minute:number, intervention:boolean,
  vetoAt:number|null, cost:number, until:number, downtime:number, blocked:number, awaiting:boolean,
  extra:number, tasks:Task[], slots:(Task|null)[], queues:Task[][], returning:Task[],
  delivered:number, cycleSum:number, scrapped:number, cycles:number, reworked:number,
  waits:number[], busy:number[], events:Entry[], commands:Command[], draw:typeof draw, trace:boolean
}
const p = config.service
export function draw(seed:number,id:number,pass:number,key:string) {
  const input = [seed,id,pass,key].join('/')
  let hash = 2166136261
  for (let i=0;i<input.length;i++) hash = Math.imul(hash ^ input.charCodeAt(i),16777619)
  return (hash >>> 0)/4294967296
}
export const round = (task:Task) => task.rounds[task.rounds.length-1]
const zeros = () => stations.map(()=>0)
function event(s:State,kind:string,id=0,detail=0) {
  if (s.trace) s.events.push({minute:s.minute,kind,id,detail})
}
function queue(s:State,t:Task,index:number) {
  t.phase='queue'
  t.station=index
  t.since=s.minute
  const q=s.queues[index]
  let at=q.length
  while(at && q[at-1].since===s.minute && q[at-1].id>t.id) at--
  q.splice(at,0,t)
  event(s,'queue',t.id,index)
}
function arrive(s:State) {
  const id=s.tasks.length+1
  const t:Task={
    id,complex:s.draw(s.seed,id,0,'type')<config.complexShare,arrived:s.minute,
    rounds:[],phase:'queue',station:0,since:s.minute,work:zeros(),waits:zeros(),
    duration:0,done:0,travel:0,localStamps:0,extraStamps:0,returns:0,defect:false,stopped:0
  }
  s.tasks.push(t)
  event(s,'arrive',id)
  queue(s,t,0)
}
function lock(s:State,t:Task) {
  const c=Number(t.complex), pass=t.rounds.length
  const sample=(key:string)=>s.draw(s.seed,t.id,pass,key)
  const {meetings,automation,approvals}=s.settings
  const length=coordination(meetings)
  const info=sample('info')<omission(meetings,c)
  const error=sample('auto')<processingRisk(automation,c)
  const correct=(info||error)&&sample('review')<interception(approvals+s.extra)
  t.rounds.push({...s.settings,minute:s.minute,extra:s.extra,info,error,correct})
  t.defect=false
  return length
}
function duration(s:State,t:Task,i:number) {
  if(i===0) return lock(s,t)
  const r=round(t)
  if(i===1) return processing(r.automation,Number(t.complex))
  if(i===2) return reviewTime(r.approvals+r.extra)+(r.correct?p.correction:0)
  return p.inspection
}
function dispatch(s:State) {
  for(let i=3;i>=0;i--) {
    if(i===2 && s.minute<s.until)continue
    if(s.slots[i] || !s.queues[i].length) continue
    const t=s.queues[i].shift()!
    t.waits[i]+=s.minute-t.since
    t.phase='working'
    t.since=s.minute
    t.duration=duration(s,t,i)
    t.done=0
    s.slots[i]=t
    event(s,'start',t.id,i)
  }
}
function complete(s:State,t:Task) {
  const r=round(t)
  s.slots[t.station]=null
  event(s,'finish',t.id,t.station)
  switch(t.station) {
    case 0:
      t.defect=r.info
      return queue(s,t,1)
    case 1:
      t.defect ||= r.error
      return queue(s,t,r.approvals+r.extra ? 2:3)
    case 2:
      if(r.correct) {
        t.defect=false
        event(s,'correct',t.id)
      }
      return queue(s,t,3)
    case 3:
      if(!t.defect) {
        t.phase='delivered'
        s.delivered++
        s.cycleSum+=s.minute-t.arrived
      } else if(t.returns>=config.maxReturns) {
        t.phase='scrapped'
        s.scrapped++
      } else {
        t.phase='returning'
        s.returning.push(t)
        if(!t.returns++) s.reworked++
        s.cycles++
      }
      t.since=s.minute
      if(t.phase!=='returning') t.end=s.minute
      event(s,t.phase,t.id)
  }
}
// Credit [minute-1, minute) exactly once, including the last minute of a shift.
function accrue(s:State) {
  const halted=s.minute<=s.until
  if(halted){
    s.downtime++
    if(s.slots[2]||s.queues[2].length)s.blocked++
    for(const task of s.queues[2])task.stopped++
  }
  for(let i=0;i<4;i++){
    s.waits[i]+=s.queues[i].length
    const t=s.slots[i]
    if(!t) continue
    if(i===2&&halted){
      t.waits[i]++
      t.stopped++
      s.waits[i]++
      continue
    }
    s.busy[i]++
    t.work[i]++
    t.done++
    if(i===2 && t.done%p.stamp===0) {
      const n=t.done/p.stamp, r=round(t)
      if(n<=r.approvals) { t.localStamps++; event(s,'local',t.id,n) }
      else if(n<=r.approvals+r.extra) { t.extraStamps++; event(s,'extra',t.id) }
    }
  }
  for(const t of s.returning) t.travel++
}
export function create(options:Options={}):State {
  const initial={...(options.initial??config.initial)}
  const state:State={
    vetoAt:null,cost:options.cost??config.vetoMinutes,until:0,downtime:0,blocked:0,awaiting:false,
    initial,settings:{...initial},seed:options.seed??config.seed,minute:-1,
    intervention:options.intervention??true,extra:0,tasks:[],slots:stations.map(()=>null),
    queues:stations.map(()=>[]),returning:[],delivered:0,cycleSum:0,scrapped:0,cycles:0,reworked:0,
    waits:zeros(),busy:zeros(),events:[],commands:[],draw:options.draw??draw,trace:options.trace??true
  }
  step(state,options.commands)
  return state
}
export function step(s:State,commands:Command[]=[],hold=false){
  if(s.awaiting) throw Error('resolve intervention before advancing')
  if(s.minute>=config.minutes) return
  s.minute++
  if(s.minute>0) accrue(s)
  if(s.intervention && s.minute===config.executive.minute){
    s.extra=config.executive.extraApprovals
    event(s,'executive')
    if(hold){
      s.awaiting=true
      return
    }
  }
  finishMinute(s,commands)
}
export function resolveIntervention(s:State,commands:Command[]){
  if(!s.awaiting)return
  s.awaiting=false
  finishMinute(s,commands)
}
function finishMinute(s:State,commands:Command[]){
  if(s.until && s.minute===s.until) event(s,'restart')
  if(commands.length) for(const cmd of commands.filter(c=>c.minute===s.minute).sort((a,b)=>a.seq-b.seq)){
    if(cmd.key==='veto'){
      if(s.extra && s.vetoAt===null && s.minute<config.minutes){
        s.extra=0
        s.vetoAt=s.minute
        s.until=s.minute+s.cost
        s.commands.push({...cmd})
        event(s,'veto',0,s.cost)
      }
      continue
    }
    const [lo,hi]=config.limits[cmd.key]
    if(!Number.isInteger(cmd.value)||cmd.value<lo||cmd.value>hi) throw Error('dial range')
    s.settings[cmd.key]=cmd.value
    s.commands.push({...cmd})
  }
  for(const t of s.slots) if(t && t.done===t.duration) complete(s,t)
  while(s.returning.length && s.minute-s.returning[0].since>=p.returnTrip) queue(s,s.returning.shift()!,0)
  if(s.minute===config.minutes) return
  if(s.minute%config.arrivalInterval===0) arrive(s)
  dispatch(s)
}
export function run(options:Options={},until=config.minutes) {
  const s=create(options)
  while(s.minute<Math.min(until,config.minutes)) step(s,options.commands)
  return s
}
export function audit(s:State,id:number){
  const t=s.tasks[id-1],waits=t.waits.slice()
  if(t.phase==='queue') waits[t.station]+=s.minute-t.since
  return {...t, waits, total:(t.end??s.minute)-t.arrived, waiting:waits.reduce((a,b)=>a+b,0)}
}
export function stats(s:State){
  const {delivered,scrapped,cycles,cycleSum,reworked,tasks,minute}=s
  const priority=s.waits.some(Boolean)?s.waits:s.busy
  return {minute,arrivals:tasks.length,delivered,scrapped,cycles,reworked,
    pending:tasks.length-delivered-scrapped, rate:tasks.length?reworked/tasks.length:0,
    average:delivered?cycleSum/delivered:null,
    bottleneck:priority.some(Boolean)?stations[priority.indexOf(Math.max(...priority))]:null,
    wait:s.waits.reduce((a,b)=>a+b,0)}
}
export function snapshot(s:State) {
  const legacy=s.tasks.some(t=>(t.phase==='queue'||t.phase==='working')&&t.station<=2&&
    round(t)?.extra && !(t.phase==='queue'&&t.station===0) &&
    !(t.station===2&&t.phase==='working'&&t.done>=(round(t).approvals+round(t).extra)*p.stamp))
  return { ...stats(s), legacy, stopped:Math.max(0,s.until-s.minute), slots:s.slots.slice(), queues:s.queues.map(q=>q.slice()), returning:s.returning.slice(),
    latest:s.tasks.filter(t=>t.end!==undefined && s.minute-t.end<3).sort((a,b)=>b.end!-a.end!)[0] }
}
export type Live = ReturnType<typeof snapshot>


// Counterfactuals share inputs, not a replay of the player's resulting queues.
export const vetoCommand=(minute:number,seq=0):Command=>({minute,seq,key:'veto',value:1})
export function compare(s:State) {
  const commands=s.commands.filter(c=>c.key!=='veto')
  const base={initial:s.initial,seed:s.seed,cost:s.cost,commands,trace:false}
  const at=s.vetoAt??config.executive.minute
  return [run({...base,intervention:false},s.minute),run(base,s.minute),
    run({...base,commands:[...commands,vetoCommand(at,commands.length+1)]},s.minute)].map(stats)
}

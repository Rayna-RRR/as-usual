import {word as w} from '../i18n'
import type {Shift} from '../controller/shift'
import {stats,config} from '../model/engine'
import {evaluate} from '../model/outcome'
import {actual,goals} from './goals'
import {evidence} from './debrief'
import {minutes} from './paper'

// Explicit public fields only. The bitmap never reads a DOM receipt or storage.
export function reportData(g:Shift){
  const s=g.state
  if(!s||!g.finished||s.minute!==config.minutes)return
  const m=stats(s)
  const {checks,count,won,ending}=evaluate(m,g.targets)
  const goal=goals(g),values=actual(m)
  const zh=document.documentElement.lang==='zh'
  const id=String(s.seed).padStart(6,'0')+'-'+String(m.delivered).padStart(2,'0')+'-'+count
  const management=s.events.find(e=>e.kind==='executive')
  return {id,won,zh,game:w('game'),tagline:w('tagline'),maker:w('brand'),model:w('serial'),status:w('systemStatus'),heading:w(ending),line:w(`${ending}Line`),stamp:w(won?'printWin':'printLoss'),
    intro:w('reportPrint'),number:w('printNo'),caption:w('printTarget'),count:count+'/3',
    facts:[w('delivered'),w('rate'),w('printTime')].map((name,i)=>({
      name,ok:checks[i],result:values[i]+(i===2&&m.average!==null?' '+w('mins'):'')+' / '+goal[i]})),
    records:[[w('seed'),String(s.seed)],[w('currentRun'),minutes(s.minute)],
      [w('printAct'),management?w('signedHQ')+' · '+minutes(management.minute):w('notYet')],
      [w('veto'),s.vetoAt===null?w('unused'):w('used')+' · '+minutes(s.vetoAt)],[w('cost'),minutes(s.downtime)]],
    observation:w('checked'),diagnosis:evidence(s,won,checks[1]),note:w('printModel')}
}
type Data=NonNullable<ReturnType<typeof reportData>>
const width=1200,pad=90,right=width-pad
const ink='#241f19',muted='#645747',teal='#095453',red='#aa2919'
const body='Arial,"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif'
const mono='"Courier New",Menlo,'+body
function print(canvas:HTMLCanvasElement,d:Data){
  const c=canvas.getContext('2d')!
  const stamp=d.won?teal:red
  const type=(n:number,bold=true,font=body)=>{c.font=(bold?'700 ':'400 ')+n+'px '+font}
  function text(s:string,x:number,y:number,color=ink,align:CanvasTextAlign='left',max=right-pad){
    c.fillStyle=color;c.textAlign=align;c.fillText(s,x,y,max)
  }
  function lines(s:string,size:number){
    type(size,false)
    const rows:string[]=[]
    let line=''
    for(const part of d.zh?Array.from(s):s.split(/(?<=\s)/)){
      if(c.measureText(line+part).width>right-pad-18&&line){rows.push(line.trim());line=''}
      line+=part
    }
    if(line)rows.push(line.trim())
    return rows
  }
  const quote=lines(d.line,37),diagnosis=lines(d.diagnosis,36)
  const h=canvas.height=1570+quote.length*53+diagnosis.length*52
  c.beginPath()
  c.moveTo(0,18)
  for(let x=0;x<width;x+=30){c.lineTo(x+15,3);c.lineTo(x+30,18)}
  for(let x=width;x>0;x-=30){c.lineTo(x,h-18);c.lineTo(x-15,h-3)}
  c.closePath();c.clip()
  const shade=c.createLinearGradient(0,0,width,0)
  shade.addColorStop(0,'#ebdfc2');shade.addColorStop(.11,'#fff7e3');shade.addColorStop(.86,'#fff5dd');shade.addColorStop(1,'#efdfbe')
  c.fillStyle=shade;c.fillRect(0,0,width,h)
  function rule(y:number,dashed=false){
    c.strokeStyle=ink;c.lineWidth=dashed?2.5:5
    c.setLineDash(dashed?[13,9]:[])
    c.beginPath();c.moveTo(pad,y);c.lineTo(right,y);c.stroke();c.setLineDash([])
  }
  type(d.zh?46:65);text(d.game,pad,125,ink,'left',440)
  type(26,true,mono);text(d.maker+'  /  '+d.model,right,121,ink,'right',535)
  type(25,false);text(d.tagline,pad,177,muted,'left',520)
  type(30,false,mono)
  text(d.number+'  '+d.id,right,177,muted,'right',460)
  rule(207);rule(219)
  type(34,true,mono);text(d.intro,pad,287,teal)
  type(70);text(d.heading,pad,384,ink,'left',680)
  c.save();c.translate(953,324);c.rotate(-.104)
  c.strokeStyle=stamp;c.lineWidth=7;c.strokeRect(-145,-82,290,164)
  c.lineWidth=2;c.strokeRect(-133,-70,266,140)
  type(61);text(d.stamp,0,-2,stamp,'center',242)
  type(42,true,mono);text(d.count,0,53,stamp,'center')
  c.restore()
  let y=478
  type(37,false)
  for(const line of quote){text(line,pad,y);y+=53}
  rule(y-8,true);y+=52
  type(30,true,mono);text(d.caption,right,y,muted,'right')
  for(const row of d.facts){
    y+=78
    type(42,true,mono);text(row.ok?'[+]':'[–]',pad,y,row.ok?teal:red)
    type(39);text(row.name,pad+91,y,ink,'left',375)
    type(43,true,mono);text(row.result,right,y,ink,'right',537)
  }
  rule(y+=47);y+=21
  for(const [name,value] of d.records){
    y+=56
    type(33,false);text(name,pad,y,muted)
    type(34,true,mono);text(value,right,y,ink,'right',610)
  }
  rule(y+=42,true)
  type(35);text(d.observation,pad,y+=64,teal)
  type(36,false)
  for(const line of diagnosis)text(line,pad,y+=52)
  rule(y+=46,true)
  let seed=1991
  for(const ch of d.id)seed=(seed*31+ch.charCodeAt(0))>>>0
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  c.fillStyle=ink
  for(let x=pad;x<right;){
    const n=3+Math.floor(random()*4)*3
    c.fillRect(x,y+34,Math.min(right-x,n),78)
    x+=n+3+Math.floor(random()*3)*3
  }
  type(32,true,mono);text(d.status,width/2,y+166,ink,'center')
  type(29,false,mono);text(d.note,width/2,y+217,muted,'center')
  c.fillStyle='#77552a08'
  for(let i=0;i<h;i+=6)c.fillRect(0,i,width,1)
  for(let i=0;i<65000;i++){
    c.fillStyle=i%3?'#4b34150d':'#fff5e43d'
    c.fillRect(random()*width,random()*h,1.6,1.3)
  }
}
export async function download(g:Shift){
  const data=reportData(g)
  if(!data)return
  await document.fonts.ready
  const canvas=document.createElement('canvas')
  canvas.width=width
  print(canvas,data)
  const file=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('PNG')),'image/png'))
  const link=document.createElement('a')
  link.href=URL.createObjectURL(file)
  link.download='as-usual-'+data.id+'-'+(data.zh?'zh':'en')+'.png'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}

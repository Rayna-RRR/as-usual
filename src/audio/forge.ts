// Local, deterministic PCM. Each layer is a damped metal mode plus filtered friction.
// [delay, length, pitch, end pitch, level, friction, attack]
type Layer=[number,number,number,number,number,number,number?]
const repeat=(n:number,gap:number,part:Layer):Layer[]=>Array.from({length:n},(_,i)=>[part[0]+gap*i,part[1],part[2]*(1+.025*(i%3)),part[3],part[4],part[5]])
const iron=(hz:number,gain:number):Layer[]=>[
  [0,.082,hz,hz*.96,gain,.49],[.003,.043,hz*4.17,hz*4.12,gain*.43,.58],
  [.015,.055,hz*1.77,hz*1.72,gain*.39,.44],[.026,.061,hz*2.61,hz*2.64,gain*.17,.65]]
const hiss=(t:number,gain:number):Layer=>[0,t,590,140,gain,1,.027]
export const parts:Record<string,Layer[]>={
  meetings:iron(325,.38),automation:[[0,.032,1740,1610,.16,.58],[.006,.037,820,796,.15,.52]],
  approvals:[...iron(186,.52),[.032,.09,465,422,.22,.58]],
  servo:[[0,.23,189,254,.048,.43,.042],[.06,.21,497,411,.038,.58,.052],hiss(.32,.042)],
  grip:iron(490,.105),release:[[0,.08,830,590,.12,.54],hiss(.09,.09)],
  stamp:[...iron(121,.344),[0,.12,450,185,.25,.67],[.013,.15,78,55,.29,.09]],
  spring:[[0,.084,862,916,.069,.44],[.009,.12,1206,1380,.05,.48],[.018,.08,310,305,.079,.61]],
  return:[hiss(.48,.35),[.04,.32,156,344,.1,.48,.055],[.34,.09,361,112,.22,.36]],
  delivered:[...iron(216,.16),[.062,.14,1180,1130,.048,.04]],
  count:repeat(2,.024,[0,.04,840,765,.084,.6]),
  print:[...repeat(11,.039,[0,.042,380,296,.19,.47]),[0,.48,139,146,.09,.29,.035],[.458,.19,650,220,.26,.96]],
  open:iron(540,.22),close:iron(245,.26),
  disconnect:[...iron(122,.28),[.04,.56,258,43,.22,.18,.03]],
  start:[[0,.48,62,177,.18,.18,.065],...iron(175,.25)],
  stop:[...iron(105,.47),[.012,.29,312,55,.16,.4]],
  slam:[...iron(98,.7),[0,.49,109,40,.65,.1],[.008,.25,306,101,.53,.8],[.067,.48,77,55,.26,.17],[.119,.32,245,132,.11,.43]],
  paper:[hiss(.35,.23),[.08,.39,710,230,.12,.97,.045]],
  connect:[...repeat(2,.098,[0,.075,657,670,.13,.09]),[.22,.32,974,969,.11,.06],...iron(416,.17)],
  mouse:[[0,.05,1630,880,.34,.49],[.049,.077,805,469,.3,.37]],
  unlock:[...iron(394,.29),[.08,.12,168,114,.25,.51],hiss(.2,.08)],
  rail:[hiss(.46,.19),[0,.46,156,202,.09,.35,.07],...repeat(6,.058,[.05,.04,426,301,.065,.72])],
  latch:[...iron(258,.37),[.048,.11,592,438,.21,.48]],
  lift:[hiss(.59,.22),[.02,.58,205,111,.14,.39,.08],[.48,.12,173,142,.18,.42]],
  seal:[...iron(102,.38),[.008,.19,76,50,.33,.16],[.02,.11,343,223,.25,.7],[.04,.086,688,656,.11,.39]],
  deploy:[...iron(154,.57),[.034,.37,88,51,.4,.18],[.065,.20,315,336,.16,.52]],
  backlog:[...iron(315,.15),[.008,.3,761,760,.076,.09]],
  danger:[...repeat(2,.23,[0,.24,369,325,.12,.13]),...repeat(2,.23,[0,.16,746,674,.09,.21])],
  quality:[...iron(399,.16),[.14,.26,511,332,.12,.13],hiss(.19,.09)]
}
const tau=2*Math.PI
export function renderSound(ctx:AudioContext,name:string){
  const layers=parts[name],rate=ctx.sampleRate
  const length=layers?Math.max(...layers.map(a=>a[0]+a[1])):2
  const buffer=ctx.createBuffer(1,Math.ceil(rate*length),rate),data=buffer.getChannelData(0)
  let seed=705
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223|0)/2147483648)
  if(!layers){
    const [f,pace,volume]=name==='motor'?[59,1,.021]:name==='belt'?[97,8,.012]:[43,3,.018]
    let low=0
    for(let i=0;i<data.length;i++){
      const t=i/rate,angle=tau*f*t,beat=Math.cos(tau*pace*t)
      low+=.043*(noise()-low)
      data[i]=volume*(.69+.21*beat)*(Math.sin(angle+.12*beat)+.42*Math.sin(angle*2)+.22*Math.sin(angle*3)+low*(name==='motor'?1:4))
    }
  }else for(const [offset,seconds,start,end,gain,friction,attack=.0012] of layers){
    let low=0,mid=0
    const at=Math.round(offset*rate)
    for(let i=0;i<seconds*rate&&i+at<data.length;i++){
      const t=i/rate,u=t/seconds,phase=tau*t*(start+(end-start)*u*.5)
      const env=Math.min(1,t/attack)*Math.exp(-(attack>.01?2.7:6)*u)*Math.min(1,(seconds-t)*250)
      mid+=.56*(noise()-mid);low+=.08*(mid-low)
      const tone=Math.sin(phase)+.33*Math.sin(2.063*phase)+.18*Math.sin(3.83*phase)
      data[at+i]+=gain*env*((1-friction)*tone+friction*(mid-low)*2.2)
    }
  }
  for(let i=0;i<data.length;i++)data[i]=.75*Math.tanh(data[i])
  return buffer
}

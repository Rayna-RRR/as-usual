import {bolt, rect, line, path, repeat} from './parts'
import {press} from './tools'
import type {Mount} from '../../controller/timeline'

// The side cover slides into the bulkhead. A telescoping shoe locates the
// carriage under the header. The die descends behind the existing bay mask.
export const carriage =
  '<g id="socket">'+rect(1079,316,21,57,3,'black')+
    '<g id="hatch">'+rect(1079,315,22,59,3,'plate')+bolt(1088,324)+bolt(1088,365)+
    line('M1084 340h9m-9 4h9m-9 4h9','#564d40',2)+'</g></g>'+
  '<g id="shoe">'+rect(-12,306,24,72,3,'rod',2)+rect(-14,349,28,23,3,'oxblood',2)+
    rect(-14,369,28,7,2,'brass')+bolt(0,359)+'</g>'+
  '<g id="tracks">'+repeat(2,i=>rect(i?17:-25,284,8,99,2,'rod')+rect(i?16:-26,361,10,15,2,'brass'))+
    rect(-26,315,52,8,2,'steel')+'</g>'+
  '<g id="lift">'+press(4)+'</g>'+
  repeat(2,i=>'<g id="catch'+i+'">'+path('M0 0h9v22H-4v-7h4Z','brass')+bolt(4,6)+'</g>')+
  '<g id="latch">'+rect(1046,372,48,7,2,'steel')+rect(1061,371,18,8,1,'brass')+'</g>'

export function bindMount(svg:SVGSVGElement){
  const node=(id:string)=>svg.querySelector<SVGElement>('#'+id)!
  const refs=['hatch','shoe','tracks','lift','catch0','catch1','latch','insignia','press4'].map(node)
  const [hatch,shoe,tracks,lift,left,right,latch,sign,head]=refs
  const move=(el:SVGElement,x:number,y:number,sx=1)=>el.setAttribute('transform',`translate(${x} ${y}) scale(${sx} 1)`)
  let previous:Mount|undefined
  return (p:Mount)=>{
    if(previous===p)return
    previous=p
    move(hatch,21*p.hatch+p.rattle,0)
    move(shoe,1090-16*p.reach-4*p.rail,-64*(1-p.reach))
    move(tracks,1070,-71*(1-p.rail))
    move(lift,0,-137*(1-p.drop)+6*p.shock)
    move(left,1050-5*(1-p.clamp),342-15*(1-p.clamp)-94*(1-p.rail),-1)
    move(right,1090+5*(1-p.clamp),342-15*(1-p.clamp)-94*(1-p.rail))
    move(latch,57*(1-p.latch),0)
    head.setAttribute('opacity',String(Number(p.drop>0)))
    lift.style.visibility=p.drop>0?'visible':'hidden'
    sign.style.visibility=p.badge?'visible':'hidden'
    if(p.shock){
      node('spring4').setAttribute('transform',`translate(0 376) scale(1 ${1-p.shock*.33}) translate(0 -376)`)
      move(node('die4'),0,-8*p.shock)
    }
  }
}

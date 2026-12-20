import { liveMotion } from './live'
import { beatMs, type Preview } from '../../model/preview'
import { repeat, use, line, rect, disk } from './parts'

export const manualDesk='<g id="manualDesk" opacity="0">'+
  rect(680,455,98,61,5,'steel',2)+rect(686,446,84,36,2,'#fff2c7',2)+
  rect(713,442,30,8,2,'rod',1.5)+
  line('M697 457h22m-22 6h60m-60 6h43','#977a53',2)+
  '<g id="pen">'+line('M705 469l20 -30','#181411',8)+line('M709 463l16 -24','#efac3c',5)+
  line('M723 442l4 -6','#d34620',5)+'</g>'+rect(675,507,107,8,2,'plate',2)+'</g>'

const clamp = (x: number) => Math.min(1, Math.max(0, x))
const ramp = (x: number, a: number, b: number) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const pulse = (t: number, a: number, b: number, c: number, d: number) => ramp(t, a, b) - ramp(t, c, d)
const mix = (a: number, b: number, p: number) => a + (b - a) * p
type Pose = [number, number, number, number, number]
const tween = (a: Pose, b: Pose, t: number) => a.map((v, i) => mix(v, b[i], t)) as Pose
const onWheel = (angle: number): Pose => [399 + 84 * Math.cos(angle * Math.PI / 180), 456 + 84 * Math.sin(angle * Math.PI / 180), angle - 90, 1, 1]
const onBelt = (x: number): Pose => [x, 493, 0, .66, .91]

export const cargo = repeat(12, i => `<g id="cargo${i}">` + use('capsule') +
  `<g id="fault${i}" opacity="0">${line('M-9 -9L9 9M9 -9L-9 9','#b32007',4)}</g>` +
  `<g id="seal${i}">${disk(6, 0, 10, 'none', 2.5, '#d32506')}${line('M0 0L5 4L13 -5', '#c12806', 2.6)}</g>` +
  `<g id="band${i}">${rect(-21, -12, 6, 25, 1, '#007587', 0)}${line('M-21 -9h6', '#9affff', 2)}</g></g>`)

export function bindMotion(svg: SVGSVGElement) {
  const elements = new Map([...svg.querySelectorAll('[id]')].map(el => [el.id, el]))
  function attr(key: string, property: string, value: string | number) {
    const node = elements.get(key)!
    if (node.getAttribute(property) !== String(value)) node.setAttribute(property, String(value))
  }
  const pose = (key: string, x: number, y: number, r = 0, sx = 1, sy = 1) =>
    attr(key, 'transform', `translate(${x} ${y}) rotate(${r}) scale(${sx} ${sy})`)
  const show = (key: string, active: boolean) => attr(key, 'opacity', active ? 1 : 0)

  // Solve two equal links from the pedestal to the final link's pivot.
  // Both fingertips and the carried capsule use this wrist's transform.
  function arm(x: number, y: number, grip: number) {
    const px = x - 72, py = y - 45, dx = px - 637, dy = py - 474
    const h = Math.sqrt(Math.max(0, 85 ** 2 / (dx * dx + dy * dy) - .25))
    const ex = 637 + dx / 2 + dy * h, ey = 474 + dy / 2 - dx * h
    const joints = [[637, 474], [ex, ey], [px, py], [x, y]]
    for (let i = 0; i < 3; i++) {
      const [a, b] = joints[i], [c, d] = joints[i + 1]
      pose('link' + i, a, b, Math.atan2(d - b, c - a) * 180 / Math.PI, Math.hypot(d - b, c - a) / 85, 1)
    }
    pose('joint1', ex, ey)
    pose('joint2', px, py)
    pose('wrist', x, y)
    for (const i of [0, 1]) pose('finger' + i, 8 * (1 - grip), 0, 0)
    const cable = `M598 505C610 452 ${ex - 52} ${ey - 14} ${ex} ${ey - 28}S${px - 18} ${py - 30} ${px + 6} ${py - 19}L${x} ${y - 18}q26 7 9 32`
    attr('wire', 'd', cable)
    attr('cable', 'd', cable)
  }
  let playing=false
  return ({ elapsed, local, extra, live, settings, executive }: Preview,alpha:number,shift:number) => {
    if(live) {
      playing=true
      return liveMotion({pose,arm,attr,show},live,alpha,shift,settings!,executive??extra)
    }
    if(playing){
      for(let i=0;i<12;i++){
        show('cargo'+i,true)
        show('fault'+i,false)
        elements.get('cargo'+i)!.removeAttribute('data-task')
      }
      playing=false
    }
    const ticks = elapsed / beatMs
    const t = ticks % 1
    // Vary the demonstration sweep while keeping its contact points and feed order.
    const power=settings?.automation??50
    const direct=settings?.meetings===0
    const bypass=local+extra===0
    const start=.69-((settings?.meetings??1)-1)*.043
    const armEnd=.63-((settings?.automation??50)-50)*.002
    const feed = ramp(t, 0, .29), turn = ramp(t, start, 1)
    const lift = pulse(t, .32, .43, .52, .63)
    const grip = pulse(t, .25, .33, .70, .81)
    const x = 648 + 88 * (ramp(t, .34, armEnd) + 1 - ramp(t, 0, .245))
    const y = 493 - (6+power*.2) * lift
    show('manualDesk',!power)
    pose('pen',34*t,Math.sin(t*30)*3)
    if(power)arm(x,399,grip)
    else arm(659,380,0)
    pose('slide', 0, !power?-17:y - 493 - 17 * (1 - pulse(t, .17, .28, .84, .96)))
    attr('wheel', 'transform', `rotate(${direct?0:60 * turn})`)
    const stations = [848 - 16 * shift, 915 - 24 * shift, 982 - 32 * shift, 1049 - 40 * shift, 1070]
    for (let i = 0; i < 5; i++) {
      const isExtra = i === 4, active = isExtra ? extra === 1 : i < local
      const depth = active ? pulse(t, .32, .46, .54, .7) : 0
      const drop = depth * 33
      pose('press' + i, stations[i], 0, 0, isExtra ? .88 : 1, 1)
      show('lamp' + i, isExtra || active)
      pose('die' + i, 0, drop)
      attr('spring' + i, 'transform', `translate(0 376) scale(1 ${1 + drop / 32}) translate(0 -376)`)
      show('impact' + i, depth > .995)
    }
    const check = extra === 1
    const probe = check ? pulse(t, .73, .79, .83, .89) : pulse(t, .25, .33, .46, .55)
    pose('probe', 0, 0, (1 - probe) * 14 + 22)
    attr('scan', 'opacity', probe * .52)

    function place(i: number, position: Pose, stamped = false) {
      pose('cargo' + i, ...position)
      show('seal' + i, stamped)
      show('band' + i, (Math.floor(ticks) - i) % 12 === 0)
    }
    // Pocket 0 is loaded via the rear guide. The empty exit indexes to 90°.
    const inlet: Pose = [205, 455, 0, 1, .93]
    const guide: Pose = [317, 530, 32, .8, .87]
    const incoming = tween(inlet, guide, ramp(t, 0, .18))
    if(direct)place(0,tween(inlet,onWheel(390),ramp(t,.63,1)))
    else place(0, tween(incoming, onWheel(90 + 60 * turn), ramp(t, .18, .34)))
    for (let i = 1; i <= 4; i++)place(i, onWheel(90 + 60 * (i + turn)))
    for(let i=1;i<=4;i++)show('cargo'+i,!direct)
    if(!power)place(5,tween(onWheel(390),[727,493,360,.79,.91],feed))
    else place(5, feed < 1 ? tween(onWheel(390), [648, 493, 360, .79, .91], feed) : [x, y, 0, .79, .91])
    for (let i = 0; i < 4; i++) {
      show('cargo'+(6+i),!bypass)
      const from: Pose = i ? onBelt(stations[i - 1]) : [736, 493, 0, .79, .91]
      place(6 + i, tween(from, onBelt(stations[i]), feed), local > 0 && (i > 0 || t >= .46))
    }
    const inspect: Pose = [1154, 394, 29, .94, .94]
    const tray: Pose = [1264, 463, 0, .98, .94]
    // All poses vary continuously as the fifth press slides in.
    const departure = bypass?onBelt(736):tween(onBelt(stations[3]), onBelt(stations[4]), feed * extra)
    const slide = ramp(t, .56 * extra, .28 + .53 * extra)
    const roll = ramp(t, .71 + .13 * extra, .96 + .04 * extra)
    const outbound = tween(tween(departure, inspect, slide), tray, roll)
    outbound[1] += 6 * Math.sin(roll * Math.PI)
    place(10, outbound, local > 0 || (check && t >= .46))
    place(11, tween(tray, [1390, 463, 0, .98, .94], ramp(t, .62, .87)), local > 0 || check)
  }
}

import './desktop.css'
import { word } from '../../i18n'
import { cues } from '../../controller/timeline'

const pointer = `<svg viewBox="0 0 14 23" shape-rendering="crispEdges" aria-hidden="true">
  <path fill="#090908" d="M0 0h1${'v1h1'.repeat(12)}v2H8v2h1v2h1v2h1v2h-1v1H7v-1H6v-2H5v-2H4v-2H3v1H2v1H0Z"/>
  <path fill="#fffdf8" d="M1 2h1${'v1h1'.repeat(10)}v1H7v3h1v2h1v2h1v1H9v1H8v-1H7v-2H6v-2H5v-2H4v-1H3v1H2v1H1Z"/>
</svg>`
const folder = `<svg viewBox="0 0 42 34" fill="#fff4de" stroke="#090807" stroke-width="1.75" shape-rendering="crispEdges">
  <path d="M1 32V4H3V1H17V3H19V5H40V32Z"/><path d="M4 13V10H6V9H40V33H1V16" stroke-linejoin="miter"/>
</svg>`
const stack = `<svg viewBox="0 0 40 30" stroke="currentColor" fill="#fff5e3" stroke-width="2">
  <path d="M13 2h24v15H13zM8 7h24v15H8zM3 12h24v15H3zM8 19h14"/></svg>`
const words = (keys: string[]) => keys.map(k => `<span data-word="${k}"></span>`).join('')
export const backdrop = `
  <div id="desktop" aria-hidden="true">
    <div class="bar">${stack}${words(['executive', 'file', 'edit', 'view'])}</div>
    <div class="folders">${['finance', 'operations', 'compliance'].map(k => `<div>${folder}${words([k])}</div>`).join('')}</div>
    <div id="window"><div class="titlebar">${words(['windowTitle'])}<i></i><i></i></div><div id="port"></div></div>
  </div>
  <section id="machine"></section>
  <div id="menu" aria-hidden="true">${words(['duplicate', 'merge', 'budget', 'add', 'delete'])}</div>
  <div id="big">${pointer}</div>
  <div id="actions">
    <button id="lang" data-name="language"></button>
    <button id="skip" data-word="skip"></button>
    <button id="exit"><span data-word="exit"></span> <kbd data-word="esc"></kbd></button>
  </div>
  <nav id="ports">${['meetings','automation','approvals','inspection'].map((key,i)=>`<button data-station="${i}"><span data-word="${key}"></span></button>`).join('')}</nav>
  <button id="mobile-progress" hidden></button><div class="compact"><strong id="hint"></strong>
  ${['meetings','automation'].map(d=>`<div><button data-dial="${d}" value="-1">−</button><output id="mobile-${d}"></output><button data-dial="${d}" value="1">+</button></div>`).join('')}
  <div>
    <button id="less" data-dial="approvals" value="-1">−</button><output id="number"></output><button id="more" data-dial="approvals" value="1">+</button>
  </div><div><button id="mobile-start"></button><button id="mobile-print"></button></div><button id="mobile-tasks"></button><button id="mobile-lang" data-name="language"></button></div>`

const progress = (t: number, start: number, length: number) => {
  const s = Math.min(1, Math.max(0, (t - start) / length))
  return s * s * (3 - 2 * s)
}
const mix = (from: number, to: number, f: number) => from + (to - from) * f
export function executive() {
  const find = (s: string) => document.querySelector<HTMLElement>(s)!
  const portElement = find('#port')
  const machine = find('#machine'), rig = find('.rig'), menu = find('#menu'), big = find('#big')
  const budget = find('#menu [data-word="budget"]'), add = find('#menu [data-word="add"]')
  const small = find('#small')
  small.innerHTML = pointer
  function origin(e?: MouseEvent) {
    const box = rig.getBoundingClientRect()
    const mouse = e && (e.detail || e.type==='pointerdown') && (e as PointerEvent).pointerType !== 'touch' && (e.currentTarget as Element | null)?.id !== 'mobile-tasks'
    const x = mouse ? (e.clientX - box.x) * 1600 / box.width : 523
    const y = mouse ? (e.clientY - box.y) * 900 / box.height : 691
    small.style.left = x + 'px'
    small.style.top = y + 'px'
  }
  function frame(ms: number, reduced: boolean) {
    const t = reduced && ms>=cues.shrink && ms<cues.return ?
      (ms<cues.menu?cues.menu-1:ms<cues.budget?cues.menu:ms<cues.moveDown?cues.budget:cues.approval) : ms
    const inFilm = ms >= 0 && ms < cues.end
    const zoom = inFilm ? (reduced ? Number(ms>=cues.shrink && ms<cues.return) : progress(t, cues.shrink, cues.menu - cues.shrink) - progress(t, cues.return, 1880)) : 0
    const w = innerWidth, h = innerHeight
    const port = portElement.getBoundingClientRect()
    const scale = Math.min(w / 1600, h / 900)
    const x = mix(0, port.left, zoom), y = mix(0, port.top, zoom)
    const width = mix(w, port.width, zoom), height = mix(h, port.height, zoom)
    const size = mix(scale, Math.min(port.width / 1600, port.height / 900) * 1.133, zoom)
    const compact = matchMedia('(max-aspect-ratio: 4/5)').matches
    const top = y + (height - 900 * size) / 2 - 10 * size * zoom - (compact ? 118 * (1 - zoom) : 0)
    rig.style.transform = `translate(${x + (width - 1600 * size) / 2 - 13 * size * zoom}px,${top}px) scale(${size})`
    machine.style.clipPath = zoom ? `inset(${y}px ${w - x - width}px ${h - y - height}px ${x}px)` : 'none'
    big.hidden = !inFilm || ms<(reduced?cues.shrink:cues.connect) || ms>=cues.return+(reduced?0:260)
    find('#desktop').style.visibility=zoom?'visible':'hidden'
    menu.style.visibility = inFilm && t >= cues.menu && t < cues.return ? 'visible' : 'hidden'
    if (!inFilm) {
      budget.classList.remove('selected')
      add.classList.remove('selected')
      return
    }
    budget.classList.toggle('selected', t >= cues.budget && t < cues.moveDown)
    add.classList.toggle('selected', t >= cues.approval && t < cues.return)
    const a = budget.getBoundingClientRect(), b = add.getBoundingClientRect()
    const entry = progress(t, cues.connect, 1150), move = progress(t, cues.menu, cues.budget - cues.menu)
    const press = progress(t, cues.click, 95) - progress(t, cues.click + 110, 150)
    const grab = progress(t, cues.connect+1150, 140) - progress(t, cues.connect+1420, 190)
    const originX = x + width * .92, originY = y + height * .065 + grab * 4
    const px = mix(originX, b.right - b.width * .145, move)
    const py = mix(mix(-h * .46, originY, entry), mix(a.y + a.height * .42, b.y + b.height * .42, progress(t, cues.moveDown, 500)), move)
    big.style.transform = `translate(${px}px,${py}px) scale(${1 - press * .105 - grab * .055})`
    big.style.opacity = String(1 - progress(t, cues.return, 260))
    small.style.opacity = String(reduced?Number(zoom>0):Number(ms>=cues.connect)*(1-progress(t,cues.return+1370,490)))
  }
  function localize() {
    for (const sel of ['#lang', '#mobile-lang']) find(sel).textContent = word('chinese') + ' / ' + word('english')
  }
  return { origin, frame, localize }
}

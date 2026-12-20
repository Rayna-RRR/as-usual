import { bolt, disk, group, label, line, oval, path, rect, repeat, shadow } from './parts'

function dial(x: number, key: string, id: number) {
  const active = id === 2
  return group(x, 690,
    repeat(17, i => group(0, 0, line(`M0 -33V-${i % 4 === 0 ? 42 : 38}`, '#1e170d', i % 4 === 0 ? 2 : 1.4), -130 + i * 16.25)) +
    `<g id="head-${id}">` + shadow(oval(0, 9, 29, 25, 'dial', 2)) +
    repeat(25, i => {
      const t = (i - 12) * Math.PI / 26
      const u = 28 * Math.sin(t), v = 22 * Math.cos(t)
      return line(`M${u} ${v}v9`, '#8f6736', 1.4) + line(`M${u + .9} ${v}v9`, '#ffe1a1', .9)
    }) + oval(0, 0, 28.7, 22.5, 'ivory', 2) + oval(0, 0, 26.8, 21.3, 'none', 1.8, '#fffdf0') +
    `<g id="needle-${id}">${line('M0 -27V-12', '#100f0c', 3.2)}</g>` +
    `<text text-anchor="middle" y="7" font-size="${active ? 20 : 15}" id="dial-${id}" fill="${active ? '#15120b' : '#63503a'}"></text></g>` +

    label(0, 57, key, 15.5))
}
function counter(x: number, key: string, index: number) {
  return group(x, 707, label(0, -32, key, 16) + rect(-67, -23, 134, 48, 4, 'plate') +
    rect(-64, -20, 128, 41, 2, '#100e0c', 2) + repeat(5, i => group(i * 24 - 48, 0,
      rect(-12, -16, 24, 34, 1, 'digit', 1, '#050503') +
      `<text class="figure" fill="#fff8e8" font-size="30" text-anchor="middle" y="11" id="count-${index}-${i}"></text>` +
      line('M-11 0H11', '#0009', 1) + line('M-11 1H11', '#fff2', .7))))
}
function emergency() {
  return group(1145, 700, shadow(oval(0, 3, 37, 25, 'plate', 1.8)) + oval(0, 1, 34, 23, 'none', 1, '#ffeed2') +
    bolt(-28, 0) + bolt(28, 0) + bolt(0, 18) + oval(0, 1, 21, 14, 'black') +
    '<g id="plunger">'+path('M-24 -20V-5A24 16 0 0 0 24 -5V-20Z', 'red', 2) +
    oval(0, -20, 25, 18, 'button', 2) + oval(0, -21, 22.5, 15.6, 'none', 1.4, '#ffbb92') +
    line('M-19 -25Q-14 -37 6 -35', '#fffde3', 2) + '</g>'+label(-8, 47, 'emergency', 15.5))
}
function printer() {
  return group(1285, 701,
    shadow(path('M-72 -39H57Q64 -39 65 -33L79 31Q81 39 74 39H-61Q-67 39 -68 32L-79 -31Q-80 -39 -72 -39Z', 'plate', 2)) +
    line('M-74 -10H68M-75 -12L-79 -34Q-79 -39 -70 -39H58', '#fff3da', 2) +
    rect(-55, -15, 113, 30, 2, 'black') + rect(-53, -11, 108, 20, 3, 'steel') +
    bolt(-69, -31) + bolt(55, -31) + bolt(-59, 30) + bolt(68, 30) +
    '<g id="feed-slip">'+shadow(path('M-50 -25H43L58 46' + repeat(10, () => 'l-5 -4 -5 4') + 'Z', 'ivory', 1.5)) +
    label(3, 3, 'receipt', 15) + line('M-29 14H35')+'</g>')
}
export function panel() {
  return line('M583 662L580 748M754 667V748M916 667L918 748M1079 667L1084 748', '#453321', 1.7) +
    dial(290, 'meetings', 0) + dial(402, 'automation', 1) + dial(514, 'approvals', 2) +
    counter(672, 'delivered', 0) + counter(835, 'reworked', 1) + counter(998, 'pending', 2) + emergency() + printer() +
    group(1332, 212, shadow(disk(0, 1, 19, 'rim')) + disk(0, 0, 14, 'plate') + disk(0, 0, 11, '#171511') +
      `<g id="toggle">${rect(-5, -27, 10, 29, 5, 'rod')}${disk(0, -26, 6, 'boltMetal')}</g>`) +
    `<text x="1297" text-anchor="end" y="219" font-size="20"><tspan id="zh" data-word="chinese"/><tspan fill="#775f43"> / </tspan><tspan id="en" data-word="english"/></text>`
}

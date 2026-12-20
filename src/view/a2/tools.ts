import { bolt, disk, group, line, oval, path, rect, repeat } from './parts'
function link(index: number) {
  return `<g id="link${index}">` + rect(-14, -10, 113, 32, 16, '#080b0b', 2) +
    rect(-14, -16, 113, 32, 16, '#006475', 2) + rect(-14, -19, 113, 30, 15, 'cyan', 1.8, '#001214') +
    line('M8 -16H72', '#62faff', 1.8) + line('M16 9H72', '#008695', 2) +
    disk(0, 0, 15, 'piston', 2) + disk(0, 0, 9, 'boltMetal', 1.6) + line('M-5 -5L1 2', '#fff', 1) + '</g>'
}
export function robot(cargo: string) {
  return `<g id="robot">
    <path id="cable" fill="none" stroke="#080707" stroke-width="11"/>
    <use href="#cable" stroke-width="7" style="stroke:#55493b"/>
    <path id="wire" fill="none" stroke="#eed8b8" stroke-dasharray="1 2.5" stroke-width="5"/>
    ${link(2)}${link(1)}${link(0)}
    ${[1, 2].map(i => `<g id="joint${i}">` + disk(0, 0, 14, 'cyan', 1.8) + disk(0, 0, 8, 'boltMetal', 1.5) + line('M-5 -4L1 2', '#fff', 1) + '</g>').join('')}
    ${group(637, 474,
    rect(-34, 26, 68, 21, 6, 'piston', 2) + oval(0, 27, 34, 7, 'cyan') +
    path('M-21 29V0A21 21 0 0 1 21 0V29Q0 33 -21 29Z', 'piston', 2) +
    disk(0, -1, 21, 'cyan', 2) + disk(0, 0, 12, 'boltMetal', 2) + line('M-7 -6L2 4', '#fff', 1.4))}
    ${cargo}
    <g id="wrist">
      ${rect(-10, 6, 20, 29, 3, 'rod', 2)}
      <g id="slide">${rect(-14, 23, 28, 8, 1, 'steel')}
      ${[-1, 1].map((side, i) => `<g transform="scale(${side} 1)"><g id="finger${i}">` +
      path('M7 37L34 57V82L28 90L24 78V62L4 48Z', 'plate', 2) +
      line('M10 41L32 59V77', '#fff7e0', 1.5) + rect(24, 77, 5, 13, 1, 'gold') + '</g></g>').join('')}
      ${rect(-17, 30, 34, 20, 3, 'plate', 2)}${bolt(-9, 40)}${bolt(9, 40)}
      </g>
      ${disk(0, 0, 14, 'cyan', 2)}${disk(0, 0, 7, 'boltMetal')}
    </g>
  </g>`
}
export function press(index: number) {
  const extra = index === 4
  return `<g id="press${index}">` +
    rect(-21, 328, 42, 41, 6, 'steel', 2) + rect(-12, 344, 24, 80, 1, 'rod') +
    `<g id="spring${index}">` + repeat(4, i => group(0, 382 + i * 8,
      rect(-14, -3, 28, 7, 3, 'steel', 1.1), -9)) + '</g>' +
    `<g id="die${index}">` + rect(-16, 405, 32, 16, 3, 'red', 2) +
    path('M-23 416H23L27 422H-27Z', 'pad', 1.5) +
    rect(-27, 421, 54, 19, 3, 'pad', 1.8) + rect(-25, 439, 50, 4, 1, '#1a1510', 1) +
    line('M-24 424H24', '#ffbe82', 1.5) +
    `<path id="impact${index}" d="M-31 439l-6 -5m6 10h-6m68 -5 6 -5m-6 10h6" stroke="#ffd577" stroke-width="2.6"/></g>` +
    rect(-16, 324, 32, 51, 4, extra?'oxblood':'red', 2) +
    line('M-11 330V370', '#fff2c9', 2) + line('M13 331V368', '#ff6d3f', 1.5) +
    rect(-22, 319, 44, 9, 2, 'red', 1.7) +
    (extra ? rect(-19,330,38,42,3,'brass',1.5)+rect(-16,333,32,36,2,'#691509',1.2)+
      '<g id="insignia">'+path('M-10 343L0 336L10 343L0 340Z','brass',.6)+
      '<text fill="#ffe6a1" font-size="23" y="365" text-anchor="middle" data-word="plusOne"></text></g>' : '') +
    `<g id="lamp${index}">${disk(0, 324, 5, 'pilot', 1)}${disk(0, 324, 9, '#ffeb4b33', 0)}</g></g>`
}

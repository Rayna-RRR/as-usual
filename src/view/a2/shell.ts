import { bolt, disk, group, label, line, oval, path, rect, repeat, shadow } from './parts'

function exteriorPipe() {
  return rect(-2000, 406, 2207, 94, 2, 'tube', 2) + rect(4, 426, 166, 8, 5, '#fffdf6', 0) +
    rect(179, 397, 35, 116, 8, 'steel', 2) + bolt(189, 409) + bolt(189, 501)
}
function vents() {
  return repeat(22, i => {
    const x = 306 + i * 16, d = 32 - i * .98
    return path(`M${x} 143l${d} -20h8l-${d} 20z`, '#191612', 1.3, '#fffbe6') +
      line(`M${x + 2} 143l${d} -20`, '#715d43', 2)
  })
}
const mirror = (body: string) => `<g transform="translate(1600 0) scale(-1 1)">${body}</g>`
export function housing() {
  const half = exteriorPipe() + path('M212 790l4 25q32 11 61 0l5 -25Z', 'black', 2)
  return repeat(15, i => `<g opacity=".08">${oval(800, 818, 656 - i * 19, 10 - i * .55, '#271a0d', 0)}</g>`) +
    half + mirror(half) +
    path('M215 157L275 119Q285 112 299 112H1301Q1315 112 1325 119L1385 157Z', 'top', 2.6) +
    line('M222 154L280 119Q289 115 301 115H1299Q1311 115 1320 119L1378 154', '#fffefa', 2.5) +
    vents() + mirror(vents()) +
    path('M198 650V192Q198 153 234 153H1366Q1402 153 1402 192V650L1434 755V783Q1434 801 1415 801H185Q166 801 166 783V755Z', 'enamel', 2.8) +
    line('M216 158Q220 154 236 154H1365Q1377 154 1384 158', '#a91505', 3) +
    line('M205 647V195Q205 166 235 166H1365Q1395 166 1395 195V647', '#fffcf1', 3) +
    path('M199 649H1401L1433 755Q1433 763 1420 764H180Q167 764 167 755Z', 'base', 0) +
    path('M168 756Q170 765 184 764H1416Q1430 765 1432 756V784Q1432 799 1416 799H184Q168 799 168 784Z', 'lip', 0) +
    line('M205 650L176 751Q173 763 191 763H1409Q1427 763 1424 751L1395 650', '#fffaf0', 3.4) +
    line('M200 649H1400M235 649L200 760V798M1365 649L1400 760V798', '#78583a', 1.6) +
    line('M172 759V783Q172 795 186 795H1414Q1428 795 1428 783', '#ffeecb', 2) +
    shadow(rect(227, 186, 384, 49, 7, 'plate', 2)) +
    rect(230, 189, 378, 42, 5, 'none', 1, '#fff7e7') + bolt(236, 195) + bolt(236, 225) + bolt(601, 195) + bolt(601, 225) +
    label(250, 218, 'brand', 19, '#0c0b09', 'start') + line('M459 194v32','#564834',1) +
    label(525, 209, 'serial', 15) + label(525, 226, 'made', 14) +
    line('M476 221h25m48 0h25','#473829',1) +
    rect(230, 256, 1140, 378, 24, '#fffaeb', 0) + rect(232, 257, 1136, 375, 23, 'rim', 2) +
    rect(242, 267, 1116, 355, 14, '#110f0c', 1.5, '#ffefd1') + rect(245, 269, 1110, 350, 11, 'dark') +
    path('M266 618l21 -19H1333L1350 618Z', 'black', 1) +
    path('M1244 617L1354 478V606Q1354 618 1345 618Z', '#282624', 0) +
    [265, 1335].map(x => oval(x, 455, 15, 55, 'plate') + oval(x, 455, 10, 46, '#080807') + oval(x, 455, 9, 45, 'black', 1, '#574837')).join('')
}
export function framing() {
  const divider = (x: number) => rect(x - 5, 269, 10, 350, 0, 'steel', 1.6) + line(`M${x - 3} 274v341`, '#f8ebce', 1.2)
  return [536, 800, 1103].map(divider).join('') +
    [[245, 531, 393, 'meetings'], [541, 795, 670, 'automation'], [805, 1098, 951, 'approvals'], [1108, 1355, 1232, 'inspection']].map(([l, r, c, k], i) =>
      rect(+l, 269, +r - +l, 46, 3, '#262524', 1.5, '#090807') +
      line(`M${+l + 4} 271H${+r - 4}`, '#47443f') +
      group(+c, 292, disk(0, 0, 12.5, 'none', 2, '#fffaea') + `<text text-anchor="middle" fill="#fffaea" font-size="18" y="6">${i + 1}</text>` + label(22, 7, String(k), 19, '#fffaea', 'start'))).join('') +
    [536, 800, 1103].map(x => group(x, 580, rect(-9, -18, 18, 36, 3, 'steel', 1.5) + line('M-7 -16V17', '#fff8e9'))).join('')
}

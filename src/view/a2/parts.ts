// A2 uses a 1600 × 900 drafting grid. Shared finishes and fasteners.
export const repeat = (n: number, draw: (i: number) => string) => Array.from({ length: n }, (_, i) => draw(i)).join('')
export const group = (x: number, y: number, body: string, angle = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${angle})">${body}</g>`
export const paint = (color: string) => color.startsWith('#') || color === 'none' ? color : `url(#${color})`
export const rect = (x: number, y: number, w: number, h: number, r: number, fill: string, s = 1.6, line = '#17130e') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${paint(fill)}" stroke="${line}" stroke-width="${s}"/>`
export const path = (d: string, fill: string, s = 1.6, line = '#17130e') =>
  `<path d="${d}" fill="${paint(fill)}" stroke="${line}" stroke-width="${s}"/>`
export const line = (d: string, col = '#17130e', w = 1.5) => path(d, 'none', w, col)
export const oval = (x: number, y: number, rx: number, ry: number, fill: string, s = 1.6, col = '#17130e') =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${paint(fill)}" stroke="${col}" stroke-width="${s}"/>`
export const disk = (x: number, y: number, r: number, fill: string, s = 1.6, col = '#17130e') => oval(x, y, r, r, fill, s, col)
export const use = (id: string, x = 0, y = 0) => `<use href="#${id}" x="${x}" y="${y}"/>`
export const label = (x: number, y: number, key: string, size: number, fill = '#100f0c', anchor = 'middle') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${fill}" font-size="${size}" data-word="${key}"></text>`
export const bolt = (x: number, y: number) => use('bolt', x, y)
export const shadow = (s: string) => `<g filter="url(#shadow)">${s}</g>`
function gradient(id: string, colors: string, axis = 'y') {
  const stops = colors.split(' ')
  const tag = axis === 'r' ? 'radialGradient' : 'linearGradient'
  const dir = axis === 'r' ? 'fx="26%" fy="20%"' : axis === 'y' ? 'x2="0" y2="1"' : axis === 'x' ? 'x2="1" y2="0"' : 'x2=".84" y2="1"'
  return `<${tag} id="${id}" ${dir}>` + stops.map((part, i) => {
    const [color, p] = part.split(':')
    return `<stop offset="${p ?? i / (stops.length - 1)}" stop-color="#${color}"/>`
  }).join('') + `</${tag}>`
}
export const finishes = [
  ['enamel', 'b88e5e ffe8c2:.009 fff3d7:.024 fce4c0:.07 ffeac8:.33 ffe6bf:.83 f2d0a0:.993 b18b62', 'x'],
  ['top', 'fff9e2 fbe3bf:.3 ffeacb'],
  ['base', 'f2d3a6 ffe9c4:.17 ffeccd:.8 f8d9ae'],
  ['lip', 'ae895d f0ce9e:.01 fbe2bb:.05 ecc99b:.93 bc9563'],
  ['plate', '746858 e1d8c6:.08 fffcf3:.25 b3a796:.48 ded6c6:.6 8e8273', 'd'],
  ['rim', '0e0b09 d6cabc:.05 6f5f4d:.1 fff7e5:.17 a6947e:.23 4d4135:.37 fef6e6:.5 847668:.61 cfc2ad:.7 514737:.83 fff7e0:.96 392f25', 'd'],
  ['steel', '373027 b7ad9c:.09 fffbf1:.18 c8bead:.32 a39684:.55 736858:.71 d5c7b1:.84 fef8ec:.91 5d5348'],
  ['rod', '28211d 928270:.1 fff6e1:.23 fffdf6:.31 827666:.42 39322a:.64 6a5f51:.72 fff3d9:.88 2c2520', 'x'],
  ['tube', '686055 cec4b6:.065 ffffff:.19 fcf9ef:.25 c9bdad:.64 fcf8ee:.78 726b5f:.91 fffcf4'],
  ['boltMetal', 'ffffff f1e6d0:.29 928372:.66 d0c2ac:.83 544536', 'r'],
  ['dark', '292724 0a090a:.5 141311:.83 312e2a', 'd'],
  ['black', '090809 45433d:.28 151411:.58 020101:.88 4c453a', 'x'],
  ['dial', 'b3844b eac68c:.1 fff2ce:.24 f8d699:.5 c99c5b:.88 6b4c2d', 'x'],
  ['ivory', 'fff7d9 ffe6ba:.76 f1ca8f', 'r'],
  ['digit', '0d0c0b 302f2c:.35 151513:.52 010101:.88 302d2a'],
  ['red', '590700 e21300:.08 ff3209:.17 ffa580:.22 ff4214:.28 ff1900:.5 e81200:.64 900900:.83 ff3513:.96 6e0300', 'x'],
  ['oxblood','390b06 8b1a0e:.12 ff7751:.19 c1270c:.29 951606:.57 570c05:.84 c7381c','x'],
  ['brass','75542d dba960:.16 ffe8a4:.28 b1874f:.54 856039:.81 eeca83'],
  ['pad', 'ffffcb ff5026:.09 ff2303:.27 f42a08:.81 870800:.91 4f0b02'],
  ['button', 'fff5ce ff7d48:.22 ff3213:.54 ec1202:.85 960601', 'r'],
  ['cyan', '003a4a 008198:.11 44ffff:.18 00d7eb:.24 00bfd6:.58 00a6c0:.86 005967'],
  ['piston', '003b43 00c9db:.12 95ffff:.23 00c2d6:.39 00a4bb:.75 005971:.89 0febff', 'x'],
  ['gold', '563000 ffe868:.09 b27800:.17 ffae00:.27 fff2a2:.34 986204:.45 452501:.68 a06400:.78 ffe445:.91 5e3200'],
  ['glass', '764100 ffc400:.12 fffd99:.19 ff9900:.28 b86900:.59 ff9900:.86 c56e00:.93 ffd000'],
  ['vellum', 'bd7109 f7c055:.14 fffff4:.27 fff3b7:.54 f8c562:.88 b86d00'],
  ['pilot', 'fffeef ffffc3:.17 ffe22a:.52 ff6300', 'r']
].map(([id, c, a]) => gradient(id, c, a)).join('') + `
<filter id="shadow" x="-30%" y="-30%" width="170%" height="180%" color-interpolation-filters="sRGB">
  <feDropShadow dx="2" dy="4" stdDeviation="2" flood-color="#130e08" flood-opacity=".52"/>
</filter>
<g id="bolt">${disk(0, 1, 4, '#4a3e32', .8)}${disk(0, 0, 3.6, 'boltMetal', .9)}${line('M-1.8 1.4L1.8 -1.4', '#41362b', 1.2)}</g>
<g id="hub">${disk(0, 2, 11, '#080807', 1)}${disk(0, 0, 10, 'plate', 1)}${disk(0, 0, 6, 'boltMetal', 1)}${line('M-2 -3L2 3', '#5b5044', 1.6)}</g>
<g id="lock">${path('M-4 1V-3A4 4 0 0 1 4 -3V1', 'none', 2)}${rect(-6, 0, 12, 9, 1, '#17130e', 0)}${disk(0, 4, 1.7, '#f5dcad', 0)}</g>`

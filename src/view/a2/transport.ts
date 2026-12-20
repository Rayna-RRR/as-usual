import { bolt, disk, group, line, oval, path, rect, repeat, shadow, use } from './parts'

// Center of a capsule is the registration point for the claw, belt and dies.
export function capsule() {
  const cap = oval(31, 0, 9, 18, 'gold', 1.4, '#251400') + oval(32, 0, 6.4, 15, 'gold', 1, '#ffc600') +
    oval(32, 0, 4.4, 12, 'gold', 1, '#5b3000') + line('M32 -10Q36 -4 33 9', '#b67e09', 1.5)
  return `<g id="capsule">` +
    rect(-36, -19, 72, 38, 8, 'glass', 1.8, '#1e1100') +
    rect(-20, -14, 40, 28, 5, 'vellum', .9, '#c07600') +
    repeat(7, i => rect(-11 + i * 3.4, -6, 1 + i % 2, 7, 0, i < 3 ? '#ce8e4d' : '#d93508', 0)) +
    repeat(10, i => rect(-11 + i * 2.4, 4, 1, 4, 0, '#a86434', 0)) +
    cap + `<g transform="scale(-1 1)">${cap}</g>` +
    line('M-24 -14Q-28 3 -24 15M24 -14Q28 0 24 15', '#4a2800', 2) +
    line('M-27 -14Q-31 3 -27 15M27 -14Q31 0 27 15', '#ffdd2e', 1.6) +
    line('M-30 -16H30M-30 16H30', '#ffde49', 1) + line('M-30 -11H29', '#fffee9', 2) +
    line('M-21 11H21', '#ffcf6b', 1.4) + '</g>'
}
export function drum() {
  return group(399, 456,
    shadow(path('M-82 146L-48 64H48L77 146Z', 'plate', 2)) +
    rect(-84, 146, 164, 9, 2, 'steel') + bolt(-65, 135) + bolt(58, 135) +
    disk(1, 5, 120, '#090808', 1) + disk(0, 0, 120, 'rim', 2) + disk(0, 0, 114, 'dark', 2, '#fff4db') +
    disk(0, 0, 106, 'black', 2, '#766550') + disk(0, 0, 96, '#322719', 2, '#19150f') +
    disk(0, 0, 75, '#161310', 10, '#66431b') + disk(0, 0, 61, 'dark', 4, '#090908') +
    `<g id="wheel">${repeat(6, i => group(0, 0,
      path('M0 -9L97 -6L105 5L0 9Z', 'steel', 2) + line('M25 -6L93 -4', '#fff3d9') + group(73, 42, rect(-37, -16, 74, 32, 9, 'black', 2, '#56482c') + line('M-30 -13h60', '#b99247', 1.6), -60), i * 60))}</g>` +
    disk(0, 0, 27, 'rim', 2) + disk(0, 0, 24, 'plate', 1) + disk(0, 1, 12, 'boltMetal', 1.7) +
    line('M-6 -5Q0 -11 6 -5', '#fff9ea', 1.4) +
    line('M-99 51A111 111 0 0 1 76 -81M102 -44A110 110 0 0 1 -39 104', '#fff9e1', 2) +
    line('M67 -118Q93 -105 109 -83', '#fff8e7', 3.5) + path('M114 -75L101 -82L112 -90Z', '#fff8e7', 0))
}
export function conveyor(x: number, w: number) {
  return group(x, 521, shadow(rect(2, -20, w - 4, 43, 11, 'steel', 2)) +
    path(`M1 3l14 -22H${w - 15}l14 22Z`, 'plate') +
    repeat(14, i => line(`M${16 + i * (w - 32) / 13} -18l${i * 1.6 - 10} 20`, '#30281f', 1.8)) +
    rect(0, 1, w, 27, 13, 'steel', 2) + rect(4, 5, w - 8, 19, 9, '#211e19') +
    repeat(w > 260 ? 5 : 4, i => use('hub', 14 + i * (w - 28) / (w > 260 ? 4 : 3), 14)))
}
export function rework() {
  const pipe = 'M460 520V545Q460 580 504 580H1114Q1151 580 1151 547V418'
  return line(pipe, '#060404', 35) + line(pipe, '#efe1c6', 31) + line(pipe, '#260a07', 28) + line(pipe, '#a00a02', 25) +
    line(pipe, '#280907', 18) + line(pipe, '#fc1603', 12) + line(pipe, '#ff4b23', 7) +
    line('M453 523V545Q453 575 503 575H1111Q1145 575 1145 547V418', '#fffce8', 3) +
    [554, 1084].map(x => group(x, 580, rect(-9, -20, 18, 40, 3, 'steel', 1.6) + bolt(0, -15) + bolt(0, 15))).join('') +
    rect(1129, 413, 42, 48, 5, 'rod', 2)
}
export function inspection() {
  return path('M1168 310V340L1215 367L1239 370V310Z', 'plate', 2) +
    line('M1176 315V337L1214 359', '#fff8e3', 1.4) + bolt(1181, 335) +
    group(1225, 360, `<g id="probe">` +
      path('M-32 -11L-51 51H-23L-6 2Z', 'black') +
      path('M-38 -18L-60 21L-26 7L-18 -8Z', 'plate') +
      rect(-8, -9, 16, 75, 8, 'plate') + bolt(0, 57) +
      rect(-39, 38, 24, 7, 2, 'rod') + `<path id="scan" d="M-39 44L-52 82H-8L-15 44" fill="#49ffed" opacity="0"/>` +
      '</g>' + use('hub')) +
    path('M1102 381l107 60 -9 18 -98 -55Z', 'plate', 2) + line('M1104 383l103 59', '#fffee8', 2) +
    path('M1190 468H1320L1338 482V503H1208L1190 486Z', 'steel', 2) +
    path('M1195 470H1317L1331 481H1208Z', '#15130f') +
    rect(1207, 481, 131, 22, 1, 'plate') + line('M1208 483H1336', '#fff6e4') + bolt(1330, 493)
}

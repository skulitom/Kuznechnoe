import { addKitchenArt } from './kitchenArt.js'
import { addGroceries, addPlaythings, addSnacks, addTreats } from './groceryArt.js'
import { cassettes } from './tapeList.js'

// Opaque enamel, paper labels and a little light from the upper left.
// All the paint is local to each picture, even when one item appears twice.
const ink = '#28333a', iron = '#48575a', steel = '#b2c3c3', ivory = '#fff2cc', light = '#fffce8'
const mint = '#83cbb1', pine = '#38766c', brass = '#efa94a', red = '#e1583f', blue = '#508da4'
const shape = (fill, d, edge = ink) => `<path d="${d}" fill="${fill}" stroke="${edge}"/>`
const paint = (fill, d) => shape(fill, d, 'none')
const line = (stroke, d, width = 1.5) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}"/>`
const dot = (x, y, r, fill, edge = 'none') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${edge}"/>`
const box = (x, y, w, h, r, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${ink}"/>`
const turn = (a, art) => `<g transform="rotate(${a} 24 24)">${art}</g>`
const repeat = (values, draw) => values.map(draw).join('')
const pictures = new Map()
function add(ids, art) {
  for (const id of ids.split(' ')) pictures.set(id, art)
}

// Small silhouettes only. A clue should first be legible in Inspect.
add('papers', turn(-5, shape('#c57a38', 'M4 39V10Q4 7 7 7H19L23 11H41Q44 11 44 14V39Z') +
  turn(8, box(10, 7, 29, 26, 1, '#abd6cf')) + box(8, 12, 31, 23, 1, ivory) +
  shape('#efb558', 'M2 18H46L43 40Q43 42 40 42H8Q5 42 5 40Z') + line('#ffdc83', 'M5 20H43', 2) +
  box(14, 25, 20, 9, 1, ivory) + line('#8d6750', 'M18 29H30')))
const paperInk = '#3a5c6f', stampInk = '#be523c'
add('printout', turn(-7, shape('#fffdf6', 'M8 4H32L40 12V44H8Z') +
  shape(steel, 'M32 4V12H40Z') + line(ink, 'M13 11H24M13 18H33M13 22H28M13 26H33M13 30H23') +
  line(steel, 'M13 37H33M35 16v2M35 24v2M35 32v2')))
add('fax earnings mail receipt workOrder waybill counterfoil', turn(6,
  shape(ivory, 'M10 4H38V44L33 41L28 44L24 41L19 44L14 41L10 44Z') +
  line(paperInk, 'M15 11H33M15 16H33M15 21H26', 2) + turn(-17, line(stampInk, 'M13 27H31V35H13ZM17 31H27', 2))))
add('envelope duplicate reply', turn(-7, box(3, 10, 42, 29, 2, '#ffe2a7') +
  line('#a4754a', 'M4 37L22 21H26L44 37') + shape(light, 'M3 11H45L24 28Z') + dot(24, 26, 4, red, '#8a4237')))
add('freight railTicket luggageTag benchTicket coupons', turn(-20,
  shape('#ffbd79', 'M3 11H45V19A5 5 0 0 0 45 29V37H3V29A5 5 0 0 0 3 19Z') +
  line(stampInk, 'M31 12V15M31 19V22M31 26V29M31 33V36', 2) + line(ink, 'M11 19H25M11 24H22M11 29H18', 2)))
add('postmarks summitPass impressions carbonCopy', turn(-9,
  box(7, 6, 34, 36, 2, '#c2e2dd') + dot(24, 23, 12, 'none', paperInk) +
  line(paperInk, 'M24 15L26 21H33L27 25L29 31L24 27L19 31L21 25L15 21H22Z') + line(stampInk, 'M28 34L43 29M28 38L43 33', 2)))
add('summitSketch summitCopy tracing-air tracing-call tracing-ice tracing-shift', turn(7,
  box(4, 9, 40, 30, 1, light) + shape('#91b6c7', 'M7 34L18 19L23 26L28 21L41 34Z', paperInk) +
  dot(33, 16, 3, brass) + paint('#dfc786', 'M17 6H30V12H17Z')))
add('rubbing meterStrip', turn(-8, box(3, 10, 42, 28, 2, ivory) +
  line(paperInk, 'M7 15H19M7 33H41') + line(stampInk, 'M6 25H15L18 20L23 31L27 15L31 25H42', 2)))
add('calendarLeaf', turn(-4, box(7, 5, 34, 38, 2, light) + paint(red, 'M8 6H40V14H8Z') +
  line(stampInk, 'M13 23L18 18V36M30 18L24 30H36M32 24V36', 3)))
add('ownerNote catStrip', turn(8, box(5, 7, 38, 34, 2, '#ffe49f') +
  shape('#cb8c53', 'M12 14L19 19Q24 17 29 19L36 14V29Q24 41 12 29Z') +
  line(ink, 'M18 24V26M30 24V26M23 28H25', 2)))

const barrel = shape(iron, 'M5 30 9 16Q10 13 12 13V8Q12 5 20 6L21 15Q24 17 23 23L22 33Z') +
  paint('#72837a', 'M7 27 11 16 15 15 12 26Z') + line(steel, 'M12 11H20M10 16H14') +
  dot(13, 32, 10, iron, ink) + dot(13, 32, 7.2, '#65a7c2', ink) + dot(14, 33, 5.6, '#243e57') +
  line('#c3f9ff', 'M8 31Q9 27 13 27', 2.5) + dot(16.5, 34.5, 1, '#f6af68')
add('lens', turn(-7, box(15, 17, 18, 11, 4, iron) + barrel +
  `<g transform="translate(48) scale(-1 1)">${barrel}</g>` + dot(24, 22, 3.4, steel, ink) + dot(24, 22, 1.4, ink)))

// The brass needle and the little TV share the same two-piece mint moulding.
const casework = box(5, 11, 40, 31, 6, pine) + box(3, 9, 39, 30, 5, mint) +
  line('#dbf6d2', 'M5 15Q5 11 9 11H35', 2) + line(pine, 'M7 37H38')
const dial = (x, y, r) => dot(x, y + 1, r, pine) + dot(x, y, r, ivory, ink) +
  line('#916439', `M${x} ${y}l${r * .5} -${r * .55}`)
add('karta', turn(-6, line(steel, 'M14 3 22 10 33 4', 2.2) + dot(14, 3, 1.7, steel) + dot(33, 4, 1.7, steel) +
  casework + box(6, 13, 24, 21, 5, ivory) + box(8, 15, 20, 17, 4, '#295b54') +
  line('#85cfcb', 'M10 28Q14 22 17 24T26 19', 2) + line('#638f7b', 'M11 21 14 18M23 29 26 26') +
  shape('#ff974c', 'M21 27Q13 20 18 18A4 4 0 0 1 24 22Z', '#8b4331') + dot(20, 21, 1.3, ivory) +
  dot(35, 15, 1.9, red, ink) + dial(35, 23, 3.3) + dial(35, 32, 3.3)))
add('pogoda', turn(6, casework + dot(16, 22, 10, brass, ink) + dot(16, 22, 8.4, ivory) +
  line(iron, 'M10 23H9M11 17 12 18M16 15V16M20 18 21 17M22 23H23') +
  line(red, 'M15 25 19 18', 2.4) + dot(16, 23, 1.8, ink) +
  dial(34, 25, 5.4) + dot(34, 15, 2, red, ink) + repeat([11, 19, 27], x => dot(x, 34, 2, brass, ink))))

const grip = box(19, 18, 10, 27, 3, iron) + line('#92a8a6', 'M21 31V41M21 33H27M21 38H27') +
  line(brass, 'M21 43H27', 2.3)
add('kryuk', turn(39, grip +
  shape(steel, 'M21 21Q21 18 17 15C9 5 28-4 32 7Q34 11 31 15L28 12C31 4 17 5 21 11Q28 17 27 21Z') +
  line(light, 'M17 10Q16 4 24 4') + dot(23, 24, 9, blue, ink) + dot(23, 24, 6.4, '#86523b', ink) +
  line('#8ac6d7', 'M23 17V24L17 28M23 24 29 27', 3) + dot(23, 24, 2.8, brass, ink) +
  line(steel, 'M23 24 31 30', 2.4) + dot(31, 30, 2.5, ivory, ink)))
add('nitka', turn(36, grip + box(22, 2, 4, 13, 2, brass) +
  shape(ivory, 'M18 17 21 14H18L21 11H19L22 7H27L30 11H28L31 14H28L31 17Z') +
  box(16, 18, 16, 12, 2, '#c97943') + line('#873f27', 'M17 23H31M17 26H31') +
  line('#ffca71', 'M17 27 31 20M20 21V26', 2) +
  box(13, 16, 22, 4, 2, red) + box(13, 28, 22, 4, 2, red) +
  line(ivory, 'M16 17.5H22M16 29.5H22') + line('#c07641', 'M32 26Q41 28 37 37', 2.4)))

const speaker = (x, y, r) => dot(x, y, r, steel, ink) + dot(x, y, r * .78, iron, ink) +
  dot(x, y, r * .42, ink) + dot(x - 1, y - 1, r * .23, '#687779')
add('magnitofon', turn(-5, line(ink, 'M10 19V10Q10 7 13 7H35Q38 7 38 10V18', 4) +
  line(steel, 'M12 6H36') + box(3, 14, 42, 26, 3, iron) +
  paint(steel, 'M4 16H44V20H4Z') + line('#fffbe1', 'M6 16H42') + line(red, 'M9 18H16', 2.5) +
  speaker(14, 29, 9) + box(25, 22, 17, 11, 1.5, '#97adaf') + paint(brass, 'M26 24H41V27H26Z') +
  repeat([30, 37], x => dot(x, 29, 2, ink)) + line(ivory, 'M27 36H30M33 36H35M38 36H40', 2.4)))
const hex = n => '#' + n.toString(16).padStart(6, '0')
for (const { id, shell, color } of cassettes) {
  add(id, turn(-13, box(4, 12, 40, 26, 3, hex(shell)) + box(6, 10, 38, 26, 3, hex(shell)) +
    box(8, 12, 33, 18, 2, ivory) + line(hex(color), 'M10 16H39', 4) +
    box(12, 20, 25, 7, 3.5, iron) + repeat([16, 33], x => dot(x, 23.5, 2.4, ivory) + dot(x, 23.5, 1.2, ink)) +
    shape(steel, 'M12 36 15 31H35L38 36Z') + dot(18, 34, 1, ink) + dot(32, 34, 1, ink)))
}

add('thermos', turn(14, shape(steel, 'M16 6H32V12L35 17V40Q35 46 24 46Q13 46 13 40V17L16 12Z') +
  box(13, 16, 22, 25, 2, '#235b4b') + box(15, 2, 18, 9, 2, '#94a5a6') +
  line(light, 'M19 5V9M18 13L17 15M17 43H25', 2.5) + line('#ffffff40', 'M16 20V38', 2) +
  dot(26, 26, 4.5, '#ea9238') + line(ivory, 'M17 28H31M20 33H29M20 25V23', 2.2)))
add('whistle', turn(-25, dot(8, 22, 5, steel, ink) + dot(8, 22, 2.5, ink) +
  shape('#be4932', 'M11 17Q15 10 24 13L43 15V24L33 26Q29 38 17 36Z') +
  dot(19, 25, 11, red, ink) + dot(19, 25, 7.5, '#b44131') +
  line('#ffb75e', 'M11 24Q13 16 21 17M25 14 40 16', 2.5) + paint(ink, 'M27 16H33V21H28Z')))
add('verevka', turn(19, line(ink, 'M30 27Q43 34 33 42', 6) + line('#df7544', 'M30 27Q43 34 33 42', 3.5) +
  repeat([0, 5, 10], x => {
    const loop = `M${19 + x} 6c-13 0-12 35 0 35s13-35 0-35Z`
    return line('#633a32', loop, 6) + line('#ef814e', loop, 3.5) + line('#ffc477', `M${12 + x} 14q2-7 7-8`)
  }) + box(10, 21, 29, 8, 3, '#dc673a') + line('#ffd18c', 'M12 23H36M15 26H34')))
add('udochka', line(ink, 'M7 41Q25 6 39 6V25', 2.4) + line(brass, 'M8 40Q25 6 39 6') +
  line(ink, 'M6 42 14 28', 7) + line('#c7894c', 'M6 42 14 28', 4) +
  speaker(18, 33, 6.5) + line(ink, 'M39 23V39', 2.5) + box(35, 20, 8, 14, 4, ivory) +
  paint(red, 'M36 27V24A3 3 0 0 1 42 24V27Z'))

add('plata', turn(-13, box(6, 8, 35, 32, 2, pine) + line(mint, 'M9 23H17L23 16V11M26 24 31 31H37M32 13V21H38', 2.4) +
  line(brass, 'M10 11V16M15 11V16M20 11V16M25 11V16M30 11V16') + box(12, 21, 15, 13, 1, iron) +
  line(steel, 'M15 20V23M20 20V23M25 20V23M15 32V35M20 32V35M25 32V35', 2.3) + dot(34, 23, 3, red, ink)))
add('dinamik', turn(14, box(7, 7, 34, 34, 5, '#b6834c') + speaker(24, 24, 15.2) +
  line(light, 'M14 18Q18 12 24 12', 2)))
add('katushka', turn(-20, box(11, 12, 26, 24, 5, '#c66b39') + box(8, 8, 32, 7, 3, '#854839') +
  box(8, 33, 32, 7, 3, '#854839') + line('#ffbf63', 'M12 18H36M12 22H36M12 26H36M12 30H36', 2.5) +
  line('#894333', 'M13 29 36 18M34 28Q43 25 44 32', 2) + line(ivory, 'M13 10H29M17 18V29')))

const leaves = shape('#71ad5b', 'M24 20Q7 20 6 6Q22 4 24 17Q27 3 42 5Q38 19 24 20Z', '#345047') +
  line('#b7dc75', 'M11 9 21 16M27 15 36 9', 2)
add('leaves', turn(18, shape('#5d9956', 'M24 38Q7 35 10 20Q12 8 26 3Q38 9 37 21Q37 34 24 38Z', pine) +
  paint('#92c567', 'M24 35Q7 23 25 5Z') + line('#d2e592', 'M23 42 26 9M24 29Q13 24 16 16M25 31Q34 26 33 15', 2)))
add('berries', turn(-12, shape('#f25940', 'M8 21C12 10 20 12 25 14C39 9 44 18 40 27Q33 42 22 44Q5 35 8 21Z', '#7f3138') +
  paint('#c23536', 'M40 19Q41 35 22 43L14 36Q32 37 40 19') +
  line('#ffd27b', 'M14 23 15 25M22 21 23 23M32 21V23M19 30 20 32M28 28V30M24 36V38', 2.6) + leaves +
  shape('#87bc57', 'M14 18 22 13 24 5 27 13 35 17 27 17 25 22 21 17Z', '#375849')))
function berry(x, y, r, colour, shade) {
  return dot(x, y, r, shade, ink) + dot(x - r * .16, y - r * .16, r * .81, colour) +
    dot(x - r * .42, y - r * .44, r * .2, '#fff4cd')
}
for (const [id, colour, shade] of [['blueberries', '#789be7', '#414978'], ['lingonberries', '#ea5e54', '#9f3045']]) {
  const one = (x, y) => berry(x, y, 9.5, colour, shade) + dot(x + 1, y + 1, 2.4, shade)
  add(id, leaves + one(16, 23) + one(33, 23) + one(24, 34))
}
add('raspberries', leaves + repeat([[14, 19], [24, 18], [34, 19], [13, 27], [23, 26], [34, 27], [18, 34], [29, 34], [23, 40]],
  ([x, y]) => berry(x, y, 5.5, '#ed6386', '#b63255')))
add('sticks', line('#513631', 'M7 40 37 8M17 30 17 13M17 37 41 20', 6) +
  line('#c38a55', 'M7 40 37 8M17 30 17 13M17 37 41 20', 3.5) + line(ivory, 'M19 26 25 20M24 31 32 25'))
add('clocks', line(pine, 'M26 20Q16 32 14 44', 3) +
  dot(27, 18, 14, '#d8dbbe', pine) + repeat([0, 45, 90, 135], a =>
    `<g transform="rotate(${a} 27 18)">${line(light, 'M27 3V33', 4) + line('#b6b599', 'M27 8V28')}</g>`) + dot(27, 18, 4, brass))

const stem = shape('#fff1cb', 'M20 17C20 29 12 35 17 41C21 46 34 44 33 38Q28 25 28 17Z', '#704734') +
  paint('#dbac76', 'M26 20Q26 39 20 42Q30 44 32 38L28 20Z')
const caps = { bely: '#99582d', osinovik: '#df682e', berezovik: '#9a6e57', maslenok: '#ad6b31',
  mokhovik: '#a77c37', syroezhka: '#cb5362', openok: '#b07840', muhomor: '#e94334' }
for (const [id, colour] of Object.entries(caps)) {
  const cap = shape(colour, 'M5 22Q7 5 24 5Q40 5 43 22C44 28 32 27 26 25C18 24 4 29 5 22Z', '#5e3932') +
    paint('#512b2b55', 'M33 9Q41 12 42 23Q39 27 23 24Q35 21 33 9') +
    line('#ffdc94', 'M11 18Q14 11 22 10', 2.5) +
    (id === 'muhomor' ? dot(30, 12, 2.8, ivory) + dot(21, 19, 2.6, ivory) + dot(36, 20, 2, ivory) : '')
  add(id, turn(-13, stem + cap))
}
add('lisichka', turn(14, stem +
  shape('#f9b53b', 'M17 28Q6 25 5 16Q2 8 10 9Q13 2 23 8Q34 4 37 12Q48 11 39 21L27 31 29 42 19 42Z', '#93502e') +
  paint('#dd7a32', 'M8 13Q17 14 17 11Q24 16 31 12L39 15Q25 27 8 13') +
  line('#ffec94', 'M8 18Q19 21 23 31V39M36 19 27 25', 2)))

add('ryzhik', turn(-8, stem +
  shape('#f19037', 'M4 15C5 6 18 4 28 6Q47 8 44 19Q43 28 29 28Q5 29 4 15Z', '#893f21') +
  line('#ad4d21', 'M9 14C10 4 46 8 38 16C31 24 9 22 9 14ZM17 14Q25 9 31 14Q23 19 17 14Z', 2) +
  line('#ffd580', 'M9 20Q20 27 36 22', 2)))

add('semerenko', turn(8, shape('#9ac249', 'M24 14C2 2 2 30 13 40Q19 46 24 42C43 48 51 3 24 14Z') +
  paint('#68973a', 'M39 17Q43 37 28 42L18 39Q33 39 39 17') +
  line(light, 'M12 23Q12 16 17 16', 3) + line('#73503b', 'M24 17 22 5', 3) +
  shape(pine, 'M24 12Q35 13 38 4Q27 3 24 12Z')))
add('nareznoy', turn(-28,
  shape('#dc8134', 'M3 25C2 8 44 5 45 23C46 41 3 41 3 25Z', '#75412d') +
  paint('#f7b550', 'M4 24Q8 11 27 12Q41 13 42 21C39 30 9 35 4 24Z') +
  line('#9e552f', 'M13 16 17 23M22 14 26 21M31 14 35 20', 3) +
  line('#ffe998', 'M10 18 13 23M19 15 22 21M28 14 31 19', 2.5)))
add('stakan', turn(15,
  shape('#ecaa48', 'M11 17H37L33 43Q24 46 15 43Z') + line('#a4642b', 'M14 28Q24 30 34 28M15 36Q24 38 33 36') +
  line('#ffd27d', 'M17 21L19 42M24 21V43M31 21L29 42', 2.5) +
  shape(ivory, 'M10 18C10 -3 38 -3 38 18Z') + line(light, 'M15 13Q16 8 22 7', 3) +
  box(9, 16, 30, 6, 2, '#ffd17b')))
add('alenka', turn(22,
  box(12, 4, 24, 40, 2, '#843f30') + line('#d27a46', 'M15 8H33M15 16H33M20 6V18M28 6V18', 2) +
  shape(red, 'M10 15 19 19 35 13 37 43H11Z') + shape(ivory, 'M11 15 19 19 35 13 33 19 20 23Z') +
  dot(24, 31, 6, brass, ink) + paint('#a53b2f', 'M24 26 28 32 24 35 20 32Z')))
add('barbaris', turn(-26,
  shape(red, 'M4 13 16 20H33L44 13 42 22 45 31 32 28H16L4 34 6 24Z') +
  dot(24, 24, 12, '#eb6459', ink) + paint(ivory, 'M14 29Q25 27 26 13L32 16Q30 31 19 34Z') +
  line('#ffd085', 'M15 22 19 17', 2.5)))

add('snowball', dot(24, 25, 19, '#81bad3', ink) + dot(22, 22, 16, '#ddf1fc') +
  line(light, 'M10 20Q13 9 25 9', 4) + line('#a2cfdf', 'M18 32 21 34M30 30 33 27M30 15H32', 2.5))
add('burs', leaves + repeat([0, 30, 60, 90, 120, 150], a => turn(a, line('#72994d', 'M24 5V43', 3))) +
  dot(24, 24, 13, '#809749', '#475634') + dot(21, 20, 8, '#b7c361') + line('#637837', 'M15 24 17 22M26 20 28 18M22 29 24 27', 2.5))
// Species differ in profile as well as colour, even in the three-slot creel.
const pike = 'M2 15 11 21Q26 11 39 20L46 24 43 27Q29 34 11 27L2 33 5 24Z'
const roundFish = 'M3 15 13 21Q30 3 45 23Q33 42 13 28L3 34 6 24Z'
const spines = 'M15 19 15 11 19 13 22 7 25 11 29 7 31 15Z'
function fish(id, profile, scales, fin, dorsal, marks) {
  add(id, turn(-21, shape(scales, profile) +
    paint('#fce2ac', 'M13 27Q26 30 43 23Q33 34 13 27') + shape(fin, dorsal + ' M24 26 17 30 20 23Z') +
    marks + line(iron, 'M33 18Q28 24 33 29') + dot(37, 22, 3.5, ivory, ink) + dot(38, 22, 2, ink)))
}
fish('shchuryonok', pike, '#b4c670', '#859845', 'M12 20L13 12 22 17Z', line('#557245', 'M16 20l2 5M21 19l2 5M26 18l2 4'))
fish('shchuka', pike, '#66804a', brass, 'M12 20L13 12 22 17Z', line('#efcf71', 'M16 23h1M21 20h1M24 24h1M27 19h1', 2.5))
fish('okun', roundFish, '#9fbd69', '#ef6735', spines, line('#335853', 'M16 19l2 4M21 15l2 8M26 13l2 8', 2.6))
fish('plotva', roundFish, '#b4d2d8', '#fb6045', 'M18 17 20 10 30 13Z', line(light, 'M16 22L26 18'))
fish('lesch', 'M2 13 13 20Q28 -2 45 23Q32 48 13 28L2 35 6 24Z', '#deb06a', '#926447', 'M20 15 18 5 29 12Z', line('#fae7ac', 'M16 20l8 -4M19 24l9 -5'))
fish('yorsh', roundFish, '#ba9967', '#818450', spines, line(iron, 'M15 22h1M19 18h1M22 21h1M25 16h1M28 23h1', 2.3))
add('sanki', turn(-16, line(ink, 'M6 29H35Q43 29 41 22M6 39H34Q45 39 43 32M12 22V36M31 23V37', 4.5) +
  line(blue, 'M6 29H35Q43 29 41 22M6 39H34Q45 39 43 32M12 22V36M31 23V37', 2.5) +
  line(red, 'M10 26V10H17V17', 3.5) + shape(brass, 'M7 21 15 14H38L33 24H7Z') +
  line('#914f2f', 'M14 22 20 15M21 22 27 15M28 22 34 15', 2)))
add('ledyanka', turn(28, box(16, 3, 16, 14, 4, red) + box(19, 6, 10, 4, 1, ink) +
  dot(24, 28, 16, red, ink) + dot(24, 28, 12, '#aa383c') + line('#ffb063', 'M10 25Q13 15 23 14', 2.5)))
for (const [id, colour] of [['sprayRed', red], ['sprayBlue', '#4f98e4'], ['sprayGreen', '#62b074']]) {
  add(id, turn(17, box(20, 4, 8, 10, 1, iron) + dot(23, 7, 1.6, ivory) + box(14, 10, 20, 34, 5, steel) +
    box(13, 15, 22, 25, 1, colour) + line(ivory, 'M16 18V32M18 12H23') +
    shape(ivory, 'M25 19Q36 34 25 35Q14 34 25 19Z')))
}

const flashes = line('#ffda78', 'M29 4V10M18 8 21 12M15 18H20M38 19H44M37 11 41 7M37 25 41 29', 2.8)
add('sparklers', line(ink, 'M6 43 29 18', 4) + line(steel, 'M6 43 29 18', 2.4) + flashes +
  paint(brass, 'M29 7 32 15 41 18 32 21 29 29 26 21 18 18 26 15Z') + dot(29, 18, 4, light))
add('owls', flashes + line('#ac8155', 'M20 24 30 17', 4) +
  dot(18, 30, 14, '#493f57', ink) + dot(16, 27, 10, '#746487') + line('#efe3bc', 'M9 27Q11 21 16 21', 2.8))
add('petards', turn(23, repeat([8, 19, 30], x => box(x, 8, 10, 32, 2, red) +
  line('#fbb551', `M${x + 1} 15h8M${x + 1} 32h8`, 3) + line(ivory, `M${x + 2} 10v17`))))
for (const [id, colour] of [['rockets', red], ['raketa-iva', brass], ['raketa-sverchok', '#aad74d'],
  ['raketa-hrizantema', '#f578b1'], ['raketa-buket', '#ac9af5'], ['raketa-snezhinka', '#b7effc']]) {
  add(id, turn(32, line(ink, 'M24 30V47', 4) + line('#e9c388', 'M24 30V46', 2) +
    box(16, 13, 16, 20, 1, colour) + paint(ivory, 'M17 22 31 15V21L17 28Z M21 32 31 26V32Z') +
    shape(colour, 'M13 14 24 1 35 14Q24 17 13 14Z') + line(light, 'M18 12 23 6M18 18V22', 2)))
}

const pins = line(ink, 'M17 28V43M24 28V43M31 28V43', 3.6) + line(steel, 'M17 28V43M24 28V43M31 28V43')
add('lampa', turn(20, pins + box(13, 4, 22, 30, 10, '#9ed0db') +
  line(brass, 'M19 28V14L24 22 29 14V28', 3) + box(12, 26, 24, 9, 2, iron) + line(light, 'M16 17V13Q16 9 21 7M15 29H23', 2)))
add('kondensator', turn(17, line(ink, 'M20 28V43M28 28V43', 4.5) + line(steel, 'M20 28V43M28 28V43', 2.3) +
  box(14, 6, 20, 27, 3, '#365c85') +
  line(mint, 'M18 10V28', 3) + line(steel, 'M15 8H32', 3) + line(ivory, 'M24 18H29M26.5 15V21', 2)))
add('tranzistor', turn(-22, pins + box(12, 9, 24, 21, 10, steel) + box(9, 24, 30, 7, 3, iron) +
  line(light, 'M16 21Q14 12 23 12', 3) + dot(30, 19, 2.5, red)))
add('transformator', turn(12,
  repeat([red, brass, blue, mint], (colour, i) => line(colour, `M${15 + i * 6} 11l${i * 2 - 3} -8`, 3)) +
  box(6, 8, 36, 33, 3, iron) + box(11, 15, 26, 19, 2, ink) +
  box(14, 11, 20, 25, 3, '#b96639') + line(brass, 'M16 15H32M16 19H32M16 23H32M16 27H32M16 31H32', 2.4) +
  line(steel, 'M8 11H12M36 11H40M8 38H12M36 38H40', 2)))
add('rezistory', turn(35, repeat([16, 31], x => line(steel, `M${x} 2V46`, 2.4) + box(x - 6, 10, 12, 28, 5, '#ebbd73') +
  line(red, `M${x - 5} 16h10M${x - 5} 21h10`, 3) + line(pine, `M${x - 5} 28h10`, 4))))
add('ferrit', turn(38, box(19, 2, 10, 44, 2, iron) + box(15, 14, 18, 21, 1, '#ac5434') +
  line(brass, 'M17 17H31M17 20H31M17 23H31M17 26H31M17 29H31M17 32H31', 2) + line(steel, 'M21 5V12')))

for (const [ids, glass, soda] of [['buratino', '#af5e21', '#fdb43a'],
  ['tarhun', '#317945', '#8ac755'], ['baikal', '#62372e', '#935035']]) {
  add(ids, turn(19, shape(glass, 'M19 5H29V12C29 17 35 17 35 24V40Q35 45 24 45Q13 45 13 40V24C13 17 19 17 19 12Z') +
    paint(soda, 'M17 39V22Q17 19 21 16H27Q31 19 31 22V39Q25 44 17 39Z') +
    box(17, 3, 14, 5, 1, red) + line(ivory, 'M20 5H25M21 10V14L17 20M17 36V39', 2) +
    shape(ivory, 'M13 22Q22 24 35 22V35Q25 37 13 35Z', '#874a26') +
    paint(red, 'M14 30 34 25V29L14 34Z') + dot(24, 29, 5, red) + dot(24, 29, 2.5, brass)))
}

addGroceries(add)
addSnacks(add)
addTreats(add)
addPlaythings(add)
addKitchenArt(add)

export function bagArt(item) {
  const id = item?.id
  const art = pictures.get(typeof id === 'string' && id.startsWith('strip') ? 'catStrip' : id)
  return art ? `<svg xmlns="http://www.w3.org/2000/svg" class="bagArt" width="48" height="48" viewBox="0 0 48 48" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${art}</svg>` : ''
}

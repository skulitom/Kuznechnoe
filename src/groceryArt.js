// Tiny labels are read at about 24 px on the belt. Keep the shop's colour
// and one large ingredient, with different silhouettes for tins, bottles,
// cartons, packets and food that is already out of its wrapper.
import { presents } from './presents.js'
import { range, snacks } from './marketRange.js'

const ink = '#25353b', ivory = '#fff4d4', white = '#fffef1', shade = '#13293240'
const red = '#de422e', green = '#46944d', gold = '#ffbd40', brown = '#80431f', blue = '#478bc9'
const shape = (fill, d, stroke = ink) => `<path fill="${fill}" stroke="${stroke}" d="${d}"/>`
const paint = (fill, d) => shape(fill, d, 'none')
const line = (stroke, d, w = 2) => `<path stroke="${stroke}" fill="none" stroke-width="${w}" d="${d}"/>`
const oval = (fill, x, y, a, b = a, stroke = 'none') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${fill}" stroke="${stroke}"/>`
const tilt = (angle, art) => `<g transform="rotate(${angle} 24 24)">${art}</g>`
const place = (x, y, size, art) => `<g transform="translate(${x} ${y}) scale(${size})">${art}</g>`
const fruit = c => oval(c, 0, 1, 7, 6, brown) + line(white, 'M-4 1Q-4-2-2-2') +
  paint(green, 'M0-4Q-1-11 7-9Q6-4 0-4')
const fish = shape('#80bdcb', 'M-9-5-4-2Q3-9 10 0Q3 8-4 2L-9 5Z') + oval(ink, 5, -1, 1.2)
const grain = oval(gold, -2, -3, 5.5, 3.5, brown) + oval('#ffe692', 2, 3, 5.5, 3.5, brown)
const badges = {
  apple: fruit('#fe5344'), green: fruit('#9bc247'),
  pear: shape('#bdd635', 'M-3-4Q0-9 3-4C3 0 8 0 6 5Q0 10-6 5C-8 0-3 0-3-4Z', brown) + line(green, 'M0-5 2-8 5-7'),
  mango: shape('#ffaa17', 'M-7 4Q-9-1-3-6Q5-9 7 0Q5 10-7 4Z', brown) + line(ivory, 'M-4 1Q-4-3 0-4'),
  mix: place(-3, -1, .78, fruit('#fe5344')) + oval('#ffb32f', 3, 2, 5, 5, brown) + line(ivory, 'M0 5 6-1M0-1 6 5', 1.5),
  tropical: place(-3, -1, .8, fruit(gold)) + oval('#753159', 3, 2, 5) + oval('#ffcc4b', 3, 2, 3.5),
  cherryApple: place(-3, -1, .84, fruit('#9bc247')) + line(green, 'M0 4 6-5 6 2') +
    oval('#eb2642', 0, 4, 3.5, 3.5, brown) + oval('#ee4653', 6, 2, 3.5, 3.5, brown),
  strawberry: shape(red, 'M0-5Q-14-6 0 8Q14-6 0-5Z', brown) + paint(green, 'M-7-6 0-5 6-7 3-3 0-1-3-3Z') +
    paint(ivory, 'M-3-1H-1V1H-3ZM1-1H3V1H1ZM-1 2H1V4H-1Z'),
  berries: oval('#774490', -4, -1, 4, 4, ink) + oval('#e43840', 3, -3, 4, 4, brown) + oval('#605298', 1, 4, 4, 4, ink),
  cherry: line(green, 'M-5 2 0-8 5 2') + oval('#dd2040', -4, 3, 4, 4, brown) + oval('#fc4963', 4, 2, 4, 4, brown),
  tomato: oval('#ef4536', 0, 1, 7, 6, brown) + paint(green, 'M-6-6 0-4 4-8 3-4 7-2 1-2-2 1-2-3Z'),
  orange: oval('#ff993e', 0, 0, 7, 7, brown) + line(ivory, 'M0-6V6M-5-3 5 3M5-3-5 3', 1.5),
  rosehip: line(green, 'M-8-1Q-1-7 8-6M-4-3L-4 2M4-6L4-1') +
    oval(red, -4, 2, 3.5, 5, brown) + oval('#f75b38', 4, 0, 3.5, 5, brown) + line(ink, 'M-5 7H-3M3 5H5'),
  milk: shape('#6accec', 'M0-8C-18 12 17 12 0-8Z', '#255272') + line(white, 'M-3 0V3'),
  sweet: shape('#fc6b4a', 'M-8-6 0-1 8-6V6L0 1-8 6Z', brown) + oval(gold, 0, 0, 5, 5, brown),
  chip: shape('#ffe979', 'M-7 3Q-4-11 7-5Q6 10-7 3Z', brown) + line(gold, 'M-4 2 2-4'),
  crouton: shape('#d58435', 'M-8 2-3-7 8-3 4 6Z', brown) + line('#ffde84', 'M-5 1-2-4 5-2'),
  ring: oval(gold, 0, 0, 7, 7, brown) + oval(ivory, 0, 0, 3, 3, brown),
  cookie: oval('#c58239', 0, 0, 7, 7, brown) + paint(brown, 'M-4-4H-1V0H-4ZM2 0H5V3H2ZM-2 2H0V5H-2Z'),
  cocoa: shape('#804729', 'M-7-5H7V6H-7Z', '#582a23') + line('#f4a25b', 'M-7 0H7M0-5V6', 1.6),
  cheese: shape(gold, 'M-8 0 0-7 8-1V6H-8Z', brown) + line(brown, 'M-7 0H7') + oval(brown, -3, 3, 1.5) + oval(brown, 4, 2, 1),
  star: shape('#ffb439', 'M0-8 2-3 8-3 4 1 5 7 0 4-5 7-4 1-8-3-2-3Z', brown),
  seed: shape('#364048', 'M-7 4Q-9-3 6-7Q7 9-7 4Z') + line(white, 'M-3 3 3-4', 1.6),
  leaf: shape('#6eaf52', 'M-7 4Q-7-6 7-7Q5 9-7 4Z', '#266947') + line(ivory, 'M-6 4 3-3', 1.6),
  berry: fruit('#7261c2'),
  meat: oval('#ed8573', 0, 0, 8, 5, brown) + oval(ivory, -3, 0, 2) + line('#ffcfab', 'M1-3 4 2'),
  fish, grain,
}

// The torn label on an empty uses the same colours as the full container.
const foils = new Map(Object.entries({
  alenka: red, vafli: '#db9650', kisel: '#a33459', barbaris: '#c32546',
  doshirak: '#da5335', kurochka: '#ffbe44', rollton: '#f7bd26', bigbon: '#c9311c',
  buratino: '#ec5027', tarhun: '#419445', baikal: '#66341d',
  semerenko: '#86b545', aport: '#ec4a2e', mandarin: '#ff9635', lemon: '#fdd64b',
  askorbinka: '#ed8416', gematogen: '#b3241d',
}).map(([id, main]) => [id, { main, rim: ivory }]))
export const wrapperColours = id => foils.get(id)
const label = (id, main, mark, rim = ivory) => {
  foils.set(id, { main, rim })
  return oval(rim, 0, 0, 10, 9, ink) + badges[mark]
}
const packet = (c, badge) => tilt(-9,
  shape(c, 'M6 4H42L39 12Q44 27 39 36L42 44H6L9 36Q4 23 9 12Z') +
  paint(shade, 'M33 6H41L38 12Q42 25 38 36L41 43H29L34 34Q38 28 33 6Z') +
  line(ink, 'M8 10H40M8 38H40') + line('#ffffff9c', 'M11 7H28M12 14 10 23M10 41H24') +
  paint('#fff7cd80', 'M8 27Q24 14 40 20V25Q24 21 9 33Z') + place(24, 24, 1.12, badge))
const bar = (c, badge) => tilt(18, shape(c, 'M11 4H37V44H11Z') +
  paint(shade, 'M31 5H36V43H30Z') + line(ink, 'M12 9H36M12 39H36') +
  line('#ffffffa0', 'M14 7H24M14 12V19M14 41H23') + paint(ivory, 'M12 27 36 17V22L12 33Z') +
  place(24, 25, .9, badge))
const bottle = (liquid, c, badge) => tilt(13,
  shape('#c0ecdb', 'M18 6H30V15C30 18 36 18 36 25V40Q35 46 24 45Q13 46 12 40V25C12 18 18 18 18 15Z') +
  paint(liquid, 'M19 12H29V16Q29 18 35 23V40Q29 47 13 41V24Q19 17 19 15Z') +
  paint(shade, 'M28 13V17L32 24V43L35 40V24L29 16Z') +
  shape(c, 'M17 4Q24 1 31 4V9H17Z') + shape(c, 'M12 23Q25 26 36 23V37Q26 40 12 37Z') +
  place(24, 31, .81, badge) + line('#fffff9c9', 'M20 5H24M21 12V17L16 22M16 39V41', 2.4))
const carton = (c, badge) => tilt(-7,
  shape(c, 'M9 13 15 4 35 7 40 16V40L31 45 9 42Z') +
  paint(shade, 'M31 16 35 7 40 16V40L31 45Z') +
  shape(ivory, 'M9 13 15 4 35 7 31 16Z') + line(ink, 'M31 16V44M31 16H39M15 4 35 7', 1.6) +
  oval(white, 21, 10, 5, 2, ink) + paint('#fff7c966', 'M10 39V30L30 21V30Z') +
  place(20, 29, .97, badge) + line('#fff8', 'M12 17V23M34 22V32'))
const tin = (c, badge) => tilt(-10,
  shape('#aac3c7', 'M6 12H42V37Q26 46 6 37Z') + shape(c, 'M6 16Q24 24 42 16V34Q26 40 6 34Z') +
  paint(shade, 'M32 14H41V36L33 39Z') + oval('#d7e4dc', 24, 12, 18, 5, ink) +
  line('#748c96', 'M11 12Q19 16 36 12') + oval('#82928f', 27, 11, 3, 1.6, ink) +
  place(23, 28, .88, badge) + line('#fff9', 'M10 20V31M37 20V30', 2))
const jar = (c, badge) => tilt(8,
  shape('#b6deda', 'M12 9H36V14Q41 18 41 22V37Q41 44 33 44H15Q7 44 7 37V22Q7 18 12 14Z') +
  paint(c, 'M9 19Q24 22 39 19V39Q24 45 9 39Z') + shape(c, 'M10 6Q24 3 38 6V12H10Z') +
  line('#ffffff99', 'M13 8H22M13 17Q10 19 11 29M11 36V38', 2.4) + place(25, 30, 1.03, badge))
const tub = (c, badge) => tilt(9, shape(c, 'M5 13H43L36 39Q24 44 12 39Z') +
  paint(shade, 'M32 15H42L35 39L28 41Z') + oval(ivory, 24, 13, 21, 7, ink) +
  oval(c, 24, 12, 15, 4) + line(white, 'M14 11H24M11 21 14 33') + place(24, 30, 1, badge))

// At shortcut size the film is a single highlight across the sealed rim.
// Keep the same colour bands and the same portions as the chiller.
function chilledArt(add) {
  function tray(id, main, well, slices, title = white) {
    foils.set(id, { main, rim: well })
    add(id, tilt(-11, shape('#b5c6c9', 'M3 13Q3 8 8 8H40Q45 8 45 13V36L42 41H8Q3 41 3 36Z') +
      shape(well, 'M6 12H42V36H6Z') + slices +
      paint(main, 'M6 12H42V22H6Z') + line(title, 'M13 17H35', 3.4) +
      line('#ffffffad', 'M6 11H28M8 14V29M34 37H41', 1.8)))
  }
  const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
  const holes = (c, r) => oval(c, 16, 27, r) + oval(c, 33, 31, r * .86) + oval(c, 24, 32, r * .66)
  tray('rossiysky', '#ac241e', '#f3c652', holes('#b27027', 2))
  tray('gollandsky', '#174d91', '#ffcd4a', holes('#bd6d29', 3.4))
  tray('kosichka', '#ac341a', '#642e12', repeat(5, i =>
    place(11 + i * 6, 29, 1, line('#fabc5e', i % 2 ? 'M-3-4Q3-2 2 4' : 'M-3 4Q3 2 2-4', 4.8))))
  tray('sosiski', '#b91d21', '#7a3726', repeat(5, i =>
    place(10 + i * 7, 28, 1, line('#f8a48a', 'M0-5Q-1 0 0 5', 5.5) + line('#ffddbd', 'M-1-3V3', 1.2))))
  tray('krab', '#bd221d', '#2780b5', repeat(6, i =>
    place(9 + i * 6, 28, 1, line(white, 'M0-5V5', 4.8) + line('#f76241', 'M-1-5V4', 2.5))))
  tray('salo', '#513525', '#fef4e0', repeat(5, i => place(0, 22 + i * 3, 1, line('#cb866e', 'M7 0Q16-1 25 0T41 0', 1.5))), ivory)
  const fillets = (skin, flesh) => repeat(4, i => place(12 + i * 8, 28, 1,
    line(skin, 'M0-5L-3 4', 6) + line(flesh, 'M1-4L-1 4', 4.4)))
  tray('seld', '#1a5597', '#193350', fillets('#7099b6', '#e4c8af') + oval('none', 15, 29, 4, 3, white))
  tray('skumbria', '#211d1b', '#512e15', fillets('#bc7331', '#ffd494'), gold)

  function sausage(id, skin, band, lettering, net = '') {
    foils.set(id, { main: skin, rim: band })
    add(id, tilt(-28, line(ink, 'M3 24H45', 8) + line('#bec5c2', 'M3 24H45', 5) +
      shape(skin, 'M5 24Q6 13 14 13H34Q42 13 43 24Q42 35 34 35H14Q6 35 5 24Z') + net +
      shape(band, 'M15 17H33L35 24L33 31H15L13 24Z', lettering) + line(lettering, 'M18 24H30', 3) +
      line('#ffeed681', 'M8 22L11 18M15 15H29') + line('#3d111933', 'M12 32Q24 35 36 32', 2.4)))
  }
  sausage('doktor', '#db8279', '#fff0c9', '#19367e')
  sausage('lyubit', '#c96f64', '#832132', ivory)
  sausage('molochnaya', '#efa49b', '#fff3db', '#a21d28')
  sausage('servelat', '#64190f', '#501723', '#ffe08a', line('#ca8354', 'M9 18L15 31M9 30L15 17M33 17L39 30M33 31L39 18', 1.4))
}

function flatBox(id, main, art, rim = ivory) {
  foils.set(id, { main, rim })
  return tilt(-12, shape(main, 'M3 14L9 9H45V34L39 39H3Z') +
    paint('#ffffff52', 'M4 14L9 10H44L39 14Z') + paint(shade, 'M39 14L44 10V34L39 38Z') +
    line(ink, 'M4 14H39V38', 1.3) + art + line('#ffffff66', 'M6 17V29M41 15L43 13', 1.6))
}

function biscuitMark(key) {
  if (key === 'wafers') return shape('#df9945', 'M20 24L34 18L36 29L22 35Z', brown) +
    line(ivory, 'M22 26L34 21M23 30L34 25', 2.4)
  if (key === 'vanilla' || key === 'jubilee') return shape('#efbb63', 'M21 18H35V34H21Z', brown) +
    line('#ae712b', key === 'vanilla' ? 'M24 21L32 31M24 31L32 21' : 'M24 21H32V31H24Z')
  const double = key === 'oreoMilk', sandwich = double || key === 'oreo'
  const color = sandwich ? '#2f211f' : key === 'tea' || key === 'banana' ? '#efb854' : '#673322'
  return oval(color, 28, 30, 8.4, 5.5, ink) +
    line(sandwich ? white : '#ffce88', 'M21 26Q28 30 35 26', double ? 6 : 2.5) +
    oval(color, 28, double ? 21 : 23, 8.4, 5.2, ink) +
    line(sandwich ? '#b0917b' : '#ffdb96', double ? 'M24 21H31' : 'M23 23Q26 20 30 21', 1.6)
}

export function addGroceries(add) {
  chilledArt(add)
  function wrap(draw, products) {
    for (const [id, [c, mark, rim]] of Object.entries(products)) add(id, draw(c, label(id, c, mark, rim)))
  }

  // These packs are chosen by flavour. Match their actual shelf artwork.
  for (const [kind, marks] of [
    ['chips', { crab: 'fish', onion: 'leaf', cheese: 'cheese', lime: 'green' }],
    ['hanging', { peanuts: 'grain', cheesePuff: 'cheese', toast: 'crouton', garlic: 'leaf' }],
  ]) {
    for (const [key, [, , c]] of Object.entries(range[kind])) {
      const id = kind + '-' + key
      const mark = marks[key] || 'chip'
      add(id, packet(c, label(id, c, mark, kind === 'chips' ? '#fff3ad' : white)))
    }
  }
  for (const [key, [, , c]] of Object.entries(range.sweets)) {
    const id = 'sweets-' + key, cream = key.startsWith('oreo') ? '#dff6ff' : ivory
    add(id, flatBox(id, c, paint(cream, 'M4 31Q20 32 27 22L38 16V38H4Z') +
      line(white, 'M8 22H17', 3.6) + line('#742023', 'M8 30H17', 2.6) + biscuitMark(key), cream))
  }
  const rims = { 'Мой': '#fff3cc', 'Global Village': '#bee890', 'Красная цена': '#ffb19a', 'Добрый': '#ffe884', 'Любимый': '#ffe5cc' }
  for (const [key, [brand, , c, , fruit]] of Object.entries(range.juice)) {
    const id = 'juice-' + key
    const accent = rims[brand] || (fruit === 'cherry' ? '#ff9ea0' : '#b6e680')
    add(id, carton(c, label(id, c, fruit, accent)))
  }
  for (const [id, , color, stripe, flavour] of snacks) {
    if (!color) continue
    const mark = { garlic: 'crouton', cheese: 'cheese', onion: 'leaf' }[flavour] ?? 'chip'
    add(id, packet(color, label(id, color, mark, stripe)))
  }
  wrap(packet, {
    sushki: ['#f5ad37', 'ring'], ptichka: ['#589cbd', 'sweet'], zefir: ['#ed87a1', 'sweet'],
    limon: ['#ffdf44', 'orange'],
    kirieshki: ['#d83f22', 'crouton'], kartofel: ['#eeac24', 'chip'], palochki: ['#ec7c2a', 'grain'],
    semechki: ['#42515a', 'seed', gold], korochki: ['#8b3920', 'crouton'],
    rafinad: ['#7cc7de', 'star'],
    polosatik: ['#397bba', 'fish'], kalmar: ['#ab2466', 'fish'], fistashki: ['#608d39', 'grain'], arahis: ['#9e562b', 'grain'],
    lastochka: ['#6b8eb1', 'sweet'], burevestnik: ['#365989', 'cocoa'], shkolnye: ['#da512a', 'star'],
    trufel: ['#876236', 'cocoa'], grilyazh: ['#719f48', 'grain'], gusi: ['#c04737', 'sweet'],
    kurabye: ['#e88e51', 'cookie'], ovsyanoe: ['#ca8f27', 'cookie'], pastila: ['#dd7e6a', 'apple'],
    solomka: ['#efb649', 'grain'], finkefir: ['#2b9b8e', 'milk'],
  })
  wrap(bar, {
    halva: ['#d39d5f', 'seed'], tvorog: ['#9bcbdc', 'milk'], massa: ['#6969a0', 'milk'],
    syrok: ['#42689a', 'cocoa'], aleksandrov: ['#5e3229', 'cocoa', gold],
    druzhba: ['#e9963b', 'cheese'], volna: ['#3d9ebc', 'cheese'],
    kozinaki: ['#d48e24', 'seed'], shcherbet: ['#d47557', 'grain'],
    tort: ['#e67692', 'cherry'], artek: ['#5fb0c1', 'crouton'], babaev: ['#612d26', 'cocoa', gold],
    vdohnov: ['#29468c', 'star'], mishka: ['#559d89', 'cocoa'], sever: ['#87c7e5', 'star'],
  })
  const strip = (id, art) => add(id, tilt(-17,
    shape(ivory, 'M3 16L8 12H45V31L40 36H3Z') + paint(shade, 'M40 16L45 12V31L40 36Z') +
    shape(foils.get(id).main, 'M3 16H40V36H3Z') + art))
  strip('askorbinka', place(13, 26, 1.07, badges.orange) +
    line(ivory, 'M23 23H36M24 29H31', 3) + oval(white, 36, 29, 2))
  strip('gematogen', line(ivory, 'M7 23H22M10 29H18', 3) +
    paint(ivory, 'M26 17H39V35H21Z') + oval('#35748d', 32, 26, 7.2) +
    oval('#ffca87', 32, 26, 5.4) + paint('#9f461f', 'M26 26Q31 15 38 24L34 23L32 25L30 23Z') +
    line(brown, 'M30 26V27M34 26V27M31 29Q32 30 33 29', 1.4))
  for (const [id, c, mark] of [['korovka', '#fcc75b', 'milk'], ['karakum', '#af622c', 'grain'],
    ['klyuchik', '#bc8b28', 'star'], ['belochka', '#38894c', 'seed'], ['rakovye', '#be493f', 'fish'],
    ['shapochka', '#d23a59', 'sweet'], ['kiskis', '#e2a875', 'cookie']]) {
    add(id, tilt(-22, shape(c, 'M3 11 14 18H34L45 11 43 24 45 37 34 30H14L3 37 5 24Z') +
      shape(c, 'M13 16Q24 8 35 16V32Q24 40 13 32Z') + place(24, 24, .92, label(id, c, mark))))
  }
  wrap(carton, {
    prosto: ['#438fd3', 'milk'], domik: ['#dd473b', 'milk'], petmol: ['#504c9e', 'milk'],
    piskar: ['#e5f3eb', 'milk', '#8ed8fa'], ryazhenka: ['#dc9a67', 'milk'], snezhok: ['#84b6e2', 'star'],
  })
  add('treugolnik', tilt(-8, shape('#f4ecd8', 'M5 33 21 4 43 34 19 44Z') +
    paint('#519ec8', 'M9 27 17 13 36 27 41 34 19 42Z') + line(ink, 'M21 5 19 43') +
    place(28, 29, .7, label('treugolnik', '#519ec8', 'milk'))))
  for (const [id, liquid, c, mark] of [
    ['pepsi', '#492921', '#164da6', 'star'], ['borjomi', '#8fcec2', '#227d58', 'leaf'],
    ['ess4', '#558579', '#2794c0', 'milk'], ['ess17', '#669c97', '#9b3446', 'milk'],
    ['narzan', '#a8d6d7', '#256885', 'star'], ['polustrovo', '#97d4d9', '#c8e6f7', 'milk'],
    ['istochnik', '#d9f6ed', '#83aee5', 'leaf'], ['steklo', ivory, '#529bc3', 'milk'],
    ['kefirchik', '#e1f4ee', green, 'milk'], ['shipovnik', '#993118', ivory, 'rosehip'],
    ['kremsoda', '#eebd71', '#f6df99', 'orange'], ['chernoburatino', '#82371a', '#d04032', 'star'],
    ['dushes', '#f5c956', '#97b13a', 'green'], ['sayany', '#94a639', '#dbda6e', 'leaf'],
    ['ochakovo', '#59280e', '#d9a02c', 'grain'], ['nikola', '#482615', '#bc3326', 'grain'],
  ]) add(id, bottle(liquid, c, label(id, c, mark)))
  wrap(tub, {
    smetana: ['#4a9dc5', 'milk'], chudo: ['#f17f9e', 'cherry'], rastishka: ['#69ba49', 'apple'],
    yantar: ['#dea82c', 'cheese'], viola: ['#4c6fb1', 'cheese'], ikorka: ['#d86734', 'fish'],
  })
  wrap(tin, {
    sgush: ['#61bce6', 'milk'], varenka: ['#9c5224', 'milk'], kakao: ['#613d35', 'cocoa'],
    kukuruza: ['#84ae49', 'grain'], tushonka: ['#ad362b', 'meat'], turist: ['#61713b', 'meat'],
    shproty: ['#382e2a', 'fish', gold], kilka: ['#cc4528', 'fish'], saira: ['#3e80ad', 'fish'],
    tresk: ['#cbb475', 'fish'], kapusta: ['#75bb69', 'leaf'], vetchina: ['#df7863', 'meat'], monpanse: ['#4563a7', 'sweet'],
  })
  wrap(jar, {
    kabachok: ['#ca7025', 'leaf'], ogurtsy: ['#759c3f', 'green'], lecho: ['#c5421b', 'tomato'],
    ikra: ['#ee5c22', 'fish'],
    gorchitsa: ['#bd8427', 'grain'], hren: ['#decf99', 'leaf'],
    'dip-salsa': [range.dip.salsa[2], 'tomato'], 'dip-ranch': [range.dip.ranch[2], 'cheese'],
  })
  const bee = oval('#a4deea', 20, 22, 5, 3.8, ink) + oval('#a4deea', 28, 22, 5, 3.8, ink) +
    oval(gold, 24, 28, 8, 5.3, ink) + line(ink, 'M21 24V32M26 24V32', 2.8) + oval(ink, 32, 27, 3)
  const berries = paint(green, 'M23 25Q13 24 15 18Q23 18 23 25Q24 17 34 19Q33 25 23 25Z') +
    oval('#a61433', 24, 31, 4.2, 4, brown) + oval(red, 19, 27, 4, 4, brown) + oval('#d42032', 29, 26, 4, 4, brown)
  for (const [id, main, rim, art] of [['honey', '#e39a26', white, bee], ['jam', '#8e1f2b', '#c8a24a', berries]]) {
    foils.set(id, { main, rim })
    add(id, tilt(8, shape(main, 'M10 9H38V13Q41 15 41 20V39Q41 45 24 45Q7 45 7 39V20Q7 15 10 13Z') +
      shape(rim, 'M8 5Q24 1 40 5V11Q24 14 8 11Z') + line(shade, 'M12 6H35') +
      paint(ivory, 'M8 16Q24 19 40 16V35Q24 39 8 35Z') + art + line('#fff9', 'M12 15L10 19V28M12 39H17')))
  }
}

// Loose food has no label. Let the cut surface and the silhouette do
// the work, including at the smallest six-row backpack size.
export function addSnacks(add) {
  const crust = '#8f4120', dough = '#f5aa48', sugar = '#ffeab9'
  const bun = (top, crumb) => tilt(-16, oval(crust, 24, 27, 20, 14, ink) +
    oval(top, 24, 23, 20, 14, ink) + line(sugar, 'M9 22Q12 14 21 13', 2.6) + crumb)
  const pie = filling => bun(dough, oval(filling, 24, 23, 13, 9, brown) +
    line('#ffffe4ac', 'M15 21Q19 17 24 17'))
  add('pryanik', bun('#a9552d', line('#fcdbc3', 'M10 25Q12 16 20 18T30 16Q37 16 38 23M15 31Q22 28 32 30', 3)))
  add('bulochka', bun(dough, line(crust, 'M15 29Q27 36 31 24T21 20Q15 24 24 25', 2.5)))
  add('vatrushka', pie('#ffe29c'))
  add('chernichnik', pie('#58448c') + oval('#887cca', 29, 20, 3) + oval('#9671bb', 18, 28, 2.3))
  add('slivochnaya', bun('#e78643', line(ivory, 'M8 29Q20 21 26 25T40 21', 5)))
  add('bublik', tilt(-23, oval(crust, 24, 26, 21, 15, ink) + oval(dough, 24, 23, 21, 15, ink) +
    oval(crust, 24, 24, 10, 7, brown) + oval(ink, 24, 26, 8, 4) + line(sugar, 'M8 20Q13 11 23 12', 3)))
  add('sloyka', tilt(-12, shape(dough, 'M7 10H41V37H7Z') + line(crust, 'M8 33H40M8 29H40M11 11 36 28M12 28 38 11') +
    shape('#eb8027', 'M13 19 24 11 35 19 24 27Z', brown) + line(sugar, 'M17 19 24 14')))
  add('cheburek', tilt(-25, shape('#df883a', 'M2 18Q24 14 46 18C42 43 6 43 2 18Z') +
    line(sugar, 'M7 21Q21 41 40 21', 3) + line(crust, 'M12 22h2M22 27h2M26 20h2M32 24h1', 3)))
  add('kalitka', tilt(-24, shape('#b76a37', 'M3 23 10 13 24 9 39 13 45 23 39 36 25 39 10 34Z') +
    oval('#fae6a1', 24, 23, 15, 9, brown) + line(dough, 'M13 22H35M18 27H31', 2.4)))
  const loaf = (c, side) => tilt(-10, shape(side, 'M5 16 17 6H35L43 11V33L30 42H6Z') +
    shape(c, 'M6 40V24Q0 12 16 12Q33 11 29 23V42Z') +
    line(ink, 'M30 24 43 14') + line('#ffffc15e', 'M16 9H32M10 20V32', 2.6) + oval(brown, 18, 25, 2))
  add('borodinsky', loaf('#955334', '#512f27'))
  add('darnitsky', loaf('#d19453', '#8d4b24'))
  add('kirpich', loaf('#ffd884', '#bf7132'))

  add('tomato', place(24, 24, 2.5, badges.tomato))
  add('mandarin', place(23, 24, 2.35, fruit('#ff8e2f')))
  add('aport', place(23, 24, 2.35, badges.apple))
  add('lemon', tilt(-24, shape('#f8d134', 'M4 22Q7 9 26 10L41 16 44 23C43 37 18 46 6 30L3 28Z') +
    line(white, 'M10 22Q13 15 25 15', 3) + line('#da891e', 'M27 32h2M34 28h2', 2)))
  add('cucumber', tilt(32, shape('#75af39', 'M14 10Q24-3 33 9C38 20 37 46 19 45Q10 43 15 33Q19 22 14 10Z') +
    line('#386939', 'M28 10Q34 25 23 39', 4) + line('#d8e876', 'M19 11 21 20M21 28 19 35', 2)))
  add('carrot', tilt(27, shape('#f8892f', 'M13 13Q24 7 35 13L26 43Q24 47 22 43Z') +
    line(green, 'M17 4 24 10V3M24 11 31 4', 4) + line(brown, 'M15 18H23M31 24H24M19 31H24')))
  add('onion', shape('#e8af51', 'M24 3C25 12 42 14 42 28C42 48 6 48 6 28Q6 17 19 11Z') +
    line('#ab6532', 'M21 14Q9 33 23 41M26 12Q40 32 26 41') + line(ivory, 'M14 20Q9 26 13 31', 3))
  for (const [id, c] of [['soktomat', '#db4937'], ['sokyabloko', '#c3d753'], ['sokbereza', '#eaf6e6'],
    ['flask-tea', '#ac5332'], ['gazirovka', '#fa8a2b'], ['mors', '#a32051'], ['travyanoy', '#95a532'], ['kruzhka', '#8d4020']]) {
    const mug = id === 'kruzhka' || id === 'travyanoy'
    add(id, (mug ? line('#cee7db', 'M34 16Q52 19 34 31', 6) : '') + tilt(mug ? 0 : -8,
      shape('#a4cfda', 'M6 10H37L33 39Q21 46 10 39Z') + paint(c, 'M8 15H35L31 38Q21 43 12 38Z') +
      oval(mug ? ivory : c, 21.5, 12, 15.5, 5, ink) +
      line('#ffffffa8', 'M12 18 14 35M17 20 18 37M31 19 29 34', 2.5)))
  }
  add('uha', shape('#b9e0de', 'M3 21Q9 53 39 37L45 21Z') +
    oval('#eca02d', 24, 21, 21, 9, ink) + oval(white, 14, 19, 4, 2) +
    line(ink, 'M29 23 42 4', 4) + line('#b4cfd7', 'M28 23 42 4') + place(23, 23, .95, fish))
}

export function addTreats(add) {
  add('pirozhok', tilt(-24, shape('#c66a28', 'M3 25Q9 11 25 11T45 24Q39 39 22 38T3 25Z') +
    paint('#fbb650', 'M5 24Q13 8 33 14L42 22Q19 34 5 24Z') + line('#914329', 'M9 23 16 18 23 23 29 17 39 22', 3)))
  const navy = '#154887'
  add('vafli', flatBox('vafli', white, line(navy, 'M8 18Q11 15 15 18T23 18T31 18T37 18M9 23H24', 2.6) +
    paint(gold, 'M14 34L31 24L37 28L20 37Z') + line(brown, 'M18 32L23 35M23 30L28 33M28 27L33 30', 1.6), navy))
  add('leningrad', flatBox('leningrad', navy, paint('#e2e7eb', 'M4 20H38V33H4Z') +
    line(navy, 'M8 25H35', 3.6) + line(brown, 'M14 30H29', 1.7), '#e2e7eb'))
  add('kopeek', flatBox('kopeek', '#1856ad', oval(gold, 15, 25, 8, 8, brown) +
    line(brown, 'M12 22L11 25H14M14 22V28M17 22H19V28H17V22M17 25H19', 1.4) +
    line(white, 'M26 23H35M5 35H37', 3.4) + line(gold, 'M26 29H34')))
  foils.set('fruktovoe', { main: '#cd3151', rim: ivory })
  add('fruktovoe', tilt(-9, shape(ivory, 'M6 12H42L38 39Q24 46 10 39Z') +
    line('#e78587', 'M10 16L13 38M17 19L18 40M24 19V41M31 19L30 40M38 15L35 38', 3) +
    oval(ivory, 24, 12, 18, 7, ink) + line('#bf2948', 'M14 12H33M12 26H21', 3.4) +
    oval('#142f47', 30, 29, 6.5, 10) + oval(white, 30, 32, 4, 6) + oval(white, 29, 23, 2) +
    paint(gold, 'M28 24H22L27 27Z')))
  foils.set('sovcup', { main: '#eff5fa', rim: red })
  add('sovcup', tilt(12, shape(white, 'M8 17Q12 1 24 2Q36 1 40 17L35 41Q24 45 13 41Z') +
    line('#8cadcb', 'M16 13H18M23 8H25M29 15H33M10 19Q23 23 38 19', 2.7) +
    line('#cc261d', 'M15 31L34 25M21 36L32 32', 3.6)))
  for (const [id, main, mark] of [
    ['lasunka', '#295496', line(white, 'M15 12V36M21 13V31', 3) + oval(red, 28, 34, 6, 4, white) +
      paint('#76ba7e', 'M25 10H35L32 30Z')],
    ['lakomka', '#58270f', line(gold, 'M16 14L32 11M18 37H30', 3) +
      oval('#9c5329', 24, 25, 8, 9, ink) + oval(ivory, 24, 21, 6, 4, brown) + line(gold, 'M20 27H21M26 30H27')],
  ]) {
    foils.set(id, { main, rim: ivory })
    add(id, tilt(15, shape(main, 'M10 4H38L36 12V36L38 44H10L12 36V12Z') +
      line('#fff8', 'M13 8H35M13 40H35M14 13V34') + mark))
  }
  add('petushok', tilt(21, line('#ebb678', 'M24 18V45', 4) +
    shape('#fe8428', 'M9 20 4 14 10 11 13 5 19 9 21 7 24 21Q35 20 40 6Q48 16 34 27Q19 39 9 20Z') + oval(ink, 14, 14, 2)))
  add('ledenets', tilt(18, line(ivory, 'M24 18V45', 3.6) + oval('#d91843', 24, 15, 13, 13, ink) +
    paint(white, 'M12 14Q19 21 30 26Q27 28 23 27Q15 24 12 19ZM17 5Q21 14 34 19L36 15Q25 11 22 3Z') +
    line('#ffffffc9', 'M16 11Q17 8 20 8', 2.6)))
  add('hlopushka', tilt(28, shape(red, 'M12 8H36V39H12Z') + oval(ivory, 24, 8, 12, 4, ink) +
    line(gold, 'M14 18 34 12M14 29 34 23M20 38 34 33', 4) + line(white, 'M24 39 30 45')))
  // A toasted piece always keeps its skewer, even after it cools.
  const skewer = line(ink, 'M24 3V45', 5) + line('#edb75d', 'M24 3V45', 2.5)
  const cooked = {
    bread: shape('#bb692c', 'M7 13Q9 1 24 6Q39 0 41 13L37 19V31H11V19Z') +
      line('#754129', 'M14 15 20 24M22 13 28 23M30 14 36 21', 3),
    sausage: oval('#d05a33', 24, 18, 9, 16, ink) + line(brown, 'M16 15 24 10M17 23 27 16M20 29 30 22', 3),
    potato: oval('#bb8045', 24, 18, 16, 13, ink) + line(brown, 'M13 19h3M22 12h4M28 24h2', 3),
    mushroom: shape('#ecc278', 'M19 13H29L31 30H17Z') + shape('#a14f29', 'M6 18Q24-10 42 18L31 23H17Z') +
      line('#ffa947', 'M15 14Q21 8 28 9', 2.4),
    fish: place(24, 18, 1.95, fish),
    chunks: shape('#ffb170', 'M10 5 36 7 34 17H12ZM14 20H36L39 31 12 34Z') +
      line(brown, 'M14 9 35 13M17 23 34 27', 2.6),
  }
  for (const [id, art] of Object.entries(cooked)) add('fire-' + id, tilt(26, skewer + art))
}

function giftArt({ kind, color, accent, letter }) {
  const hex = n => '#' + n.toString(16).padStart(6, '0')
  const c = hex(color), trim = accent && hex(accent)
  const eyes = oval(ink, 20, 16, 1.5) + oval(ink, 28, 16, 1.5)
  if (kind === 'balloon') return tilt(12,
    line(ink, 'M24 33C17 39 30 39 22 46', 1.5) + shape(c, 'M24 30L20 36H28Z') +
    shape(c, 'M24 2C4 2 7 27 24 32C41 27 44 2 24 2Z') + line(ivory, 'M15 14Q15 9 20 7', 3))
  if (kind === 'block') return shape(c, 'M4 13L13 5H44V34L35 43H4Z') +
    shape(shade, 'M35 13L44 5V34L35 43Z') + line(ink, 'M4 13H35') +
    paint(ivory, 'M7 16H32V40H7Z') +
    `<text x="19.5" y="36" text-anchor="middle" font-size="21" font-weight="bold" fill="${ink}" stroke="none">${letter}</text>`
  if (kind === 'book') return tilt(12, shape(c, 'M10 6Q7 9 7 11V39Q7 43 12 43H39V6Z') +
    shape(ivory, 'M11 38H39V42H11Q7 40 11 38Z') + line(trim, 'M12 7V36M18 13H34', 2.5) +
    paint(trim, 'M26 17L29 23L35 24L30 28L31 34L26 31L20 34L21 28L16 24L23 23Z'))
  if (kind === 'box') return tilt(-9, shape(c, 'M4 10H44V38H4Z') +
    shape(ivory, 'M4 34H44V39H4Z') + line(trim, 'M12 16H36', 3) +
    [red, gold, green, blue].map((t, i) => oval(t, 12 + i * 8, 25, 4, 4, ivory)).join(''))
  if (kind === 'bear') return [11, 37].map(x => oval(c, x, 10, 6, 6, ink) + oval(trim, x, 10, 3) +
    oval(c, x, 31, 5, 7, ink)).join('') + oval(c, 24, 32, 12, 11, ink) +
    oval(c, 24, 16, 15, 12, ink) + oval(trim, 24, 21, 7, 5) + eyes + oval(ink, 24, 19, 3, 2) +
    shape(red, 'M16 26L32 34V26L16 34Z') + [15, 33].map(x => oval(trim, x, 39, 6, 5, ink)).join('')
  if (kind === 'truck') return shape(c, 'M3 32V19L9 10H21V27H44V33Z') +
    shape('#b1e7fa', 'M7 20L11 13H17V20Z') + shape(gold, 'M22 13H46L42 26H24Z') +
    line(brown, 'M28 16V23M34 16V23M40 16V23') +
    [12, 35].map(x => oval(ink, x, 34, 7) + oval(ivory, x, 34, 3)).join('')
  if (kind === 'rings') return oval(red, 24, 8, 6, 6, ink) +
    [blue, green, gold, red].map((t, i) => oval(t, 24, 16 + i * 7.5, 9 + i * 3, 5, ink)).join('')
  if (kind === 'pail') return line(gold, 'M24 29L37 8', 4) + oval(gold, 37, 8, 5, 7, ink) +
    shape(c, 'M8 18H40L35 41Q24 45 13 41Z') + oval(c, 24, 18, 17, 4, ink) +
    line(ivory, 'M10 20C11 38 37 38 38 20', 3) + line(white, 'M14 24L17 36')
  if (kind === 'flowers') return tilt(15, shape(green, 'M24 40Q4 26 4 13L24 23L43 8Q41 29 24 40Z') +
    shape(ivory, 'M11 21H38L26 43H22Z') + line(red, 'M17 32L31 34M30 30L19 35', 3) +
    [[13, 17], [31, 12], [23, 10], [35, 21], [22, 21]].map(([x, y]) =>
      oval(c, x, y, 7, 7, ink) + oval(shade, x, y, 3.5) + oval(c, x, y, 1.6)).join(''))
  const face = oval('#ffdbad', 24, 16, 10, 9, ink) + eyes + line(red, 'M22 20Q24 22 26 20')
  if (kind === 'nest') return shape(c, 'M10 18C8 -3 40 -3 38 18C45 32 43 44 36 44H12Q1 40 10 18Z') +
    face + oval(gold, 24, 34, 10, 8, ink) + paint(red, 'M24 29Q36 32 24 40Q12 32 24 29Z')
  return [10, 38].map(x => oval(trim, x, 17, 5, 9, ink)).join('') +
    line(brown, 'M19 36V44M29 36V44', 5) + shape(c, 'M18 22H30L40 38Q24 43 8 38Z') +
    oval(trim, 24, 13, 13, 11, ink) + face + paint(trim, 'M14 13Q18 1 33 10Q28 14 22 9Z')
}

export function addPlaythings(add) {
  for (const [id, gift] of Object.entries(presents)) add(id, giftArt(gift))
  add('myach', tilt(27, oval('#df523f', 24, 24, 19, 19, ink) +
    shape('#65c9cb', 'M6 18Q24 31 42 18Q45 24 41 32Q24 42 7 32Q3 24 6 18Z') +
    line(ivory, 'M7 20Q23 33 41 20M12 15Q14 10 22 9', 2.8)))
  add('tetrad', tilt(-12, shape('#88b995', 'M7 4H40V44H7Z') + line('#548062', 'M10 6V42', 3.6) +
    line(white, 'M10 12V15M10 32V35', 1.5) + shape('#a8c8a6', 'M15 11H36V30H15Z', '#426a56') +
    line(ink, 'M19 16H32M18 21H33M18 25H33', 1.5) + paint('#2b5274', 'M24 37L36 32L32 42L30 37L34 34L29 37Z')))
  add('samolyotik', shape('#d7edee', 'M2 21 46 5 33 40 21 31 12 42 12 27Z') +
    shape(white, 'M16 28 46 5 33 40Z') + line(ink, 'M12 27 46 5') + paint('#7aa9b7', 'M13 38 16 30 20 31Z'))
  add('tarelka', tilt(-22, oval('#af4022', 24, 27, 22, 10, ink) +
    oval('#fb7232', 24, 22, 21, 10, ink) + oval(gold, 24, 21, 14, 6, '#bb4621') +
    line(white, 'M10 19Q14 15 23 15')))
  add('nevalyashka', tilt(-10, oval(red, 24, 31, 15, 14, ink) + oval('#e14730', 24, 16, 13, 13, ink) +
    oval('#ffdfae', 24, 15, 9, 9, ink) + oval(ink, 21, 14, 1.5) + oval(ink, 27, 14, 1.5) +
    line(red, 'M22 19H26') + oval(white, 10, 26, 4, 4, ink) + oval(white, 38, 26, 4, 4, ink) + oval(ivory, 24, 35, 3)))
  add('yula', tilt(10, line('#add2df', 'M24 6V43', 4) + oval(red, 24, 6, 8, 4, ink) +
    shape(blue, 'M4 26Q24 2 44 26Q24 53 4 26Z') + shape(gold, 'M4 25Q24 31 44 25L37 34Q25 39 11 34Z') +
    line(ivory, 'M15 20 21 17')))
  add('puzyri', tilt(-14, shape('#4789d5', 'M7 17H26V43H7Z') + shape(gold, 'M6 11H27V18H6Z') +
    oval(ivory, 17, 30, 6) + oval('#a0efedad', 33, 12, 9, 9, white) +
    oval('#ec8aeaaa', 36, 30, 6, 6, white) + line(white, 'M30 10 33 8M34 29h2')))
  add('pistolet', tilt(-8, shape('#4bc0de', 'M4 11H39V24H24V31H16L14 42H4L9 24H4Z') +
    shape('#fda725', 'M11 6H31V15H11ZM37 13H45V22H37Z') + line(ink, 'M11 20H26M9 37 11 30')))
}

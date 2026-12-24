import { away, pack, paint, printer } from './sheet.js'

// Gauges, name plates, warnings and paper for the control room of the substation, drawn from scratch.
const { PI, cos, sin } = Math
export const feeders = ['ТН-110', 'ВЛ-110 №1', 'Т-1 110 кВ', 'ЗАЩИТЫ Т-1', 'Т-1 10 кВ', 'Ф-1  Ф-2', 'Ф-3  Ф-4', 'ЗАЩИТЫ Ф', 'СИГНАЛ', 'СВ-110', 'СВ-10', 'ЗАЩИТЫ СВ', 'Ф-5  Ф-6', 'Т-2 10 кВ', 'Т-2 110 кВ', 'ЗАЩИТЫ Т-2', 'ВЛ-110 №2']
const gauges = [['A', 0.36], ['A', 0.52], ['kV', 0.71], ['kV', 0.74], ['MW', 0.43], ['Hz', 0.5]]
const sizes = {
  dial: [220, 220], wheel: [220, 220], scheme: [900, 520], journal: [260, 180], cover: [180, 250], dontSwitch: [230, 130], stop: [230, 130], climb: [190, 190], aid: [300, 430], rules: [210, 300], bolt: [150, 140],
  keys: [240, 280], boards: [512, 512], quilt: [200, 260], clock: [220, 220], speaker: [160, 160], relay: [110, 150], steel: [128, 128], binders: [300, 150],
  scuff: [260, 280], flakes: [260, 280], halo: [128, 128], tiles: [256, 256], marble: [220, 300], meter: [160, 160], battery: [250, 100], damp: [300, 220], crack: [160, 300], tread: [220, 380],
}
feeders.forEach((_, i) => { sizes['plate' + i] = [200, 44] })
gauges.forEach((_, i) => { sizes['gauge' + i] = [120, 120] })
export const size = 1792
export const crops = pack(sizes, size)
// Only the plates on the door are seen from the yard. The rest waits until somebody comes near.
export const outSize = 460
export const outCrops = pack({ doorSign: [300, 120], bolt: [150, 140] }, outSize)

const speck = (t, w, h, n, colours, r = 1) => { for (let i = 0; i < n; i++) t.rect((i * 73.13) % w, (i * 41.77 + i * i * 0.37) % h, r + i % 3 * r / 2, r, colours[i % colours.length]) }
const zigzag = (t, x, y, s, color) => t.shape(color, [x + 8 * s, y - 34 * s], [x - 15 * s, y + 3 * s], [x - 1 * s, y + 1 * s], [x - 9 * s, y + 32 * s], [x + 16 * s, y - 7 * s], [x + 2 * s, y - 5 * s])
const lines = (t, x, y, w, n, step, color, h = 4) => { for (let i = 0; i < n; i++) t.rect(x, y + i * step, w * (0.7 + 0.3 * sin(i * 2.3) ** 2), h, color) }

const die = i => { const v = sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v) }
// Boots, chairs and mops leave dull streaks low on a painted wall.
function rub(t, w, h, seed) {
  for (let i = 0; i < 46; i++) { const x = w * die(i + seed), y = h * (0.35 + 0.6 * die(i + seed + 60)), l = 6 + 26 * die(i + seed + 90); t.line(`rgba(44,58,54,${0.08 + 0.16 * die(i + 7)})`, 0.8 + die(i) * 1.6, [x, y], [x + l, y + 5 * die(i + 5) - 2.5]) }
  for (let i = 0; i < 9; i++) { const x = w * die(i + seed + 30); t.rect(x, h * 0.5, 3 + 9 * die(i), h * 0.46, `rgba(58,66,56,${0.03 + 0.04 * die(i + 3)})`) }
}
const drawings = {
  // Figures round the edge of the dial, one through nine and nought.
  dial(t, w) {
    const m = w / 2
    t.disc(m, m, m - 1, '#1a1a1b'); t.disc(m, m, m - 5, '#e9e4d3')
    for (let i = 0; i < 10; i++) { const a = -PI / 3 - i * PI / 6; t.text(String((i + 1) % 10), m + cos(a) * m * 0.72, m + sin(a) * m * 0.72, 'bold 34px Arial', '#26241f') }
  },
  // The finger wheel with ten holes. The figures show through them.
  wheel(t, w) {
    const m = w / 2, { g } = t
    t.disc(m, m, m * 0.95, '#2c2c2e'); t.disc(m, m, m * 0.92, '#1b1b1d')
    g.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 10; i++) { const a = -PI / 3 - i * PI / 6; t.disc(m + cos(a) * m * 0.72, m + sin(a) * m * 0.72, m * 0.165, '#000') }
    g.globalCompositeOperation = 'source-over'
    t.disc(m, m, m * 0.44, '#3a3a3c'); t.disc(m, m, m * 0.4, '#e6e0cd'); t.text('0-23', m, m, 'bold 24px Arial', '#5b564b')
  },
  // One line for each phase bundle: two incoming lines, two transformers and the busbars.
  scheme(t, w, h) {
    t.rect(0, 0, w, h, '#e9e6d6'); t.rect(6, 6, w - 12, h - 12, '#f3f1e6')
    t.text('ПС 110/10 кВ «КУЗНЕЧНАЯ»', w / 2, 34, 'bold 27px Arial', '#2f3336')
    t.text('Схема электрических соединений', w / 2, 62, '18px Arial', '#4b4f52')
    const sky = '#2f9cc4', dark = '#8d2f3a', black = '#33373a'
    const breaker = (x, y, c) => { t.rect(x - 9, y - 9, 18, 18, c); t.rect(x - 6, y - 6, 12, 12, '#f3f1e6') }
    const blade = (x, y, c) => { t.line(c, 4, [x, y - 12], [x + 11, y + 8]); t.line(c, 4, [x - 7, y + 12], [x + 7, y + 12]) }
    for (const [k, x] of [250, 650].entries()) {
      t.line(sky, 5, [x, 96], [x, 262]); t.shape(sky, [x - 9, 96], [x + 9, 96], [x, 80])
      t.text(`ВЛ-110 №${k + 1}`, x + 62, 92, '17px Arial', black)
      blade(x, 128, sky); breaker(x, 172, sky); t.text(`В-110 Т-${k + 1}`, x + 62, 172, '16px Arial', black)
      for (const y of [284, 316]) { t.disc(x, y, 25, k ? sky : sky); t.disc(x, y, 20, '#f3f1e6') }
      t.disc(x, 316, 25, dark); t.disc(x, 316, 20, '#f3f1e6')
      t.text(`Т-${k + 1}`, x + 50, 300, 'bold 21px Arial', black)
      t.line(dark, 5, [x, 341], [x, 420]); breaker(x, 382, dark)
    }
    t.line(sky, 5, [250, 214], [650, 214]); breaker(450, 214, sky); t.text('СВ-110', 450, 190, '16px Arial', black)
    t.line(dark, 9, [70, 420], [425, 420]); t.line(dark, 9, [475, 420], [830, 420]); t.line(dark, 5, [425, 420], [475, 420]); breaker(450, 420, dark)
    for (let i = 0; i < 10; i++) {
      const x = 92 + i * 38 + (i > 4 ? 402 - 38 * 5 + 152 : 0)
      t.line(dark, 4, [x, 420], [x, 478]); breaker(x, 446, dark); t.shape(dark, [x - 7, 476], [x + 7, 476], [x, 490]); t.text('Ф-' + (i + 1), x, 502, '14px Arial', black)
    }
  },
  journal(t, w, h) {
    t.rect(0, 0, w, h, '#efe9d6')
    for (let i = 1; i < 12; i++) t.rect(8, 12 + i * 13.5, w - 16, 1, '#a9c0cf')
    for (const x of [34, w / 2 - 6, w / 2 + 34]) t.rect(x, 10, 1, h - 20, '#d08d86')
    for (let i = 0; i < 8; i++) for (const x of [40, w / 2 + 40]) if (x < 60 || i < 4) {
      t.text(['7.05', '8.00', '9.40', '12.15', '15.30', '18.10', '20.00', '22.45'][i], x - 8, 19 + i * 13.5, 'italic 9px Georgia', '#3a4d80', 30)
      t.line('#3a4d80', 1.1, ...Array.from({ length: 16 }, (_, j) => [x + 14 + j * (4 + (i * 7) % 3), 20 + i * 13.5 + 2.6 * sin(j * 2.4 + i * 1.7)]).filter(([u]) => u < x + 82))
    }
    t.rect(w / 2 - 2, 0, 4, h, '#cfc6ae')
  },
  cover(t, w, h) {
    t.rect(0, 0, w, h, '#4c3a34'); t.rect(0, 0, 22, h, '#2c2320'); t.rect(44, 46, 116, 74, '#e6dcc2')
    t.text('ОПЕРАТИВНЫЙ', 102, 72, 'bold 13px Arial', '#38302a'); t.text('ЖУРНАЛ', 102, 94, 'bold 17px Arial', '#38302a')
  },
  dontSwitch(t, w, h) { t.rect(0, 0, w, h, '#b8372e'); t.rect(9, 9, w - 18, h - 18, '#f3efe4'); t.text('НЕ ВКЛЮЧАТЬ!', w / 2, 48, 'bold 27px Arial', '#b8372e'); t.text('РАБОТАЮТ ЛЮДИ', w / 2, 86, 'bold 23px Arial', '#b8372e') },
  stop(t, w, h) { t.rect(0, 0, w, h, '#b8372e'); t.rect(9, 9, w - 18, h - 18, '#f3efe4'); t.text('СТОЙ!', 78, 46, 'bold 32px Arial', '#2a2826'); t.text('НАПРЯЖЕНИЕ', 82, 88, 'bold 19px Arial', '#2a2826'); zigzag(t, 190, 64, 1.05, '#b8372e') },
  climb(t, w, h) { t.rect(0, 0, w, h, '#2f7a4d'); t.disc(w / 2, h / 2, 78, '#f3efe4'); t.text('ВЛЕЗАТЬ', w / 2, 80, 'bold 28px Arial', '#2a2826'); t.text('ЗДЕСЬ', w / 2, 114, 'bold 28px Arial', '#2a2826') },
  // How to free somebody from a live wire, in three small pictures.
  aid(t, w, h) {
    t.rect(0, 0, w, h, '#efe7cf'); t.rect(0, 0, w, 62, '#a63a30')
    t.text('ПЕРВАЯ ПОМОЩЬ', w / 2, 24, 'bold 25px Arial', '#f7f0dc'); t.text('при поражении током', w / 2, 47, '17px Arial', '#f7f0dc')
    const man = (x, y, c, a) => { t.disc(x, y, 10, '#d9a67f'); t.line(c, 17, [x, y + 20], [x + 26 * sin(a), y + 20 + 30 * cos(a)]); t.line('#3b4654', 8, [x + 26 * sin(a), y + 24 + 30 * cos(a)], [x + 26 * sin(a) + 24 * sin(a + 0.3), y + 24 + 30 * cos(a) + 26 * cos(a + 0.3)]) }
    ;[['1. Отключи ток', '#c8d8d2'], ['2. Отбрось провод сухой палкой', '#d9d5bb'], ['3. Вызови врача, помогай дышать', '#d5cbd0']].forEach(([words, back], i) => {
      const y = 74 + i * 118
      t.rect(14, y, w - 28, 88, back); t.text(words, w / 2, y + 102, 'bold 14px Arial', '#38332c', w - 30)
      if (i === 0) { t.rect(192, y + 14, 50, 56, '#5d6b68'); t.line('#d23b2e', 9, [217, y + 42], [236, y + 22]); man(126, y + 16, '#3f6f9b', 0.1); t.line('#3f6f9b', 8, [128, y + 36], [186, y + 34]) }
      if (i === 1) { t.line('#2e2c2a', 4, [196, y + 2], [200, y + 46], [230, y + 66]); man(74, y + 16, '#3f6f9b', 0.1); t.line('#a67a44', 5, [84, y + 42], [206, y + 50]); man(232, y + 52, '#8c5a3c', 1.4) }
      if (i === 2) { man(92, y + 62, '#8c5a3c', 1.5); man(166, y + 22, '#e9e6de', -0.5); t.rect(216, y + 20, 40, 40, '#f4f1ea'); t.rect(231, y + 25, 10, 30, '#c2352c'); t.rect(221, y + 35, 30, 10, '#c2352c') }
    })
  },
  rules(t, w, h) { t.rect(0, 0, w, h, '#e8e1cb'); t.text('ИНСТРУКЦИЯ', w / 2, 30, 'bold 22px Arial', '#37332d'); t.text('дежурному', w / 2, 54, '17px Arial', '#37332d'); lines(t, 20, 76, w - 40, 16, 12.4, '#7a7468', 3) },
  doorSign(t, w, h) { t.rect(0, 0, w, h, '#27466b'); t.rect(5, 5, w - 10, h - 10, '#2f5480'); t.text('ЩИТ', w / 2, 40, 'bold 38px Arial', '#f1efe4'); t.text('УПРАВЛЕНИЯ', w / 2, 82, 'bold 36px Arial', '#f1efe4', w - 30) },
  bolt(t, w, h) { t.shape('#26221b', [w / 2, 2], [w - 3, h - 4], [3, h - 4]); t.shape('#efbf35', [w / 2, 18], [w - 18, h - 12], [18, h - 12]); zigzag(t, w / 2, h * 0.6, 1.1, '#26221b') },
  keys(t, w, h) {
    t.rect(0, 0, w, h, '#9a7147'); speck(t, w, h, 90, ['#8a633c', '#a67c50'], 5)
    for (let i = 0; i < 24; i++) {
      const x = 24 + i % 6 * 38, y = 34 + (i / 6 | 0) * 62
      t.rect(x - 13, y - 22, 26, 11, '#e7dfc8'); t.text(String(i + 1), x, y - 16, 'bold 9px Arial', '#3a332a'); t.disc(x, y - 5, 2.5, '#3b3a38')
      if (i % 7 === 4) continue
      t.disc(x, y + 5, 6, '#b7b2a4'); t.disc(x, y + 5, 3, '#9a7147'); t.rect(x - 1.5, y + 9, 3, 18, '#b7b2a4'); t.rect(x, y + 20, 6, 3, '#b7b2a4'); if (i % 3 === 0) t.disc(x + 7, y + 13, 6, ['#b8372e', '#2f7a4d', '#d9b13a'][i / 3 % 3 | 0])
    }
  },
  // Painted floor boards, worn pale along the way that everybody walks.
  boards(t, w, h) {
    for (let i = 0; i < 8; i++) {
      t.rect(i * 64, 0, 64, h, ['#8a5234', '#854d31', '#8f5738', '#814a2f'][(i * 3) % 4])
      for (let j = 0; j < 26; j++) t.rect(i * 64 + 4 + (j * 23) % 54, (j * 97 + i * 131) % h, 1.5, 26 + j * 5 % 50, j % 3 ? '#7a452b' : '#97613f')
      t.rect(i * 64, 0, 2.5, h, '#4c2a1b'); t.rect(i * 64, (i * 197) % h, 64, 2.5, '#5a3322')
      for (const y of [6, h - 8]) for (const u of [14, 48]) t.disc(i * 64 + u, ((i * 197) % h + y) % h, 1.8, '#4c2a1b')
    }
    speck(t, w, h, 160, ['#a06b48', '#6d3d27', '#ab7a57'], 2)
  },
  quilt(t, w, h) { t.rect(0, 0, w, h, '#3d4447'); for (let i = 0; i < 9; i++) { t.rect(i * 23 + 6, 0, 2, h, '#2c3235'); t.rect(i * 23 + 9, 0, 5, h, '#495155') } speck(t, w, h, 120, ['#343a3d', '#525a5e'], 3) },
  clock(t, w) {
    const m = w / 2
    t.disc(m, m, m - 1, '#6d6f70'); t.disc(m, m, m - 9, '#f1eee2')
    for (let i = 0; i < 60; i++) { const a = i * PI / 30, r = i % 5 ? 0.83 : 0.76; t.line('#2b2b2b', i % 5 ? 1.6 : 4.5, [m + cos(a) * m * r, m + sin(a) * m * r], [m + cos(a) * m * 0.88, m + sin(a) * m * 0.88]) }
    for (const [n, x, y] of [['12', 0, -0.6], ['3', 0.62, 0], ['6', 0, 0.6], ['9', -0.62, 0]]) t.text(n, m + x * m, m + y * m, 'bold 30px Arial', '#2b2b2b')
    t.text('Стрела', m, m + 26, 'italic 12px Georgia', '#77736a')
  },
  speaker(t, w, h) { t.rect(0, 0, w, h, '#d9ceb4'); for (let i = 0; i < 13; i++) t.rect(14, 14 + i * 8, w - 28, 4, '#6a5a44'); t.disc(w / 2, 138, 10, '#5a4b39'); t.rect(20, 134, 30, 7, '#b9ab8c') },
  // A protection relay behind its little window.
  relay(t, w, h) { t.rect(0, 0, w, h, '#1f2123'); t.rect(9, 9, w - 18, h - 38, '#5b6864'); t.rect(14, 14, w - 28, h - 48, '#39423f'); t.disc(w / 2, 48, 23, '#b18a52'); t.disc(w / 2, 48, 15, '#8a5a36'); t.rect(24, 80, 62, 10, '#c9c2ac'); t.line('#d8d3c2', 3, [22, 22], [52, 16]); t.rect(20, h - 23, w - 40, 13, '#d9d3c0') },
  steel(t, w, h) { t.rect(0, 0, w, h, '#6d716f'); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) t.line((i + j) % 2 ? '#8d918e' : '#555957', 3, ...((i + j) % 2 ? [[i * 16 + 3, j * 16 + 13], [i * 16 + 13, j * 16 + 3]] : [[i * 16 + 3, j * 16 + 3], [i * 16 + 13, j * 16 + 13]])) },
  binders(t, w, h) { t.rect(0, 0, w, h, '#2f2722'); for (let i = 0; i < 12; i++) { t.rect(i * 25 + 1, 8 + i * 7 % 12, 23, h, ['#6f3a33', '#3c5a4a', '#40506a', '#8a7850', '#4d4642'][i * 3 % 5]); t.rect(i * 25 + 5, 44, 15, 46, '#ddd2b6'); lines(t, i * 25 + 7, 52, 11, 4, 9, '#5d564a', 2) } },
  // Marks of age on clear paper: oil paint that flakes off, a brown edge left by water, a crack, a worn floor.
  scuff(t, w, h) { rub(t, w, h, 3) },
  flakes(t, w, h) {
    for (let i = 0; i < 11; i++) {
      const x = w * (0.14 + 0.72 * die(i)), y = h * (0.2 + 0.68 * die(i + 40)), r = 3 + 13 * die(i + 80) ** 3
      const edge = (k, dx, dy) => Array.from({ length: 11 }, (_, j) => { const a = j * PI / 5.5, q = r * k * (0.6 + 0.7 * die(i * 13 + j)); return [x + dx + q * cos(a), y + dy + q * sin(a) * 1.25] })
      t.shape('rgba(40,60,55,.55)', ...edge(1.08, 1, 1.4)); t.shape(i % 3 ? '#c4c0af' : '#8f9c93', ...edge(1, 0, 0))
    }
    rub(t, w, h, 9)
  },
  halo(t, w) { const g = t.g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); for (const [at, a] of [[0, 0.85], [0.16, 0.5], [0.4, 0.14], [0.7, 0.035], [1, 0]]) g.addColorStop(at, `rgba(255,255,255,${a})`); t.rect(0, 0, w, w, g) },
  // Small floor tiles in two colours, some of them replaced and some worn.
  tiles(t, w) {
    t.rect(0, 0, w, w, '#4a3a30')
    for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { const s = w / 12, k = die(i * 12 + j); t.rect(i * s + 0.8, j * s + 0.8, s - 1.6, s - 1.6, (i + j) % 2 ? ['#9a6a4b', '#a07050', '#8f6146'][k * 3 | 0] : ['#c7b18a', '#bfa981', '#cdb893'][k * 3 | 0]); if (k > 0.86) t.rect(i * s + 3, j * s + 3, s * 0.6, 2, 'rgba(60,44,34,.35)') }
  },
  marble(t, w, h) {
    t.rect(0, 0, w, h, '#b9bab6')
    for (let i = 0; i < 16; i++) t.line(`rgba(${i % 3 ? '236,236,232' : '120,124,126'},${0.16 + 0.2 * die(i)})`, 1 + 3 * die(i + 9), ...Array.from({ length: 9 }, (_, j) => [w * (die(i + 20) * 1.4 - 0.2) + j * 16 + 12 * sin(j + i), h * (die(i + 50) * 1.3 - 0.3) + j * 22 + 9 * cos(j * 1.7 + i)]))
    for (const [x, y] of [[8, 8], [w - 8, 8], [8, h - 8], [w - 8, h - 8]]) { t.disc(x, y, 4.5, '#6a5a3a'); t.disc(x, y, 2.6, '#d6b56c') }
  },
  meter(t, w) {
    const m = w / 2
    t.disc(m, m, m - 1, '#f1ecd9')
    for (let k = 0; k <= 12; k++) { const a = PI * (0.86 + k * 0.107); t.line('#2a2a28', k % 3 ? 1.8 : 4, [m + cos(a) * m * 0.8, m + 14 + sin(a) * m * 0.8], [m + cos(a) * m * 0.66, m + 14 + sin(a) * m * 0.66]) }
    t.line('#1c1c1c', 3.4, [m, m + 14], [m - m * 0.34, m + 14 - m * 0.62]); t.disc(m, m + 14, 7, '#1c1c1c'); t.text('V', m, m + 44, 'bold 22px Georgia', '#2a2a28')
  },
  battery(t, w, h) { t.rect(0, 0, w, h, '#b8372e'); t.rect(6, 6, w - 12, h - 12, '#f3efe4'); t.text('АККУМУЛЯТОРНАЯ', w / 2, 36, 'bold 23px Arial', '#2a2826', w - 26); t.text('ОГНЕОПАСНО', w / 2, 70, 'bold 21px Arial', '#b8372e') },
  damp(t, w, h) {
    const edge = k => Array.from({ length: 72 }, (_, i) => { const a = i * PI / 36, q = k * (0.8 + 0.09 * sin(2 * a + 1) + 0.07 * sin(3 * a + 2.2) + 0.03 * sin(7 * a)); return [w / 2 + cos(a) * q * w * 0.49, h / 2 + sin(a) * q * h * 0.49] })
    for (const [k, color] of [[1, 'rgba(140,108,62,.2)'], [0.985, 'rgba(236,230,212,.35)'], [0.9, 'rgba(170,142,96,.13)'], [0.72, 'rgba(160,132,88,.12)'], [0.45, 'rgba(150,120,76,.12)']]) t.shape(color, ...edge(k))
  },
  crack(t, w, h) {
    const run = (x, y, n, lean, weight) => t.line('rgba(74,66,54,.72)', weight, ...Array.from({ length: n }, (_, i) => [x + lean * i + 9 * sin(i * 2.1 + x), y + i * 17]))
    run(w * 0.5, 6, 17, 1.6, 2.2); run(w * 0.5 + 8, 90, 8, -8, 1.4); run(w * 0.55, 160, 7, 9, 1.2)
  },
  tread(t, w, h) { for (let i = 0; i < 90; i++) t.rect(20 + (i * 47.7) % (w - 60), 10 + (i * 83.1) % (h - 60), 2 + i % 4, 22 + (i * 13) % 46, `rgba(196,152,112,${0.16 + 0.05 * (i % 5)})`) },
}
feeders.forEach((words, i) => { drawings['plate' + i] = (t, w, h) => { t.rect(0, 0, w, h, '#2c2f2e'); t.rect(3, 3, w - 6, h - 6, '#efece0'); t.text(words, w / 2, h / 2 + 1, 'bold 25px Arial', '#2a2c2b', w - 16) } })
gauges.forEach(([unit, share], i) => {
  drawings['gauge' + i] = (t, w) => {
    const x = 98, y = 98, at = (u, r) => { const a = PI + u * PI / 2; return [x + cos(a) * r, y + sin(a) * r] }
    t.rect(0, 0, w, w, '#1b1c1d'); t.rect(8, 8, w - 16, w - 16, '#f0ede0')
    for (let k = 0; k <= 20; k++) t.line('#26282a', k % 5 ? 1.4 : 3, at(k / 20, k % 5 ? 72 : 67), at(k / 20, 79))
    t.line('#c23a30', 2.5, at(0.84, 84), at(0.84, 62))
    t.text(unit, 48, 84, 'bold 19px Arial', '#26282a'); t.line('#1b1c1d', 2.6, at(share, 74), [x, y]); t.disc(x, y, 9, '#1b1c1d')
  }
})
export const powerPrint = (surface, parts) => printer(parts, paint(away(surface, 'powerPrint'), size, crops, (t, id, w, h) => drawings[id](t, w, h)), crops, size)
export const powerSigns = surface => paint(away(surface, 'powerSigns'), outSize, outCrops, (t, id, w, h) => drawings[id](t, w, h))

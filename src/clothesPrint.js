// Cloth, notices and small pictures for «Одежда +». The garments are drawn
// here from scratch, and the badges on them belong to no real maker.
import { garments as styles } from './garments.js'
import { away, printer, slatPanel, tools } from './sheet.js'

const size = 2048, cellW = 256, cellH = 320
const garments = [
  'teal', 'ombre', 'hoodieOrange', 'hoodieRed', 'quilt', 'whiteKnit', 'navyZip', 'puffer',
  'greyTee', 'stripeKnit', 'navySweat', 'burgundy', 'plaidHoodie', 'purpleHoodie', 'navyHoodie', 'vest',
  'lace', 'dotBlouse', 'greyBlouse', 'coral', 'greenDots', 'redPrint', 'nightRose', 'nightLilac',
  'plaidDress', 'knitDress', 'dotDress', 'taupe', 'mint', 'gownBlue', 'gownRose', 'gownStripe',
  'checkShorts', 'redShorts', 'navyShorts', 'greyShorts', 'sailor', 'jeans', 'trousers', 'skirt',
]
const row = 5 * cellH
export const crops = Object.fromEntries(garments.map((id, i) => [id, [i % 8 * cellW, Math.floor(i / 8) * cellH, cellW, cellH]]))
for (let i = 0; i < 8; i++) crops['sock' + i] = [i * 96, row, 96, 160]
for (let i = 0; i < 6; i++) crops['tights' + i] = [i * 112, row + 164, 108, 156]
for (let i = 0; i < 4; i++) crops['shawl' + i] = [780 + i * 226, row, 220, 220]
for (let i = 0; i < 10; i++) crops['picture' + i] = [i * 84, row + 326, 80, 104]
Object.assign(crops, {
  cat: [1700, row, 340, 270], sunflowers: [1700, row + 276, 340, 172], beds: [850, row + 230, 256, 200], beads: [1112, row + 230, 40, 200],
  badge: [1160, row + 230, 200, 63], note: [1160, row + 300, 200, 130], fitting: [1370, row + 280, 300, 80],
  papers: [1370, row + 366, 140, 64], white: [1524, row + 374, 48, 48],
})

// The folded stock and the closed shoe boxes carry sizes. Prices belong
// to the items on the fitting rails, where the player can actually buy.
const labels = [36, 39, 42, 44, 46, 48, 50]
labels.forEach((n, i) => { crops['size' + n] = [1370 + i * 46, row + 230, 44, 44] })

// Outlines in a cell of 256 by 320, hanging from the collar.
function cut(g, kind) {
  const half = {
    sweater: [[25, 26], [50, 32], [82, 48], [106, 150], [112, 262], [84, 272], [70, 150], [61, 120], [62, 240], [59, 302], [0, 306]],
    hoodie: [[21, 13], [36, 20], [45, 34], [86, 50], [108, 154], [113, 265], [84, 272], [70, 150], [61, 120], [64, 265], [58, 302], [0, 306]],
    puffer: [[34, 17], [37, 34], [84, 44], [96, 74], [115, 243], [111, 268], [82, 270], [69, 140], [66, 122], [69, 270], [63, 301], [0, 306]],
    shirt: [[25, 26], [50, 32], [90, 60], [108, 124], [78, 136], [62, 104], [62, 240], [61, 304], [0, 308]],
    vest: [[30, 28], [58, 36], [64, 84], [62, 240], [62, 302], [0, 306]],
    dress: [[24, 18], [45, 24], [72, 42], [84, 96], [60, 104], [52, 84], [44, 128], [70, 306], [0, 312]],
    gown: [[24, 18], [46, 24], [78, 42], [96, 150], [72, 158], [58, 96], [58, 180], [66, 306], [0, 310]],
    shorts: [[74, 20], [78, 40], [100, 286], [16, 298], [0, 132]],
    trousers: [[52, 12], [58, 40], [66, 306], [12, 310], [0, 104]],
    skirt: [[44, 14], [50, 30], [98, 296], [50, 308], [0, 304]],
  }[kind]
  const neck = { sweater: 38, shirt: 44, vest: 76, dress: 40, gown: 70 }[kind] ?? half[0][1]
  g.beginPath()
  g.moveTo(128, neck)
  for (const [x, y] of half) g.lineTo(128 + x, y)
  for (const [x, y] of [...half].reverse()) g.lineTo(128 - x, y)
  g.closePath()
}

const knit = (g, tone, step = 7) => {
  g.strokeStyle = tone
  g.lineWidth = 1.6
  for (let y = 20; y < 320; y += step) {
    g.beginPath()
    for (let x = 0; x <= 256; x += 8) g.lineTo(x, y + (x / 8 % 2 ? 2.4 : -1))
    g.stroke()
  }
}
const quilted = (g, tone, light) => {
  for (const [color, shift] of [[tone, 0], [light, 2]]) {
    g.strokeStyle = color
    g.lineWidth = 1.7
    for (let i = -14; i < 30; i++) for (const k of [-1, 1]) {
      g.beginPath()
      g.moveTo(i * 26 + shift, 0)
      g.lineTo(i * 26 + k * 230 + shift, 320)
      g.stroke()
    }
  }
}
const plaid = (g, colors, step) => {
  for (const [i, color] of colors.entries()) {
    g.fillStyle = color
    for (let k = -1; k * step < 340; k++) {
      g.fillRect(k * step + i * step * 0.31, 0, step * (0.32 - i * 0.09), 320)
      g.fillRect(0, k * step + i * step * 0.31, 256, step * (0.32 - i * 0.09))
    }
  }
}
function flowers(t, colors, count, r, seed = 7) {
  let n = seed
  const random = () => (n = n * 16807 % 2147483647) / 2147483647
  for (let i = 0; i < count; i++) {
    const x = random() * 256, y = random() * 320, color = colors[i % colors.length], a = random() * 6
    for (let k = 0; k < 5; k++) t.disc(x + r * Math.cos(a + k * 1.257), y + r * Math.sin(a + k * 1.257), r * 0.62, color)
    t.disc(x, y, r * 0.42, '#f3d264')
    t.disc(x + r * 1.7 * Math.cos(a + 0.6), y + r * 1.7 * Math.sin(a + 0.6), r * 0.75, '#5d8157', r * 0.32, a)
  }
}
const dots = (t, color, step, r) => {
  for (let j = 0; j * step < 330; j++) for (let i = 0; i * step < 270; i++) t.disc((i + (j % 2) / 2) * step, j * step, r, color)
}
const zip = (t, color = '#c9cdd0', to = 300) => {
  t.line('#00000055', 5, [128, 44], [128, to])
  t.line(color, 2, [128, 44], [128, to])
}
const hood = (t, color, inner) => {
  t.disc(128, 36, 39, color, 25)
  t.disc(128, 40, 25, inner, 15)
  for (const s of [-1, 1]) t.line('#e9e7df', 2.2, [128 + s * 9, 54], [128 + s * 12, 104])
}
const buttons = (t, color, from = 50, to = 290) => { for (let y = from; y < to; y += 31) t.disc(128, y, 3.3, color) }
const collar = (t, color) => {
  for (const s of [-1, 1]) t.shape(color, [128, 52], [128 + s * 30, 24], [128 + s * 38, 44], [128 + s * 14, 66])
}
const pocket = (t, color, y = 220) => {
  t.line(color, 2.4, [90, y + 52], [102, y], [154, y], [166, y + 52])
}

// Use the same dyes as the walker. Keep distinguishing marks above or
// below the ticket that hangs in front of the middle of each garment.
const dye = id => '#' + styles[id].color.toString(16).padStart(6, '0')
function ribbing(t) {
  t.rect(64, 283, 128, 26, '#00000040')
  for (let x = 70; x < 188; x += 4) t.rect(x, 285, 1.5, 22, '#ffffff32')
  for (const s of [-1, 1]) {
    t.line('#00000048', 24, [128 + s * 91, 262], [128 + s * 108, 257])
    for (let x = 84; x < 114; x += 4) t.line('#ffffff32', 1.5, [128 + s * x, 249], [128 + s * (x + 3), 270])
  }
}
function jumper(t) {
  knit(t.g, '#202a3630', 6)
  ribbing(t)
  t.line('#00000040', 13, [102, 28], [128, 41], [154, 28])
  t.line('#ffffff35', 2, [99, 34], [128, 48], [157, 34])
}
function jacket(t, hoodie) {
  const pull = hoodie ? '#ef7d23' : '#ffdf9e'
  for (const s of [-1, 1]) {
    t.line('#ffffff44', 7, [128 + s * 35, 218], [128 + s * 53, 259])
    t.line('#15171d', 6, [128 + s * 33, 218], [128 + s * 51, 259])
  }
  t.rect(125, 43, 6, 261, '#1b242d')
  zip(t, hoodie ? '#82878e' : '#503335')
  t.rect(125, 65, 6, 17, pull)
  t.disc(128, 67, 2, '#4a3a30')
}
function waist(t, id) {
  const denim = id === 'jeans', thread = denim ? '#d4a972' : '#868895'
  t.rect(60, 12, 136, 18, '#00000055')
  t.line(thread, 1.5, [66, 30], [190, 30])
  t.line(thread, 1.5, [136, 30], [136, 68], [128, 76])
  t.rect(126, 14, 3, 80, '#00000050')
  t.disc(128, 21, 4.5, '#e9bf82')
  for (const s of [-1, 1]) {
    const x = 128 + s * 27
    t.rect(x - 5, 11, 10, 23, '#00000060')
    t.rect(x - 4, 11, 7, 21, dye(id))
    t.line(thread, 2, [x + 5 * s, 31], [x + 13 * s, 47], [x + 32 * s, 55])
    t.line(thread, 1, [128 + s * 54, 52], [128 + s * 62, 306])
    if (denim) t.disc(x + 7 * s, 34, 2.5, '#e9bf82')
  }
}

// Each garment: its outline, base colour and what is printed or sewn on it.
const wear = {
  teal: ['sweater', dye('teal'), t => {
    t.line('#c2d6cf', 6, [95, 130], [128, 97], [161, 130])
    t.line('#254d59', 4, [107, 136], [128, 115], [149, 136])
    jumper(t)
  }],
  ombre: ['sweater', '#efe5cf', t => {
    const fade = t.g.createLinearGradient(0, 90, 0, 300)
    fade.addColorStop(0, '#efe5cf00')
    fade.addColorStop(1, '#8a6d55')
    t.rect(0, 0, 256, 320, fade)
    knit(t.g, '#6b553f33')
  }],
  hoodieOrange: ['hoodie', dye('hoodieOrange'), t => {
    ribbing(t)
    t.disc(128, 34, 42, '#383940', 28)
    t.disc(128, 35, 31, '#141519', 16)
    jacket(t, true)
    for (const s of [-1, 1]) {
      const x = 128 + s * 16
      t.disc(x, 54, 3.5, '#82878e')
      t.line('#d3c8ae', 3, [x, 54], [x + s * 5, 117])
      t.rect(x + s * 5 - 2, 115, 4, 10, '#ef7d23')
    }
    t.rect(157, 94, 11, 25, '#ef7d23')
  }],
  hoodieRed: ['sweater', '#1e1f24', t => { hood(t, '#26272d', '#101114'); pocket(t, '#0b0c0f'); t.text('КАРЕЛИЯ', 128, 122, 'bold 22px Arial', '#cf4133', 100); t.text('61° с. ш.', 128, 146, 'bold 15px Arial', '#e8e4da', 90) }],
  quilt: ['sweater', '#26334d', t => { quilted(t.g, '#111a2d', '#40527a'); zip(t); t.rect(98, 24, 60, 17, '#6f6a64') }],
  whiteKnit: ['sweater', '#f4f2ea', t => { knit(t.g, '#b9b4a466', 9); for (const x of [98, 128, 158]) for (let y = 60; y < 296; y += 14) t.line('#c9c3b2', 2.6, [x - 5, y], [x + 5, y + 6], [x - 5, y + 12]) }],
  navyZip: ['sweater', '#212a42', t => { zip(t, '#e6e8ea'); for (const s of [-1, 1]) for (const k of [0, 7]) t.line('#e6e8ea', 2.4, [128 + s * (76 + k), 48], [128 + s * (96 + k * 1.4), 262]); t.disc(158, 92, 8, '#e6e8ea') }],
  puffer: ['puffer', dye('puffer'), t => {
    for (let y = 39; y < 300; y += 44) {
      const band = t.g.createLinearGradient(0, y, 0, y + 44)
      for (const [at, tone] of [[0, '#8b1722'], [.12, '#f26e6644'], [.36, '#ffffff20'], [.6, '#fff0'], [1, '#72091499']])
        band.addColorStop(at, tone)
      t.rect(0, y, 256, 44, band)
      t.line('#680d18', 1.5, [0, y], [256, y])
    }
    t.rect(91, 16, 74, 29, '#aa1b23')
    t.disc(128, 18, 33, '#3e1216', 9)
    jacket(t, false)
  }],
  greyTee: ['shirt', '#9ba0a5', t => { t.line('#7a7f84', 5, [98, 27], [128, 47], [158, 27]) }],
  stripeKnit: ['sweater', dye('stripeKnit'), t => {
    for (let i = 0; i < 6; i++) t.rect(0, 42 + i * 42, 256, 21, i % 2 ? '#8f949c' : '#6d7078')
    jumper(t)
  }],
  navySweat: ['sweater', '#2b3a5c', t => { t.line('#1c2740', 6, [98, 28], [128, 42], [158, 28]); t.text('SPORT', 128, 112, '900 25px Arial', '#dfe4ee', 90) }],
  burgundy: ['sweater', '#6d2334', t => { knit(t.g, '#33070f55'); for (let i = 0; i < 9; i++) t.shape('#e8dccb', [i * 32 - 8, 100], [i * 32 + 8, 84], [i * 32 + 24, 100], [i * 32 + 8, 116]) }],
  plaidHoodie: ['sweater', '#a83434', t => { plaid(t.g, ['#2b2d4a88', '#f0e3d099', '#1b1b2299'], 46); hood(t, '#8d2b2d', '#3f1518'); buttons(t, '#efe6d6', 74) }],
  purpleHoodie: ['sweater', '#43304f', t => { hood(t, '#4c3759', '#251a2d'); zip(t, '#a79cb0'); pocket(t, '#23182b') }],
  navyHoodie: ['sweater', '#1b2134', t => { hood(t, '#20273d', '#0d111c'); zip(t, '#737b8c'); for (const s of [-1, 1]) t.line('#e3e6ea', 3, [128 + s * 30, 222], [128 + s * 46, 246]) }],
  vest: ['vest', '#394434', t => { quilted(t.g, '#1f271c', '#5b6a53'); zip(t) }],
  lace: ['shirt', '#26304b', t => { t.rect(0, 262, 256, 60, '#f3f1ea'); for (let i = 0; i < 26; i++) for (const y of [262, 280, 298]) t.disc(i * 11 + (y % 4), y, 4, '#26304b55'); t.line('#e9e3cd', 2.5, [106, 28], [120, 104], [128, 120], [136, 104], [150, 28]); t.disc(128, 126, 6, '#e3d9b0') }],
  dotBlouse: ['shirt', '#f4f3ef', t => { dots(t, '#4a4f5c', 23, 4.2); collar(t, '#ffffff'); buttons(t, '#5b6070', 78) }],
  greyBlouse: ['shirt', '#a9acb2', t => { flowers(t, ['#e6e6ea', '#747986'], 60, 7, 91) }],
  coral: ['shirt', '#c96c66', t => { flowers(t, ['#f6d9cc', '#8d3940'], 44, 6, 17); collar(t, '#d77d74') }],
  greenDots: ['shirt', '#5f9583', t => { dots(t, '#eef4ea', 19, 3.5); collar(t, '#eef0e5') }],
  redPrint: ['shirt', '#b5323a', t => { flowers(t, ['#f5e5d0', '#5b1220'], 60, 6, 33) }],
  nightRose: ['dress', '#f3ccd2', t => { flowers(t, ['#d9697e', '#fff1f0'], 60, 6, 5); t.line('#ffffff', 5, [74, 88], [182, 88]) }],
  nightLilac: ['dress', '#cfc2e2', t => { dots(t, '#ffffff', 24, 3.4); t.line('#ffffff', 6, [70, 292], [186, 292]) }],
  plaidDress: ['dress', '#9b2f38', t => { plaid(t.g, ['#1d2950aa', '#f2e6d499'], 38); t.rect(70, 122, 116, 12, '#1c1f2c') }],
  knitDress: ['dress', '#8e939b', t => { knit(t.g, '#4e535d66', 6); for (const y of [96, 112]) t.rect(0, y, 256, 6, '#e3e4e4') }],
  dotDress: ['dress', '#232c49', t => { dots(t, '#f3f1ea', 27, 5.4); t.rect(78, 124, 100, 9, '#b62f3a') }],
  taupe: ['dress', '#a59a8c', t => { buttons(t, '#5d5348'); for (const s of [-1, 1]) { t.rect(128 + s * 30 - 13, 176, 26, 6, '#7f7467'); t.line('#83786b', 2, [128 + s * 14, 60], [128 + s * 14, 300]) } }],
  mint: ['dress', '#b9d3bd', t => { collar(t, '#cfe2cf'); buttons(t, '#6f8e75', 74); t.rect(150, 86, 24, 26, '#a6c2ab') }],
  gownBlue: ['gown', '#5f83b4', t => { flowers(t, ['#f6efe0', '#e5a3a9', '#2e4d80'], 62, 7, 3); t.line('#2f4c7d', 6, [128, 60], [128, 308]); buttons(t, '#f6efe0', 78, 300); for (const s of [-1, 1]) t.rect(128 + s * 38 - 17, 196, 34, 36, '#4c70a2') }],
  gownRose: ['gown', '#c9697a', t => { flowers(t, ['#fae2df', '#8a2b45', '#f2c25f'], 60, 8, 23); t.line('#8a2b45', 6, [128, 60], [128, 308]); for (const s of [-1, 1]) t.rect(128 + s * 38 - 17, 196, 34, 36, '#b65466') }],
  gownStripe: ['gown', '#d8d2c1', t => { for (let x = 4; x < 256; x += 19) t.rect(x, 0, 8, 320, x % 2 ? '#587a6d' : '#a65d4e'); t.shape('#efeadb', [104, 20], [128, 118], [152, 20], [144, 18], [128, 78], [112, 18]); t.rect(66, 150, 124, 13, '#587a6d') }],
  checkShorts: ['shorts', '#eceae4', t => { for (let j = 0; j < 27; j++) for (let i = 0; i < 22; i++) if ((i + j) % 2) t.rect(i * 12, j * 12, 12, 12, '#30333b'); t.rect(0, 18, 256, 15, '#1f2127') }],
  redShorts: ['shorts', '#b52a2c', t => { flowers(t, ['#f1c24b', '#204b30'], 40, 8, 13); t.rect(0, 18, 256, 15, '#7b191d') }],
  navyShorts: ['shorts', '#232b3e', t => { t.rect(0, 18, 256, 19, '#dfe1e2'); t.text('КОМФОРТ', 128, 29, 'bold 15px Arial', '#232b3e', 130) }],
  greyShorts: ['shorts', '#858b96', t => { dots(t, '#4f5664', 21, 3.4); t.rect(0, 18, 256, 17, '#31353f') }],
  sailor: ['shirt', '#f0efe9', t => { for (let y = 26; y < 320; y += 17) t.rect(0, y, 256, 8, '#24345c') }],
  jeans: ['trousers', dye('jeans'), t => {
    for (let i = 0; i < 260; i++) t.rect((i * 53) % 256, (i * 97) % 320, 2, 9, i % 2 ? '#ffffff16' : '#0f1c3018')
    for (const s of [-1, 1]) t.disc(128 + s * 32, 150, 20, '#a9bccb55', 68)
    waist(t, 'jeans')
    t.rect(60, 282, 136, 28, '#87a1bd')
    for (const y of [282, 302]) t.line('#3e536f', 2, [60, y], [196, y])
  }],
  trousers: ['trousers', dye('trousers'), t => {
    for (let j = 0; j < 9; j++) for (let i = 0; i < 4; i++) {
      const x = 80 + 29 * i + (j % 2) * 10, y = 54 + 30 * j
      const petal = (i + j) % 2 ? '#d8d6cf' : '#8f919d'
      for (const s of [-1, 1]) t.disc(x, y, 8, petal, 3, s * .78)
      t.disc(x, y, 1.5, '#2d2f36')
    }
    waist(t, 'trousers')
  }],
  skirt: ['skirt', '#7d4757', t => { for (let i = -6; i <= 6; i++) t.line(i % 2 ? '#532c39' : '#a56a7b', 3.4, [128 + i * 6, 16], [128 + i * 15, 304]); t.rect(76, 12, 104, 13, '#45222d') }],
}

const socks = [
  ['#2a7d4d', '#e9efe6'], ['#7a2230', '#f2dcd4'], ['#f0ece2', '#d87c88'], ['#2b3550', '#93a0bd'],
  ['#d8d5cd', '#6c727d'], ['#1f2024', '#c23b32'], ['#e2a7ae', '#ffffff'], ['#c58f3a', '#5a3b1c'],
]
function sock(t, [color, trim], i) {
  const { g } = t
  const outline = dx => {
    g.beginPath()
    for (const p of [[24, 34], [62, 34], [62, 92], [70, 112], [78, 134], [62, 152], [40, 148], [27, 118]]) g.lineTo(p[0] + dx, p[1])
    g.closePath()
  }
  outline(0)
  g.fillStyle = color
  g.fill()
  g.save()
  // The pattern falls on this sock alone. Its twin goes behind it afterwards.
  g.globalCompositeOperation = 'source-atop'
  if (i % 3 === 0) for (let y = 58; y < 150; y += 13) t.rect(10, y, 80, 5, trim)
  else if (i % 3 === 1) dots(t, trim, 15, 3)
  else for (let y = 56; y < 110; y += 15) t.shape(trim, [30, y + 7], [43, y], [56, y + 7], [43, y + 14])
  t.rect(20, 34, 50, 13, trim)
  t.disc(42, 146, 18, trim, 12)
  g.restore()
  g.save()
  g.globalCompositeOperation = 'destination-over'
  outline(7)
  for (const shade of ['#00000030', color]) { g.fillStyle = shade; g.fill() }
  g.restore()
  // The paper band they are sold in.
  t.rect(18, 12, 52, 30, i % 2 ? '#f4f1e6' : '#2f3a55')
  t.text(['лён', 'хлопок', 'шерсть'][i % 3], 44, 27, 'bold 13px Arial', i % 2 ? '#3a4055' : '#f4f1e6', 48)
  t.line('#d8d8d4', 3, [44, 12], [44, 2])
}

function tights(t, i, w, h) {
  const { g } = t, skin = ['#9a6a4c', '#3a3035', '#c39877'][i % 3]
  t.rect(0, 0, w, h, ['#f4efe4', '#ecdfe2', '#e3e8ea'][i % 3])
  t.rect(0, 0, w, 32, ['#7f2b3b', '#29375d', '#8d7440'][i % 3])
  t.text(['Нарядные', 'Ладога', 'Северянка'][i % 3], w / 2, 17, 'italic bold 17px Georgia', '#fff7e8', w - 10)
  // A stocking on a shaping form.
  g.beginPath()
  g.moveTo(40, 46)
  g.lineTo(66, 46)
  g.quadraticCurveTo(66, 84, 60, 112)
  g.quadraticCurveTo(66, 126, 88, 131)
  g.quadraticCurveTo(84, 142, 50, 139)
  g.quadraticCurveTo(44, 90, 40, 46)
  g.fillStyle = skin
  g.fill()
  t.line('#ffffff66', 3, [48, 52], [52, 108])
  t.text(['20', '40', '70'][i % 3] + ' ден', 24, h - 14, 'bold 12px Arial', '#4a4048', 42)
}

function shawl(t, i, n) {
  const [ground, edge, bloom] = [['#f3f0e6', '#d9546b', '#c8304a'], ['#1f2230', '#a42334', '#d8455a'], ['#a3202c', '#2d1a1e', '#f0c0a8'], ['#e4b53a', '#8c5a1a', '#fbf2d8']][i]
  t.rect(0, 0, n, n, ground)
  t.rect(0, 0, n, 9, edge)
  t.rect(0, n - 9, n, 9, edge)
  t.rect(0, 0, 9, n, edge)
  t.rect(n - 9, 0, 9, n, edge)
  // A wreath of roses round the field with one bunch in the middle.
  const rose = (x, y, r) => {
    for (let k = 0; k < 5; k++) t.disc(x + r * 1.4 * Math.cos(k * 1.257), y + r * 1.4 * Math.sin(k * 1.257), r * 0.75, '#56814f', r * 0.34, k * 1.257)
    t.disc(x, y, r, bloom)
    t.disc(x, y, r * 0.66, edge)
    t.disc(x + r * 0.12, y - r * 0.1, r * 0.36, bloom)
    t.disc(x, y, r * 0.14, '#f6df90')
  }
  for (let k = 0; k < 20; k++) {
    const p = k / 20 * 4, side = Math.floor(p), v = 26 + (p - side) * (n - 52)
    const [x, y] = [[v, 26], [n - 26, v], [n - v, n - 26], [26, n - v]][side]
    rose(x, y, k % 5 ? 8 : 14)
  }
  for (const [x, y, r] of [[0, 0, 18], [-26, 14, 11], [25, 15, 11], [0, -28, 11], [0, 32, 10]]) rose(n / 2 + x, n / 2 + y, r)
}

// Little views of the district in gilt frames: water, pines, granite, houses.
function picture(t, i, w, h) {
  const { g } = t
  const sky = g.createLinearGradient(0, 0, 0, h)
  const [high, low] = [['#6f9ecb', '#f2dcb8'], ['#4b6a9c', '#eda27a'], ['#8fb9d8', '#e8f0ea'], ['#c2d2dd', '#f4f0e2'], ['#38507a', '#cf8f86']][i % 5]
  sky.addColorStop(0, high)
  sky.addColorStop(0.62, low)
  t.rect(0, 0, w, h, sky)
  if (i % 2) t.disc(w * 0.7, h * 0.3, 8, '#fff1c4')
  const line = h * 0.58
  t.shape(['#3f5f4a', '#56684a', '#c08435'][i % 3], [0, line], [0, line - 13], [18, line - 25], [40, line - 11], [58, line - 21], [w, line - 8], [w, line])
  t.rect(0, line, w, h - line, i % 3 === 1 ? '#dfe7ea' : i % 3 ? '#769a5c' : '#4f7f9e')
  if (i % 3 === 0) for (let k = 0; k < 6; k++) t.line('#e6f0ee88', 1.5, [6 + k * 11, line + 7 + k * 6], [24 + k * 11, line + 7 + k * 6])
  if (i % 4 === 1) { // A wooden house with a bright gable.
    t.rect(20, line - 8, 34, 24, '#a55b34')
    t.shape('#6b2f28', [15, line - 8], [37, line - 26], [59, line - 8])
    for (const x of [26, 41]) t.rect(x, line - 2, 8, 10, '#f2e6b8')
  } else if (i % 4 === 2) { // A small white church.
    t.rect(28, line - 14, 26, 30, '#f7f4ea')
    t.shape('#4d7f63', [25, line - 14], [41, line - 32], [57, line - 14])
    t.disc(41, line - 35, 5, '#d9ab3b', 7)
    t.line('#d9ab3b', 1.5, [41, line - 42], [41, line - 50])
  } else for (let k = 0; k < 5; k++) {
    const x = 8 + k * 17, r = 20 + k * 7 % 13
    t.shape(k % 2 ? '#254b36' : '#31603f', [x - 7, line + 12], [x, line + 12 - r * 1.6], [x + 7, line + 12])
  }
  if (i % 3 === 2) for (let k = 0; k < 4; k++) t.disc(12 + k * 20, h - 12, 9, '#a59a96', 6)
  g.lineWidth = 9
  g.strokeStyle = '#b98f36'
  g.strokeRect(2, 2, w - 4, h - 4)
  g.lineWidth = 2
  g.strokeStyle = '#f2d98d'
  g.strokeRect(6, 6, w - 12, h - 12)
}

export function clothesPrint(surface, parts) {
  const map = away(surface, 'clothesPrint')(size, size, function* (g) {
    const t = tools(g)
    const at = (id, draw) => {
      const [x, y, w, h] = crops[id]
      g.save()
      g.beginPath()
      g.rect(x, y, w, h)
      g.clip()
      g.translate(x, y)
      draw(w, h)
      g.restore()
    }
    for (const id of garments) yield at(id, () => {
      const [kind, color, trim] = wear[id]
      cut(g, kind)
      g.fillStyle = color
      g.fill()
      g.save()
      // Everything after this falls on the cloth alone.
      g.globalCompositeOperation = 'source-atop'
      trim(t)
      // Creases widen towards the hem. Let them taper to a point before
      // the shoulders, with less contrast over the detail on the sale rail.
      if (styles[id]) g.globalAlpha = .58
      for (let k = 0; k < 13; k++) {
        const x = 14 + k * 19 + 6 * Math.sin(k * 2.4), fold = g.createLinearGradient(x - 9, 0, x + 9, 0)
        for (const [stop, tone] of [[0, '#0000'], [0.42, '#00000024'], [0.62, '#ffffff1e'], [1, '#0000']]) fold.addColorStop(stop, tone)
        t.disc(x, 308, 9, fold, 218 - k * 37 % 60)
      }
      g.globalAlpha = 1
      const side = g.createLinearGradient(14, 0, 242, 0)
      for (const [stop, tone] of [[0, '#00000066'], [0.24, '#00000008'], [0.72, '#0000'], [1, '#00000055']]) side.addColorStop(stop, tone)
      t.rect(0, 0, cellW, cellH, side)
      g.restore()
      cut(g, kind)
      g.strokeStyle = '#00000040'
      g.lineWidth = 2
      g.stroke()
      if (kind !== 'shorts' && kind !== 'trousers' && kind !== 'skirt' && !/oodie|puffer|vest/.test(id)) {
        t.disc(128, 27, 22, '#2a2622', 8)
        t.rect(121, 22, 14, 10, '#f1ede2')
      }
      if (!styles[id] && garments.indexOf(id) % 3 === 0) {
        t.line('#e8e4da', 1.6, [128, 58], [140, 84])
        t.rect(130, 82, 20, 29, '#fbfaf5')
        t.rect(133, 88, 14, 3, '#7c7f84')
        t.rect(133, 95, 14, 6, '#c23a34')
      }
    })
    socks.forEach((pair, i) => at('sock' + i, () => sock(t, pair, i)))
    for (let i = 0; i < 6; i++) at('tights' + i, (w, h) => tights(t, i, w, h))
    for (let i = 0; i < 4; i++) at('shawl' + i, w => shawl(t, i, w))
    for (let i = 0; i < 10; i++) yield at('picture' + i, (w, h) => picture(t, i, w, h))
    // A ginger cat in a red frame, the way shopkeepers hang their own.
    at('cat', (w, h) => {
      t.rect(0, 0, w, h, '#5b2024')
      t.rect(20, 20, w - 40, h - 40, '#8fa3a8')
      t.rect(20, h - 92, w - 40, 72, '#b9a489')
      t.disc(170, 196, 84, '#c67a35', 62)
      t.disc(170, 124, 55, '#d58a41', 49)
      for (const s of [-1, 1]) {
        t.shape('#c67a35', [170 + s * 52, 116], [170 + s * 44, 56], [170 + s * 12, 82])
        t.shape('#eeb9a0', [170 + s * 43, 102], [170 + s * 39, 70], [170 + s * 22, 86])
        t.disc(170 + s * 21, 117, 9.5, '#c4c95a')
        t.disc(170 + s * 21, 117, 3.6, '#1d1a14', 8.5)
        for (const k of [-6, 2, 10]) t.line('#fbf3e6', 1.6, [170 + s * 16, 140 + k * 0.4], [170 + s * 66, 134 + k * 1.7])
        t.disc(170 + s * 12, 143, 15, '#f3dcbf', 11)
      }
      for (let k = -2; k <= 2; k++) t.line('#94521f', 6, [170 + k * 11, 80], [170 + k * 9, 97])
      t.disc(170, 134, 6, '#c96a63', 4.5)
      t.disc(170, 208, 34, '#f0d7b8', 40)
      g.lineWidth = 20
      g.strokeStyle = '#8f1d22'
      g.strokeRect(10, 10, w - 20, h - 20)
    })
    at('sunflowers', (w, h) => {
      t.rect(0, 0, w, h, '#41635c')
      for (let i = 0; i < 150; i++) t.disc((i * 83) % w, (i * 47) % h, 9, i % 2 ? '#547a55' : '#2d4b4a', 4, i)
      for (const [x, y, r] of [[80, 84, 38], [172, 64, 42], [262, 96, 38], [130, 122, 30], [218, 126, 28]]) {
        for (let k = 0; k < 14; k++) t.disc(x + r * 0.76 * Math.cos(k * 0.449), y + r * 0.76 * Math.sin(k * 0.449), r * 0.36, k % 2 ? '#eeb52d' : '#d9921c', r * 0.17, k * 0.449)
        t.disc(x, y, r * 0.46, '#5a3416')
      }
      g.lineWidth = 16
      g.strokeStyle = '#9c2126'
      g.strokeRect(8, 8, w - 16, h - 16)
    })
    // The lid of a boxed bed set.
    at('beds', (w, h) => {
      t.rect(0, 0, w, h, '#d9c9ae')
      t.rect(12, 34, w - 24, h - 64, '#efe8da')
      t.rect(24, 96, w - 48, 54, '#7d8a6b')
      flowers({ ...t, disc: (x, y, r, c, ry, a) => x > 24 && x < w - 24 && y > 96 && y < 148 && t.disc(x, y, r, c, ry, a) }, ['#f3e6da', '#c77f86'], 60, 6, 77)
      for (const x of [46, 142]) { t.rect(x, 72, 68, 34, '#fbf8ef'); t.rect(x + 5, 77, 58, 24, '#e7dfd0') }
      t.text('СЛАДКИЙ СОН', w / 2, 18, 'bold 21px Georgia', '#6b4a2c', w - 20)
      t.text('бязь · 1,5-спальный', w / 2, h - 15, 'italic 16px Georgia', '#6b4a2c', w - 20)
    })
    at('beads', (w, h) => {
      for (let k = 0; k < 15; k++) t.disc(w / 2 + 3 * Math.sin(k), 8 + k * 13, k % 4 === 2 ? 9 : 7, k % 4 === 2 ? '#d9b06a' : '#b32631')
    })
    at('badge', (w, h) => {
      t.rect(0, 0, w, h, '#f7f5ec')
      t.rect(0, 0, w, 13, '#3d6f86')
      t.text('ПРОДАВЕЦ', w / 2, 40, 'bold 25px Arial', '#3b4148', w - 16)
    })
    at('note', (w, h) => {
      t.rect(0, 0, w, h, '#fbfaf3')
      for (const [i, words] of ['Стулья и табуреты', 'ручной работы', 'из сосны'].entries())
        t.text(words, w / 2, 34 + i * 33, 'italic bold 21px Georgia', '#2f3c6b', w - 18)
    })
    for (const n of labels) at('size' + n, (w, h) => {
      t.rect(0, 0, w, h, '#fff6df')
      t.rect(0, 0, w, 13, '#214868')
      t.text('РАЗМЕР', w / 2, 7, 'bold 10px Arial', '#fff6df', w - 4)
      t.text(String(n), w / 2, 29, 'bold 27px Arial', '#a02328', w - 6)
    })
    at('fitting', (w, h) => {
      t.rect(0, 0, w, h, '#f6f0dc')
      t.text('ПРИМЕРОЧНАЯ', w / 2, h / 2 + 2, 'bold 31px Georgia', '#7a5a22', w - 20)
    })
    at('papers', (w, h) => {
      t.rect(0, 0, w, h, '#f7f4e8')
      for (let y = 10; y < h; y += 8) t.rect(8, y, w - 16 - (y * 7) % 40, 2, '#8b93a8')
      t.rect(20, 0, 1.5, h, '#d17a77')
    })
    at('white', (w, h) => t.rect(0, 0, w, h, '#ffffff'))
  })
  const print = printer(parts, map, crops, size)
  // White slatted wall panels, and the wire that baskets and racks are bent from.
  print.slats = slatPanel(surface)
  print.wire = surface(128, 128, (g, w, h) => {
    const { rect } = tools(g)
    for (let i = 0; i < 4; i++) rect(i * 32 + 12, 0, 6, h, '#e4e5e3')
    rect(0, 0, w, 11, '#f3f4f2')
    for (const y of [48, 90]) rect(0, y, w, 6, '#d5d7d5')
    rect(0, h - 8, w, 8, '#e4e5e3')
  })
  return print
}

function snowflake(line, x, y, r, color) {
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, u = Math.sin(a) * r, v = Math.cos(a) * r
    line(color, r * .18, [x, y], [x + u, y + v])
    line(color, r * .15, [x + .48 * u + .24 * v, y + .48 * v - .24 * u],
      [x + .7 * u, y + .7 * v], [x + .48 * u - .24 * v, y + .48 * v + .24 * u])
  }
}

// The front rail uses a single sheet for the six swing tags. A little
// fabric swatch marks each ticket. The price field doubles as a fitting
// invitation when the walk has no wallet.
export function garmentTickets(surface, rack, stock, paid) {
  const width = 320, height = 160, ink = '#253945', paper = '#fff3d5', red = '#a63626'
  const map = surface(width, height * rack.length, g => {
    const { rect, text, disc } = tools(g)
    for (const { id } of rack) {
      const { name: [ru, en], price, color } = stock[id]
      rect(0, 0, width, height, paper)
      rect(0, 7, width, 7, red)
      rect(0, height - 14, width, 7, red)
      disc(160, 18, 8, '#cfaa60')
      disc(160, 18, 4, ink)
      rect(10, 32, 12, 106, '#' + color.toString(16).padStart(6, '0'))
      text(ru, 170, 43, 'bold 26px Georgia', ink, 272)
      text(en, 170, 70, 'italic bold 22px Georgia', ink, 272)
      // Give the five-digit total its own band instead of squeezing it
      // into the narrow space beside the garment names.
      rect(31, 88, 279, 51, red)
      for (const x of [39, 300]) for (let y = 93; y < 134; y += 9) rect(x, y, 2, 5, paper)
      if (paid) text(price.toLocaleString('ru-RU').replaceAll('\u00a0', ' ') + ' ₽', 170, 115, 'bold 42px Arial', paper, 238)
      else {
        text('Примерить', 122, 115, 'bold 24px Arial', paper, 140)
        text('Try on', 247, 115, 'bold 24px Arial', paper, 88)
      }
      g.translate(0, height)
    }
  })
  return Object.fromEntries(rack.map(({ id }, i) => [id, { map, uv: [0, (i + .02) / rack.length, 1, .96 / rack.length] }]))
}

// Small fitting cards on cream stock. Both lines are printed on the same
// ticket, so the writing stays in place when the language changes.
export function shoeTickets(surface, rack, names) {
  const width = 288, height = 128, ink = '#283740', paper = '#fff2c9', red = '#a33928'
  const map = surface(width, height * rack.length, g => {
    const { rect, line, shape, text, disc } = tools(g)
    for (const { id, layer } of rack) {
      const [ru, en] = names[id]
      rect(0, 0, width, height, paper)
      rect(0, 7, width, 6, red)
      rect(0, height - 11, width, 3, red)
      rect(88, 22, 2, 85, red)
      text(ru, 186, 45, 'bold 25px Georgia', ink, 177)
      text(en, 186, 84, 'italic bold 22px Georgia', red, 174)
      if (layer || id === 'felt' || id === 'pompom') {
        disc(267, 17, 16, '#236383')
        snowflake(line, 267, 17, 12.5, paper)
      } else if (id === 'brim') {
        disc(267, 17, 16, red)
        disc(267, 17, 6, paper)
        for (let i = 0; i < 8; i++) {
          const u = Math.cos(i * Math.PI / 4), v = Math.sin(i * Math.PI / 4)
          line(paper, 2, [267 + u * 9, 17 + v * 9], [267 + u * 12, 17 + v * 12])
        }
      }
      if (id === 'brim') {
        disc(44, 73, 34, ink, 10)
        shape(ink, [24, 68], [30, 41], [58, 41], [64, 68])
        rect(24, 58, 40, 7, red)
      } else if (id === 'pompom') {
        disc(44, 32, 10, red)
        disc(44, 63, 26, ink, 24)
        rect(15, 71, 58, 18, red)
        for (let x = 20; x < 73; x += 8) line(paper, 2, [x, 75], [x, 85])
      } else if (id === 'coat') {
        shape(ink, [12, 74], [18, 37], [36, 28], [44, 35], [52, 28], [70, 37], [76, 74], [65, 78],
          [60, 56], [62, 93], [26, 93], [28, 56], [23, 78])
        line(paper, 3, [44, 38], [44, 93])
        for (const x of [30, 48]) rect(x, 59, 10, 12, red)
      } else if (id === 'hands') {
        rect(28, 54, 37, 33, ink)
        for (let i = 0; i < 4; i++) line(ink, 7, [32 + i * 10, 56], [32 + i * 10, 28 + (i - 1) ** 2 * 3])
        line(ink, 10, [33, 79], [17, 56])
        rect(28, 88, 37, 8, red)
      } else if (id === 'legs') {
        for (const x of [16, 47]) {
          rect(x, 29, 25, 66, ink)
          for (const y of [34, 82]) rect(x - 2, y, 29, 8, red)
        }
      } else if (id === 'studs') {
        shape(ink, [16, 39], [35, 39], [49, 49], [69, 54], [73, 63], [16, 63])
        for (const x of [23, 42, 61]) shape(red, [x - 6, 67], [x + 6, 67], [x, 78])
        line('#416887', 5, [15, 82], [73, 82])
        for (const x of [25, 40]) line('#416887', 3, [x, 96], [x + 9, 88])
      } else if (id === 'rubber') {
        shape(ink, [18, 34], [44, 34], [46, 52], [67, 59], [72, 70], [18, 70])
        rect(16, 26, 30, 6, red)
        for (const y of [79, 93]) line('#336f78', 4, [12, y], [28, y + 5], [44, y], [60, y + 5], [76, y])
      } else {
        for (let i = 0; i < 3; i++) {
          const a = i * Math.PI / 3, x = 15 * Math.cos(a), y = 15 * Math.sin(a)
          line('#416887', 4, [32 + x, 43 + y], [32 - x, 43 - y])
        }
        shape(ink, [14, 64], [34, 70], [45, 59], [64, 62], [77, 74], [16, 74])
        rect(14, 77, 63, 5, red)
        for (let i = 0; i < 7; i++) disc(15 + i * 10, 92 + i % 2 * 7, 2.8, ink)
      }
      g.translate(0, height)
    }
  })
  return Object.fromEntries(rack.map((pair, i) => [pair.id, {
    ...pair, map, uv: [0, (i + .02) / rack.length, 1, .96 / rack.length],
  }]))
}

// Beige tiles a third of a metre across, laid square to the walls.
export function clothesFloorPrint(surface, room) {
  const scale = 96, wide = room.right - room.left, deep = room.back
  return away(surface, 'clothesFloorPrint', room)(Math.round(wide * scale), Math.round(deep * scale), (g, W, H) => {
    let seed = 311
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
    g.fillStyle = '#80745f'
    g.fillRect(0, 0, W, H)
    const n = scale / 3
    for (let j = 0; j * n < H; j++) for (let i = 0; i * n < W; i++) {
      g.fillStyle = `hsl(${40 + random() * 4} ${27 + random() * 6}% ${69 + random() * 5}%)`
      g.fillRect(i * n + 0.8, j * n + 0.8, n - 1.6, n - 1.6)
    }
    for (let i = 0; i < 7000; i++) {
      g.fillStyle = i % 2 ? '#6b583018' : '#fffbe822'
      g.fillRect(random() * W, random() * H, 1 + random() * 4, 1 + random() * 3)
    }
    g.filter = 'blur(16px)'
    g.fillStyle = '#3d2f1a66'
    for (const [x, y, w, h] of [[0, 0, W, 16], [0, H - 24, W, 30], [0, 0, 14, H], [W - 16, 0, 20, H], [1.5 * scale, 4 * scale, W, 0.9 * scale]]) g.fillRect(x, y, w, h)
    g.filter = 'none'
  })
}

// The fox in the passage wears the same striped scarf.
function winterPrint({ disc, line, rect, shape }) {
  const snow = '#fff2c9', sky = '#236383', fur = '#f59536', wool = '#be322e', nose = '#33252a'
  rect(0, 0, 320, 256, snow)
  rect(6, 6, 308, 244, sky)
  for (const [x, y, r] of [[53, 64, 33], [264, 96, 29], [44, 167, 18], [286, 31, 12]])
    snowflake(line, x, y, r, snow)
  for (const [x, y] of [[19, 122], [242, 44], [68, 25], [299, 163], [263, 196], [62, 132], [118, 26]])
    disc(x, y, 3, snow)
  shape(snow, [6, 220], [60, 209], [206, 224], [314, 194], [314, 250], [6, 250])
  // Mittens, blue pinafore and red scarf.
  shape('#3c8ebd', [84, 238], [114, 166], [204, 166], [237, 238])
  for (const x of [94, 226]) {
    disc(x, 197, 20, '#a65226', 25)
    disc(x + (x < 160 ? 17 : -17), 200, 9, '#a65226', 14)
    rect(x - 19, 214, 38, 13, '#f1b441')
  }
  rect(182, 164, 27, 74, wool)
  for (const y of [215, 226]) rect(182, y, 27, 5, snow)
  line(wool, 28, [111, 155], [160, 169], [209, 155])
  for (const s of [-1, 1]) {
    const ear = 160 + s * 65
    shape(fur, [ear, 42], [ear - s * 47, 86], [ear, 106])
    shape('#a65226', [ear - s * 8, 65], [ear - s * 28, 86], [ear - s * 6, 89])
  }
  shape(fur, [94, 84], [226, 84], [239, 132], [160, 165], [81, 132])
  for (const s of [-1, 1]) {
    disc(160 + s * 46, 135, 39, snow, 17, -s * .42)
    disc(160 + s * 29, 114, 5, nose, 7)
  }
  disc(160, 149, 12, nose, 8)
  disc(160, 62, 54, '#428ab8', 26)
  line(snow, 15, [105, 80], [161, 86], [215, 80])
  disc(160, 31, 17, snow)
}

// Outside: tiled treads, rock-faced blocks, paving, rubber mats and the hours.
const porchSize = 1024
const porch = {
  tile: { box: [0, 0, 512, 256], size: [1.2, 0.6] }, kerb: { box: [0, 256, 512, 128], size: [1.2, 0.36] },
  stone: { box: [0, 384, 512, 400], size: [1.28, 1] }, paving: { box: [512, 0, 512, 512], size: [1.2, 1.2] },
  mat: { box: [512, 512, 512, 220], size: [1.2, 0.52] }, hours: { box: [512, 740, 172, 277], size: [0.36, 0.58] },
  fox: { box: [696, 748, 320, 256], size: [.6, .48] },
}
export const porchPaint = surface => away(surface, 'porchPaint')(porchSize, porchSize, g => {
  const t = tools(g)
  let seed = 91
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const at = (id, draw) => {
    const [x, y, w, h] = porch[id].box
    g.save()
    g.beginPath()
    g.rect(x, y, w, h)
    g.clip()
    g.translate(x, y)
    draw(w, h)
    g.restore()
  }
  const speckle = (w, h, n) => {
    for (let i = 0; i < n; i++) t.rect(random() * w, random() * h, 1 + random() * 3, 1 + random() * 2, i % 2 ? '#4b433024' : '#ffffff30')
  }
  at('tile', (w, h) => {
    t.rect(0, 0, w, h, '#8f8878')
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) t.rect(i * 128 + 1.5, j * 128 + 1.5, 125, 125, `hsl(${43 + random() * 5} 20% ${77 + random() * 6}%)`)
    speckle(w, h, 1500)
  })
  at('kerb', (w, h) => { t.rect(0, 0, w, h, '#a9a69e'); speckle(w, h, 1600); t.rect(0, 0, 3, h, '#7d7a72') })
  at('stone', (w, h) => {
    t.rect(0, 0, w, h, '#b7b5b0')
    for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) {
      const x = i * 128 + (j % 2) * 64 + 2, y = j * 50 + 2, tone = 78 + random() * 9
      t.rect(x, y, 124, 46, `hsl(220 4% ${tone}%)`)
      for (let k = 0; k < 9; k++) {
        const a = x + 12 + random() * 100, b = y + 8 + random() * 30, r = 8 + random() * 15
        t.shape(k % 2 ? '#ffffff55' : '#5c5d6433', [a - r, b], [a - r * 0.2, b - 9], [a + r, b - 3], [a + r * 0.4, b + 8])
      }
      t.rect(x, y + 41, 124, 5, '#6a6a7040')
    }
  })
  at('paving', (w, h) => {
    t.rect(0, 0, w, h, '#756f65')
    const n = w / 9
    for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) {
      const pink = random() < 0.42
      g.fillStyle = pink ? `hsl(8 24% ${64 + random() * 9}%)` : `hsl(45 7% ${66 + random() * 11}%)`
      g.beginPath()
      g.roundRect(i * n + 3, j * n + 3, n - 6, n - 6, 13)
      g.fill()
    }
    speckle(w, h, 2600)
  })
  at('mat', (w, h) => {
    t.rect(0, 0, w, h, '#2c3036')
    for (let y = 6; y < h; y += 11) for (let x = 6 + (y % 2) * 5; x < w; x += 11) t.disc(x, y, 3.4, '#15171b')
    for (const y of [0, h / 3, 2 * h / 3, h - 9]) t.rect(0, y, w, 9, '#3d4249')
  })
  at('hours', (w, h) => {
    const fade = g.createLinearGradient(0, 0, 0, h)
    fade.addColorStop(0, '#eef5fb')
    fade.addColorStop(1, '#a9cde8')
    t.rect(0, 0, w, h, fade)
    t.text('ОДЕЖДА +', w / 2, 40, 'italic 900 31px Arial', '#b01f3b', w - 14)
    t.line('#b01f3b', 2, [16, 62], [w - 16, 62])
    for (const [words, y, font] of [['режим работы', 84, '15px Arial'], ['понедельник — суббота', 114, '14px Arial'], ['10.00 – 19.00', 143, 'bold 25px Arial'], ['воскресенье', 184, '14px Arial'], ['10.00 – 18.00', 213, 'bold 25px Arial'], ['без обеда', 249, 'italic 16px Arial']])
      t.text(words, w / 2, y, font, '#1f3b63', w - 14)
    g.lineWidth = 6
    g.strokeStyle = '#3f79ad'
    g.strokeRect(0, 0, w, h)
  })
  at('fox', () => winterPrint(t))
})
let porchMap
export function porchPrint(surface) {
  porchMap ??= porchPaint(surface)
  const uv = id => {
    const { box: [x, y, w, h], size } = porch[id]
    return { box: [(x + 1) / porchSize, 1 - (y + h - 1) / porchSize, (w - 2) / porchSize, (h - 2) / porchSize], size }
  }
  return { map: porchMap, uv }
}

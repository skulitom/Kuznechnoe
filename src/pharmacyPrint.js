import { away, pack, paint, printer } from './sheet.js'

// Boxes, jars and notices for the pharmacy. The names are the plain ones that
// every home medicine chest knows. The designs are drawn here from scratch.
const scale = 1250
// Each pack: width, height and depth in metres, then its colours and drawing.
const herb = (name, tone, art) => ({ size: [0.075, 0.125, 0.045], name, sub: 'лекарственная трава', bg: tone, ink: '#ffffff', band: '#f7f3dd', art })
const card = (name, sub, bg, ink, band, art, size = [0.1, 0.055, 0.03]) => ({ size, name, sub, bg, ink, band, art })
export const packs = {
  chamomile: herb('Ромашка', '#4f9a3d', 'daisy'), rosehip: herb('Шиповник', '#3f8a3a', 'berry'), calendula: herb('Календула', '#57a23b', 'orange'),
  hypericum: herb('Зверобой', '#6aa62f', 'yellow'), mint: herb('Мята', '#3a9350', 'leaf'), coltsfoot: herb('Мать-и-мачеха', '#74ab36', 'yellow'),
  linden: herb('Липовый цвет', '#5d9c46', 'linden'), thyme: herb('Чабрец', '#4c8a4a', 'violet'), sage: herb('Шалфей', '#5b9366', 'violet'),
  nettle: herb('Крапива', '#357f33', 'leaf'), oak: herb('Кора дуба', '#7c8d3a', 'leaf'), ivan: herb('Иван-чай', '#4d9550', 'pink'),
  validol: card('Валидол', 'таблетки 60 мг', '#f7f5ee', '#b0302c', '#b0302c', 'heart', [0.07, 0.085, 0.018]),
  corvalol: card('Корвалол', 'капли 25 мл', '#fbfaf5', '#1f5d9c', '#7fb2dc', 'drop', [0.04, 0.09, 0.04]),
  valerian: card('Валериана', 'экстракт · 50 таблеток', '#f3d95c', '#39622f', '#39622f', 'leaf'),
  motherwort: card('Пустырник', 'форте', '#e9efdc', '#4d6b2f', '#8fae54', 'pink'),
  citramon: card('Цитрамон', '10 таблеток', '#f6f1e4', '#8a4a20', '#c08a4a', 'bar', [0.095, 0.045, 0.012]),
  analgin: card('Анальгин', '10 таблеток', '#fafaf6', '#2b2f36', '#4a86b8', 'bar', [0.095, 0.045, 0.012]),
  charcoal: card('Уголь', 'активированный', '#efeeea', '#1f2124', '#1f2124', 'bar', [0.105, 0.04, 0.012]),
  mucaltin: card('Мукалтин', 'от кашля', '#eef1df', '#5d6e2c', '#9db052', 'leaf', [0.095, 0.045, 0.012]),
  aspirin: card('Аспирин', '500 мг', '#ffffff', '#2d6f4a', '#59a978', 'bar'),
  paracetamol: card('Парацетамол', '500 мг · 20 таблеток', '#ffffff', '#c0392f', '#e58a3a', 'bar'),
  drotaverine: card('Дротаверин', '40 мг', '#fdf6dc', '#a5671c', '#e2ae3b', 'bar'),
  loperamide: card('Омепразол', '20 мг', '#ffffff', '#5b3f8e', '#a58ad0', 'bar'),
  ibuprofen: card('Ибупрофен', '200 мг', '#ffffff', '#c23a5f', '#ea8fab', 'bar'),
  allergy: card('Лоратадин', 'от аллергии', '#ffffff', '#2c79b6', '#8ec7ea', 'daisy'),
  ointment: card('Мазь Вишневского', 'линимент', '#e8dcb7', '#5a3f1e', '#8a6a36', 'leaf', [0.13, 0.035, 0.032]),
  ichthyol: card('Ихтиоловая мазь', '20%', '#eae4d6', '#3a3128', '#6b5a43', 'bar', [0.13, 0.035, 0.032]),
  zinc: card('Цинковая мазь', '10%', '#ffffff', '#4a6f8d', '#a7c3d8', 'bar', [0.13, 0.035, 0.032]),
  comfrey: card('Живокост', 'гель-бальзам для суставов', '#e7f0e8', '#6a3f8e', '#9a7bc0', 'violet', [0.155, 0.045, 0.04]),
  cinquefoil: card('Сабельник', 'крем для суставов', '#fdf3e2', '#a5382c', '#d9702f', 'pink', [0.155, 0.045, 0.04]),
  bischofite: card('Бишофит', 'гель для суставов', '#eef6fa', '#1e6288', '#5aa9cf', 'drop', [0.155, 0.045, 0.04]),
  pepper: card('Перцовый пластырь', '10 × 18 см', '#f3dfc6', '#a62b22', '#c8412c', 'pepper', [0.1, 0.16, 0.012]),
  mustard: card('Горчичники', '10 штук', '#f0d27a', '#6d4312', '#a8701e', 'yellow', [0.1, 0.13, 0.022]),
  bandage: card('Бинт', 'стерильный 7 м × 14 см', '#f6f7f4', '#2c5f8c', '#2c5f8c', 'cross', [0.075, 0.145, 0.05]),
  cotton: card('Вата', 'медицинская 100 г', '#e9f0f5', '#2f6a96', '#7fb2d3', 'cloud', [0.13, 0.17, 0.09]),
  plaster: card('Лейкопластырь', 'бактерицидный', '#f1d9bd', '#8d3f2a', '#c98154', 'cross', [0.1, 0.07, 0.02]),
  gauze: card('Салфетки', 'марлевые', '#fbfbf8', '#48708a', '#9cc0d2', 'cross', [0.12, 0.11, 0.03]),
  thermometer: card('Термометр', 'медицинский', '#e7ecef', '#29435a', '#c23c34', 'thermo', [0.045, 0.15, 0.022]),
  heater: card('Грелка', 'резиновая 2 л', '#f2e1cf', '#9c3426', '#c5533a', 'flask', [0.14, 0.2, 0.05]),
  cups: card('Банки', 'медицинские 10 шт.', '#dfe8e4', '#36604f', '#6f9d8a', 'cups', [0.2, 0.09, 0.12]),
  hematogen: card('Гематоген', 'детский', '#f6c84c', '#7c1f1c', '#a52a24', 'bear', [0.12, 0.04, 0.014]),
  hemonut: card('Гематоген', 'с орехом', '#e9e1c8', '#6d3b1d', '#8a4d26', 'bear', [0.12, 0.04, 0.014]),
  vitaminC: card('Аскорбинка', 'с глюкозой', '#fff1cf', '#c25a17', '#ef9a2f', 'orange', [0.085, 0.032, 0.03]),
  revit: card('Ревит', 'драже · 100 штук', '#f39a2d', '#ffffff', '#c25a17', 'berry', [0.05, 0.075, 0.05]),
  undevit: card('Ундевит', 'драже · 50 штук', '#f7d23c', '#7b3d12', '#e08c22', 'orange', [0.05, 0.075, 0.05]),
  fishoil: card('Рыбий жир', 'капсулы', '#f8e9b2', '#1d5b86', '#3f8fbd', 'fish', [0.09, 0.09, 0.05]),
  syrup: card('Сироп шиповника', '250 мл', '#f5efe0', '#9c2f22', '#c94f36', 'berry', [0.065, 0.15, 0.065]),
  licorice: card('Сироп солодки', '100 мл', '#f3ead3', '#6b4a1c', '#a87b33', 'leaf', [0.05, 0.12, 0.05]),
  honey: card('Прополис', 'настойка', '#f9e3a6', '#8a5a12', '#d99a2a', 'bee', [0.045, 0.1, 0.045]),
  baby: card('Детский крем', 'с ромашкой', '#fdf4e6', '#3b7fb0', '#f2a9a0', 'duck', [0.14, 0.04, 0.035]),
  powder: card('Присыпка', 'детская', '#eaf4fb', '#3f79a8', '#f4b9c0', 'duck', [0.055, 0.13, 0.055]),
  soap: card('Дегтярное мыло', '140 г', '#e2cfa7', '#4a2f18', '#7a5228', 'leaf', [0.09, 0.055, 0.03]),
  fir: card('Пихтовое масло', '25 мл', '#e3efe2', '#28603c', '#4f9268', 'pine', [0.04, 0.095, 0.04]),
  cream: card('Крем для рук', 'ромашка', '#fbf7e7', '#5a7f2e', '#f0cf4b', 'daisy', [0.15, 0.042, 0.035]),
  toothpaste: card('Зубная паста', 'лесные травы', '#e8f3e4', '#2c7a4b', '#69b07c', 'pine', [0.18, 0.042, 0.038]),
  lozenge: card('Леденцы', 'мёд и лимон', '#fdeea2', '#a4741a', '#f0b429', 'orange', [0.1, 0.07, 0.025]),
  inhaler: card('Нафтизин', 'капли для носа', '#ffffff', '#2a7d8f', '#7cc5cf', 'drop', [0.035, 0.075, 0.035]),
  tonsil: card('Фурацилин', 'для полоскания', '#fbf4b9', '#7a6a10', '#d9c62e', 'bar', [0.095, 0.045, 0.012]),
}
// Little brown bottles with paper labels, by the colour of what is inside.
export const bottles = {
  green: ['Зелёнка', '#1f7a4a', 0x1d4f38], iodine: ['Йод', '#8a3f14', 0x4a2210], peroxide: ['Перекись', '#2c6da0', 0xeef1f0],
  hawthorn: ['Боярышник', '#a42c2c', 0x5a2c16], tincture: ['Валериана', '#4f6f28', 0x4a2a16], marigold: ['Календула', '#d07a16', 0x54301a],
  spirit: ['Борный спирт', '#39536b', 0x4c2f1e], chlorhex: ['Хлоргексидин', '#2d8a8a', 0xe6eeee],
}
export const tags = ['Перевязочные средства', 'Предметы ухода', 'Сердечные средства', 'От простуды', 'Витамины', 'Травы и чаи', 'Лекарственные травы',
  'Косметические средства', 'Наружные средства', 'Средства для суставов', 'Лекарственные средства', 'Для малышей', 'Настойки', 'Касса', 'Отпуск по рецептам']

const sizes = {}
for (const [id, { size: [w, h] }] of Object.entries(packs)) sizes[id] = [Math.round(w * scale), Math.round(h * scale)]
for (const id of Object.keys(bottles)) sizes['label-' + id] = [112, 64]
for (const id of tags) sizes[id] = [260, 30]
Object.assign(sizes, { sign: [336, 496], smoke: [120, 150], notice: [130, 200], poster: [420, 580], ticks: [250, 360], calendar: [230, 320], clock: [160, 160], badge: [150, 47], star: [64, 64], price: [44, 24], keys: [120, 70] })
export const size = 1536
export const crops = pack(sizes, size)

const flower = (t, x, y, r, petals, heart, n = 9) => {
  for (let k = 0; k < n; k++) t.disc(x + r * 0.66 * Math.cos(k * 2 * Math.PI / n), y + r * 0.66 * Math.sin(k * 2 * Math.PI / n), r * 0.36, petals, r * 0.17, k * 2 * Math.PI / n)
  t.disc(x, y, r * 0.3, heart)
}
const leaf = (t, x, y, r, turn, color = '#2f6b2c') => {
  t.disc(x, y, r, color, r * 0.42, turn)
  t.line('#dff0c488', Math.max(1, r * 0.06), [x - r * 0.85 * Math.cos(turn), y - r * 0.85 * Math.sin(turn)], [x + r * 0.85 * Math.cos(turn), y + r * 0.85 * Math.sin(turn)])
}
const arts = {
  daisy(t, x, y, r) { leaf(t, x - r * 0.5, y + r * 0.6, r * 0.6, 0.6); flower(t, x, y, r, '#ffffff', '#f3b92c', 11) },
  yellow(t, x, y, r) { leaf(t, x + r * 0.5, y + r * 0.6, r * 0.6, -0.6); flower(t, x, y, r, '#f8d32f', '#c58a14', 8) },
  orange(t, x, y, r) { leaf(t, x - r * 0.5, y + r * 0.6, r * 0.6, 0.8); flower(t, x, y, r, '#f39a1f', '#8a4a12', 13); flower(t, x, y, r * 0.66, '#f8b63c', '#8a4a12', 11) },
  pink(t, x, y, r) { for (let k = 0; k < 5; k++) flower(t, x + (k % 2 - 0.5) * r * 0.7, y - r * 0.8 + k * r * 0.42, r * 0.4, '#d95f9c', '#fff0b8', 5); leaf(t, x - r * 0.5, y + r * 0.8, r * 0.6, 0.9) },
  violet(t, x, y, r) { for (let k = 0; k < 6; k++) flower(t, x + (k % 2 - 0.5) * r * 0.6, y - r * 0.8 + k * r * 0.32, r * 0.32, '#9a72c9', '#f7e7a0', 5); leaf(t, x + r * 0.5, y + r * 0.8, r * 0.6, -0.9) },
  linden(t, x, y, r) { leaf(t, x, y - r * 0.3, r * 0.9, 0.5, '#8bbf57'); for (let k = 0; k < 5; k++) flower(t, x - r * 0.5 + k * r * 0.26, y + r * (0.4 + 0.2 * (k % 2)), r * 0.24, '#fbeaa6', '#d9a33a', 6) },
  leaf(t, x, y, r) { for (const a of [-1.1, -0.35, 0.4]) leaf(t, x + r * 0.35 * Math.cos(a * 2), y + r * 0.35 * Math.sin(a * 3), r * 0.75, a, '#3f7f35') },
  berry(t, x, y, r) { leaf(t, x + r * 0.4, y - r * 0.5, r * 0.7, -0.5); for (const [a, b] of [[-0.4, 0], [0.3, 0.25], [-0.1, 0.6]]) { t.disc(x + a * r, y + b * r, r * 0.3, '#d2392b', r * 0.38, 0.3); t.disc(x + a * r - r * 0.08, y + b * r - r * 0.12, r * 0.08, '#ffb7a4') } },
  heart(t, x, y, r) { for (const s of [-1, 1]) t.disc(x + s * r * 0.36, y - r * 0.2, r * 0.44, '#c9362f'); t.shape('#c9362f', [x - r * 0.76, y], [x + r * 0.76, y], [x, y + r * 0.85]) },
  drop(t, x, y, r) { t.disc(x, y + r * 0.2, r * 0.5, '#4b9ad4'); t.shape('#4b9ad4', [x - r * 0.44, y], [x + r * 0.44, y], [x, y - r * 0.9]); t.disc(x - r * 0.18, y + r * 0.2, r * 0.12, '#d9f0ff') },
  bar(t, x, y, r) { for (let k = 0; k < 6; k++) { t.disc(x + (k % 3 - 1) * r * 0.6, y + (k > 2 ? 0.3 : -0.3) * r, r * 0.25, '#ffffff'); t.disc(x + (k % 3 - 1) * r * 0.6, y + (k > 2 ? 0.3 : -0.3) * r, r * 0.2, '#d3dbe2') } },
  cross(t, x, y, r) { t.rect(x - r * 0.24, y - r * 0.75, r * 0.48, r * 1.5, '#3b9a5b'); t.rect(x - r * 0.75, y - r * 0.24, r * 1.5, r * 0.48, '#3b9a5b') },
  cloud(t, x, y, r) { for (const [a, b, k] of [[-0.6, 0.1, 0.45], [0, -0.15, 0.6], [0.6, 0.1, 0.45]]) t.disc(x + a * r, y + b * r, k * r, '#ffffff') },
  pepper(t, x, y, r) { for (const s of [-1, 1]) { t.disc(x + s * r * 0.3, y, r * 0.75, '#cf2b1f', r * 0.22, 1.2 * s); t.line('#3b7a34', 3, [x + s * r * 0.1, y - r * 0.7], [x, y - r]) } },
  thermo(t, x, y, r) { t.line('#ffffff', r * 0.5, [x, y - r], [x, y + r * 0.6]); t.line('#c23c34', r * 0.16, [x, y - r * 0.2], [x, y + r * 0.6]); t.disc(x, y + r * 0.8, r * 0.3, '#9aa7b2') },
  flask(t, x, y, r) { t.rect(x - r * 0.18, y - r, r * 0.36, r * 0.4, '#8f2f22'); t.disc(x, y + r * 0.15, r * 0.6, '#b8432f', r * 0.8); for (let k = -2; k < 3; k++) t.line('#e58a70', 2, [x + k * r * 0.2, y - r * 0.4], [x + k * r * 0.2, y + r * 0.7]) },
  cups(t, x, y, r) { for (const k of [-1, 0, 1]) { t.disc(x + k * r * 0.95, y, r * 0.42, '#b9d6cb'); t.disc(x + k * r * 0.95 - 3, y - 4, r * 0.24, '#eefaf5') } },
  bear(t, x, y, r) { for (const s of [-1, 1]) t.disc(x + s * r * 0.5, y - r * 0.5, r * 0.26, '#7a4320'); t.disc(x, y, r * 0.7, '#8f5228'); t.disc(x, y + r * 0.25, r * 0.34, '#dcb282', r * 0.26); t.disc(x, y + r * 0.12, r * 0.12, '#2a1610'); for (const s of [-1, 1]) t.disc(x + s * r * 0.28, y - r * 0.14, r * 0.08, '#1c100b') },
  fish(t, x, y, r) { t.disc(x, y, r * 0.8, '#5aa2cc', r * 0.36); t.shape('#5aa2cc', [x + r * 0.6, y], [x + r * 1.15, y - r * 0.4], [x + r * 1.15, y + r * 0.4]); t.disc(x - r * 0.5, y - r * 0.08, r * 0.08, '#132a38') },
  bee(t, x, y, r) { t.disc(x, y, r * 0.6, '#f0b323', r * 0.4); for (const k of [-0.2, 0.15]) t.rect(x + k * r, y - r * 0.36, r * 0.14, r * 0.72, '#3b2610'); for (const s of [-1, 1]) t.disc(x + s * r * 0.18, y - r * 0.5, r * 0.3, '#ffffffcc', r * 0.18, s) },
  duck(t, x, y, r) { t.disc(x, y + r * 0.25, r * 0.7, '#f7cf3d', r * 0.42); t.disc(x - r * 0.42, y - r * 0.3, r * 0.34, '#f7cf3d'); t.shape('#ee7f2b', [x - r * 0.72, y - r * 0.38], [x - r * 1.05, y - r * 0.24], [x - r * 0.7, y - r * 0.16]); t.disc(x - r * 0.5, y - r * 0.38, r * 0.06, '#2b1b10') },
  pine(t, x, y, r) { t.line('#6a4422', r * 0.14, [x - r * 0.8, y + r * 0.5], [x + r * 0.8, y - r * 0.4]); for (let k = 0; k < 9; k++) { const u = x - r * 0.7 + k * r * 0.17, v = y + r * 0.44 - k * r * 0.1; for (const s of [-1, 1]) t.line('#2f7a48', r * 0.07, [u, v], [u + r * 0.25, v + s * r * 0.45]) } },
}

function carton(t, { name, sub, bg, ink, band, art }, w, h) {
  t.rect(0, 0, w, h, bg)
  if (h > w * 0.9) {
    const r = Math.min(w * 0.3, h * 0.22)
    t.rect(0, h * 0.62, w, h * 0.38, band)
    arts[art](t, w / 2, h * 0.6, r)
    t.text(name.toUpperCase(), w / 2, h * 0.15, `bold ${Math.min(h * 0.13, w * 0.21)}px Arial`, ink, w - 8)
    t.text(sub, w / 2, h * 0.29, `${Math.min(h * 0.075, w * 0.13)}px Arial`, ink, w - 8)
    t.rect(w * 0.12, h * 0.9, w * 0.76, 2, bg)
  } else {
    t.rect(0, h * 0.74, w, h * 0.26, band)
    t.rect(w * 0.74, 0, w * 0.26, h, band + 'aa')
    arts[art](t, w * 0.87, h * 0.45, Math.min(w * 0.11, h * 0.4))
    t.text(name, w * 0.05, h * 0.32, `bold ${Math.min(h * 0.4, w * 0.15)}px Arial`, ink, w * 0.67, 'left')
    t.text(sub, w * 0.05, h * 0.62, `${Math.min(h * 0.2, w * 0.075)}px Arial`, ink, w * 0.67, 'left')
  }
  t.g.strokeStyle = '#00000026'
  t.g.lineWidth = 2
  t.g.strokeRect(0, 0, w, h)
}

const drawings = {
  sign(t, w, h) {
    t.rect(0, 0, w, h, '#17884a')
    t.rect(6, 6, w - 12, h - 12, '#1b9853')
    t.rect(28, 30, 14, 42, '#ffffff')
    t.rect(14, 44, 42, 14, '#ffffff')
    t.text('АПТЕЧНЫЙ', 196, 36, 'bold 41px Arial', '#ffffff', 262)
    t.text('ПУНКТ', 196, 78, 'bold 41px Arial', '#ffffff')
    t.text('Режим работы', w / 2, 124, 'bold 25px Arial', '#ffffff')
    for (const [i, day] of ['Пн', 'Вт', 'Ср', 'Чт', 'Пт'].entries()) t.text(day, 20, 168 + i * 34, 'bold 26px Arial', '#ffffff', 60, 'left')
    t.text('9', 118, 238, 'bold 80px Arial', '#ffffff')
    t.text('00', 156, 216, 'bold 34px Arial', '#ffffff')
    t.text('–', 188, 238, 'bold 60px Arial', '#ffffff')
    t.text('19', 244, 238, 'bold 80px Arial', '#ffffff')
    t.text('00', 306, 216, 'bold 34px Arial', '#ffffff')
    t.rect(16, 350, w - 32, 3, '#bfe8cf')
    t.text('Суббота', 20, 384, 'bold 26px Arial', '#ffffff', 170, 'left')
    t.text('Воскресенье', 20, 424, 'bold 26px Arial', '#ffffff', 170, 'left')
    for (const y of [384, 424]) t.text('10⁰⁰ – 18⁰⁰', w - 18, y, 'bold 27px Arial', '#ffffff', 136, 'right')
    t.text('без перерыва', w / 2, 468, 'italic 22px Arial', '#dff5e8')
  },
  smoke(t, w, h) {
    t.rect(0, 0, w, h, '#fbfaf6')
    const { g } = t
    g.lineWidth = 11
    g.strokeStyle = '#c72d2b'
    g.beginPath()
    g.arc(w / 2, 62, 44, 0, 2 * Math.PI)
    g.stroke()
    t.rect(30, 58, 46, 10, '#2c2c2e')
    t.rect(78, 58, 10, 10, '#d9803a')
    t.line('#c72d2b', 10, [30, 32], [90, 92])
    t.text('Не курить', w / 2, 130, 'bold 20px Arial', '#c72d2b')
  },
  notice(t, w, h) {
    t.rect(0, 0, w, h, '#f1e6bd')
    t.text('УВАЖАЕМЫЕ', w / 2, 20, 'bold 14px Arial', '#40381f')
    t.text('ПОКУПАТЕЛИ!', w / 2, 38, 'bold 14px Arial', '#40381f')
    for (let i = 0; i < 9; i++) t.rect(14, 58 + i * 14, w - 28 - (i * 29) % 34, 3, '#6d6444')
  },
  poster(t, w, h) {
    t.rect(0, 0, w, h, '#f7f1dc')
    t.rect(10, 10, w - 20, h - 20, '#fffbee')
    t.text('ТРАВЫ НАШЕГО ЛЕСА', w / 2, 40, 'bold 30px Georgia', '#2e5c34', w - 40)
    const plants = [['ромашка', 'daisy', 'июнь – июль'], ['зверобой', 'yellow', 'июль'], ['иван-чай', 'pink', 'июль – август'], ['чабрец', 'violet', 'июнь'], ['брусника', 'berry', 'сентябрь'], ['крапива', 'leaf', 'май – июнь'], ['липа', 'linden', 'июль'], ['календула', 'orange', 'лето'], ['сосна', 'pine', 'март']]
    for (const [i, [name, art, when]] of plants.entries()) {
      const x = 82 + (i % 3) * 128, y = 122 + Math.floor(i / 3) * 158
      t.line('#5c8a48', 4, [x, y + 10], [x + 4, y + 62])
      arts[art](t, x, y, 40)
      t.text(name, x, y + 76, 'bold 19px Georgia', '#3d3522', 118)
      t.text(when, x, y + 96, 'italic 14px Georgia', '#7a6b48', 118)
    }
    t.text('Собирайте вдали от дорог', w / 2, h - 28, 'italic 20px Georgia', '#2e5c34')
  },
  ticks(t, w, h) {
    t.rect(0, 0, w, h, '#eaf2df')
    t.text('ИДЁТЕ В ЛЕС?', w / 2, 32, 'bold 27px Georgia', '#2f6b3a', w - 24)
    t.text('Осторожно, клещи!', w / 2, 62, 'bold 20px Georgia', '#a8322a', w - 24)
    for (const [i, x] of [30, 74, 176, 220].entries()) t.shape(i % 2 ? '#3f8450' : '#2f6e42', [x - 26, 210], [x, 92 + 12 * (i % 3)], [x + 26, 210])
    t.rect(0, 206, w, 14, '#7fae5f')
    t.disc(125, 168, 22, '#6d3b22', 27)
    t.disc(125, 140, 10, '#3a1f14', 9)
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) t.line('#3a1f14', 4, [125 + s * 16, 150 + k * 9], [125 + s * 36, 140 + k * 13], [125 + s * 44, 154 + k * 14])
    for (const [i, words] of ['светлая одежда', 'брюки — в носки', 'осмотр каждые полчаса', 'и хорошая корзина'].entries()) {
      t.disc(26, 246 + i * 28, 5, '#2f6b3a')
      t.text(words, 40, 247 + i * 28, '18px Georgia', '#34402e', w - 52, 'left')
    }
  },
  calendar(t, w, h) {
    t.rect(0, 0, w, h, '#fbfaf5')
    t.rect(0, 0, w, 150, '#9cc7e0')
    t.shape('#5f8f63', [0, 150], [0, 96], [60, 60], [120, 108], [180, 72], [w, 100], [w, 150])
    for (const x of [26, 58, 196]) t.shape('#2f6b46', [x - 18, 150], [x, 78], [x + 18, 150])
    t.disc(178, 34, 15, '#fbe9a6')
    for (let i = 0; i < 31; i++) t.text(String(i + 1), 22 + (i % 7) * 31, 186 + Math.floor(i / 7) * 28, '17px Arial', i % 7 > 4 ? '#c03a33' : '#3b4148')
  },
  clock(t, w) {
    t.disc(w / 2, w / 2, 78, '#3f7f5c')
    t.disc(w / 2, w / 2, 69, '#fffef8')
    for (let i = 0; i < 12; i++) t.line('#2c3036', i % 3 ? 3 : 6, [80 + 58 * Math.cos(i * Math.PI / 6), 80 + 58 * Math.sin(i * Math.PI / 6)], [80 + 65 * Math.cos(i * Math.PI / 6), 80 + 65 * Math.sin(i * Math.PI / 6)])
    t.line('#2c3036', 6, [80, 80], [52, 58])
    t.line('#2c3036', 4, [80, 80], [106, 34])
    t.disc(80, 80, 6, '#c03a33')
  },
  badge(t, w, h) {
    t.rect(0, 0, w, h, '#ffffff')
    t.rect(0, 0, w, 11, '#1b9853')
    t.text('ФАРМАЦЕВТ', w / 2, 30, 'bold 19px Arial', '#30383a', w - 10)
  },
  star(t, w) {
    t.disc(w / 2, w / 2, 32, '#b5211d')
    t.disc(w / 2, w / 2, 27, '#d0302a')
    const at = (k, r) => [32 + r * Math.sin(k * Math.PI / 5), 32 - r * Math.cos(k * Math.PI / 5)]
    t.shape('#f6cf45', ...Array.from({ length: 10 }, (_, k) => at(k, k % 2 ? 9 : 22)))
  },
  price(t, w, h) {
    t.rect(0, 0, w, h, '#ffffff')
    t.rect(4, 6, w - 8, 9, '#2c3036')
    t.rect(4, 18, w - 18, 2, '#8a9096')
  },
  keys(t, w, h) {
    t.rect(0, 0, w, h, '#d5d8da')
    for (let i = 0; i < 28; i++) t.rect(6 + (i % 7) * 16, 7 + Math.floor(i / 7) * 15, 13, 12, i % 9 === 4 ? '#4b9a62' : '#f3f4f4')
  },
}
let sheet
export function pharmacyPrint(surface, parts) {
  sheet ??= paint(away(surface, 'pharmacyPrint'), size, crops, (t, id, w, h) => {
    if (packs[id]) carton(t, packs[id], w, h)
    else if (drawings[id]) drawings[id](t, w, h)
    else if (tags.includes(id)) {
      t.rect(0, 0, w, h, '#177a46')
      t.text(id, w / 2, h / 2 + 1, 'bold 18px Arial', '#ffffff', w - 10)
    } else {
      const [name, tone] = bottles[id.slice(6)]
      t.rect(0, 0, w, h, '#f8f4e6')
      t.rect(0, 0, w, 12, tone)
      t.rect(0, h - 8, w, 8, tone)
      t.text(name, w / 2, 33, 'bold 20px Arial', tone, w - 8)
    }
  })
  return parts ? printer(parts, sheet, crops, size) : sheet
}

// Large pale tiles, with what is left of the tape that once kept the queue apart.
export const pharmacyFloor = (surface, { right, back }) => surface(1024, 1024, (g, W, H) => {
  let seed = 77
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  g.fillStyle = '#6f6a60'
  g.fillRect(0, 0, W, H)
  const nx = Math.round(right / 0.4), ny = Math.round(back / 0.4), a = W / nx, b = H / ny
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    g.fillStyle = `hsl(40 ${14 + random() * 8}% ${84 + random() * 5}%)`
    g.fillRect(i * a + 1.2, j * b + 1.2, a - 2.4, b - 2.4)
  }
  for (let i = 0; i < 6000; i++) {
    g.fillStyle = i % 3 ? '#6b5a3a14' : '#ffffff22'
    g.fillRect(random() * W, random() * H, 1 + random() * 4, 1 + random() * 3)
  }
  // Metres in the room, from the street wall in.
  const at = (x, d) => [x / right * W, H - d / back * H]
  for (const [x0, d0, x1, d1] of [[3.0, 1.1, 3.3, 3], [3.14, 1.1, 3.44, 3], [4.5, 1.5, 4.66, 3.1], [4.64, 1.5, 4.8, 3.1]]) for (let k = 0; k < 90; k++) {
    if (random() < 0.3) continue
    const t = k / 90, [x, y] = at(x0 + (x1 - x0) * t, d0 + (d1 - d0) * t)
    g.fillStyle = random() < 0.5 ? '#8f867566' : '#a69c8888'
    g.fillRect(x + random() * 3 - 1.5, y, 5 + random() * 4, 6)
  }
})

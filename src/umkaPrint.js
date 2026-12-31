import { waferCup } from './iceSigns.js'
import { food } from './foodPlan.js'
import { face } from './classicPrint.js'
import { blocks, boxes, presents } from './presents.js'
import { discId } from './sledPlan.js'
import { dollFace, soapLabel, topPrint } from './toyPrint.js'
import { coverPrint, letterPrint } from './presentPrint.js'
import { away, pack, paint, printer, slatPanel } from './sheet.js'

// Small clothes, games, cloth and signs for «Умка-2», drawn from scratch.
const { PI, cos, sin } = Math
// Each garment: its outline, its colour and what is printed on it.
export const garments = {
  bearKnit: ['sweater', '#d9a35b', 'bear'], deer: ['sweater', '#b8343a', 'deer'], stripes: ['sweater', '#f1efe6', 'sailor'], foxKnit: ['sweater', '#4f8a86', 'fox'],
  zipBlue: ['coat', '#2f66a8', 'zip'], puffRed: ['coat', '#d2403a', 'quilt'], puffPink: ['coat', '#e58bb0', 'quilt'], furry: ['coat', '#c8a273', 'fur'], raincoat: ['coat', '#f2c62f', 'toggles'],
  polka: ['dress', '#d6373c', 'dots'], daisyDress: ['dress', '#6fb0d8', 'daisies'], pinafore: ['dress', '#4a3a34', 'school'], party: ['dress', '#f3b5cb', 'tulle'], berryDress: ['dress', '#fbf3e4', 'berries'],
  rocketTee: ['tee', '#33508f', 'rocket'], catTee: ['tee', '#f6d9df', 'cat'], boatTee: ['tee', '#ffffff', 'boat'], hedgehogTee: ['tee', '#cfe2b8', 'hedgehog'],
  romperMint: ['romper', '#a9dcc9', 'bear'], romperDots: ['romper', '#fbe7a9', 'dots'], snowsuit: ['romper', '#4a7fc4', 'quilt'],
  dungarees: ['overall', '#4a6e9c', 'pocket'], corduroy: ['overall', '#a5663a', 'pocket'], jeans: ['pants', '#486a94', 'seams'], leggings: ['pants', '#9d6ab3', 'dots'], plaidSkirt: ['skirt', '#b23b3f', 'plaid'],
}
const outline = {
  sweater: [[12, 10], [22, 12], [36, 22], [47, 66], [35, 70], [28, 46], [28, 110], [0, 112]],
  tee: [[12, 10], [22, 12], [45, 36], [35, 48], [28, 40], [28, 106], [0, 108]],
  dress: [[10, 8], [19, 10], [34, 26], [27, 36], [21, 32], [21, 54], [44, 114], [0, 118]],
  coat: [[12, 8], [24, 12], [38, 24], [48, 72], [36, 76], [31, 54], [35, 116], [0, 118]],
  romper: [[11, 8], [22, 11], [40, 24], [47, 62], [37, 66], [29, 46], [30, 80], [28, 119], [6, 119], [4, 94], [0, 91]],
  overall: [[17, 6], [19, 32], [28, 52], [31, 119], [5, 119], [0, 76]],
  pants: [[25, 8], [28, 20], [32, 119], [6, 119], [0, 50]],
  skirt: [[19, 12], [21, 20], [46, 92], [0, 97]],
}
const games = Object.fromEntries(Object.values(boxes).map(box => [box.title, box]))
export const cloths = ['#f4d3d8', '#d9e6f2', '#f8edc7', '#cfe3cd', '#8fb7d9', '#c94b4b', '#5d8f6b', '#e7c7e2', '#f2a65a', '#3f4f7a', '#ffffff', '#e9dcc4']
const letters = Object.values(blocks)

// Only the three prints on the gable are visible from the street. Keep
// the garments and cloth on their own sheet until the shop is furnished.
export const outSize = 576
export const outCrops = pack({ sign: [560, 480], address: [250, 90], scrap: [60, 80] }, outSize)
export const umkaSigns = surface => paint(surface, outSize, outCrops, (t, id, w, h) => drawings[id](t, w, h))

const sizes = { istochnik: [164, 180], hours: [150, 210], frieze: [640, 110], ball: [128, 96], hoop0: [128, 128], hoop1: [128, 128], hoop2: [128, 128], ice: [300, 110], sew: [330, 64], kids: [330, 64], badge: [150, 47],
  buttons0: [100, 130], buttons1: [100, 130], buttons2: [100, 130], pattern0: [130, 180], pattern1: [130, 180], growth: [100, 640], rug: [256, 256], face: [128, 128], yula: [224, 56], soap: [160, 60] }
for (const id of Object.keys(garments)) sizes[id] = [200, 250]
for (const id of Object.keys(games)) sizes[id] = [180, 120]
cloths.forEach((_, i) => { sizes['cloth' + i] = [128, 128] })
letters.forEach((_, i) => { sizes['letter' + i] = [48, 48] })
export const size = 1824
export const crops = pack(sizes, size)

// The height chart is considerably taller than the clothes next to it.
// Put the price cards in the unused space below those first-row pictures.
const toyNames = { bear: 'Мишка', pail: 'Ведёрко', doll: 'Кукла', truck: 'Грузовик', block: 'Кубик' }
const cards = new Map()
export const priceCards = new Map()
function cardCrop(i) {
  return [104 + i % 8 * 212, 260 + Math.floor(i / 8) * 78, 208, 74]
}
function ticket(id, name = food(id).name[0]) {
  const price = food(id).price
  const key = 'price-' + name + '-' + price
  priceCards.set(id, key)
  if (cards.has(key)) return
  crops[key] = cardCrop(cards.size)
  cards.set(key, { name, price })
}
for (const id of ['nevalyashka', 'yula', 'matryoshka', 'pyramid', discId]) ticket(id)
ticket('myach', 'Мяч')
for (const [id, gift] of Object.entries(presents)) {
  if (gift.title) ticket(id, gift.title)
  else if (toyNames[gift.kind]) ticket(id, toyNames[gift.kind])
}
ticket('ledenets', 'Леденец')
ticket('puzyri', 'Пузыри')
ticket('istochnik', 'Вода')
ticket('bulochka', 'Булочка')

// The little shoes are for display. Show size ranges on the shelf edge.
const footwear = {
  slippers: ['Тапочки', '23–25'], trainers: ['Кеды', '23–25'], shoes: ['Туфли', '24–26'],
  rubber: ['Сапоги', '24–26'], felt: ['Валенки', '27–29'], bootees: ['Пинетки', '14–16'],
}
Object.keys(footwear).forEach((id, i) => { crops[id] = cardCrop(cards.size + i) })
function sizeCard(t, [kind, range], w, h) {
  t.rect(0, 0, w, h, '#fdf5d2')
  t.rect(4, 4, 112, h - 8, '#265979')
  t.text(kind.toUpperCase(), 60, h / 2, 'bold 25px Arial', '#fffcde', 100)
  t.text('РАЗМЕР', 162, 18, 'bold 17px Arial', '#466677', 74)
  t.text(range, 162, 48, 'bold 30px Arial', '#ab342d', 80)
}

function priceCard(t, { name, price }, w, h) {
  t.rect(0, 0, w, h, '#e0cfa4')
  t.rect(2, 3, w - 4, h - 8, '#fff6d6')
  t.rect(2, 3, w - 4, 7, '#377fa5')
  t.rect(2, 10, w - 4, 2, '#94bcd1')
  t.text(name.toUpperCase(), 10, 31, 'bold 23px Arial', '#234968', 105, 'left')
  t.text('УМКА-2', 10, 56, 'bold 15px Arial', '#6b7470', 68, 'left')
  t.text(price + ' ₽', w - 9, 46, 'bold 36px Arial', '#af2a23', 79, 'right')
}

// The shop's own white bear cub, with a red scarf.
function cub(t, x, y, r) {
  for (const s of [-1, 1]) { t.disc(x + s * r * 0.62, y - r * 0.68, r * 0.27, '#ffffff'); t.disc(x + s * r * 0.62, y - r * 0.66, r * 0.14, '#cfdbe6') }
  t.disc(x, y + r * 1.25, r * 0.95, '#f4f8fb', r * 0.8)
  t.disc(x, y, r, '#ffffff', r * 0.88)
  t.disc(x, y + r * 0.32, r * 0.44, '#e9f0f6', r * 0.33)
  t.disc(x, y + r * 0.16, r * 0.16, '#2a2d36', r * 0.12)
  for (const s of [-1, 1]) { t.disc(x + s * r * 0.36, y - r * 0.16, r * 0.09, '#2a2d36'); t.disc(x + s * r * 0.33, y - r * 0.2, r * 0.03, '#ffffff'); t.disc(x + s * r * 0.62, y + r * 0.2, r * 0.15, '#f7c9c9', r * 0.1) }
  t.line('#2a2d36', r * 0.05, [x - r * 0.2, y + r * 0.4], [x, y + r * 0.5], [x + r * 0.2, y + r * 0.4])
  t.line('#d2382f', r * 0.28, [x - r * 0.72, y + r * 0.76], [x, y + r * 0.98], [x + r * 0.72, y + r * 0.76])
  t.line('#d2382f', r * 0.26, [x + r * 0.4, y + r * 0.9], [x + r * 0.52, y + r * 1.6])
}
function bear(t, x, y, r, fur = '#7d4b28', muzzle = '#e2bd8c') {
  for (const s of [-1, 1]) t.disc(x + s * r * 0.62, y - r * 0.6, r * 0.32, fur)
  t.disc(x, y, r, fur, r * 0.9)
  t.disc(x, y + r * 0.3, r * 0.45, muzzle, r * 0.34)
  t.disc(x, y + r * 0.14, r * 0.15, '#23160f')
  for (const s of [-1, 1]) t.disc(x + s * r * 0.36, y - r * 0.16, r * 0.1, '#23160f')
}
const prints = {
  bear(t) { bear(t, 100, 118, 30) },
  fox(t) { for (const s of [-1, 1]) t.shape('#e07b32', [100 + s * 8, 96], [100 + s * 34, 74], [100 + s * 32, 112]); t.shape('#e07b32', [66, 104], [134, 104], [100, 156]); for (const s of [-1, 1]) { t.shape('#ffffff', [100 + s * 32, 108], [100 + s * 10, 116], [100, 154]); t.disc(100 + s * 14, 112, 4, '#23160f') } t.disc(100, 152, 6, '#23160f') },
  deer(t) {
    for (const y of [70, 170, 205]) for (let x = 0; x < 200; x += 12) t.rect(x, y + (x / 12 % 2) * 5, 6, 5, '#fff6e6')
    for (const x of [62, 126]) { t.rect(x - 16, 118, 32, 13, '#fff6e6'); for (const a of [-14, -6, 6, 13]) t.rect(x + a, 130, 4, 18, '#fff6e6'); t.rect(x + 12, 100, 6, 22, '#fff6e6'); t.rect(x + 12, 98, 14, 8, '#fff6e6'); t.line('#fff6e6', 3, [x + 14, 98], [x + 8, 84], [x + 2, 80]); t.line('#fff6e6', 3, [x + 16, 98], [x + 20, 82]) }
  },
  sailor(t) { for (let y = 34; y < 240; y += 19) t.rect(0, y, 200, 8, '#2b4f86') },
  zip(t) { t.rect(0, 118, 200, 26, '#f2c14a'); t.line('#e8ecef', 5, [100, 26], [100, 236]) },
  quilt(t) { for (let y = 48; y < 240; y += 32) { t.rect(0, y, 200, 5, '#00000026'); t.rect(0, y + 5, 200, 7, '#ffffff38') } t.line('#f4f4ef', 4, [100, 22], [100, 236]) },
  fur(t) { for (let i = 0; i < 900; i++) t.disc((i * 71) % 200, (i * 43.7) % 250, 3.4, i % 2 ? '#e3c69a88' : '#94714888') ; t.line('#6f4f30', 3, [100, 22], [100, 236]); for (let y = 60; y < 220; y += 44) t.disc(108, y, 6, '#5d3d22') },
  toggles(t) { t.line('#b98f14', 3, [100, 22], [100, 236]); for (let y = 58; y < 200; y += 40) { t.rect(82, y, 36, 7, '#6a4a22'); t.disc(100, y + 3, 5, '#e9e2cc') } },
  dots(t) { for (let j = 0; j < 14; j++) for (let i = 0; i < 11; i++) t.disc((i + (j % 2) / 2) * 20, j * 19, 5, '#ffffff') },
  daisies(t) { for (let j = 0; j < 7; j++) for (let i = 0; i < 6; i++) { const x = (i + (j % 2) / 2) * 38 + 6, y = j * 36 + 12; for (let k = 0; k < 6; k++) t.disc(x + 7 * cos(k * PI / 3), y + 7 * sin(k * PI / 3), 4.6, '#ffffff'); t.disc(x, y, 4, '#f4c033') } },
  school(t) { t.shape('#ffffff', [72, 18], [128, 18], [140, 44], [100, 62], [60, 44]); t.shape('#ffffff', [66, 104], [134, 104], [156, 214], [44, 214]); t.shape('#b3282e', [100, 54], [84, 46], [84, 66]); t.shape('#b3282e', [100, 54], [116, 46], [116, 66]) },
  tulle(t) { for (let k = 0; k < 9; k++) t.line('#ffffff66', 7, [100, 98], [20 + k * 20, 240]); t.rect(50, 98, 100, 10, '#d0608e'); t.disc(100, 103, 11, '#d0608e') },
  berries(t) { for (let j = 0; j < 7; j++) for (let i = 0; i < 6; i++) { const x = (i + (j % 2) / 2) * 38 + 6, y = j * 36 + 12; t.disc(x, y, 7, '#d63a35', 8); t.shape('#4f8f45', [x - 7, y - 7], [x + 7, y - 7], [x, y - 1]) } },
  rocket(t) { t.disc(100, 118, 13, '#f3f2ec', 32); t.shape('#e14b3b', [88, 96], [112, 96], [100, 72]); for (const s of [-1, 1]) t.shape('#e14b3b', [100 + s * 10, 130], [100 + s * 27, 152], [100 + s * 9, 148]); t.disc(100, 110, 6, '#5aa5d8'); t.shape('#f6b73c', [92, 150], [108, 150], [100, 176]); for (const [x, y] of [[62, 92], [140, 104], [70, 160], [136, 170]]) t.disc(x, y, 3, '#fbe58f') },
  cat(t) { for (const s of [-1, 1]) t.shape('#5b5f6b', [100 + s * 10, 98], [100 + s * 30, 76], [100 + s * 30, 112]); t.disc(100, 118, 31, '#5b5f6b', 27); for (const s of [-1, 1]) { t.disc(100 + s * 12, 113, 5, '#c9e07a'); t.disc(100 + s * 12, 113, 2, '#111'); for (const k of [-3, 3]) t.line('#e9e9ec', 1.5, [100 + s * 8, 126], [100 + s * 36, 126 + k]) } t.disc(100, 123, 3, '#e79aa8') },
  boat(t) { t.shape('#c23a34', [62, 138], [138, 138], [122, 160], [78, 160]); t.shape('#2f66a8', [97, 80], [97, 132], [64, 132]); t.shape('#7fb4dc', [104, 92], [104, 132], [134, 132]); for (let x = 50; x < 150; x += 16) t.disc(x, 168, 8, '#5c9fd0', 4) },
  hedgehog(t) { for (let k = 0; k < 16; k++) t.line('#6a4a33', 6, [100, 132], [100 + 36 * cos(PI + k * PI / 15), 132 + 34 * sin(PI + k * PI / 15)]); t.disc(100, 134, 32, '#8a6545', 14); t.shape('#e3c39b', [124, 122], [146, 138], [122, 146]); t.disc(146, 137, 4, '#1d1410'); t.disc(128, 130, 3, '#1d1410'); t.disc(92, 98, 10, '#d8473b'); t.disc(74, 106, 8, '#f0b93b') },
  pocket(t) { t.rect(68, 70, 64, 42, '#00000022'); t.line('#f1d9a0', 2, [68, 70], [132, 70], [132, 112], [68, 112], [68, 70]); for (const s of [-1, 1]) t.disc(100 + s * 28, 34, 7, '#e3c04a'); t.line('#f1d9a0', 2, [100, 150], [100, 240]) },
  seams(t) { for (const s of [-1, 1]) t.line('#d6b36a', 2, [100 + s * 46, 40], [100 + s * 56, 238]); t.rect(40, 14, 120, 14, '#38557a'); t.disc(100, 24, 5, '#d9b35c') },
  plaid(t) { for (let k = 0; k < 7; k++) { t.rect(k * 32, 0, 12, 250, '#1f3a5a66'); t.rect(0, k * 32 + 12, 200, 10, '#f3d98a66') } },
}
function garment(t, [kind, color, print], w, h) {
  const { g } = t, k = 2
  g.beginPath()
  g.moveTo(w / 2, (outline[kind][0][1] + 5) * k)
  for (const [x, y] of outline[kind]) g.lineTo(w / 2 + x * k, y * k)
  for (const [x, y] of [...outline[kind]].reverse()) g.lineTo(w / 2 - x * k, y * k)
  g.closePath()
  g.clip()
  t.rect(0, 0, w, h, color)
  prints[print](t)
  // Folds and the shade under the arms.
  for (const [x, a] of [[58, 0.1], [140, 0.12], [100, 0.05]]) t.line(`rgba(20,14,24,${a})`, 12, [x, 60], [x + 5, 240])
  g.strokeStyle = '#0000003a'
  g.lineWidth = 5
  g.stroke()
}
const weave = [
  (t, w) => { for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) t.disc((i + (j % 2) / 2) * 23, j * 22 + 8, 5, '#d8647f') },
  (t, w) => { for (let i = 0; i < 9; i++) t.rect(i * 15, 0, 6, w, '#5d86b5') },
  (t) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) bear(t, 16 + i * 32, 16 + j * 32, 9) },
  (t) => { for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const x = (i + (j % 2) / 2) * 27, y = j * 27 + 10; for (let k = 0; k < 5; k++) t.disc(x + 6 * cos(k * 1.257), y + 6 * sin(k * 1.257), 4, '#ffffff'); t.disc(x, y, 3, '#f0b83a') } },
  (t, w) => { for (let i = 0; i < 5; i++) { t.rect(i * 28, 0, 12, w, '#ffffff55'); t.rect(0, i * 28, w, 12, '#ffffff55') } },
  (t, w) => { for (let i = 0; i < 5; i++) { t.rect(i * 28, 0, 14, w, '#3a1b1b66'); t.rect(0, i * 28, w, 14, '#f0d9a066') } },
  (t) => { for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) t.shape('#e7efd8', [i * 28 + 4, j * 28 + 22], [i * 28 + 13, j * 28 + 2], [i * 28 + 22, j * 28 + 22]) },
  (t) => { for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) t.disc((i + (j % 2) / 2) * 23, j * 22 + 8, 7, '#a95fa0', 4, i + j) },
  (t) => { for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) t.disc((i + (j % 2) / 2) * 28, j * 27 + 10, 8, '#fff3d6') },
  (t) => { for (let i = 0; i < 40; i++) t.disc((i * 47) % 128, (i * 29) % 128, 1 + i % 3, '#f5e7a0') },
  (t, w) => { for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) if ((i + j) % 2) t.rect(i * 15, j * 15, 15, 15, '#c4433c') },
  (t, w) => { for (let i = 0; i < 26; i++) t.rect(0, i * 5, w, 1.5, i % 2 ? '#b59d75' : '#fff6e2') },
]
const card = (t, w, h, back) => { t.rect(0, 0, w, h, back); t.g.strokeStyle = '#00000030'; t.g.lineWidth = 3; t.g.strokeRect(0, 0, w, h) }
const drawings = {
  istochnik({ g }, w, h) { face(g, 'istochnik', 'water', w, h) },
  sign(t, w, h) {
    t.rect(0, 0, w, h, '#b7b0dc')
    t.rect(0, 0, w, 205, '#f2dd3b')
    t.shape('#f2dd3b', [0, 200], [w, 200], [w, 240], [w * 0.5, 222], [0, 250])
    t.text('Магазин «УМКА-2»', w / 2, 58, 'italic 900 56px Arial', '#26262c', w - 36)
    t.line('#26262c', 3, [50, 98], [250, 98])
    t.line('#26262c', 3, [310, 98], [510, 98])
    t.disc(w / 2, 98, 5, '#26262c')
    t.text('Детская одежда и обувь', w / 2, 146, 'italic bold 41px Arial', '#c4312f', w - 30)
    t.text('(от «0» до «16»)', w / 2, 205, 'italic bold 41px Arial', '#c4312f', w - 100)
    t.text('Всё для шитья', 205, 306, 'italic bold 43px Arial', '#2f4f9a', 330)
    t.text('и рукоделия', 205, 364, 'italic bold 43px Arial', '#2f4f9a', 330)
    cub(t, 458, 330, 62)
    for (const [x, y, r, c] of [[52, 432, 34, '#3f9a5c'], [112, 446, 28, '#d9443c'], [168, 452, 23, '#f0a52f']]) {
      t.disc(x, y, r, c)
      for (let k = 0; k < 4; k++) t.line('#ffffff55', 2.5, [x - r * 0.8, y - r * 0.4 + k * r * 0.3], [x, y - r * 0.6 + k * r * 0.34], [x + r * 0.8, y - r * 0.4 + k * r * 0.3])
    }
    t.line('#d9443c', 4, [138, 452], [190, 466], [250, 446], [330, 462])
    t.g.strokeStyle = '#f2dd3b'
    t.g.lineWidth = 9
    t.g.strokeRect(0, 0, w, h)
  },
  address(t, w, h) {
    card(t, w, h, '#f3f2ec')
    t.text('улица', 12, 28, '19px Arial', '#23242a', 150, 'left')
    t.text('ЮБИЛЕЙНАЯ', 12, 60, 'bold 26px Arial', '#23242a', 160, 'left')
    t.rect(180, 0, 3, h, '#23242a')
    t.text('5', 216, 50, 'bold 66px Arial', '#23242a')
  },
  hours(t, w, h) {
    card(t, w, h, '#fdf8e8')
    cub(t, w / 2, 48, 28)
    for (const [words, y, font] of [['УМКА-2', 112, 'bold 25px Arial'], ['вт – сб', 142, '18px Arial'], ['10.00 – 18.00', 166, 'bold 20px Arial'], ['вс 10.00 – 15.00', 190, '16px Arial']]) t.text(words, w / 2, y, font, '#2f4f9a', w - 12)
  },
  // Hills, firs and the town's animals, to run round the walls.
  frieze(t, w, h) {
    t.rect(0, 0, w, h, '#cfe7f2')
    for (let k = 0; k < 9; k++) t.disc(k * 80, 118, 62, '#a9d08b', 44)
    for (let k = 0; k < 17; k++) t.shape(k % 2 ? '#4f8d5a' : '#6aa568', [k * 40 - 16, 96], [k * 40, 34 + (k * 17) % 26], [k * 40 + 16, 96])
    t.rect(0, 92, w, 18, '#7fb868')
    bear(t, 96, 76, 17)
    cub(t, 300, 60, 17)
    prints.hedgehog({ ...t, line: (c, l, a, b) => t.line(c, l / 2, [a[0] / 2 + 400, a[1] / 2 + 24], [b[0] / 2 + 400, b[1] / 2 + 24]), disc: (x, y, r, c, ry = r) => t.disc(x / 2 + 400, y / 2 + 24, r / 2, c, ry / 2), shape: (c, ...p) => t.shape(c, ...p.map(([x, y]) => [x / 2 + 400, y / 2 + 24])) })
    for (const x of [180, 218, 566]) { t.disc(x, 86, 9, '#c8402f', 7); t.rect(x - 3, 88, 6, 13, '#f7efdc') }
    for (const [x, y] of [[40, 20], [250, 16], [520, 22]]) { t.disc(x, y, 18, '#ffffff', 8); t.disc(x + 16, y + 3, 14, '#ffffff', 7) }
  },
  ball(t, w, h) { t.rect(0, 0, w, h / 2, '#d8342d'); t.rect(0, h / 2, w, h / 2, '#2c5fa8'); t.rect(0, h / 2 - 9, w, 18, '#f7f4e8'); t.rect(0, h / 2 - 3, w, 6, '#2d8a55') },
  ice(t, w, h) {
    t.rect(0, 0, w, h, '#2876b0')
    t.shape('#418bc8', [0, 0], [265, 0], [115, 110], [0, 110])
    for (const [x, y, r] of [[76, 17, 10], [15, 71, 7], [278, 84, 10], [210, 95, 6]]) {
      for (let j = 0; j < 3; j++) {
        const a = j * PI / 3, dx = cos(a) * r, dy = sin(a) * r
        t.line('#d4edff', 2, [x - dx, y - dy], [x + dx, y + dy])
      }
    }
    t.text('МОРОЖЕНОЕ', 188, 31, 'italic 900 32px Arial', '#ffffff', 198)
    t.text('Пломбир в стаканчике', 180, 61, 'bold 19px Arial', '#fef8e1', 175)
    t.text(food('stakan').price + ' ₽', 124, 89, 'bold 28px Arial', '#fff1a7', 93)
    waferCup(t, 48, 99, 87)
  },
  sew(t, w, h) { t.rect(0, 0, w, h, '#7a4f86'); t.text('ВСЁ ДЛЯ РУКОДЕЛИЯ', w / 2, h / 2 + 2, 'bold 30px Georgia', '#fff2d8', w - 20) },
  kids(t, w, h) { t.rect(0, 0, w, h, '#2f7fae'); t.text('ОТ 0 ДО 16', w / 2, h / 2 + 2, 'bold 36px Georgia', '#fff2d8', w - 20) },
  badge(t, w, h) { t.rect(0, 0, w, h, '#ffffff'); t.rect(0, 0, w, 11, '#4a9ad0'); t.text('УМКА-2', w / 2, 30, 'bold 23px Arial', '#2f4f9a', w - 10) },
  growth(t, w, h) {
    // A giraffe to be measured against, marked every ten centimetres.
    t.rect(0, 0, w, h, '#fdf3d2')
    t.rect(54, 70, 22, h - 190, '#eab04a')
    t.disc(62, h - 118, 42, '#eab04a', 34)
    for (const x of [32, 82]) t.rect(x, h - 112, 13, 92, '#eab04a')
    t.disc(70, 56, 27, '#eab04a', 20)
    t.disc(86, 62, 14, '#f6d79a', 10)
    for (const x of [58, 70]) { t.rect(x, 18, 4, 24, '#b77b2c'); t.disc(x + 2, 18, 5, '#7a4f22') }
    t.disc(68, 50, 4, '#26180f')
    for (let k = 0; k < 14; k++) t.disc(60 + (k % 2) * 12, 96 + k * 30, 6, '#a9672a', 8)
    for (let k = 0; k < 11; k++) { t.rect(0, 40 + k * 54, 24, 3, '#a53a2e'); t.text(String(160 - k * 10), 5, 53 + k * 54, 'bold 14px Arial', '#a53a2e', 40, 'left') }
  },
  rug(t, w) { for (const [r, c] of [[128, '#2f7fae'], [112, '#f5e6b8'], [96, '#d85a4a'], [76, '#f2c14a'], [54, '#5fa56b'], [30, '#f8f3e2']]) t.disc(w / 2, w / 2, r, c); bear(t, w / 2, w / 2, 21) },
  scrap(t, w, h) { t.rect(0, 0, w, h, '#ecebe4'); for (let y = 10; y < h - 16; y += 9) t.rect(6, y, w - 12 - (y * 7) % 20, 3, '#6d7480'); for (let x = 3; x < w; x += 9) t.rect(x, h - 13, 1.5, 13, '#8d8d88') },
  face({ g }, w, h) {
    g.scale(w / 512, h / 512)
    g.beginPath()
    g.arc(256, 256, 255, 0, 2 * PI)
    g.clip()
    dollFace(g)
  },
  soap({ g }, w, h) {
    g.scale(w / 512, h / 192)
    soapLabel(g)
  },
  yula({ g }, w, h) {
    g.scale(w / 512, h / 128)
    topPrint(g)
  },
}
for (const k of [0, 1, 2]) {
  drawings['buttons' + k] = (t, w, h) => {
    card(t, w, h, ['#fbf7ea', '#eaf1f5', '#f8eaea'][k])
    for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) {
      const x = 20 + i * 30, y = 20 + j * 30, c = ['#c23b34', '#2f66a8', '#e3b23c', '#4f9a63', '#7a4f86', '#2a2d36', '#e58bb0'][(i + j * 3 + k * 2) % 7]
      t.disc(x, y, 12 - k, c)
      t.disc(x, y, 8 - k, '#ffffff33')
      for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) t.disc(x + a, y + b, 1.6, '#16161c')
    }
  }
  drawings['hoop' + k] = (t, w) => {
    t.disc(64, 64, 62, '#c99a5c')
    t.disc(64, 64, 55, '#fdf9ee')
    if (k === 0) for (const [x, y, c] of [[48, 52, '#d83a5e'], [78, 48, '#e58b3a'], [64, 78, '#7a55a8']]) { t.line('#4f8f45', 3, [x, y], [64, 108]); for (let i = 0; i < 6; i++) t.disc(x + 9 * cos(i * PI / 3), y + 9 * sin(i * PI / 3), 6, c); t.disc(x, y, 5, '#f7d35a') }
    if (k === 1) bear(t, 64, 64, 30)
    if (k === 2) { for (const x of [34, 64, 94]) t.shape('#3f7f52', [x - 15, 90], [x, 38], [x + 15, 90]); t.rect(24, 88, 80, 5, '#8fb7d9'); t.disc(92, 36, 8, '#f2c14a') }
  }
}
for (const k of [0, 1]) drawings['pattern' + k] = (t, w, h) => {
  card(t, w, h, ['#fdf3e4', '#e8f0f4'][k])
  t.rect(0, 0, w, 30, ['#c2514a', '#4a7fa5'][k])
  t.text('ВЫКРОЙКИ', w / 2, 16, 'bold 19px Georgia', '#ffffff', w - 10)
  t.g.setLineDash([7, 5])
  t.line('#3a3f4a', 2.5, [34, 50], [96, 50], [112, 90], [96, 96], [100, 160], [30, 160], [34, 96], [18, 90], [34, 50])
  t.g.setLineDash([])
  t.line(['#c2514a', '#4a7fa5'][k], 2, [65, 50], [65, 160])
}
export function umkaPrint(surface, parts) {
  const sheet = paint(surface, size, crops, (t, id, w, h) => {
    if (garments[id]) garment(t, garments[id], w, h)
    else if (games[id]) coverPrint(t, games[id])
    else if (footwear[id]) sizeCard(t, footwear[id], w, h)
    else if (cards.has(id)) priceCard(t, cards.get(id), w, h)
    else if (id.startsWith('cloth')) {
      const n = +id.slice(5)
      t.rect(0, 0, w, h, cloths[n])
      weave[n](t, w)
    } else if (id.startsWith('letter')) letterPrint(t, letters[+id.slice(6)])
    else drawings[id](t, w, h)
  })
  const print = printer(parts, sheet, crops, size)
  print.slats = slatPanel(surface)
  return print
}

// Warm board-patterned linoleum, worn paler where people walk.
export const umkaFloor = surface => away(surface, 'umkaFloor')(1024, 1024, (g, W, H) => {
  let seed = 43
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  g.fillStyle = '#9a7446'
  g.fillRect(0, 0, W, H)
  for (let i = 0; i < 24; i++) for (let y = -random() * 260; y < H;) {
    const long = 180 + random() * 120
    g.fillStyle = `hsl(${30 + random() * 6} ${40 + random() * 10}% ${62 + random() * 9}%)`
    g.fillRect(i * W / 24, y, W / 24 - 0.8, long - 1)
    g.fillStyle = '#6b431a22'
    for (let k = 0; k < 5; k++) g.fillRect(i * W / 24 + random() * 36, y, 1.2, long)
    y += long
  }
  g.filter = 'blur(30px)'
  g.fillStyle = '#fff1d633'
  g.fillRect(W * 0.2, H * 0.3, W * 0.2, H * 0.7)
  g.fillRect(W * 0.2, H * 0.34, W * 0.6, H * 0.18)
  g.filter = 'none'
})

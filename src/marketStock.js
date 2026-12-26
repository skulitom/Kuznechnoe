import { stamp } from './classicPrint.js'
import { away } from './sheet.js'

// Hanging signs, the crouton packets drawn beside the photographed one and
// price cards for the photographed goods, in a single sheet. These are set
// dressing, not an inventory or current offers.
const names = {
  snack: ['Чипсы', 'Курица карри', 'Чеснок', 'Сыр', 'Сметана и лук'],
  soda: ['Дюшес', 'Байкал', 'Тархун', 'Буратино', 'Лимонад'],
}
const titles = [
  'Молочные продукты',
  'Сыры',
  'Мясо и птица',
  'Рыба',
  'Замороженные продукты',
  'Крупы и макароны',
  'Чай и сладости',
  'Консервы',
  'Соки и нектары',
  'Вода и напитки',
  'Кофе',
  'Для дома',
  'Овощи и фрукты',
  'Хлеб и выпечка',
  'ВЫХОД',
  'Касса 1',
  'Касса 2',
  'Касса 3',
  'Удивительно низкие цены!',
  'Уточните цену здесь!',
  'Восточные сладости',
  'Бумажная продукция',
  'Акция!',
  'Выручай-карта',
]
const bags = [['#b82a34', '#218ab2'], ['#257ea3', '#177846'], ['#326954', '#b52530'], ['#e99718', '#164479'], ['#337c99', '#fbc43e']]
// Product pictures at the right of the department signs, with the part of the
// packet that shows in the circle.
const medallions = {
  4: [['russkie', 0.78], ['sovcup', 0.5]],
  20: [['alenka', 0.32], ['mishka', 0.5]],
  21: [['chelny', 0.5], ['znak', 0.2]],
  23: [['korovka', 0.5], ['alenka', 0.32]],
}
export function printStock(surface) {
  const width = 2048, height = 1024
  const rect = (x, y, w, h) => [(x + 1) / width, (y + 1) / height, (w - 2) / width, (h - 2) / height]
  const item = (type, v) => rect(v * 128, 0, 128, 192)
  const price = (type, v) => rect((v + (type === 'soda' ? 5 : 0)) * 128, 200, 128, 42)
  const rowHeight = 104
  const sign = (i) => rect((i % 4) * 512, 256 + Math.floor(i / 4) * rowHeight, 512, rowHeight)
  // The unused strip below the department signs holds the locker plates.
  const plate = n => [8 + (n - 1) % 14 * 122, 890 + Math.floor((n - 1) / 14) * 64, 116, 58]
  const locker = n => rect(...plate(n))
  const print = away(surface, 'printStock')(width, height, function* (ctx) {
    function fill(x, y, w, h, col) {
      ctx.fillStyle = col
      ctx.fillRect(x, y, w, h)
    }
    function dot(x, y, r, col) {
      ctx.fillStyle = col
      ctx.beginPath()
      ctx.arc(x, y, r, 0, 2 * Math.PI)
      ctx.fill()
    }
    function text(str, x, y, font, width, col = '#fff') {
      ctx.fillStyle = col
      ctx.font = font
      ctx.textAlign = 'center'
      ctx.fillText(str, x, y, width)
    }
    function badge(x, y, r) {
      dot(x, y, r + 3, 'white')
      dot(x, y, r, '#bd1b30')
      text('5', x - 1, y + r * 0.73, 'italic bold ' + r * 2.12 + 'px Georgia', r * 1.6)
      ctx.beginPath()
      ctx.ellipse(x + r * 0.51, y - r * 0.82, r * 0.61, r * 0.21, -0.42, 0, Math.PI * 2)
      ctx.fillStyle = '#4da834'
      ctx.fill()
    }
    for (const [v, title] of names.snack.entries()) {
      yield
      const [base, stripe] = bags[v]
      ctx.save()
      ctx.translate(v * 128, 0)
      fill(0, 0, 128, 192, base)
      fill(0, 2, 128, 7, stripe)
      fill(0, 183, 128, 8, stripe)
      fill(5, 10, 118, 1, '#fff8')
      for (let j = 0; j < 8; j++) dot(10 + 18 * j, 159 + Math.sin(j + v) * 10, 22, '#ffffff34')
      // Illustrated flavours on the neighbouring packets. The chicken
      // curry bag on the end display uses the supplied wrapper.
      for (let j = 0; j < 15; j++) {
        ctx.save()
        ctx.translate(27 + ((j * 23) % 77), 112 + ((j * 19) % 39))
        ctx.rotate(1.83 * j)
        if (v === 0) {
          ctx.beginPath()
          ctx.ellipse(0, 0, 22, 14, 0, 0, 2 * Math.PI)
          ctx.fillStyle = j % 2 ? '#ffc653' : '#f8e386'
          ctx.fill()
          ctx.strokeStyle = '#ca7827'
          ctx.stroke()
        } else {
          fill(-15, -8, 30, 16, '#763113')
          fill(-14, -6, 24, 12, '#bf6821')
          fill(-14, -6, 24, 3, '#ffbb49')
          for (let k = 0; k < 8; k++)
            dot(-11 + ((j * 7 + 9 * k) % 19), ((k * 3) % 9) - 3, 1, k % 2 ? '#803116' : '#ebb668')
        }
        ctx.restore()
      }
      if (v === 3) {
        ctx.fillStyle = '#ffd462'
        ctx.beginPath()
        ctx.moveTo(71, 143)
        ctx.lineTo(108, 122)
        ctx.lineTo(110, 145)
        ctx.closePath()
        ctx.fill()
        for (const x of [88, 101]) dot(x, 138, 3, '#dd8c20')
      } else if (v === 2 || v === 4) {
        for (let k = 0; k < 3; k++) dot(82 + k * 8, 140 - (k % 2) * 4, 9, '#fffcde')
        fill(90, 120, 5, 14, '#9fa944')
      }
      for (let k = 0; k < 43; k++) {
        fill(k * 3, 0, 1, 10, '#ffffed7d')
        fill(k * 3, 182, 1, 10, '#23190f61')
      }
      fill(0, 47, 128, 41, '#fff5ce')
      fill(0, 50, 128, 35, stripe === '#fbc43e' ? '#86361b' : stripe)
      text(title, 64, 76, (v % 2 ? 'bold ' : 'bold italic ') + '28px Georgia', 116)
      text(v ? 'СУХАРИКИ' : 'С СОЛЬЮ', 64, 33, 'bold 11px Arial', 90, '#fffde9')
      text('60 г', 95, 176, 'bold 13px Arial', 43)
      const sheen = ctx.createLinearGradient(0, 0, 128, 0)
      for (const [t, col] of [
        [0, '#0e070747'],
        [0.095, '#0001'],
        [0.24, '#fff3'],
        [0.43, '#fff0'],
        [0.91, '#04050512'],
        [1, '#07020254'],
      ])
        sheen.addColorStop(t, col)
      fill(0, 0, 128, 192, sheen)
      const fold = ctx.createLinearGradient(0, 0, 0, 192)
      for (const [t, col] of [
        [0, '#0005'],
        [0.12, '#0000'],
        [0.86, '#0000'],
        [1, '#130d096e'],
      ])
        fold.addColorStop(t, col)
      fill(0, 0, 128, 192, fold)
      ctx.restore()
    }
    for (const [n, title] of [...names.snack, ...names.soda].entries()) {
      yield
      ctx.save()
      ctx.translate(n * 128, 200)
      fill(0, 0, 128, 42, n % 4 ? '#faf8ef' : '#ffdb27')
      text(title.toUpperCase(), 30, 14, 'bold 10px Arial', 51, '#2b261e')
      for (let j = 0; j < 17; j++) fill(6 + j * 2.65, 22, 1 + ((j * 7) % 3) * 0.45, 11, '#212121')
      text(n > 4 ? 89 : n ? 34 : 69, 84, 33, 'bold 30px Arial', 49, '#191713')
      text('99', 115, 17, 'bold 13px Arial', 17, '#231919')
      ctx.restore()
    }
    // The end of the first row supplies flat vinyl dots on the metalwork.
    dot(1984, 64, 60, '#ffffff')
    titles.forEach((title, i) => {
      ctx.save()
      ctx.translate((i % 4) * 512, 256 + Math.floor(i / 4) * rowHeight)
      ctx.scale(1, rowHeight / 124)
      const checkout = i >= 15 && i <= 17
      const tones = {
        4: '#53b8cd',
        5: '#df8946',
        6: '#d58268',
        8: '#c75c3b',
        9: '#6b9c51',
        10: '#a47153',
        11: '#785384',
        12: '#6fa345',
        13: '#c47a45',
        14: '#298148',
        20: '#cc806a',
        21: '#765582',
        22: '#ffde34',
      }
      fill(0, 0, 512, 124, checkout ? '#fff9ee' : tones[i] || '#c12135')
      if (checkout) {
        for (let j = 0; j < 17; j++)
          for (let k = 0; k < 4; k++)
            dot(j * 32 + 4, k * 32 + 14, 11, ['#87bc48', '#e03544', '#e2e4d1', '#46934a'][(j * 3 + k) % 4])
        fill(102, 16, 308, 90, '#fffcec')
        text(title, 256, 85, 'bold 68px Arial', 283, '#bb152d')
      } else if (i === 22) {
        badge(64, 60, 43)
        text(title, 303, 93, 'bold italic 91px Arial', 334, '#b02432')
      } else if ([4, 20, 21, 23].includes(i)) {
        // Two lines at the left and the circular medallions at the right.
        const [a, b] = title.split(' ')
        if (b) {
          text(a, 148, 54, 'bold 39px Arial', 255)
          text(b, 148, 98, 'bold 39px Arial', 250)
        } else text(a, 150, 78, 'bold 45px Arial', 257)
        for (const x of [335, 459]) {
          dot(x, 62, 48, '#ffffff')
          ctx.save()
          ctx.clip()
          const [key, focus] = medallions[i][x === 335 ? 0 : 1]
          stamp(ctx, key, x, 62, 94, focus)
          ctx.restore()
        }
        badge(397, 62, 43)
      } else {
        fill(0, 115, 512, 8, '#93bc3c')
        if (i !== 14) badge(57, 59, 39)
        text(title, i === 14 ? 256 : 301, 79, 'bold 53px Arial', i === 14 ? 410 : 378)
      }
      ctx.restore()
    })
    for (let n = 1; n <= 28; n++) {
      const [x, y, w, h] = plate(n)
      fill(x, y, w, h, '#48534b')
      fill(x + 3, y + 3, w - 6, h - 6, '#faf8e9')
      text(String(n).padStart(2, '0'), x + w / 2, y + 45, 'bold 46px Arial', 74, '#24362e')
      for (const u of [x + 10, x + w - 10]) dot(u, y + h / 2, 3, '#8f938c')
    }
  })
  return { print, item, price, sign, locker, disc: rect(1920, 0, 128, 128) }
}

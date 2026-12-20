// Original package artwork and illustrative price cards, in a single atlas.
// These are set dressing, not an inventory or current offers.
const departments = {
  milk: ['Молоко', 'МОЛОКО', 'Кефир', 'Сливки', 'Молоко'],
  yogurt: ['Йогурт', 'Сметана', 'Творог', 'Ряженка', 'Йогурт'],
  cheese: ['СЫР', 'Масло', 'Сливочный', 'Гауда', 'Сыр'],
  meat: ['Ветчина', 'Докторская', 'Колбаса', 'Филе', 'Сосиски'],
  fish: ['Форель', 'Сельдь', 'Треска', 'Икра', 'Лосось'],
  ice: ['Пломбир', 'Эскимо', 'Ваниль', 'Крем', 'Мороженое'],
  cereal: ['Гречка', 'РИС', 'Хлопья', 'Геркулес', 'Пшено'],
  pasta: ['Перья', 'Спагетти', 'Рожки', 'Бантики', 'Лапша'],
  sweet: ['Печенье', 'Вафли', 'Сушки', 'Пряники', 'Зефир'],
  tea: ['ЧАЙ', 'Ассам', 'Зелёный', 'Цейлон', 'Лесной'],
  snack: ['Чипсы', 'Курица карри', 'Чеснок', 'Сыр', 'Сметана и лук'],
  tins: ['Фасоль', 'Томаты', 'Горошек', 'Кукуруза', 'Тунец'],
  oil: ['Масло', 'Олива', 'Масло', 'Лён', 'Золотое'],
  juice: ['Сок', 'Морс', 'Нектар', 'Яблоко', 'Манго'],
  water: ['ВОДА', 'Родник', 'Озеро', 'Ключ', 'Аква'],
  soda: ['Дюшес', 'Байкал', 'Тархун', 'Буратино', 'Лимонад'],
  coffee: ['Кофе', 'Мокко', 'Арабика', 'Какао', 'Эспрессо'],
  house: ['Гель', 'Уют', 'Чисто', 'Блеск', 'Лён'],
  paper: ['Ультра', 'Салфетки', 'Семья', 'Вата', 'Мягкость'],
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
const inks = ['#177846', '#b52530', '#164479', '#fbc43e', '#724526', '#e47720', '#7c387a', '#218ab2']
const tones = [
  ['#ccdef5', '#fefff1', '#fff6cd', '#c2e6dd', '#fafafa'],
  ['#ffd9de', '#e3eff0', '#f8ede3', '#dde0ef', '#f4f7d2'],
  ['#ffc652', '#ffefba', '#fdd454', '#e6aa38', '#f5e165'],
  ['#bc544a', '#f2ba90', '#973c31', '#e5c4a9', '#ab6860'],
  ['#f98849', '#b0d0da', '#dddcc6', '#ce5552', '#ffb386'],
  ['#73cbdd', '#894431', '#fff5bc', '#f7cce1', '#5076c0'],
]
export function printStock(surface) {
  const size = 2048
  const rect = (x, y, w, h) => [(x + 1) / size, (y + 1) / size, (w - 2) / size, (h - 2) / size]
  const names = Object.keys(departments)
  const id = (type, v) => names.indexOf(type) * 5 + v
  const item = (type, v) => rect((id(type, v) % 16) * 128, Math.floor(id(type, v) / 16) * 192, 128, 192)
  const price = (type, v) => rect((id(type, v) % 16) * 128, 1152 + Math.floor(id(type, v) / 16) * 42, 128, 42)
  const rowHeight = 104
  const sign = (i) => rect((i % 4) * 512, 1416 + Math.floor(i / 4) * rowHeight, 512, rowHeight)
  const print = surface(size, size, (ctx) => {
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
    for (const [i, name] of names.entries()) {
      for (const [v, title] of departments[name].entries()) {
        const n = id(name, v)
        const base =
          name === 'snack'
            ? ['#b82a34', '#257ea3', '#326954', '#e99718', '#337c99'][v]
            : tones[i]?.[v] || (name === 'water' ? '#aae0f2' : inks[(n + 3 * v + i) % 8])
        const stripe = inks[(i * 2 + v + 2) % 8]
        ctx.save()
        ctx.translate((n % 16) * 128, Math.floor(n / 16) * 192)
        fill(0, 0, 128, 192, base)
        fill(0, 2, 128, 7, stripe)
        fill(0, 183, 128, 8, stripe)
        fill(5, 10, 118, 1, '#fff8')
        for (let j = 0; j < 8; j++) dot(10 + 18 * j, 159 + Math.sin(j + n) * 10, 22, '#ffffff34')
        if (v === 2 || v === 0) {
          dot(63, 62, 49, '#fff4de')
          dot(63, 62, 44, stripe)
        }
        // Food illustrations, weight, folded seams and label.
        const fruit = ['#b34c37', '#f29612', '#73a832', '#eac561', '#b75939'][v]
        if (i < 2 || name === 'water') {
          ctx.fillStyle = '#f9fff8'
          ctx.beginPath()
          ctx.ellipse(69, 133, 42, 19, -0.31, 0, 2 * Math.PI)
          ctx.fill()
          text(
            i < 2 ? ['2,5%', '3,2%', '1,5%', '10%', '3,5%'][v] : 'H₂O',
            66,
            143,
            'bold 24px Arial',
            67,
            '#315894',
          )
        } else if (name === 'cereal' || name === 'pasta') {
          fill(12, 98, 104, 62, '#fff0bd')
          fill(14, 100, 100, 58, '#664320')
          for (let k = 0; k < 160; k++) {
            ctx.fillStyle = ['#db9e48', '#f0bd64', '#ffe88d', '#ac752c'][(k + v) % 4]
            ctx.beginPath()
            ctx.ellipse(
              21 + ((k * 79) % 86),
              107 + ((k * 23) % 44),
              name === 'pasta' ? 10 : 5,
              3,
              k * 1.2,
              0,
              2 * Math.PI,
            )
            ctx.fill()
          }
        } else if (name === 'tea' || name === 'coffee') {
          dot(91, 124, 19, '#fff2ce')
          dot(91, 124, 14, base)
          dot(59, 124, 34, '#fff2ce')
          fill(25, 114, 67, 15, '#fff7ec')
          ctx.fillStyle = name === 'tea' ? '#a14d10' : '#442311'
          ctx.beginPath()
          ctx.ellipse(58, 113, 31, 11, 0, 0, 2 * Math.PI)
          ctx.fill()
          fill(17, 155, 86, 4, '#fff2ce')
        } else if (name === 'snack') {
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
        } else if (name === 'sweet') {
          for (let k = 0; k < 3; k++) {
            const x = 39 + 23 * k,
              y = 119 + k * 10
            dot(x, y, 24, '#854419')
            dot(x, y - 4, 23, '#eeb567')
            for (let j = 0; j < 7; j++)
              dot(x + 12 * Math.cos((6 * j) / 7), y - 4 + 12 * Math.sin((6 * j) / 7), 3, '#704024')
          }
        } else if (name === 'paper' || name === 'house' || name === 'oil') {
          for (let k = 0; k < 9; k++) {
            const x = 32 + ((k * 23) % 67),
              y = 107 + ((k * 19) % 45)
            dot(x, y, 10 + k, '#fffbe4a8')
            dot(x - 4, y - 3, 3, '#ffffff')
          }
        } else if (name === 'fish' || name === 'meat' || name === 'cheese') {
          for (let k = 0; k < 4; k++) {
            ctx.fillStyle = name === 'cheese' ? '#edae35' : name === 'fish' ? '#de7747' : '#b6483d'
            ctx.beginPath()
            ctx.ellipse(46 + k * 12, 125 + k * 3, 24, 31, 0.94, 0, 2 * Math.PI)
            ctx.fill()
            ctx.strokeStyle = '#fff2d5'
            ctx.lineWidth = 2
            ctx.stroke()
            for (let j = 0; j < 6; j++)
              dot(44 + k * 12 + Math.sin(j) * 15, 123 + k * 3 + Math.cos(j) * 17, 2, '#fff1c3')
          }
        } else {
          dot(64, 129, 35, '#fff3cdda')
          for (let k = 0; k < 5; k++) {
            const x = 39 + ((k * 37) % 56),
              y = 119 + ((k * 19) % 27)
            dot(x, y, 16, fruit)
            dot(x - 3, y - 3, 10, '#ffffe550')
            dot(x + 4, y - 15, 5, '#5c9238')
          }
        }
        fill(0, 47, 128, 41, '#fff5ce')
        fill(0, 50, 128, 35, stripe === '#fbc43e' ? '#86361b' : stripe)
        text(title, 64, 76, (v % 2 ? 'bold ' : 'bold italic ') + '28px Georgia', 116)
        text(
          name === 'snack'
            ? v
              ? 'СУХАРИКИ'
              : 'С СОЛЬЮ'
            : ['•  КЛАССИКА  •', 'ВКУС', 'ОТБОРНОЕ', '•  ДОМ  •', 'СЕМЬЯ'][v],
          64,
          33,
          'bold 11px Arial',
          90,
          '#fffde9',
        )
        text(
          name === 'snack'
            ? '60 г'
            : name === 'water' || name === 'soda'
              ? '1,5 л'
              : i < 2
                ? '930 г'
                : 200 + 50 * v + ' г',
          95,
          176,
          'bold 13px Arial',
          43,
        )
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
        ctx.save()
        ctx.translate((n % 16) * 128, 1152 + Math.floor(n / 16) * 42)
        fill(0, 0, 128, 42, n % 4 ? '#faf8ef' : '#ffdb27')
        text(title.toUpperCase(), 30, 14, 'bold 10px Arial', 51, '#2b261e')
        for (let j = 0; j < 17; j++) fill(6 + j * 2.65, 22, 1 + ((j * 7) % 3) * 0.45, 11, '#212121')
        const rubles = name === 'soda' ? 89 : name === 'snack' ? (v === 0 ? 69 : 34) : 29 + ((n * 19) % 194)
        text(rubles, 84, 33, 'bold 30px Arial', 49, '#191713')
        text(
          name === 'soda' || name === 'snack' || n % 2 ? '99' : '90',
          115,
          17,
          'bold 13px Arial',
          17,
          '#231919',
        )
        ctx.restore()
      }
    }
    // The final unused package cell supplies flat vinyl dots on the metalwork.
    dot(1984, 1024, 60, '#ffffff')
    titles.forEach((title, i) => {
      ctx.save()
      ctx.translate((i % 4) * 512, 1416 + Math.floor(i / 4) * rowHeight)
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
          const pack = id(i === 4 ? 'ice' : i === 21 ? 'paper' : 'sweet', x === 335 ? 0 : 3)
          ctx.drawImage(
            ctx.canvas,
            (pack % 16) * 128 + 6,
            Math.floor(pack / 16) * 192 + 49,
            116,
            116,
            x - 46,
            16,
            92,
            92,
          )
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
  })
  return { print, item, price, sign, disc: rect(1920, 960, 128, 128) }
}

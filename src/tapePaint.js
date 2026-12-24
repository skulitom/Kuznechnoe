import { away } from './sheet.js'
import { cassettes } from './tapePlan.js'

// Two rows of sleeves, including home recordings, with tapes laid across
// the ends. The lettering and equipment share one locally drawn texture.
export const tapes = [
  'Незнайка на Луне', 'Долина папоротников', 'Aladdin', 'Черепашки-ниндзя',
  '', 'Сейлормун', 'Русалочка 2', 'Красавица и Чудовище', 'Земля до начала времён',
  'Анаконда', 'Вулкан', 'Вид на жительство', 'Мистер Магу', 'Аэроплан!',
  'Королева слонов', 'Матч-реванш', 'Все собаки попадают в рай 2', 'Прогулки с динозаврами',
  'Спаун', 'Русалочка', 'Путешествия Гулливера', 'Пиноккио', 'В августе 44-го',
  'Обыкновенное чудо', 'Я люблю неприятности', 'Подземный мир', 'Весна на Заречной улице',
  'Принцесса Лебедь', 'Молодость', 'Успеть до полуночи', 'Тайна третьей планеты',
  'Необыкновенный мир', 'Вуди-спортсмен', 'Волга Волга',
]
export const cases = [
  '#152555', '#ebc536', '#272447', '#f0a541', '#18181c', '#7c6194', '#007da2',
  '#ddd9cb', '#40224a', '#252734', '#701d25', '#f7ebd6', '#ddd2b8', '#e7e6da',
  '#c49876', '#79b2dc', '#2371b3', '#545055', '#201e27', '#283e86',
]

export function tapePaint(surface) {
  return away(surface, 'tapePaint')(1024, 1024, g => {
    function fill(x, y, w, h, color) {
      g.fillStyle = color
      g.fillRect(x, y, w, h)
    }
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    tapes.forEach((name, i) => {
      const k = i % cases.length
      g.save()
      g.translate(i % 20 * 50, Math.floor(i / 20) * 256)
      fill(0, 0, 50, 256, cases[k])
      if (name) {
        const ink = [1, 3, 7, 11, 12, 13, 14, 15].includes(k) ? '#8d2132' : i % 2 ? '#fff6e2' : '#ffc353'
        fill(6, 8, 38, 39, ink)
        fill(8, 10, 34, 35, i % 3 ? '#27354c' : '#bb4f2c')
        g.fillStyle = '#f3db9a'
        g.font = 'bold 22px Georgia'
        g.fillText(i % 2 ? '★' : '◆', 25, 28)
        g.fillStyle = ink
        g.font = '900 14px Arial'
        g.fillText(i === 7 ? 'RAKS' : 'VHS', 25, 233)
        g.translate(26, 135)
        g.rotate(-Math.PI / 2)
        g.font = i === 7 ? 'italic 20px cursive' : i % 3 ? '900 23px Arial' : 'bold italic 25px Georgia'
        g.fillText(i % 3 && i !== 7 ? name.toUpperCase() : name, 0, 0, 163)
      }
      g.restore()
    })

    // For the cassette player by the cacti: a card for each box, the badge, the marks under the keys,
    // the label on a cassette, which takes its own colour, and the mesh over the loudspeaker.
    cassettes.forEach(({ title: [name], color }, i) => {
      const x = 706 + 106 * i, tone = '#' + color.toString(16).padStart(6, '0'), [first, ...rest] = name.split(' ')
      fill(x - 3, 261, 102, 66, '#f1ead8')
      fill(x, 264, 96, 20, tone)
      fill(x, 318, 96, 6, tone)
      g.fillStyle = '#fff8e6'
      g.font = 'bold 13px Arial'
      g.fillText('МК-60', 706 + 106 * i + 48, 275)
      g.fillStyle = '#26364f'
      g.font = 'italic bold 15px Georgia'
      g.fillText(first, x + 48, 294, 90)
      g.fillText(rest.join(' '), x + 48, 309, 90)
    })
    fill(703, 333, 242, 34, '#b4b7b8')
    g.fillStyle = '#26272b'
    g.font = 'bold 25px Arial'
    g.fillText('РЯБИНА-310', 824, 351, 220)
    fill(703, 371, 242, 32, '#b4b7b8')
    const mark = (k, points) => {
      g.beginPath()
      for (const [x, y] of points) g.lineTo(706 + 39.3 * (k + 0.5) + x, 387 + y)
      g.fillStyle = '#26272b'
      g.fill()
    }
    const arrow = (k, x, way) => mark(k, [[x - 5 * way, -7], [x + 6 * way, 0], [x - 5 * way, 7]])
    g.beginPath()
    g.arc(706 + 19.6, 387, 7, 0, 7)
    g.fillStyle = '#b23a30'
    g.fill()
    arrow(1, 0, 1)
    for (const x of [-5, 6]) {
      arrow(2, x, -1)
      arrow(3, x, 1)
    }
    mark(4, [[-6, -6], [6, -6], [6, 6], [-6, 6]])
    mark(5, [[-7, 2], [0, -8], [7, 2]])
    mark(5, [[-7, 5], [7, 5], [7, 8], [-7, 8]])
    fill(703, 409, 152, 92, '#6c6d70')
    fill(714, 417, 130, 58, '#ffffff')
    for (const y of [424, 431]) fill(720, y, 118, 1.5, '#8d8d8d')
    fill(741, 440, 76, 26, '#3b3c40')
    fill(764, 444, 30, 18, '#8a6a52')
    for (const x of [748, 810]) {
      g.beginPath()
      g.arc(x, 453, 12, 0, 7)
      g.fillStyle = '#e9e9e6'
      g.fill()
    }
    fill(741, 481, 76, 14, '#4c4d51')
    fill(859, 409, 92, 92, '#2b2c2f')
    for (let y = 413; y < 500; y += 6) for (let x = 863 + (y % 12 ? 0 : 3); x < 948; x += 6) fill(x, y, 3.4, 3.4, '#0f1012')

    // Tinted, curved CRT glass with a soft reflection of the study window.
    fill(0, 512, 660, 512, '#11151a')
    const glass = g.createRadialGradient(345, 730, 32, 320, 750, 378)
    glass.addColorStop(0, '#454f55')
    glass.addColorStop(0.85, '#23282f')
    glass.addColorStop(1, '#11141b')
    g.beginPath()
    g.roundRect(13, 526, 614, 460, 45)
    g.fillStyle = glass
    g.fill()
    // The reflection only crosses the straight upper edge of the glass.
    g.save()
    g.beginPath()
    g.rect(13, 526, 614, 460)
    g.clip()
    g.transform(1, -0.07, -0.13, 1, 40, 5)
    for (const x of [124, 218]) fill(x, 520, 89, 151, '#bed6e015')
    g.restore()
    fill(668, 520, 78, 490, '#323337')
    for (let y = 522; y < 1009; y += 7)
      for (let x = 670; x < 746; x += 7) fill(x, y, 4, 4, '#111215')

    fill(762, 520, 260, 146, '#29282a')
    g.fillStyle = '#cfc1ac'
    g.font = 'bold 14px Arial'
    g.fillText('◀◀ REW          PLAY ▶', 892, 542)
    g.font = 'bold 24px Arial'
    g.fillStyle = '#c2e2e0'
    g.fillText('◈ DIAMOND ᴴᴱᴬᴰ', 892, 592)
    g.font = 'bold 15px Arial'
    g.fillStyle = '#ead4a1'
    g.fillText('PAL / MESECAM  ·  NTSC', 892, 619)
    g.fillText('VHS     SVR-35D', 892, 641)
    fill(760, 700, 260, 100, '#111718')
    g.fillStyle = '#83ebc4'
    g.font = 'bold 52px monospace'
    g.fillText('0:00:00', 890, 749)
    // Cabinet nameplate.
    fill(762, 802, 256, 52, '#232327')
    g.font = 'bold 38px Georgia'
    g.fillStyle = '#eee9e2'
    g.fillText('SONY', 890, 829)
  })
}

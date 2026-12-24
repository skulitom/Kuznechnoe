import { away } from './sheet.js'
import { booths, chairRows, entry } from './ticketPlan.js'

export function hallFloor(surface) {
  return away(surface, 'hallFloor')(1536, 1152, (g, W, H) => {
    let seed = 17
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    // Planks under brown-red paint, worn along the way from the door to the windows, as in July 2013.
    const planks = 66, tall = H / planks
    for (let j = 0; j < planks; j++) {
      let x = -random() * 520
      while (x < W) {
        const long = 380 + random() * 420, light = 24 + 6 * random()
        g.fillStyle = `hsl(${10 + 6 * random()} ${38 + 8 * random()}% ${light}%)`
        g.fillRect(x, j * tall, long, tall)
        g.fillStyle = '#1d0f0a'
        g.fillRect(x, j * tall, 2, tall)
        x += long
      }
      g.fillStyle = '#1d0f0acc'
      g.fillRect(0, j * tall, W, 2)
      g.fillStyle = '#c98a6a26'
      g.fillRect(0, j * tall + 2, W, 2)
    }
    for (let i = 0; i < 26000; i++) {
      g.fillStyle = i % 3 ? '#2a130c30' : '#c58f7232'
      g.fillRect(random() * W, random() * H, 4 + random() * 34, 1 + random())
    }
    g.save()
    g.filter = 'blur(26px)'
    g.strokeStyle = '#a98d7a55'
    g.lineWidth = 120
    g.lineJoin = 'round'
    g.beginPath()
    for (const [x, w] of [[entry.x, 3.6], [entry.x + .3, 1], [-1.2, -.1], [1.4, -.55], [4, -.5]]) g.lineTo(W * (.5 + x / 10.8), H * (.5 + w / 7.9))
    g.stroke()
    g.restore()
    g.save()
    g.filter = 'blur(30px)'
    g.fillStyle = '#26160eaa'
    g.fillRect(W * (0.5 + booths.left / 10.8), 0, W / 2, H * (0.5 + booths.front / 7.9))
    g.restore()
    for (const [x, w, angle, count] of chairRows) {
      g.save()
      g.translate(W * (0.5 + x / 10.8), H * (0.5 + w / 7.9))
      g.rotate(angle)
      g.filter = 'blur(21px)'
      g.fillStyle = '#26160ea6'
      g.fillRect(-count * 50, -47, count * 100, 94)
      g.restore()
    }
    for (const v of [
      [0, 0, 145, 0],
      [W, 0, W - 145, 0],
      [0, 0, 0, 145],
      [0, H, 0, H - 145],
    ]) {
      const darken = g.createLinearGradient(...v)
      darken.addColorStop(0, '#2a160e52')
      darken.addColorStop(1, '#2a160e00')
      g.fillStyle = darken
      g.fillRect(0, 0, W, H)
    }
  })
}

export function hallNotices(surface) {
  // The departure board is illustrative scenery, not a live timetable.
  return away(surface, 'hallNotices')(2048, 1536, (c) => {
    const rect = (x, y, w, h, color) => {
      c.fillStyle = color
      c.fillRect(x, y, w, h)
    }
    const text = (msg, x, y, font, color, align = 'center') => {
      c.font = font
      c.textAlign = align
      c.fillStyle = color
      c.fillText(msg, x, y)
    }
    const white = '#fff7de',
      navy = '#163951',
      red = '#b33632'
    rect(0, 0, 2048, 1536, white)
    for (let i = 0; i < 2; i++) {
      const x = 832 * i
      rect(x, 0, 832, 192, red)
      rect(x + 5, 5, 822, 182, white)
      rect(x + 9, 9, 814, 174, red)
      text('КАССА  ' + (i + 1), x + 416, 134, 'bold 108px Arial', white)
    }
    rect(1664, 0, 384, 192, '#197954')
    text('ВЫХОД', 1856, 127, 'bold 82px Arial', white)
    rect(0, 200, 1240, 830, navy)
    text('ОТПРАВЛЕНИЕ', 45, 287, 'bold 63px Arial', white, 'left')
    text('КУЗНЕЧНОЕ', 1192, 282, 'bold 37px Arial', '#a8cbd2', 'right')
    rect(30, 326, 1180, 4, '#d99f54')
    const routes = [
      'Санкт-Петербург',
      'Сортавала',
      'Приозерск',
      'Санкт-Петербург',
      'Хийтола',
      'Санкт-Петербург',
      'Приозерск',
      'Санкт-Петербург',
    ]
    const times = ['05:32', '07:16', '08:43', '10:27', '13:08', '15:34', '17:42', '19:21']
    for (let i = 0; i < routes.length; i++) {
      const y = 411 + i * 78
      rect(29, y - 57, 1182, 73, i % 2 ? '#203f54' : '#112f43')
      text(times[i], 154, y, 'bold 47px monospace', '#ffd478')
      text(routes[i], 305, y, '42px Arial', white, 'left')
      text('путь   ' + ((i % 3) + 1), 1164, y, '34px Arial', '#afcfdd', 'right')
    }
    // Printed enamel clock.
    c.save()
    c.translate(1510, 464)
    for (let i = 0; i < 60; i++) {
      rect(-2, -241, 4, i % 5 ? 9 : 23, navy)
      c.rotate(Math.PI / 30)
    }
    for (let i = 1; i <= 12; i++)
      text(i, 193 * Math.sin((i * Math.PI) / 6), 18 - 193 * Math.cos((i * Math.PI) / 6), 'bold 52px Arial', navy)
    for (const [a, length, width, color] of [
      [-0.96, 121, 16, navy],
      [1.05, 173, 10, navy],
      [2.94, 196, 5, red],
    ]) {
      c.save()
      c.rotate(a)
      rect(-width / 2, -length, width, length + 27, color)
      c.restore()
    }
    c.restore()
    rect(1780, 220, 268, 112, navy)
    text('СЛУЖЕБНОЕ', 1914, 266, 'bold 32px Arial', white)
    text('ПОМЕЩЕНИЕ', 1914, 306, 'bold 32px Arial', white)
    // Lake and pines travel print.
    const blue = '#89b5bd'
    rect(1250, 746, 788, 780, blue)
    c.fillStyle = '#ffde8b'
    c.beginPath()
    c.arc(1725, 1036, 136, 0, Math.PI * 2)
    c.fill()
    for (let i = 0; i < 3; i++) {
      c.fillStyle = ['#60878b', '#446166', '#254653'][i]
      c.beginPath()
      c.moveTo(1250, 1220)
      for (let j = 0; j <= 197; j++)
        c.lineTo(1250 + j * 4, 1120 + i * 29 + 28 * Math.sin(j / 27 + i) + 6 * Math.cos(j * 3.88))
      c.lineTo(2038, 1220)
      c.fill()
    }
    rect(1250, 1220, 788, 200, '#39778b')
    for (let j = 0; j < 13; j++)
      rect(1637 + j * 5 + 35 * Math.cos(j * 5), 1225 + j * 13, 182 - j * 8, 6, '#f3ca84')
    for (const [x, h] of [
      [1270, 405],
      [1350, 486],
      [1450, 320],
      [1940, 258],
      [2010, 385],
    ]) {
      rect(x - 6, 1420 - h, 13, h, navy)
      for (let i = 0; i < 6; i++) {
        const y = 1420 - h + i * 0.104 * h,
          span = (0.069 + i * 0.033) * h
        c.fillStyle = navy
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(x - span, y + h * 0.34)
        c.lineTo(x + span, y + h * 0.34)
        c.fill()
      }
    }
    rect(1250, 1400, 788, 126, navy)
    text('КУЗНЕЧНОЕ', 1644, 1490, 'bold 78px Arial', white)
    // Three notices: a yellow board with blue frames, and two printed sheets.
    const lines = (x, y, w, n, step, color) => {
      for (let j = 0; j < n; j++) rect(x, y + j * step, w * (0.86 + 0.14 * Math.cos(j * 1.7)), 4, color)
    }
    rect(0, 1040, 412, 496, '#d9d3a4')
    rect(0, 1040, 412, 58, '#5c6331')
    text('ИНФОРМАЦИЯ', 206, 1083, 'bold 38px Arial', '#f3e9a0')
    for (const [x, y, w, h] of [[28, 1122, 166, 196], [218, 1122, 166, 196], [96, 1340, 222, 172]]) {
      rect(x, y, w, h, '#2f5a94')
      rect(x + 9, y + 9, w - 18, h - 18, '#f6f4ec')
      lines(x + 24, y + 34, w - 52, Math.floor((h - 60) / 15), 15, '#7c8188')
    }
    for (const [i, title] of ['ПАССАЖИРАМ', 'ПРАВИЛА ПРОЕЗДА'].entries()) {
      const x = 413 * (i + 1)
      rect(x, 1040, 412, 496, '#f4f2ea')
      text(title, x + 206, 1106, 'bold 37px Arial', i ? '#4a4f55' : red)
      rect(x + 36, 1124, 340, 5, i ? '#8c9298' : red)
      for (const k of [0, 1]) lines(x + 38 + k * 176, 1150, 158, 22, 16, '#8a8f95')
    }
  })
}

import { away } from './sheet.js'

// Original paintwork for the end stair, including the two-line chalk note.
// Atlas coordinates are in pixels, top left first.
export function stairPaint(surface) {
  return away(surface, 'stairPaint')(2048, 2048, (g, w, h) => {
    let seed = 181
    const r = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    const rect = (x, y, a, b, color) => {
      g.fillStyle = color
      g.fillRect(x, y, a, b)
    }
    function cell(x, y, a, b, color, draw) {
      g.save()
      g.translate(x, y)
      g.beginPath()
      g.rect(0, 0, a, b)
      g.clip()
      rect(0, 0, a, b, color)
      draw(a, b)
      g.restore()
    }
    function shade(a, b, horizontal, alpha) {
      const c = g.createLinearGradient(0, 0, horizontal ? a : 0, horizontal ? 0 : b)
      for (const [stop, k] of [
        [0, 1],
        [0.03, 0.37],
        [0.23, 0],
        [0.73, 0],
        [0.95, 0.27],
        [1, 1],
      ])
        c.addColorStop(stop, 'rgba(32,21,16,' + k * alpha + ')')
      rect(0, 0, a, b, c)
    }
    function worn(a, b, amount) {
      for (let i = 0; i < amount; i++) {
        const x = r() * a,
          y = r() * b
        g.fillStyle = r() < 0.45 ? 'rgba(251,240,210,.076)' : 'rgba(45,28,17,.085)'
        g.beginPath()
        g.ellipse(x, y, 0.5 + r() ** 5 * 9, 0.5 + r() ** 4 * 8, r() * 6, 0, Math.PI * 2)
        g.fill()
      }
      shade(a, b, true, 0.44)
      shade(a, b, false, 0.38)
    }
    function adhesive(x, y, a, b) {
      rect(x, y, a, b, 'rgba(42,24,19,.16)')
      for (let i = 0; i < 160; i++)
        rect(x + r() * a, y + r() * b, 1 + r() * 10, 1 + r() * 4, r() < 0.6 ? '#ded9bf92' : '#fffdeb61')
    }
    function steel(a, b) {
      worn(a, b, 2400)
      for (let i = 0; i < 370; i++) {
        const x = a * r(),
          y = r() < 0.72 ? b - r() ** 4 * b * 0.23 : r() * b
        rect(x, y, 1 + r() * 7, r() * 9, r() < 0.6 ? '#431f1896' : '#c9986955')
        rect(x, y, r() * 3, r() * 51, '#4c271b50')
      }
      for (let i = 0; i < 86; i++) {
        const x = r() * a,
          y = r() * b
        g.beginPath()
        g.moveTo(x, y)
        g.lineTo(x - 8 + r() * 17, y + r() ** 3 * 49)
        g.lineWidth = r() * 1.8
        g.strokeStyle = '#f7e1c26e'
        g.stroke()
      }
      const grad = g.createLinearGradient(0, 0, 0, b)
      grad.addColorStop(0, '#170e1096')
      grad.addColorStop(0.36, '#2d21220b')
      grad.addColorStop(1, '#efb28111')
      rect(0, 0, a, b, grad)
    }
    cell(0, 0, 512, 1024, '#99564b', (a, b) => {
      steel(a, b)
      rect(21, 71, 66, 46, '#c7be9f')
      adhesive(22, 72, 58, 42)
      for (let j = 0; j < 5; j++) rect(31, 80 + j * 6, 22 + r() * 19, 1, '#6e6962')
      // Hand-lettered «Закрывайте дверь!» so the cursive stays the
      // same on machines without a Cyrillic handwriting font.
      const letters = {
        З: [34, 'M1 12 Q13 -3 23 1 Q36 7 11 21 C46 14 15 51 2 43 Q-6 39 8 30'],
        а: [27, 'M21 24 C19 8 -4 30 3 39 Q9 45 22 18 Q16 49 29 35'],
        к: [26, 'M4 18 L2 41 M2 34 Q26 11 21 20 Q20 25 10 28 L18 40 Q21 42 28 35'],
        р: [26, 'M4 18 L1 57 M4 32 C17 7 28 17 18 33 Q12 42 7 37 Q18 43 28 34'],
        ы: [35, 'M4 18 L2 38 C15 50 24 24 4 30 M14 39 Q24 36 29 18 Q23 49 36 35'],
        в: [24, 'M5 30 C30 7 17 -14 6 16 C-1 32 0 49 17 34 Q27 20 5 30 M14 37 Q18 42 27 34'],
        й: [28, 'M4 18 Q-1 61 22 18 Q18 51 31 34 M8 6 Q14 16 23 5'],
        т: [39, 'M3 18 L2 40 Q24 -2 16 40 Q36 -3 31 35 Q32 44 42 33'],
        е: [22, 'M3 32 C32 17 9 12 4 26 C-4 46 15 41 26 33'],
        д: [28, 'M21 23 C14 10 -6 36 5 39 Q13 40 22 16 C23 65 -8 70 5 49 L30 32'],
        ь: [25, 'M3 19 L2 38 Q10 45 18 31 Q22 23 4 29 M15 36 Q18 41 28 34'],
        '!': [12, 'M10 1 L6 28 M5 38 l-1 2'],
      }
      const chalk = (x, y, scale, words) => {
        g.save()
        g.translate(x, y)
        g.transform(scale, -0.022, -scale * 0.41, scale, 0, 0)
        g.lineCap = 'round'
        for (const k of words) {
          const [width, path] = letters[k]
          g.lineWidth = 2 + r() * 0.65
          g.strokeStyle = 'rgba(251,231,200,' + (0.72 + r() * 0.24) + ')'
          g.stroke(new Path2D(path))
          g.translate(width, r() * 3 - 1.5)
        }
        g.restore()
      }
      chalk(87, 224, 1.25, 'Закрывайте')
      chalk(142, 300, 1.66, 'дверь!')
      g.strokeStyle = '#ffe9c9ac'
      g.lineWidth = 3.5
      g.stroke(new Path2D('M108 407 Q226 390 369 391 M285 457 L362 386'))
    })
    cell(512, 0, 448, 1024, '#854739', steel)
    cell(960, 0, 256, 1024, '#935447', (a, b) => {
      steel(a, b)
      adhesive(56, 151, 119, 112)
      adhesive(77, 314, 96, 83)
      adhesive(52, 264, 32, 62)
    })
    function tiles(a, b, n, m, base) {
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++) {
          const x = (i * a) / n,
            y = (j * b) / m
          const t = Math.floor(r() * 19 - 9)
          rect(x + 1, y + 1, a / n - 2, b / m - 2, 'rgb(' + base.map((k) => k + t).join(',') + ')')
          rect(x + 1, y + 1, 1, b / m, '#ffffed59')
          rect(x + 2, y + b / m - 2, a / n - 3, 1, '#170f0c73')
        }
    }
    cell(1216, 0, 832, 768, '#afa293', (a, b) => {
      tiles(a, b, 24, 10, [110, 67, 53])
      adhesive(287, 257, 51, 179)
      adhesive(744, 187, 47, 115)
      shade(a, b, false, 0.52)
    })
    cell(1216, 768, 512, 256, '#202526', (a, b) => {
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 2; j++)
          rect(5 + 167 * i, 6 + 123 * j, 167, 123, (i + j) % 2 ? '#216b96' : '#20292d')
      for (let j = 0; j < 85; j++) rect(0, j * 3, a, 1, '#00000059')
      for (let i = 0; i < 127; i++) rect(i * 4, 0, 1, b, '#fff8de2b')
      worn(a, b, 1800)
    })
    cell(1728, 768, 320, 256, '#a9a59a', (a, b) => tiles(a, b, 12, 10, [225, 224, 209]))
    cell(0, 1024, 768, 512, '#c1af9c', (a, b) => {
      for (let i = 0; i < 7; i++) rect(108 * i, 0, 1, b, '#74685999')
      for (let i = 0; i < 5; i++) rect(0, 108 * i, a, 1, '#79655499')
      worn(a, b, 2600)
    })
    cell(768, 1024, 512, 512, '#bebbb1', (a, b) => worn(a, b, 3900))
    cell(1280, 1024, 768, 512, '#8eaf9e', (a, b) => {
      rect(0, 0, a, 154, '#e0d7bf')
      rect(0, 151, a, 6, '#6d8e80')
      rect(0, b - 15, a, 15, '#51665d')
      worn(a, b, 1500)
    })
    cell(0, 1536, 768, 192, '#b7a694', (a, b) => {
      worn(a, b, 1300)
      const gradient = g.createLinearGradient(0, 0, 0, b)
      gradient.addColorStop(0, '#24171196')
      gradient.addColorStop(0.52, '#71594a15')
      gradient.addColorStop(1, '#f5ecd647')
      rect(0, 0, a, b, gradient)
    })
    cell(0, 1728, 768, 128, '#938579', (a, b) => worn(a, b, 760))
    for (let n = 1; n <= 5; n++)
      cell((n - 1) * 128, 1856, 128, 128, '#285952', () => {
        rect(5, 5, 118, 118, '#e9e3d4')
        rect(8, 8, 112, 112, '#27544d')
        g.font = 'bold 93px Arial'
        g.fillStyle = '#f7f0d8'
        g.textAlign = 'center'
        g.fillText(n, 64, 97)
      })
    cell(768, 1536, 512, 512, '#978875', (a, b) => {
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 3; i++) {
          const x = 171 * i,
            y = 171 * j
          for (const [k, color] of [
            [2, '#c4ab90'],
            [13, '#856b57'],
            [17, '#e6d1b8'],
            [22, '#ae927e'],
            [31, '#bda693'],
          ])
            rect(x + k, y + k, 170 - 2 * k, 170 - 2 * k, color)
        }
      worn(a, b, 2700)
    })
    for (let i = 0; i < 3; i++)
      cell(1280 + i * 256, 1536, 256, 512, ['#89583c', '#563537', '#605855'][i], (a, b) => {
        // Three finishes help distinguish the doors as you turn on the landing.
        if (i === 2) {
          for (let y = 36; y < 490; y += 55) {
            rect(11, y, a - 22, 4, '#241e1a99')
            rect(11, y + 4, a - 22, 2, '#b3a18a88')
          }
        } else {
          for (const y of [24, 321]) {
            const size = y === 24 ? 261 : 144
            rect(25, y, 206, size, '#1b15105d')
            rect(28, y + 3, 200, size - 6, '#e7cc973c')
            rect(36, y + 11, 184, size - 22, i ? '#573535' : '#784930')
          }
          if (!i) {
            for (let x = 1; x < a; x += 2) {
              const y = (x * 173) % b
              rect(x, y, 1, 157, '#341b0e24')
              rect(x, (y + 157) % b, 1, 162, '#f7c47114')
            }
          }
        }
        worn(a, b, 780)
      })
    // Reflections and a pair of curtains behind the ground-floor sashes.
    cell(640, 1856, 128, 192, '#334451', (a, b) => {
      const sky = g.createLinearGradient(0, 0, 14, b)
      sky.addColorStop(0, '#6b839c')
      sky.addColorStop(0.56, '#405061')
      sky.addColorStop(1, '#253132')
      rect(0, 0, a, b, sky)
      for (let j = 0; j < 1600; j++) {
        const x = r() * a,
          y = 57 + 48 * Math.sin(x * 0.026) + r() * 117
        rect(x, y, r() * 7, r() * 5, r() < 0.5 ? '#1f2a2d6c' : '#63715a4a')
      }
      for (let j = 0; j < 32; j++) {
        rect(j, 0, 1, b, 'rgba(228,220,201,' + (0.36 + 0.13 * Math.sin(j * 0.54)) + ')')
        rect(a - j, 0, 1, b, 'rgba(201,207,209,' + (0.18 + 0.16 * Math.cos(j * 0.42)) + ')')
      }
      shade(a, b, false, 0.48)
    })
    // The strip below the floor numbers holds the small electrical fittings.
    for (let i = 0; i < 3; i++)
      cell(88 * i, 1984, 88, 64, '#202424', (a, b) => {
        rect(6, 5, 76, 53, '#101415')
        rect(11, 9, 66, 44, '#dddac6')
        rect(17, 14, 54, 15, '#242426')
        rect(62, 14, 9, 15, '#94382f')
        g.fillStyle = '#ffffe3'
        g.font = 'bold 12px monospace'
        g.textAlign = 'center'
        g.fillText(['036427', '071892', '046381'][i], 44, 26)
        g.fillStyle = '#30302a'
        g.font = 'bold 8px Arial'
        g.fillText('кВт·ч', 44, 38)
        rect(16, 42, 56, 5, '#504d48')
        rect(22 + i * 14, 42, 7, 5, '#a73d2e')
        g.fillStyle = '#c6e1f539'
        g.beginPath()
        g.moveTo(4, 3)
        g.lineTo(55, 3)
        g.lineTo(23, 60)
        g.lineTo(4, 60)
        g.fill()
        shade(a, b, false, 0.65)
      })
    cell(264, 1984, 64, 64, '#dddaca', () => {
      g.fillStyle = '#eebd25'
      g.strokeStyle = '#191a17'
      g.lineWidth = 3
      g.lineJoin = 'round'
      g.beginPath()
      g.moveTo(32, 5)
      g.lineTo(60, 56)
      g.lineTo(4, 56)
      g.closePath()
      g.fill()
      g.stroke()
      g.fillStyle = '#181915'
      g.fill(new Path2D('M35 16 L24 37 L32 35 L29 46 L26 43 L29 51 L36 44 L32 46 L40 29 L31 32 L39 18 Z'))
    })
    cell(328, 1984, 164, 64, '#343e42', (a, b) => {
      rect(4, 4, a - 8, b - 8, '#e5dfcb')
      rect(6, 6, a - 12, b - 12, '#343e42')
      g.font = 'bold 19px Arial'
      g.textAlign = 'center'
      g.fillStyle = '#f2eeda'
      g.fillText('ЭЛЕКТРОЩИТ', a / 2, 39)
    })
    cell(492, 1984, 148, 64, '#87989e', (a) => {
      for (let j = 0; j < 5; j++) {
        rect(6, 6 + j * 11, a - 12, 2, '#b2bfc1')
        rect(6, 9 + j * 11, a - 12, 5, '#394246')
      }
    })
    const grain = g.getImageData(0, 0, w, h),
      data = grain.data
    for (let j = 0; j < data.length; j += 4) {
      const n = (r() - 0.5) * (j < w * 4096 ? 23 : 35)
      data[j] += n
      data[j + 1] += n
      data[j + 2] += n
    }
    g.putImageData(grain, 0, 0)
  }, { willReadFrequently: true })
}

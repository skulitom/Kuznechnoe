// Original woven and printed designs, in one atlas made on the first visit.
const regions = {
  flowers: [0, 0, 512, 1024],
  runner: [512, 0, 1024, 192],
  kilim: [512, 192, 512, 512],
  cover: [1024, 192, 512, 512],
  mosaicRug: [1536, 0, 512, 512],
  crochet: [512, 704, 512, 320],
  tapestry: [1024, 704, 256, 320],
  puppy: [1280, 704, 256, 160],
  kitten: [1280, 864, 256, 160],
  voile: [1536, 512, 256, 512],
  spire: [1792, 512, 192, 256],
  geometry: [1792, 768, 128, 176],
  algebra: [1920, 768, 128, 176],
  digits: [1792, 944, 192, 80],
}
for (let i = 0; i < 6; i++) regions['volume' + i] = [1984 + 21 * (i % 3), 512 + 128 * Math.floor(i / 3), 21, 128]
export const prints = Object.fromEntries(
  Object.entries(regions).map(([key, [x, y, w, h]]) => [
    key,
    [(x + 4) / 2048, (y + 4) / 1024, (w - 8) / 2048, (h - 8) / 1024],
  ]),
)

export function textiles(surface) {
  return surface(
    2048,
    1024,
    (g) => {
      let seed = 93004
      const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
      const tau = Math.PI * 2
      function cell(key, base, draw) {
        const [x, y, w, h] = regions[key]
        g.save()
        g.translate(x, y)
        g.beginPath()
        g.rect(0, 0, w, h)
        g.clip()
        rect(0, 0, w, h, base)
        draw(w, h)
        g.restore()
      }
      function rect(x, y, w, h, color) {
        g.fillStyle = color
        g.fillRect(x, y, w, h)
      }
      function dot(x, y, r, color, ry = r, angle = 0) {
        g.fillStyle = color
        g.beginPath()
        g.ellipse(x, y, r, ry, angle, 0, tau)
        g.fill()
      }
      function stroke(path, color, width) {
        g.strokeStyle = color
        g.lineWidth = width
        g.stroke(new Path2D(path))
      }
      function blossom(x, y, r, n, ink, paper) {
        for (let j = 0; j < n; j++) {
          const a = (j * tau) / n + x
          const u = x + Math.cos(a) * r * 0.52,
            v = y + Math.sin(a) * r * 0.52
          const h = (r * 1.92) / n
          dot(u, v, r * 0.49, ink, h, a)
          dot(u, v, r * 0.46, paper, h * 0.78, a)
          if (r > 45) dot(u, v, r * 0.39, ink + '60', h * 0.13, a)
        }
        dot(x, y, r * 0.235, ink)
        if (r > 30)
          for (let i = 0; i < 36; i++)
            dot(x + (Math.cos(i * 2.4) * r * i) / 155, y + (Math.sin(i * 2.4) * r * i) / 155, r * 0.018, paper)
      }
      function edge(w, h, ink) {
        for (const i of [6, 12, 27, 30]) {
          g.strokeStyle = ink
          g.lineWidth = i === 12 ? 6 : 2
          g.strokeRect(i, i, w - 2 * i, h - 2 * i)
        }
        for (let x = 20; x < w; x += 17) for (const y of [21, h - 21]) dot(x, y, 6, ink, 3, -0.5)
        for (let y = 20; y < h; y += 17) for (const x of [21, w - 21]) dot(x, y, 6, ink, 3, 1)
      }
      cell('runner', '#aa744c', (w, h) => {
        for (let x = 0; x < w; x += 45)
          for (let y = 0; y < h; y += 48) rect(x, y, 45, 48, rand() > 0.5 ? '#42251f18' : '#fad89919')
        for (const y of [6, 11, h - 9, h - 14]) rect(0, y, w, 3, '#5b301c')
        for (let x = -15; x < w; x += 223) {
          g.save()
          g.translate(x, 0)
          stroke(
            'M-5 90 C85 38 138 155 55 162 C-14 169 49 55 116 88 S210 110 228 85 M113 7 C100 69 192 105 169 35 C158 4 66 27 49 56 S-4 36 -13 30 M142 179 C139 107 230 100 201 150 Q185 175 169 140',
            '#542916',
            5,
          )
          g.restore()
        }
      })
      cell('flowers', '#dfc9a4', (w, h) => {
        edge(w, h, '#573324')
        for (let i = 0; i < 18; i++) {
          g.save()
          g.translate(i % 2 ? 417 : 95, 45 + i * 55)
          g.rotate(i * 0.97)
          stroke('M0 151 Q-138 27 0 0 C105 -21 50 83 15 42 Q8 30 19 27', '#75492d', 4)
          for (let j = 0; j < 5; j++) dot(25 - j * 14, -21 + j * 7, 26, '#926742', 9, j * 0.36 - 1.5)
          g.restore()
        }
        for (const [x, y, r] of [
          [142, 173, 132],
          [331, 326, 127],
          [132, 401, 84],
          [233, 560, 195],
          [406, 617, 87],
          [124, 790, 124],
          [362, 850, 149],
          [424, 99, 88],
          [205, 931, 70],
        ]) {
          blossom(x, y, r, 15, '#674328', '#efd8ad')
          blossom(x, y, r * 0.74, 12, '#7a4e30', '#d2ad7d')
        }
      })
      cell('kilim', '#caa67e', (w, h) => {
        edge(w, h, '#573525')
        for (let i = 0; i < 9; i++)
          for (let j = 0; j < 9; j++) {
            const x = 47 + 52 * i,
              y = 47 + 52 * j
            const t = Math.abs(i - 4) + Math.abs(j - 4)
            blossom(x, y, t % 3 === 1 ? 34 : 21, 6, '#573525', t % 3 ? '#ae7957' : '#ead6ac')
          }
        blossom(256, 256, 134, 8, '#492c21', '#87563f')
        blossom(256, 256, 89, 12, '#633c2a', '#efd6b0')
      })
      cell('cover', '#9e4b2e', (w, h) => {
        edge(w, h, '#f1d9af')
        for (let i = 0; i < 7; i++)
          for (let j = 0; j < 7; j++) {
            const x = 53 + i * 68,
              y = 53 + j * 68
            blossom(x, y, 36, 8, '#492b23', '#f4d7ae')
            blossom(x, y, 20, 5, '#6b3621', '#be7854')
            dot(x + 34, y + 34, 8, '#fbddaf')
          }
      })
      cell('mosaicRug', '#a16450', (w, h) => {
        const colors = ['#ae7962', '#823d2d', '#c69177', '#b6735d', '#864939', '#7b5144', '#bd8671', '#934839']
        g.translate(w / 2, h / 2)
        g.rotate(-0.53)
        for (let i = -8; i <= 8; i++)
          for (let j = -7; j <= 7; j++) {
            const x = i * 52,
              y = j * 70 + (i % 2) * 35
            g.beginPath()
            g.moveTo(x, y)
            for (const [a, b] of [
              [52, -23],
              [52, 45],
              [0, 70],
            ])
              g.lineTo(x + a, y + b)
            g.closePath()
            g.fillStyle = colors[Math.floor(rand() * colors.length)]
            g.fill()
            g.lineWidth = 1.3
            g.strokeStyle = '#daa087'
            g.stroke()
          }
      })
      cell('crochet', '#e9cfad', () => {
        for (let i = 0; i < 16; i++)
          for (let j = 0; j < 25; j++) {
            const x = i * 34 + Math.sin(j * 0.82) * 7,
              y = j * 14
            for (let k = 0; k < 5; k++) dot(x + 5 * k, y + Math.sin(k) * 3, 2.2, '#b27b55', 1.7)
            dot(x + 26, y, 5, '#c08c6a', 3, 0.8)
          }
      })
      cell('tapestry', '#cbac8d', () => {
        for (let j = 0; j < 9; j++)
          for (let i = 0; i < 7; i++) blossom(i * 44 + (j % 2) * 22, j * 42, 12, 5, '#795743', '#c39a72')
      })
      for (const cat of [false, true])
        cell(cat ? 'kitten' : 'puppy', cat ? '#576554' : '#815036', () => {
          for (let i = 0; i < 65; i++) dot(rand() * 256, rand() * 160, rand() * 22, '#d9b5873a')
          for (const x of cat ? [128] : [74, 179]) {
            const c = cat ? '#ad6736' : '#e4c291'
            if (cat) {
              for (const s of [-1, 1]) dot(x + 31 * s, 45, 16, c, 36, s * 0.46)
            } else for (const s of [-1, 1]) dot(x + 41 * s, 86, 15, '#ae784e', 36, -s * 0.35)
            dot(x, 86, 46, c, 43)
            if (cat) for (const i of [-1, 0, 1]) dot(x + i * 18, 56, 4, '#492c1c', 14, i * 0.35)
            for (const s of [-1, 1]) {
              dot(x + 19 * s, 83, 6, '#251e19')
              dot(x + 19 * s - 2, 81, 1.6, '#ffffff')
              dot(x + 8 * s, 107, 15, '#f9deb3', 14)
            }
            dot(x, 99, cat ? 6 : 10, '#372625', 6)
          }
        })
      cell('voile', '#ffffff4c', (w, h) => {
        for (let i = 0; i < w; i++) rect(i, 0, 1, h, 'rgba(246,250,255,' + (0.105 + 0.084 * Math.sin(i * 0.26)) + ')')
        for (let y = 0; y < h; y += 6) rect(0, y, w, 1, '#ffffff18')
        for (let x = 0; x < w; x += 52) {
          stroke('M' + x + ' 30 q44 38 0 76 t0 76 t0 76 t0 76 t0 76 t0 76', '#ffffff35', 1.7)
          for (const y of [12, 45, h - 43, h - 13]) blossom(x, y, 27, 9, '#ffffff9a', '#ffffff34')
          for (let i = 1; i < 6; i++) blossom(x + (i % 2) * 23, 28 + i * 76, 10, 6, '#ffffff50', '#ffffff20')
        }
      })
      cell('spire', '#a3adbb', () => {
        for (let k = 0; k < 130; k++) dot(rand() * 192, rand() * 142, 11, '#fff2cf38', 5)
        rect(0, 190, 192, 66, '#797a53')
        rect(47, 136, 112, 69, '#bc8c55')
        for (const [x, y, r] of [
          [58, 109, 10],
          [110, 141, 33],
          [145, 114, 17],
        ]) {
          rect(x - r, y, 2 * r, 76, '#e0b87c')
          dot(x, y, r, '#4a4943', r * 0.87)
          rect(x - 2, y - r - 16, 4, 19, '#aa763b')
          dot(x, y - r - 14, 4, '#f6da93')
          for (let i = -1; i <= 1; i++) rect(x + i * r * 0.6 - 2, y + r + 10, 4, 14, '#674a39')
        }
        stroke('M58 25 L58 103 M49 37 H67', '#695544', 2.5)
        for (let i = 0; i < 300; i++)
          dot(rand() * 192, 177 + rand() * 52, rand() * 13, rand() > 0.5 ? '#49533799' : '#94885289', 6)
        stroke('M0 247 Q100 249 169 216', '#d2bf9e', 15)
      })
      for (const [key, text] of [
        ['algebra', 'АЛГЕБРА'],
        ['geometry', 'Геометрия'],
      ])
        cell(key, '#fff8e9', () => {
          for (let i = 0; i < 16; i++)
            rect(rand() * 128, rand() * 149, 27, 32, ['#a5bd74', '#823a66', '#3b9987', '#6d5c96'][i % 4])
          rect(3, 45, 122, 53, '#664576')
          g.fillStyle = 'white'
          g.font = 'bold 18px Arial'
          g.fillText(text, 13, 68, 104)
          g.fillText(key === 'algebra' ? '11' : '7–11', 59, 91)
        })
      cell('digits', '#131514', () => {
        g.font = 'bold 52px monospace'
        g.fillStyle = '#50ff98'
        g.fillText('12:51', 15, 58)
      })
      for (const [i, title] of ['ПУШКИН', 'ЛЕРМОНТОВ', 'ЧЕХОВ', 'ТОЛСТОЙ', 'ГОГОЛЬ', 'ТУРГЕНЕВ'].entries())
        cell('volume' + i, '#ffffff', () => {
          for (const y of [9, 14, 114, 119]) rect(1, y, 19, 2, '#c2a267')
          g.translate(10.5, 64)
          g.rotate(-Math.PI / 2)
          g.textAlign = 'center'
          g.font = 'bold 11px serif'
          g.fillStyle = '#513422'
          g.fillText(title, 0, 4, 90)
        })
      // Fine mottling breaks up large solid areas at walking distance.
      const image = g.getImageData(0, 0, 2048, 1024),
        pixels = image.data
      for (let i = 0; i < pixels.length; i += 4) {
        const n = 28 * (rand() - 0.5)
        for (let k = 0; k < 3; k++) pixels[i + k] += n
      }
      g.putImageData(image, 0, 0)
    },
    { willReadFrequently: true },
  )
}

// Drapes, rugs, covers, tiles and pictures for the flat, after its own rooms.
// Everything is drawn here, in one atlas, step by step. No photographs.
import { away } from './sheet.js'
import { pack, pens, regions, tau } from './flatOrnament.js'

const sizes = {
  suns: [512, 688], brocade: [448, 576], damask: [384, 576], greek: [384, 640], frill: [1024, 128], walnut: [320, 448],
  leaves: [576, 480], cathedral: [280, 400], arch: [160, 288], hex: [256, 256], patches: [256, 256],
  sprigs: [256, 256], tabby: [256, 256], pups: [256, 256], wash: [220, 308],
  thistle: [160, 224], greens: [192, 192], aqua: [128, 192], poppet: [96, 192],
  roses: [96, 192], swans: [256, 192], nasturtiums: [384, 264], feathers: [256, 160], dial: [160, 160],
  berries: [112, 144], pines: [176, 128], lane: [176, 128], gingham: [128, 128], quilting: [128, 128],
  motif: [64, 128], bough: [384, 256], fleece: [128, 128], gloss: [128, 256],
}
const width = 2048, height = 1536
export const cells = pack(sizes, width, height)
export const weaves = regions(cells, width, height)

const { sin, cos, PI, floor } = Math

export function fabrics(surface) {
  return away(surface, 'fabrics')(width, height, g => {
    const { rand, pick, rect, dot, line, poly, at, flower, leaf, ribbon, acanthus, maple, dab, brushed, thread, veneer, cell, paint } = pens(g, cells, 2016)

    // Yellow kitchen curtains: brown and orange squares strung on fine lines,
    // with rings and small triangles between them.
    cell('suns', '#f7e8b4', (w, h) => {
      const bark = '#49342a', rust = '#b05a26', gold = '#efab3e', fine = '#5d4a38', U = w / 3, V = h / 4
      for (let i = 0; i < 6; i++) rect(i * U / 2 + 14, 0, 26, h, '#ecd07a38')
      for (let j = 0; j < 8; j++) rect(0, j * V / 2 + 40, w, 34, '#ecd07a30')
      for (let i = -1; i < 4; i++) for (let j = -1; j < 5; j++) g.save(), g.translate(i * U, j * V + (i % 2) * 26), (() => {
        // A brown square hangs from a row of rings.
        rect(62, 4, 17, 17, bark)
        for (let k = 0; k < 4; k++) { dot(50 + k * 15, 45, 7.2, '#8a4a22', 9.5); dot(50 + k * 15, 45, 4.4, '#f0bd5c', 6.6) }
        line('M44 66 H112 M76 68 V166 M92 68 V166 M36 238 H106 M0 82 Q18 78 30 60 M2 190 h20', fine, 1.7)
        rect(106, 68, 9, 34, bark)
        rect(60, 166, 40, 52, rust)
        rect(100, 192, 11, 22, bark)
        rect(20, 136, 14, 36, bark)
        rect(34, 258, 18, 12, bark)
        line('M54 272 Q60 330 104 350 M22 290 Q38 312 44 344', fine, 1.7)
        // An orange square stands in the next row, under rising arcs.
        for (const y of [0, 372]) for (let k = 0; k < 3; k++) poly([[131 + k * 21, y - 12], [141 + k * 21, y - 32], [151 + k * 21, y - 12]], '#7b4526', bark, 1.4)
        rect(152, 98, 18, 17, bark)
        line('M100 176 Q122 122 160 116 M112 262 Q122 196 164 184 M128 272 Q134 222 170 206 M98 40 Q136 28 150 4 M118 330 Q150 326 168 306', fine, 1.7)
        rect(146, 270, 30, 50, gold)
        rect(114, 284, 31, 16, bark)
      })(), g.restore()
      thread(w, h, false, 0.022)
    }, [528, 1480])

    // Rust damask in the study: tone on tone vines with curling leaves.
    cell('brocade', '#8b4129', (w, h) => {
      const soft = '#a85f45', pale = '#bb7657', step = w / 4
      for (let i = 0; i < 900; i++) leaf(rand() * w, rand() * h, 7 + rand() * 9, 1.5 + 0.9 * sin(i), pick(['#7a3422', '#9b523a', '#73301f', '#a45c42']))
      for (let i = -1; i < 5; i++) {
        const run = t => [(i + 0.5) * step + 24 * sin(t * tau * 2 + i * 2), h * t]
        ribbon(run, () => 4, soft, 60)
        for (let j = 0; j < 9; j++) {
          const [x, y] = run((j + (i % 2 ? 0.5 : 0)) / 9), f = j % 2 ? 1 : -1
          acanthus(x + f * 36, y + 4, 33, f > 0 ? 0.4 : 2.7, j % 2, j % 3 ? soft : pale)
          leaf(x - f * 30, y + 22, 17, f > 0 ? 2.5 : 0.6, soft)
          leaf(x - f * 42, y + 2, 13, f > 0 ? 3.3 : -0.2, pale)
          if (j % 3 === 1) { flower(x - f * 44, y - 24, 17, 7, pale, '#8b4129', j); flower(x - f * 44, y - 24, 8, 5, soft, pale, j) }
          leaf(x + f * 66, y + 38, 10, j, soft)
        }
      }
      thread(w, h, false, 0.06)
    }, [448, 640])
    // The cactus room: small brown flowers climbing over old gold cloth.
    cell('damask', '#c4a871', (w, h) => {
      const inks = ['#7a5830', '#5f4426', '#94733f'], step = w / 5
      for (let i = 0; i < 260; i++) leaf(rand() * w, rand() * h, 5 + rand() * 7, rand() * 6, pick(['#ad8f5a', '#d3ba86', '#b79a63']))
      for (let i = -1; i < 6; i++) {
        const run = t => [(i + 0.5) * step + 20 * sin(t * tau * 2.5 + i * 1.9), h * t]
        ribbon(run, () => 2.4, inks[0], 70)
        for (let j = 0; j < 15; j++) {
          const [x, y] = run((j + (i % 2 ? 0.5 : 0)) / 15), f = j % 2 ? 1 : -1
          line('M' + x + ' ' + y + ' q' + f * 16 + ' -4 ' + f * 25 + ' 13', inks[1], 1.7)
          if (j % 3) for (let k = 0; k < 4; k++) leaf(x + f * (9 + k * 8), y + (k % 2 ? 12 : -8) + k * 2, 8.5, f > 0 ? (k % 2 ? 0.9 : -0.7) : (k % 2 ? 2.2 : -2.4), inks[k % 3])
          else {
            flower(x + f * 27, y + 13, 16, 6, inks[0], '#efe4c4', j)
            flower(x + f * 27, y + 13, 9, 5, '#dcc590', inks[1], j)
            leaf(x + f * 11, y + 15, 8, 1.2, inks[2])
          }
          acanthus(x - f * 20, y + 7, 12, f > 0 ? 2.6 : 0.5, j % 2, inks[(j + 1) % 3])
        }
      }
      thread(w, h, false, 0.05)
    }, [448, 640])
    // Tulle with a woven Greek key: two bands low on the long net and one on
    // the gathered frill above it.
    const tulle = (key, wide, tall, bands) => {
      const [x, y, w, h] = cells[key]
      g.clearRect(x, y, w, h)
      g.save()
      g.translate(x, y)
      g.scale(w / wide, h / tall)
      for (let i = 0; i < wide; i++) rect(i, 0, 1, tall, 'rgba(255,252,247,' + (0.35 + 0.08 * sin(i * tau * 24 / wide)) + ')')
      for (const top of bands) {
        rect(0, top - 8, wide, 66, '#ffffff38')
        for (const v of [0, 46]) rect(0, top + v, wide, 5, '#cf9670d0')
        for (let i = 0; i < wide; i += 64) line('M' + i + ' ' + (top + 38) + ' h15 v-27 h38 v19 h-20 v-9 h9 M' + (i + 53) + ' ' + (top + 11) + ' v27 h11', '#c78a62e0', 5)
      }
      rect(0, tall - 12, wide, 12, '#ffffff80')
      g.restore()
    }
    tulle('greek', 512, 1440, [960, 1290])
    tulle('frill', 2048, 280, [150])

    cell('walnut', '#673f2d', veneer('#2f170f', '#b27a57'))
    // Short plush on the cat tree, brushed every way.
    cell('fleece', '#a9a7a4', (w, h) => {
      for (let i = 0; i < 2600; i++) {
        const a = rand() * tau, l = 3 + rand() * 5
        line('M' + rand() * w + ' ' + rand() * h + ' q' + l * cos(a) + ' ' + l * sin(a) + ' ' + 1.6 * l * cos(a + 0.7) + ' ' + 1.6 * l * sin(a + 0.7), i % 2 ? '#ffffff30' : '#4c4a4a2c', 1.3)
      }
    })
    // Reflections of the windows and lamps in gloss paint and varnish.
    {
      const [x, y, w, h] = cells.gloss
      g.clearRect(x, y, w, h)
      g.save()
      g.beginPath()
      g.rect(x + 2, y + 2, w - 4, h - 4)
      g.clip()
      for (const [u, v, rx, ry, a] of [[0.3, 0.2, 0.13, 0.22, 0.5], [0.42, 0.3, 0.08, 0.3, 0.34], [0.68, 0.26, 0.16, 0.26, 0.24], [0.36, 0.72, 0.1, 0.24, 0.16], [0.8, 0.7, 0.1, 0.3, 0.12]]) {
        g.save()
        g.translate(x + u * w, y + v * h)
        g.scale(rx * w, ry * h)
        const light = g.createRadialGradient(0, 0, 0, 0, 0, 1)
        light.addColorStop(0, 'rgba(255,253,246,' + a + ')')
        light.addColorStop(0.5, 'rgba(255,253,246,' + a * 0.45 + ')')
        light.addColorStop(1, 'rgba(255,253,246,0)')
        g.fillStyle = light
        g.fillRect(-1, -1, 2, 2)
        g.restore()
      }
      g.restore()
    }
    // Raised arch of the cherry kitchen fronts, lit from above.
    cell('arch', '#8d4220', (w, h) => {
      for (let i = 0; i < 260; i++) rect(rand() * w, rand() * h, 1, 30 + rand() * 80, rand() < 0.5 ? '#4e1f0c26' : '#d1794426')
      const outline = i => 'M' + (22 + i) + ' ' + (h - 24 - i) + ' V' + (62 + i) + ' H' + (31 + i) + ' Q' + w / 2 + ' ' + (4 + i * 1.6) + ' ' + (w - 31 - i) + ' ' + (62 + i) +
        ' H' + (w - 22 - i) + ' V' + (h - 24 - i) + ' Z'
      line(outline(0), '#4c1d0c', 5)
      line(outline(4), '#bd693b', 3)
      line(outline(13), '#642a12', 4)
      line(outline(17), '#a85528', 2)
      for (const [x, y, a, b] of [[0, 0, w, 3], [0, 0, 3, h]]) rect(x, y, a, b, '#bd693b88')
      for (const [x, y, a, b] of [[0, h - 4, w, 4], [w - 4, 0, 4, h]]) rect(x, y, a, b, '#3c150888')
    })

    // Kitchen rug: maple leaves on a flecked tan ground, winding round a
    // plain panel with clipped corners.
    cell('leaves', '#8f7049', function* (w, h) {
      for (let i = 0; i < 5200; i++) rect(rand() * w, rand() * h, 1.6, 4 + rand() * 13, pick(['#c69d6340', '#3c251638', '#a87e4a3c', '#54371f40']))
      yield
      const dark = '#21140d'
      // Each side carries its own stem, set in from the edge by `far`.
      const far = 82
      for (const [turn, long, wide] of [[0, w, h], [1, h, w], [2, w, h], [3, h, w]]) at(w / 2, h / 2, turn * PI / 2, 1, () => {
        const span = long - 2 * far, run = t => [span * (t - 0.5), far - wide / 2 + 13 * sin(t * tau * 2 + turn)], n = Math.round(span / 50)
        ribbon(run, () => 5, dark, 40)
        for (let i = 0; i <= n; i++) {
          const [x, y] = run(i / n), q = i % 2 ? 1 : -1, r = i % 3 ? 31 : 41
          maple(x, y + q * 20, r, q * (1 + 0.5 * sin(i * 2.3)) + (i % 4 ? 0 : 0.6), i % 3 ? '#b8935c' : '#dcc08c', dark, dark)
          if (i < n) maple(x + 25, y - q * 21, 18, -q * 1.3 + i, '#a07c4a', dark, dark)
          for (let k = 0; k < 3; k++) dot(x - 21 + k * 6, y - q * (27 + k * 3), 3.8, k % 2 ? '#dcc08c' : dark)
        }
      })
      for (const [t, c, l] of [[0, dark, 6], [0, '#dcc08c', 2.6], [12, '#5b4026', 2]]) {
        const a = w * 0.29 + t, b = w * 0.71 - t, y = h * 0.34 + t, Y = h * 0.66 - t, k = 30
        poly([[a + k, y], [b - k, y], [b, y + k], [b, Y - k], [b - k, Y], [a + k, Y], [a, Y - k], [a, y + k]], null, c, l)
      }
      for (const [t, c, l] of [[5, '#352012', 11], [15, '#b48b52', 2.5], [21, '#352012', 3]]) { g.strokeStyle = c; g.lineWidth = l; g.strokeRect(t, t, w - 2 * t, h - 2 * t) }
    })
    // Rounded scales on the armchairs, light around the rim.
    cell('hex', '#26211e', (w, h) => {
      const sx = w / 14, sy = h / 16
      for (let j = -1; j <= 16; j++) for (let i = -1; i <= 14; i++) {
        const x = (i + (j % 2 ? 0.5 : 0)) * sx, y = j * sy
        dot(x, y, sx * 0.47, '#8d8171', sy * 0.62)
        dot(x, y + 1, sx * 0.375, '#453c35', sy * 0.49)
        dot(x, y + 2.4, sx * 0.25, '#2f2824', sy * 0.32)
      }
    })
    cell('patches', '#6b4327', (w, h) => {
      for (let i = 0; i < 16; i++) {
        const x = (i % 4) * 64, y = floor(i / 4) * 64, c = pick(['#7d5230', '#5a3820', '#94683d', '#4b2f1f'])
        rect(x, y, 64, 64, c)
        const inner = pick(['#c19a62', '#a97a47', '#3a2419', '#d3b27d'])
        const a = x + 8 + rand() * 12, b = y + 8 + rand() * 12
        rect(a, b, 34, 34, inner)
        if (i % 3 === 0) for (let k = 0; k < 3; k++) dot(a + 17, b + 17, 14 - 5 * k, k % 2 ? inner : '#4b2f1f')
        else if (i % 3 === 1) for (let k = 0; k < 6; k++) rect(a + 3 + k * 5, b + 3, 2, 28, '#4b2f1f')
        else for (let k = 0; k < 3; k++) { g.strokeStyle = '#4b2f1f'; g.lineWidth = 2; g.strokeRect(a + 4 + k * 5, b + 4 + k * 5, 26 - k * 10, 26 - k * 10) }
      }
      thread(w, h, true, 0.04)
    })
    // Sofa: worn beige plush with a faint brown posy.
    cell('sprigs', '#bfa88e', (w, h) => {
      for (let i = 0; i < 2600; i++) rect(rand() * w, rand() * h, 1.4, 3, i % 2 ? '#fff0da24' : '#5a40301e')
      for (let j = 0; j < 8; j++) for (let i = 0; i < 6; i++) {
        const x = i * w / 6 + (j % 2) * w / 12 + 10, y = j * h / 8 + 14, f = (i + j) % 2 ? 1 : -1
        line('M' + (x - 11 * f) + ' ' + (y + 8) + ' q' + 8 * f + ' -15 ' + 21 * f + ' -9 M' + x + ' ' + y + ' q' + 2 * f + ' 8 ' + 9 * f + ' 9', '#8d705a', 1.1)
        for (const [u, v, a] of [[-9, 4, 1], [8, -8, -0.4], [9, 7, 0.5], [3, 9, 1.4]]) leaf(x + u * f, y + v, 4.6, a * f, (i + j) % 3 ? '#8d6f5a' : '#6d5040')
        flower(x, y - 2, 5.6, 6, '#7d5d4b', '#cdb79c', i)
        flower(x, y - 2, 3.2, 5, '#a68671', '#5f4537', i)
        flower(x + 12 * f, y - 10, 3.4, 5, '#d3bfa6', '#8a6957', j)
      }
      thread(w, h, true, 0.03)
    })

    // Tapestry cushions: a tabby among narcissi and two golden puppies.
    const framed = (w, h, c) => {
      for (const t of [0, 9]) { g.strokeStyle = t ? '#7c5235' : c; g.lineWidth = t ? 3 : 20; g.strokeRect(t, t, w - 2 * t, h - 2 * t) }
    }
    const fur = (x, y, rx, ry, list, n) => {
      for (let i = 0; i < n; i++) {
        const a = rand() * tau, q = Math.sqrt(rand())
        dot(x + rx * q * cos(a), y + ry * q * sin(a), 5, pick(list), 1.5, a + PI / 2)
      }
    }
    cell('tabby', '#3a4634', (w, h) => {
      dab(0, 0, w, h, ['#5a6a45', '#2b3429', '#7b8658', '#46553d'], 170, 13)
      dot(142, 142, 72, '#a4744c', 44, -0.12)
      dot(82, 112, 38, '#ae7c52', 34)
      for (const s of [-1, 1]) poly([[82 + s * 34, 96], [82 + s * 30, 58], [82 + s * 8, 82]], '#9a6a43')
      fur(142, 142, 68, 40, ['#c3946b', '#85583a', '#d9b48c'], 240)
      for (let i = 0; i < 7; i++) line('M' + (112 + i * 15) + ' 106 q9 28 1 66', '#573522', 5)
      fur(82, 114, 34, 30, ['#c3946b', '#d9b48c'], 90)
      for (const s of [-1, 0, 1]) line('M' + (82 + s * 10) + ' 82 v14', '#573522', 4)
      for (const s of [-1, 1]) {
        dot(82 + s * 15, 110, 6.5, '#d2c36a')
        dot(82 + s * 15, 110, 2.6, '#1d1712', 6)
        dot(82 + s * 9, 126, 9, '#f0dfc4', 7)
        line('M' + (82 + s * 12) + ' 127 l' + s * 28 + ' -5 M' + (82 + s * 12) + ' 130 l' + s * 27 + ' 5', '#f5ecdc', 1)
      }
      dot(82, 121, 4, '#8a4a3c', 3)
      for (const [x, y] of [[40, 44], [88, 34], [152, 50], [206, 74], [52, 206], [100, 218], [150, 208], [204, 210], [128, 188], [220, 158]]) {
        for (let i = 0; i < 3; i++) leaf(x + 12 * cos(i * 2 + x), y + 14 * sin(i * 2 + x), 15, i * 2 + x, '#697a48')
        flower(x, y, 18, 6, '#f7efdc', '#e3a045', x)
        dot(x, y, 5.5, '#e8b04f')
      }
      framed(w, h, '#b98c62')
    })
    cell('pups', '#5a2f1c', (w, h) => {
      dab(0, 0, w, h, ['#6f3d25', '#4a2415', '#81492d'], 130, 15)
      for (const [x, y, r] of [[92, 112, 45], [170, 138, 42]]) {
        dot(x, y + 62, r * 1.05, '#dcb988', 48)
        dot(x, y, r, '#e6c698', r * 0.94)
        fur(x, y + 20, r, r * 1.3, ['#f2dcb5', '#d2a974', '#edd0a1'], 210)
        for (const s of [-1, 1]) {
          dot(x + s * r * 0.86, y + 5, r * 0.3, '#c2935e', r * 0.62, -s * 0.28)
          dot(x + s * r * 0.36, y - 3, 5.5, '#26190f')
          dot(x + s * r * 0.36 - 1.6, y - 5, 1.6, '#ffffff')
          dot(x + s * 8, y + r * 0.44, 12, '#f6e6c9', 10)
        }
        dot(x, y + r * 0.27, 8, '#2b1b15', 6)
        line('M' + x + ' ' + (y + r * 0.35) + ' v8 q-7 7 -12 2 M' + x + ' ' + (y + r * 0.35 + 8) + ' q7 7 12 2', '#5a3423', 2)
      }
      rect(0, 214, w, 42, '#a06d3d')
      for (let i = 0; i < 20; i++) for (let j = 0; j < 3; j++) dot(i * 14 + (j % 2) * 7, 220 + j * 13, 6, j % 2 ? '#7d4f2b' : '#c89557', 4)
    })
    cell('feathers', '#1d1c20', (w, h) => {
      for (let j = 0; j < 9; j++)
        for (let i = 0; i < 12; i++) {
          const x = i * 24 + (j % 2) * 12, y = j * 20
          leaf(x, y, 15, 1.1 + 0.3 * sin(i), '#d9d8d6')
          leaf(x, y, 11, 1.1 + 0.3 * sin(i), '#3a393f', '#d9d8d6')
          dot(x + 5, y + 8, 2.6, '#f4f3f0')
        }
    })
    cell('swans', '#5a94c9', (w, h) => {
      for (let i = 0; i < 46; i++) line('M' + rand() * w + ' ' + rand() * h + ' q24 -9 52 2 t44 0', pick(['#cfe4f4', '#2f6aa8', '#8fbce0', '#24588f']), 3 + rand() * 7)
      for (const [x, y] of [[74, 82], [180, 128]]) {
        dot(x, y + 14, 34, '#f1f6fa', 15)
        line('M' + (x - 22) + ' ' + (y + 10) + ' C' + (x - 48) + ' ' + (y - 24) + ' ' + (x - 12) + ' ' + (y - 36) + ' ' + (x - 24) + ' ' + (y - 42), '#f1f6fa', 7)
        leaf(x + 10, y + 5, 24, -0.4, '#c5d9ea')
      }
    })
    cell('gingham', '#e7e4dd', (w, h) => {
      for (let i = 0; i < 16; i++) {
        rect(i * 8, 0, 4, h, '#26283e9c')
        rect(0, i * 8, w, 4, '#26283e9c')
      }
    })
    cell('quilting', '#3f424d', (w, h) => {
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          const light = g.createRadialGradient(i * 32 + 13, j * 32 + 12, 2, i * 32 + 16, j * 32 + 16, 21)
          light.addColorStop(0, '#5b5f6c')
          light.addColorStop(1, '#2d2f38')
          g.fillStyle = light
          g.fillRect(i * 32, j * 32, 32, 32)
          dot(i * 32, j * 32, 2.6, '#1b1c22')
        }
    })

    // Tall green tiles by the counter and cooker, and aqua glass mosaic.
    cell('greens', '#cfd2b4', () => {
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 2; j++) {
          const x = i * 64 + 1.5, y = j * 96 + 1.5
          rect(x, y, 61, 93, '#2f4a24')
          g.save()
          g.beginPath()
          g.rect(x, y, 61, 93)
          g.clip()
          for (let k = 0; k < 44; k++) dot(x + rand() * 61, y + rand() * 93, 4 + rand() * 8, pick(['#3d5c2c44', '#20371966', '#57753c3a', '#26401d66']), 2 + rand() * 6, rand() * 3)
          for (let k = 0; k < 7; k++) line('M' + (x + rand() * 60) + ' ' + (y + rand() * 90) + ' q8 -9 18 -4 t12 -9', '#7e985a30', 1)
          g.restore()
          rect(x, y, 61, 1.5, '#92a97366')
        }
    })
    cell('aqua', '#eef0e4', (w, h) => {
      for (let i = 0; i < 16; i++) for (let j = 0; j < 24; j++)
        rect(i * 8 + 0.8, j * 8 + 0.8, 6.6, 6.6, pick(['#f7f8ef', '#a9d3c8', '#7fbcb2', '#cfe6dc', '#f7f8ef', '#93c8bd']))
    })
    cell('roses', '#d99a62', (w, h) => {
      rect(3, 3, w - 6, h - 6, '#c87f55')
      for (const [x, y] of [[30, 36], [64, 54], [36, 84], [68, 110], [34, 134], [62, 160]]) {
        for (let i = 0; i < 4; i++) leaf(x + 15 * cos(i * 1.6), y + 15 * sin(i * 1.6), 11, i * 1.6, '#4c6a35')
        flower(x, y, 17, 7, '#cf3b3d', '#f0a07e', x)
        flower(x, y, 9, 5, '#ee7a72', '#b32b33', x)
      }
    })
    cell('motif', '#0000', (w, h) => {
      g.strokeStyle = '#a98a68'
      g.lineWidth = 1.4
      for (const [x, y, a, b] of [[8, 14, 16, 34], [5, 26, 12, 14], [15, 38, 12, 14]]) { rect(x, y, a, b, '#dcc9a0'); g.strokeRect(x, y, a, b) }
      flower(17, 24, 6.4, 5, '#b98a6a', '#7d5640')
    }, [32, 64])

    // One fir bough with its tip to the right, cut out around the needles.
    cell('bough', '#0000', (w, h) => {
      const greens = ['#17402a', '#1f5033', '#12331f', '#2b6540', '#3a7a4e']
      const twig = (x, y, X, Y, spread) => {
        const n = Math.ceil(Math.hypot(X - x, Y - y) / 1.7), a = Math.atan2(Y - y, X - x)
        line('M' + x + ' ' + y + ' L' + X + ' ' + Y, '#3a3320', 4)
        for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
          const t = i / n, q = spread * (1.05 - 0.35 * t) * (0.7 + 0.5 * rand()), b = a + s * (0.45 + 0.75 * rand())
          const u = x + (X - x) * t, v = y + (Y - y) * t
          line('M' + u + ' ' + v + ' L' + (u + q * cos(b)) + ' ' + (v + q * sin(b)), pick(greens), 2.7)
        }
        for (let i = 0; i < 13; i++) line('M' + X + ' ' + Y + ' l' + spread * 0.8 * cos(a + (i - 6) * 0.17) + ' ' + spread * 0.8 * sin(a + (i - 6) * 0.17), pick(greens), 2.7)
      }
      for (const [t, s, q] of [[0.06, 1, 98], [0.13, -1, 108], [0.27, 1, 112], [0.35, -1, 108], [0.48, 1, 92], [0.55, -1, 84], [0.67, 1, 60], [0.73, -1, 52]])
        twig(w * t, h / 2, w * t + q * 0.88, h / 2 + s * q * 0.78, 23)
      twig(4, h / 2, w - 28, h / 2, 26)
    })

    // The pictures. Each sketch is painted over in its own colours.
    const cloud = (w, h, list, n, size) => { for (let i = 0; i < n; i++) dot(rand() * w, rand() * h, size * (0.6 + rand()), pick(list), size * 0.4, 0.3 * sin(i)) }
    const foliage = (x, y, w, h, list, n, size = 7) => { for (let i = 0; i < n; i++) dot(x + rand() * w, y + rand() * h, size * (0.4 + 0.8 * rand()), pick(list), size * (0.3 + 0.5 * rand()), rand() * 3) }
    cell('cathedral', '#a9adb9', function* (w, h) {
      cloud(w, 210, ['#c3c4cb', '#8f95a5', '#d9d3cd', '#a7a8b8', '#b6bccb', '#e2dad0'], 130, 24)
      const body = (x, y, a, b, light, dark) => {
        const wash = g.createLinearGradient(x, 0, x + a, 0)
        wash.addColorStop(0, light)
        wash.addColorStop(0.55, light)
        wash.addColorStop(1, dark)
        rect(x, y, a, b, wash)
      }
      const dome = (x, y, rx, ry) => {
        const wash = g.createLinearGradient(x - rx, 0, x + rx, 0)
        for (const [t, c] of [[0, '#7c8390'], [0.3, '#666c79'], [1, '#30343e']]) wash.addColorStop(t, c)
        g.beginPath()
        g.ellipse(x, y, rx, ry, 0, PI, tau)
        g.fillStyle = wash
        g.fill()
      }
      // Bell tower with its gilded needle, on the left.
      body(38, 186, 74, 80, '#d8ab70', '#a37546')
      body(50, 150, 48, 40, '#dfb679', '#a37546')
      body(58, 122, 32, 32, '#d8a964', '#97683b')
      dome(74, 124, 15, 13)
      body(68, 92, 12, 22, '#d9a641', '#8d5f1f')
      poly([[69, 92], [73.4, 10], [74.6, 10], [79, 92]], '#d3992e')
      line('M74 11 V3 M71 6 H77', '#a06f1f', 1.4)
      // Cathedral with a broad dark dome and a lantern.
      body(108, 188, 96, 84, '#e0b782', '#b18152')
      rect(102, 182, 108, 8, '#ecca9a')
      body(124, 158, 62, 26, '#dbb07a', '#a97a4d')
      dome(155, 160, 35, 33)
      body(147, 106, 16, 24, '#d9bd8f', '#8f6e48')
      dome(155, 107, 9, 10)
      line('M155 97 V80 M150 86 H160', '#b27d25', 1.8)
      for (const x of [46, 62, 78, 94]) rect(x, 206, 7, 24, '#7b5638')
      for (const x of [116, 132, 172, 188]) rect(x, 206, 8, 26, '#7b5638')
      for (const x of [132, 144, 156, 168]) rect(x, 163, 5, 14, '#6b4a32')
      rect(146, 214, 18, 52, '#5f412c')
      // Park trees close in from both sides over a pale path.
      rect(0, 262, w, 60, '#6c7c43')
      foliage(0, 232, w, 48, ['#3f5733', '#5b7440', '#2f432c', '#83924f', '#6d8145'], 170, 11)
      foliage(-8, 138, 44, 130, ['#34492f', '#4d6739', '#26382a', '#647c43'], 120, 12)
      foliage(192, 150, 46, 120, ['#47602f', '#768544', '#2f4229', '#8d9550'], 110, 12)
      poly([[92, h], [130, 272], [152, 272], [206, h]], '#c9b994')
      foliage(0, 292, w, 34, ['#93a05c', '#5f7440', '#c2b27e'], 60, 8)
      yield* brushed('cathedral')
    }, [224, 320])
    cell('nasturtiums', '#262a50', function* (w, h) {
      cloud(w, h, ['#31386a', '#1b1d3b', '#3d4478', '#242a4e', '#50578c'], 90, 24)
      // White cloth in folds, a dish of tomatoes and a pear.
      for (let i = 0; i < 46; i++) dot(20 + rand() * 224, 132 + rand() * 44, 15, pick(['#d9dee6', '#aab5c8', '#f3f2ec', '#8793ae', '#c3cbd8']), 5, 0.6 * sin(i * 2.1))
      for (const [x, y, r, c] of [[50, 118, 13, '#a83c25'], [76, 108, 13, '#c2532c'], [64, 126, 12, '#8d2b20']]) {
        dot(x, y, r, c)
        dot(x - 3, y - 4, r * 0.45, '#ea8a58')
      }
      dot(98, 146, 30, '#8f2f2c', 9)
      for (let i = 0; i < 8; i++) dot(78 + i * 6, 139 + 3 * sin(i * 2), 6.5, i % 2 ? '#c84433' : '#a02b26')
      dot(196, 138, 22, '#e5ac31', 7, 0.15)
      // Glass jar with stems, round leaves and orange blooms.
      rect(133, 88, 26, 56, '#8fa5a4')
      for (let i = 0; i < 7; i++) line('M' + (137 + i * 3) + ' 138 q' + (i - 3) * 2 + ' -34 ' + (i - 3) * 7 + ' -58', i % 2 ? '#4d7434' : '#7c9a4b', 2)
      rect(136, 90, 4, 50, '#e6efea')
      for (let i = 0; i < 38; i++) {
        const x = 70 + rand() * 142, y = 24 + rand() * 72
        dot(x, y, 9 + rand() * 5, pick(['#54803a', '#7ea245', '#3b6331', '#98b256']), 8 + rand() * 4)
        dot(x, y, 2.4, '#c9d58c')
      }
      for (let i = 0; i < 19; i++) {
        const x = 46 + rand() * 186, y = 14 + rand() * 88, c = pick(['#e27a1f', '#f0a02d', '#d2531f', '#ee8c25'])
        for (let k = 0; k < 5; k++) dot(x + 6 * cos(k * 1.257 + i), y + 6 * sin(k * 1.257 + i), 6, c, 4.4, k * 1.257 + i)
        dot(x, y, 2.8, '#7a2514')
      }
      for (let i = 0; i < 11; i++) leaf(202 + 19 * cos(i * 0.571), 30 + 19 * sin(i * 0.571), 14, i * 0.571, i % 2 ? '#b6d2e8' : '#8cb2d6')
      dot(202, 30, 5, '#dfe7c0')
      yield* brushed('nasturtiums', [[10, 4.6], [5.5, 2.8], [3.4, 1.8]])
    }, [256, 176])
    // Loose watercolour: wet pools of grey, green and blue inside an oval.
    cell('wash', '#fbf8f0', w => {
      const pool = (x, y, r, c, edge) => {
        const points = Array.from({ length: 12 }, (_, i) => [x + r * (0.7 + 0.5 * rand()) * cos(i * tau / 12), y + r * (0.55 + 0.5 * rand()) * sin(i * tau / 12)])
        const path = new Path2D()
        points.forEach(([a, b], i) => {
          const [u, v] = points[(i + 1) % 12]
          if (i) path.quadraticCurveTo(a, b, (a + u) / 2, (b + v) / 2)
          else path.moveTo((a + u) / 2, (b + v) / 2)
        })
        path.closePath()
        g.fillStyle = c
        g.fill(path)
        if (edge) { g.strokeStyle = edge; g.lineWidth = 0.8; g.stroke(path) }
      }
      for (let i = 0; i < 84; i++) {
        const a = i * 2.4, q = Math.sqrt(rand()), hollow = i % 5 ? 1 : 0.4
        pool(w / 2 + 44 * q * hollow * cos(a), 108 + 86 * q * sin(a), 8 + 15 * rand(), pick(['#6d82993a', '#7f9a7640', '#4b597640', '#a4b48a3c', '#c3b59f34', '#5d6b5a3c', '#8d9ab036']), i % 3 ? '' : '#4b597630')
      }
      // Dark wet leaves pull out of the pools, with a few lost pencil lines.
      for (let i = 0; i < 46; i++) {
        const f = i % 2 ? 1 : -1, y = 26 + i * 3.6, x = w / 2 + f * (16 + 30 * sin(i * 0.9) ** 2), a = (f > 0 ? -0.9 : -2.2) + 1.5 * (rand() - 0.5)
        leaf(x, y, 7 + rand() * 11, a, pick(['#3d4a6270', '#4d674e78', '#5b6a8060', '#7d9468a0', '#2f3a4a66']))
        if (i % 4 === 0) leaf(x + 5 * f, y + 7, 5 + rand() * 6, a + 0.6, '#2c364488')
      }
      line('M80 64 q-9 16 -3 27 q4 6 10 1 M66 84 q6 -5 11 -1 M91 80 q6 -4 10 0', '#4e566b70', 1.8)
    }, [160, 224])
    cell('thistle', '#8f9390', function* (w, h) {
      cloud(w, h, ['#a6aaa2', '#7c827f', '#93926f', '#6d7478'], 70, 20)
      dab(0, 170, w, 54, ['#d6cda9', '#bdb28a', '#8d8661'], 70, 13)
      dot(66, 160, 24, '#a5673a', 30)
      dot(58, 152, 9, '#c98e58', 15)
      dot(66, 130, 15, '#7e4826', 5)
      for (let i = 0; i < 80; i++) dot(20 + rand() * 112, 28 + rand() * 92, 6, pick(['#e4c437', '#f0dd6a', '#4b6b3a', '#3e57a0', '#5b7f45', '#7387c0']), 3, rand() * 3)
      for (const [x, y] of [[22, 34], [52, 20], [98, 24], [132, 44], [138, 96]]) { dot(x, y, 9, '#6b2a4d'); dot(x, y + 6, 6, '#51663c') }
      dot(112, 190, 34, '#e6e2d0', 10)
      dab(94, 172, 34, 14, ['#c0672c', '#5f2f20', '#e0a23f'], 16, 7)
      yield* brushed('thistle', [[8, 3.6], [4.5, 2.2]])
    })
    cell('pines', '#a8b9bd', function* (w, h) {
      cloud(w, 60, ['#c6cfca', '#96a9b2', '#dbdad0'], 40, 16)
      for (let i = 0; i < 26; i++) { const x = i * 7.2, t = 26 + rand() * 30; poly([[x - 9, 100], [x, t], [x + 9, 100]], pick(['#2f4a30', '#3f6038', '#27402b'])) }
      dab(0, 88, w, 42, ['#6f8a3f', '#8ea552', '#4c6b34', '#a9b466'], 110, 9)
      yield* brushed('pines', [[7, 3], [4, 2]])
    })
    cell('lane', '#8b9a5b', function* (w, h) {
      dab(0, 0, w, h, ['#9aa85c', '#6c7f3e', '#c1b768', '#546b38', '#b28f45'], 210, 12)
      poly([[62, h], [84, 62], [94, 62], [136, h]], '#c9b88c')
      for (const [x, t] of [[24, 9], [50, 6], [122, 6], [148, 9]]) { rect(x, 0, t, 104, '#e8e4d3'); for (let i = 0; i < 9; i++) rect(x, rand() * 100, t * 0.6, 3, '#3b392f') }
      yield* brushed('lane', [[6, 2.6], [3.6, 1.7]])
    })
    cell('berries', '#2c3038', function* (w, h) {
      dab(0, 0, w, h, ['#3d4a3a', '#252a33', '#51603f'], 70, 12)
      for (let i = 0; i < 9; i++) leaf(16 + rand() * 80, 18 + rand() * 100, 16, rand() * 6, pick(['#6f8f43', '#94a856', '#4d6b35']), '#33442a')
      for (let i = 0; i < 28; i++) { const x = 34 + rand() * 46, y = 44 + rand() * 74; dot(x, y, 4.4, '#c2212f'); dot(x - 1.2, y - 1.4, 1.3, '#ff9a92') }
      yield* brushed('berries', [[4, 2]])
    })
    // A child's paper face with ginger hair and a green bow.
    cell('poppet', '#e8ddc0', () => {
      rect(6, 2, 84, 116, '#2f7a4a')
      g.strokeStyle = '#ecc93d'
      g.lineWidth = 5
      g.strokeRect(8.5, 4.5, 79, 111)
      dot(48, 68, 26, '#f7e9da', 34)
      for (const s of [-1, 1]) { dot(48 + 26 * s, 66, 5, '#f7e9da', 8); dot(48 + 10 * s, 62, 4, '#4a7aa5', 3) }
      dot(48, 34, 33, '#e5642a', 17)
      dot(48, 78, 3, '#e8a99a')
      dot(48, 89, 8, '#c93c38', 3)
      poly([[30, 118], [66, 118], [54, 138], [70, 178], [26, 178], [42, 138]], '#177a55')
      for (let i = 0; i < 12; i++) dot(34 + rand() * 28, 144 + rand() * 30, 2.6, pick(['#ecc93d', '#e5642a', '#f0f0e6']))
    })
    cell('dial', '#0000', (w) => {
      const c = w / 2
      dot(c, c, 78, '#d8d2c2')
      dot(c, c, 75, '#fbf9f1')
      g.fillStyle = '#25211e'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.font = 'bold 19px Georgia'
      for (let i = 1; i <= 12; i++) g.fillText(i, c + 57 * sin(i * tau / 12), c - 57 * cos(i * tau / 12) + 1)
      for (let i = 0; i < 60; i++) {
        const a = i * tau / 60, r = i % 5 ? 70 : 67
        line('M' + (c + r * sin(a)) + ' ' + (c - r * cos(a)) + ' L' + (c + 73 * sin(a)) + ' ' + (c - 73 * cos(a)), '#25211e', i % 5 ? 0.8 : 2)
      }
      // Ten to one.
      for (const [a, r, t] of [[tau * (12.8 / 12), 34, 5], [tau * (50 / 60), 53, 3.4]]) line('M' + c + ' ' + c + ' L' + (c + r * sin(a)) + ' ' + (c - r * cos(a)), '#25211e', t)
      dot(c, c, 4.5, '#25211e')
    })
    return paint()
  })
}

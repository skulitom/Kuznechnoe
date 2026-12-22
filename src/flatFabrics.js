// Drapes, rugs, covers, tiles and pictures for the flat, after its own rooms.
// Everything is drawn here, in one atlas, on the first visit. No photographs.
const sizes = {
  suns: [512, 640], persian: [512, 512], brocade: [320, 480], tulips: [320, 480],
  damask: [320, 480], greek: [512, 480], coverlet: [640, 448], throw: [256, 384], walnut: [256, 384],
  leaves: [512, 352], cathedral: [224, 320], arch: [160, 288], hex: [256, 256], patches: [256, 256],
  autumn: [320, 256], sprigs: [256, 256], tabby: [256, 256], pups: [256, 256], wash: [160, 224],
  thistle: [160, 224], coral: [128, 224], greens: [192, 192], aqua: [128, 192], poppet: [96, 192],
  roses: [96, 192], swans: [256, 192], nasturtiums: [256, 176], feathers: [256, 160], dial: [160, 160],
  berries: [112, 144], pines: [176, 128], lane: [176, 128], gingham: [128, 128], quilting: [128, 128],
  motif: [32, 64], bough: [256, 160],
}
const side = 2048
// Fill shelves from the tallest cell down.
function pack() {
  const cells = {}, shelves = []
  let next = 0
  for (const [key, [w, h]] of Object.entries(sizes).sort((a, b) => b[1][1] - a[1][1])) {
    let row = shelves.find(r => r.x + w <= side)
    if (!row) {
      shelves.push(row = { x: 0, y: next })
      next += h
    }
    cells[key] = [row.x, row.y, w, h]
    row.x += w
  }
  return cells
}
export const cells = pack()
export const weaves = Object.fromEntries(Object.entries(cells).map(([key, [x, y, w, h]]) =>
  [key, [(x + 3) / side, (y + 3) / side, (w - 6) / side, (h - 6) / side]]))

const { sin, cos, PI, floor } = Math
const tau = PI * 2

export function fabrics(surface) {
  return surface(side, side, g => {
    let seed = 2016
    const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
    const pick = list => list[floor(rand() * list.length)]
    const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h) }
    const dot = (x, y, r, c, ry = r, angle = 0) => {
      g.fillStyle = c
      g.beginPath()
      g.ellipse(x, y, r, ry, angle, 0, tau)
      g.fill()
    }
    const line = (path, c, width) => {
      g.strokeStyle = c
      g.lineWidth = width
      g.stroke(new Path2D(path))
    }
    const poly = (points, c, edge, width = 1) => {
      g.beginPath()
      points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
      g.closePath()
      if (c) { g.fillStyle = c; g.fill() }
      if (edge) { g.strokeStyle = edge; g.lineWidth = width; g.stroke() }
    }
    const at = (x, y, angle, scale, draw) => {
      g.save()
      g.translate(x, y)
      g.rotate(angle)
      g.scale(scale, scale)
      draw()
      g.restore()
    }
    const flower = (x, y, r, n, c, heart, turn = 0) => {
      for (let i = 0; i < n; i++) {
        const a = turn + i * tau / n
        dot(x + cos(a) * r * 0.56, y + sin(a) * r * 0.56, r * 0.48, c, r * 1.25 / n + 1, a)
      }
      dot(x, y, r * 0.25, heart)
    }
    const leaf = (x, y, r, angle, c, vein) => at(x, y, angle, r, () => {
      g.fillStyle = c
      g.beginPath()
      g.moveTo(-1, 0)
      g.quadraticCurveTo(-0.1, -0.72, 1, 0)
      g.quadraticCurveTo(-0.1, 0.72, -1, 0)
      g.fill()
      if (vein) line('M-1 0 L.8 0 M-.3 0 L.2 -.3 M-.3 0 L.2 .3', vein, 0.07)
    })
    // Paint strokes for the canvases on the walls.
    const dab = (x, y, w, h, list, n, size = 7) => {
      for (let i = 0; i < n; i++) dot(x + rand() * w, y + rand() * h, size * (0.5 + rand()), pick(list), size * (0.2 + 0.4 * rand()), rand() * 3)
    }
    // Cloth folds and wood both take a fine directional thread.
    const thread = (w, h, across, strength) => {
      for (let i = 0; i < (across ? h : w); i += 2)
        rect(across ? 0 : i, across ? i : 0, across ? w : 1, across ? 1 : h, i % 4 ? 'rgba(0,0,0,' + strength + ')' : 'rgba(255,255,255,' + strength + ')')
    }
    const cell = (key, base, draw) => {
      const [x, y, w, h] = cells[key]
      g.save()
      g.beginPath()
      g.rect(x, y, w, h)
      g.clip()
      g.translate(x, y)
      rect(0, 0, w, h, base)
      draw(w, h)
      g.restore()
    }

    // Yellow kitchen curtains with squares, discs and little triangles.
    cell('suns', '#f3e3a0', (w, h) => {
      for (let i = 0; i < 4; i++)
        for (let j = -1; j < 4; j++) {
          const x = i * 128, y = j * 213 + (i % 2) * 96
          rect(x, y + 34, 128, 13, '#dfc765')
          rect(x + 96, y, 11, 213, '#e6d27c')
          line('M' + (x + 52) + ' ' + y + ' v213 M' + x + ' ' + (y + 88) + ' q50 -8 84 -56 t44 -22 M' + (x + 12) + ' ' + (y + 105) +
            ' q30 64 92 96 M' + x + ' ' + (y + 168) + ' q56 -16 128 5', '#52402a', 1.7)
          rect(x + 34, y + 12, 36, 44, '#a4521f')
          rect(x + 70, y + 38, 16, 20, '#49301f')
          rect(x + 6, y + 112, 33, 42, '#ec9d2e')
          rect(x + 84, y + 96, 26, 13, '#49301f')
          rect(x + 108, y + 132, 14, 15, '#ec9d2e')
          for (let k = 0; k < 3; k++) {
            poly([[x + 6 + k * 16, y + 194], [x + 13 + k * 16, y + 178], [x + 20 + k * 16, y + 194]], '#a4521f', '#52402a')
            dot(x + 72 + k * 18, y + 186, 7, '#52402a', 9)
            dot(x + 72 + k * 18, y + 186, 5.6, '#efa638', 7.5)
          }
        }
      thread(w, h, false, 0.025)
    })

    // Rust velvet in the study, brown tulips in Nyusha's room and a pale
    // gold brocade by the cat tree. They share a loose climbing repeat.
    const climbing = (key, base, inks, n, draw) => cell(key, base, (w, h) => {
      for (let i = 0; i < n; i++)
        for (let j = -1; j < n * 1.6; j++) {
          const step = w / n, x = (i + 0.5) * step, y = (j + (i % 2) * 0.5) * step * 1.02
          draw(x, y, step, inks, i + j)
        }
      thread(w, h, false, 0.04)
    })
    climbing('brocade', '#8d3f26', ['#c98262', '#b7694a'], 4, (x, y, s, [ink, soft], k) => {
      flower(x, y, s * 0.34, 6, ink, '#8d3f26', k)
      flower(x, y, s * 0.17, 5, '#8d3f2699', ink, k)
      for (let i = 0; i < 7; i++) leaf(x + s * 0.42 * cos(i * 0.9 + k), y + s * 0.44 * sin(i * 0.9 + k), s * 0.15, i * 0.9 + k + 0.9, soft)
      line('M' + (x - s * 0.5) + ' ' + (y + s * 0.5) + ' q' + s * 0.3 + ' ' + -s * 0.1 + ' ' + s * 0.5 + ' ' + -s * 0.42, soft, 2.5)
    })
    climbing('tulips', '#93796b', ['#4c3340', '#5d4348'], 4, (x, y, s, [ink, soft], k) => {
      line('M' + x + ' ' + y + ' q' + (k % 2 ? 26 : -26) + ' ' + s * 0.5 + ' 3 ' + s, soft, 2.6)
      at(x, y, (k % 3 - 1) * 0.4, s * 0.3, () => {
        g.fillStyle = ink
        g.beginPath()
        g.moveTo(0, 0.7)
        g.bezierCurveTo(-1.1, 0.5, -0.8, -0.5, -0.62, -0.9)
        g.quadraticCurveTo(-0.3, -0.5, 0, -1)
        g.quadraticCurveTo(0.3, -0.5, 0.62, -0.9)
        g.bezierCurveTo(0.8, -0.5, 1.1, 0.5, 0, 0.7)
        g.fill()
        line('M0 .6 Q-.3 0 0 -.9 M0 .6 Q.4 .1 .3 -.6', '#93796b', 0.07)
      })
      leaf(x + s * 0.3, y + s * 0.47, s * 0.27, -0.9, soft)
      leaf(x - s * 0.22, y + s * 0.62, s * 0.24, -2.3, ink)
    })
    climbing('damask', '#d9cba4', ['#9b7a40', '#b89a60'], 4, (x, y, s, [ink, soft], k) => {
      for (let i = 0; i < 3; i++) dot(x, y, s * (0.24 - i * 0.07), i % 2 ? '#d9cba4' : ink)
      flower(x, y, s * 0.31, 9, soft, ink, k)
      flower(x, y, s * 0.17, 6, '#e7dcbd', ink, k)
      line('M' + (x + s * 0.2) + ' ' + (y + s * 0.2) + ' q' + s * 0.36 + ' 6 ' + s * 0.3 + ' ' + s * 0.5, ink, 2)
      for (let i = 0; i < 6; i++) leaf(x + s * (0.24 + i * 0.05), y + s * (0.24 + i * 0.1), s * 0.09, i % 2 ? 0.2 : 2, soft)
    })
    // Net curtain with a Greek key woven into two bands.
    {
      const [x, y, w, h] = cells.greek
      g.clearRect(x, y, w, h)
      g.save()
      g.translate(x, y)
      for (let i = 0; i < w; i++) rect(i, 0, 1, h, 'rgba(255,252,246,' + (0.3 + 0.1 * sin(i * 0.24)) + ')')
      for (const top of [26, h - 98]) {
        rect(0, top, w, 5, '#cf9a72b0')
        rect(0, top + 47, w, 5, '#cf9a72b0')
        for (let i = 0; i < w; i += 44)
          line('M' + (i + 3) + ' ' + (top + 40) + ' v-28 h32 v20 h-17 v-9 h7', '#c78d63d0', 5)
      }
      g.restore()
    }

    cell('walnut', '#5e3a27', (w, h) => {
      for (let i = 0; i < 420; i++) {
        const x = rand() * w, y = rand() * h * 1.3 - 60
        line('M' + x + ' ' + y + ' q' + (rand() * 9 - 4) + ' 40 0 ' + (60 + rand() * 150), rand() < 0.6 ? '#2f190f4a' : '#a36d4633', 0.8 + rand())
      }
      for (let i = 0; i < 9; i++) line('M' + (w / 2 - 66 + i * 7) + ' ' + h + ' Q' + (w / 2 - 20 + i) + ' ' + (h * (0.1 + i * 0.05)) + ' ' + (w / 2 + 66 - i * 7) + ' ' + h, '#2f190f20', 1.6)
    })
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

    // Fawn and brown carpet of scrolls and small bouquets.
    cell('persian', '#c0a273', (w, h) => {
      const frame = (t, c) => { g.strokeStyle = c[0]; g.lineWidth = c[1]; g.strokeRect(t, t, w - 2 * t, h - 2 * t) }
      const scroll = (x, y, s, turn) => at(x, y, turn, s, () => {
        line('M-1 .3 C-.7 -.7 .3 -.8 .5 -.1 C.6 .4 0 .5 0 .1 M.5 -.1 C.8 .5 1.1 .3 1.2 -.2', '#5b371f', 0.13)
        for (const [a, b, r] of [[-0.8, 0.1, 0.4], [-0.3, -0.55, 0], [0.45, -0.45, 1], [1.1, 0.1, 2]]) leaf(a, b, 0.25, r, '#7c4f2c')
      })
      for (let i = 0; i < 7; i++)
        for (let j = 0; j < 7; j++) {
          const x = 76 + i * 60, y = 76 + j * 60
          if ((i + j) % 2) scroll(x, y, 26, (i * 3 + j) * PI / 4)
          else {
            for (let k = 0; k < 5; k++) leaf(x + 17 * cos(k * 1.26), y + 17 * sin(k * 1.26), 9, k * 1.26, '#6b4526')
            flower(x, y, 15, 6, (i * j) % 3 ? '#e6d3a6' : '#8f4a2c', '#5b371f')
          }
        }
      rect(0, 0, w, 46, '#6d4427')
      rect(0, h - 46, w, 46, '#6d4427')
      rect(0, 0, 46, h, '#6d4427')
      rect(w - 46, 0, 46, h, '#6d4427')
      for (let i = 0; i < 15; i++)
        for (const [x, y] of [[23 + i * 33.3, 23], [23 + i * 33.3, h - 23], [23, 23 + i * 33.3], [w - 23, 23 + i * 33.3]]) {
          flower(x, y, 13, 5, i % 2 ? '#d6b983' : '#ac7744', '#3f2414')
          leaf(x + 13, y + 8, 7, 0.8, '#d6b983')
        }
      for (const [t, c] of [[3, ['#3f2414', 6]], [8, ['#d6b983', 2]], [42, ['#d6b983', 3]], [47, ['#3f2414', 4]]]) frame(t, c)
      thread(w, h, true, 0.03)
    })
    cell('leaves', '#8c6c44', (w, h) => {
      for (let i = 0; i < 90; i++) rect(0, i * 4, w, 1, i % 3 ? '#5a3f2333' : '#d4b27a44')
      for (let i = 0; i < 260; i++) rect(rand() * w, rand() * h, 1.5, 8 + rand() * 20, '#d4b27a55')
      for (let i = 0; i < 9; i++) {
        const x = 30 + i * 57, y = h * 0.55 + sin(i * 1.9) * 68
        line('M' + (x - 34) + ' ' + (y + 30) + ' q30 -44 72 -26', '#2c1c12', 5)
        for (let k = 0; k < 7; k++) {
          const a = k * 0.9 + i
          leaf(x + 25 * cos(a), y + 25 * sin(a), 25, a, '#2c1c12')
          leaf(x + 25 * cos(a), y + 25 * sin(a), 19, a, k % 3 ? '#a9824f' : '#5f4427', '#2c1c12')
        }
        dot(x, y, 8, '#2c1c12')
      }
      for (const t of [4, 14]) { g.strokeStyle = '#4c331d'; g.lineWidth = 5; g.strokeRect(t, t, w - 2 * t, h - 2 * t) }
    })
    // Rust bedspread with a black border, cream scrolls and white blossom.
    cell('coverlet', '#8c3d1f', (w, h) => {
      const swirl = (x, y, s, turn, c) => at(x, y, turn, s, () => {
        g.fillStyle = c
        g.beginPath()
        g.moveTo(-1, 0.3)
        g.bezierCurveTo(-0.8, -0.9, 0.6, -0.9, 0.9, -0.1)
        g.bezierCurveTo(1, 0.5, 0.2, 0.6, 0.2, 0.1)
        g.bezierCurveTo(0.4, 0.3, 0.7, 0.1, 0.5, -0.2)
        g.bezierCurveTo(0.1, -0.6, -0.5, -0.3, -1, 0.3)
        g.fill()
      })
      for (let i = 0; i < 190; i++) {
        const x = 80 + rand() * (w - 160), y = 70 + rand() * (h - 140)
        if (i % 3) flower(x, y, 6, 5, pick(['#f1e2c6', '#e6b787', '#2c1a21']), '#8c3d1f', i)
        else leaf(x, y, 9, rand() * 6, pick(['#e6b787', '#2c1a21', '#f1e2c6']))
      }
      // A lobed black border closes in at the corners.
      g.fillStyle = '#23151a'
      g.beginPath()
      g.rect(0, 0, w, h)
      const n = 80
      for (let i = 0; i <= n; i++) {
        const a = -i * tau / n
        const c = cos(a), s = sin(a), k = 1 / Math.pow(Math.abs(c) ** 5 + Math.abs(s) ** 5, 0.2)
        const r = k * (0.79 + 0.045 * cos(a * 12))
        const x = w / 2 + c * r * w / 2, y = h / 2 + s * r * h / 2
        if (i) g.lineTo(x, y)
        else g.moveTo(x, y)
      }
      g.fill('evenodd')
      for (let i = 0; i < 28; i++) {
        const a = i * tau / 28, c = cos(a), s = sin(a), k = 1 / Math.pow(Math.abs(c) ** 5 + Math.abs(s) ** 5, 0.2)
        const point = q => [w / 2 + c * k * q * w / 2, h / 2 + s * k * q * h / 2]
        swirl(...point(0.8), 27, a + (i % 2 ? 1.2 : -1.5), i % 2 ? '#f3e9da' : '#dca473')
        flower(...point(0.9), i % 2 ? 17 : 13, 7, i % 3 ? '#f3e9da' : '#c78050', '#8c3d1f', i)
        leaf(...point(0.95), 11, a, '#a98a5c')
        if (i % 2) flower(...point(0.71), 10, 5, '#e6b787', '#f3e9da', i)
      }
      for (const [r, c] of [[78, '#23151a'], [70, '#f3e9da'], [59, '#8c3d1f']]) flower(w / 2, h / 2, r, 8, c, c)
      for (let i = 0; i < 8; i++) swirl(w / 2 + 70 * cos(i * PI / 4), h / 2 + 62 * sin(i * PI / 4), 24, i * PI / 4 + 1, i % 2 ? '#f3e9da' : '#e6b787')
      flower(w / 2, h / 2, 34, 9, '#f3e9da', '#23151a')
      for (const [t, c, l] of [[3, '#6d2d16', 8], [15, '#d8a673', 9], [22, '#6d2d16', 3]]) { g.strokeStyle = c; g.lineWidth = l; g.strokeRect(t, t, w - 2 * t, h - 2 * t) }
      for (let x = 12; x < w; x += 14) for (const y of [12, h - 18]) rect(x, y, 7, 6, '#6d2d16')
      for (let y = 12; y < h; y += 14) for (const x of [12, w - 18]) rect(x, y, 6, 7, '#6d2d16')
    })
    cell('throw', '#d9c3a0', (w, h) => {
      for (let j = 0; j < 9; j++)
        for (let i = 0; i < 5; i++) {
          const x = i * 58 + (j % 2) * 29, y = j * 47 + 10
          if ((i + j) % 3 === 1) {
            at(x, y, i, 1, () => {
              for (const s of [-1, 1]) line('M0 ' + s * 4 + ' q' + s * 12 + ' ' + s * 2 + ' ' + s * 15 + ' ' + s * 15 + ' M0 0 q' + s * 14 + ' -8 ' + s * 18 + ' 2', '#2b1c1c', 4)
              dot(0, 0, 4, '#6e3422')
            })
          } else {
            flower(x, y, 20, 9, '#3b2320', '#6e3422')
            flower(x, y, 14, 9, '#74402b', '#d9c3a0')
            dot(x, y, 5, '#e9d8b8')
            dot(x, y, 2.4, '#3b2320')
          }
          leaf(x + 27, y + 22, 7, 0.8, '#74402b')
        }
      thread(w, h, true, 0.04)
    })
    cell('hex', '#2b2623', (w, h) => {
      const r = 10.7, sx = r * 1.732
      for (let j = -1; j < h / (r * 1.5) + 1; j++)
        for (let i = -1; i < w / sx + 1; i++) {
          const x = (i + (j % 2) * 0.5) * sx, y = j * r * 1.5
          const ring = q => Array.from({ length: 6 }, (_, k) => [x + q * sin(k * PI / 3), y + q * cos(k * PI / 3)])
          poly(ring(r * 0.86), '#7d7163')
          poly(ring(r * 0.62), '#3a322d')
          poly(ring(r * 0.28), '#5a4f45')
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
    cell('autumn', '#e4bb8b', (w, h) => {
      for (let i = 0; i < 150; i++) {
        const x = rand() * w, y = rand() * h, a = rand() * 6
        leaf(x, y, 10 + rand() * 9, a, pick(['#a4552d', '#7b6a34', '#c98444', '#6a3a25', '#f0d4a8']), '#6a3a2566')
        if (i % 9 === 0) flower(x, y, 15, 6, '#f1dcb9', '#a4552d')
      }
    })
    cell('sprigs', '#c9b296', (w, h) => {
      for (let j = 0; j < 9; j++)
        for (let i = 0; i < 7; i++) {
          const x = i * 38 + (j % 2) * 19 + 8, y = j * 29 + 12
          line('M' + (x - 9) + ' ' + (y + 5) + ' q8 -12 18 -5', '#8b6a50', 1.4)
          for (const s of [-1, 1]) leaf(x + 6 * s, y + 3 * s, 5, 0.6 * s, '#93714f')
          flower(x, y - 2, 5.4, 5, i % 2 ? '#7b4c3d' : '#e5d3bb', '#a5806a')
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
    // Coral towel over the glass of the kitchen door.
    cell('coral', '#dc5440', (w, h) => {
      for (const x of [22, 64, 100]) rect(x, 0, 11, h, '#a833283c')
      for (const y of [h - 34, h - 27, h - 20]) rect(0, y, w, 2.4, '#a83328')
      flower(66, h - 62, 15, 7, '#f0b52e', '#c57a1c')
      flower(66, h - 62, 8, 5, '#f8d45c', '#c57a1c')
      for (const s of [-1, 1]) leaf(66 + s * 13, h - 44, 8, s * 0.6, '#5d5a2c')
      thread(w, h, true, 0.03)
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
      g.strokeStyle = '#b78a72'
      g.lineWidth = 1.4
      for (const [x, y, a, b] of [[8, 14, 16, 34], [5, 26, 12, 14], [15, 38, 12, 14]]) { rect(x, y, a, b, '#dbc3a2'); g.strokeRect(x, y, a, b) }
      flower(17, 24, 6, 5, '#c98d7f', '#8d5b4b')
    })

    // One fir bough with its tip to the right, cut out around the needles.
    cell('bough', '#0000', (w, h) => {
      const greens = ['#1d4a2c', '#2a6239', '#163a24', '#3b7a48', '#4c8b55']
      const twig = (x, y, X, Y, spread) => {
        const n = Math.ceil(Math.hypot(X - x, Y - y) / 2.2), a = Math.atan2(Y - y, X - x)
        line('M' + x + ' ' + y + ' L' + X + ' ' + Y, '#4a3a22', 3.4)
        for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
          const t = i / n, q = spread * (1.1 - 0.55 * t) * (0.8 + 0.4 * rand()), b = a + s * (0.62 + 0.3 * rand())
          const u = x + (X - x) * t, v = y + (Y - y) * t
          line('M' + u + ' ' + v + ' L' + (u + q * cos(b)) + ' ' + (v + q * sin(b)), pick(greens), 2.6)
        }
        for (let i = 0; i < 7; i++) line('M' + X + ' ' + Y + ' l' + spread * 0.62 * cos(a + (i - 3) * 0.2) + ' ' + spread * 0.62 * sin(a + (i - 3) * 0.2), pick(greens), 2.6)
      }
      for (const [t, s, q] of [[0.12, 1, 74], [0.2, -1, 78], [0.36, 1, 70], [0.44, -1, 68], [0.6, 1, 48], [0.67, -1, 44]])
        twig(w * t, h / 2, w * t + q * 0.86, h / 2 + s * q * 0.74, 15)
      twig(4, h / 2, w - 20, h / 2, 17)
    })

    // The pictures.
    cell('cathedral', '#9aa0ac', (w, h) => {
      dab(0, 0, w, 200, ['#b9bcc6', '#858b9b', '#cfcbca', '#a3a2b2', '#d8d2cc'], 260, 15)
      const body = (x, y, a, b, c, dark) => { rect(x, y, a, b, c); rect(x + a * 0.66, y, a * 0.34, b, dark) }
      body(44, 176, 60, 82, '#d3a468', '#a97544')
      body(58, 146, 34, 34, '#dcb273', '#a97544')
      dot(75, 146, 18, '#7d8b98', 15)
      body(66, 112, 18, 24, '#d8a23f', '#a5701f')
      poly([[69, 112], [75, 12], [81, 112]], '#d9a02f', '#8b5d1b', 1)
      dot(75, 12, 3, '#c98f28')
      body(112, 178, 84, 88, '#dcb27b', '#b5814f')
      rect(106, 170, 96, 9, '#ecc995')
      dot(154, 170, 40, '#4a4f5a', 34)
      dot(142, 160, 13, '#6f7683', 20, 0.3)
      rect(108, 170, 92, 8, '#e2bd86')
      body(146, 112, 16, 26, '#d0b184', '#8c6b46')
      dot(154, 110, 9, '#4a4f5a', 11)
      dot(154, 96, 4, '#d9a02f', 5)
      line('M154 92 V72 M148 79 H160', '#a5701f', 2)
      for (const [x, y] of [[54, 196], [54, 224], [126, 204], [176, 204]]) rect(x, y, 8, 20, '#6e4a30')
      dot(154, 240, 13, '#6e4a30', 24)
      dab(0, 226, w, 60, ['#3d5232', '#55703d', '#2c3d2b', '#7f8c4c'], 230, 11)
      dab(0, 130, 40, 120, ['#33492f', '#4c6638', '#25362a'], 80, 11)
      dab(190, 150, 40, 120, ['#47602f', '#758243', '#2f4229'], 80, 11)
      dab(0, 282, w, 40, ['#a99a7c', '#c4b391', '#6e7a45', '#8a7d62'], 90, 11)
    })
    cell('nasturtiums', '#23264a', (w, h) => {
      dab(0, 0, w, h, ['#2f3563', '#1a1c38', '#3a3f70', '#232648'], 170, 17)
      dab(24, 128, 220, 46, ['#cdd3dc', '#9aa6bb', '#f0efe8', '#8492ad'], 130, 13)
      rect(134, 88, 24, 52, '#aab7b2')
      rect(137, 90, 6, 48, '#e4ece6')
      for (let i = 0; i < 46; i++) dot(64 + rand() * 150, 18 + rand() * 74, 8 + rand() * 6, pick(['#5d8a3a', '#86a944', '#3f6832']), 7 + rand() * 5)
      for (let i = 0; i < 17; i++) flower(48 + rand() * 180, 16 + rand() * 86, 9 + rand() * 4, 5, pick(['#e87b1f', '#f3a02c', '#d9541d']), '#7d2413', i)
      for (let i = 0; i < 9; i++) leaf(196 + 21 * cos(i * 0.7), 32 + 21 * sin(i * 0.7), 14, i * 0.7, '#a9cbe6')
      for (const [x, y, r, c] of [[52, 112, 13, '#b8442a'], [76, 106, 13, '#c8562c'], [90, 130, 17, '#7a2620']]) dot(x, y, r, c)
      dab(74, 122, 34, 16, ['#d2553a', '#8f2c25'], 20, 6)
      dot(196, 132, 22, '#eab02c', 7, 0.15)
    })
    cell('wash', '#fbf8f0', (w) => {
      for (let i = 0; i < 60; i++) {
        const y = 22 + rand() * 172, half = 46 * Math.sqrt(1 - ((y - 104) / 98) ** 2)
        dot(w / 2 + (rand() * 2 - 1) * half, y, 9 + rand() * 13, pick(['#5f77973c', '#7d9a7440', '#3f526f38', '#a9b98f46', '#b7a99236']), 5 + rand() * 13, rand() * 3)
      }
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) leaf(w / 2 + s * (20 + rand() * 22), 40 + i * 25, 17, s * (0.5 + rand()), '#4a5f8050')
      line('M80 66 q-9 16 -3 26 q4 5 9 1', '#59657d66', 2.4)
    })
    cell('thistle', '#8f9390', (w, h) => {
      dab(0, 0, w, h, ['#a6aaa2', '#7c827f', '#93926f', '#6d7478'], 120, 15)
      dab(0, 170, w, 54, ['#d6cda9', '#bdb28a', '#8d8661'], 70, 13)
      dot(66, 160, 24, '#a5673a', 30)
      dot(58, 152, 9, '#c98e58', 15)
      dot(66, 130, 15, '#7e4826', 5)
      for (let i = 0; i < 80; i++) dot(20 + rand() * 112, 28 + rand() * 92, 6, pick(['#e4c437', '#f0dd6a', '#4b6b3a', '#3e57a0', '#5b7f45', '#7387c0']), 3, rand() * 3)
      for (const [x, y] of [[22, 34], [52, 20], [98, 24], [132, 44], [138, 96]]) { dot(x, y, 9, '#6b2a4d'); dot(x, y + 6, 6, '#51663c') }
      dot(112, 190, 34, '#e6e2d0', 10)
      dab(94, 172, 34, 14, ['#c0672c', '#5f2f20', '#e0a23f'], 16, 7)
    })
    cell('pines', '#a8b9bd', (w, h) => {
      dab(0, 0, w, 60, ['#c6cfca', '#96a9b2', '#dbdad0'], 70, 12)
      for (let i = 0; i < 26; i++) { const x = i * 7.2, t = 26 + rand() * 30; poly([[x - 9, 100], [x, t], [x + 9, 100]], pick(['#2f4a30', '#3f6038', '#27402b'])) }
      dab(0, 88, w, 42, ['#6f8a3f', '#8ea552', '#4c6b34', '#a9b466'], 110, 9)
    })
    cell('lane', '#8b9a5b', (w, h) => {
      dab(0, 0, w, h, ['#9aa85c', '#6c7f3e', '#c1b768', '#546b38', '#b28f45'], 210, 12)
      poly([[62, h], [84, 62], [94, 62], [136, h]], '#c9b88c')
      for (const [x, t] of [[24, 9], [50, 6], [122, 6], [148, 9]]) { rect(x, 0, t, 104, '#e8e4d3'); for (let i = 0; i < 9; i++) rect(x, rand() * 100, t * 0.6, 3, '#3b392f') }
    })
    cell('berries', '#2c3038', (w, h) => {
      dab(0, 0, w, h, ['#3d4a3a', '#252a33', '#51603f'], 70, 12)
      for (let i = 0; i < 9; i++) leaf(16 + rand() * 80, 18 + rand() * 100, 16, rand() * 6, pick(['#6f8f43', '#94a856', '#4d6b35']), '#33442a')
      for (let i = 0; i < 28; i++) { const x = 34 + rand() * 46, y = 44 + rand() * 74; dot(x, y, 4.4, '#c2212f'); dot(x - 1.2, y - 1.4, 1.3, '#ff9a92') }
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
  })
}

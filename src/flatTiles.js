// Tiles, towels and mats for the bathroom, the toilet and the way to the
// kitchen, with its tablecloths. Drawn after the family's rooms, in one sheet,
// step by step.
import { away } from './sheet.js'
import { pack, pens, regions, tau } from './flatOrnament.js'

const sizes = {
  patchwork: [432, 1146], cream: [528, 494], bamboo: [528, 250], blossom: [384, 560], waffle: [288, 384], terry: [176, 448],
  ribs: [240, 448], checks: [256, 256], clouds: [256, 256], reeds: [96, 256], sticker: [96, 208], heater: [64, 144],
  plush: [96, 96], pack: [128, 96], wipes: [96, 96], decor: [64, 96], suede: [480, 256], lozenge: [128, 128], pastry: [208, 144],
  frond: [416, 208], sprig: [288, 208],
}
const width = 2048, height = 1152
export const tileCells = pack(sizes, width, height)
export const tiles = regions(tileCells, width, height)
// The bathroom tile is 25 by 35 cm. One cell holds three across, and two
// courses of the cream one.
export const tile = { wide: 0.75, course: 0.35, band: 0.825 }

const { sin, cos, PI } = Math

export function wetPatterns(surface) {
  return away(surface, 'wetPatterns')(width, height, g => {
    const { rand, pick, rect, dot, line, poly, at, flower, leaf, acanthus, thread, cell, paint } = pens(g, tileCells, 7341)
    // Fit the design inside the gutter of a cell, so that its edges meet.
    const fitted = (key, W, H, draw) => cell(key, null, (w, h) => {
      g.translate(3, 3)
      g.scale((w - 6) / W, (h - 6) / H)
      return draw(W, H)
    })

    // Cream wall tile with the pale brushed streaks of its glaze.
    fitted('cream', 750, 700, (w, h) => {
      rect(-9, -9, w + 18, h + 18, '#c3a27f')
      for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) {
        const x = i * 250 + 1.8, y = j * 350 + 1.8, wide = 246.4, tall = 346.4
        g.save()
        g.beginPath()
        g.rect(x, y, wide, tall)
        g.clip()
        rect(x, y, wide, tall, pick(['#eee3d0', '#ece0cc', '#f0e6d5']))
        for (let k = 0; k < 74; k++) rect(x + rand() * 260 - 70, y + rand() * tall, 60 + rand() * 190, 1.5 + rand() * 6, k % 3 ? '#fffaf02e' : '#d3b58f24')
        for (let k = 0; k < 5; k++) rect(x, y + 34 + k * 68 + rand() * 12, wide, 3 + rand() * 5, '#fffdf64a')
        rect(x, y, wide, 2, '#ffffff88')
        rect(x, y + tall - 2.5, wide, 2.5, '#a9835c3c')
        g.restore()
      }
    })
    // Its brown companion, pressed to look like split bamboo.
    fitted('bamboo', 750, 350, (w, h) => {
      rect(-9, -9, w + 18, h + 18, '#946a50')
      for (let i = 0; i < 3; i++) {
        const x = i * 250 + 1.8
        for (let k = 0; k < 7; k++) {
          const y = 1.8 + k * 49.5
          rect(x, y, 246.4, 49.5, pick(['#643a2d', '#6a3f31', '#5c352a', '#6e4435']))
          for (let n = 0; n < 34; n++) {
            const u = rand() * 200
            rect(x + u, y + rand() * 48, Math.min(246.4 - u, 20 + rand() * 120), 1 + rand() * 1.6, pick(['#3a1c1455', '#94604a4a', '#45221944', '#ab745830']))
          }
          for (let n = 0; n < 5; n++) dot(x + 6 + rand() * 234, y + 6 + rand() * 36, 3 + rand() * 6, '#35120c55', 1.3)
          if (k) { rect(x, y - 1.6, 246.4, 1.7, '#35120c99'); rect(x, y, 246.4, 1.7, '#b271564d') }
        }
      }
    })
    // Small brown insert with a sprig of leaves.
    cell('decor', '#3c231c', (w, h) => {
      rect(5, 5, w - 10, h - 10, '#7d6457')
      rect(9, 9, w - 18, h - 18, '#5b4138')
      line('M20 84 Q30 52 44 16', '#cdb9a4', 2)
      for (let i = 0; i < 6; i++) leaf(26 + i * 3.4 + (i % 2 ? 8 : -7), 72 - i * 10, 9, i % 2 ? -0.5 : -2.4, i % 3 ? '#c9b39c' : '#a78c76')
    })

    // Shower curtain: honey satin with hazy blue flowers.
    cell('blossom', '#dfa95a', (w, h) => {
      for (let i = 0; i < 90; i++) {
        const x = rand() * w, y = rand() * h, r = 30 + rand() * 60, haze = g.createRadialGradient(x, y, 0, x, y, r)
        const c = pick(['#f6d694', '#c98d40', '#f3cd86', '#e9bd70'])
        haze.addColorStop(0, c + '66')
        haze.addColorStop(1, c + '00')
        dot(x, y, r, haze)
      }
      // Each petal is a few washes that fade towards its edge.
      const wash = (x, y, r, c) => {
        const fade = g.createRadialGradient(x, y, 0, x, y, r)
        fade.addColorStop(0, c + 'b0')
        fade.addColorStop(0.6, c + '78')
        fade.addColorStop(1, c + '00')
        dot(x, y, r, fade)
      }
      for (const [x, y, s, a] of [[76, 84, 58, 0.3], [268, 46, 44, 1.2], [334, 186, 62, 2.1], [160, 232, 50, 0.8], [36, 350, 54, 2.6], [252, 336, 62, 0.1], [360, 438, 44, 1.7],
        [126, 458, 62, 1.1], [280, 520, 48, 2.9], [18, 540, 40, 0.5]]) {
        for (let i = 0; i < 7; i++) {
          const q = a + i * tau / 7 + 0.3 * sin(i * 3.1), r = s * (0.5 + 0.14 * sin(i * 5 + x))
          wash(x + r * cos(q), y + r * sin(q), s * 0.44, i % 3 ? '#93abba' : '#b3c1c4')
          wash(x + r * 0.5 * cos(q + 0.2), y + r * 0.5 * sin(q + 0.2), s * 0.24, '#7793a8')
        }
        wash(x, y, s * 0.3, '#f3dca2')
        for (let k = 1; k < 5; k++) wash(x + 7 * sin(k), y + s * (0.75 + k * 0.2), 9, '#a8a68c')
      }
      thread(w, h, false, 0.025)
    })

    // Linen towel: waffle squares between plain bands with a pale blue check.
    cell('waffle', '#ece2cd', (w, h) => {
      for (let y = 0; y < h; y += 6) for (let x = 0; x < w; x += 6) {
        rect(x, y, 6, 1.5, '#fffaf0b0')
        rect(x, y, 1.5, 6, '#fffaf08c')
        rect(x + 3, y + 3, 2.6, 2.6, '#b9a88452')
      }
      for (const [span, across] of [[w, false], [h, true]]) for (let q = 30; q < span; q += 96) {
        const band = (o, l, c) => (across ? rect(0, q + o, w, l, c) : rect(q + o, 0, l, h, c))
        band(0, 30, '#f2ead8d0')
        band(4, 9, '#a5c0cda6')
        band(18, 7, '#b4cbd49c')
        band(14, 1.6, '#4d617190')
        band(27, 1.4, '#55687588')
      }
      thread(w, h, true, 0.035)
    })
    // Terry towel in light blue with grey-green borders.
    cell('terry', '#a3c9de', (w, h) => {
      for (const [x, l] of [[0, 10], [w * 0.3, 13], [w - 10, 10]]) rect(x, 0, l, h, '#5a8482')
      for (const y of [0, h - 18]) rect(0, y, w, 18, '#527b7a')
      for (let i = 0; i < 9000; i++) rect(rand() * w, rand() * h, 1.6, 2.6, i % 2 ? '#ffffff17' : '#1a3a4a14')
    })
    // Plain pile, tinted for the towels.
    cell('plush', '#ffffff', (w, h) => {
      for (let i = 0; i < 3200; i++) rect(rand() * w, rand() * h, 1.8, 3.4, i % 2 ? '#00000009' : '#ffffffa0')
      for (let i = 0; i < 500; i++) dot(rand() * w, rand() * h, 1.5, '#0000000a', 2.6)
    })

    // Ribbed runner of the toilet, lighter along its sides.
    cell('ribs', '#8d6752', (w, h) => {
      rect(0, 0, w, h, '#4b3026')
      rect(7, 7, w - 14, h - 14, '#8d6752')
      rect(58, 60, w - 116, h - 60, '#55372b')
      for (const x of [56, w - 59]) rect(x, 58, 3, h, '#3b231b')
      rect(56, 57, w - 112, 3, '#3b231b')
      for (let y = 0; y < h; y += 4) { rect(8, y, w - 16, 1.6, '#24130d5c'); rect(8, y + 2, w - 16, 1, '#e0b89a26') }
      for (let i = 0; i < 4200; i++) rect(rand() * w, rand() * h, 2, 1.4, i % 2 ? '#ffe2c61c' : '#1a0c0626')
    })

    // The way to the kitchen: a patchwork of plain blocks under lace discs,
    // sun squares and panels of scrolls, inside a chain border.
    cell('patchwork', '#a77c58', function* (w, h) {
      const cream = '#dcc7a6', beige = '#c9ae8a', tan = '#a77a53', rust = '#96633c', brown = '#74503d', dark = '#54322a', ink = '#3d221c'
      const rosette = (x, y, r) => {
        dot(x, y, r, cream)
        dot(x, y, r * 0.84, dark)
        for (let i = 0; i < 8; i++) leaf(x + r * 0.46 * cos(i * tau / 8), y + r * 0.46 * sin(i * tau / 8), r * 0.31, i * tau / 8, cream)
        dot(x, y, r * 0.2, cream)
        dot(x, y, r * 0.1, dark)
      }
      // Pointed leaves standing around a rosette.
      const sun = (x, y, r, n) => {
        for (let i = 0; i < n; i++) {
          const a = i * tau / n
          leaf(x + r * 0.79 * cos(a), y + r * 0.79 * sin(a), r * 0.19, a, cream)
          for (const s of [-1, 1]) leaf(x + r * 0.71 * cos(a + s * 0.13), y + r * 0.71 * sin(a + s * 0.13), r * 0.13, a + s * 0.9, cream)
        }
        rosette(x, y, r * 0.5)
      }
      const disc = (x, y, r) => {
        dot(x, y, r, ink)
        dot(x, y, r * 0.98, brown)
        for (let i = 0; i < 46; i++) dot(x + r * 0.87 * cos(i * tau / 46), y + r * 0.87 * sin(i * tau / 46), 1.7, '#b98f6c')
        dot(x, y, r * 0.75, ink)
        for (let i = 0; i < 30; i++) dot(x + r * 0.7 * cos(i * tau / 30), y + r * 0.7 * sin(i * tau / 30), 1.9, cream)
        sun(x, y, r * 0.62, 14)
      }
      const block = (x, y, a, b, c) => {
        rect(x, y, a, b, c)
        for (let i = 0; i < a * b / 60; i++) rect(x + rand() * (a - 3), y + rand() * (b - 3), 3, 3, i % 2 ? '#fff1d412' : '#2a120814')
      }
      const outline = (x, y, a, b, c, l) => { g.strokeStyle = c; g.lineWidth = l; g.strokeRect(x, y, a, b) }
      const square = (x, y, s) => { rect(x, y, s, s, cream); rect(x + 3, y + 3, s - 6, s - 6, dark); sun(x + s / 2, y + s / 2, s * 0.46, 12) }
      const scrolls = (x, y, a, b) => {
        rect(x, y, a, b, ink)
        const along = b > a, n = Math.round((along ? b : a) / 25)
        for (let i = 0; i < n; i++) {
          const t = (i + 0.5) / n, f = i % 2 ? 1 : -1
          const [u, v] = along ? [x + a / 2 + f * a * 0.17, y + b * t] : [x + a * t, y + b / 2 + f * b * 0.17]
          acanthus(u, v, 18, (along ? 1.5 : 0) + f * 0.8, i % 2, cream)
          for (const o of [0, 1]) leaf(u + (along ? -f * 21 : 9 * o), v + (along ? 9 * o : -f * 14), 7, f + o * 1.4, cream)
        }
      }
      const chain = (x, y, b) => {
        rect(x, y, 17, b, brown)
        for (const u of [0, 15]) rect(x + u, y, 2, b, ink)
        for (let i = 4; i < b - 4; i += 9) { dot(x + 8.5, y + i, 3.4, cream, 2.6); dot(x + 8.5, y + i, 1.4, ink) }
      }
      const field = [36, 34, w - 72, h - 68]
      g.save()
      g.beginPath()
      g.rect(...field)
      g.clip()
      g.translate(field[0], field[1])
      const F = field[2]
      for (const top of [-196, 462, 1120]) {
        g.save()
        g.translate(0, top)
        block(0, 0, F, 658, cream)
        // Half discs run under the border at either side.
        block(0, 262, 92, 150, tan)
        g.save(); g.beginPath(); g.rect(0, 262, 92, 150); g.clip(); disc(4, 337, 68); g.restore()
        chain(92, 262, 150)
        block(109, 248, 166, 156, dark)
        block(214, 196, F - 214, 70, tan)
        block(275, 262, F - 275, 118, rust)
        square(228, 222, 92)
        block(0, 412, 30, 78, dark)
        block(30, 404, 140, 92, beige)
        block(268, 404, F - 268, 130, brown)
        g.save(); g.beginPath(); g.rect(288, 404, 90, 130); g.clip(); disc(F - 2, 468, 62); g.restore()
        chain(268, 404, 130)
        scrolls(168, 340, 62, 136)
        block(0, 490, 152, 128, dark)
        square(44, 474, 104)
        block(152, 534, F - 152, 124, beige)
        block(0, 618, 78, 40, rust)
        // The largest square carries a whole disc.
        block(0, 0, 58, 104, rust)
        scrolls(0, 104, 58, 44)
        block(0, 148, 190, 48, beige)
        block(190, 170, 26, 92, tan)
        block(62, -26, 216, 196, cream)
        outline(62, -26, 216, 196, ink, 2)
        disc(170, 72, 82)
        block(280, 40, F - 280, 120, beige)
        g.restore()
        yield
      }
      g.restore()
      const frame = (t, c, l) => outline(t, t, w - 2 * t, h - 2 * t, c, l)
      frame(8, '#6d4a37', 16)
      frame(27, ink, 16)
      frame(19, cream, 1.6)
      frame(35, cream, 1.6)
      for (const [long, tall] of [[w, false], [h, true]]) for (let i = 27; i < long - 26; i += 8.6) for (const t of [27, (tall ? w : h) - 27])
        dot(tall ? t : i, tall ? i : t, tall ? 3.4 : 2.7, '#cbb08c', tall ? 2.7 : 3.4)
      for (let i = 0; i < 15000; i++) {
        if (i % 4096 === 0) yield
        rect(rand() * w, rand() * h, 1.4, 2.6, i % 2 ? '#fff0d81c' : '#2208041e')
      }
    })

    // Kitchen table: a checked cloth with cherries under a pale oilcloth.
    cell('checks', '#efe0c4', (w, h) => {
      const step = w / 16
      for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) {
        const u = Math.abs(i % 8 - 3.5), v = Math.abs(j % 8 - 3.5)
        if ((i + j) % 2 && u + v > 3.2) rect(i * step, j * step, step, step, '#8c2b22')
      }
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
        const x = (i + 0.5) * w / 2, y = (j + 0.5) * h / 2
        for (const [u, v, a] of [[-13, -8, 0.5], [12, -10, 2.6], [2, 14, -1.4]]) leaf(x + u, y + v, 11, a, '#54231d')
        for (const [u, v] of [[-7, 5], [7, 4], [0, -6]]) { dot(x + u, y + v, 6, '#7c211c'); dot(x + u - 1.5, y + v - 2, 1.7, '#e0b19a') }
      }
      thread(w, h, true, 0.04)
    })
    cell('clouds', '#b4d0dc', (w, h) => {
      for (let j = 0; j < 9; j++) for (let i = 0; i < 6; i++) {
        const x = i * w / 6 + (j % 2) * w / 12 + 14, y = j * h / 9 + 13
        for (let k = 0; k < 4; k++) dot(x + k * 8 - 12, y + 3 * sin(k * 2 + i), 9, '#e6f0f23c', 4.4, -0.3)
        line('M' + (x - 14) + ' ' + (y + 7) + ' q14 5 30 -5', '#98bac940', 1.4)
      }
    })
    // Reeded glass of the kitchen door.
    cell('reeds', '#bcc2ba', (w, h) => {
      for (let x = 0; x < w; x += 6) { rect(x, 0, 2.4, h, '#e6eae44d'); rect(x + 4, 0, 1.6, h, '#5f6a6422') }
      for (let i = 0; i < 260; i++) dot(rand() * w, rand() * h, 2 + rand() * 5, i % 2 ? '#eef0e81c' : '#76807a16', 5 + rand() * 14)
    })

    // Water heater: its dark panel and a sheet of little instructions.
    cell('heater', '#101216', (w, h) => {
      rect(3, 3, w - 6, h - 6, '#171a20')
      g.fillStyle = '#7fc6ff'
      g.font = 'bold 31px monospace'
      g.textAlign = 'center'
      g.fillText('64', w / 2, 42)
      dot(w / 2, 66, 3.4, '#bfe3ff')
      for (const [r, c] of [[21, '#3a4048'], [18.5, '#14171b'], [15, '#262b32']]) dot(w / 2, 108, r, c)
      rect(w / 2 - 1.5, 94, 3, 9, '#9aa4ad')
    })
    cell('sticker', '#f4f4f2', (w, h) => {
      const sea = g.createLinearGradient(0, 40, 0, h)
      sea.addColorStop(0, '#d9e6ec')
      sea.addColorStop(0.5, '#4f86a8')
      sea.addColorStop(1, '#c7a79c')
      rect(48, 34, w - 48, h - 40, sea)
      rect(8, 14, w - 16, 15, '#c8262c')
      for (let i = 0; i < 6; i++) {
        const x = i % 2 ? 51 : 6, y = 44 + Math.floor(i / 2) * 52 + (i % 2) * 14
        rect(x, y, 39, 40, '#fbfaf8')
        rect(x, y, 39, 11, '#c8262c')
        dot(x + 19, y + 25, 7, i % 3 ? '#c8262c55' : '#8a9aa566')
      }
    })
    // Packets on the bathroom shelf and on the lid of the bucket.
    cell('pack', '#f4f2ee', (w, h) => {
      for (let i = 0; i < 9; i++) line('M' + rand() * w + ' ' + rand() * h + ' q20 -8 44 3', '#c9c7c144', 2)
      rect(10, 12, 48, 6, '#b9534d')
      for (let i = 0; i < 6; i++) rect(10, 27 + i * 8, 30 + rand() * 26, 2.4, '#8f8d8a88')
      rect(76, 14, 34, 20, '#d9443c')
      for (let i = 0; i < 16; i++) rect(76 + i * 2.2, 52, 0.7 + rand(), 26, '#3a3a3a')
    })
    cell('wipes', '#2f93ad', (w, h) => {
      for (let i = 0; i < 26; i++) leaf(rand() * w, rand() * h, 9 + rand() * 9, rand() * 6, pick(['#62b8ca99', '#1f7c9899', '#a3dbe08c']))
      rect(20, 22, 56, 44, '#eef5f3')
      rect(27, 29, 42, 30, '#8fb8bd')
      rect(33, 40, 30, 5, '#f7fbfa')
    })

    // Corner couch of the kitchen: worn brown suede with small stitched
    // windows, ladders and kites scattered over it.
    cell('suede', '#8d5f3e', (w, h) => {
      for (let i = 0; i < 260; i++) dot(rand() * w, rand() * h, 14 + rand() * 34, pick(['#a8764c12', '#6d432916', '#9c6c4614', '#744a3014']), 10 + rand() * 22, rand() * 3)
      for (let i = 0; i < 2600; i++) rect(rand() * w, rand() * h, 1.4, 1.8, i % 2 ? '#d9a87a1c' : '#3a1f1220')
      const seam = '#4a2c1c', pale = '#c39a6d'
      const frame = (a, b, c) => { g.strokeStyle = c; g.lineWidth = 1.7; g.strokeRect(-a / 2, -b / 2, a, b) }
      const patches = [
        // A window of four panes.
        () => { rect(-19, -19, 38, 38, '#a57a5388'); frame(38, 38, seam); line('M0 -19 V19 M-19 0 H19', seam, 1.7); for (const x of [-9, 10]) line('M' + x + ' -15 V15', pale, 1.2) },
        // A ladder of dark bars between two lines.
        () => { rect(-13, -24, 26, 48, '#7a4d3266'); for (let k = 0; k < 7; k++) rect(-10, -21 + k * 6.4, 20, k % 3 ? 2.2 : 4, k % 2 ? pale : seam); frame(28, 50, seam) },
        // A square with a kite in it.
        () => { rect(-22, -20, 44, 40, '#a87f5a77'); frame(44, 40, seam); poly([[0, -16], [16, 0], [0, 16], [-16, 0]], '#7f5233aa', seam, 1.5); line('M-16 0 H16 M0 -16 V16', pale, 1.1) },
        // Loose rows of short stitches.
        () => { for (let k = 0; k < 4; k++) for (let i = 0; i < 6; i++) rect(-24 + i * 8 + (k % 2) * 3, -9 + k * 6, 5, 1.7, k % 2 ? pale : seam) },
      ]
      for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++)
        at((i + 0.5 + (j % 2) * 0.34) * w / 6 - 6, (j + 0.5) * h / 3 + 9 * sin(i * 2.7 + j), 0.14 * sin(i * 3 + j * 5), 0.86 + 0.16 * sin(i + j * 2), patches[(i * 3 + j * 2 + (i >> 1)) % 4])
    })
    // Tea towel over its back: white and sage diamonds.
    cell('lozenge', '#f1efe6', (w, h) => {
      for (let j = 0; j <= 5; j++) for (let i = 0; i <= 8; i++) {
        const x = i * w / 8, y = j * h / 5
        poly([[x, y - h / 10], [x + w / 16, y], [x, y + h / 10], [x - w / 16, y]], '#a7ac9a')
      }
      thread(w, h, true, 0.05)
    })
    // Glass board on the worktop, printed with dumplings on a dish.
    cell('pastry', '#5b2d22', (w, h) => {
      for (let i = 0; i < 60; i++) dot(rand() * w, rand() * h, 6 + rand() * 18, pick(['#7a3d2a55', '#3f1d1755', '#8d533555']), 5 + rand() * 12, rand() * 3)
      dot(70, 96, 58, '#d9cdb4', 38)
      dot(70, 95, 53, '#f1e7cf', 34)
      for (let i = 0; i < 17; i++) {
        const a = i * 2.4, r = 9 * Math.sqrt(i)
        dot(70 + r * 1.25 * cos(a), 94 + r * 0.78 * sin(a), 10, '#c99c5c', 7.4, a)
        dot(69 + r * 1.25 * cos(a), 92 + r * 0.78 * sin(a), 8, '#ecd3a0', 5.4, a)
      }
      poly([[122, 40], [178, 24], [196, 52], [140, 70]], '#e8dcb6', '#b79f70', 2)
      line('M134 46 L184 33 M138 56 L189 43', '#c9b88c', 2)
      dot(40, 32, 20, '#8f4a7c', 17)
      dot(36, 27, 8, '#c48bb4', 6)
      for (let i = 0; i < 9; i++) leaf(150 + rand() * 46, 88 + rand() * 40, 13, rand() * 6, pick(['#5f7f3c', '#7f9c4e', '#48662e']))
    })
    // House plants of the kitchen, cut out around the leaves, tips to the
    // right: a feathery asparagus and a drooping twig of the weeping ficus.
    cell('frond', '#0000', (w, h) => {
      const greens = ['#5b8a3a', '#6d9c46', '#48742f', '#83ad58', '#3f6829']
      const along = t => [6 + (w - 30) * t, h / 2 + 7 * sin(t * 5)]
      for (let i = 0; i < 30; i++) for (const s of [-1, 1]) {
        const t = 0.04 + 0.95 * i / 30, [x, y] = along(t), long = 84 * sin(PI * (0.2 + 0.74 * t)) * (0.82 + 0.3 * rand()), a = s * (0.75 + 0.2 * rand())
        line('M' + x + ' ' + y + ' l' + long * cos(a) + ' ' + long * sin(a), '#5d7a35', 2)
        for (let k = 1; k < 12; k++) for (const q of [-1, 1]) {
          const u = long * (k / 12), b = a + q * (0.7 + 0.35 * rand()), l = 12 * (1.15 - 0.5 * k / 12)
          line('M' + (x + u * cos(a)) + ' ' + (y + u * sin(a)) + ' l' + l * cos(b) + ' ' + l * sin(b), pick(greens), 2.5)
        }
      }
      line('M' + along(0) + ' ' + Array.from({ length: 12 }, (_, i) => 'L' + along((i + 1) / 12)).join(' '), '#6f8a42', 3.4)
    })
    cell('sprig', '#0000', (w, h) => {
      const greens = ['#3f6f2b', '#4f8236', '#335d25', '#5f9142', '#2b5120']
      const along = t => [5 + (w - 62) * t, h / 2 + 12 * sin(t * 4)]
      const blade = (x, y, l, a, c) => {
        leaf(x + l * cos(a), y + l * sin(a), l, a, c)
        line('M' + x + ' ' + y + ' l' + 1.7 * l * cos(a) + ' ' + 1.7 * l * sin(a), '#84a85a', 1.4)
      }
      line('M' + along(0) + ' ' + Array.from({ length: 12 }, (_, i) => 'L' + along((i + 1) / 12)).join(' '), '#6a5a36', 3.6)
      for (let i = 0; i < 17; i++) {
        const t = 0.05 + 0.95 * i / 17, [x, y] = along(t), s = i % 2 ? 1 : -1, a = s * (0.62 + 0.3 * rand()), stalk = 9 + 13 * rand()
        line('M' + x + ' ' + y + ' l' + stalk * cos(a) + ' ' + stalk * sin(a), '#6a6a36', 2.4)
        blade(x + stalk * cos(a), y + stalk * sin(a), 21 + 8 * rand(), a - s * 0.24, pick(greens))
      }
      blade(...along(1), 26, 0.1, '#5f9142')
    })
    return paint()
  })
}

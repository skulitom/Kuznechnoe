// The larger carpets, floors, covers and nets of the flat, in one sheet made
// step by step. Original designs after the family's own rooms.
import { away } from './sheet.js'
import { pack, pens, regions, tau } from './flatOrnament.js'

const sizes = {
  carpet: [800, 1216], persian: [640, 560], stones: [512, 600], coverlet: [896, 596], throw: [416, 592],
  tulips: [448, 576], runner: [1088, 200], crochet: [448, 288], voile: [256, 448], kilim: [256, 256],
  lino: [256, 256], geometry: [128, 176], algebra: [128, 176], digits: [192, 80],
}
for (let i = 0; i < 6; i++) sizes['volume' + i] = [21, 128]
const side = 2048
export const textileCells = pack(sizes, side, side)
export const prints = regions(textileCells, side, side)

const { sin, cos, PI, abs, min, max } = Math

export function textiles(surface) {
  return away(surface, 'textiles')(side, side, g => {
    const { rand, pick, rect, dot, line, at, flower, leaf, ribbon, acanthus, daisy, plume, stones, thread, cell, poly, paint } = pens(g, textileCells, 93004)
    // Wool pile: short light and dark flecks over the finished drawing.
    function* pile(w, h, n, strength = 0.1) {
      for (let i = 0; i < n; i++) {
        if (i % 4096 === 4095) yield
        rect(rand() * w, rand() * h, 1.4, 2.6, (i % 2 ? 'rgba(255,240,214,' : 'rgba(40,20,8,') + strength + ')')
      }
    }
    const frame = (w, h, lines) => {
      for (const [t, c, l] of lines) {
        g.strokeStyle = c
        g.lineWidth = l
        g.strokeRect(t, t, w - 2 * t, h - 2 * t)
      }
    }
    // Follow the four sides of a border with a repeating motif.
    const around = (w, h, inset, step, draw) => {
      for (const [x, y, u, v, l] of [[inset, inset, 1, 0, w], [w - inset, inset, 0, 1, h], [w - inset, h - inset, -1, 0, w], [inset, h - inset, 0, -1, h]]) {
        const n = Math.round((l - 2 * inset) / step)
        for (let i = 0; i < n; i++) {
          const q = i * (l - 2 * inset) / n
          draw(x + u * q, y + v * q, Math.atan2(v, u), i)
        }
      }
    }

    // Lounge: cream daisies of every size on fawn wool, over dark plumes.
    cell('carpet', '#c3aa88', function* (w, h) {
      for (let i = 0; i < 74; i++) {
        const x = rand() * w, y = rand() * h, s = 26 + rand() * 34, a = rand() * 6
        at(x, y, a, s, () => line('M-1 .2 C-.6 -.9 .7 -.9 .7 -.1 C.7 .5 -.1 .5 -.1 .1 Q0 -.2 .25 -.05', i % 3 ? '#9a7a55' : '#dcc7a0', 0.09))
      }
      const blooms = [[430, 520, 158, 20], [178, 250, 112, 17], [640, 214, 124, 18], [150, 712, 104, 16], [690, 716, 116, 17],
        [404, 930, 128, 18], [166, 1078, 120, 17], [676, 1080, 122, 18], [420, 156, 74, 14], [402, 1150, 78, 14], [98, 474, 66, 13],
        [742, 456, 70, 13], [300, 372, 50, 11], [596, 868, 56, 12], [264, 862, 52, 11], [540, 1192, 48, 11], [286, 1218, 42, 10],
        [70, 890, 46, 10], [770, 906, 44, 10], [288, 96, 40, 10], [540, 84, 44, 10], [92, 104, 50, 11], [764, 66, 46, 10], [760, 1230, 40, 9]].map(([x, y, r, n]) => [x, y, r * 1.24, n])
      // Bundles of long stems sweep between the flowers.
      for (const [x, y, r, from, sweep] of [[60, 640, 430, -1.2, 1.9], [800, 330, 380, 1.7, 1.8], [420, 1270, 400, -2.9, 1.5], [420, 40, 330, 0.2, 2.2], [830, 1010, 300, 2, 2.1], [0, 1120, 280, -1.6, 1.7]])
        for (let k = 0; k < 4; k++) ribbon(t => [x + (r - k * 21 + 26 * t * k) * cos(from + sweep * t), y + (r - k * 21 + 26 * t * k) * sin(from + sweep * t)], t => 9 * sin(PI * t) ** 0.6 + 1.5, k % 2 ? '#6d472d' : '#4a2d1e', 40)
      for (const [i, [x, y, r]] of blooms.slice(0, 12).entries()) for (let k = 0; k < 2; k++)
        plume(x + r * 0.5 * cos(i * 1.7 + k * 2.1), y + r * 0.5 * sin(i * 1.7 + k * 2.1), r * 1.25, i * 1.7 + k * 2.1, k % 2 ? 0.5 : -0.5, k ? '#54352a' : '#7d583f')
      for (const [x, y, r] of blooms) {
        const shade = g.createRadialGradient(x, y, r * 0.5, x, y, r * 1.22)
        shade.addColorStop(0, '#5a382680')
        shade.addColorStop(1, '#3a221600')
        dot(x, y, r * 1.22, shade)
      }
      for (const [i, [x, y, r, n]] of [...blooms].sort((a, b) => a[2] - b[2]).entries()) {
        yield
        daisy(x, y, r, n, { ink: '#4b2d1d', dark: '#a27a52', light: ['#e2d0b2', '#d5bf9c', '#dbc7a6'][i % 3], heart: '#8f6539' }, i)
      }
      for (let i = 0; i < 34; i++) {
        const x = 40 + rand() * (w - 80), y = 40 + rand() * (h - 80)
        if (blooms.every(([a, b, r]) => Math.hypot(x - a, y - b) > r + 14)) flower(x, y, 13, 6, '#e4cfa8', '#4b2d1d', i)
      }
      frame(w, h, [[12, '#4b2d1d', 24], [27, '#cdb48c', 4], [34, '#6d472d', 5]])
      around(w, h, 12, 26, (x, y, a) => at(x + 13 * cos(a), y + 13 * sin(a), a, 1, () => { leaf(0, 0, 9, 0.5, '#cdb48c'); dot(11, 0, 2, '#cdb48c') }))
      yield* pile(w, h, 34000, 0.13)
    }, [832, 1280])

    // Both bedrooms: a fawn field of scrolls and bouquets in a brown border.
    cell('persian', '#bd9f6c', function* (w, h) {
      const brown = '#5a3721', rust = '#8b5a35', straw = '#e6d5ab'
      const bouquet = (x, y, s, turn) => {
        for (let k = 0; k < 6; k++) {
          const a = turn + k * tau / 6
          leaf(x + s * 0.95 * cos(a), y + s * 0.95 * sin(a), s * 0.42, a + 0.3, k % 2 ? brown : rust)
        }
        flower(x, y, s * 0.92, 7, brown, brown, turn)
        flower(x, y, s * 0.76, 7, straw, rust, turn)
        flower(x, y, s * 0.36, 5, '#b9743f', brown, turn)
      }
      for (let i = 0; i < 520; i++) {
        const x = 66 + rand() * (w - 132), y = 66 + rand() * (h - 132)
        leaf(x, y, 5 + rand() * 6, rand() * 6, pick(['#8b5a3570', '#e6d5ab66', '#5a372155']))
      }
      // One quarter of the field, turned over both ways.
      for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        g.save()
        g.translate(w / 2, h / 2)
        g.scale(a, b)
        for (const [x, y, s, t, f, c] of [[74, 30, 44, 0.3, 0, brown], [152, 74, 48, 1.9, 1, rust], [64, 122, 50, 2.6, 0, brown], [222, 36, 44, -0.6, 1, brown],
          [164, 176, 50, 0.2, 0, brown], [252, 118, 46, 2.2, 1, rust], [74, 212, 46, 1.2, 1, rust], [252, 206, 44, 3.4, 0, brown]]) {
          acanthus(x, y, s, t, f, c)
          acanthus(x + 3, y + 3, s * 0.62, t + 2.6, !f, straw, rust)
        }
        for (const [x, y, s] of [[118, 118, 21], [206, 142, 18], [122, 8, 15], [20, 176, 18], [274, 66, 14], [118, 228, 15], [212, 222, 15], [28, 80, 13]]) bouquet(x, y, s, x)
        for (let i = 0; i < 26; i++) flower((i * 47) % 282, (i * 83) % 232, 5.5, 5, i % 3 ? straw : brown, rust, i)
        g.restore()
      }
      for (let k = 0; k < 8; k++) acanthus(w / 2 + 34 * cos(k * PI / 4), h / 2 + 34 * sin(k * PI / 4), 25, k * PI / 4 + 1, k % 2, k % 2 ? straw : brown)
      bouquet(w / 2, h / 2, 34, 0)
      yield
      frame(w, h, [[27, '#6b4429', 54], [3, '#38200f', 7], [10, '#d9bf8b', 3], [49, '#d9bf8b', 3], [56, '#38200f', 4], [62, '#a47a48', 3]])
      around(w, h, 29, 40, (x, y, a, i) => {
        const u = x + 20 * cos(a), v = y + 20 * sin(a)
        if (i % 2) { flower(u, v, 13, 6, straw, '#8b4a28', i); flower(u, v, 6, 5, '#8b4a28', straw, i) }
        else acanthus(u, v, 17, a + 0.4, i % 4, '#d0ab6d')
      })
      yield* pile(w, h, 16000, 0.12)
    }, [704, 616])

    // Study: patterned vinyl of broken flagstones in brown, plum and grey.
    cell('stones', '#2b2422', function* (w, h) {
      const colours = ['#4e3b34', '#61403a', '#73675f', '#40363a', '#84715f', '#55464a', '#6f4b3b', '#5a5250', '#7a5548', '#3c302c']
      yield* stones(w, h, 33, shape => {
        const c = pick(colours), [mx, my] = shape.reduce(([a, b], [x, y]) => [a + x / shape.length, b + y / shape.length], [0, 0])
        poly(shape, c, '#241d1b', 2)
        g.save()
        g.beginPath()
        shape.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
        g.clip()
        for (let i = 0; i < 7; i++) dot(mx + 40 * (rand() - 0.5), my + 40 * (rand() - 0.5), 5 + rand() * 8, rand() < 0.5 ? '#ffe9cf12' : '#0d060618', 2 + rand() * 4, rand() * 3)
        const a = rand() * 6
        line('M' + (mx - 24 * cos(a)) + ' ' + (my - 24 * sin(a)) + ' q6 5 ' + 24 * cos(a) + ' ' + 24 * sin(a) + ' t' + 24 * cos(a) + ' ' + 24 * sin(a), '#e8d2b81f', 1.4)
        g.restore()
      })
      yield
      for (let i = 0; i < 9000; i++) rect(rand() * w, rand() * h, 1.3, 1.3, i % 2 ? '#fff1dd1c' : '#0000002a')
    })
    // Pale streaked linoleum, tinted for each of the other rooms.
    cell('lino', '#efeae1', (w, h) => {
      for (let i = 0; i < 900; i++) rect(rand() * w - 30, rand() * h, 20 + rand() * 70, 1, i % 2 ? '#8b7a661e' : '#ffffff3c')
      for (let i = 0; i < 1500; i++) dot(rand() * w, rand() * h, 0.7 + rand(), i % 3 ? '#7a675426' : '#ffffff55')
    })

    // Hall runner: open crescents, thick in the middle, on checked fawn wool.
    cell('runner', '#a9784f', function* (w, h) {
      for (let x = 0; x < w; x += 46) for (let y = 0; y < h; y += 46) rect(x, y, 46, 46, ['#5a321822', '#f3cf9a20', '#5a32180c'][Math.floor(rand() * 3)])
      // Whorls: thin lines that open out from a tight curl and sweep on.
      const whorl = (x, y, r, from, sweep, wide, c) => ribbon(t => {
        const q = r * (0.42 + 0.58 * min(1, t * 1.5) + 0.5 * max(0, t - 0.7)), a = from + sweep * t
        return [x + q * cos(a), y + 0.82 * q * sin(a)]
      }, t => wide * sin(PI * min(1, 0.08 + t * 0.95)) ** 0.7 + 1, c, 44)
      for (let x = -152; x < w + 152; x += 304) for (const [a, b, r, f, s, l] of [
        [54, 68, 41, 0.8, 7.6, 5.5], [158, 54, 34, 3.8, -7.2, 5], [112, 148, 45, 4.4, 7.4, 6], [228, 116, 47, 1.4, -7.5, 6],
        [276, 44, 27, 2.2, 6.8, 4.5], [22, 170, 31, 5.4, -7, 4.8], [192, 182, 27, 2.6, 6.6, 4.5], [286, 176, 28, 0.2, 6.9, 4.5]]) {
        whorl(x + a + 2, b + 2.5, r, f, s, l, '#dcb07b50')
        whorl(x + a, b, r, f, s, l, '#55301b')
      }
      for (const [y, l, c] of [[0, 9, '#6d4024'], [11, 3, '#d3a673'], [16, 3, '#4a2615']]) {
        rect(0, y, w, l, c)
        rect(0, h - y - l, w, l, c)
      }
      yield* pile(w, h, 12000, 0.1)
    }, [1216, 224])

    // Rust bedspread. Black corners close in on it under cream and gold
    // acanthus, with a medallion in the middle and a key pattern at the hem.
    cell('coverlet', '#92401f', function* (w, h) {
      const cream = '#f4ead8', gold = '#d9a066', black = '#1f1418', rust = '#92401f'
      const spray = (x, y, s, a, c) => {
        line('M' + (x - s * cos(a)) + ' ' + (y - s * sin(a)) + ' q' + s * 0.6 * sin(a) + ' ' + -s * 0.6 * cos(a) + ' ' + 2 * s * cos(a) + ' ' + 2 * s * sin(a), black, 1.5)
        for (let k = 0; k < 4; k++) leaf(x + s * (k / 2 - 0.8) * cos(a) + 5 * sin(a) * (k % 2 ? 1 : -1), y + s * (k / 2 - 0.8) * sin(a) - 5 * cos(a) * (k % 2 ? 1 : -1), s * 0.3, a + (k % 2 ? 0.8 : -0.8), c)
      }
      for (let i = 0; i < 150; i++) {
        const a = i * 2.4, q = 0.2 + 0.56 * Math.sqrt(i / 150), x = w / 2 + q * w * 0.52 * cos(a), y = h / 2 + q * h * 0.52 * sin(a)
        if (i % 3) spray(x, y, 13, a * 1.7, [cream, gold, black][i % 5 % 3])
        else { flower(x, y, 9, 5, i % 2 ? cream : gold, black, i); dot(x, y, 2, rust) }
      }
      const lobes = k => a => {
        const c = cos(a), s = sin(a), square = 1 / Math.pow(abs(c) ** 4.4 + abs(s) ** 4.4, 1 / 4.4), r = square * (k + 0.05 * cos(a * 10) - 0.1 * abs(sin(2 * a)) ** 3)
        return [w / 2 + c * r * w / 2, h / 2 + s * r * h / 2]
      }
      g.fillStyle = black
      g.beginPath()
      g.rect(0, 0, w, h)
      for (let i = 0; i <= 160; i++) {
        const p = lobes(0.8)(-i * tau / 160)
        if (i) g.lineTo(...p)
        else g.moveTo(...p)
      }
      g.fill('evenodd')
      // Small blossom fills the black before the scrolls go over it.
      for (let i = 0; i < 420; i++) {
        const a = i * tau / 420, p = lobes(0.85 + 0.32 * rand())(a)
        if (i % 2) flower(...p, 7 + rand() * 8, 6, pick([cream, gold, '#b5673c', cream]), i % 3 ? rust : black, i)
        else leaf(...p, 7 + rand() * 5, rand() * 6, pick([gold, '#a88555', cream]))
      }
      for (let i = 0; i < 26; i++) {
        const a = (i + 0.5) * tau / 26, turn = Math.atan2(sin(a) * h, cos(a) * w)
        acanthus(...lobes(0.79)(a), i % 2 ? 58 : 48, turn + (i % 2 ? 1.5 : -1.5), i % 2, i % 2 ? cream : gold, black)
        acanthus(...lobes(0.99)(a), 30, turn + (i % 2 ? -1.2 : 1.7), i % 2 === 0, i % 2 ? '#c98a52' : cream, black)
        flower(...lobes(0.915)(a), 18, 8, i % 2 ? cream : '#e3b98c', rust, i)
        flower(...lobes(0.915)(a), 8, 6, rust, cream, i)
      }
      for (let i = 0; i < 12; i++) {
        const a = i * tau / 12, r = i % 3 ? 0.9 : 1.22
        acanthus(w / 2 + 134 * r * cos(a), h / 2 + 84 * r * sin(a), 44, a + (i % 2 ? 1.4 : -1.4), i % 2, i % 2 ? cream : gold, black)
      }
      for (const s of [-1, 1]) for (const f of [0, 1]) {
        acanthus(w / 2 + s * 206, h / 2 + (f ? 15 : -15), 34, s > 0 ? (f ? 1.1 : -1.1) : PI + (f ? -1.1 : 1.1), (s > 0) === !f, f ? cream : gold, black)
        acanthus(w / 2 + (f ? 17 : -17), h / 2 + s * 140, 30, s * PI / 2 + (f ? -1.1 : 1.1), (s > 0) === !!f, f ? cream : gold, black)
      }
      dot(w / 2, h / 2, 84, black, 52)
      for (let i = 0; i < 8; i++) acanthus(w / 2 + 56 * cos(i * PI / 4), h / 2 + 33 * sin(i * PI / 4), 21, i * PI / 4 + 1.2, i % 2, i % 2 ? gold : cream)
      flower(w / 2, h / 2, 30, 10, cream, rust)
      flower(w / 2, h / 2, 15, 6, rust, gold)
      frame(w, h, [[14, '#7b371c', 28], [3, '#4d1f10', 6], [28, '#e0b98c', 3], [33, black, 4]])
      around(w, h, 16, 26, (x, y, a) => at(x, y, a, 1, () => line('M2 7 V-6 H18 V3 H9 V-1 M18 7 H26', '#e8caa0', 2.6)))
      yield* pile(w, h, 9000, 0.06)
    }, [960, 640])

    // Throw of both armchairs: brown rosettes, paisleys and curled leaves.
    cell('throw', '#bda792', (w, h) => {
      const dark = '#301a17', mid = '#6d4335', pale = '#e6d8c2'
      const rosette = (x, y, r, k) => {
        for (let i = 0; i < 9; i++) dot(x + r * 0.72 * cos(i * tau / 9 + k), y + r * 0.72 * sin(i * tau / 9 + k), r * 0.33, dark)
        dot(x, y, r * 0.78, mid)
        for (let i = 0; i < 7; i++) dot(x + r * 0.5 * cos(i * tau / 7 + k), y + r * 0.5 * sin(i * tau / 7 + k), r * 0.2, dark)
        dot(x, y, r * 0.4, pale)
        dot(x, y, r * 0.26, mid)
        dot(x, y, r * 0.12, dark)
      }
      const paisley = (x, y, s, turn, flip) => at(x, y, turn, [s, flip ? -s : s], () => {
        for (const [q, c] of [[1, dark], [0.78, pale], [0.6, mid], [0.3, pale]]) {
          g.fillStyle = c
          g.beginPath()
          g.moveTo(-0.9 * q, 0.55 * q)
          g.bezierCurveTo(-1.1 * q, -0.7 * q, 0.7 * q, -0.95 * q, 0.75 * q, -0.05 * q)
          g.bezierCurveTo(0.8 * q, 0.8 * q, -0.4 * q, 0.75 * q, -0.45 * q, 0.2 * q)
          g.bezierCurveTo(-0.6 * q, 0.35 * q, -0.75 * q, 0.5 * q, -0.9 * q, 0.55 * q)
          g.fill()
        }
        for (let i = 0; i < 6; i++) leaf(0.98 * cos(i * 0.5 - 1.9), 0.98 * sin(i * 0.5 - 1.9), 0.21, i * 0.5 - 1.9, dark)
      })
      const step = 104
      for (let j = -1; j < 7; j++) for (let i = -1; i < 5; i++) {
        const x = i * step + (j % 2) * step / 2 + 28, y = j * step * 0.95 + 34
        for (let k = 0; k < 4; k++) {
          const a = k * PI / 2 + 0.75
          leaf(x + 34 * cos(a), y + 34 * sin(a), 11, a, mid)
          leaf(x + 45 * cos(a + 0.4), y + 45 * sin(a + 0.4), 8, a + 0.9, dark)
        }
        rosette(x, y, 30, i + j)
        paisley(x + step / 2, y + 2, 27, (i + j) % 2 ? 0.7 : 2.4, (i + j) % 2)
        rosette(x + step / 2 - 4, y + step * 0.46, 13, i)
        for (const s of [-1, 1]) ribbon(t => [x + s * (30 + 22 * sin(PI * t)), y + 24 + 42 * t], t => 5 * sin(PI * t) + 1, s > 0 ? dark : mid)
      }
      thread(w, h, true, 0.05)
    })

    // Nyusha's curtain: slate and plum tulips among long curling leaves.
    cell('tulips', '#94796c', (w, h) => {
      const inks = ['#4a3943', '#54424a', '#3f323c'], step = w / 4
      const tulip = (x, y, s, turn, c) => at(x, y, turn, s, () => {
        for (const [a, b] of [[-1, 1], [1, 1], [0, 1.16]]) {
          g.fillStyle = c
          g.beginPath()
          g.moveTo(0, 0.95)
          g.bezierCurveTo(a * 0.95 - 0.36, 0.75, a * 0.8 - 0.32, -0.35, a * 0.62, -b)
          g.bezierCurveTo(a * 0.72 + 0.34, -0.3, a * 0.5 + 0.42, 0.75, 0, 0.95)
          g.fill()
        }
        line('M-.08 .8 Q-.6 .1 -.34 -.55 M.08 .8 Q.6 .1 .34 -.55 M0 .7 V-.8', '#94796c', 0.075)
      })
      for (let i = 0; i <= 4; i++) for (let j = -1; j < 6; j++) {
        const x = (i + (j % 2) * 0.5) * step, y = j * step * 0.92, c = inks[(i + j + 3) % 3], f = (i + j) % 2 ? 1 : -1
        ribbon(t => [x + f * 30 * sin(PI * t * 1.2), y + step * (0.2 + 1.15 * t)], () => 3.4, c)
        for (const [u, v, l, a] of [[0.3, 0.42, 0.34, -1.15], [-0.28, 0.6, 0.32, -2.2], [0.24, 0.86, 0.27, -0.75], [-0.34, 0.98, 0.26, -2.55]])
          ribbon(t => [x + f * step * (u - 0.1 + l * t * cos(a) + 0.12 * sin(PI * t)), y + step * (v + l * t * sin(a))], t => step * 0.13 * sin(PI * t ** 0.8), c, 12)
        tulip(x, y, step * 0.27, f * 0.35, c)
      }
      thread(w, h, false, 0.05)
    })

    cell('kilim', '#c39a63', (w, h) => {
      for (let i = 0; i < 10; i++) rect(0, i * 26, w, [13, 6, 18][i % 3], ['#8a4a2c', '#e2c58e', '#5c3a27', '#d9893c'][i % 4])
      for (let i = 0; i < 10; i++) for (let j = 0; j < 5; j++) poly([[i * 26, 12 + j * 52], [13 + i * 26, 3 + j * 52], [26 + i * 26, 12 + j * 52], [13 + i * 26, 21 + j * 52]], j % 2 ? '#f0dcae' : '#4d2f22')
      thread(w, h, true, 0.06)
    })
    // Knitted cover: rows of small paisley drops.
    cell('crochet', '#ecd3b0', (w, h) => {
      for (let j = 0; j < 17; j++) for (let i = 0; i < 15; i++) {
        const x = i * 36 + (j % 2) * 18, y = j * 20
        for (let k = 0; k < 6; k++) dot(x + 3.6 * k, y + 5 * sin(k * 0.62), 2.7 - 0.25 * k, '#b98560')
        leaf(x + 25, y + 8, 5, 0.7, '#c99a75')
        dot(x + 8, y + 12, 1.6, '#a87552')
      }
      thread(w, h, true, 0.05)
    })
    // Plain tulle. Only its gathers catch the light.
    {
      const [x, y, w, h] = textileCells.voile
      g.clearRect(x, y, w, h)
      g.save()
      g.translate(x, y)
      for (let i = 0; i < w; i++) {
        const u = i * tau / w, fold = 0.5 + 0.3 * sin(17 * u + 1.4 * sin(5 * u)) + 0.2 * sin(39 * u + 2 * sin(7 * u))
        rect(i, 0, 1, h, 'rgba(246,249,253,' + (0.2 + 0.24 * fold).toFixed(3) + ')')
      }
      rect(0, h - 22, w, 16, '#ffffff30')
      rect(0, h - 6, w, 6, '#ffffff59')
      rect(0, 0, w, 7, '#ffffff66')
      g.restore()
    }

    for (const [key, text] of [['algebra', 'АЛГЕБРА'], ['geometry', 'Геометрия']]) cell(key, '#fff8e9', () => {
      for (let i = 0; i < 16; i++) rect(rand() * 128, rand() * 149, 27, 32, ['#a5bd74', '#823a66', '#3b9987', '#6d5c96'][i % 4])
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
    // Small lettering for some of the spines, tinted with their binding.
    for (const [i, title] of ['ПУШКИН', 'ЛЕРМОНТОВ', 'ЧЕХОВ', 'ТОЛСТОЙ', 'ГОГОЛЬ', 'ТУРГЕНЕВ'].entries()) cell('volume' + i, '#ffffff', () => {
      for (const y of i % 2 ? [12, 116] : [9, 13, 108]) rect(0, y, 21, 1.6, '#b9965a')
      g.translate(10.5, i % 2 ? 48 : 56)
      g.rotate(-PI / 2)
      g.textAlign = 'center'
      g.font = '600 9px Georgia, serif'
      g.fillStyle = '#4a3422'
      g.fillText(title, 0, 3, 58)
    })
    return paint()
  })
}

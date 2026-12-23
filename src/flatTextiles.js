// The larger carpets, floors, covers and nets of the flat, in one sheet made
// step by step. Original designs after the family's own rooms.
import { away } from './sheet.js'
import { pack, pens, regions, tau } from './flatOrnament.js'

const sizes = {
  carpet: [800, 1216], persian: [640, 560], stones: [512, 600], coverlet: [896, 596], throw: [416, 592],
  tulips: [448, 576], runner: [1088, 200], crochet: [448, 288], voile: [256, 448], kilim: [256, 256],
  lino: [256, 256], geometry: [128, 176], algebra: [128, 176], digits: [192, 80], bronze: [224, 448], teak: [192, 256], badges: [128, 128],
}
for (let i = 0; i < 6; i++) sizes['volume' + i] = [21, 128]
const side = 2048
export const textileCells = pack(sizes, side, side)
export const prints = regions(textileCells, side, side)

const { sin, cos, PI, abs, min, max } = Math

export function textiles(surface) {
  return away(surface, 'textiles')(side, side, g => {
    const { rand, pick, rect, dot, line, at, flower, leaf, ribbon, acanthus, daisy, plume, stones, thread, veneer, cell, poly, paint } = pens(g, textileCells, 93004)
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

    // Lounge: cream daisies of every size on fawn wool, over brown plumes and
    // thin stems that end in buds.
    cell('carpet', '#c2a783', function* (w, h) {
      for (let i = 0; i < 74; i++) {
        const x = rand() * w, y = rand() * h, s = 26 + rand() * 34, a = rand() * 6
        at(x, y, a, s, () => line('M-1 .2 C-.6 -.9 .7 -.9 .7 -.1 C.7 .5 -.1 .5 -.1 .1 Q0 -.2 .25 -.05', i % 3 ? '#9a7a55' : '#dcc7a0', 0.09))
      }
      const blooms = [[430, 520, 158, 20], [178, 250, 112, 17], [640, 214, 124, 18], [150, 712, 104, 16], [690, 716, 116, 17],
        [404, 930, 128, 18], [166, 1078, 120, 17], [676, 1080, 122, 18], [420, 156, 74, 14], [402, 1150, 78, 14], [98, 474, 66, 13],
        [742, 456, 70, 13], [300, 372, 50, 11], [596, 868, 56, 12], [264, 862, 52, 11], [540, 1192, 48, 11], [286, 1218, 42, 10],
        [70, 890, 46, 10], [770, 906, 44, 10], [288, 96, 40, 10], [540, 84, 44, 10], [92, 104, 50, 11], [764, 66, 46, 10], [760, 1230, 40, 9]].map(([x, y, r, n]) => [x, y, r * 1.24, r > 100 ? n + 6 : n + 3])
      // Bundles of long stems sweep between the flowers.
      for (const [x, y, r, from, sweep] of [[60, 640, 430, -1.2, 1.9], [800, 330, 380, 1.7, 1.8], [420, 1270, 400, -2.9, 1.5], [420, 40, 330, 0.2, 2.2], [830, 1010, 300, 2, 2.1], [0, 1120, 280, -1.6, 1.7]])
        for (let k = 0; k < 4; k++) ribbon(t => [x + (r - k * 21 + 26 * t * k) * cos(from + sweep * t), y + (r - k * 21 + 26 * t * k) * sin(from + sweep * t)], t => 5 * sin(PI * t) ** 0.6 + 1.5, k % 2 ? '#7d583c' : '#5c3b28', 40)
      for (const [i, [x, y, r]] of blooms.slice(0, 12).entries()) for (let k = 0; k < 2; k++)
        plume(x + r * 0.5 * cos(i * 1.7 + k * 2.1), y + r * 0.5 * sin(i * 1.7 + k * 2.1), r * 1.25, i * 1.7 + k * 2.1, k % 2 ? 0.5 : -0.5, k ? '#6b4937' : '#8c6748')
      // Sprays of thin stems, each with a bud at its end.
      for (const [i, [x, y, r]] of blooms.slice(0, 12).entries()) for (let k = 0; k < 7; k++) {
        const a = i * 1.7 + 1 + k * 0.17, long = r * (1.2 + 0.14 * sin(k * 2.7 + i)), u = x + long * cos(a), v = y + long * sin(a)
        ribbon(t => [x + long * t * cos(a - 0.35 * (1 - t)), y + long * t * sin(a - 0.35 * (1 - t))], () => 2, '#5c3b28', 10)
        dot(u, v, 6.5, '#5c3b28', 4.4, a)
      }
      for (const [x, y, r] of blooms) {
        const shade = g.createRadialGradient(x, y, r * 0.5, x, y, r * 1.22)
        shade.addColorStop(0, '#5a382660')
        shade.addColorStop(1, '#3a221600')
        dot(x, y, r * 1.22, shade)
      }
      for (const [i, [x, y, r, n]] of [...blooms].sort((a, b) => a[2] - b[2]).entries()) {
        yield
        daisy(x, y, r, n, { ink: '#4f3120', dark: '#a57e55', light: ['#decba9', '#d2bb95', '#d8c39f'][i % 3], heart: '#80573a' }, i)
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
    cell('runner', '#9d6a46', function* (w, h) {
      for (let x = 0; x < w; x += 38) for (let y = 0; y < h; y += 38) {
        rect(x, y, 38, 38, ['#6b371a30', '#d39a6122', '#6b371a14', '#00000000'][Math.floor(rand() * 4)])
        if (rand() < 0.4) rect(x, y, 19, 38, '#6b371a1c')
      }
      // Long sweeping lines. Each runs through its points, across and along
      // the runner, thickens on the way and thins out at both ends.
      const step = w / 5
      const sweep = (points, wide, along) => {
        const n = points.length - 1, [a, b] = [0, 1].map(k => i => points[max(0, min(n, i))][k])
        const mix = (f, i, t) => 0.5 * (2 * f(i) + (f(i + 1) - f(i - 1)) * t + (2 * f(i - 1) - 5 * f(i) + 4 * f(i + 1) - f(i + 2)) * t * t + (3 * f(i) - f(i - 1) - 3 * f(i + 1) + f(i + 2)) * t ** 3)
        const curve = t => { const q = min(n - 1e-6, t * n), i = Math.floor(q); return [along + step * mix(b, i, q - i), h * mix(a, i, q - i)] }
        const width = t => wide * sin(PI * (0.04 + 0.92 * t)) ** 0.6 + 0.8
        ribbon(t => { const [x, y] = curve(t); return [x + 1.6, y + 2.6] }, width, '#d59c6466', n * 9)
        ribbon(curve, width, '#4d2a17', n * 9)
      }
      const lines = [
        // The long S with a hook at its head and a loop at its foot.
        [[[0.36, 0.1], [0.42, 0.01], [0.62, 0], [0.77, 0.09], [0.72, 0.19], [0.55, 0.2], [0.44, 0.26], [0.47, 0.35], [0.62, 0.44], [0.74, 0.55], [0.7, 0.68], [0.53, 0.72], [0.4, 0.66], [0.42, 0.55], [0.56, 0.49], [0.74, 0.5], [0.86, 0.54]], 5.6],
        [[[0.5, 0.18], [0.62, 0.15], [0.72, 0.17]], 3],
        // A sweep under it, from one edge towards the other.
        [[[0.27, 0.62], [0.33, 0.72], [0.48, 0.82], [0.68, 0.84], [0.84, 0.76], [0.88, 0.64], [0.95, 0.56]], 5],
        // A double oval, and half loops that run in under the border.
        [[[0.26, 0.28], [0.17, 0.27], [0.13, 0.33], [0.2, 0.39], [0.33, 0.37], [0.36, 0.29], [0.27, 0.22], [0.14, 0.24], [0.1, 0.3]], 4],
        [[[0.05, 0.62], [0.17, 0.62], [0.3, 0.7], [0.3, 0.83], [0.18, 0.9], [0.04, 0.88]], 5],
        [[[0.05, 0.02], [0.17, 0.02], [0.23, 0.09], [0.16, 0.16], [0.04, 0.17]], 4.4],
        [[[0.97, 0.12], [0.86, 0.16], [0.82, 0.26], [0.88, 0.36], [0.98, 0.39]], 5],
        [[[0.97, 0.84], [0.89, 0.88], [0.87, 0.95], [0.93, 1.02], [0.98, 1.03]], 4.4],
      ]
      for (let i = -1; i <= 5; i++) {
        for (const [points, wide] of lines) sweep(points, wide, i * step)
        yield
      }
      for (const [y, l, c] of [[0, 13, '#96592f'], [2, 2, '#b9814e'], [13, 3, '#472412'], [16, 4, '#b9814e'], [20, 2, '#472412']]) {
        rect(0, y, w, l, c)
        rect(0, h - y - l, w, l, c)
      }
      yield* pile(w, h, 12000, 0.1)
    }, [1216, 224])

    // Rust bedspread. A medallion and small sprigs, the same in every quarter,
    // inside a wavy edge of cream and gold scrolls. Blossom fills the black
    // beyond it, with a key pattern at the hem.
    cell('coverlet', '#93421f', function* (w, h) {
      const cream = '#f4ead8', gold = '#d9a066', black = '#1f1418', rust = '#93421f', brown = '#6b3019'
      const quarters = draw => {
        for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
          g.save()
          g.translate(w / 2, h / 2)
          g.scale(a, b)
          draw()
          g.restore()
        }
      }
      // A thin stem with small paired leaves, two buds and an open flower.
      const sprig = (x, y, s, a, c, petals = cream) => {
        const u = x + 0.95 * s * cos(a), v = y + 0.95 * s * sin(a)
        at(x, y, a, s, () => {
          line('M-1.1 .16 Q-.2 -.3 .8 0 M-.4 -.08 Q-.1 -.5 .24 -.66 M-.1 -.1 Q.15 .38 .5 .46', c, 0.055)
          for (const [u, v, t] of [[-0.85, -0.06, -0.8], [-0.78, 0.22, 0.8], [-0.46, -0.28, -0.9], [-0.36, 0.1, 0.9], [0.06, -0.28, -0.7], [0.14, 0.02, 0.8], [0.46, -0.2, -0.6], [0.46, 0.1, 0.6]]) leaf(u, v, 0.15, t, c)
          for (const [u, v, t] of [[0.32, -0.74, -0.8], [0.6, 0.52, 0.5]]) for (const q of [-0.45, 0.45, 0]) leaf(u, v, 0.18, t + q, q ? petals : rust)
        })
        flower(u, v, 0.34 * s, 5, black, black, a)
        flower(u, v, 0.28 * s, 5, petals, rust, a)
      }
      quarters(() => {
        for (const [x, y, s, a, c, p] of [[196, 30, 34, 0.35, cream, gold], [262, 70, 32, 2.5, black, cream], [176, 108, 34, -0.5, gold, cream], [112, 142, 32, 0.8, black, cream],
          [56, 168, 32, 2.75, cream, gold], [236, 142, 33, -0.8, cream, gold], [300, 24, 30, -0.35, gold, cream], [166, 178, 30, 0.1, black, cream], [318, 112, 30, 1.25, black, cream],
          [92, 112, 26, 0.35, gold, cream], [24, 122, 26, 1.4, cream, gold], [348, 62, 30, 2.8, cream, gold], [26, 206, 26, 0.5, black, gold], [236, 186, 28, 2.4, gold, cream],
          [298, 160, 26, 0.6, gold, cream], [112, 196, 24, 2.9, cream, gold]]) sprig(x, y, s, a, c, p)
        for (let i = 0; i < 64; i++) {
          const x = 20 + (i * 71) % 350, y = 10 + (i * 47) % 205
          if (Math.hypot(x / 156, y / 96) < 1) continue
          if (i % 3) flower(x, y, 6.5, 5, i % 2 ? black : cream, i % 2 ? gold : black, i)
          else leaf(x, y, 6, i, i % 2 ? black : gold)
        }
      })
      yield
      // Eight broad lobes, drawn in at the corners.
      const lobes = k => a => {
        const c = cos(a), s = sin(a), square = 1 / Math.pow(abs(c) ** 4 + abs(s) ** 4, 1 / 4)
        const r = square * (k + 0.045 * cos(a * 12) - 0.17 * abs(sin(2 * a)) ** 4)
        return [w / 2 + c * r * w / 2, h / 2 + s * r * h / 2]
      }
      g.fillStyle = black
      g.beginPath()
      g.rect(0, 0, w, h)
      for (let i = 0; i <= 200; i++) {
        const p = lobes(0.83)(-i * tau / 200)
        if (i) g.lineTo(...p)
        else g.moveTo(...p)
      }
      g.fill('evenodd')
      // Leaves and stems first, then larger blossom in rows on the black.
      for (let i = 0; i < 620; i++) leaf(...lobes(0.86 + 0.5 * rand())(i * tau / 620), 9 + rand() * 8, rand() * 6, pick([gold, '#a88555', cream, '#b5673c', brown]), i % 2 ? black : undefined)
      yield
      for (const [k, n, r] of [[0.915, 52, 14], [1.02, 56, 18], [1.14, 54, 17], [1.3, 40, 17]]) for (let i = 0; i < n; i++) {
        const p = lobes(k + 0.018 * sin(i * 2.6))((i + k * 7) * tau / n), c = [cream, gold, '#b5673c'][(i + n) % 3], q = r * (0.85 + 0.25 * sin(i * 1.7))
        flower(...p, q * 1.18, 6, black, black, i)
        flower(...p, q, 6, c, c === cream ? rust : cream, i)
        flower(...p, q * 0.42, 5, c === cream ? '#b5673c' : cream, black, i)
      }
      yield
      // Scrolls chase each other round the wavy edge, cream outside, gold inside.
      for (const [k, n, s, lean, c] of [[0.855, 46, 25, -1.35, gold], [0.815, 46, 27, 1.45, cream]]) for (let i = 0; i < n; i++) {
        const a = (i + (k > 0.84 ? 0.5 : 0)) * tau / n, p = lobes(k)(a), turn = Math.atan2(sin(a) * h, cos(a) * w)
        const flip = (sin(a) > 0) !== (cos(a) > 0)
        acanthus(...p, s * (1 + 0.16 * sin(i * 2.1)), turn + (flip ? lean : -lean), flip, c, black)
      }
      // Fans of cream leaves point into the field from the four sides.
      for (const [x, y, a] of [[w / 2, h * 0.115, PI / 2], [w / 2, h * 0.885, -PI / 2], [w * 0.115, h / 2, 0], [w * 0.885, h / 2, PI]]) for (const t of [-1, -0.5, 0, 0.5, 1]) {
        leaf(x + 20 * cos(a + t), y + 20 * sin(a + t), 21 - 5 * abs(t), a + t, black)
        leaf(x + 20 * cos(a + t), y + 20 * sin(a + t), 17 - 5 * abs(t), a + t, abs(t) === 0.5 ? gold : cream)
      }
      yield
      // The medallion: two rings of scrolls round a dark heart with a flower.
      for (const [rx, ry, n, s, c, lean] of [[158, 88, 22, 24, gold, 1.35], [128, 68, 20, 22, cream, -1.4]]) for (let i = 0; i < n; i++) {
        const a = (i + 0.5) * tau / n, q = 1 + 0.08 * cos(4 * a), flip = (sin(a) > 0) !== (cos(a) > 0)
        acanthus(w / 2 + rx * q * cos(a), h / 2 + ry * q * sin(a), s, a + (flip ? lean : -lean), flip, c, black)
      }
      // A pointed cartouche, its cream frame scalloped like the scrolls.
      const cartouche = (rx, ry, c, wave) => poly(Array.from({ length: 120 }, (_, i) => {
        const a = i * tau / 120, q = (abs(cos(a)) ** 1.25 + abs(sin(a)) ** 1.25) ** -0.8 * (1 + wave * abs(sin(a * 7)))
        return [w / 2 + rx * q * cos(a), h / 2 + ry * q * sin(a)]
      }), c)
      for (const [rx, ry, c, wave] of [[116, 62, black, 0.11], [111, 58, cream, 0.11], [84, 42, black, 0.05], [80, 39, '#8a3a1d', 0.05]]) cartouche(rx, ry, c, wave)
      for (const s of [-1, 1]) {
        for (const t of [-0.7, 0, 0.7]) leaf(w / 2 + s * 58 + s * 10 * cos(t), h / 2 + 12 * sin(t), 12, (s > 0 ? 0 : PI) + s * t, t ? gold : cream, black)
        for (const q of [-1, 1]) {
          leaf(w / 2 + s * 24, h / 2 + q * 22, 11, s * q * 0.5 + (s > 0 ? 0 : PI), cream, black)
          leaf(w / 2 + s * 95, h / 2 + q * 14, 10, q * s * 0.6, gold, black)
        }
        flower(w / 2 + s * 38, h / 2, 8, 5, gold, black, s)
        // Crowns of leaves stand above and below it.
        for (const t of [-0.8, -0.4, 0, 0.4, 0.8]) for (const [r, c] of [[25, black], [21, abs(t) === 0.4 ? gold : cream]])
          leaf(w / 2 + 20 * sin(t), h / 2 + s * (52 + 20 * cos(t)), r - 6 * abs(t), s * (PI / 2 - t), c)
      }
      flower(w / 2, h / 2, 20, 8, black, black)
      flower(w / 2, h / 2, 17, 8, cream, rust)
      for (const s of [-1, 1]) sprig(w / 2 + s * 186, h / 2, 24, s > 0 ? 0 : PI, cream, gold)
      frame(w, h, [[12, '#7b371c', 24], [2, '#4d1f10', 4], [24, '#e0b98c', 2.5], [28, black, 3]])
      around(w, h, 14, 20, (x, y, a) => at(x, y, a, 0.78, () => line('M2 7 V-6 H18 V3 H9 V-1 M18 7 H26', '#e8caa0', 2.4)))
      yield* pile(w, h, 12000, 0.07)
    }, [960, 640])

    // Throw of both armchairs, closely set: ring flowers, open roses, black
    // paisleys and pairs of feathered leaves, each with a pale edge.
    cell('throw', '#b89d82', (w, h) => {
      const dark = '#2b1b1c', brown = '#5e3122', mid = '#7d4a35', pale = '#eadfc9', ground = '#b89d82'
      const ring = (x, y, r, k) => {
        for (const [grow, c] of [[0.42, pale], [0.33, brown]]) for (let i = 0; i < 9; i++) dot(x + r * 0.68 * cos(i * tau / 9 + k), y + r * 0.68 * sin(i * tau / 9 + k), r * grow, c)
        dot(x, y, r * 0.66, brown)
        dot(x, y, r * 0.46, pale, r * 0.5)
        dot(x, y, r * 0.34, '#a78a70', r * 0.38)
        for (let i = 0; i < 3; i++) dot(x + r * 0.12 * (i - 1), y, r * 0.05, brown, r * 0.2)
      }
      const rose = (x, y, r, k) => {
        for (const [grow, c] of [[0.1, pale], [0, brown]]) for (let i = 0; i < 6; i++) dot(x + r * 0.6 * cos(i * tau / 6 + k), y + r * 0.6 * sin(i * tau / 6 + k), r * (0.42 + grow), c, r * (0.36 + grow), i * tau / 6 + k)
        for (let i = 0; i < 6; i++) line('M' + (x + r * 0.35 * cos(i * tau / 6 + k)) + ' ' + (y + r * 0.35 * sin(i * tau / 6 + k)) + ' L' + (x + r * 0.86 * cos(i * tau / 6 + k)) + ' ' + (y + r * 0.86 * sin(i * tau / 6 + k)), '#a8765a', 2)
        dot(x, y, r * 0.4, pale)
        for (let i = 0; i < 5; i++) dot(x + r * 0.2 * cos(i * tau / 5 + k), y + r * 0.2 * sin(i * tau / 5 + k), r * 0.15, mid)
      }
      const paisley = (x, y, s, turn, flip) => at(x, y, turn, [s, flip ? -s : s], () => {
        for (const [grow, c] of [[0.1, pale], [0, dark]]) {
          dot(-0.25, 0, 0.52 + grow, c)
          ribbon(t => [-0.2 + 1.05 * t, -0.42 * sin(PI * t * 0.8)], t => (0.95 + 2 * grow) * (1 - t) ** 0.8 + grow, c, 12)
        }
        dot(-0.25, 0.02, 0.32, pale)
        dot(-0.25, 0.02, 0.24, mid)
        for (let i = 0; i < 3; i++) dot(-0.38 + i * 0.13, 0.02, 0.035, pale, 0.15)
        for (let i = 0; i < 4; i++) dot(0.18 + i * 0.13, -0.24 + 0.03 * i, 0.04, pale)
      })
      // Two feathers back to back.
      const pair = (x, y, s, turn) => at(x, y, turn, s, () => {
        for (const q of [-1, 1]) for (const [grow, c] of [[0.09, pale], [0, dark]]) {
          ribbon(t => [q * (0.16 + 0.34 * sin(PI * t)), -0.95 + 1.9 * t], t => 0.16 * sin(PI * min(1, t + 0.1)) + 0.05 + grow, c, 10)
          for (let i = 0; i < 5; i++) leaf(q * (0.42 + 0.3 * sin(PI * (0.15 + i * 0.18))), -0.72 + i * 0.36, 0.27 + grow, q > 0 ? -0.5 + i * 0.25 : PI + 0.5 - i * 0.25, c)
        }
      })
      // The cell stands for a square of cloth that repeats twice across.
      at(0, 0, 0, [1, h / w], () => {
        const U = w / 2
        for (let i = -1; i < 3; i++) for (let j = -1; j < 3; j++) at(i * U + (j % 2) * U / 2, j * U, 0, U / 200, () => {
          for (let k = 0; k < 34; k++) {
            const x = (k * 77) % 200, y = (k * 53) % 200
            leaf(x, y, 10.5, k * 1.9, pale)
            leaf(x, y, 8, k * 1.9, k % 3 ? mid : dark)
          }
          rose(50, 48, 36, 0.4)
          ring(140, 34, 29, 0.2)
          ring(16, 116, 27, 1)
          ring(108, 102, 28, 2)
          pair(162, 98, 33, 0.1)
          paisley(72, 158, 35, -0.7, false)
          paisley(128, 162, 33, 3.6, true)
          rose(184, 170, 27, 1.1)
          ring(14, 188, 16, 0.6)
          ring(192, 66, 15, 0)
          paisley(74, 98, 19, 1.9, true)
          rose(150, 196, 14, 0.7)
          pair(98, 12, 22, 1.5)
        })
      })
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

    // Bronze curtains of the lounge, woven tone on tone.
    cell('bronze', '#8c6746', (w, h) => {
      const soft = '#99744e', deep = '#7f5b3b', step = w / 3
      for (let i = 0; i < 900; i++) rect(rand() * w, rand() * h, 14 + rand() * 60, 1.4, i % 2 ? '#a9825a30' : '#5e402830')
      for (let i = -1; i < 4; i++) {
        const run = t => [(i + 0.5) * step + 20 * sin(t * tau * 3 + i * 2), h * t]
        ribbon(run, () => 3, deep, 60)
        for (let j = 0; j < 14; j++) {
          const [x, y] = run((j + (i % 2 ? 0.5 : 0)) / 14), f = j % 2 ? 1 : -1
          acanthus(x + f * 27, y, 21, f > 0 ? 0.4 : 2.7, j % 2, j % 3 ? soft : deep)
          leaf(x - f * 22, y + 16, 13, f > 0 ? 2.5 : 0.6, deep)
          leaf(x - f * 34, y - 6, 11, f > 0 ? 3.4 : -0.3, soft)
          if (j % 3 === 1) flower(x - f * 30, y - 24, 12, 7, soft, deep, j)
        }
      }
      thread(w, h, false, 0.05)
    }, [400, 1200])
    // Printed badges on a carrier bag: discs with small white shapes.
    cell('badges', '#fbfaf7', () => {
      const inks = ['#3a63ad', '#d5473d', '#49a35a', '#7a4d9a', '#e0913a', '#3aa0b8']
      for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) {
        const x = 8 + i * 14.4 + (j % 2) * 7, y = 7 + j * 14.4, k = (i * 5 + j * 7) % 6
        dot(x, y, 5.6, inks[k])
        if (k % 3 === 0) dot(x, y, 2.6, '#fbfaf7')
        else if (k % 3 === 1) rect(x - 2.6, y - 1.5, 5.2, 3, '#fbfaf7')
        else leaf(x, y, 3.8, i, '#fbfaf7')
      }
    })
    // The writing table and the old bentwood chairs.
    cell('teak', '#a86f46', veneer('#6a3c20', '#d29a68'))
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
        rect(i, 0, 1, h, 'rgba(246,249,253,' + (0.3 + 0.34 * fold).toFixed(3) + ')')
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

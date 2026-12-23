// Pens for the printed and woven patterns of the flat, shared by its sheets.
const { sin, cos, PI, floor, hypot, min, max, atan2, sqrt } = Math
export const tau = PI * 2

// Set the largest cells first, each in the highest free place on the sheet.
export function pack(sizes, width, height) {
  const cells = {}, set = []
  for (const [key, [w, h]] of Object.entries(sizes).sort(([, a], [, b]) => b[0] * b[1] - a[0] * a[1])) {
    let best
    for (const x of [0, ...set.map(q => q[0] + q[2])]) for (const y of [0, ...set.map(q => q[1] + q[3])]) {
      if (x + w > width || y + h > height || (best && (y > best[1] || (y === best[1] && x >= best[0])))) continue
      if (set.every(([a, b, c, d]) => x >= a + c || a >= x + w || y >= b + d || b >= y + h)) best = [x, y, w, h]
    }
    if (!best) throw new Error('No room on the pattern sheet for ' + key)
    set.push(cells[key] = best)
  }
  return cells
}
// Fractions of the sheet, a few pixels inside each cell.
export const regions = (cells, width, height) => Object.fromEntries(Object.entries(cells).map(([key, [x, y, w, h]]) =>
  [key, [(x + 3) / width, (y + 3) / height, (w - 6) / width, (h - 6) / height]]))

export function pens(g, cells, seed) {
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
    if (Array.isArray(scale)) g.scale(...scale)
    else g.scale(scale, scale)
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
  // A stroke along a curve whose width changes on the way.
  const ribbon = (curve, width, c, n = 16) => {
    const left = [], right = []
    for (let i = 0; i <= n; i++) {
      const t = i / n, [x, y] = curve(t), [a, b] = curve(max(0, t - 0.02)), [u, v] = curve(min(1, t + 0.02))
      const l = hypot(u - a, v - b) || 1, q = width(t) / 2, p = (v - b) / l * q, s = (u - a) / l * q
      left.push([x - p, y + s])
      right.unshift([x + p, y - s])
    }
    poly([...left, ...right], c)
  }
  // Curling acanthus: a tapered spiral with leaves along its outer side.
  const acanthus = (x, y, s, turn, flip, fill, edge) => at(x, y, turn, [s, flip ? -s : s], () => {
    const curve = t => {
      const a = -2.5 + 5.6 * t, r = 0.75 * (1 - t) ** 0.85 + 0.07
      return [r * cos(a), r * sin(a)]
    }
    for (const [c, grow] of edge ? [[edge, 0.075], [fill, 0]] : [[fill, 0]]) {
      ribbon(curve, t => 0.4 * (1 - t) ** 0.6 * min(1, t * 5 + 0.2) + 0.06 + grow, c)
      dot(...curve(1), 0.12 + grow / 2, c)
      for (let i = 0; i < 8; i++) {
        const t = 0.02 + i * 0.095, [u, v] = curve(t), a = -2.5 + 5.6 * t + 0.6, l = (i % 2 ? 0.27 : 0.35) * (1 - 0.7 * t) + grow / 2
        leaf(u + l * 0.8 * cos(a), v + l * 0.8 * sin(a), l, a, c)
      }
    }
  })
  // Two rings of blunt petals, dark at the base, around a seeded heart.
  const daisy = (x, y, r, n, { ink, dark, light, heart }, turn = 0) => {
    const petals = g.createRadialGradient(0, 0, r * 0.2, 0, 0, r)
    petals.addColorStop(0, ink)
    petals.addColorStop(0.36, dark)
    petals.addColorStop(0.62, light)
    petals.addColorStop(0.9, light)
    petals.addColorStop(1, dark)
    // Petals differ in length and lean a little, the way they were drawn.
    for (const [long, shift] of [[1, 0], [0.76, 0.5]]) for (let i = 0; i < n; i++) {
      const R = r * long * (0.88 + 0.12 * sin(i * 2.7 + x)), w = R * (2.7 + 0.5 * sin(i * 1.9 + y)) / n
      at(x, y, turn + (i + shift + 0.16 * sin(i * 3.1 + y)) * tau / n, 1, () => {
        g.beginPath()
        g.moveTo(r * 0.14, 0)
        g.bezierCurveTo(R * 0.4, -w * 0.4, R * 0.6, -w, R * 0.86, -w * 0.72)
        g.bezierCurveTo(R * 1.03, -w * 0.5, R * 1.03, w * 0.5, R * 0.86, w * 0.72)
        g.bezierCurveTo(R * 0.6, w, R * 0.4, w * 0.4, r * 0.14, 0)
        g.fillStyle = petals
        g.fill()
        g.strokeStyle = ink
        g.lineWidth = max(1.3, r * 0.017)
        g.stroke()
        line('M' + r * 0.24 + ' 0 L' + R * 0.8 + ' 0 M' + R * 0.45 + ' ' + -w * 0.1 + ' L' + R * 0.76 + ' ' + -w * 0.38 +
          ' M' + R * 0.45 + ' ' + w * 0.1 + ' L' + R * 0.76 + ' ' + w * 0.38, ink + '88', max(0.8, r * 0.009))
      })
    }
    // A broad heart: a ragged ring of pale florets round a dark middle.
    const wide = r * 0.33, middle = g.createRadialGradient(x, y, 0, x, y, wide)
    middle.addColorStop(0, ink)
    middle.addColorStop(0.45, heart)
    middle.addColorStop(1, dark)
    dot(x, y, wide * 1.07, ink)
    dot(x, y, wide, middle)
    const seeds = r > 60 ? 150 : 34
    for (let i = 0; i < seeds; i++) {
      const t = sqrt((i + 0.5) / seeds), q = wide * 1.03 * t, a = i * 2.4
      dot(x + q * cos(a), y + q * sin(a), max(0.9, r * 0.014 * (0.7 + 0.8 * t)), t > 0.55 && i % 2 ? light : ink, max(0.8, r * 0.009), a)
    }
  }
  // A plume: a curved spine with barbs that shorten towards its tip.
  const plume = (x, y, long, turn, bend, c) => at(x, y, turn, 1, () => {
    const curve = t => [long * t, bend * long * t * t]
    ribbon(curve, t => long * 0.03 * (1 - t) + 1, c)
    for (let i = 1; i < 15; i++) for (const s of [-1, 1]) {
      const t = i / 15, [u, v] = curve(t), a = atan2(2 * bend * t, 1) + s * 0.75, l = long * 0.17 * sin(PI * (0.16 + 0.8 * t))
      leaf(u + l * cos(a), v + l * sin(a), l, a, c)
    }
  })
  const maple = (x, y, r, turn, c, edge, vein) => at(x, y, turn, r, () => {
    const lobes = [[0, 1], [0.95, 0.86], [1.95, 0.6], [-1.95, 0.6], [-0.95, 0.86]].sort((a, b) => a[0] - b[0])
    const outline = []
    for (const [a, l] of lobes) for (const [p, q] of [[-0.42, 0.42], [-0.26, 0.74], [-0.13, 0.7], [0, 1], [0.13, 0.7], [0.26, 0.74], [0.42, 0.42]])
      outline.push([q * l * cos(a + p), q * l * sin(a + p)])
    outline.push([-0.2, 0.1], [-0.75, 0.04], [-0.75, -0.04], [-0.2, -0.1])
    poly(outline, c, edge, 0.11)
    for (const [a, l] of lobes) line('M0 0 L' + 0.78 * l * cos(a) + ' ' + 0.78 * l * sin(a), vein, 0.06)
  })
  // Irregular flat stones: the cells around scattered points.
  function* stones(w, h, step, draw) {
    const cols = Math.round(w / step), rows = Math.round(h / step), points = []
    for (let j = -1; j <= rows; j++) for (let i = -1; i <= cols; i++)
      points.push([(i + 0.5 + 0.92 * (rand() - 0.5)) * w / cols, (j + 0.5 + 0.92 * (rand() - 0.5)) * h / rows])
    for (const [i, [x, y]] of points.entries()) {
      if (i % 32 === 31) yield
      let shape = [[x - 2 * step, y - 2 * step], [x + 2 * step, y - 2 * step], [x + 2 * step, y + 2 * step], [x - 2 * step, y + 2 * step]]
      for (const [u, v] of points) {
        const a = u - x, b = v - y, l = a * a + b * b
        if (!l || l > 16 * step * step) continue
        const side = ([p, q]) => (p - x) * a + (q - y) * b - l / 2
        shape = shape.flatMap((p, i) => {
          const q = shape[(i + 1) % shape.length], m = side(p), n = side(q)
          const cut = m * n < 0 ? [[p[0] + (q[0] - p[0]) * m / (m - n), p[1] + (q[1] - p[1]) * m / (m - n)]] : []
          return m <= 0 ? [p, ...cut] : cut
        })
      }
      draw(shape, x, y)
    }
  }
  // Paint strokes for the canvases on the walls.
  const dab = (x, y, w, h, list, n, size = 7) => {
    for (let i = 0; i < n; i++) dot(x + rand() * w, y + rand() * h, size * (0.5 + rand()), pick(list), size * (0.2 + 0.4 * rand()), rand() * 3)
  }
  // Paint over a finished sketch with short strokes in its own colours.
  function* brushed(key, passes = [[11, 5], [6, 3], [4, 2.4]]) {
    const [X, Y, w, h] = cells[key], { data } = g.getImageData(X, Y, w, h)
    g.save()
    g.setTransform(1, 0, 0, 1, X, Y)
    g.lineCap = 'round'
    for (const [long, wide] of passes) for (let i = 0, n = 1.15 * w * h / (long * wide); i < n; i++) {
      if (i % 256 === 255) yield
      const x = rand() * w, y = rand() * h, k = 4 * (floor(y) * w + floor(x)), d = 26 * (rand() - 0.5)
      const a = 1.1 * sin(x * 0.021 + 1.3) + 1.2 * cos(y * 0.026) + 0.9 * (rand() - 0.5), u = long * cos(a) / 2, v = long * sin(a) / 2
      g.strokeStyle = 'rgba(' + [data[k] + d, data[k + 1] + d, data[k + 2] + d].map(q => max(0, min(255, q | 0))) + ',.86)'
      g.lineWidth = wide * (0.6 + 0.7 * rand())
      g.beginPath()
      g.moveTo(x - u, y - v)
      g.quadraticCurveTo(x + v * 0.3, y - u * 0.3, x + u, y + v)
      g.stroke()
    }
    g.restore()
  }
  // Cloth folds and wood both take a fine directional thread.
  const thread = (w, h, across, strength) => {
    for (let i = 0; i < (across ? h : w); i += 2)
      rect(across ? 0 : i, across ? i : 0, across ? w : 1, across ? 1 : h, i % 4 ? 'rgba(0,0,0,' + strength + ')' : 'rgba(255,255,255,' + strength + ')')
  }
  // Varnished veneer: long fine pores over slow bands, with one flame of
  // wider rings up the middle.
  const veneer = (dark, pale) => function* (w, h) {
    for (let i = 0; i < 26; i++) rect(rand() * w, 0, 8 + rand() * 26, h, (i % 2 ? dark : pale) + '12')
    for (let i = 0; i < 9; i++) line('M' + (w / 2 - 74 + i * 7.4) + ' ' + h + ' C' + (w / 2 - 50 + i * 5) + ' ' + h * (0.34 + i * 0.05) + ' ' + (w / 2 + 50 - i * 5) + ' ' + h * (0.34 + i * 0.05) + ' ' + (w / 2 + 74 - i * 7.4) + ' ' + h, dark + '2c', 1.8)
    yield
    for (let i = 0; i < 2600; i++) {
      const x = rand() * w, y = rand() * (h + 80) - 80, l = 14 + rand() * 60, bend = 3 * sin(x * 0.05 + y * 0.01)
      line('M' + x + ' ' + y + ' q' + bend + ' ' + l / 2 + ' 0 ' + l, (i % 3 ? dark : pale) + (i % 3 ? '38' : '24'), 0.7)
    }
  }
  // Draw a cell at its own size, or in the units of a larger design. They wait
  // for `paint`, which does one at a time. A slow drawing can yield on the way.
  const waiting = []
  const cell = (key, base, draw, [W, H] = cells[key].slice(2)) => waiting.push(function* () {
    const [x, y, w, h] = cells[key]
    g.save()
    g.beginPath()
    g.rect(x, y, w, h)
    g.clip()
    g.translate(x, y)
    if (base) rect(0, 0, w, h, base)
    g.scale(w / W, h / H)
    const rest = draw(W, H)
    if (rest) yield* rest
    g.restore()
    yield
  })
  function* paint() {
    for (const drawing of waiting) for (const _ of drawing()) {
      // The browser only notes the strokes down until somebody looks at them.
      // Look after each part, so that they do not all fall due together.
      if (typeof document !== 'undefined') g.getImageData(0, 0, 1, 1)
      yield
    }
  }
  return { rand, pick, rect, dot, line, poly, at, flower, leaf, ribbon, acanthus, daisy, plume, maple, stones, dab, brushed, thread, veneer, cell, paint }
}

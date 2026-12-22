// Drawing kit for the package artwork. Every face is 200 units wide and H tall.
const fonts = {
  plain: 'bold', black: '900', serif: 'bold', script: 'italic bold', slant: 'italic 900',
}
export function pen(c, H) {
  const W = 200
  let seed = 31
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
  function lin(x, y, X, Y, ...colors) {
    const g = c.createLinearGradient(x, y, X, Y)
    colors.forEach((s, i) => g.addColorStop(i / (colors.length - 1), s))
    return g
  }
  function rad(x, y, r, ...colors) {
    const g = c.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.05, x, y, r)
    colors.forEach((s, i) => g.addColorStop(i / (colors.length - 1), s))
    return g
  }
  function paint(fill, edge, weight = 3) {
    if (fill) {
      c.fillStyle = fill
      c.fill()
    }
    if (edge) {
      c.strokeStyle = edge
      c.lineWidth = weight
      c.lineJoin = 'round'
      c.lineCap = 'round'
      c.stroke()
    }
  }
  function rect(x, y, w, h, fill, edge, weight) {
    c.beginPath()
    c.rect(x, y, w, h)
    paint(fill, edge, weight)
  }
  function oval(x, y, rx, ry, fill, angle = 0, edge, weight) {
    c.beginPath()
    c.ellipse(x, y, rx, ry, angle, 0, 2 * Math.PI)
    paint(fill, edge, weight)
  }
  function path(d, fill, edge, weight = 3) {
    const shape = new Path2D(d)
    if (fill) {
      c.fillStyle = fill
      c.fill(shape)
    }
    if (edge) {
      c.strokeStyle = edge
      c.lineWidth = weight
      c.lineJoin = 'round'
      c.lineCap = 'round'
      c.stroke(shape)
    }
  }
  function at(x, y, angle, draw, sx = 1, sy = sx) {
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.scale(sx, sy)
    draw()
    c.restore()
  }
  // Centred lettering. `tall` stretches the letters like condensed type.
  function say(text, x, y, size, fill = '#fff', { font = 'plain', width = 188, edge, weight = 4, tall = 1, tilt = 0, align = 'center' } = {}) {
    at(x, y, tilt, () => {
      c.scale(1, tall)
      const face = font === 'serif' || font === 'script' ? 'Georgia, serif' : font === 'black' ? '"Arial Black", Arial, sans-serif' : 'Arial, sans-serif'
      c.font = fonts[font] + ' ' + size + 'px ' + face
      c.textAlign = align
      if (edge) {
        c.strokeStyle = edge
        c.lineWidth = weight
        c.lineJoin = 'round'
        c.strokeText(text, 0, 0, width)
      }
      c.fillStyle = fill
      c.fillText(text, 0, 0, width)
    })
  }
  // Letters set around a circle, reading clockwise from the top.
  function ring(text, x, y, r, size, fill, spread = Math.PI, start = 0) {
    const n = text.length
    for (let i = 0; i < n; i++) {
      const a = start + (n > 1 ? (i / (n - 1) - 0.5) * spread : 0)
      say(text[i], x + r * Math.sin(a), y - r * Math.cos(a), size, fill, { tilt: a })
    }
  }
  function star(x, y, r, points, fill, inner = 0.45, turn = 0) {
    c.beginPath()
    for (let i = 0; i < points * 2; i++) {
      const a = turn + i * Math.PI / points, size = i % 2 ? r * inner : r
      c.lineTo(x + Math.sin(a) * size, y - Math.cos(a) * size)
    }
    c.closePath()
    paint(fill)
  }
  function snow(x, y, r, color, weight = r * 0.16) {
    for (let i = 0; i < 6; i++) at(x, y, i * Math.PI / 3, () => {
      path(`M0 0 V${-r} M0 ${-r * 0.55} L${-r * 0.3} ${-r * 0.85} M0 ${-r * 0.55} L${r * 0.3} ${-r * 0.85}`, null, color, weight)
    })
  }

  // Illustrations shared by several packets. x and y give the centre.
  const gold = lin(8, 0, 192, 0, '#9c6a24', '#f7d872', '#fff6bd', '#c8923a', '#fbe690', '#a87429')
  const foil = lin(0, 0, 200, H, '#9ba4ac', '#f7fafb', '#b9c1c8', '#fdfefe', '#98a2ab', '#e6ebee')
  function ball(x, y, r, light, mid, dark) {
    oval(x, y, r, r, rad(x, y, r, '#fffbe0', light, mid, dark))
  }
  function leaf(x, y, length, angle, color = '#4c8f2d') {
    at(x, y, angle, () => {
      path(`M0 0 C${length * 0.28} ${-length * 0.34} ${length * 0.8} ${-length * 0.3} ${length} 0 C${length * 0.7} ${length * 0.24} ${length * 0.25} ${length * 0.26} 0 0 Z`, color)
      path(`M0 0 L${length * 0.86} 0`, null, '#ffffff66', length * 0.04)
    })
  }
  function daisy(x, y, r, heart = '#f8c51d', petal = 'white') {
    for (let i = 0; i < 9; i++) at(x, y, i * Math.PI * 2 / 9, () => oval(0, -r * 0.62, r * 0.21, r * 0.4, petal))
    oval(x, y, r * 0.3, r * 0.3, heart)
  }
  function wheat(x, y, h, angle = 0, color = '#e6a823') {
    at(x, y, angle, () => {
      path(`M0 0 V${-h}`, null, color, h * 0.026)
      for (let i = 0; i < 6; i++) for (const s of [-1, 1])
        oval(s * h * 0.075, -h * (0.42 + i * 0.1), h * 0.045, h * 0.092, i % 2 ? color : '#f7cf60', s * 0.45)
      oval(0, -h, h * 0.042, h * 0.1, '#f7cf60')
    })
  }
  function cow(x, y, s, flip = 1, coat = '#a4531f') {
    at(x, y, 0, () => {
      path('M-34 -14 C-42 -2 -38 16 -40 30', null, coat, 3)
      for (const [u, k] of [[-27, 33], [-17, 31], [18, 32], [27, 30]]) path(`M${u - 4} 4 L${u - 3} ${k} H${u + 3} L${u + 5} 2 Z`, '#fff4e4')
      path('M-36 -15 C-22 -23 14 -21 30 -17 L41 -22 C50 -24 57 -16 58 -8 L63 3 C62 9 54 10 50 5 L42 -2 C38 9 30 14 20 13 C6 18 -18 17 -31 12 C-39 6 -40 -8 -36 -15 Z', '#fff8ec', '#4e2a18', 1.6)
      path('M-31 -16 C-20 -22 -8 -18 -9 -8 C-12 4 -25 4 -31 -2 Z', coat)
      path('M5 -19 C18 -21 26 -16 23 -6 C16 1 4 -3 3 -11 Z', coat)
      path('M42 -21 L55 -19 L52 -6 L43 -8 Z', coat)
      path('M43 -21 C36 -27 34 -21 38 -18 Z', coat)
      path('M47 -23 Q47 -31 53 -32 M54 -21 Q59 -27 62 -28', null, '#d8c79c', 2.6)
      oval(52, -11, 1.8, 2.2, '#21130d')
      oval(58, 3, 5, 3.6, '#efb29e')
      oval(-8, 16, 8, 5, '#f0a8a2')
    }, s * flip, s)
  }
  // A wafer cup with ribs and a round scoop, about 84 units tall.
  function cornet(x, y, s, tilt = 0) {
    at(x, y, tilt, () => {
      oval(0, -19, 27, 23, rad(0, -19, 27, '#ffffff', '#fffaf0', '#f1e4cd'))
      for (let i = 0; i < 9; i++) path(`M${-20 + i * 3} ${-31 + (i * 7) % 17} q9 -5 ${12 + i % 3 * 3} 1`, null, '#e3d3b799', 1.2)
      path('M-28 -12 L-19 42 Q0 48 19 42 L28 -12 Q0 -3 -28 -12 Z', lin(-28, 0, 28, 0, '#c97f23', '#f7bf5c', '#ffd88a', '#eaa63f', '#b96e1c'))
      for (const [y1, w] of [[7, 24.5], [24, 21.8]]) path(`M${-w} ${y1} Q0 ${y1 + 7} ${w} ${y1}`, null, '#a7631ccc', 1.8)
      for (const u of [-13, 0, 13]) path(`M${u} ${-5 + Math.abs(u) * -0.1} L${u * 0.72} 44`, null, '#a7631c99', 1.4)
      path('M-30 -16 Q0 -5 30 -16 L29 -9 Q0 2 -29 -9 Z', lin(-28, 0, 28, 0, '#d8902f', '#ffd98b', '#e3a040'))
    }, s)
  }
  function waffle(x, y, w, h, step = 11) {
    c.save()
    c.beginPath()
    c.rect(x, y, w, h)
    c.clip()
    rect(x, y, w, h, '#f3b851')
    for (let i = -Math.ceil(h / step); i < Math.ceil((w + h) / step); i++) {
      path(`M${x + i * step} ${y} l${h} ${h} M${x + i * step} ${y + h} l${h} ${-h}`, null, '#ce8527', step * 0.17)
      path(`M${x + i * step + 1.5} ${y} l${h} ${h}`, null, '#ffe2a0', step * 0.09)
    }
    c.restore()
  }
  function fish(x, y, length, angle = 0, back = '#39607a', belly = '#dfe8ea') {
    at(x, y, angle, () => {
      path('M-46 0 L-62 -14 Q-56 0 -62 14 Z M-8 -14 Q4 -27 18 -15 Z M-2 14 Q6 23 14 13 Z', back)
      path('M-49 0 C-26 -20 22 -23 50 -1 C24 21 -24 18 -49 0 Z', lin(0, -18, 0, 18, back, back, belly, '#ffffff'))
      for (let i = 0; i < 5; i++) path(`M${-30 + i * 13} -7 q6 7 0 14`, null, '#ffffff66', 1.4)
      path('M31 -11 Q25 0 31 10', null, '#00000055', 1.6)
      oval(39, -4, 3, 3, 'white')
      oval(39.5, -4, 1.6, 1.6, '#111')
    }, length / 112)
  }
  function mountains(y, h, near = '#4d7ba6', far = '#a9c8dc') {
    path(`M0 ${y} L28 ${y - h * 0.6} L52 ${y - h * 0.35} L92 ${y - h} L128 ${y - h * 0.42} L158 ${y - h * 0.75} L200 ${y - h * 0.2} V${y} Z`, far)
    path(`M92 ${y - h} L78 ${y - h * 0.72} L88 ${y - h * 0.76} L96 ${y - h * 0.66} L108 ${y - h * 0.68} Z M158 ${y - h * 0.75} L148 ${y - h * 0.57} L160 ${y - h * 0.6} L170 ${y - h * 0.57} Z`, 'white')
    path(`M0 ${y} L20 ${y - h * 0.3} L62 ${y - h * 0.08} L104 ${y - h * 0.4} L150 ${y - h * 0.1} L200 ${y - h * 0.36} V${y} Z`, near)
  }
  function glass(x, y, s, color = '#a64912') {
    // Tea in a metal holder, a railway carriage favourite.
    at(x, y, 0, () => {
      rect(-15, -26, 30, 30, '#ffffff88')
      rect(-14, -18, 28, 26, lin(-14, 0, 14, 0, '#6b2307', color, '#e58a2c', color))
      path('M-17 -4 H17 L14 24 H-14 Z', lin(-17, 0, 17, 0, '#767c82', '#f4f7f8', '#8f979d', '#dfe4e7'))
      path('M17 0 C33 -3 32 20 15 18', null, '#a7afb4', 4)
      for (let i = 0; i < 5; i++) oval(-10 + i * 5, 10, 1.8, 5, '#6d747a')
      rect(-18, 23, 36, 4, '#9ea6ab')
    }, s)
  }
  function choc(x, y, w, h, light = '#7a4322', dark = '#3d1c0d') {
    rect(x, y, w, h, dark)
    const n = Math.max(1, Math.round(w / 22)), m = Math.max(1, Math.round(h / 16))
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++)
      rect(x + i * w / n + 1.5, y + j * h / m + 1.5, w / n - 3, h / m - 3, lin(x, y, x + w, y + h, light, '#5a2d16', light))
  }
  // Hundreds of small marks, one path to a colour so the sheet draws quickly.
  function scatter(n, colors, mark) {
    const paths = colors.map(() => new Path2D())
    for (let i = 0; i < n; i++) mark(paths[i % colors.length])
    colors.forEach((color, i) => {
      c.fillStyle = color
      c.fill(paths[i])
    })
  }
  const specks = (n, y, h, wide, tall, colors) =>
    scatter(n, colors, path => path.rect(rand() * 200, y + rand() * h, wide, tall))
  function grains(x, y, w, h, n, colors, rx, ry) {
    c.save()
    c.beginPath()
    c.rect(x, y, w, h)
    c.clip()
    rect(x, y, w, h, colors[colors.length - 1])
    // Several passes keep dark and light grains on top of one another.
    for (let i = 0; i < 4; i++) scatter(n / 4, colors.slice(0, -1), (path) => {
      const u = x + rand() * w, v = y + rand() * h, a = rand() * 6
      const rw = rx * (0.8 + rand() * 0.4), rh = ry * (0.8 + rand() * 0.4)
      path.moveTo(u + rw * Math.cos(a), v + rw * Math.sin(a))
      path.ellipse(u, v, rw, rh, a, 0, Math.PI * 2)
    })
    c.restore()
  }
  // Clear film over the contents, with the seals and folds of a packet.
  function sealed() {
    for (const y of [0, H - 11]) {
      rect(0, y, 200, 11, '#10182038')
      for (let i = 2; i < 200; i += 4) rect(i, y, 1.4, 11, '#ffffff66')
    }
    for (let i = 0; i < 13; i++) {
      const x = rand() * 200, down = i % 2, l = 18 + rand() * 46
      path(`M${x - 5} ${down ? 11 : H - 11} l5 ${down ? l : -l} l5 ${down ? -l : l} Z`, '#ffffff30')
    }
  }
  function sweet(x, y, s, body, twist = body, tilt = 0) {
    at(x, y, tilt, () => {
      for (const k of [-1, 1]) path(`M${k * 17} 0 L${k * 35} -12 Q${k * 30} 0 ${k * 35} 12 Z`, twist, '#0000002e', 1)
      path('M-20 -10 Q0 -14 20 -10 Q24 0 20 10 Q0 14 -20 10 Q-24 0 -20 -10 Z', body, '#00000033', 1)
      path('M-15 -7 Q0 -10 14 -7', null, '#ffffffa0', 2.4)
    }, s)
  }
  return {
    c, W, H, rand, lin, rad, rect, oval, path, at, say, ring, star, snow, gold, foil, ball, leaf, daisy, wheat,
    cow, cornet, waffle, fish, mountains, glass, choc, specks, grains, sealed, sweet,
  }
}

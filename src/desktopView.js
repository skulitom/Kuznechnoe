// The background of the study computer: a warm day over the lake, painted once.
const { sin, cos, PI, min, max } = Math

export function meadow(g, w, h) {
  let seed = 4127
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const wash = (from, to, stops) => {
    const fill = g.createLinearGradient(0, from, 0, to)
    stops.forEach(([at, c]) => fill.addColorStop(at, c))
    return fill
  }
  const land = (edge, fill) => {
    g.beginPath()
    g.moveTo(-4, h + 4)
    for (let x = -4; x <= w + 4; x += 6) g.lineTo(x, edge(x / w) * h)
    g.lineTo(w + 4, h + 4)
    g.fillStyle = fill
    g.fill()
  }
  g.fillStyle = wash(0, h * 0.62, [[0, '#2f74cf'], [0.45, '#6aa9e8'], [0.85, '#c3e1f5'], [1, '#e9f3ee']])
  g.fillRect(0, 0, w, h)
  // Fair-weather clouds: small heaps on a level, shaded base.
  for (const [x, y, s] of [[0.2, 0.19, 1.1], [0.66, 0.15, 1.4], [0.9, 0.3, 0.8], [0.43, 0.33, 0.6], [0.05, 0.4, 0.55]]) {
    const heaps = Array.from({ length: 5 }, (_, i) => [(i - 2 + 0.7 * (rand() - 0.5)) * 0.075, 0.035 + 0.05 * rand() * (i % 4 ? 1.3 : 0.5)])
    for (const [shade, drop, many] of [['#a9c4dc', 0.006, 150], ['#ffffff', 0, 420]]) for (let i = 0; i < many; i++) {
      const [at, tall] = heaps[(rand() * 5) | 0], lift = rand(), r = h * s * (0.007 + 0.017 * rand())
      const u = x * w + (at + (rand() + rand() - 1) * 0.062 * (1 - 0.55 * lift)) * h * s, v = (y + (drop - lift * tall) * s) * h
      const puff = g.createRadialGradient(u, v, r * 0.2, u, v, r)
      puff.addColorStop(0, shade + (drop ? '40' : '52'))
      puff.addColorStop(1, shade + '00')
      g.fillStyle = puff
      g.fillRect(u - r, v - r, 2 * r, 2 * r)
    }
  }
  // Wooded shores, the lake between them, and pines along the near bank.
  land(x => 0.545 + 0.016 * sin(x * 7 + 1) + 0.006 * sin(x * 31), '#7fa3a6')
  land(x => 0.566 + 0.012 * sin(x * 9 + 3) + 0.005 * sin(x * 47), '#55806f')
  g.fillStyle = wash(h * 0.585, h * 0.7, [[0, '#a9d2ea'], [1, '#4f93c6']])
  g.fillRect(0, h * 0.588, w, h * 0.14)
  g.fillStyle = '#ffffff30'
  for (let i = 0; i < 70; i++) g.fillRect(rand() * w, h * (0.592 + 0.09 * rand()), w * (0.01 + 0.05 * rand()), max(1, h * 0.0016))
  const hill = x => 0.735 - 0.13 * sin((x - 0.18) * 2.7) ** 2 * (x > 0.18 ? 1 : 0.4) + 0.012 * sin(x * 11)
  const pine = (x, y, s) => {
    g.fillStyle = '#5d3d27'
    g.fillRect(x - s * 0.025, y - s * 0.25, s * 0.05, s * 0.27)
    for (let k = 0; k < 5; k++) {
      const t = y - s * (0.16 + k * 0.17), r = s * (0.23 - k * 0.037)
      g.fillStyle = ['#214d31', '#28593a', '#2f6642', '#38744b', '#458457'][k]
      g.beginPath()
      g.moveTo(x - r, t)
      g.quadraticCurveTo(x - r * 0.3, t - s * 0.08, x, t - s * 0.27)
      g.quadraticCurveTo(x + r * 0.3, t - s * 0.08, x + r, t)
      g.quadraticCurveTo(x, t + s * 0.045, x - r, t)
      g.fill()
    }
  }
  for (const [x, s] of [[0.7, 0.17], [0.735, 0.24], [0.79, 0.2], [0.84, 0.29], [0.885, 0.22], [0.93, 0.32], [0.985, 0.26]]) pine(x * w, (hill(x) + 0.012) * h, s * h)
  land(hill, wash(h * 0.6, h, [[0, '#8fcb4f'], [0.4, '#69b03a'], [1, '#3d8429']]))
  // Light lies across the slope in long patches, over short grass.
  for (let i = 0; i < 26; i++) {
    const x = rand(), y = hill(x) + 0.03 + rand() * 0.24, r = w * (0.05 + 0.12 * rand())
    const patch = g.createRadialGradient(0, 0, 0, 0, 0, r), c = i % 3 ? '#c9ef7a' : '#2c6f22'
    patch.addColorStop(0, c + '38')
    patch.addColorStop(1, c + '00')
    g.save()
    g.translate(x * w, y * h)
    g.scale(1, 0.2)
    g.fillStyle = patch
    g.fillRect(-r, -r, 2 * r, 2 * r)
    g.restore()
  }
  g.lineWidth = max(1, h / 900)
  for (let i = 0; i < 5200; i++) {
    const x = rand(), low = hill(x) + 0.008, y = low + (1.02 - low) * rand() ** 0.8, l = h * (0.003 + 0.02 * max(0, y - 0.7))
    g.strokeStyle = ['#d8f58b2e', '#2a681f38', '#a2db5540', '#1f571b2a'][i & 3]
    g.beginPath()
    g.moveTo(x * w, y * h)
    g.lineTo(x * w + l * (rand() - 0.4), y * h - l)
    g.stroke()
  }
  for (let i = 0; i < 260; i++) {
    const x = rand(), y = 0.8 + 0.2 * rand()
    if (y < hill(x) + 0.05) continue
    g.fillStyle = ['#fff', '#ffe16a', '#fff', '#c9a4ec'][i & 3]
    g.fillRect(x * w, y * h, h * 0.0034 * y, h * 0.0034 * y)
  }
  // Pink granite comes up through the grass.
  for (const [x, y, a, b] of [[0.15, 0.93, 0.085, 0.06], [0.235, 0.965, 0.05, 0.036], [0.075, 0.975, 0.055, 0.036]]) {
    const rock = Array.from({ length: 11 }, (_, i) => {
      const q = (i * PI * 2) / 11, r = 0.86 + 0.2 * rand()
      return [x * w + a * h * 1.25 * r * cos(q), y * h + b * h * r * sin(q) * (sin(q) > 0 ? 0.7 : 1.15)]
    })
    g.beginPath()
    rock.forEach(p => g.lineTo(...p))
    g.closePath()
    g.fillStyle = wash((y - b * 1.2) * h, (y + b) * h, [[0, '#e3c6b8'], [0.45, '#b5988d'], [1, '#6b5c58']])
    g.fill()
    g.save()
    g.clip()
    for (let i = 0; i < 260; i++) {
      g.fillStyle = ['#ffffff40', '#5b474440', '#d99c8a4d'][i % 3]
      g.fillRect((x + a * 2 * (rand() - 0.5)) * w, (y + b * 2.4 * (rand() - 0.5)) * h, h * 0.004, h * 0.003)
    }
    g.restore()
  }
}

// Fill the screen with a picture without stretching it.
export function cover(g, image, w, h) {
  const k = max(w / image.width, h / image.height), a = image.width * k, b = image.height * k
  g.drawImage(image, (w - a) / 2, (h - b) / 2, a, b)
}
// Keep a window's name bar within reach.
export const within = (x, y, w, wide, tall) => [min(max(x, 60 - w), wide - 60), min(max(y, 0), max(0, tall - 26))]

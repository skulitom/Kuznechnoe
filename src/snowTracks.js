import { away } from './sheet.js'

// World metres on the north shore. The ice and sand share this imprint so
// tracks continue through the waterline without a second sheet of geometry.
// Red marks lost snow, green marks displaced snow and blue is exposed ice.
const scale = 20
export const snowTracks = surface => away(surface, 'snowTracks')(86 * scale, 72 * scale, (ctx, width, height) => {
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, width, height)
  ctx.scale(scale, scale)
  ctx.translate(854, 1560)
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineCap = 'round'
  let seed = 13357
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const mark = (x, z, rx, rz, turn, color) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.ellipse(x, z, rx, rz, turn, 0, Math.PI * 2)
    ctx.fill()
  }
  // A pair of tyre tracks from the gate curves around the court and
  // turns back along the clearing, keeping clear of both changing huts.
  for (const side of [-0.76, 0.76]) {
    ctx.beginPath()
    ctx.moveTo(-808 + side, -1557)
    ctx.bezierCurveTo(-810 + side, -1548, -817 + side, -1543, -819 + side, -1538)
    ctx.bezierCurveTo(-821 + side, -1533 - side, -826 - side, -1532 - side, -826 - side, -1537)
    ctx.bezierCurveTo(-826 - side, -1544, -827 - side, -1551, -829 - side, -1562)
    ctx.lineWidth = 0.23
    ctx.strokeStyle = '#230000'
    ctx.stroke()
    ctx.lineWidth = 0.145
    ctx.setLineDash([0.045, 0.074])
    ctx.strokeStyle = '#250000'
    ctx.stroke()
    ctx.setLineDash([])
  }
  // Several passes between the bare posts. Offset the edges of each rut
  // along the normal to the bend so the tracks don't widen on the turn.
  for (const offset of [-0.47, -0.28, 0.27, 0.45]) {
    for (let i = 0; i < 390; i++) {
      const t = i * 0.006 - 0.95
      const r = 6.62 + offset + 0.043 * Math.cos(5 * t) + 0.036 * rand()
      const x = -820.38 + r * Math.sin(t), z = -1529.71 - r * Math.cos(t)
      const edge = Math.cos(9 * t + 3 * offset) + Math.sin(34 * t) > 0.44
      mark(x, z, 0.065, 0.083, t, '#001000')
      mark(x, z, 0.044, 0.028, t, edge ? '#3d0000' : '#1d0000')
      if (rand() < 0.64) mark(x, z, 0.026, 0.069, t + 0.41, '#1f0000')
    }
  }
  // Alternating boots with an irregular stride and a rim of kicked snow.
  const boot = (u, v, turn) => {
    mark(u + 0.035, v - 0.04, 0.15, 0.081, turn, '#002800')
    mark(u, v, 0.103, 0.05, turn, rand() > 0.85 ? '#640000' : '#350000')
    mark(u - 0.103 * Math.cos(turn), v - 0.103 * Math.sin(turn), 0.049, 0.046, turn, '#380000')
  }
  for (let n = 0; n < 27; n++) {
    let x = n < 12 ? -806.5 + rand() * 3 : -844 + rand() * 55
    let z = n < 12 ? -1518 + rand() * 2 : -1521 - rand() * 6
    let a = n < 6 ? -1.8 + rand() * 0.5 : rand() * 6.28
    for (let i = 0; i < 52; i++) {
      const side = i % 2 ? 1 : -1
      const stride = 0.43 + rand() * 0.27
      a += (rand() - 0.5) * 0.38
      x += Math.cos(a) * stride
      z += Math.sin(a) * stride
      const turn = a + side * (0.12 + rand() * 0.24)
      const u = x - side * Math.sin(a) * 0.118
      const v = z + side * Math.cos(a) * 0.118
      boot(u, v, turn)
    }
  }
  // Overlapping skate cuts out from the water's edge.
  for (let i = 0; i < 156; i++) {
    const x = -806 + (rand() - 0.5) * 27
    const z = -1514 + rand() * 16
    const start = rand() * 6.28
    ctx.beginPath()
    ctx.ellipse(x, z, 0.6 + rand() * 4.3, 0.8 + rand() * 5.9, start, start, start + 0.24 + rand() * 1.17)
    ctx.lineWidth = 0.02 + rand() * 0.039
    ctx.strokeStyle = '#730023'
    ctx.stroke()
  }
  // Wind-scoured ice narrows and breaks up toward open water.
  for (let i = 0; i < 80; i++) {
    const t = i / 80
    mark(-789.1 - 1.6 * t + .24 * Math.sin(11 * t), -1516.3 + 10.5 * t,
      .35 + .56 * Math.sin(Math.PI * t), .31, -.11, '#000019')
  }
  for (let i = 0; i < 185; i++) {
    const x = -806.7 + (rand() + rand() - 1) * 1.8
    mark(x, -1516.26 + rand() * 0.74, 0.026 + rand() * 0.12, 0.05, rand() * 6, '#350041')
  }
  // Tracks fan out from the vehicle gate, passing to the west of the net.
  for (let j = 0; j < 11; j++) {
    const start = -807.6 + (rand() - 0.5) * 3
    const a = 1.97 + rand() * 0.2
    for (let d = rand(), foot = 1; d < 29; d += 0.47 + rand() * 0.28, foot *= -1) {
      const x = start + d * Math.cos(a) + 0.28 * Math.sin(d * 0.49 + j)
      const z = -1556 + d * Math.sin(a)
      boot(x + foot * 0.104, z + foot * 0.05, a + foot * rand() * 0.32)
    }
  }
  // Sand scuffed through the thin cover, clustered around the court.
  for (let i = 0; i < 520; i++) {
    const x = -816 + (rand() + rand() - 1) * 28
    const z = -1534 + (rand() + rand() - 1) * 18
    const a = rand() * Math.PI
    for (let j = 0; j < 14; j++) {
      const u = rand() * 0.76, v = rand() * 0.22
      mark(x + u * Math.cos(a) - v * Math.sin(a), z + u * Math.sin(a) + v * Math.cos(a),
        0.018 + rand() ** 3 * 0.11, 0.009 + rand() * 0.042, a, j % 3 ? '#470000' : '#003500')
    }
  }
  // Narrow paired runners curve away from the beach. A few broken
  // sections let the softer boot prints and the darker skate cuts cross.
  for (const side of [-0.24, 0.24]) {
    for (let i = 0; i < 370; i++) {
      const d = i * 0.051
      const x = -808.1 + d
      const z = -1515.49 + side + 0.13 * d + 0.22 * Math.sin(0.62 * d) + 0.035 * rand()
      if (rand() < 0.11) continue
      mark(x, z, 0.071, 0.036, 0.13, '#1a0012')
      mark(x, z + 0.069, 0.081, 0.048, 0.13, '#002500')
    }
  }
  // Sand kicked out onto the ice and under the net posts. Keep the
  // clusters small enough to show individual grains between the ruts.
  for (const [a, b, w, d, count] of [
    [-807.9, -1517.4, 4.1, 2.1, 133],
    [-818.8, -1516.8, 5.7, 1.8, 65],
    [-815, -1539.77, 0.69, 0.66, 41],
    [-819.8, -1531.83, 0.81, 0.67, 38],
    [-816, -1537.4, 7.8, 5.2, 138],
    [-814, -1545.2, 8.1, 7.8, 159],
  ]) {
    for (let i = 0; i < count; i++) {
      const x = a + (rand() - rand()) * w, z = b + (rand() - rand()) * d
      for (let j = 0; j < 12; j++) {
        const r = 0.017 + 0.045 * rand() ** 2
        mark(x + (rand() - 0.5) * 0.56, z + (rand() - 0.5) * 0.46,
          r * 1.34, r, rand() * 6.28, j % 5 ? '#720000' : '#003800')
      }
    }
  }
}, { upright: true })

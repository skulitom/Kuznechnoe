import { away } from './sheet.js'

const tau = Math.PI * 2
const sequence = seed => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
// Size, number and opacity of the flecks in the granite.
const flecks = [
  [15, 3600, 0.32],
  [5, 28000, 0.73],
  [1.6, 89000, 0.85],
]
// White quartz, dark mica and feldspar. Run the same mineral grain around
// both the turned pieces and the split faces, at real-world scale.
export function granite(surface, seed) {
  const rand = sequence(seed)
  return away(surface, 'granite', seed)(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#ae8279'
    ctx.fillRect(0, 0, w, h)
    for (const [size, count, alpha] of flecks) {
      ctx.globalAlpha = alpha
      for (let i = 0; i < count; i++) {
        const r = (0.27 + 0.8 * rand()) * size,
          x = w * rand(),
          y = h * rand()
        ctx.fillStyle = [
          '#282626',
          '#4a3d39',
          '#d4c4b9',
          '#fff1d8',
          '#946963',
          '#955b4b',
          '#c88b75',
          '#ad9991',
        ][Math.floor(8 * rand())]
        ctx.beginPath()
        ctx.moveTo(x - r, y + r * 0.2)
        ctx.lineTo(x - r * 0.45, y - r * 0.62)
        ctx.lineTo(x + r * 0.87, y - r * 0.57)
        ctx.lineTo(x + r * 0.42, y + r * 0.46)
        ctx.lineTo(x - r * 0.17, y + r * 0.68)
        ctx.fill()
      }
    }
  })
}
// The beds are almost entirely covered with overlapping wet leaves by late
// autumn. Tile the flattened layer under the separate curled leaves so that
// the distant bed stays full without drawing thousands of extra triangles.
export function leafMat(surface, seed) {
  const rand = sequence(seed)
  return away(surface, 'leafMat', seed)(512, 512, (ctx, w) => {
    ctx.fillStyle = '#442f23'
    ctx.fillRect(0, 0, w, w)
    const palette = ['#9d734f', '#996041', '#765640', '#b5895e', '#ac7a4d', '#634336', '#80674f', '#845438']
    const leaf = new Path2D('M0 1L-.21 .64L-.49 .65L-.405 .34L-.78 .245L-.51 -.13L-.71 -.38L-.3 -.38L0 -1L.24 -.44L.65 -.51L.55 -.17L.83 -.03L.48 .26L.62 .63L.21 .52Z')
    // The side of the leaf in shade.
    const half = new Path2D('M0 1L0 -1L.24 -.44L.65 -.51L.55 -.17L.83 -.03L.48 .26L.62 .63L.21 .52Z')
    for (let i = 0; i < 2210; i++) {
      const x = rand() * w, y = rand() * w, r = 7 + rand() * 13
      const a = tau * rand(), c = r * Math.cos(a), s = r * Math.sin(a)
      const tint = palette[Math.floor(rand() * palette.length)]
      for (const dx of [0, x < w / 2 ? w : -w]) {
        if (dx && Math.abs(x - w / 2) < w / 2 - 25) continue
        for (const dy of [0, y < w / 2 ? w : -w]) {
          if (dy && Math.abs(y - w / 2) < w / 2 - 25) continue
          ctx.setTransform(c, s, -s, c, x + dx, y + dy + 2)
          ctx.fillStyle = '#1a0f0b80'
          ctx.fill(leaf)
          ctx.setTransform(c, s, -s, c, x + dx, y + dy)
          ctx.fillStyle = tint
          ctx.fill(leaf)
          ctx.fillStyle = '#2e140e3b'
          ctx.fill(half)
          ctx.fillStyle = '#ffdc9b6e'
          ctx.fillRect(-0.023, -0.89, 0.046, 1.92)
        }
      }
    }
    ctx.resetTransform()
    for (let i = 0; i < 14000; i++) {
      ctx.fillStyle = i % 2 ? '#fff2d322' : '#150e0a3d'
      ctx.fillRect(rand() * w, rand() * w, 1.4, 1.4)
    }
  })
}

// V follows the profile from the foot upwards. Concentrate chips along
// the rolled edge and use a darker green band down by the wet paving.
export function planterPaint(surface, seed) {
  const rand = sequence(seed)
  return away(surface, 'planterPaint', seed)(512, 512, (ctx, w) => {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, w)
    for (let i = 0; i < 590; i++) {
      const x = w * rand(), v = i < 115 ? 0.415 + rand() * 0.061 : 0.052 + 0.365 * rand()
      ctx.fillStyle = v < 0.17 ? '#494d26aa' : '#cbbfaeaa'
      for (let j = 0; j < 12; j++) {
        const r = 1 + 4.5 * rand()
        ctx.fillRect(x + Math.cos(j) * r, (1 - v) * w + Math.sin(j) * r, 0.35 * r, 0.66 * r)
      }
    }
    for (let i = 0; i < 18000; i++) {
      ctx.fillStyle = i % 2 ? '#f0ebe71c' : '#15131243'
      ctx.fillRect(rand() * w, rand() * w, 1.2, 2)
    }
  })
}

// How many random numbers each painter takes. The court carries on after them.
export const numbers = new Map([
  [granite, 4 * flecks.reduce((n, [, count]) => n + count, 0)],
  [leafMat, 5 * 2210 + 2 * 14000],
  [planterPaint, 14 * 590 + 2 * 18000],
])

import { away } from './sheet.js'

// A soft mask in lot coordinates blends the irregular worn forecourt and
// two entries into the verge. Red is coverage, green is the packed surface.
export function driveMask(surface) {
  return away(surface, 'driveMask')(896, 512, (g) => {
    g.fillStyle = 'black'
    g.fillRect(0, 0, 896, 512)
    g.setTransform(16, 0, 0, -16, 24 * 16, 27 * 16)
    g.lineCap = 'round'
    g.lineJoin = 'round'
    function path(width, stroke, xy) {
      g.strokeStyle = stroke
      g.lineWidth = width
      g.beginPath()
      for (const [x, z] of xy) g.lineTo(x, z)
      g.stroke()
    }
    const forecourt = [
      [-18, 13.7],
      [-8, 13.5],
      [6, 13],
      [14, 12.9],
      [18.5, 11.9],
      [22, 8],
      [22.5, 3],
    ]
    const north = [
      [14, 13],
      [19, 14.6],
      [23, 18.4],
      [25, 22],
    ]
    const south = [
      [-2, 13],
      [-8, 14.5],
      [-14, 17],
      [-15, 21],
      [-14, 25],
    ]
    g.filter = 'blur(9px)'
    for (const [d, w] of [
      [forecourt, 7.5],
      [north, 5],
      [south, 5.9],
      [[-4.85, 4.85].map((u) => [u, 12]), 6.4],
    ])
      path(w, '#ff5400', d)
    for (const u of [-4.85, 4.85])
      path(2.7, '#ff8400', [
        [u, 12],
        [u, 8.3],
      ])
    g.filter = 'blur(3px)'
    for (const d of [forecourt, north, south]) {
      path(2.92, '#ff8c00', d)
      for (const dir of [-1, 1]) {
        const line = d.map(([u, w], j) => {
          const a = d[Math.max(j - 1, 0)],
            b = d[Math.min(j + 1, d.length - 1)]
          const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
          return [u - dir * 0.83 * Math.sin(angle), w + dir * 0.83 * Math.cos(angle)]
        })
        path(0.31, '#ffeb00', line)
      }
    }
  })
}

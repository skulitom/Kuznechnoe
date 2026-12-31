import * as T from 'three'

// A shallow moulded pocket under taut film, pressed all the way around a
// rounded flange. The label runs continuously across the pocket and the seal.
// Each ring gives the half width, half height, front depth and corner radius.
const tray = [
  [.383, .355, .472, .064],
  [.413, .39, .361, .069],
  [.443, .427, .042, .075],
  [.496, .5, .057, .052],
  [.496, .5, -.012, .052],
  [.443, .427, -.009, .075],
  [.415, .392, -.402, .069],
  [.394, .367, -.477, .064],
]
// Preserve the flange and the seal height when a purchase exposes the next row.
const behind = [tray[0], tray[3], tray[7]]

export function chilledPack(segments = 2) {
  const rings = segments === 1 ? behind : tray, steps = segments + 1, count = steps * 4
  const positions = [], uv = [], colors = [], index = []
  function point(x, y, z, light) {
    positions.push(x, .5 + y, z)
    uv.push(.5 + x, .5 + y)
    colors.push(light, light, light)
  }
  point(0, 0, .5, 1)
  for (const [r, [w, h, z, edge]] of rings.entries()) {
    for (let i = 0; i < count; i++) {
      const quadrant = Math.floor(i / steps)
      const a = Math.PI / 2 * (quadrant + (i % steps) / segments)
      const x = (quadrant % 3 === 0 ? 1 : -1) * (w - edge) + edge * Math.cos(a)
      const y = (quadrant < 2 ? 1 : -1) * (h - edge * 1.35) + edge * 1.35 * Math.sin(a)
      const seam = w > .48
      const light = seam ? .93 : (w < .4 ? .97 : .75) + .16 * y
      point(x, y, z, light)
      const j = r * count + 1, b = j + i, c = j + (i + 1) % count
      if (r === 0) index.push(0, b, c)
      else index.push(b - count, b, c, b - count, c, c - count)
      if (r === rings.length - 1) index.push(1 + count * rings.length, c, b)
    }
  }
  point(0, 0, -.5, .88)
  const g = new T.BufferGeometry()
  g.setIndex(index)
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return g
}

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

function corner(i, segments, w, h, edge, ratio) {
  const steps = segments + 1, quadrant = Math.floor(i / steps)
  const a = Math.PI / 2 * (quadrant + (i % steps) / segments)
  return [
    (quadrant % 3 === 0 ? 1 : -1) * (w - edge) + edge * Math.cos(a),
    (quadrant < 2 ? 1 : -1) * (h - edge * ratio) + edge * ratio * Math.sin(a),
  ]
}

export function chilledPack(segments = 2) {
  const rings = segments === 1 ? behind : tray, count = (segments + 1) * 4
  const positions = [], uv = [], colors = [], index = []
  function point(x, y, z, light) {
    positions.push(x, .5 + y, z)
    uv.push(.5 + x, .5 + y)
    colors.push(light, light, light)
  }
  point(0, 0, .5, 1)
  for (const [r, [w, h, z, edge]] of rings.entries()) {
    for (let i = 0; i < count; i++) {
      const [x, y] = corner(i, segments, w, h, edge, 1.35)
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
  return packageGeometry(positions, uv, colors, index)
}

function packageGeometry(positions, uv, colors, index) {
  const g = new T.BufferGeometry()
  g.setIndex(index)
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return g
}

// Instant noodles stand with the printed seal outwards. The rigid tray
// tapers towards the back and the rolled lip projects beyond its sides.
export function noodleTray(segments = 2, open = false) {
  const positions = [], uv = [], colors = [], index = [], count = 4 * (segments + 1)
  function point(x, y, z, light, u = .018, v = .98) {
    positions.push(x, y, z)
    uv.push(u, v)
    colors.push(light, light, light)
  }
  function ring(w, h, z, edge, light, print = false) {
    const start = positions.length / 3
    for (let i = 0; i < count; i++) {
      const [x, y] = corner(i, segments, w, h, edge, 1.56)
      if (print) point(x, .5 + y, z, 1 + .16 * y, .5 + x, .5 + y)
      else point(x, .5 + y, z, light + .14 * y)
    }
    return start
  }
  function rim(first, second) {
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count
      index.push(first + i, second + i, second + j, first + i, second + j, first + j)
    }
  }
  function fill(first, front) {
    for (let i = 2; i < count; i++)
      index.push(first, first + (front ? i - 1 : i), first + (front ? i : i - 1))
  }
  const lip = ring(.5, .5, .49, .087, 1.02)
  const edge = ring(.498, .497, .414, .087, .82)
  const shoulder = ring(.464, .442, .386, .078, .55)
  const base = ring(.408, .36, -.5, .072, .79)
  rim(lip, edge)
  rim(edge, shoulder)
  rim(shoulder, base)
  fill(base, false)
  if (!open) fill(ring(.5, .5, .49, .087, 1, true), true)
  else {
    rim(ring(.441, .408, .49, .075, 1), lip)
    // Fold the top half of the seal down over the front. Its silver
    // underside and the inside of the tray share the same back material.
    const rows = [
      [.015, .496, .426, .015], [.044, .496, .466, .044], [.118, .496, .488, .118],
      [.5, .496, .488, .5], [.542, .52, .488, .548], [.57, .586, .488, .587],
      [.57, .661, .488, .626], [.55, .71, .488, .66], [.45, .76, .488, .766],
      [.342, .725, .488, .88], [.284, .691, .464, .95], [.261, .665, .418, .99],
    ]
    for (const [i, [y, z, w, v]] of rows.entries()) {
      const n = positions.length / 3
      for (const sign of [-1, 1]) point(sign * w, y, z, 1, .5 + sign * w, v)
      if (i) index.push(n - 2, n - 1, n, n, n - 1, n + 1)
    }
  }
  const g = packageGeometry(positions, uv, colors, index)
  g.computeVertexNormals()
  return g
}

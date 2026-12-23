import * as T from 'three'

const { sin, cos, PI, abs, hypot, min, max } = Math

// Turned, stuffed and hanging shapes shared by the rooms of the flat. Each
// one is a smooth sheet in the same coordinates as the boxes around it.
export function softShapes({ sheet, print, rod, oval }) {
  const glaze = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const clear = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, transparent: true, opacity: 0.32, depthWrite: false })

  // Spin a profile of [radius, height] pairs, listed from the top down.
  // `key` covers it in a print, `size` metres to a repeat.
  function lathe(x, y, d, profile, color, { glass, stretch = 1, segments = 20, key, size } = {}) {
    const [map, uv] = key ? print(key) : [glass ? clear : glaze]
    sheet(map, profile.map(([r, h]) => Array.from({ length: segments + 1 }, (_, i) => {
      const a = (i * 2 * PI) / segments
      return [x + r * sin(a), y + h, d - r * stretch * cos(a)]
    })), { uv, color, closed: true, size })
  }
  // Polished metal mirrors the ceiling, a dark line of wall and the floor.
  const shine = up => {
    const steps = [[-1, 0.7], [-0.6, 0.86], [-0.15, 0.5], [0.12, 0.62], [0.42, 1.24], [0.72, 1.5], [1, 1.12]]
    const i = max(1, steps.findIndex(([h]) => h >= up - 1e-6)), [a, p] = steps[i - 1], [b, q] = steps[i]
    return p + ((q - p) * (up - a)) / (b - a)
  }
  // A bent pipe or hose through a list of points. A spout has a radius for
  // each of them. `key` covers it in cloth, and `flat` presses it like an ear.
  function tube(points, r, color, { segments = 9, metal, key, size, flat = 1 } = {}) {
    const [map, uv] = key ? print(key) : [glaze]
    const unit = v => { const l = hypot(...v) || 1; return v.map(q => q / l) }
    const cross = ([a, b, c], [p, q, s]) => [b * s - c * q, c * p - a * s, a * q - b * p]
    const tones = []
    let side
    const rows = points.map(([x, y, d], i) => {
      const a = points[max(0, i - 1)], b = points[min(points.length - 1, i + 1)]
      const along = unit(b.map((v, j) => v - a[j]))
      // Carry the last direction round the bend, so the pipe does not twist.
      side ??= abs(along[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]
      const over = unit(cross(along, side))
      side = unit(cross(over, along))
      tones.push(Array.from({ length: segments + 1 }, (_, j) => shine(side[1] * cos((j * 2 * PI) / segments) + over[1] * sin((j * 2 * PI) / segments))))
      return Array.from({ length: segments + 1 }, (_, j) => {
        const q = (j * 2 * PI) / segments
        return [x, y, d].map((v, k) => v + (r[i] ?? r) * (side[k] * cos(q) + flat * over[k] * sin(q)))
      })
    })
    sheet(map, rows, { uv, size, color, closed: true, shade: metal && ((i, j) => tones[i][j]) })
  }
  // An oval board: tops of tables, shelves, stands and stools.
  const board = (x, y, d, rx, rd, h, color, segments = 28) =>
    lathe(x, y, d, [[0, h / 2], [rx - 0.004, h / 2], [rx, h / 2 - 0.004], [rx, -h / 2], [0, -h / 2]], color, { stretch: rd / rx, segments })

  // A stuffed cushion facing (nx, nd), leaning back from its lower edge.
  function cushion(key, x, y, d, w, h, thick, nx, nd, { lean = 0, roll = 0, back, tint = 0xffffff, plump = 4, rope } = {}) {
    const n = 10, c = cos(lean), s = sin(lean)
    const point = (i, j, face) => {
      const u = (2 * j) / n - 1, v = 1 - (2 * i) / n
      const bulge = ((1 - abs(u) ** plump) * (1 - abs(v) ** plump)) ** 0.6 * thick / 2
      // Plump pillows also draw their corners in.
      const pinch = 1 - 0.05 * (1 - abs(u * v)), round = plump < 4 ? 0.13 : 0.03
      const a = (u * (1 - round * v ** 4) * pinch * w) / 2, b = (v * (1 - round * u ** 4) * pinch * h) / 2
      const p = a * cos(roll) - b * sin(roll), q = a * sin(roll) + b * cos(roll)
      const out = face * bulge * c - q * s
      return [x - p * nd + out * nx, y + q * c + face * bulge * s, d + p * nx + out * nd]
    }
    for (const face of [1, -1]) {
      const [map, uv] = key ? print(face > 0 || !back ? key : back) : [glaze, [0, 0, 1, 1]]
      const rows = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => point(i, face > 0 ? j : n - j, face)))
      const soft = q => 1 - abs((2 * q) / n - 1) ** 3
      sheet(map, rows, { uv, color: tint, shade: (i, j) => 0.74 + 0.3 * (soft(i) * soft(j)) ** 0.5 })
    }
    // A twisted cord is sewn along the seam.
    if (rope) for (const side of [0, 1, 2, 3])
      tube(Array.from({ length: n + 1 }, (_, i) => side < 2 ? point(side * n, i, 1) : point(i, (side - 2) * n, 1)), 0.0065, rope, { segments: 6 })
  }

  // A padded top, softly rounded over all four edges. `skirt` hangs below.
  function pad(key, x, y, d, w, l, rise, { skirt = 0, tint = 0xffffff, turn = false, wrinkle = 0, size } = {}) {
    const [map, uv] = print(key)
    const line = (n, size) => {
      const list = Array.from({ length: n + 1 }, (_, i) => [size * (i / n - 0.5), 0])
      return skirt ? [[-size / 2 - 0.012, skirt], ...list, [size / 2 + 0.012, skirt]] : list
    }
    // A print that repeats needs a few points for every repeat.
    const fine = n => size ? max(12, 4 * Math.ceil(n / size)) : 12
    const us = line(fine(turn ? l : w), turn ? l : w), vs = line(fine(turn ? w : l), turn ? w : l)
    const swell = (t, size) => (1 - min(1, abs((2 * t) / size)) ** 6) ** 0.5
    sheet(map, vs.map(([v, q], i) => us.map(([u, r], j) => {
      const h = y + rise * swell(u, turn ? l : w) * swell(v, turn ? w : l) - max(q, r) + wrinkle * (sin(i * 2.3 + j * 1.1) + cos(j * 1.9 - i))
      // Row 0 is the far edge for someone looking along +d.
      return turn ? [x - v, h, d - u] : [x + u, h, d - v]
    })), { uv, color: tint, size })
  }
  // A printed block, keeping the scale of the cloth or grain on every side.
  // Wood grain always runs along the longer side of each face.
  function block(key, x, y, d, w, h, l, { size = 0.9, tint = 0xffffff, shift = 0, upright = false } = {}) {
    const [map, uv] = print(key), start = ((shift * 0.37) % 1 + 1) % 1
    const side = ([a, b, c], [p, q, s], [u, v, t], wide, tall) => {
      // Break the face where the pattern turns around.
      const stops = n => [...Array.from({ length: Math.ceil(n / size - 1e-6) }, (_, i) => i * size), n]
      const rows = stops(tall).map(g => stops(wide).map(f => [a + p * f + u * g, b + q * f + v * g, c + s * f + t * g]))
      const swap = (key === 'walnut' || key === 'teak') && wide > tall && !upright
      const cut = size > 0.6 && max(wide, tall) < size * 0.6 ? start * 0.4 : 0
      sheet(map, rows, { uv: [uv[0] + uv[2] * cut, uv[1], uv[2] * (1 - cut), uv[3]], color: tint, size, swap })
    }
    const [a, b, c, e] = [x - w / 2, x + w / 2, d - l / 2, d + l / 2], t = y + h / 2, down = [0, -1, 0]
    side([b, t, c], [0, 0, 1], down, l, h)
    side([a, t, e], [0, 0, -1], down, l, h)
    side([b, t, e], [-1, 0, 0], down, w, h)
    side([a, t, c], [1, 0, 0], down, w, h)
    side([a, t, e], [1, 0, 0], [0, 0, -1], w, l)
  }
  // A padded back seen from the room, like a drape. It is stitched into upright
  // channels, or buttoned down in diamonds when it has `rows`.
  function quilt(key, [x, d], [X, D], top, bottom, rise, { columns, rows = 0, lean = 0, tint = 0xffffff, size = 0.9 } = {}) {
    const [map, uv] = print(key), length = hypot(X - x, D - d), ax = (X - x) / length, ad = (D - d) / length
    const n = columns * 6, m = rows ? rows * 6 : 6
    const swell = (i, j) => {
      const u = (j / n) * columns, v = (i / m) * rows
      const plump = rows ? abs(sin(PI * (u + v)) * sin(PI * (u - v))) ** 0.4 : abs(sin(PI * u)) ** 0.55
      return plump * (1 - abs((2 * i) / m - 1) ** 5)
    }
    sheet(map, Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => {
      const q = (length * j) / n, out = rise * swell(i, j) + (lean * i) / m
      return [x + ax * q + ad * out, top + ((bottom - top) * i) / m, d + ad * q - ax * out]
    })), { uv, color: tint, size, shade: (i, j) => 0.7 + 0.36 * swell(i, j) })
  }
  // A round bolster between two points, closed at both ends.
  function bolster(key, [x, d], [X, D], y, r, { tint = 0xffffff, flat = 1, size = 0.9 } = {}) {
    const [map, uv] = print(key)
    const length = hypot(X - x, D - d), ax = (X - x) / length, ad = (D - d) / length
    const ring = (q, k) => Array.from({ length: 17 }, (_, j) => {
      const a = (j / 16) * 2 * PI
      return [x + ax * length * q + ad * r * k * sin(a), y + r * k * flat * cos(a), d + ad * length * q - ax * r * k * sin(a)]
    })
    const n = Math.ceil((length / size) * 4)
    const middle = Array.from({ length: n - 1 }, (_, i) => ring((i + 1) / n, 1))
    sheet(map, [ring(0, 0.02), ring(0, 0.9), ring(0.012, 1), ...middle, ring(0.988, 1), ring(1, 0.9), ring(1, 0.02)], { uv, color: tint, closed: true, size })
  }

  // Gathered cloth from one end of a rail to the other, seen from the room.
  function drape(key, [x, d], [X, D], top, bottom, { folds = 6, depth = 0.034, part = [0, 1], tint = 0xffffff, map, flare = 0.04, hem = 0, loose = 0 } = {}) {
    const [cloth, [u, v, w, h]] = print(key)
    const length = hypot(X - x, D - d), ax = (X - x) / length, ad = (D - d) / length
    const n = folds * 8, levels = [0, 0.03, 0.35, 0.7, 1]
    // A `loose` cloth bunches into deep folds with smoother stretches between.
    const wave = (j, t) => sin((j / 8) * 2 * PI + (0.8 + 1.5 * loose) * sin(j * 0.21 + loose) + t * 0.3) * (1 - 0.42 * loose * (1 + sin(j * 0.17 + 2 * loose)))
    const rows = levels.map(t => Array.from({ length: n + 1 }, (_, j) => {
      const q = j / n, swing = depth * (0.55 + 0.45 * t) * wave(j, t)
      const run = length * (q + (q - 0.5) * flare * t)
      // The front of a rail running along +x faces the smaller depths.
      return [x + ax * run + ad * swing, top + (bottom - top) * t + hem * t * wave(j, 1), d + ad * run - ax * swing]
    }))
    sheet(map || cloth, rows, { uv: [u + part[0] * w, v, (part[1] - part[0]) * w, h], color: tint,
      shade: (i, j) => 0.86 + 0.17 * wave(j, levels[i]) })
  }

  // A leafy twig that starts at a point, heads along (out, up) at the given
  // angle and bends down under its own weight. `keep` holds it off the walls.
  function twig(key, [x, y, d], angle, { long, wide, up = 0, droop = 0, roll = 0, tint, keep = p => p }) {
    const [map, uv] = print(key), c = cos(angle), s = sin(angle), n = 6
    sheet(map, [-0.5, 0, 0.5].map(v => Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n, bend = up - droop * t, run = long * t
      const out = run * cos((up + bend) / 2), rise = run * sin((up + bend) / 2)
      const side = v * wide, lift = abs(v) * -0.12 * wide
      return keep([x + out * c - side * s * cos(roll), y + rise + side * sin(roll) + lift, d + out * s + side * c * cos(roll)])
    })), { uv, color: tint, shade: () => 1.12 })
  }

  // A tall ficus: a few thin trunks twisting together, hung all the way up
  // with drooping twigs. `limits` are the walls around it, along x and d.
  const greens = [0xffffff, 0xe6efd8, 0xf6ffe6, 0xd3dfc6]
  function ficus(x, y, d, height, spread, { from = 0.2, count = 84, lean = [0, 0], limits, stems = 3, broad = 0.72, tints = greens } = {}) {
    let seed = 31 + count
    const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
    const keep = ([u, v, w]) => {
      const [[l, r], [a, b]] = limits ?? [[-9, 9], [-9, 9]]
      return [min(r, max(l, u)), min(2.62, v), min(b, max(a, w))]
    }
    const stem = (k, t) => keep([x + lean[0] * t + (0.02 + 0.14 * spread * t) * cos(k * 2.1) + 0.03 * sin(t * 5 + k * 2) * t,
      y + height * (1 - 0.13 * k) * t, d + lean[1] * t + (0.02 + 0.14 * spread * t) * sin(k * 2.1) + 0.03 * sin(t * 4 + k * 3) * t])
    for (let k = 0; k < stems; k++) tube(Array.from({ length: 9 }, (_, i) => stem(k, i / 8.6)), 0.0125 - 0.003 * k, [0x86684a, 0x7d6142, 0x8c7352][k], { segments: 6 })
    for (let i = 0; i < count; i++) {
      const t = from + (0.99 - from) * ((i + rand()) / count), k = i % stems, long = spread * (0.72 + 0.36 * rand()) * (1.1 - 0.35 * t)
      // Young shoots at the very top still point upwards.
      const young = i > count - 7
      twig('sprig', young ? stem(i % 2, 0.92) : stem(k, min(1, t * (1 + 0.12 * k))), i * 2.4 + rand(), { long: young ? long * 0.8 : long, wide: long * broad,
        up: young ? 1.5 - 0.5 * rand() : 0.7 - 0.5 * rand(), droop: (young ? 1.1 : 1.7) + 0.7 * rand(),
        roll: 0.5 * (rand() - 0.5), tint: tints[i % tints.length], keep })
    }
  }
  return { lathe, tube, board, cushion, pad, block, bolster, quilt, drape, twig, ficus, glaze }
}

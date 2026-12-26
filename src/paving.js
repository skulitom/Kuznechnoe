import { terrainHalf, terrainSize } from './terrainGrid.js'

export function sampler(d) {
  const clamp = (t, lo, hi) => Math.min(hi, Math.max(lo, t))
  const n = Math.sqrt(d.length),
    step = terrainSize / (n - 1)
  return (x, z) => {
    let u = clamp((x + terrainHalf) / step, 0, n - 1.00001),
      v = clamp((z + terrainHalf) / step, 0, n - 1.00001)
    const col = u | 0, row = v | 0
    const i = row * n + col
    u -= col
    v -= row
    // The same diagonal as PlaneGeometry, including at rail and path vertices.
    return (
      (u + v <= 1
        ? d[i] * (1 - u - v) + u * d[i + 1] + v * d[i + n]
        : d[i + n + 1] * (u + v - 1) + (1 - v) * d[i + 1] + (1 - u) * d[i + n]) * 0.01
    )
  }
}

// Offset each link perpendicular to its own heading. The intersection of
// those two offset lines is the miter. Averaging positions instead would
// give the longer link more weight and pinch the inside of unequal bends.
export function roadSections(points, reach) {
  const clean = []
  for (const [x, z] of points) {
    const last = clean.at(-1)
    if (last && Math.hypot(x - last[0], z - last[1]) < 0.01) continue
    clean.push([x, z])
  }
  if (clean.length < 2) return []
  const closed = clean.length > 2 && clean[0][0] === clean.at(-1)[0] && clean[0][1] === clean.at(-1)[1]
  const links = []
  for (let i = 1; i < clean.length; i++) {
    const x = clean[i][0] - clean[i - 1][0],
      z = clean[i][1] - clean[i - 1][1]
    const length = Math.hypot(x, z)
    links.push({ nx: -z / length, nz: x / length, length })
  }
  return clean.map(([x, z], i) => {
    const a = links[i - 1] || (closed ? links.at(-1) : links[0])
    const b = links[i] || (closed ? links[0] : links.at(-1))
    const nx = a.nx + b.nx,
      nz = a.nz + b.nz
    const twiceCos = Math.hypot(nx, nz)
    if (twiceCos < 1e-6) return { x, z, nx: b.nx, nz: b.nz }
    // Keep the inside corner short of the neighbouring section on tight
    // service drives, and cap spikes at hairpins.
    const sine = Math.sqrt(Math.max(0, 1 - 0.25 * twiceCos * twiceCos))
    const span = Math.min(a.length, b.length) * 0.48
    const radius = Math.min(3, 2 / twiceCos, span / Math.max(1e-9, reach * sine))
    const join = { x, z, nx: (nx * radius) / twiceCos, nz: (nz * radius) / twiceCos }
    if (twiceCos < 1.4) {
      // Round the outside edge around the original node. Leave the
      // inside at the intersection to avoid overlap on the return leg.
      join.turn = Math.sign(a.nx * b.nz - a.nz * b.nx)
      join.arc = [a, { nx: nx / twiceCos, nz: nz / twiceCos }, b]
    }
    return join
  })
}

export function crossSection(join, k, part = 0) {
  const n = join.turn * k < 0 ? join.arc[part] : join
  return [join.x + k * n.nx, join.z + k * n.nz]
}

// Clip a paved strip to the very same triangular facets used for the ground.
// Each vertex carries x,z and texture u,v. Splitting the two axes and their
// sum ensures even the middle of a wide road cannot dip under a hillside.
// The pieces of each cut stay in buffers that are used again, since a town has a million of them.
const pieces = Array.from({ length: 4 }, () => [new Float64Array(256), new Float64Array(256), new Float64Array(256)])
export function drape(batch, quad, dy, colour, height) {
  const { vertices, uv, colours, index } = batch, { r, g, b: blue } = colour
  const from = vertices.length / 3
  function split(poly, count, axis) {
    if (axis === 3) {
      const start = vertices.length / 3
      for (let i = 0; i < count; i++) {
        const x = poly[4 * i], z = poly[4 * i + 1]
        vertices.push(x, height(x, z) + dy, z)
        uv.push(poly[4 * i + 2], poly[4 * i + 3])
        colours.push(r, g, blue)
        if (i >= 2) index.push(start, start + i - 1, start + i)
      }
      return
    }
    let low = Infinity,
      high = -Infinity
    for (let i = 0; i < 4 * count; i += 4) {
      const c = axis === 2 ? poly[i] + poly[i + 1] : poly[i + axis]
      if (c < low) low = c
      if (c > high) high = c
    }
    const kept = pieces[axis]
    let other = 1
    for (let grid = Math.ceil((low + 0.0001) / 4) * 4; grid < high - 0.0001; grid += 4) {
      // Every edge that crosses the line adds one corner to both sides.
      const room = 8 * count
      for (let k = 0; k < 3; k++) if (kept[k].length < room && kept[k] !== poly) kept[k] = new Float64Array(2 * room)
      const left = kept[0], right = kept[other]
      let a = 4 * count - 4, u = axis === 2 ? poly[a] + poly[a + 1] : poly[a + axis], l = 0, m = 0
      for (let b = 0; b < 4 * count; b += 4) {
        const v = axis === 2 ? poly[b] + poly[b + 1] : poly[b + axis]
        if ((u - grid) * (v - grid) < 0) {
          const t = (grid - u) / (v - u)
          for (let k = 0; k < 4; k++) left[l++] = right[m++] = poly[a + k] + t * (poly[b + k] - poly[a + k])
        }
        if (v <= grid) for (let k = 0; k < 4; k++) left[l++] = poly[b + k]
        if (v >= grid) for (let k = 0; k < 4; k++) right[m++] = poly[b + k]
        a = b
        u = v
      }
      if (l > 8) split(left, l / 4, axis + 1)
      poly = right
      count = m / 4
      other = 3 - other
    }
    if (count > 2) split(poly, count, axis + 1)
  }
  const last = pieces[3], whole = last[0].length < 4 * quad.length ? last[0] = new Float64Array(8 * quad.length) : last[0]
  for (let i = 0; i < quad.length; i++) for (let k = 0; k < 4; k++) whole[4 * i + k] = quad[i][k]
  split(whole, quad.length, 0)
  if (height !== batch.constructor.ground) return
  const before = batch.draped.at(-1), to = vertices.length / 3
  if (before?.to === from) before.to = to
  else batch.draped.push({ from, to, height })
}

// A pad laid by hand. Batches that collect outlines get a worn edge drawn
// around it later, wherever it is not already covered by its neighbours.
export function paving(batch, quad, dy, colour, height) {
  batch.outline?.(quad, dy, colour, height)
  drape(batch, quad, dy, colour, height)
}

// Two different UV projections at exactly the same height can flicker
// through one another. Reserve a height once per strip, so its entire
// centreline and both shoulders keep following the terrain continuously.
// An 8 m grid limits the search to nearby strips, including long links
// crossing between mapped nodes. Distances here are in millimetres.
export function pavementLevels() {
  const grid = new Map()
  return (points, width, dy, kind) => {
    const cells = new Set()
    const r = width / 2
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        [a, b] = points[i]
      const parts = Math.max(1, Math.ceil(Math.hypot(a - x, b - z) / 8))
      for (let j = 0; j <= parts; j++) {
        const u = x + ((a - x) * j) / parts,
          v = z + ((b - z) * j) / parts
        const radius = r + 4
        for (let col = Math.floor((u - radius) / 8); col <= Math.floor((u + radius) / 8); col++)
          for (let row = Math.floor((v - radius) / 8); row <= Math.floor((v + radius) / 8); row++)
            cells.add(col * 65536 + row)
      }
    }
    const base = Math.round(dy * 1000)
    const occupied = new Set()
    // Loose surfaces run under the edge of any asphalt they meet, so a lane
    // never lies across the road it joins.
    let floor = -Infinity, ceiling = Infinity
    for (const cell of cells) {
      const levels = grid.get(cell)
      if (levels) for (const [level, laid] of levels) {
        occupied.add(level)
        if (kind === 'hard' && laid === 'soft') floor = Math.max(floor, level + 1)
        if (kind === 'soft' && laid === 'hard') ceiling = Math.min(ceiling, level - 1)
      }
    }
    let height = base
    if (base <= floor || base >= ceiling) {
      const step = base <= floor ? 1 : -1
      height = step > 0 ? floor + 1 : ceiling - 1
      while (occupied.has(height)) height += step
    } else if (occupied.has(base)) {
      // Stay within a few mm of the designed grade. Prefer to separate
      // the surfaces by 2 mm when the junction has room between layers.
      const offsets = [2, -2, 3, -3, 4, -4, 1, -1, 5, -5, 6, -6]
      const clear = (d) => !occupied.has(base + d) && base + d > floor && base + d < ceiling
      const gap = offsets.find((d) => clear(d) && clear(d - 1) && clear(d + 1)) ?? offsets.find(clear)
      if (gap !== undefined) height += gap
    }
    for (const cell of cells) {
      if (!grid.has(cell)) grid.set(cell, new Map())
      const levels = grid.get(cell)
      levels.set(height, levels.get(height) ?? kind)
    }
    // Hand-laid aprons use whole millimetres. Render mapped strips
    // between those levels so even a shifted path cannot end up flush
    // with a yard, as at the supermarket's 61 mm side apron.
    return (height + 0.5) / 1000
  }
}

// Which paths run through each of the terrain's 4 m squares.
export const cell = 4
const key = (x, z) => x * 65536 + z
const side = 1404, half = side / 2
const clamp = t => Math.min(1, Math.max(0, t))
const verge = .65

export function distanceSquared(s, x, z) {
  const u = x - s.x, v = z - s.z
  const t = clamp((u * s.dx + v * s.dz) * s.inv)
  return (u - t * s.dx) ** 2 + (v - t * s.dz) ** 2
}

// `wooded` tells where a path runs under trees. The worker for the ground starts from the `ways` of the page.
export function pathTiles(wooded, given = [], margin = verge) {
  const drawn = new Map(), bare = new Map(), ways = []
  // Most plants stand in a square without any path. One look at this table settles that.
  const crossed = new Uint8Array(side * side)
  // One woodland sample per terrain square, shared by every path
  // through it. At a vertex average the four adjoining squares. A long
  // link can cross a clearing without carrying pine litter through it.
  const trees = new Map()
  const shade = (x, z) => {
    const id = key(x, z)
    if (!trees.has(id)) trees.set(id, wooded((x + .5) * cell, (z + .5) * cell) ? 1 : 0)
    return trees.get(id)
  }
  const canopy = (x, z) => wooded ?
    (shade(x, z) + shade(x - 1, z) + shade(x, z - 1) + shade(x - 1, z - 1)) / 4 : 0
  function add(points, width, gravel = false, tiles = drawn) {
    ways.push([points.map(({ x, z }) => ({ x, z })), width, tiles === bare])
    const r = width * .5
    // Allow for scattered grit and tufts leaning in from the verge.
    const reach = r + margin
    for (let i = 1; i < points.length; i++) {
      const { x, z } = points[i - 1]
      const dx = points[i].x - x, dz = points[i].z - z
      const length2 = dx * dx + dz * dz
      if (length2 < .0001) continue
      const part = { x, z, dx, dz, inv: 1 / length2, r, gravel, invLength: 1 / Math.sqrt(length2) }
      // Clip the centreline to each expanded row before finding its columns.
      // This keeps long diagonal trails linear in length.
      const low = Math.floor((Math.min(z, z + dz) - reach) / cell)
      const high = Math.floor((Math.max(z, z + dz) + reach) / cell)
      for (let j = low; j <= high; j++) {
        const a = dz ? clamp((j * cell - reach - z) / dz) : 0
        const b = dz ? clamp(((j + 1) * cell + reach - z) / dz) : 1
        const first = Math.floor((x + Math.min(a * dx, b * dx) - reach) / cell)
        const last = Math.floor((x + Math.max(a * dx, b * dx) + reach) / cell)
        for (let k = first; k <= last; k++) {
          const id = key(k, j)
          let tile = tiles.get(id)
          if (!tile) {
            tile = { x: k * cell, z: j * cell, parts: [] }
            tiles.set(id, tile)
            if (Math.min(k, j) >= -half && Math.max(k, j) < half) crossed[(k + half) * side + j + half] = 1
          }
          tile.parts.push(part)
        }
      }
    }
  }

  // Paving that is drawn elsewhere, and only has to stay free of plants.
  const keepClear = (points, width) => add(points.map(([x, z]) => ({ x, z })), width / .82, false, bare)

  // Plants that arrive during the walk miss the first cut of the
  // grass. Check their spread against the same links, up to the outer
  // limit of the verge included in every tile.
  function onTread(x, z, spread = 0) {
    const tile = drawn.get(key(Math.floor(x / cell), Math.floor(z / cell)))
    if (!tile) return false
    const margin = Math.min(verge, spread)
    for (const s of tile.parts) if (distanceSquared(s, x, z) < (s.r + margin) ** 2) return true
    return false
  }

  // A snow triangle can reach past the plant verge into the next tile.
  // Include paving drawn separately, and stop at the edge of the search.
  const paving = [drawn, bare]
  function pavingDistance(x, z, reach) {
    const extra = Math.max(0, reach - margin)
    let best = reach
    for (let i = Math.floor((x - extra) / cell); i <= Math.floor((x + extra) / cell); i++) {
      for (let j = Math.floor((z - extra) / cell); j <= Math.floor((z + extra) / cell); j++) {
        const id = key(i, j)
        for (const tiles of paving) {
          const tile = tiles.get(id)
          if (!tile) continue
          for (const s of tile.parts) {
            const d = distanceSquared(s, x, z)
            if (d <= s.r * s.r) return 0
            if (d < (s.r + best) ** 2) best = Math.sqrt(d) - s.r
          }
        }
      }
    }
    return best
  }

  // Shortcuts outside the street map. At a fork use the surface reaching
  // furthest past the foot, the same edge distance as the path shader.
  function pathSurface(x, z) {
    const tile = drawn.get(key(Math.floor(x / cell), Math.floor(z / cell)))
    if (!tile) return
    let inside = 0, surface
    for (const part of tile.parts) {
      if (part.r > 1) continue
      const rim = part.r - Math.sqrt(distanceSquared(part, x, z))
      if (rim > inside) {
        inside = rim
        surface = part.gravel ? 'gravel' : 'earth'
      }
    }
    return surface
  }

  // Zero removes the plant. On the soft shoulder of a narrow footpath
  // the grass gets shorter under passing feet. Take the lowest limit
  // at a fork, so overlapping links never trim a tuft twice.
  function heightLimit(tile, x, z, margin, tuft = false) {
    if (!tile) return Infinity
    let high = Infinity
    for (const s of tile.parts) {
      const d2 = distanceSquared(s, x, z)
      if (d2 < (s.r * .82 + margin) ** 2) return 0
      if (tuft && s.r <= .7 && d2 < (s.r + .6) ** 2) {
        const edge = Math.max(0, Math.sqrt(d2) - s.r)
        high = Math.min(high, .13 + 1.45 * edge)
      }
    }
    return high
  }

  // The verge generator runs after the model is built. Filter at the end
  // so replacement routes also clear tufts seeded alongside the old ways.
  function trim(rows, stride = 4) {
    let kept = 0
    const keep = i => {
      if (i !== kept) for (let j = 0; j < stride; j++) rows[kept + j] = rows[i + j]
      kept += stride
    }
    for (let i = 0; i < rows.length; i += stride) {
      const x = rows[i], z = rows[i + 2]
      const k = Math.floor(x / cell), j = Math.floor(z / cell), known = k >= -half && k < half && j >= -half && j < half
      if (known && !crossed[(k + half) * side + j + half]) { keep(i); continue }
      const id = key(k, j)
      const crown = stride === 8 && (rows[i + 4] >= 8 || rows[i + 7] < 0)
      if (crown) { keep(i); continue }
      const margin = Math.min(.57, rows[i + 3] * (stride === 8 ? .7 : .36))
      const high = heightLimit(drawn.get(id), x, z, margin, stride === 4)
      if (!high || !heightLimit(bare.get(id), x, z, margin)) continue
      if (high < rows[i + 3]) rows[i + 3] = high
      keep(i)
    }
    rows.length = kept
  }
  for (const [points, width, clear] of given) add(points, width, false, clear ? bare : drawn)
  return { drawn, ways, add, keepClear, trim, canopy, onTread, pavingDistance, pathSurface }
}

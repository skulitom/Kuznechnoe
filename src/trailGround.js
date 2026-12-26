import { forestTracks } from './forestPlan.js'
import { pondPaths } from './forestPondPlan.js'
import { trailName } from './hikePlan.js'
import { cell, distanceSquared, pathTiles } from './pathTiles.js'
import { pineTracks } from './ridgeClearings.js'
import { roadIndex } from './roads.js'
import { surveyCells, terrainHalf } from './terrainGrid.js'

const { abs, floor, max, min, round, sin, sqrt } = Math
const fine = 8, coarse = 4
const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)

// Depths in metres are estimates. The firm centre wanders with the soil
// in footpaths.js. The lowest point of a fork is the deepest single tread.
function relief(x, z, parts) {
  const a = x + .047 * sin(z * 1.13 + .45 * x) + .038 * sin(x * .63 - z * .45)
  const b = z + .047 * sin(x * 1.13 + .45 * z) + .038 * sin(z * .63 - x * .45)
  let across = Infinity, edge = Infinity
  for (const s of parts) {
    const d = sqrt(distanceSquared(s, a, b))
    across = min(across, d / s.r)
    edge = min(edge, d - s.r)
  }
  if (edge > 4.4) return 0
  const swell = sin(.39 * x + .71 * z) * sin(.67 * x - .26 * z)
  const patch = sin(.84 * x - 1.14 * z + 1.6 * swell)
  const grain = sin(2.43 * x + 1.28 * z) * sin(2.71 * z - 1.26 * x + patch)
  // Mossy hummocks and shallow hollows break up the ground between the
  // stems. Keep the short, rough variation out of the walking line.
  const bed = 1 - smooth((across - .17) / 1.19)
  const bank = (1 - bed) * (1 - smooth((edge - .45) / 3.95))
  const lip = 1 - smooth(abs(edge - .19) / .53)
  return -bed * (.116 + .027 * swell + .009 * patch)
    + bank * (.028 + .088 * swell + .046 * patch + .025 * grain + .042 * lip)
}

// Limit the fine grid to actual paths through the woods and a strip of
// forest floor on either side. Never cut into the banks of a waterway,
// the ballast under a rail, a doorstep or the edge of a made road.
export function trailGround(data, paved, kind, house, cut) {
  const paths = pathTiles(undefined, [], 4.6)
  const add = (line, width) => paths.add(line.map(([x, z]) => ({ x, z })), width)
  const streets = []
  for (const [line, width] of forestTracks) {
    if (width < 2) add(line, width * 1.19)
    else streets.push([line, width * 1.19])
  }
  for (const line of pondPaths) add(line, 1.69)
  for (const { line, width } of pineTracks) {
    if (width < 2) paths.add(line, width)
    else streets.push([line.map(p => [p.x, p.z]), width])
  }
  const trails = []
  for (const road of paved) {
    const [line, width, dirt, name, bridge, stairs] = road
    if (!dirt || width >= 2 || bridge || stairs) streets.push(road)
    else if (name === trailName) add(line, width)
    else trails.push(road)
  }
  // Several hand-mapped paths are in clearings within the woods.
  const planned = new Set(paths.drawn.keys())
  for (const [line, width] of trails) add(line, width)
  for (const [line] of data.rails) streets.push([line, 5])
  const made = roadIndex(streets), squares = new Map()
  let count = 0
  for (const [id, tile] of paths.drawn) {
    const x = tile.x + cell / 2, z = tile.z + cell / 2
    if (max(abs(x), abs(z)) >= terrainHalf) continue
    const k = floor((x + terrainHalf) / cell) + surveyCells * floor((z + terrainHalf) / cell)
    if (cut[k]) continue
    const land = kind(x, z)
    if (!planned.has(id) && land !== 1 && land !== 9) continue
    if (house(x, z) < 11 || made.blocked(x, z, null, 3.9)) continue
    // A line through the square is at most half a diagonal from its
    // centre. Allow a little more for the two sides of the worn tread.
    const n = tile.parts.some(s => distanceSquared(s, x, z) < (cell * Math.SQRT1_2 + s.r) ** 2) ? fine : coarse
    squares.set(k, { ...tile, n })
    count += (n + 1) ** 2
  }

  // Where a fine square meets a coarse one the intervening half-metre
  // points must be on the straight edge. Round to 2 mm first so even
  // those midpoints can be stored as whole millimetres.
  const keys = Uint32Array.from(squares.keys()), steps = new Uint8Array(keys.length), mm = new Int16Array(count)
  let pos = 0, index = 0
  for (const [k, { x, z, parts, n }] of squares) {
    steps[index++] = n
    const step = cell / n, start = pos
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++, pos++) {
      const u = i === 0 ? -1 : i === n ? 1 : 0
      const v = j === 0 ? -surveyCells : j === n ? surveyCells : 0
      if ((u < 0 && x === -terrainHalf) || (u > 0 && x + cell === terrainHalf)) continue
      if ((u && !squares.has(k + u)) || (v && !squares.has(k + v)) || (u && v && !squares.has(k + u + v))) continue
      mm[pos] = 2 * round(500 * relief(x + i * step, z + j * step, parts))
    }
    if (n === fine) {
      const join = (neighbour, at, skip) => {
        if (squares.get(neighbour)?.n !== coarse) return
        for (let j = 1; j < n; j += 2) {
          const p = at + j * skip
          mm[p] = (mm[p - skip] + mm[p + skip]) / 2
        }
      }
      join(k - 1, start, n + 1)
      join(k + 1, start + n, n + 1)
      join(k - surveyCells, start, 1)
      join(k + surveyCells, start + n * (n + 1), 1)
    }
  }
  return { keys, steps, mm }
}

// Interpolate the same two triangles as the terrain and the path sheet.
// The original four-metre diagonal also falls on this finer grid.
export function trailHeight(survey, { keys, steps, mm }, cut, register) {
  const offsets = new Map()
  let start = 0
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i]
    register(k % surveyCells, floor(k / surveyCells))
    cut[k] = 3
    const n = steps[i]
    offsets.set(k, { start, n })
    start += (n + 1) ** 2
  }
  const key = (x, z) => floor((x + terrainHalf) / cell) + surveyCells * floor((z + terrainHalf) / cell)
  function height(x, z) {
    const h = survey(x, z), k = key(x, z)
    if (cut[k] !== 3 || abs(x) >= terrainHalf) return h
    const { start, n } = offsets.get(k), side = n + 1, step = cell / n
    const sx = x / step, sz = z / step, i = floor(sx), j = floor(sz)
    const u = sx - i, v = sz - j, at = start + (i & (n - 1)) + side * (j & (n - 1))
    return h + .001 * (u + v <= 1
      ? mm[at] * (1 - u - v) + mm[at + 1] * u + mm[at + side] * v
      : mm[at + side + 1] * (u + v - 1) + mm[at + 1] * (1 - v) + mm[at + side] * (1 - u))
  }
  height.trailSteps = (x, z) => offsets.get(key(x, z))?.n ?? 1
  return height
}

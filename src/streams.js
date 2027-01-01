import * as T from 'three'
import { surveyCells, terrainHalf, terrainSize, tileGrid, tilesAcross } from './terrainGrid.js'
import { indexedNormals } from './meshNormals.js'
import { trailHeight } from './trailGround.js'
import { inStrips } from './stretches.js'
import { findPond } from './forestPondPlan.js'
import { besideCauseway, pondEdges } from './pondPlan.js'
import { atSpillway, culvertInlet, lakeEdge, ratnoyeEdge } from './shoreline.js'
import { vergeCells, vergeRise, vergeSubdivisions } from './okunovkaVerge.js'
import { matFloor, onMat } from './railMat.js'
import {
  railwayLake,
  marshBox,
  marshLevel,
  marshDepth,
  bySpoilBank,
  nearMarsh,
  marshBed,
  meadowMargin,
  reedOpening,
} from './railMarsh.js'

const mix = (a, b, t) => a + (b - a) * t
const clamp = (t) => Math.max(0, Math.min(1, t))
const smooth = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t))
const surveySide = surveyCells + 1
const { n: tileCells, points: tilePoints, cell: spacing } = tileGrid(surveySide)
const cell = (x) => Math.floor((x + terrainHalf) / spacing)
const key = (x, z) => x + z * surveyCells
const grid = (x, z) => key(cell(x), cell(z))
const pool = (x, z) => Math.abs(x - 344.1) < 4.1 && z > -5 && z < 16
// Half-width at the water line, also used for the map stroke.
export function streamWidth(kind) {
  if (kind === 'river') return 3.7
  if (kind === 'ditch') return 0.65
  if (kind === 'drain') return 0.4
  return 1.11
}

// Keep mapped mouths and culvert ends fixed. Round only the last few
// metres of each bend so the channel cannot wander across a nearby lane.
function reach(line, kind, H) {
  const path = [line[0]]
  for (let i = 1; i < line.length - 1; i++) {
    const p = line[i]
    for (const q of [line[i - 1], line[i + 1]]) {
      const t = Math.min(0.24, 2.5 / Math.hypot(q[0] - p[0], q[1] - p[1]))
      path.push([mix(p[0], q[0], t), mix(p[1], q[1], t)])
    }
  }
  path.push(line.at(-1))
  const samples = []
  let d = 0
  for (let i = 1; i < path.length; i++) {
    const [x0, z0] = path[i - 1],
      [x1, z1] = path[i],
      len = Math.hypot(x1 - x0, z1 - z0)
    if (len < 0.001) continue
    const n = Math.ceil(len / 1.7)
    for (let j = samples.length ? 1 : 0; j <= n; j++) {
      const x = mix(x0, x1, j / n),
        z = mix(z0, z1, j / n),
        along = d + (len * j) / n
      const width =
        streamWidth(kind) * (1 + 0.135 * Math.sin(0.53 * along) + 0.17 * Math.cos(x * 0.14 + z * 0.31))
      const w = pool(x, z) ? 1.14 + 0.4 * smooth((z + 2) / 8) - 0.47 * smooth((z - 11) / 4) : width
      samples.push({ x, z, d: along, w, ground: H(x, z) })
    }
    d += len
  }
  // Small noise in a 4 m DEM otherwise produces a saw-toothed surface.
  // Fit pools across minor rises, keeping the water below the banks.
  let last = Infinity
  for (let i = 0; i < samples.length; i++) {
    const p = samples[i],
      a = samples[Math.max(0, i - 1)],
      b = samples[Math.min(i + 1, samples.length - 1)]
    p.dir = Math.atan2(b.z - a.z, b.x - a.x)
    p.y = Math.min(p.ground - 0.14, (a.ground + 2 * p.ground + b.ground) / 4 - 0.255)
    p.y = Math.min(p.y, Math.max(last, p.ground - 0.88))
    if (pool(p.x, p.z)) p.y = mix(Math.max(p.y, 9.545), 9.545, smooth((p.z + 5) / 4))
    last = p.y
  }
  // Some reaches rise in this DEM by more than the allowable cut.
  // Reverse the ripple coordinate on those falls. Keep it continuous
  // at each shared vertex and preserve mapped order on the pools.
  let phase = 0
  for (const [i, p] of samples.entries()) {
    if (i) {
      const prev = samples[i - 1]
      phase += (p.d - prev.d) * (p.y > prev.y + 0.008 ? -1 : 1)
    }
    p.phase = phase
  }
  return samples
}

export function channels(data, H, roads, planTrails) {
  // 1 is a bank, 2 running water and 3 a dry trail. Only running water
  // needs a list of segments. Every other lookup can use the cut grid.
  const currents = new Map(),
    cut = new Uint8Array(surveyCells ** 2),
    lines = [],
    tiles = new Map()
  function register(x, z) {
    const k = key(x, z)
    if (!cut[k]) {
      cut[k] = 1
      const tile = Math.floor(z / tileCells) * tilesAcross + Math.floor(x / tileCells)
      if (!tiles.has(tile)) tiles.set(tile, [])
      tiles.get(tile).push([x, z])
    }
    return k
  }
  const shore = ratnoyeEdge(data.lakes, H, register)
  const pond = findPond(data.lakes ?? [])
  const pondShore = pond && lakeEdge(pond, H, register)
  const railLake = railwayLake(data.lakes)
  const railShore = railLake && lakeEdge(railLake, H, register, -151)
  const ponds = pondEdges(data.lakes ?? [], register, (x, z, gap) => roads.blocked(x, z, null, gap))
  const ditchCells = new Set()
  vergeCells((x, z) => {
    ditchCells.add(grid(x, z))
    register(cell(x), cell(z))
  })
  const [west, north, east, south] = marshBox
  for (let z = cell(north); z < cell(south); z++) for (let x = cell(west); x < cell(east); x++) register(x, z)
  for (const [index, line] of data.streams.entries()) {
    const [kind, buried, seasonal] = data.waterways[index]
    if (buried) continue
    const pts = reach(line, kind, H)
    if (pts.length < 2) continue
    if (shore && atSpillway(pts[0].x, pts[0].z)) {
      // The open water levels out at the lake before entering the
      // projecting pipe. The road surface overhead is much higher.
      const pipe = culvertInlet(data)
      for (const [i, p] of pts.entries()) {
        const t = i / (pts.length - 1)
        p.d = t * pipe.length
        p.x = line[0][0] + Math.cos(pipe.dir) * p.d
        p.z = line[0][1] + Math.sin(pipe.dir) * p.d
        p.w = 1.01 - 0.33 * t
        p.y = shore.level - 0.012 - 0.012 * p.d
        p.phase = p.d
      }
    }
    lines.push({ pts, seasonal, index })
    for (let j = 1; j < pts.length; j++) {
      const a = pts[j - 1],
        b = pts[j],
        r = Math.max(a.w, b.w) + 1.67
      const dx = b.x - a.x,
        dz = b.z - a.z
      const seg = { a, b, dx, dz, len2: dx * dx + dz * dz }
      for (
        let z = Math.max(0, cell(Math.min(a.z, b.z) - r));
        z <= Math.min(surveyCells - 1, cell(Math.max(a.z, b.z) + r));
        z++
      )
        for (
          let x = Math.max(0, cell(Math.min(a.x, b.x) - r));
          x <= Math.min(surveyCells - 1, cell(Math.max(a.x, b.x) + r));
          x++
        ) {
          const k = register(x, z)
          if (cut[k] !== 2) {
            cut[k] = 2
            currents.set(k, [])
          }
          currents.get(k).push(seg)
        }
    }
  }
  // Water has first choice of squares. The worker receives the exact same
  // dry squares and heights as the page, without needing the land-use map.
  const trails = data.trails ?? planTrails?.(cut)
  if (trails) H = trailHeight(H, trails, cut, register)
  function nearest(x, z, radius = 0) {
    const cx = cell(x), cz = cell(z)
    // Most of the finely sampled shore and road verges contain no stream.
    if (!radius && cut[key(cx, cz)] !== 2) return null
    let best = Infinity, hit = null, along
    for (let iz = cz - radius; iz <= cz + radius; iz++)
      for (let ix = cx - radius; ix <= cx + radius; ix++) {
        const segments = currents.get(key(ix, iz))
        if (!segments) continue
        for (const segment of segments) {
          const { a, dx, dz, len2 } = segment
          const u = x - a.x,
            v = z - a.z,
            t = clamp((u * dx + v * dz) / len2)
          const d2 = (u - t * dx) ** 2 + (v - t * dz) ** 2
          if (d2 >= best) continue
          best = d2
          hit = segment
          along = t
        }
      }
    // A bank vertex can be close to many short segments. Interpolate
    // width and water level just once, after finding the closest point.
    if (!hit) return null
    const { a, b } = hit
    return { dist: Math.sqrt(best), width: mix(a.w, b.w, along), level: mix(a.y, b.y, along) }
  }
  function shape(x, z, h) {
    if (railShore?.contains(x, z) && z <= -151) {
      const coast = railShore.sample(x, z, h)
      if (z <= -161) return coast
      // The wetland bed is shallow. Blend into the deeper lake floor
      // on both sides of the old tip, never through a raised sill.
      const reed = marshBed(x, z, h)
      const f = smooth((-151 - z) / 10)
      return { y: mix(reed?.y ?? h, coast?.y ?? h, f), wet: mix(reed?.wet ?? 0, coast?.wet ?? 0, f) }
    }
    if (nearMarsh(x, z)) return marshBed(x, z, h)
    const lake = shore?.sample(x, z, h) ?? pondShore?.sample(x, z, h) ?? ponds.sample(x, z, h)
    const rise = vergeRise(x, z)
    const s = nearest(x, z)
    // The ditch crosses the outlet at its buried end. Leave enough
    // room to cut the channel through the toe of the embankment.
    if (rise && (!s || s.dist >= s.width + 1.4)) return { y: (lake?.y ?? h) + rise, wet: lake?.wet ?? 0 }
    if (!s || s.dist > s.width + 1.4) return lake
    if (!pool(x, z) && roads.blocked(x, z, null, 0.05)) return lake
    const { dist, width, level } = s
    const q = dist / width
    const depth = Math.min(0.63, 0.18 + 0.18 * width)
    const rough =
      0.076 * Math.sin(5.8 * x + 1.41 * z) * Math.sin(3.81 * z + 0.73 * x) +
      0.049 * Math.sin(1.74 * x - 2.19 * z)
    const edge = dist - width + rough * 1.05
    const bed = level - depth * (1 - Math.min(1, q) ** 2) + rough
    const rim = bed + Math.max(0, edge) * 0.34
    const y = mix(rim, (lake?.y ?? h) + rise, smooth(edge / 1.37))
    if (lake && !rise && lake.y <= y) return lake
    return { y, wet: 1 - smooth((edge + 0.13) / 1.18) }
  }
  // At a mouth, applying min() and the curved channel profile after
  // interpolation can put the walker on a different slope to the mesh.
  // Use the three rendered heights instead where the two cuts overlap.
  function mouth(x, z) {
    if (!shore?.contains(x, z)) return false
    const reach = nearest(x, z)
    return reach && reach.dist < reach.width + 2.14
  }
  // Banks of the wild ponds change slowly enough for steps of a metre.
  function fine(cx, cz) {
    const id = key(cx, cz)
    if (cut[id] === 3) return H.trailSteps(cx * spacing - terrainHalf, cz * spacing - terrainHalf)
    if (ditchCells.has(id)) return vergeSubdivisions
    return ponds.has(cx, cz) && cut[id] !== 2 ? 4 : 8
  }
  // Adjacent clumps around the causeway sample the same bank triangles
  // many times. Reuse just their metre-grid corners within this survey.
  const bankOffsets = new Map()
  function vertexOffset(x, z) {
    const bank = besideCauseway(x, z) && Number.isInteger(x) && Number.isInteger(z)
    const id = x * surveyCells + z
    if (bank && bankOffsets.has(id)) return bankOffsets.get(id)
    const h = H(x, z), dy = (shape(x, z, h)?.y ?? h) - h
    if (bank) bankOffsets.set(id, dy)
    return dy
  }
  // Evaluate the same triangle used by carve(). Sampling the continuous
  // profile instead leaves gaps on steep banks and at the ditch lips.
  function treeGround(x, z) {
    const raw = H(x, z)
    const kind = cut[grid(x, z)]
    if (!kind || kind === 3) return raw
    const step = spacing / fine(cell(x), cell(z))
    const a = Math.floor(x / step) * step,
      b = Math.floor(z / step) * step
    const u = (x - a) / step,
      v = (z - b) / step
    const right = vertexOffset(a + step, b),
      lower = vertexOffset(a, b + step)
    const delta =
      u + v <= 1
        ? vertexOffset(a, b) * (1 - u - v) + right * u + lower * v
        : vertexOffset(a + step, b + step) * (u + v - 1) + right * (1 - v) + lower * (1 - u)
    return raw + delta
  }
  function floor(x, z, h) {
    if (railLake && onMat(x, z, railLake[1])) return Math.max(h, matFloor(x, z))
    const kind = cut[grid(x, z)]
    if (!kind || kind === 3) return h
    const raw = H(x, z)
    // Gravel overlaps the foot of the birch ridge. Follow the higher
    // face all the way to the edge, even below the usual 9 cm cutoff.
    if (bySpoilBank(x, z) || besideCauseway(x, z)) {
      const bank = treeGround(x, z)
      return h > raw ? Math.max(bank, h) : bank
    }
    if (h - raw > 0.09) return h
    if (mouth(x, z) || (z <= -151 && railShore?.contains(x, z))) return treeGround(x, z)
    return shape(x, z, raw)?.y ?? h
  }
  // Subdivide only cells touching water, drainage or a woodland trail. The border vertices lie
  // on the original terrain triangles. Both levels share the same rim.
  function carve(row, col, g, original, banks) {
    const patch = tiles.get(row * tilesAcross + col)
    if (!patch) {
      g.setAttribute('wet', dry)
      return original
    }
    // Each subdivided cell replaces one coarse quad. Write straight to
    // the final index buffer, including the untouched part of the tile.
    let count = tilePoints, quads = tileCells ** 2 - patch.length
    for (const [x, z] of patch) {
      const n = fine(x, z)
      count += (n + 1) ** 2
      quads += n * n
    }
    const Index = count > 65535 ? Uint32Array : Uint16Array
    const idx = new Index(quads * 6)
    let cursor = 0
    function quad(a, stride) {
      idx[cursor++] = a
      idx[cursor++] = a + stride
      idx[cursor++] = a + 1
      idx[cursor++] = a + 1
      idx[cursor++] = a + stride
      idx[cursor++] = a + stride + 1
    }
    const side = tileCells + 1
    for (const [i, j] of squares)
      if (!cut[key(col * tileCells + i, row * tileCells + j)]) quad(j * side + i, side)
    const positions = new Float32Array(count * 3),
      uv = g.attributes.uv && new Float32Array(count * 2),
      wet = new Float32Array(count)
    positions.set(g.attributes.position.array)
    if (uv) uv.set(g.attributes.uv.array)
    const streamStart = cursor
    // Each fine cell has its own vertices. Write neighbouring cells
    // consecutively so a busy tile can upload and draw just the banks in
    // view. Finish all normals with tile-wide indices before splitting.
    // When the added corners outnumber the grid, keep them out of the
    // distant mesh. Only the busiest cuts need more than one bank.
    const split = banks && count > 2 * tilePoints
    const sectors = split && quads > 48000
    const block = tileCells / 4
    const sector = ([x, z]) => Math.floor(x / block) + Math.floor(z / block) * (4 * tilesAcross)
    if (sectors) patch.sort((a, b) => sector(a) - sector(b))
    // Each cut square owns its normals, but two neighbours at the same
    // resolution can reuse the height and wetness along their common edge.
    // Pad the outside with empty squares so the last in one row never
    // touches the first in the next. Keep dry trails separate from water.
    const stride = tileCells + 2
    const starts = new Uint32Array(stride ** 2), steps = new Int8Array(stride ** 2)
    let k = tilePoints, first = k, start = cursor
    for (let c = 0; c < patch.length; c++) {
      const [cx, cz] = patch[c]
      const n = fine(cx, cz), trail = cut[key(cx, cz)] === 3
      const at = (cz % tileCells + 1) * stride + cx % tileCells + 1, kind = trail ? -n : n
      starts[at] = k
      steps[at] = kind
      const west = steps[at - 1] === kind ? starts[at - 1] + n : 0
      const east = steps[at + 1] === kind ? starts[at + 1] : 0
      const north = steps[at - stride] === kind ? starts[at - stride] + n * (n + 1) : 0
      const south = steps[at + stride] === kind ? starts[at + stride] : 0
      for (let j = 0; j <= n; j++)
        for (let i = 0; i <= n; i++) {
          const x = (cx + i / n) * spacing - terrainHalf,
            z = (cz + j / n) * spacing - terrainHalf
          let adjacent = 0
          if (!i && west) adjacent = west + j * (n + 1)
          else if (i === n && east) adjacent = east + j * (n + 1)
          else if (!j && north) adjacent = north + i
          else if (j === n && south) adjacent = south + i
          if (adjacent) {
            positions[3 * k + 1] = positions[3 * adjacent + 1]
            wet[k] = wet[adjacent]
          } else {
            const h = H(x, z), s = trail ? null : shape(x, z, h)
            positions[3 * k + 1] = s?.y ?? h
            wet[k] = s?.wet ?? 0
          }
          positions[3 * k] = x
          positions[3 * k + 2] = z
          if (uv) {
            uv[k * 2] = x / terrainSize + 0.5
            uv[k * 2 + 1] = 0.5 - z / terrainSize
          }
          if (i < n && j < n) quad(k, n + 1)
          k++
        }
      if (split && (c + 1 === patch.length || sectors && sector(patch[c]) !== sector(patch[c + 1]))) {
        banks.push({
          first, count: k - first,
          box: new T.Box3().setFromArray(positions.subarray(first * 3, k * 3)),
          index: new T.BufferAttribute(idx.subarray(start, cursor), 1),
        })
        first = k
        start = cursor
      }
    }
    const normal = g.attributes.normal.array
    g.setAttribute('position', new T.BufferAttribute(positions, 3))
    if (uv) g.setAttribute('uv', new T.BufferAttribute(uv, 2))
    g.setAttribute('wet', new T.BufferAttribute(wet, 1))
    g.setIndex(new T.BufferAttribute(idx, 1))
    indexedNormals(g, normal, streamStart)
    if (split) g.setIndex(new T.BufferAttribute(idx.subarray(0, streamStart), 1))
    return g.index
  }
  const dry = new T.BufferAttribute(new Float32Array(tilePoints), 1), squares = inStrips(tileCells)
  function inside(x, z, margin = 0) {
    if (nearMarsh(x, z)) return marshDepth(x, z) > -1.21 - margin
    if (!cut[grid(x, z)]) return false
    const s = nearest(x, z)
    return s && s.dist < s.width + margin
  }
  // The top of the ice in winter. Under a road the stream runs through a pipe.
  function frozen(x, z) {
    const s = nearest(x, z)
    return s && s.dist < s.width && !roads.blocked(x, z, null, 0.05) ? s.level : -Infinity
  }
  // Plant stems at the actual bank surface, including the cut to the
  // culvert. The separate roadside ditch has its own root offsets.
  function shoreHeight(x, z) {
    if (bySpoilBank(x, z) || besideCauseway(x, z) || pondShore?.contains(x, z)) return treeGround(x, z)
    const y = H(x, z)
    if (!shore?.contains(x, z)) return ponds.sample(x, z, y)?.y ?? y
    if (mouth(x, z)) return floor(x, z, y) - vergeRise(x, z)
    return shore.sample(x, z, y)?.y ?? y
  }
  // A subdivided bank may dip below the survey between two samples.
  // Exclude its four corners from the grid used for ridge occlusion.
  function ridgeGrid(heights) {
    const grid = heights.slice()
    for (const patch of tiles.values()) for (const [x, z] of patch) {
      const i = x + z * surveySide
      grid[i] = grid[i + 1] = grid[i + surveySide] = grid[i + surveySide + 1] = -32768
    }
    return grid
  }
  const inPond = (x, z) => ponds.inside(x, z)
  function pondGround(x, z) {
    // The metre grid on the causeway cuts through the steep bank.
    // Interpolate its vertices just as we do for footsteps and trees.
    if (besideCauseway(x, z)) return treeGround(x, z)
    const y = H(x, z)
    return ponds.sample(x, z, y)?.y ?? y
  }
  return { terrain: H, trails, inPond, pondGround, nearest, lines, floor, carve, inside, frozen, shoreHeight, treeGround, railLake, ridgeGrid }
}

// Keep banks passable.
export function banks(plan, plants) {
  plants.trees = plants.trees.filter(([x, z, h, , , crowns]) => {
    if (!crowns && reedOpening(x, z)) return false
    if (!nearMarsh(x, z)) return true
    // Birch crowns belong to the modelled trunks on the spoil ridge.
    return crowns || marshDepth(x, z) < -2.25 - h * 0.15
  })
  for (const [array, stride] of [
    [plants.flowers, 4],
    [plants.grass, 4],
    [plants.meadow, 4],
    [plants.shrubs, 8],
  ]) {
    let out = 0
    for (let i = 0; i < array.length; i += stride) {
      const x = array[i],
        z = array[i + 2],
        margin = stride === 8 ? array[i + 3] * 0.53 : 0.02
      if (plan.inside(x, z, margin) || (stride === 8 && meadowMargin(x, z) > -0.45)) continue
      if (out !== i) for (let j = 0; j < stride; j++) array[out + j] = array[i + j]
      out += stride
    }
    array.length = out
  }
}

// Set small clumps of sedges and angular washed
// fragments into the cut ground, away from the middle of a crossing.
export function bankGrowth(plan, H, roads) {
  let seed = 23
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const grass = [], stones = []
  for (const { pts } of plan.lines) {
    for (const p of pts)
      for (let side of [-1, 1]) {
        const a = Math.sin(p.dir),
          b = Math.cos(p.dir)
        if (rand() < 0.13 && !pool(p.x, p.z)) continue
        const v = side * (p.w + 0.02 + rand() * 0.86)
        const x = p.x - a * v,
          z = p.z + b * v
        if (roads.blocked(x, z, null, 0.56)) continue
        const h = 0.18 + 0.58 * rand()
        for (let i = 0; i < 9; i++) {
          const X = x + rand() * 0.83 - 0.42,
            Z = z + rand() * 0.83 - 0.42
          const y = plan.floor(X, Z, H(X, Z))
          if (y > p.y - 0.075) grass.push(X, y - 0.06, Z, h * (0.5 + rand()))
        }
        if (rand() < 0.63 || pool(x, z)) {
          const r = 0.063 + 0.35 * rand() ** 2
          for (let i = 0; i < 3; i++) {
            const R = i ? r * (0.2 + 0.42 * rand()) : r
            const d = side * (p.w - 0.48 + rand() * 0.77),
              u = rand() - 0.5
            const X = p.x - a * d + b * u,
              Z = p.z + b * d + a * u
            stones.push(rand() * 6.28, R, R * 0.76, R * 0.79, X, plan.floor(X, Z, H(X, Z)) - 0.03 * R, Z)
          }
        }
      }
  }
  return { grass: new Float64Array(grass), stones: new Float64Array(stones) }
}

// Share the lake's reflection target. Project the reflected landscape
// from the local pool plane. The gravel underneath remains visible.
export function runningWater(scene, plan, uniforms, mainLevel, noise, overcast) {
  const pos = [],
    flow = [],
    idx = []
  for (const { pts, seasonal } of plan.lines) {
    for (const [i, p] of pts.entries()) {
      const start = pos.length / 3
      // Cover the final half-disc of cut bed at ditch ends.
      const cap = i === 0 ? -1.26 : i === pts.length - 1 ? 1.26 : 0
      for (const t of [-1.32, 0, 1.32]) {
        pos.push(
          p.x - Math.sin(p.dir) * t * p.w + Math.cos(p.dir) * cap * p.w,
          p.y,
          p.z + Math.cos(p.dir) * t * p.w + Math.sin(p.dir) * cap * p.w,
        )
        flow.push(t, p.phase + cap * p.w, p.w, seasonal ? 1 : 0)
      }
      if (i) for (let k = start; k < start + 2; k++) idx.push(k - 3, k - 2, k, k, k - 2, k + 1)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('flow', new T.Float32BufferAttribute(flow, 4))
  g.setIndex(idx)
  const mirror = { value: -1000 }
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    forceSinglePass: true,
    userData: { still: true },
    uniforms: { ...uniforms, overcast, mainLevel: { value: mainLevel }, mirror },
    vertexShader: `
      uniform mat4 textureMatrix;
      uniform float mainLevel;
      attribute vec4 flow;
      varying vec3 wp;
      varying vec4 proj,current;
      void main(){
        wp=position;
        current=flow;
        proj=textureMatrix*vec4(wp.x,-wp.z,wp.y-mainLevel,1.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(wp,1.);
      }`,
    fragmentShader: `
      varying vec3 wp;
      varying vec4 proj,current;
      uniform float clock,mirror,mirrorWeight,overcast;
      uniform sampler2D tDiffuse;
      uniform vec3 season;
      ${noise}
      void main(){
        vec3 ray=cameraPosition-wp;
        float dist=length(ray);
        ray/=dist;
        float edge=abs(current.x);
        float shallow=smoothstep(.48,1.12,edge);
        float t=clock*(1.-season.z)*(.37+.22*season.x);
        vec2 p=vec2(current.x*current.z,current.y);
        vec2 v=p-vec2(0.,t);
        float swirls=noise(v*vec2(2.6,1.89));
        float riffle=noise((v+swirls*.088)*vec2(4.8,13.3));
        float r=noise(p*vec2(5.3,22.)-vec2(t*.53,t*14.7)+swirls*1.52);
        float ring=sin(29.*p.y+6.*p.x-18.*t+5.8*swirls+2.*riffle);
        vec2 slope=vec2(swirls-.5+(r-.5)*.33,riffle-.49+ring*.21);
        vec3 n=normalize(vec3(.182*slope.x,1.,.155*slope.y));
        float fresnel=.124+.646*pow(1.-clamp(dot(ray,n),0.,1.),3.1);
        vec3 sky=mix(vec3(.18,.27,.32),vec3(.53,.69,.78),.48+.49*slope.y);
        vec2 uv=proj.xy/proj.w+slope*vec2(.024,.058);
        float visible=mirrorWeight*(1.-smoothstep(.13,1.55,abs(wp.y-mirror)))*(1.-smoothstep(27.,58.,dist));
        // The town creek runs brown with peat, under alders that close above it.
        float brook=step(300.,wp.x)*step(wp.x,353.)*step(-135.,wp.z)*step(wp.z,16.);
        float roofed=brook*smoothstep(-133.,-124.,wp.z)*(1.-smoothstep(-20.,-3.,wp.z))*(1.-.35*season.x-.3*season.y);
        sky=mix(sky,mix(vec3(.038,.052,.026),vec3(.21,.26,.2),smoothstep(.52,.86,swirls*.5+riffle*.5)),.82*roofed);
        vec3 refl=sky;
        if(visible>0.) refl=mix(sky,texture2D(tDiffuse,clamp(uv,.002,.998)).rgb,visible);
        refl*=vec3(.73,.788,.795)*(1.-.41*shallow);
        vec3 tea=mix(vec3(.014,.046,.037),vec3(.063,.078,.046),shallow);
        tea=mix(tea,mix(vec3(.021,.017,.009),vec3(.082,.06,.032),shallow),brook);
        vec3 color=mix(tea*(.73+swirls*.49),refl,fresnel);
        float glint=pow(max(0.,dot(reflect(-ray,n),normalize(vec3(-1.,.83,.49)))),159.);
        float detail=noise(p*vec2(18.,67.)-vec2(0.,t*54.)+riffle*2.);
        float sparkle=smoothstep(1.06,1.43,r*.59+.45*detail+.22*riffle+.22*ring);
        color+=vec3(.71,.83,.91)*(.29*sparkle+1.23*glint);
        float alpha=(.64+.31*fresnel-.382*shallow)*(1.-smoothstep(1.00,1.32,edge+.08*(swirls-.5)));
        if(current.w>.5)alpha*=.47+season.x*.53;
        float frost=fbm(wp.xz*2.52);
        float flakes=fbm(wp.xz*15.7);
        float snow=smoothstep(.38-.16*brook,.869-.3*brook,frost*.78+flakes*.21+.27*shallow);
        vec3 ice=mix(mix(vec3(.181,.264,.328),vec3(.21,.235,.23),brook),mix(vec3(.667,.764,.889),vec3(.74,.785,.85),brook),snow);
        ice*=vec3(.857,.921,.993)*(.789+.37*flakes)*(1.-.12*overcast);
        float seam=abs(noise(wp.xz*.845+frost*.3)-.51);
        ice*=1.-.19*(1.-smoothstep(.002,.009,seam))*(1.-snow);
        color=mix(color,ice,season.z);
        alpha=mix(alpha,.988,season.z);
        color=mix(color,vec3(.69,.81,.87),1.-exp(-pow(dist*.00041,2.)));
        gl_FragColor=vec4(color,alpha);
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.Mesh(g, mat)
  scene.add(mesh)
  return {
    mesh,
    level(camera) {
      const { x, y, z } = camera.position
      if (x > 166 && x < 302 && z < -80 && z > -401 && y > marshLevel && y < marshLevel + 53) {
        mirror.value = marshLevel
        return marshLevel
      }
      const s = plan.nearest(x, z, 5)
      const active = s && s.dist < 19 && y > s.level && y - s.level < 29
      mirror.value = active ? s.level : -1000
      return active ? s.level : null
    },
  }
}

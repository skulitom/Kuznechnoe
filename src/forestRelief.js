import { forestTracks } from './forestPlan.js'
import { pondPaths } from './forestPondPlan.js'
import { pineTracks } from './ridgeClearings.js'
import { nearMarsh } from './railMarsh.js'
import { surveyCells, terrainHalf, terrainSize } from './terrainGrid.js'
import { nearBog } from './volkovskoye.js'

const { abs, ceil, floor, hypot, max, min, round, sin } = Math
const cells = surveyCells, side = cells + 1, step = terrainSize / cells

// Broader, low rolls under the trees away from the tread. Use the survey
// vertices themselves here, so even distant stands need no extra faces.
// All heights and offsets in this pass are in centimetres.
export function forestRelief(raw, data, paved, { cover }, house) {
  const keep = new Uint8Array(raw.length)
  function protect(x, z, metres) {
    const col = (x + terrainHalf) / step, row = (z + terrainHalf) / step, gap = metres / step
    const left = max(0, ceil(col - gap)), right = min(cells, floor(col + gap))
    if (left > right) return
    for (let j = max(0, ceil(row - gap)); j <= min(cells, floor(row + gap)); j++)
      keep.fill(1, j * side + left, j * side + right + 1)
  }
  function along(line, metres) {
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1], dx = line[i][0] - x, dz = line[i][1] - z
      const parts = max(1, ceil(hypot(dx, dz) / step))
      for (let j = 0; j <= parts; j++) protect(x + dx * j / parts, z + dz * j / parts, metres)
    }
  }
  // Leave the cuts made for paths, bridges, exposed rock and water intact.
  for (const [line, w] of [...paved, ...forestTracks]) along(line, 12 + w / 2)
  for (const { line } of pineTracks) along(line.map(p => [p.x, p.z]), 14)
  for (const line of pondPaths) along(line, 14)
  for (const [line] of data.rails) along(line, 17)
  for (const line of data.streams) along(line, 16)
  for (const [, ring] of data.lakes) along([...ring, ring[0]], 22)
  for (const [x, z, , size] of data.outcrops) protect(x, z, 8 + 2 * size)
  for (const face of data.crags) {
    const line = []
    for (let i = 1; i < face.length; i += 4) line.push([face[i] / 10, face[i + 1] / 10])
    along(line, 17)
  }
  // All four surrounding squares must be wooded. In rougher country
  // the surveyed slopes already give the ground its character.
  for (let j = 1; j < cells; j++) for (let i = 1; i < cells; i++) {
    const k = j * cells + i, p = j * side + i
    if (keep[p] || cover[k] !== 1 || cover[k - 1] !== 1 || cover[k - cells] !== 1 || cover[k - cells - 1] !== 1) continue
    const x = i * step - terrainHalf, z = j * step - terrainHalf
    if (house(x, z) < 22 || nearMarsh(x, z) || nearBog(x, z)) continue
    // Only look ahead, at heights this pass has not visited.
    const rise = max(abs(raw[p + 1] - raw[p]), abs(raw[p + side] - raw[p]))
    if (rise > 125) continue
    const fold = sin(.082 * x - .057 * z) + .73 * sin(.136 * z + .099 * x)
    const drift = 12 * sin(.227 * x + .184 * z + fold) + 9 * sin(.17 * z - .32 * x - fold)
    const rough = 7 * sin(.48 * x - .12 * z) * sin(.43 * z + .153 * x + fold)
    raw[p] += round((drift + rough) * min(1, (125 - rise) / 85))
  }
}

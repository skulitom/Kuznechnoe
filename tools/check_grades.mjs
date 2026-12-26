// Measure the shipped triangular terrain at intervals of at most a metre. These
// flag abrupt geometry and cross-slopes, not absolute elevation error.
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { sampler } from '../src/landscape.js'
import { journey } from '../src/journey.js'

export function audit(town, H) {
  const issues = []
  let length = 0,
    flagged = 0,
    edgeCount = 0,
    steep = 0,
    abrupt = 0
  for (const [idx, [line, w, dirt, name, bridge, stairs]] of town.roads.entries()) {
    if (bridge || stairs || dirt || w < 3 || !line.some(([x, z]) => Math.abs(x) < 1610 && Math.abs(z) < 1650))
      continue
    const road = journey(line)
    let across = 0,
      grade = 0,
      ripple = 0,
      xz = [],
      pg = [],
      pr = []
    // Use a symmetric stencil even on the final, fractional metre. Clamping
    // only the forward point to the endpoint invents a kink on a steady hill.
    const intervals = Math.ceil(road.length)
    const step = road.length / intervals
    for (let i = 1; i < intervals; i++) {
      let [x, z] = road.at(i * step),
        [a, b] = road.at((i - 1) * step),
        [c, e] = road.at((i + 1) * step)
      if (Math.abs(x) > 1610 || Math.abs(z) > 1650) continue
      let m = Math.hypot(c - a, e - b)
      if (!m) continue
      const D = [-w / 2, w / 2].map((k) => H(x + ((e - b) * k) / m, z - ((c - a) * k) / m) - H(x, z))
      let dist = Math.max(...D.map(Math.abs))
      // Rise/run uses distance along the centre line, including bends.
      // Express curvature as the second difference at one-metre spacing.
      let slope = Math.abs(H(a, b) - H(c, e)) / (2 * step)
      let bump = Math.abs(H(a, b) + H(c, e) - 2 * H(x, z)) / (step * step)
      if (dist > across) {
        across = dist
        xz = [Math.round(x), Math.round(z)]
      }
      if (slope > grade) {
        grade = slope
        pg = [Math.round(x), Math.round(z)]
      }
      if (bump > ripple) {
        ripple = bump
        pr = [Math.round(x), Math.round(z)]
      }
      length++
      if (dist > 0.22) edgeCount++
      if (slope > 0.155) steep++
      if (bump > 0.065) abrupt++
      if (dist > 0.22 || slope > 0.155 || bump > 0.065) flagged++
    }
    issues.push([
      idx,
      name,
      w,
      Math.round(road.length),
      +across.toFixed(2),
      xz,
      +grade.toFixed(2),
      pg,
      +ripple.toFixed(2),
      pr,
    ])
  }
  return { length, flagged, edgeCount, steep, abrupt, issues }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const town = JSON.parse(readFileSync('public/geo/town.json'))
  const raw = readFileSync(process.argv[2] || 'public/geo/height.bin')
  const H = sampler(new Int16Array(raw.buffer, raw.byteOffset, raw.byteLength / 2))
  const { issues, ...total } = audit(town, H)
  console.log(total)
  for (const [column, metric] of [
    [4, 'Edge to centre (m)'],
    [6, 'Grade (rise/run)'],
    [8, '1 m second difference (m)'],
  ]) {
    console.log(metric)
    for (const row of issues.sort((a, b) => b[column] - a[column]).slice(0, 10))
      console.log(row[0], row[1] || 'Unnamed', row[column], row[column + 1])
  }
}

import { Color } from 'three'
import { doorGravel } from './garages.js'
import { paving } from './paving.js'
import { shedDoor } from './yardDoors.js'

// Mapped outlines of the buildings around the eastern gravel turn.
// The winter view from across Novostroyek shows the low red and gray
// doors at the left and the short storage buildings on the right.
// Bay divisions and details around the blind sides are estimates.
const groups = new Map([
  // Building ID, front edge, bay count, end bays. Local IDs from placement.py.
  [-101, [0, 9, 0]],
  [-102, [0, 5, 0]],
  [-103, [0, 5, 0]],
  [-104, [1, 2, 0]],
  [-105, [2, 12, 0]],
  [621990888, [2, 3, 0]],
  [621990892, [2, 31, 0]],
  [621990893, [2, 4, 0]],
  [621990894, [3, 29, 0]],
  [621990895, [1, 3, 0]],
  [621990896, [2, 10, 0]],
  [621990897, [2, 2, 0]],
  [621990898, [2, 8, 0]],
  [621990899, [2, 9, 0]],
  [621990900, [0, 10, 0]],
  [621990901, [0, 13, 4]],
  [621990902, [0, 2, 0]],
  [621990903, [0, 2, 0]],
  [621990904, [0, 4, 0]],
  [621990905, [0, 5, 0]],
  [621990906, [0, 4, 0]],
])
export const eastStore = (id) => groups.has(id)

export function storeFronts(id, ring) {
  const [first, count, ends] = groups.get(id)
  const [[x, z], [X, Z], [U, V]] = ring.map((_, j) => ring[(first + j) % 4])
  const width = Math.hypot(X - x, Z - z),
    depth = Math.hypot(U - X, V - Z)
  const angle = Math.atan2(Z - z, X - x)
  const fronts = [{ x, z, angle, width, depth, count }]
  if (ends) fronts.push({ x: X, z: Z, angle: angle - Math.PI / 2, width: depth, depth: width, count: ends })
  return fronts
}

export function storeRow(id, ring, { H, frame, garageBatches, rod, gravel }) {
  const fronts = storeFronts(id, ring)
  // The long rows climb several metres. Step the roof every few doors
  // so the downhill end never turns into a two-storey blank wall.
  const front = fronts[0]
  const levels = ring.map((q) => H(...q))
  const stepped = fronts.length === 1 && Math.max(...levels) - Math.min(...levels) > 1.2
  const bay = front.width / front.count
  const row = frame(front.x, 0, front.z, front.angle)
  const point = (u, v) => {
    const q = row.local(u, 0, v)
    return [q.x, q.z]
  }
  const reach = stepped ? 2.08 : 2.49
  for (const f of fronts) {
    const { local } = frame(f.x, 0, f.z, f.angle)
    const corners = [[0.02, 0], [0.02, reach * 2], [f.width - 0.02, reach * 2], [f.width - 0.02, 0]]
    doorGravel(gravel, corners.map(([u, v]) => { const p = local(u, 0, v); return [p.x, p.z] }), H)
  }
  const sections = []
  for (let first = 0; first < front.count; ) {
    const start = first * bay
    let end = first + 1
    const ground = H(...point(start, 0))
    while (end < front.count && (!stepped || Math.abs(H(...point((end + 1) * bay, 0)) - ground) < 0.65)) end++
    const [x, z] = point(start, 0)
    const run = { ...front, x, z, width: bay * (end - first), count: end - first }
    const corners = [start, end * bay].flatMap((u) => [H(...point(u, 0)), H(...point(u, -front.depth))])
    sections.push({ first, fronts: [run, ...fronts.slice(1)], base: Math.min(...corners), eave: Math.max(...corners) + 2.68 })
    first = end
  }
  for (let i = 0; i < sections.length; i++) {
    storeSection(id, sections[i], sections[i - 1], sections[i + 1], { H, frame, garageBatches, rod })
  }
}

function storeSection(id, { first, fronts, base, eave }, left, right, { H, frame, garageBatches, rod }) {
  const { x, z, angle, width: w, depth: d } = fronts[0]
  const { local, box } = frame(x, 0, z, angle)
  const roof = (u, v) => local(u, eave + v * 0.018, v)
  const { stone, metal, cover } = garageBatches
  const tint = id === 621990901 ? 0xcec1aa : 0xb6aea2
  // Only the exposed part of the higher end wall shows at a step. Carry
  // the courses down to the lower roof and fold a zinc apron over the joint.
  for (const [u, v, U, V, neighbour] of [
    [0, 0, w, 0],
    [w, 0, w, -d, right],
    [w, -d, 0, -d],
    [0, -d, 0, 0, left],
  ]) {
    const len = Math.hypot(U - u, V - v) / 4.68
    const a = roof(u, v), b = roof(U, V)
    const low = base - .72
    let start = low, end = low
    if (neighbour) {
      const rise = eave - neighbour.eave
      if (rise < 0 || (rise === 0 && u === 0)) continue
      const out = u === 0 ? -1 : 1
      const edge = (offset, h, t) => local(u + out * offset, neighbour.eave + h + .018 * t, t)
      const fold = (l, y, r, Y) => metal.face([
        edge(l, y, .32), edge(r, Y, .32), edge(r, Y, -d - .21), edge(l, y, -d - .21),
      ], 0x8a8b81, [0, 0, .11, 0, .11, len, 0, len])
      if (rise === 0) {
        fold(-.27, 0, -.255, .053)
        fold(-.255, .053, .255, .053)
        fold(.255, .053, .27, 0)
        continue
      }
      fold(0, Math.min(.2, rise), .17, .046)
      fold(.17, .046, .18, 0)
      start = a.y - rise
      end = b.y - rise
    } else if (u === U) rod(a, b, .05, 0x575049)
    stone.face([local(u, start, v), local(U, end, V), b, a], tint, [
      0, (start - low) / 3.6, len, (end - low) / 3.6, len, (b.y - low) / 3.6, 0, (a.y - low) / 3.6,
    ])
  }
  cover(roof(-0.21, 0.32), roof(w + 0.21, 0.32), roof(-0.21, -d - 0.21), 0x716c67)
  const a = left ? 0 : -.175, b = right ? w : w + .175
  for (const v of [0.12, -d - 0.09]) box((a + b) / 2, eave + v * 0.018 - 0.074, v, b - a, 0.128, 0.26, 0x534f48)
  for (const [side, f] of fronts.entries()) {
    const { local: p, box: trim } = frame(f.x, 0, f.z, f.angle)
    const span = f.width / f.count
    const width = Math.min(3.21, span - 0.52)
    const paint = [0x765d4e, 0x686965, 0x535950, 0x2e4a4e, 0x685b54, 0x586365, 0x605347]
    const point = (u, v) => {
      const q = p(u, 0, v)
      return [q.x, q.z]
    }
    // The existing meter drops meet a conduit beneath the eaves. On the
    // return with four doors the line follows the roof pitch downhill.
    const conduit = (u, d = .021) => p(u, eave - .177 - (side ? .018 * u : 0), d)
    if (f.count >= 2) {
      const last = (f.count - f.count % 2) * span - .108
      rod(conduit(.11, -.02), conduit(.11), .033, 0x494740)
      rod(conduit(.11), conduit(last), .021, 0x564e43)
    }
    const seed = Math.abs(id) + first
    for (let i = 0; i < f.count; i++) {
      const u = span * (i + 0.5)
      const ground = [-width / 2, 0, width / 2].map((t) => H(...point(u + t, 0.11)))
      const y = Math.max(...ground) + 0.094, low = Math.min(...ground) - 0.15
      const colour = id === 621990901 && !side && i === 10 ? 0xa3382d : paint[(seed + i * 3) % paint.length]
      const pos = p(u, y, 0)
      shedDoor(frame(pos.x, pos.y, pos.z, f.angle), garageBatches, width, 2.18, colour, seed + i)
      trim(u, (y + low) / 2, 0.131, width + 0.25, y - low, 0.29, 0x827668)
      trim(u, y + 2.316, 0.058, width + 0.36, 0.099, 0.126, 0x958d80)
      if (i % 2) {
        const at = u + span * 0.5 - 0.108
        trim(at, y + 1.584, 0.084, 0.191, 0.282, 0.171, 0x716d61)
        trim(at, y + 1.62, 0.174, 0.116, 0.066, 0.031, 0x252925)
        rod(p(at, y + 1.71, .021), conduit(at), .017, 0x3f372f)
      }
      if (!side && i % 4 === 1) {
        const top = roof(u, -d * 0.49)
        const q = top.clone().setY(top.y + 0.72)
        rod(top, q, 0.086, 0x413835)
        rod(q, q.clone().setY(q.y + 0.054), 0.137, 0x534b46)
      }
    }
  }
}

export const yieldPost = [1718.9, -68.4]
export const yardPoles = [
  [1706.3, -93.8],
  [1723.8, -100.7],
  [1732.6, -115.2],
]
export function eastApron({ H, frame, strip, gravel, rod, cable, plants, roadLookup }) {
  // The tyre tracks divide within one gravel surface. Fit its flared
  // perimeter to the terrain triangles rather than covering the tarmac.
  const verge = new Color(0x9f8e78)
  for (const quad of [
    [
      [1728, -64.2],
      [1751.5, -65.2],
      [1731, -94],
      [1709, -91],
    ],
    [
      [1709, -91],
      [1731, -94],
      [1712, -112],
      [1699, -98],
    ],
    [
      [1709, -91],
      [1699, -98],
      [1670, -86.5],
      [1678, -79],
    ],
    // Fill the shallow vee where the left wheel track joins the fork.
    [
      [1678, -79],
      [1709, -91],
      [1718, -77.5],
    ],
    [
      [1718, -77.5],
      [1709, -91],
      [1728, -64.2],
    ],
    [
      [1699, -98],
      [1712, -112],
      [1701, -128],
      [1693, -116],
    ],
  ])
    paving(
      gravel,
      quad.map(([x, z]) => [x, z, x / 5.1, z / 5.1]),
      0.031,
      verge,
      H,
    )
  strip(
    gravel,
    [
      [1731, -81],
      [1715, -85],
      [1704, -89],
      [1693, -92],
    ],
    6.3,
    0.052,
    0x9f9079,
    4.8,
  )
  // Power line on the verge.
  let start
  for (const [x, z] of yardPoles) {
    const { local } = frame(x, H(x, z), z, -0.46)
    const top = local(0, 6.17, 0)
    rod(local(0, -0.15, 0), top, 0.091, 0x514439)
    rod(local(-0.68, 5.82, 0), local(0.68, 5.82, 0), 0.045, 0x463932)
    if (start) {
      let prev = start
      for (let i = 1; i <= 10; i++) {
        const q = start.clone().lerp(top, i / 10)
        q.y -= 0.49 * Math.sin((Math.PI * i) / 10)
        cable(prev, q, 0x272524)
        prev = q
      }
    }
    start = top
  }
  for (const [x, z, h, k] of [
    [1705, -67.5, 6.5, 1],
    [1708, -69, 3, -1],
    [1738, -95, 3.6, 3],
    [1741, -89, 2.8, -3],
    [1751, -78, 8.2, 2],
    [1741, -82, 3.1, -1],
    [1744, -80, 5.2, 2],
    [1745, -78, 2.8, 3],
    [1739, -86, 3.7, 3],
    [1718, -156, 12, -3],
    [1712, -155, 9.2, -2],
    [1709, -157, 8.8, -2],
    [1753, -82, 5.9, -2],
    [1758, -76, 4.5, -3],
    [1693, -128.1, 7.2, -2],
    [1654, -76, 5.1, 3],
  ]) {
    if (!roadLookup.blocked(x, z, null, 1.35)) plants.trees.push([x, z, h, k])
  }
  // Sparse alder stems remain visible on the snow-covered verge.
  for (let i = 0; i < 118; i++) {
    const right = i % 2 === 0
    const x = (right ? 1748 : 1709) + 9 * Math.sin(i * 4.78)
    const z = (right ? -82 : -74) + 5 * Math.sin(i * 0.76)
    if (roadLookup.blocked(x, z, null, 1.5) || (!right && z < -78)) continue
    const h = 0.51 + 0.74 * Math.cos(i * 2.48) ** 2
    if (i % 3 === 0) {
      const { local } = frame(x, H(x, z), z, 2.4 * i)
      const height = h * (i % 5 === 0 ? 3.2 : 1.6)
      const tip = local(0.17, height, -0.2)
      rod(local(0, -0.04, 0), tip, 0.023, 0x655044)
      for (let j = 0; j < 4; j++) {
        const a = i + 2.4 * j
        rod(
          local(0.09, height * (0.27 + j * 0.13), -0.07),
          local(0.4 * Math.cos(a), height * (0.73 + j * 0.08), 0.41 * Math.sin(a)),
          0.013,
          0x554435,
        )
      }
    }
    plants.shrubs.push(x, H(x, z) - 0.08, z, h, 4 + (i % 4), 0.51, (i * 0.25) % 1, (i * 0.36) % 1)
  }
}

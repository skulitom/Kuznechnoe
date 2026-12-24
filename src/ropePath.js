// Where a rope lies and hangs. From its tree it runs over the ground to the edge and down the rock,
// out round every bulge and plumb below it. Everybody works this out alone from the same few numbers,
// see ropePlan.js, so nothing of it goes over the wire.
//
// `floorAt(x, z, y)` is the highest place to stand there that is not above y, and `faces` are the
// drawn faces of the rock near by, both as for the climber in climb.js.
import { bark } from './cragField.js'

const { abs, atan2, ceil, cos, floor, hypot, max, min, round, sin } = Math
const none = -Infinity
// How finely the way is measured, and how far the rope keeps off the rock.
const stride = 0.1, thick = 0.014
// The tree may stand this far behind the edge. Lower edges need no rope.
export const furthest = 12, least = 2.2
// It has a knot every 35 cm, so that hands can hold it.
export const apart = 0.35
// The rope goes round the trunk at the height of a hip.
export const knotHigh = 0.75

// Pulled tight, it only touches what sticks out of the ground.
function tight(points) {
  const over = []
  for (const p of points) {
    for (let a, b; over.length > 1; over.pop()) {
      a = over.at(-2)
      b = over.at(-1)
      if ((b[0] - a[0]) * (p[1] - a[1]) < (b[1] - a[1]) * (p[0] - a[0])) break
    }
    over.push(p)
  }
  return over
}

// The rock where the plane of the rope cuts it: for each height, how far out it begins and ends.
function section(faces, x, z, dx, dz, from, to, low, high) {
  const rows = Array.from({ length: ceil((high - low) / stride) + 1 }, () => [])
  const west = min(x + dx * from, x + dx * to), east = max(x + dx * from, x + dx * to), north = min(z + dz * from, z + dz * to), south = max(z + dz * from, z + dz * to)
  const cross = (points, a, b, sa, sb) => {
    const k = sa / (sa - sb)
    points.push([(a[0] - x + (b[0] - a[0]) * k) * dx + (a[2] - z + (b[2] - a[2]) * k) * dz, a[1] + (b[1] - a[1]) * k])
  }
  faces(west - 0.05, low, north - 0.05, east + 0.05, high, south + 0.05, (ax, ay, az, bx, by, bz, cx, cy, cz, kind) => {
    if (kind === bark) return
    const side = (X, Z) => (X - x) * dz - (Z - z) * dx || 1e-9, sa = side(ax, az), sb = side(bx, bz), sc = side(cx, cz)
    if (sa > 0 === sb > 0 && sb > 0 === sc > 0) return
    const a = [ax, ay, az], b = [bx, by, bz], c = [cx, cy, cz], points = []
    if (sa > 0 !== sb > 0) cross(points, a, b, sa, sb)
    if (sb > 0 !== sc > 0) cross(points, b, c, sb, sc)
    if (sc > 0 !== sa > 0) cross(points, c, a, sc, sa)
    // Which way the face looks: out over the edge, or back at the wall.
    const out = ((by - ay) * (cz - az) - (bz - az) * (cy - ay)) * dx + ((bx - ax) * (cy - ay) - (by - ay) * (cx - ax)) * dz > 0
    const [[r, h], [s, i]] = points
    if (h === i) return
    for (let k = max(0, ceil((min(h, i) - low) / stride)); k <= min(rows.length - 1, floor((max(h, i) - low) / stride)); k++)
      rows[k].push({ r: r + (s - r) * (low + k * stride - h) / (i - h), out })
  })
  for (const row of rows) row.sort((a, b) => a.r - b.r)
  // The way out of the rock for whatever is at r. In the open that is no way at all.
  return (r, h) => {
    const next = rows[max(0, min(rows.length - 1, round((h - low) / stride)))].find(hit => hit.r > r - 0.012)
    return next?.out ? next.r + thick : none
  }
}

export function ropePath({ x, y, z, yaw, length }, { floorAt, faces = () => {} }, trunk = 0.12) {
  const dx = -sin(yaw), dz = -cos(yaw), floorOut = (r, h) => floorAt(x + dx * r, z + dz * r, h)
  const place = ([r, h]) => ({ x: x + dx * r, y: h, z: z + dz * r })
  // Over the ground from r at the height h, right up to where it breaks off.
  function toEdge(r, h, most) {
    const way = [[r, h + thick]]
    for (; r < most; r += stride) {
      if (floorOut(r + 0.35, h + 0.5) < h - 1) {
        for (let k = 1, next; k < 18 && (next = floorOut(r + k * 0.02, h + 0.1)) > h - 0.2; k++) way.push([r + k * 0.02, (h = next) + thick])
        return way
      }
      h = floorOut(r + stride, h + 0.5)
      if (h === none) return
      way.push([r + stride, h + thick])
    }
  }
  const ground = toEdge(trunk, floorOut(trunk, y + 0.5), furthest + 2)
  if (!ground) return
  const line = tight([[trunk, y], ...ground.slice(1)])
  let [r, h] = ground.at(-1)
  const lip = { r, y: h }
  let used = 0
  for (let i = 1; i < line.length; i++) used += hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])
  const tied = used, bottom = h - max(1, length - used) - 1, rock = section(faces, x, z, dx, dz, r - 0.6, r + 6, bottom, h + 0.2)
  const go = (s, i) => {
    used += hypot(s - r, i - h)
    r = s
    h = i
    line.push([r, h])
  }
  let landed = false
  while (used < length) {
    const below = h - min(stride, max(0.01, length - used))
    let out = max(r, rock(r, below))
    const level = floorOut(out, h + 0.05)
    if (level > below + 0.02) {
      // Something to stand on is a ledge with another edge close by, or the end. A steep place is only
      // gone over.
      if (floorOut(out + 0.8, level + 0.3) > level - 0.9) {
        const ledge = toEdge(out, level, out + 2.4)
        if (!ledge) {
          go(out, level + thick)
          landed = true
          break
        }
        for (const p of tight([[r, h], ...ledge]).slice(1)) go(...p)
      }
      let over = max(out, r)
      while (over < out + 3 && floorOut(over, h + 0.05) > below + 0.02) over += 0.02
      out = max(over, rock(over, below))
    }
    go(out, below)
  }
  // The knots, from just behind the edge to the end.
  const knots = []
  for (let i = 1, gone = 0, next = max(0.4, tied - 0.65); i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], long = hypot(b[0] - a[0], b[1] - a[1])
    for (; next <= gone + long && next < used - 0.12; next += apart) {
      const k = (next - gone) / (long || 1)
      knots.push(place([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]))
    }
    gone += long
  }
  const end = { ...place([r, h]), landed }
  return {
    dx, dz, tied, used, knots, end,
    points: line.map(place), lip: { ...place([lip.r, lip.y]), r: lip.r }, drop: lip.y - h, spare: length - used,
    west: min(...knots.map(k => k.x)), east: max(...knots.map(k => k.x)), north: min(...knots.map(k => k.z)), south: max(...knots.map(k => k.z)),
  }
}

// The edge that somebody at x, z with their boots at y looks over, if there is one a step or two ahead.
export function edgeAhead({ x, y, z, yaw }, floorAt, far = 1.7) {
  const dx = -sin(yaw), dz = -cos(yaw)
  for (let d = 0, h = y; d < far; d += stride) {
    if (floorAt(x + dx * (d + 0.5), z + dz * (d + 0.5), h + 0.5) < h - 1.5) return { x: x + dx * d, y: h, z: z + dz * d, d }
    const next = floorAt(x + dx * (d + stride), z + dz * (d + stride), h + 0.5)
    if (abs(next - h) > 1) return
    h = next
  }
}

// Where a rope could be tied for whoever stands at an edge and looks over it. It falls where they
// look, from the best tree behind them. `trees(x, z, reach)` are the trunks near a place as
// { x, z, foot, r }. Without a tree the answer is 'bare', and away from an edge there is none.
export function ropeSpot(walker, land, trees, length = 30) {
  const edge = edgeAhead(walker, land.floorAt)
  if (!edge) return
  const dx = -sin(walker.yaw), dz = -cos(walker.yaw)
  const behind = trees(edge.x, edge.z, furthest).map(t => {
    const X = edge.x - t.x, Z = edge.z - t.z, far = hypot(X, Z)
    return { ...t, far, yaw: atan2(-X, -Z), straight: (X * dx + Z * dz) / (far || 1) }
  }).filter(t => t.r >= 0.065 && t.far > t.r + 0.5 && t.straight > 0.35 && abs(t.foot - edge.y) < 3)
  // Close by, stout, and not too far round to the side.
  behind.sort((a, b) => a.far + 3 * (1 - a.straight) - 6 * min(0.2, a.r) - b.far - 3 * (1 - b.straight) + 6 * min(0.2, b.r))
  for (const t of behind.slice(0, 4)) {
    const rope = { x: t.x, y: t.foot + knotHigh, z: t.z, yaw: t.yaw, length }, path = ropePath(rope, land, t.r)
    if (path && path.drop >= least && hypot(path.lip.x - edge.x, path.lip.z - edge.z) < 1.2) return { rope, path }
  }
  return 'bare'
}

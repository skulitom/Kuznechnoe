import { dist, lineDistances, mix } from './lineGeometry.js'

export function journey(line) {
  const distances = lineDistances(line)
  const length = distances.at(-1)
  function at(d) {
    if (d <= 0) return line[0]
    if (d >= length) return line.at(-1)
    const i = distances.findIndex((s) => s > d)
    return mix(line[i - 1], line[i], (d - distances[i - 1]) / (distances[i] - distances[i - 1]))
  }
  function pose(d, H, onFoot) {
    const [x, z] = at(d)
    const a = at(d - (onFoot ? 3 : 45)),
      b = at(d + (onFoot ? 10 : 61))
    const yaw = Math.atan2(a[0] - b[0], a[1] - b[1])
    const back = onFoot ? 0 : 76,
      front = onFoot ? 12 : 18
    const X = x + Math.sin(yaw) * back,
      Z = z + Math.cos(yaw) * back
    const f = onFoot
      ? [...at(Math.min(length, d + front))]
      : [x - Math.sin(yaw) * front, z - Math.cos(yaw) * front]
    if (length - d < 16) {
      f[0] = x - 2
      f[1] = z + (onFoot ? 11 : 32)
    }
    const target = {
      foot: onFoot,
      from: [X, H(X, Z) + (onFoot ? 1.77 : 62), Z],
      to: [f[0], H(...f) + (onFoot ? 1.53 : 1.3), f[1]],
      fov: onFoot ? 76 : 56,
    }
    // Report the actual look direction so a walker takes over without
    // turning at a bend, on the steps or at the shore.
    const dx = X - f[0],
      dz = Z - f[1]
    const pitch = Math.atan2(target.from[1] - target.to[1], Math.hypot(dx, dz))
    return { x, z, yaw: Math.atan2(dx, dz), pitch, r: 96, target }
  }
  // Resolve the intermediate stops once by position. A junction added
  // upstream can change the waypoint indices without moving a stop.
  const nearest = (point) => {
    let best = 0
    for (let i = 1; i < line.length; i++) {
      if (dist(line[i], point) < dist(line[best], point)) best = i
    }
    return distances[best]
  }
  const stops = [
    { label: 'Town', d: 0 },
    { label: 'Substation', d: nearest([464.3, -120.7]) },
    { label: 'Rail crossing', d: nearest([284.1, -112.7]) },
    { label: 'Forest road', d: nearest([-375.9, -791]) },
    { label: 'Lake road', d: nearest([-650, -1413.9]) },
    { label: 'Beach', d: length },
  ]
  return { length, at, distances, pose, stops }
}

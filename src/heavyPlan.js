// Things that take two: a stuck car, a heavy log, a stone over a children's
// secret, and a flat roof that is out of reach except from a friend's shoulders.
const { sin, cos, hypot, abs, atan2, min, max, PI } = Math

export const holds = ['log', 'car', 'stone']

// The brick hut by the railway on Zelyonaya Street. `u` runs along its short
// side and `w` along the long one.
const hut = { x: 500.35, z: 511.05, a: -.236 }
export const onHut = (u, w) => ({ x: hut.x + cos(hut.a) * u - sin(hut.a) * w, z: hut.z + sin(hut.a) * u + cos(hut.a) * w })
// The way into the wall at the end of the hut, and the way out over the tracks.
export const hutEnd = PI - hut.a, trackSide = -PI / 2 - hut.a
export const hutTop = 16.8
export const ladder = { ...onHut(2.55, -6.62), foot: onHut(2.55, -6.95), top: onHut(2.55, -5.5), yaw: atan2(sin(hut.a), -cos(hut.a)) }
// A plank on two stacks of bricks, for two, facing the trains.
export const plank = { ...onHut(-2.55, .4), a: hut.a + PI / 2, width: 1.9, height: .45, back: -1, pitch: .06, roof: true }
export const vent = { ...onHut(-.75, 1.9), a: hut.a, w: .46, h: .78 }

// It slid off the road into a rut. Two can rock it out, and then it rolls back
// onto the gravel. `go` counts from 0 in the rut to 1 at its edge and 2 on the road.
const rut = { x: 513.2, z: 491, a: 1.9 }, ahead = [1.05, 5.3]
export function carAt(go) {
  const far = go < 1 ? ahead[0] * go : ahead[0] + (ahead[1] - ahead[0]) * (1 - (2 - go) ** 2)
  return { x: rut.x + cos(rut.a) * far, z: rut.z + sin(rut.a) * far, a: rut.a, far }
}
const local = ({ x, z, a }, X, Z) => [(X - x) * cos(a) + (Z - z) * sin(a), (Z - z) * cos(a) - (X - x) * sin(a)]
const world = ({ x, z, a }, u, v) => ({ x: x + cos(a) * u - sin(a) * v, z: z + sin(a) * u + cos(a) * v })
export function carBlocks(go, x, z) {
  if (abs(x - rut.x) > 9 || abs(z - rut.z) > 9) return false
  const [u, v] = local(carAt(go), x, z)
  return abs(u) < 2.42 && abs(v) < 1.12
}
// Its outline, for whoever walks up to it or climbs on it, and what can lie on it.
const halfCar = [2, .7], rim = .45
export function carOutline(go) {
  const at = carAt(go), p = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => { const q = world(at, i * halfCar[0], j * halfCar[1]); return [q.x, q.z] })
  const xs = p.map(q => q[0]), zs = p.map(q => q[1])
  return { p, west: min(...xs) - rim, east: max(...xs) + rim, north: min(...zs) - rim, south: max(...zs) + rim }
}

// Where the hands go and where two people stand to it.
export const lid = { x: 1166.5, z: 63, a: .5 }, hinge = .46, tilt = 1.02
const logHalf = 1.12
export const logHome = { x: 648.2, z: -137.2, a: .5 }
export const logLength = 2 * logHalf + .1, reach = 2 * logHalf + .72
export const logEnd = ({ x, z, a }, end) => ({ x: x + end * logHalf * cos(a), z: z + end * logHalf * sin(a) })
export const between = (p, q) => ({ x: (p.x + q.x) / 2, z: (p.z + q.z) / 2, a: atan2(q.z - p.z, q.x - p.x) })
// The log can turn as the bearers move. The car moves lengthwise, so
// even two pictures at different stages of a push agree on its sides.
export function sameGrip(kind, p, q) {
  if (kind === 'log') return hypot(p.x - q.x, p.z - q.z) < reach / 2
  const base = kind === 'car' ? rut : lid
  return (local(base, p.x, p.z)[1] < 0) === (local(base, q.x, q.z)[1] < 0)
}
export function places(kind, state) {
  if (kind === 'log') return [-1, 1].map(end => {
    const { x, z, a } = state.log, d = logHalf + .36
    return { x: x + end * d * cos(a), z: z + end * d * sin(a), yaw: atan2(end * cos(a), end * sin(a)), end }
  })
  const base = kind === 'car' ? carAt(state.car) : lid, back = kind === 'car' ? -2.68 : -.72
  return [-.44, .44].map(v => ({ ...world(base, back, kind === 'car' ? v : v * .8), yaw: atan2(-cos(base.a), -sin(base.a)) }))
}
// The two hands of somebody who stands there, above the ground under the thing.
export function handsOn(kind, state, p) {
  if (kind === 'log') {
    const { x, z, a } = state.log, end = (p.x - x) * cos(a) + (p.z - z) * sin(a) < 0 ? -1 : 1
    return [-1, 1].map(side => ({ x: x + end * (logHalf - .06) * cos(a) + side * .13 * sin(a) * end, z: z + end * (logHalf - .06) * sin(a) - side * .13 * cos(a) * end, up: .14 + state.lift[end > 0 ? 1 : 0] }))
  }
  const base = kind === 'car' ? carAt(state.car) : lid, [, v] = local(base, p.x, p.z)
  const turn = tilt * state.stone
  return [-1, 1].map(side => kind === 'car' ? { ...world(base, -2.23, v + side * .2), up: .86 }
    : { ...world(base, hinge - 2 * hinge * cos(turn), v + side * .13), up: .07 + 2 * hinge * sin(turn) })
}

// The host's word on where the log lies, in which fire, and how far the car is.
const round = n => Math.round(n * 100) / 100
export const writeHeavy = ({ log: { x, z, a, fire }, car }) => [round(x), round(z), round(a), fire, round(car)].join(' ')
export function readHeavy(text) {
  const n = text.length < 60 ? text.split(' ').map(Number) : [], [x, z, a, fire, car] = n
  if (n.length === 5 && n.every(Number.isFinite) && abs(x) < 4000 && abs(z) < 4000 && abs(a) < 7 && Number.isInteger(fire) && fire >= 0 && car >= 0 && car <= 2) return { log: { x, z, a, fire }, car }
}

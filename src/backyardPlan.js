// Hens and watchdogs on the edge of town: which yards keep them, and what stands there.
// Everybody remembers the crowing and the barking. Which yard had which animal is made up,
// but every yard, shed and garage is one that is really there.
import { site } from './allotmentPlan.js'
import { raining } from './conditions.js'

const { PI, cos, hypot, max, min, sin } = Math
const [summer, winter] = [1, 3]

// ----- The hens -----
// A run of wire `w` along the front and `d` deep, turned by `a` so that its gate faces the
// way in. The coop stands at the back. Where `w` is missing, the hens have the whole yard.
const yard = ({ x, z, a, w, d, coop: [u, v], turn = 0, ...more }) => {
  const run = site(x, z, w ?? 9, d ?? 7, a), [cx, cz] = run.point(u, v)
  return { ...more, x, z, a, w, d, run, coop: site(cx, cz, 2.3, 1.7, a + turn) }
}
export const henYards = [
  // By the lane from Novostroyek to the church, before the sheds.
  yard({ id: 'novostroyek', x: 1251, z: 164, a: 1.963, w: 8.4, d: 6.6, coop: [1.9, -2.1], hens: ['brown', 'white', 'speckled', 'brown', 'black'], rooster: 'red' }),
  // The plots below the plank sheds opposite No. 8.
  yard({ id: 'south', x: 17.3, z: 58, a: 1.57, w: 8, d: 6.4, coop: [-1.8, -2], hens: ['white', 'white', 'brown', 'speckled'], rooster: 'white' }),
  yard({ id: 'gardens', x: 2056, z: 2664, a: 0, w: 8.6, d: 6.8, coop: [-2, -2.2], hens: ['speckled', 'brown', 'white', 'black', 'brown', 'speckled'], rooster: 'dark', chicks: 5 }),
  yard({ id: 'almaz', x: -901, z: -2617, a: -.56, w: 8, d: 6.4, coop: [1.8, -2], hens: ['brown', 'black', 'brown', 'white'], rooster: 'red' }),
  // At the farm they go about on the sand between the shop and the hill.
  yard({ id: 'milka', x: 242.6, z: 798, a: -PI / 2, coop: [.4, -4.3], hens: ['white', 'brown', 'speckled', 'white', 'brown', 'black'], rooster: 'dark', chicks: 4 }),
]
export const gateWide = 1.5
// The wire round a run, with the gate standing open in the front.
export function runFence({ run, w, d }) {
  if (!w) return []
  const p = (u, v) => run.point(u, v), l = w / 2, r = d / 2, gate = -.12 * w
  return [[p(gate - gateWide / 2, r), p(-l, r), p(-l, -r), p(l, -r), p(l, r), p(gate + gateWide / 2, r)]]
}
export const gateOf = ({ run, w, d }) => w ? { hinge: run.point(-.12 * w + gateWide / 2, d / 2), at: run.point(-.12 * w, d / 2) } : null
export const trough = ({ run, w }) => w ? run.point(-.27 * w, -.4) : run.point(-2.2, -2.8)
export const bowl = ({ run, w }) => w ? run.point(.33 * w, 1.1) : run.point(2.4, -3)

// By day they are out. They shelter under the coop when it is wet, and sleep in it.
export const henHours = s => s.timeOfDay === 'morning' || s.timeOfDay === 'daytime' || s.timeOfDay === 'evening' && s.season === summer
export const henShelter = s => raining(s.weather) || s.weather === 'snow'
// How likely a rooster is to crow in any ten seconds.
export const crowing = s => s.weather === 'thunderstorm' ? 0 : { morning: .3, daytime: .09, evening: .05, night: .006 }[s.timeOfDay] * (henShelter(s) ? .4 : 1)

// ----- The dogs -----
// `chain`: a kennel and a chain of that length. `run`: a yard behind wire, as [along, deep].
// `hole`: shut in a garage, with a gap torn in the foot of the door for its nose.
const chained = (id, x, z, a, coat, size, chain = 4) => {
  const kennel = site(x, z, 1.05, 1.3, a)
  return { id, kind: 'chain', a, coat, size, chain, kennel, ring: kennel.point(.38, .72), home: kennel.point(-.1, 1.25), inside: kennel.point(0, .12) }
}
const behindDoor = (id, x, z, a, wide, coat, size, side = 1) => {
  const [hx, hz] = site(x, z, 1, 1, a).point(side * (wide / 2 - .44), 0)
  return { id, kind: 'hole', a, coat, size, door: [x, z], wide, hole: [hx, hz] }
}
const loose = (id, x, z, a, w, d, coat, size) => {
  const run = site(x, z, w, d, a), kennel = site(...run.point(w / 2 - 1.1, -d / 2 + .95), 1.05, 1.3, a)
  return { id, kind: 'run', a, coat, size, run, w, d, kennel, home: kennel.point(0, 1.2), inside: kennel.point(0, .12) }
}
export const watchdogs = [
  // At the end of the long row of garages off Novostroyek, and inside one of them.
  chained('row', 1378.64, 61.6, .467, 'shepherd', 1.06),
  behindDoor('bay', 1387.85, 36.22, 2.04, 3.04, 'black', 1.1),
  // Behind the wire by the lane to the church it runs along with whoever passes.
  loose('lane', 1255.95, 202.3, 1.373, 12.4, 4.4, 'wolf', 1.02),
  behindDoor('shed', 1264.16, 244.96, 1.274, 3.04, 'red', .96, -1),
  // By the green garage on Priozerskoye Shosse, and behind a door across from it.
  chained('highway', -313.9, -668.55, -.326, 'black', 1.1),
  behindDoor('brick', -326.7, -695.38, 1.23, 2.72, 'wolf', 1.06),
  // The garages between the station and the houses.
  behindDoor('station', 913.3, 989.2, -.52, 3.04, 'shepherd', 1.02),
  // The grey garages on the second track of the south road.
  chained('track', 100.6, 97.9, .785, 'red', .96),
  chained('almaz', -892.6, -2583.6, PI, 'wolf', 1, 3.8),
  chained('gardens', 2229.4, 2690.2, -.86, 'black', .94, 3.4),
]
// The three walls of wire that close a yard behind a fence that was there already.
export function pen({ run, w, d }) {
  const p = (u, v) => run.point(u, v), l = w / 2, r = d / 2
  return [[p(-l, r), p(-l, -r), p(l, -r), p(l, r)]]
}
export const penHigh = 1.5, runHigh = 1.25
// In the wet and in winter a dog lies in its kennel with its head out.
export const indoors = s => raining(s.weather) || s.weather === 'snow' || s.season === winter

// ----- The ground -----
const distance = ([x, z], [a, b], X, Z) => {
  const dx = a - x, dz = b - z, t = max(0, min(1, ((X - x) * dx + (Z - z) * dz) / (dx * dx + dz * dz || 1)))
  return hypot(X - x - t * dx, Z - z - t * dz)
}
// Estimated single-file tracks from the open gates. End just inside the
// mapped lane so the road's shoulder covers the tip of each worn strip.
const approaches = {
  novostroyek: [.96, [1247.3, 161.5], [1245.9, 161.5], [1244.4, 162.1], [1242.9, 162.2]],
  // Cut across the inside of the bend below the plank sheds.
  south: [.84, [12.6, 56.9], [11, 56.2], [9.4, 54.9], [8.3, 53.1], [7.9, 51.8]],
  // Down the bank to Beryozovaya.
  gardens: [.79, [2055, 2668.9], [2055.6, 2670.5], [2056.9, 2673], [2058.6, 2674.8], [2060.3, 2677.3]],
  // Between the two spruces on Second Line. Stay west of the low
  // boughs of the taller one until the turn down to the lane.
  almaz: [.88, [-899.6, -2612.8], [-899.6, -2611.1], [-899.4, -2609.9], [-898.8, -2608.6], [-897.8, -2606.8], [-897.3, -2605.2]],
}
export const gatePaths = henYards.filter(y => y.w).map(y => {
  const [width, ...way] = approaches[y.id]
  const inside = y.run.point(-.12 * y.w, y.d / 2 - 1.2)
  return [[inside, gateOf(y).at, ...way], width, true]
})
// Trodden earth as strips [points, width]: the run, the way to its gate, and the round a dog treads.
export const troddenEarth = [
  ...henYards.flatMap(({ run, w, d }) => {
    if (!w) return []
    const l = w / 2 - 1.25, r = d / 2 - 1.2, rows = []
    for (let v = -r; v <= r + .01; v += r) rows.push([[run.point(-l, v), run.point(l, v)], 2.6])
    return rows
  }),
  ...gatePaths,
  ...watchdogs.flatMap(({ kind, ring, chain, run, w, d }) => kind === 'chain'
    ? [[Array.from({ length: 13 }, (_, i) => [ring[0] + (chain - 1) * sin(i * PI / 6), ring[1] + (chain - 1) * cos(i * PI / 6)]), 2.2], [[[ring[0] - 1.6, ring[1]], [ring[0] + 1.6, ring[1]]], 2.8]]
    : kind === 'run' ? [[[run.point(-w / 2 + .7, d / 2 - .8), run.point(w / 2 - .7, d / 2 - .8)], 1.5], [[run.point(w / 2 - 1.1, d / 2 - .8), run.point(w / 2 - 1.1, -.4)], 1.5]] : []),
]
// No bush or tree grows on a yard.
const spots = [
  ...gatePaths.map(([path, width]) => {
    const [x, z] = path[1]
    const r = max(...path.map(([a, b]) => hypot(a - x, b - z))) + width / 2
    return { x, z, r, on: (a, b, pad) => path.some((p, i) => i && distance(path[i - 1], p, a, b) < width / 2 + pad) }
  }),
  ...henYards.map(({ run, w }) => ({ x: run.x, z: run.z, r: 8, on: (x, z, pad) => run.contains(x, z, w ? .5 + pad : -1.4 + pad) })),
  ...henYards.map(({ coop }) => ({ x: coop.x, z: coop.z, r: 3, on: (x, z, pad) => coop.contains(x, z, .5 + pad) })),
  ...watchdogs.filter(d => d.kind === 'chain').map(({ ring: [a, b], chain }) => ({ x: a, z: b, r: chain, on: (x, z, pad) => hypot(x - a, z - b) < chain + .2 + pad })),
  ...watchdogs.filter(d => d.kind === 'run').map(({ run }) => ({ x: run.x, z: run.z, r: 8, on: (x, z, pad) => run.contains(x, z, .3 + pad) })),
]
// Every bush and tuft of the town asks, and nearly all stand far from any yard. For each square
// of 32 metres, note which yards may reach into it when up to three metres are kept clear.
const near = new Map(), square = v => Math.floor(v / 32), most = 3
for (const p of spots) {
  const far = p.r + 2 + most
  for (let i = square(p.x - far); i <= square(p.x + far); i++) for (let j = square(p.z - far); j <= square(p.z + far); j++) {
    const key = i * 4096 + j
    near.set(key, [...near.get(key) ?? [], p])
  }
}
const none = []
export function onBackyard(x, z, pad = 0) {
  for (const p of pad > most ? spots : near.get(square(x) * 4096 + square(z)) ?? none)
    if (hypot(x - p.x, z - p.z) < p.r + 2 + pad && p.on(x, z, pad)) return true
  return false
}

// ----- What cannot be walked through -----
const strip = ([a, b], [c, d], r = .05) => {
  const l = hypot(c - a, d - b) || 1, u = -(d - b) / l * r, v = (c - a) / l * r
  return [[a + u, b + v], [c + u, d + v], [c - u, d - v], [a - u, b - v]]
}
const walls = (lines, height) => lines.flatMap(points => points.slice(1).map((p, i) => ({ ring: strip(points[i], p), height })))
export function backyardObstacles() {
  return [
    ...henYards.flatMap(y => [{ ring: y.coop.ring }, ...walls(runFence(y), runHigh)]),
    ...watchdogs.flatMap(d => [...d.kennel ? [{ ring: d.kennel.ring, height: 1.15 }] : [], ...d.kind === 'run' ? walls(pen(d), penHigh) : []]),
  ]
}
export { distance as fromLine }

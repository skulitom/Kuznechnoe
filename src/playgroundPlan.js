import { site } from './allotmentPlan.js'
import { playYard } from './stationGardens.js'

// Site positions are shared by the street builders, collision and the
// walkers. Local u points down a slide and across a pair of swings.
export function hillPoint(u, v, a = 0) {
  const angle = -.463, c = Math.cos(angle), s = Math.sin(angle)
  return [-274 + c * u - s * v, -400 + s * u + c * v, angle + a]
}
export const hillPlay = {
  hut: hillPoint(-2.8, -6.1), swing: hillPoint(5.55, -10.1),
  seeSaw: hillPoint(5.65, 2.4, 1.57), roundabout: hillPoint(1.54, 6.2), sand: hillPoint(-3.4, 11.1),
}
export const courtPlay = { slide: [988.46, -59.01, 1.14], sandpit: [992.56, -59.1, .362] }
export const hillSlide = {
  deck: [0, 1.188, 0, 1.27, .127, 1.27],
  steps: Array.from({ length: 6 }, (_, i) => [-1.6 + i * .182, .17 + .194 * i, 0, .214, .056, .88]),
  chute: Array.from({ length: 16 }, (_, i) => {
    const t = i / 15
    return [.61 + t * 2.45, 1.261 - t * t * (3 - 2 * t) * 1.04 - .09 * t]
  }),
  half: .32, rim: .144,
}

// The outer rail spans half a quadrant. Sit just inside it facing the spindle.
export const benchAngle = i => (i * 4 + 1) * Math.PI / 8
export const hillSwing = side => side < 0 ? 'hillLeft' : 'hillRight'
export const stationSwing = (plot, u) => (plot === playYard[1] ? 'north' : 'south') + (u < 0 ? 'Left' : 'Right')
// Measurements and offline geometry builders also draw the fittings at rest.
export function movingPart(frame, key, pivot, axis, draw) {
  if (frame.hinge) frame.hinge(key, pivot, axis, draw)
  else draw()
}

// Deck and rung dimensions are the boxes used by the models. Along a
// slide, u runs from the ladder to the foot and v runs between the rails.
export const courtSlide = {
  deck: [-.11, 1.516, 0, 1.21, .115, 1.079],
  steps: Array.from({ length: 6 }, (_, i) => [-1.341 + .095 * (i + 1), .22 * (i + 1), 0, .175, .064, .857]),
  chute: [[.423, 1.578], [.765, 1.539], [1.995, .692], [2.512, .391], [2.962, .34]],
  half: .39, rim: .206,
  rail: [[-1.389, .823], [-.73, 2.213], [.43, 2.213]], side: .5,
}
export const stationSlide = {
  deck: [-1.08, 1.28, 0, .65, .075, .84],
  steps: Array.from({ length: 6 }, (_, i) => [-1.77 + i * .061, .17 + i * .182, 0, .15, .044, .73]),
  chute: [[-.76, 1.32], [-.54, 1.26], [1.19, .34], [1.52, .24], [1.88, .22]],
  half: .37, rim: .091,
  rail: [[-1.85, 0], [-1.23, 1.899], [-.79, 1.899]], side: .37,
}

export function slideProfile(points, u) {
  if (u <= points[0][0]) return points[0][1]
  for (let i = 1; i < points.length; i++) {
    const [a, h] = points[i - 1], [b, y] = points[i]
    if (u <= b) return h + (y - h) * (u - a) / (b - a)
  }
  return points.at(-1)[1]
}

export function slideLandings([x, z, a], { deck, steps, chute, half, rim, rail, side }, terrain, add) {
  const base = terrain(x, z), c = Math.cos(a), s = Math.sin(a)
  const along = (X, Z) => (X - x) * c + (Z - z) * s
  const { point } = site(x, z, 0, 0, a)
  const foot = steps[0][0] - steps[0][3] / 2, end = chute.at(-1)[0]
  const first = deck[0] - deck[3] / 2, last = chute[0][0]
  const edge = v => [
    point(foot, v * steps[0][5] / 2), point(first, v * steps[0][5] / 2),
    point(first, v * deck[5] / 2), point(last, v * deck[5] / 2),
    point(last, v * half), point(end, v * half),
  ]
  // A single surface prevents the foot margin from spanning multiple narrow rungs.
  add([...edge(-1), ...edge(1).reverse()], (X, Z) => {
    const u = along(X, Z), v = (Z - z) * c - (X - x) * s
    if (u >= last) return base + slideProfile(chute, u) + (Math.abs(v) >= half - .03 ? rim : 0)
    if (u >= first) return base + deck[1] + deck[4] / 2
    const i = Math.round((u - steps[0][0]) / (steps[1][0] - steps[0][0]))
    const rung = steps[Math.max(0, Math.min(steps.length - 1, i))]
    return base + rung[1] + rung[4] / 2
  })
  const lo = rail[0][0], hi = rail.at(-1)[0]
  for (const v of [-side, side]) {
    const railSite = site(...point((lo + hi) / 2, v), hi - lo, .08, a)
    add(railSite.ring, (X, Z) => base + slideProfile(rail, along(X, Z)))
  }
}

export const swingSeats = [-.61, .61]
export function stationPlayLandings(terrain, add) {
  for (let i = 0; i < playYard.length; i += 3) {
    const slide = playYard[i], swing = playYard[i + 1], hoop = playYard[i + 2]
    slideLandings([...slide.xz, slide.angle], stationSlide, terrain, add)
    const y = terrain(...swing.xz)
    function part(u, width, depth, top) {
      add(site(...swing.point(u, 0), width, depth, swing.angle).ring, () => y + top)
    }
    // Only the two end frames reach the ground. Leave the worn approaches
    // to both seats open on either side of the crossbar.
    for (const u of [-1.32, 1.32]) part(u, .094, 1.474, 2.285)
    for (const u of swingSeats) {
      part(u, .56, .31, .5075)
      for (const k of [-.24, .24]) part(u + k, .032, .032, 2.22)
    }
    const pole = terrain(...hoop.xz) + 3.175
    add(site(...hoop.xz, .12, .12, hoop.angle).ring, () => pole)
  }
}

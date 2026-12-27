import { site } from './allotmentPlan.js'
import { playYard } from './stationGardens.js'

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

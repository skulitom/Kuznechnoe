// Metres from the centre of the entry. x goes across the hall and d towards
// the balcony. The short return in the outside wall is the courtyard recess.
export const flatStep = 24
export const flatDepth = 5.475
export const flatEntry = { x: 0, w: 0, width: 1, height: 2.1 }
export const flatHeight = 2.58
export const rooms = {
  hall: [0, -0.76, 6.28, 0.76],
  living: [0, 0.76, 3.22, 6.56],
  cactus: [3.22, 0.76, 6.28, 3.82],
  nyusha: [3.22, 3.82, 6.28, 6.56],
  balcony: [3.22, 6.56, 6.28, 8.16],
  computer: [3.22, -4.32, 6.28, -0.76],
  passage: [2.05, -3, 3.22, -0.76],
  toilet: [0, -1.81, 2.05, -0.76],
  bath: [0, -3, 2.05, -1.81],
  kitchen: [0, -5.25, 3.22, -3],
}
export function roomAt(x, d) {
  for (const name in rooms) {
    const [l, a, r, b] = rooms[name]
    if (x >= l && x <= r && d >= a && d <= b) return name
  }
}

// One list of solid spans and openings drives the joinery, headroom and
// walking collision. Vertical spans run along d instead of x.
export const walls = [], openings = []
function partition(vertical, at, a, b, ...gaps) {
  for (const [centre, width, swing, high] of gaps) {
    const start = centre - width / 2
    if (start > a) walls.push({ vertical, at, a, b: start })
    a = centre + width / 2
    openings.push({ vertical, at, a: start, b: a, swing, hinge: high ? a : start })
  }
  if (b > a) walls.push({ vertical, at, a, b })
}
partition(true, 0, -5.25, 6.56, [0, flatEntry.width])
partition(true, 6.28, -4.32, 8.16)
partition(true, 3.22, 0.76, 8.16, [5.35, 1, 1])
partition(true, 3.22, -5.25, -0.76)
partition(true, 2.05, -3, -0.76, [-2.4, 0.86, -1, true], [-1.285, 0.84, -1])
partition(false, 0.76, 0, 6.28, [1.34, 1.02, 1], [4.27, 1, 1])
partition(false, -0.76, 0, 6.28, [2.635, 0.97, -1, true], [4.54, 1, -1, true])
partition(false, 3.82, 3.22, 6.28)
partition(false, 6.56, 0, 3.22)
partition(false, 6.56, 3.22, 6.28, [4.37, 1, 1])
partition(false, 8.16, 3.22, 6.28)
partition(false, -1.81, 0, 2.05)
partition(false, -3, 0, 3.22, [2.635, 0.97, -1, true])
partition(false, -5.25, 0, 3.22)
partition(false, -4.32, 3.22, 6.28)

export const furniture = {
  coatRack: [5.8, -0.69, 6.21, 0.69],
  sofa: [0.08, 2.12, 0.92, 4.37],
  cabinet: [2.75, 1.25, 3.15, 4.34],
  corner: [0.24, 5.04, 1.43, 6.24],
  catBed: [5.08, 4.17, 6.21, 6.17],
  cactusBed: [5.11, 1.38, 6.2, 3.39],
  plants: [3.35, 3.32, 4.93, 3.74],
  sofaBed: [3.3, -3.04, 4.1, -1.13],
  shelves: [5.84, -3.75, 6.21, -1.39],
  desk: [3.97, -4.04, 5.77, -3.42],
  chair: [4.59, -3.42, 5.12, -2.92],
  bath: [0.08, -2.92, 0.85, -1.89],
  basin: [0.97, -2.93, 1.44, -2.64],
  wc: [0.08, -1.51, 0.78, -1.06],
  kitchen: [0.09, -5.13, 0.68, -3.07],
  oven: [0.68, -3.66, 1.24, -3.07],
  diningChair: [2.4, -4.52, 2.79, -4.16],
  lowShelf: [1.53, 5.94, 2.59, 6.34],
  balconyPlant: [5.52, 7.33, 5.97, 7.82],
  deskPlant: [3.49, -3.96, 3.85, -3.55],
  table: [2.15, -5.04, 3.13, -4.4],
}
function near({ vertical, at, a, b }, x, d) {
  const u = vertical ? d : x
  return Math.abs(at - (vertical ? x : d)) < 0.31 && u > a - 0.28 && u < b + 0.28
}
export function underLintel(x, d) {
  return openings.some(o => near(o, x, d))
}
export function flatBlocked(x, d) {
  if (walls.some(w => near(w, x, d))) return true
  for (const o of openings) {
    if (!o.swing) continue
    // Inside, the doors stand open at right angles to their frames.
    const along = ((o.vertical ? x : d) - o.at) * o.swing
    if (Math.abs((o.vertical ? d : x) - o.hinge) < 0.255 && along > 0 && along < o.b - o.a + 0.21) return true
  }
  for (const name in furniture) {
    const [a, b, c, e] = furniture[name]
    if (x > a - 0.21 && x < c + 0.21 && d > b - 0.21 && d < e + 0.21) return true
  }
  return false
}

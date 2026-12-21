// Metres from the centre of the entry. x goes across the hall and d towards
// the balcony. The short return in the outside wall is the courtyard recess.
export const flatStep = 24
export const flatDepth = 5.475
// Fold the outward swing along the stair wall, leaving room for the handle.
export const flatEntry = { x: 0, w: 0, width: 1, height: 2.1, outwardAngle: 170 * Math.PI / 180 }
export const flatHeight = 2.68

// Keep the entrance on its landing. The living room can run right up to the
// back wall, beside the enclosed balcony. The study sits one panel inset.
export const rooms = {
  hall: [0, -0.62, 6.37, 1],
  living: [0, 1, 3.22, 8.16],
  cactus: [3.22, 1, 6.37, 4],
  nyusha: [3.22, 4, 6.37, 6.8],
  balcony: [3.22, 6.8, 6.37, 8.16],
  computer: [3.245, -4.38, 6.37, -0.62],
  passage: [2.04, -3.16, 3.245, -0.62],
  toilet: [0, -1.59, 2.04, -0.62],
  bath: [0, -3.16, 2.04, -1.59],
  kitchen: [0, -5.37, 3.245, -3.16],
}

// Each pane is measured from the flat entrance, including the outside
// face of its panel. Both the facade and the room use these openings.
export const yardWindows = {
  kitchen: { x: 1.7, width: 1.74, outside: -flatDepth, sill: 0.84, head: 2.34 },
  computer: { x: 4.98, width: 1.6, outside: -4.491, sill: 0.84, head: 2.34 },
}
// On the end wall the window runs along d. Keep the sill above the headboard.
export const cactusWindow = { d: 2.48, width: 1.98, outside: 6.514, sill: 0.95, head: 2.34, mullion: 0.412 }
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
partition(true, 0, -5.37, 8.16, [0, flatEntry.width])
partition(true, 6.37, -4.38, 8.16)
partition(true, 3.22, 1, 8.16, [5.35, 1.08, 1])
partition(true, 3.245, -5.37, -0.62)
partition(true, 2.04, -3.16, -0.62, [-2.69, 0.77, -1], [-1.105, 0.81, -1])
partition(false, 1, 0, 6.37, [1.34, 1.22, 1], [4.27, 1.08, 1])
partition(false, -0.62, 0, 6.37, [2.64, 1.04, -1, true], [4.57, 0.86, -1])
partition(false, 4, 3.22, 6.37)
partition(false, 6.8, 3.22, 6.37, [4.37, 1, 1])
partition(false, 8.16, 0, 3.22)
partition(false, 8.16, 3.22, 6.37)
partition(false, -1.59, 0, 2.04)
partition(false, -3.16, 0, 3.245, [2.64, 1.04, -1, true])
partition(false, -5.37, 0, 3.245)
partition(false, -4.38, 3.245, 6.37)

export const furniture = {
  coatRack: [5.93, -0.53, 6.3, 0.86],
  sofa: [0.15, 2.49, 0.94, 4.74],
  cabinet: [2.81, 1.88, 3.15, 4.46],
  corner: [0.24, 6.55, 1.43, 7.75],
  catBed: [5.19, 4.36, 6.3, 6.36],
  cactusBed: [5.2, 1.53, 6.29, 3.54],
  plants: [3.35, 3.49, 4.93, 3.91],
  sofaBed: [3.36, -3.07, 4.09, -1.16],
  shelves: [5.97, -3.77, 6.3, -1.89],
  tvStand: [5.35, -1.195, 6.29, -0.71],
  sideTable: [5.966, -1.845, 6.3, -1.235],
  laptop: [5.035, -1.115, 5.34, -0.73],
  desk: [3.74, -4.17, 5.54, -3.55],
  chair: [4.36, -3.55, 4.89, -3.05],
  bath: [0.17, -2.31, 1.96, -1.65],
  basin: [0.16, -3.01, 0.64, -2.39],
  wc: [0.16, -1.34, 0.81, -0.88],
  kitchen: [0.09, -5.29, 0.68, -3.23],
  oven: [0.68, -3.82, 1.24, -3.23],
  diningChair: [2.44, -4.74, 2.83, -4.38],
  lowShelf: [1.53, 7.47, 2.59, 7.87],
  balconyPlant: [5.52, 7.33, 5.97, 7.82],
  deskPlant: [3.43, -4.07, 3.72, -3.74],
  table: [2.19, -5.26, 3.17, -4.62],
}
// The screen faces the desk, beside the open door on the way into the study.
export const screen = {
  x: (furniture.tvStand[0] + furniture.tvStand[2]) / 2,
  y: 0.947,
  d: furniture.tvStand[1] + 0.024,
  width: 0.416,
  height: 0.312,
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

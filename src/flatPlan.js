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
  // The entrance widens at the corner of the stairwell. Beyond its
  // back wall the living room can extend left of the entrance jamb.
  foyer: [0, 1, 3.22, 1.46],
  living: [-0.72, 1.46, 3.22, 8.16],
  cactus: [3.22, 1, 6.37, 4],
  nyusha: [3.22, 4, 6.37, 6.8],
  balcony: [3.22, 6.8, 6.37, 8.16],
  computer: [3.245, -4.38, 6.37, -0.62],
  passage: [2.04, -3.16, 3.245, -0.62],
  toilet: [0, -1.59, 2.04, -0.62],
  bath: [0, -3.16, 2.04, -1.59],
  kitchen: [0, -5.37, 3.245, -3.16],
}

// A cupboard is built over the end of the passage, at the height of the doors.
export const loft = [2.04, -3.16, 3.245, -2.14]

// Each pane is measured from the flat entrance, including the outside
// face of its panel. Both the facade and the room use these openings.
export const yardWindows = {
  kitchen: { x: 1.7, width: 1.74, outside: -flatDepth, sill: 0.84, head: 2.34 },
  computer: { x: 4.98, width: 1.6, outside: -4.491, sill: 0.84, head: 2.34 },
}
// On the end wall the window runs along d. Keep the sill above the headboard.
export const cactusWindow = { d: 2.48, width: 1.98, outside: 6.514, sill: 0.95, head: 2.34, mullion: 0.412 }
// The two openings at the back share their mullions with the facade.
export const rearWindows = {
  living: { l: 0.52, r: 2.56, jambs: [0.593, 2.52], mullions: [1.236, 1.916], sill: 0.977, head: 2.3 },
  balcony: { l: 3.41, r: 6.08, jambs: [3.493, 6.043], mullions: [4.34, 5.223], sill: 0.977, head: 2.3 },
}
// One sash in every window opens into the room. The hinge is its near corner
// when closed, `along` runs to the handle and `into` points at the room. Each
// angle stops short of the curtains and furniture beside that window. A net
// curtain in front of the sash gathers to a fraction of its width first.
const degrees = Math.PI / 180
export const casements = {
  kitchen: { hinge: [0.926, -5.358], along: [1, 0], into: [0, 1], width: 0.525, low: 0.928, high: 2.252, angle: 66 * degrees, reach: 1.5 },
  computer: { hinge: [4.276, -4.374], along: [1, 0], into: [0, 1], width: 0.475, low: 0.928, high: 2.252, angle: 45 * degrees, reach: 1.9,
    gather: 0.24 },
  cactus: { hinge: [6.378, 3.385], along: [0, -1], into: [-1, 0], width: 0.45, low: 1.035, high: 2.255, angle: 80 * degrees, reach: 1.5 },
  living: { hinge: [0.647, 8.12], along: [1, 0], into: [0, -1], width: 0.558, low: 1.034, high: 2.243, angle: 47 * degrees, reach: 1.5,
    gather: 0.13 },
  balcony: { hinge: [5.19, 8.12], along: [-1, 0], into: [0, -1], width: 0.817, low: 1.034, high: 2.243, angle: 78 * degrees, reach: 1.5 },
}
// Where the whole window sits, to tell what the walker is looking at.
export const windowSpans = {
  kitchen: spanAcross(yardWindows.kitchen, casements.kitchen),
  computer: spanAcross(yardWindows.computer, casements.computer),
  cactus: { from: [6.378, 1.49], to: [6.378, 3.47], sill: cactusWindow.sill, head: cactusWindow.head },
  living: { from: [0.52, 8.12], to: [2.56, 8.12], sill: 0.92, head: 2.34 },
  balcony: { from: [3.41, 8.12], to: [6.08, 8.12], sill: 0.92, head: 2.34 },
}
function spanAcross({ x, width, sill, head }, { hinge: [, d] }) {
  return { from: [x - width / 2, d], to: [x + width / 2, d], sill, head }
}
export function roomAt(x, d) {
  for (const name in rooms) {
    const [l, a, r, b] = rooms[name]
    if (x >= l && x <= r && d >= a && d <= b) return name === 'foyer' ? 'hall' : name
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
    const hinge = high ? a : start
    // A fully folded leaf sits against the wall beside its frame.
    const leaf = swing === 'fold'
      ? { vertical: !vertical, hinge: at + 0.13, at: hinge, swing: -1 }
      : swing && { vertical, hinge, at, swing }
    openings.push({ vertical, at, a: start, b: a, leaf, hinge })
  }
  if (b > a) walls.push({ vertical, at, a, b })
}
const [loungeLeft, loungeFront] = rooms.living
partition(true, 0, -5.37, loungeFront, [0, flatEntry.width])
partition(true, loungeLeft, loungeFront, 8.16)
partition(true, 6.37, -4.38, 8.16)
partition(true, 3.22, 1, 8.16, [5.35, 1.08, 1])
partition(true, 3.245, -5.37, -0.62)
partition(true, 2.04, -3.16, -0.62, [-2.69, 0.77, -1], [-1.105, 0.81, -1])
partition(false, loungeFront, loungeLeft, 3.22, [1.34, 1.22, 'fold'])
partition(false, 1, 3.22, 6.37, [4.27, 1.08, 1])
partition(false, -0.62, 0, 6.37, [2.64, 1.04, 0, true], [4.57, 0.86, -1])
partition(false, 4, 3.22, 6.37)
partition(false, 6.8, 3.22, 6.37, [4.37, 1, 1])
partition(false, 8.16, loungeLeft, 3.22)
partition(false, 8.16, 3.22, 6.37)
partition(false, -1.59, 0, 2.04)
partition(false, -3.16, 0, 3.245, [2.64, 1.04, 1, true])
partition(false, -5.37, 0, 3.245)
partition(false, -4.38, 3.245, 6.37)

export const teaTable = { x: 0.864, d: 6.155, rx: 0.274, rd: 0.365 }
export const consoleBoard = { x: 2.965, d: 6.51, rx: 0.232, rd: 0.53, top: 1.04 }
export const balconyPlant = { x: 5.75, d: 7.58, size: 1.15 }
export const climberLimits = [[2.78, 3.182], [-4.1, -3.225]]
export const radiatorFin = { spacing: 0.084, width: 0.067, depth: 0.108, offset: 0.112, count: 13 }
export const hallSwitch = { x: 0.201, d: 0.675, width: 0.015, depth: 0.068 }
export const cupboardPull = { x: 5.912, d: -0.057, width: 0.042, depth: 0.158 }
export const basinRim = { x: 0.387, d: -2.72, rx: 0.234, rd: 0.293, dip: 0.024 }
export const toiletSeat = { x: 0.7, d: -1.11, rx: 0.222, rd: 0.188 }
export const furniture = {
  coatRack: [1.08, -0.56, 2.028, -0.268],
  stool: [0.22, 0.925, 0.65, 1.296],
  cupboard: [5.98, -0.55, 6.3, 0.93],
  foldedRack: [5.28, 0.71, 5.87, 0.935],
  armchair: [-0.57, 2.44, 0.248, 3.225],
  cabinet: [2.075, 1.53, 3.145, 1.92],
  wallUnit: [-0.59, 3.42, -0.18, 5.14],
  sofa: [-0.575, 5.17, 0.22, 7.65],
  returnSeat: [0.22, 6.78, 1.108, 7.65],
  coffee: [teaTable.x - teaTable.rx, teaTable.d - teaTable.rd, teaTable.x + teaTable.rx, teaTable.d + teaTable.rd],
  writing: [2.477, 3.25, 3.136, 4.486],
  spindle: [2.166, 3.618, 2.61, 4.046],
  sideChair: [2.58, 4.345, 3.02, 4.785],
  console: [2.727, 5.955, 3.144, 7.063],
  heater: [1.2, 7.66, 1.7, 7.82],
  corner: [2.17, 2.06, 3.1, 3.1],
  catBed: [5.19, 4.36, 6.3, 6.36],
  bedroomTV: [3.294, 5.998, 3.741, 6.724],
  bagChair: [3.743, 6.228, 4.124, 6.661],
  cactusBed: [4.22, 3.055, 6.233, 3.914],
  chest: [3.347, 3.451, 4.139, 3.919],
  catTree: [5.74, 2.33, 6.16, 2.79],
  worktable: [5.02, 1.1, 6.16, 1.56],
  deskChair: [5.7, 1.62, 6.1, 2.05],
  spareChair: [5.24, 1.56, 5.64, 1.98],
  sofaBed: [3.36, -3.07, 4.09, -1.16],
  shelves: [6.014, -3.635, 6.3, -2.362],
  tvStand: [5.35, -1.195, 6.29, -0.71],
  studyChair: [5.58, -2.32, 6.3, -1.56],
  bag: [6, -1.5, 6.28, -1.25],
  laptop: [5.035, -1.115, 5.34, -0.73],
  desk: [3.74, -4.17, 5.54, -3.55],
  chair: [4.36, -3.71, 4.89, -3.203],
  bath: [0.17, -2.31, 1.96, -1.65],
  basin: [0.16, -3.01, 0.64, -2.39],
  // The panel runs from wall to wall, with the toilet standing before it.
  wc: [0.16, -1.3, 0.93, -0.92],
  kitchen: [0.09, -5.29, 0.68, -3.23],
  // The cooker stands right beside the doorway, away from the sink. A bag of
  // recycling waits in the gap, under the towels.
  oven: [1.46, -3.79, 1.98, -3.262],
  binBag: [0.98, -3.48, 1.26, -3.24],
  kitchenStool: [2.48, -4.3, 2.8, -3.98],
  windowStool: [0.84, -5.12, 1.14, -4.82],
  balconyPlant: [5.52, 7.33, 5.97, 7.82],
  portfolio: [6.01, -4.16, 6.25, -3.74],
  deskPlant: [3.43, -4.07, 3.72, -3.74],
  // A long table runs from the window towards the door. The corner couch goes
  // round it, along the wall and under the window.
  table: [2.28, -4.96, 2.88, -4.13],
  bench: [2.74, -5.13, 3.19, -4.1],
  windowBench: [2.24, -5.13, 2.74, -4.68],
  trestle: [2.19, -4.84, 2.49, -4.26],
  climber: [2.9, -3.77, 3.18, -3.47],
}
export const cartonAt = [furniture.binBag[2] - .03, (furniture.binBag[1] + furniture.binBag[3]) / 2 - .03]
// A chair always returns to its photographed position. The short travel by
// the cassette table leaves space for the cat tree just behind the backrest.
export const chairs = [
  ['chair', 'computer', 0, .365, .52],
  ['spindle', 'living', -.37, 0, .53],
  ['sideChair', 'living', 0, .35, .53],
  ['deskChair', 'cactus', 0, .185, .53],
  ['spareChair', 'cactus', 0, .31, .476],
].map(([name, room, dx, dd, seat]) => {
  const [l, a, r, b] = furniture[name]
  return { name, room, dx, dd, seat, x: (l + r) / 2, d: (a + b) / 2, open: name + 'Pulled', at: name + 'Slide' }
})
const [left, front, right, back] = furniture.corner
export const ficus = { x: (left + right) / 2, d: (front + back) / 2, spread: 0.5 }
export const winterTree = { x: ficus.x + 0.05, d: ficus.d + 0.03, spread: 0.53 }
const [ovenLeft, ovenFront, ovenRight, ovenBack] = furniture.oven
export const panHandle = {
  x: (ovenLeft + ovenRight) / 2 - 0.21, d: (ovenFront + ovenBack) / 2 - 0.193,
  dx: -0.12, dd: -0.07, radius: 0.013,
}
export const ovenPull = { left: ovenLeft + 0.047, right: ovenRight - 0.047, d: ovenFront - 0.002, bow: 0.034, radius: 0.014 }
// Upholstered seats run along x or d and face away from their backrests.
// The centre line sits just in front of the back, clear of arms and cushions.
export const couches = [
  { room: 'living', name: 'armchair', x: -0.25, d: 2.833, width: 0.68, faces: 'x' },
  { room: 'living', name: 'sofa', x: -0.25, d: 6.25, width: 1.88, faces: 'x' },
  { room: 'living', name: 'returnSeat', x: 0.62, d: 7.33, width: 0.68, faces: '-d' },
  { room: 'computer', name: 'sofaBed', x: 3.68, d: -1.83, width: 1.18, faces: 'x' },
  { room: 'computer', name: 'studyChair', x: 6.0, d: -1.94, width: 0.46, faces: '-x' },
  // Around the kitchen table, with the knees under the cloth.
  { room: 'kitchen', name: 'bench', x: 2.99, d: -4.5, width: 1.02, faces: '-x', pitch: 0.28, aim: 5 },
  { room: 'kitchen', name: 'windowBench', x: 2.55, d: -4.95, width: 0.68, faces: 'd', pitch: 0.28, aim: 5 },
  { room: 'kitchen', name: 'trestle', x: 2.26, d: -4.55, width: 0.68, faces: 'x', pitch: 0.28, aim: 5 },
  { room: 'kitchen', name: 'kitchenStool', x: 2.64, d: -4.12, width: 0.68, faces: '-d', pitch: 0.28, aim: 5 },
  { room: 'toilet', name: 'wc', x: 0.7, d: -1.105, width: 0.68, faces: 'x', pitch: 0.12 },
]
// Lie with the head on the pillow, looking a little towards the cat or the
// window. Nyusha keeps the near side of her bed. The first one is one's own: the sofa bed is made up, with
// the pillow at the end by the desk. It is still a sofa for whoever does not look at the pillow.
export const beds = [
  { room: 'computer', name: 'sofaBed', sofa: true, head: [3.8, -2.72], feet: [3.8, -1.32], eye: 0.24, look: 0.5, exits: [[4.5, -2.3], [4.5, -1.8], [4.5, -2.7]] },
  { room: 'nyusha', name: 'catBed', head: [5.85, 6.12], feet: [5.85, 4.43], eye: 0.43, look: 0.32, exits: [[4.83, 5.3], [4.83, 4.7], [4.83, 5.9]] },
  { room: 'cactus', name: 'cactusBed', head: [4.42, 3.29], feet: [6.11, 3.29], eye: 0.26, look: 0.14, exits: [[5.05, 2.7], [4.6, 2.7], [5.5, 2.7]] },
]
// Where heads and feet go when the sofa is pulled out for company.
// The two quilts in the aisle run head to toe between the chairs.
export const studySleepers = [
  { head: beds[0].head, exit: [4.49, -.94], look: .68 },
  { head: [4.34, -2.72], exit: [4.35, -2.67], look: .46 },
  { head: [4.85, -1.30], exit: [4.90, -1.68], floor: true, reverse: true, look: .32 },
  { head: [5.34, -3.26], exit: [5.22, -3.10], floor: true, look: -.48 },
]
export const pullout = { slot: 1, edge: 4.59 }

// Both televisions work. The one in the study faces the desk, beside the open
// door, and the wide one hangs on the wall of the living room, opposite the sofa.
export const screen = {
  room: 'computer',
  x: (furniture.tvStand[0] + furniture.tvStand[2]) / 2,
  y: 0.947,
  d: furniture.tvStand[1] + 0.024,
  width: 0.416,
  height: 0.312,
  faces: '-d',
}
export const wallScreen = { room: 'living', x: 3.106, y: 1.48, d: 6.572, width: 1.24, height: 0.6975, faces: '-x' }
// The glass of the monitor on the desk, tipped a little towards the chair.
export const monitor = { x: 4.66, y: 1.1, d: -3.944, width: 0.37, height: 0.295, lean: 0.06 }

// Keep the walker's clearance normal to the surface, including around corners.
export function nearBox(x, d, left, front, right, back, room = 0.21) {
  const u = Math.max(left - x, x - right, 0), v = Math.max(front - d, d - back, 0)
  return u * u + v * v < room * room
}
function near({ vertical, at, a, b }, x, d) {
  // Include the casing on either side of the jamb.
  return nearBox(vertical ? d : x, vertical ? x : d, a - 0.05, at - 0.08, b + 0.05, at + 0.08, 0.23)
}
export function underLintel(x, d) {
  return openings.some(o => near(o, x, d)) || (x > loft[0] && x < loft[2] && d > loft[1] - 0.3 && d < loft[3] + 0.3)
}
// Hips and shoulders pass over the edges of the cooker, the table and its low
// seats, so one can squeeze between them.
const slim = new Set(['table', 'kitchenStool', 'trestle', 'oven'])
const shaped = new Set(['coffee', 'corner', 'console', 'balconyPlant', 'basin', 'wc'])
const boxes = Object.entries(furniture).filter(([name]) => !shaped.has(name))
  .map(([name, [l, a, r, b]]) => ({ l, a, r, b, room: slim.has(name) ? 0.16 : 0.21, sofa: name === 'sofaBed',
    chair: chairs.find(c => c.name === name) }))
// A walker fits at the ends of the study sofa, between the living room
// sofa and the tea table, and behind the balcony door. None of those
// gaps has a way back out.
const balconyDoor = openings.find(o => !o.vertical && o.at === rooms.balcony[1])
boxes.push({ l: furniture.sofaBed[0], a: furniture.desk[3], r: furniture.sofaBed[2], b: rooms.computer[3] },
  { l: furniture.sofa[2], a: teaTable.d, r: furniture.coffee[0], b: furniture.returnSeat[1] },
  { l: rooms.balcony[0], a: rooms.balcony[1], r: balconyDoor.hinge, b: rooms.balcony[3] })
// Keep the back of the bowed console, the panel behind the toilet and the
// projecting hardware separate from the larger pieces they belong to.
boxes.push({ l: 2.855, a: 6.009, r: 3.14, b: 7.011 },
  { l: 0, a: rooms.toilet[1], r: 0.47, b: rooms.toilet[3] })
for (const { x, d, width, depth } of [hallSwitch, cupboardPull])
  boxes.push({ l: x - width / 2, a: d - depth / 2, r: x + width / 2, b: d + depth / 2, room: 0.18 })
for (const name of ['kitchen', 'computer']) {
  const { x } = yardWindows[name], a = rooms[name][1]
  const half = ((radiatorFin.count - 1) * radiatorFin.spacing + radiatorFin.width) / 2
  boxes.push({ l: x - half, a, r: x + half, b: a + radiatorFin.offset + radiatorFin.depth / 2 })
}
const [[climberLeft, climberRight], [climberFront, climberBack]] = climberLimits
boxes.push({ l: climberLeft, a: climberFront, r: climberRight, b: climberBack, room: 0.1 })
boxes.push({ l: ovenPull.left, a: ovenPull.d - ovenPull.bow, r: ovenPull.right, b: ovenFront, room: 0.16 + ovenPull.radius })
function nearOval(x, d, oval, scale = 1) {
  return ((x - oval.x) / (scale * oval.rx + 0.21)) ** 2 + ((d - oval.d) / (scale * oval.rd + 0.21)) ** 2 < 1
}
export function flatBlocked(x, d, unfolded = false, season, state) {
  if (walls.some(w => near(w, x, d))) return true
  for (const o of openings) {
    if (!o.leaf) continue
    const { vertical, at, swing, hinge } = o.leaf
    const along = ((vertical ? x : d) - at) * swing
    if (along > 0 && nearBox(along, vertical ? d : x, 0, hinge - 0.045, o.b - o.a, hinge + 0.045)) return true
  }
  for (const f of boxes) {
    const at = f.chair && state?.[f.chair.at]
    const dx = at ? f.chair.dx * at : 0, dd = at ? f.chair.dd * at : 0
    if (nearBox(x - dx, d - dd, f.l, f.a, unfolded && f.sofa ? pullout.edge : f.r, f.b, f.room)) return true
  }
  if (nearOval(x, d, teaTable) || nearOval(x, d, consoleBoard, consoleBoard.top) || nearOval(x, d, toiletSeat)) return true
  // A shallow dip in the middle of the basin rim, rounder towards the ends.
  const side = Math.abs(d - basinRim.d) / (basinRim.rd + 0.21)
  if (side < 1) {
    const reach = (basinRim.rx + 0.21) * Math.cbrt(1 - side ** 3) - basinRim.dip * (1 - side ** 2)
    if (Math.abs(x - basinRim.x) < reach) return true
  }
  const pan = panHandle
  if ((x - pan.x - pan.dx) ** 2 + (d - pan.d - pan.dd) ** 2 < (pan.radius + 0.16) ** 2) return true
  // Give the player room to brush past the leaves without walking through a plant.
  const plant = season === 3 ? winterTree : ficus
  if ((x - plant.x) ** 2 + (d - plant.d) ** 2 < (plant.spread + 0.17) ** 2) return true
  return (x - balconyPlant.x) ** 2 + (d - balconyPlant.d) ** 2 < (balconyPlant.size * 0.5 + 0.15) ** 2
}

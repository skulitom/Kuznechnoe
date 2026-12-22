// The corner of Tsentralnaya where it meets the side street: the slate-roofed
// workshop at No. 1 (OSM 171779353), the shops at No. 3А (171779344) and No. 3
// (60770963), and the paved yard between them. Walls and openings facing the
// streets were fitted to the 2019 and 2025 panoramas, the yard to the satellite
// view. No photograph shows either shop front, so both are estimates. The room
// inside Everest is in everestPlan.js.
import { sampler } from './paving.js'

export const workshopId = 171779353
export const groceryId = 171779344
export const everestId = 60770963
export const cornerShops = new Set([workshopId, groceryId, everestId])

// Local +u runs along the front, left to right for a visitor facing it. +w
// points out of the wall. `base` is the ground at the foot of the front.
const site = (id, x, z, dx, dz, length, depth, base) => {
  const a = Math.atan2(dz, dx), c = Math.cos(a), s = Math.sin(a)
  return {
    id, x, z, a, length, depth, base,
    at: (u, w) => [x + c * u - s * w, z + s * u + c * w],
    from: (X, Z) => [(X - x) * c + (Z - z) * s, (Z - z) * c - (X - x) * s],
  }
}

// The two small clearings on either side of the birches. OSM outlines,
// 2019 and 2025 panoramas and the overhead view. The trees hide most windows.
export const hotel = {
  ...site(171779336, -24.3, -151.7, 22.8, 28, 36.11, 14.07, 25.88),
  eaves: 3.78, ridge: 6.45, lap: 0.43, gable: 0.34,
}
export const serviceHouse = {
  ...site(1304723655, 31.7, -204.6, 4.1, 4.8, 6.27, 5.77, 22.45),
  eaves: 3.08, ridge: 4.68, lap: 0.28, gable: 0.29,
}
export const hotelPath = [[16.5, 1.5], [37.6, 1.5], [37.2, 3.08], [16.5, 3.08]].map(([u, w]) => hotel.at(u, w))
export const hotelStep = { place: hotel, left: 16.44, right: 19.67, top: 0.29, out: 1.68, tread: 0.32 }

// Tree centres estimated from the bearings across the verge. Low, open
// birches by the road, with the dark conifers closer to the building.
export const hotelTrees = [
  [-36.7, -126.6, 13.6, 1], [-35.4, -125.6, 10.3, 0], [-34.1, -124.2, 14.7, 1],
  [-32.4, -122.3, 12.9, 0], [-31.7, -121.1, 10.8, 0], [-32.1, -126.4, 8.9, 1],
  [-30.5, -125.6, 9.2, 1], [-28.9, -123, 7.2, 2], [-26.3, -119.5, 10.2, 3],
  [-40.1, -133.1, 10.9, 0], [-34.6, -131.3, 11, -2], [-33.4, -137.9, 15.3, 1],
  [-30.2, -133.1, 10.7, 3], [-26.1, -131.9, 7.8, 1], [-25.3, -125.4, 14.5, -3],
  [-24.4, -121.1, 9.9, 1], [-21.5, -116.3, 8.4, 2], [-24.8, -116.9, 10, 3], [-23.5, -114.1, 9.3, 1], [-22.9, -114.7, 10.5, 0], [-21.2, -118.5, 8.1, 2],
  [-20.8, -122.3, 13.3, -2], [-16.3, -123.6, 11.9, -3], [-13.3, -119.9, 10.6, 0],
  [-10.9, -124.4, 10.2, 2], [-6.4, -123.3, 12.7, -2], [-9.2, -119.4, 10.4, 3], [-8.9, -121.8, 9.4, 0],
  // Opposite side of the two-track lane, west of the rink.
  [-16.6, -109.1, 11.8, 1], [-15.2, -107.7, 9.6, 2], [-11.2, -111.2, 13.3, -3],
  [-8, -112.9, 10, 0], [-4.3, -113.6, 12, 2], [-0.8, -115.2, 10.4, 3],
  [2.9, -117.1, 14, -1], [5.9, -118.6, 11, 1], [11.8, -119.4, 9.6, 3],
  [14, -120.3, 12, 3], [13.5, -130.3, 10, 0], [19.5, -131.3, 9.2, 1],
  [-31.5, -145.1, 12.7, -1], [-25.6, -144.7, 9.4, 2], [-26, -150.1, 12.2, 1],
]
export const serviceTrees = [
  // Young alders and overgrown gardens beyond the ditch.
  [15.9, -202.1, 6.1, 2], [14.5, -197.6, 7.3, 1], [12.2, -196.2, 6.8, 3],
  [22.8, -194.3, 5.2, 2], [17.6, -191.3, 7.1, 2], [20.9, -188.8, 6.3, 3],
  [9.4, -205.1, 4.4, 3], [21.6, -178.9, 10.3, 0], [15.6, -169.8, 9.3, 1],
  [22.6, -216.4, 10.5, 3], [23.2, -218.6, 8.4, 2], [25.8, -212.1, 12.1, 0],
  [26.4, -211.7, 8.4, 1], [29.5, -209.5, 9, 3], [28.6, -217.4, 11.5, 2],
  [33.1, -211.7, 10.8, 1], [32, -201.9, 7.2, 1], [38.9, -207.6, 9.3, 3],
]
export const vergePost = [-35.3, -124.6]

// The mapped outline has a step in the southwest wall of the workshop. The
// photographs and the satellite view show a plain rectangle.
export const workshop = {
  ...site(workshopId, -38.4, -218.5, 0.6285, 0.7778, 20, 16.6, 24.2),
  eaves: 3.5, ridge: 7.9, lap: 0.38, gable: 0.32,
}
export const grocery = {
  ...site(groceryId, -48.7, -261.9, 0.5585, 0.8296, 12.2, 10.45, 24.44),
  brick: 3.28, parapet: 4.24,
}
export const everest = {
  ...site(everestId, -67.9, -256.2, 0.802, -0.5973, 11.72, 17.75, 24.86),
  eaves: 3.2, ridge: 5.4, lap: 0.45, gable: 0.4,
}
export const workshopRoof = w => workshop.ridge -
  (workshop.ridge - workshop.eaves) / (workshop.depth / 2) * Math.abs(w + workshop.depth / 2)
export const everestRoof = u => everest.ridge -
  (everest.ridge - everest.eaves) / (everest.length / 2) * Math.abs(u - everest.length / 2)

// Openings as left, right, sill and head. The street side of the workshop
// repeats the spacing of the southwest wall, counted from the same gable.
export const workshopWindows = {
  southwest: [
    [2.05, 3.17, 0.62, 2.35, 'old'], [7.55, 8.9, 0.45, 2.24, 'old'], [11, 12.72, 0.43, 2.24, 'old'],
    [14.23, 15.91, 0.43, 2.24, 'wide'], [17.37, 18.34, 0.43, 2.24, 'narrow'],
  ],
  northeast: [
    [1.9, 2.86, 0.75, 2.52, 'narrow'], [4.3, 6, 0.75, 2.52, 'wide'], [7.35, 9.05, 0.75, 2.52, 'old'],
    [11.15, 12.85, 0.75, 2.52, 'old'], [14.2, 15.9, 0.75, 2.52, 'old'], [17.05, 18.1, 0.75, 2.52, 'old'],
  ],
  southeast: [[5.08, 6.05, 0.5, 2.37, 'narrow']],
  // Trees hide this wall in every view.
  northwest: [[3.2, 4.9, 0.6, 2.4, 'old'], [11.2, 12.9, 0.6, 2.4, 'old']],
}
export const workshopDoor = [5.35, 6.35, 0.12, 2.3]
export const workshopCanopy = [2.7, 7.3]
export const attic = [7.78, 8.88, 4.28, 5.74]
// Timber porch along the southeast gable, measured from its south corner.
export const annex = { left: 6.6, right: 15.3, out: 3.1, high: 3.42, low: 2.62 }
export const veranda = { left: 6.75, right: 15.6, out: 6.2, deck: 0.32, rail: 1.24, eave: 2.3 }

export const groceryDoor = [5.35, 6.85, 0.16, 2.5]
export const groceryWindows = [[1.7, 3.6, 0.95, 2.4], [8.7, 10.6, 0.95, 2.4]]
export const everestDoor = [5.05, 6.65, 0.32, 2.44]
export const everestWindows = [[1.75, 3.45, 0.95, 2.35], [8.25, 9.95, 0.95, 2.35]]
export const porches = [
  { place: grocery, left: 4.7, right: 7.5, out: 1.35, top: groceryDoor[2] - 0.02 },
  { place: everest, left: 4.3, right: 7.4, out: 1.5, top: everestDoor[2] - 0.02, tread: 0.32 },
]

// Convex pieces of the worn asphalt, and the drive out to Tsentralnaya.
export const pavingLift = 0.061
export const yard = [
  [[-66.5, -256.7], [-57.6, -263], [-49, -262.3], [-41.9, -251.9], [-41.2, -236.2], [-58.5, -231.1], [-65.1, -239.2]],
  [[-58.5, -231.1], [-41.2, -236.2], [-41.6, -224.6], [-45.2, -225.2]],
  [[-41.9, -251.9], [-36.5, -252], [-34.6, -246], [-36.6, -242.2], [-41.2, -236.2]],
]
export const drive = [
  [[-36.5, -252], [-30, -254.6], [-28, -249.5], [-34.6, -246]],
  [[-30, -254.6], [-24.5, -257], [-21.5, -252.2], [-28, -249.5]],
  [[-24.5, -257], [-20.1, -261.2], [-15.4, -255.9], [-21.5, -252.2]],
]
// The second way in is a rutted, muddy track past the northwest wall of 3А.
export const muddyTrack = [[-38.6, -287.4], [-43.2, -278.4], [-48.4, -269.8], [-52.2, -262.4]]
// A dirt entrance from the side street to the workshop porch.
export const porchTrack = [[-11.8, -193.6], [-15.6, -198.4], [-20.2, -202.6]]

// Four mapped service roads meet inside the yard. Draw each of them up to its
// edge. The full lines stay in the data for the atlas and for planting.
const ends = new Map([
  ['-84.3,-207.6', line => [...line.slice(0, 2), [-58.85, -232.15]]],
  ['-75.7,-197.7', line => [...line.slice(0, 2), [-46.9, -229.5]]],
  ['-81.7,-254', line => [...line.slice(0, 2), [-64.6, -251.35]]],
])
export const outsideYard = line => ends.get(line[0].join())?.(line) ?? line
// Panoramas put the drive about four metres farther from 3А than the map does.
export function pastYard(road) {
  const [line, ...meta] = road
  if (line[0].join() !== '-84.3,-207.6' || line.at(-1).join() !== '-19.6,-261.4') return road
  return [[...line.slice(0, 4), [-36, -249.2], [-29, -252.2], [-22, -254.9], [-17.5, -258.6]], ...meta]
}

// Distance to a convex outline, zero inside.
export function outside(ring, u, w) {
  let gap = Infinity, side = 0, within = true
  for (let i = 0; i < ring.length; i++) {
    const [a, b] = ring[i], [A, B] = ring[(i + 1) % ring.length]
    const du = A - a, dw = B - b
    const turn = Math.sign(du * (w - b) - dw * (u - a))
    if (turn && side && turn !== side) within = false
    side ||= turn
    const t = Math.min(1, Math.max(0, ((u - a) * du + (w - b) * dw) / (du * du + dw * dw)))
    gap = Math.min(gap, Math.hypot(u - a - t * du, w - b - t * dw))
  }
  return within ? 0 : gap
}
const nearest = (rings, x, z) => Math.min(...rings.map(ring => outside(ring, x, z)))
const toLine = (points, x, z) => {
  let gap = Infinity
  for (let i = 1; i < points.length; i++) {
    const [a, b] = points[i - 1], [A, B] = points[i], du = A - a, dw = B - b
    const t = Math.min(1, Math.max(0, ((x - a) * du + (z - b) * dw) / (du * du + dw * dw)))
    gap = Math.min(gap, Math.hypot(x - a - t * du, z - b - t * dw))
  }
  return gap
}
const rect = (place, l, r, near, far) => [[l, near], [r, near], [r, far], [l, far]].map(p => place.at(...p))
const footprints = [
  rect(workshop, 0, workshop.length, 0, -workshop.depth),
  rect(workshop, workshop.length, workshop.length + veranda.out, -annex.left, -veranda.right),
  rect(grocery, 0, grocery.length, 0, -grocery.depth),
  rect(everest, 0, everest.length, 0, -everest.depth),
]

// Everything built or paved, for planting and scattered rocks.
export const nearCorner = (x, z) => x > -112 && x < 18 && z > -296 && z < -168
export function onCorner(x, z, pad = 0) {
  if (!nearCorner(x, z)) return false
  return nearest([...yard, ...drive, ...footprints], x, z) < pad + 1e-6 ||
    toLine(muddyTrack, x, z) < 1.5 + pad || toLine(porchTrack, x, z) < 1.6 + pad
}
// The garden, the thicket and the lawns are planted from the photographs. Keep
// the mapped woodland and the general verge planting off this wider plot.
const core = [
  [[-70.5, -281.5], [-41, -285], [-20.5, -262.5], [-41.5, -223], [-66.5, -255]],
  [[-41.5, -223], [-20.5, -262.5], [-7.5, -244], [9.5, -217], [-20, -190.5], [-42.5, -186.5], [-46, -204]],
]
export const cornerPlot = (x, z) => nearCorner(x, z) && nearest(core, x, z) < 1e-6

// Garden behind the workshop. Greenhouses: centre, length, width and height.
const along = workshop.a
export const greenhouses = [
  [-11.8, -220.1, 6, 3, 2.1, along], [-1.2, -216.4, 6, 3, 2.1, along], [-10.4, -230.6, 4.4, 2.4, 1.9, along],
]
export const beds = [
  [-6.8, -213.4, 5.2, 2.6, along], [-5.4, -221.6, 5, 2.2, along], [-15.4, -227.4, 5.4, 2, along], [-7.9, -209.8, 3.4, 1.5, along + 0.1],
]
// The third value is the height, the fourth the kind used by the forest.
export const cornerTrees = [
  // Maples and birches between the workshop, No. 14 and the side street.
  [-31.7, -189.6, 13.6, 2], [-40.4, -190.2, 12.4, 3], [-29.6, -201.6, 11.2, 2], [-30.3, -200.9, 10.4, 3],
  [-35.2, -199.6, 12.8, 1], [-37.6, -205.4, 11.6, 3], [-36.4, -194.4, 9.8, 2], [-42.2, -209.6, 12.2, 1],
  // The thicket south of the drive, with the footpath behind it.
  [-20.4, -248.6, 8.6, 3], [-22.2, -247.4, 9.4, 2], [-23.8, -248.2, 8.8, 3], [-25.4, -247.7, 9.9, 3], [-26.6, -247.3, 8.1, 2],
  [-28.2, -244.2, 9.2, 3], [-29.8, -247.6, 8.4, 3], [-31.3, -243.9, 9.6, 2], [-33.4, -242.4, 8.7, 3], [-35, -239.6, 9.3, 3],
  [-34.2, -236.2, 8.2, 2], [-36.8, -233.4, 9.8, 3], [-31.8, -239.2, 9, 3], [-27.6, -241.6, 8.8, 2], [-33, -231.8, 8.6, 3],
  [-14.2, -248.3, 9.6, 2], [-15.6, -247.1, 7.4, 3], [-26.2, -237.2, 7.9, 3],
  // Two old limes at the muddy entrance and a maple behind 3А.
  [-40.6, -277.8, 14.6, 2], [-39.8, -279.7, 13.8, 3], [-31.4, -266.2, 11.8, 2], [-35.6, -271.6, 10.6, 3],
  // Aspens and bird cherry between the two shops and the lane.
  [-54.6, -272.2, 9.8, 3], [-52.6, -274.6, 8.7, 2], [-56.4, -274.6, 10.6, 1], [-51.8, -271.4, 7.2, 3], [-58.8, -276.4, 9.4, 3], [-55.2, -277.8, 8.2, 2],
  [-61.8, -275.2, 8.9, 3], [-49.4, -276.2, 6.8, 3],
  // Birches at the corner of No. 16.
  [-66.2, -235.4, 13.4, 1], [-67.4, -237.2, 12.6, 1],
]
// Low apple and cherry trees in the garden.
export const fruitTrees = [
  [-7.7, -204.6, 4.8], [-3.2, -208.1, 4.4], [-11.5, -203.2, 3.8], [1.6, -212.2, 3.6], [-3.6, -224.4, 4.2], [-8.6, -226.2, 3.9], [-16.6, -232.4, 4],
]
export const poles = [[-23.4, -194.6, 8.4], [-25.6, -264.4, 8.8]]
export const woodpile = [-26.4, -199.6, 4.6, 1.7, 0.06]
export const crates = [[-22.9, -201.4, 2.4, 1.05, 1.08, 0.3], [-20.9, -200.1, 1.3, 1.1, 0.98, 0.16]]
export const kerbBlocks = [[-34.6, -253.6, 1.9, 0.5, 0.42, 0.97], [-32.6, -254.9, 1.5, 0.45, 0.3, 0.8]]
export const slabs = [[-30.2, -187.4, 3.1, 1.2, -0.86], [-27.6, -189.6, 3, 1.15, -0.8]]
export const manholes = [[-22.9, -262.7], [-27.4, -263.6]]
// The tumbled wall of field stones below No. 14, with a few steps up to it.
export const fieldWall = [[-36.6, -186.4], [-35.6, -189.6], [-33.7, -193], [-32.6, -196.2]]
export const cornerCars = [
  [-61.6, -248.6, 0.35, 0xc9ccce, 'hatch'], [-60.4, -234.6, -0.85, 0xe5e5e1, 'car'], [-83.6, -272.4, 2.5, 0x3b4150, 'suv'],
]

const ease = t => {
  t = Math.min(1, Math.max(0, t))
  return t * t * (3 - 2 * t)
}
const mix = (a, b, t) => a + (b - a) * Math.min(1, Math.max(0, t))
// The yard falls gently from the lane by No. 16 towards Tsentralnaya.
export const yardLevel = (x, z) => 24.38 - 0.023 * (x + 42) + 0.003 * (z + 252)
const driveLevel = (x, z) => {
  const t = ((x + 35.5) * 18 - (z + 249) * 9.6) / (18 * 18 + 9.6 * 9.6)
  return mix(yardLevel(-35.5, -249), 23.72, t)
}

// The lanes past Everest and between the houses climb evenly from the yard. Each
// has its upper end with its level, then the place where it meets the yard.
const lanes = [[[-90, -255.1, 26.9], [-64.6, -251.35]], [[-79, -212.7, 26.45], [-58.85, -232.15]]]
export function gradeTsentralnaya(raw) {
  const n = Math.sqrt(raw.length), grid = 5600 / (n - 1), survey = sampler(raw.slice())
  const main = [[33.2, -192], [15.7, -215.1], [-7.5, -245.1], [-19.6, -261.4], [-37.7, -286.9], [-60, -318.4]]
  for (let z = -300; z <= -140; z += grid)
    for (let x = -128; x <= 76; x += grid) {
      const k = Math.round(((z + 2800) * n + x + 2800) / grid)
      let h = survey(x, z)
      // Leave the paved width of Tsentralnaya where the survey has it.
      const free = ease((toLine(main, x, z) - 3.4) / 4)
      const set = (level, weight) => { h += (level - h) * weight * free }
      const pad = (place, l, r, near, far, level, margin, reach) => {
        const [u, w] = place.from(x, z)
        set(level(u, w), ease(1 - (outside([[l, near], [r, near], [r, far], [l, far]], u, w) - margin) / reach))
      }
      pad(everest, 0, everest.length, 0, -everest.depth, (u, w) => mix(everest.base - 0.02, 24.3, -w / 17.75), 0.8, 5.5)
      pad(workshop, 0, workshop.length + 7.4, 0, -workshop.depth,
        (u, w) => mix(workshop.base, workshop.base - 0.32, -w / 16.6) - 0.03 * Math.max(0, u - 20), 1.6, 6.5)
      pad(grocery, 0, grocery.length, 0, -grocery.depth, (u, w) => mix(grocery.base - 0.03, 24.12, -w / 10.45), 0.9, 4.5)
      set(driveLevel(x, z), ease(1 - (nearest(drive, x, z) - 0.7) / 4))
      set(yardLevel(x, z), ease(1 - (nearest(yard, x, z) - 1.8) / 5))
      for (const [[X, Z, top], [A, C]] of lanes) {
        const climb = ((x - A) * (X - A) + (z - C) * (Z - C)) / ((X - A) ** 2 + (Z - C) ** 2)
        set(mix(yardLevel(A, C), top, climb), ease(1 - (toLine([[X, Z], [A, C]], x, z) - 2.7) / 3.2))
      }
      raw[k] = Math.round(h * 100)
    }
}

const step = ({ place, left, right, out, top, tread = 0 }, x, z) => {
  const [u, w] = place.from(x, z)
  if (u < left || u > right || w < -0.2 || w > out + tread) return null
  return place.base + (w > out ? top / 2 : top)
}
export function cornerFloor(x, z, ground) {
  if (x > -17 && x < 0 && z > -140 && z < -119) {
    const apron = !outside(hotelPath, x, z)
    return Math.max(ground + (apron ? pavingLift : 0), step(hotelStep, x, z) ?? ground)
  }
  if (x < -70 || x > -13 || z < -266 || z > -222) return ground
  for (const porch of porches) {
    const level = step(porch, x, z)
    if (level != null) return Math.max(ground, level)
  }
  return nearest([...yard, ...drive], x, z) < 1e-6 ? ground + pavingLift : ground
}

const block = (x, z, width, depth, a = 0) => {
  const c = Math.cos(a), s = Math.sin(a)
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([m, n]) => {
    const u = m * width / 2, w = n * depth / 2
    return [x + c * u - s * w, z + s * u + c * w]
  })
}
export function vergeObstacles(id) {
  const trees = id === hotel.id ? hotelTrees : id === serviceHouse.id ? serviceTrees : []
  const rings = trees.filter(([, , h]) => h > 8).map(([x, z]) => block(x, z, 0.26, 0.26))
  if (id === hotel.id) rings.push(block(...vergePost, 0.22, 0.22))
  return rings
}

export function cornerObstacles() {
  return [
    // Both shops can be walked into and answer for their own walls.
    ...footprints.slice(0, -2).map(ring => ({ ring })),
    ...greenhouses.map(([x, z, length, width, , a]) => ({ ring: block(x, z, length, width, a) })),
    { ring: block(woodpile[0], woodpile[1], woodpile[2], woodpile[3], woodpile[4]), height: 1.2 },
    ...crates.map(([x, z, w, d, h, a]) => ({ ring: block(x, z, w, d, a), height: h })),
    ...kerbBlocks.map(([x, z, w, d, h, a]) => ({ ring: block(x, z, w, d, a), height: h })),
    ...cornerTrees.filter(([, , h]) => h > 8).map(([x, z]) => ({ ring: block(x, z, 0.3, 0.3) })),
    ...fruitTrees.map(([x, z]) => ({ ring: block(x, z, 0.2, 0.2) })),
    ...poles.map(([x, z]) => ({ ring: block(x, z, 0.24, 0.24) })),
  ]
}

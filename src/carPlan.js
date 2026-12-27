import { courtFloor } from './shopPlan.js'

// The bodies of the parked cars, shared by the mesh and the walker. Lengths count
// from the middle towards the bonnet, heights from the ground. `line` runs along the
// middle: the bonnet up to the cowl, the roof from the windscreen to the rear window,
// and the tail. `cowl`, `brow`, `crown` and `deck` are the ends of the two screens.
// `rows` are the heights of the lines around the body at the nose, over both wheels
// and at the tail: underside, skirt, bumper, its top, lamps, their top, shoulder, deck.
// `panes` are the ends of the side windows, below and above, `lamp` and `grille` pictures
// on the sheet in carShape.js, `belt` the ledge below the windows, and `clad` stands for
// plastic sills and arches.
const bodies = {
  car: {
    nose: 2.2, wide: 0.868, wheel: 1.324, r: 0.309, roof: 0.6,
    cowl: [1.03, 0.945], brow: [0.24, 1.385], crown: [-1.04, 1.39], deck: [-1.62, 1.04],
    bonnet: [[2.1, 0.715], [1.88, 0.79], [1.5, 0.873]], top: [[0, 1.437], [-0.36, 1.464], [-0.76, 1.447]], tail: [[-1.92, 1.026], [-2.12, 0.985]],
    rows: [[0.2, 0.19, 0.19, 0.25], [0.3, 0.27, 0.27, 0.34], [0.475, 0.475, 0.48, 0.505], [0.505, 0.51, 0.515, 0.54], [0.565, 0.6, 0.66, 0.7], [0.7, 0.795, 0.845, 0.885], [0.735, 0.85, 0.9, 0.93], [0.758, 0.878, 0.932, 0.955]],
    doors: [0.9, -0.19, -0.955], panes: [[0.8, 0.12, -0.15, -0.15], [-0.24, -0.24, -1.04, -0.84]], wrap: 0.16, grille: 11, lamp: 3, strip: true,
  },
  classic: {
    nose: 2.07, wide: 0.81, wheel: 1.212, r: 0.292, roof: 0.565, square: 7,
    cowl: [0.8, 0.94], brow: [0.31, 1.35], crown: [-0.94, 1.36], deck: [-1.36, 0.972],
    bonnet: [[2, 0.815], [1.4, 0.89]], top: [[0.1, 1.41], [-0.3, 1.44], [-0.68, 1.422]], tail: [[-1.7, 0.96], [-2, 0.93]],
    rows: [[0.24, 0.2, 0.2, 0.26], [0.34, 0.27, 0.27, 0.35], [0.43, 0.43, 0.43, 0.44], [0.51, 0.505, 0.505, 0.52], [0.575, 0.6, 0.6, 0.6], [0.765, 0.8, 0.82, 0.8], [0.785, 0.85, 0.885, 0.888], [0.8, 0.868, 0.905, 0.91]],
    doors: [0.8, -0.16, -0.84], panes: [[0.6, 0.2, -0.12, -0.12], [-0.2, -0.2, -0.93, -0.79]], wrap: 0.1, grille: 8, lamp: 4,
  },
  wagon: {
    nose: 2.2, wide: 0.868, wheel: 1.324, r: 0.309, roof: 0.62,
    cowl: [1.03, 0.945], brow: [0.24, 1.392], crown: [-1.66, 1.44], deck: [-2.03, 0.985],
    bonnet: [[2.1, 0.715], [1.88, 0.79], [1.5, 0.873]], top: [[0, 1.452], [-0.36, 1.492], [-1.1, 1.492]], tail: [[-2.12, 0.96]],
    rows: [[0.2, 0.19, 0.19, 0.25], [0.3, 0.27, 0.27, 0.34], [0.475, 0.475, 0.48, 0.505], [0.505, 0.51, 0.515, 0.54], [0.565, 0.6, 0.66, 0.7], [0.7, 0.795, 0.845, 0.885], [0.735, 0.85, 0.9, 0.93], [0.758, 0.878, 0.932, 0.955]],
    doors: [0.9, -0.19, -0.955], panes: [[0.8, 0.12, -0.15, -0.15], [-0.24, -0.24, -1.02, -1], [-1.09, -1.07, -1.76, -1.5]], wrap: 0.12, grille: 8, lamp: 3, strip: true, tall: true, rails: true,
  },
  hatch: {
    nose: 1.88, wide: 0.835, wheel: 1.17, r: 0.292, roof: 0.6,
    cowl: [1, 0.955], brow: [0.33, 1.392], crown: [-1.33, 1.4], deck: [-1.7, 0.99],
    bonnet: [[1.79, 0.735], [1.6, 0.81], [1.3, 0.89]], top: [[0.05, 1.45], [-0.34, 1.474], [-0.9, 1.455]], tail: [[-1.79, 0.965]],
    rows: [[0.2, 0.18, 0.18, 0.25], [0.29, 0.26, 0.26, 0.33], [0.475, 0.475, 0.48, 0.5], [0.505, 0.51, 0.515, 0.53], [0.58, 0.61, 0.66, 0.68], [0.72, 0.8, 0.85, 0.89], [0.755, 0.86, 0.91, 0.94], [0.778, 0.888, 0.942, 0.965]],
    doors: [0.76, -0.24, -0.81], panes: [[0.78, 0.2, -0.2, -0.2], [-0.29, -0.29, -1.13, -0.99]], wrap: 0.12, grille: 11, lamp: 3, strip: true, tall: true,
  },
  suv: {
    nose: 2.2, wide: 0.893, wheel: 1.324, r: 0.344, roof: 0.655,
    cowl: [1.1, 1.055], brow: [0.42, 1.55], crown: [-1.7, 1.632], deck: [-2.04, 1.105],
    bonnet: [[2.1, 0.88], [1.88, 0.945], [1.5, 1.003]], top: [[0.15, 1.644], [-0.3, 1.696], [-1.2, 1.7]], tail: [[-2.12, 1.075]],
    rows: [[0.26, 0.27, 0.27, 0.32], [0.38, 0.37, 0.37, 0.4], [0.56, 0.56, 0.56, 0.58], [0.6, 0.6, 0.6, 0.62], [0.7, 0.72, 0.76, 0.78], [0.86, 0.91, 0.96, 0.985], [0.897, 0.965, 1.015, 1.04], [0.92, 0.993, 1.045, 1.068]],
    doors: [0.86, -0.2, -0.915], panes: [[0.86, 0.3, -0.16, -0.16], [-0.25, -0.25, -1.03, -1.01], [-1.1, -1.08, -1.8, -1.55]], wrap: 0.12, grille: 8, lamp: 3, strip: true, tall: true, rails: true, clad: true,
  },
  '4x4': {
    nose: 1.93, wide: 0.832, wheel: 1.1, r: 0.345, roof: 0.625, square: 7,
    cowl: [0.83, 1.02], brow: [0.41, 1.53], crown: [-1.42, 1.583], deck: [-1.79, 1.03],
    bonnet: [[1.84, 0.93], [1.4, 0.985]], top: [[0.22, 1.605], [-0.3, 1.645], [-1, 1.638]], tail: [[-1.86, 1.01]],
    rows: [[0.36, 0.33, 0.33, 0.36], [0.42, 0.4, 0.4, 0.42], [0.45, 0.45, 0.45, 0.45], [0.565, 0.56, 0.56, 0.565], [0.64, 0.66, 0.66, 0.66], [0.88, 0.89, 0.9, 0.9], [0.905, 0.95, 0.965, 0.97], [0.92, 0.968, 0.99, 0.995]],
    doors: [0.68, -0.36], panes: [[0.64, 0.31, -0.33, -0.33], [-0.43, -0.43, -1.56, -1.3]], wrap: 0.1, grille: 8, lamp: 5, tall: true, clad: true,
  },
  offroad: {
    nose: 2.18, wide: 0.915, wheel: 1.324, r: 0.366, roof: 0.7, square: 5,
    cowl: [0.98, 1.155], brow: [0.52, 1.715], crown: [-2, 1.815], deck: [-2.11, 1.135],
    bonnet: [[2.08, 1], [1.8, 1.08], [1.4, 1.118]], top: [[0.25, 1.83], [-0.3, 1.885], [-1.4, 1.885]], tail: [[-2.14, 1.11]],
    rows: [[0.36, 0.36, 0.36, 0.38], [0.45, 0.44, 0.44, 0.46], [0.6, 0.6, 0.6, 0.6], [0.65, 0.65, 0.65, 0.65], [0.74, 0.76, 0.76, 0.72], [0.96, 0.99, 1.02, 1.02], [1, 1.065, 1.08, 1.08], [1.022, 1.093, 1.11, 1.11]],
    doors: [0.85, -0.2, -0.893], panes: [[0.8, 0.42, -0.16, -0.16], [-0.25, -0.25, -1.03, -1.03], [-1.12, -1.12, -1.95, -1.86]], wrap: 0.1, grille: 8, lamp: 4, tall: true, spare: true, clad: true,
  },
  van: {
    nose: 2.2, wide: 0.88, wheel: 1.324, r: 0.309, roof: 0.72,
    cowl: [1.22, 1.03], brow: [0.52, 1.625], crown: [-2.02, 1.81], deck: [-2.05, 1.072],
    bonnet: [[2.1, 0.8], [1.9, 0.885], [1.6, 0.96]], top: [[0.25, 1.755], [-0.25, 1.835], [-1.2, 1.862]], tail: [[-2.13, 1.045]],
    rows: [[0.22, 0.21, 0.21, 0.26], [0.32, 0.29, 0.29, 0.35], [0.5, 0.5, 0.5, 0.52], [0.54, 0.54, 0.54, 0.56], [0.64, 0.67, 0.72, 0.72], [0.8, 0.88, 0.93, 0.95], [0.832, 0.94, 0.985, 1.01], [0.855, 0.968, 1.015, 1.04]],
    doors: [0.92, -0.12, -0.95], panes: [[0.98, 0.4, 0.55, 0.36], [0.5, 0.31, -0.08, -0.08], [-0.955, -0.955, -0.964, -0.964, true]], wrap: 0.15, belt: 0.05, loads: true, grille: 8, lamp: 3, strip: true, tall: true,
  },
}
// How far those lines lie behind the bumpers and the widest part, at the nose, the sides and the tail.
const soft = [[0.09, 0.06, 0.08], [0.02, 0.012, 0.012], [0, 0, 0], [0.012, 0.003, 0.012], [0.05, 0, 0.05], [0.1, 0.009, 0.062], [0.165, 0.032, 0.1], [0.3, 0.1, 0.18]]
const boxy = [[0.09, 0.06, 0.09], [0.06, 0.012, 0.06], [0, 0, 0], [0, 0, 0], [0.055, 0, 0.055], [0.065, 0.006, 0.06], [0.095, 0.035, 0.085], [0.2, 0.1, 0.15]]
for (const body of Object.values(bodies)) {
  const { nose, wheel, bonnet, cowl, brow, top, crown, deck, tail } = body
  body.line = [...bonnet, cowl, brow, ...top, crown, deck, ...tail]
  body.insets = body.square ? boxy : soft
  // The sides of a van run up almost without a ledge.
  if (body.belt) body.insets = body.insets.map(([a, b, c]) => [a, b / 2, c])
  else body.belt = 0.085
  // A tailgate stands up straight.
  if (body.tall) body.insets = body.insets.map(([a, b, c], i) => [a, b, i < 4 ? c : [0.035, 0.04, 0.055, 0.09][i - 4]])
  body.rims = body.rows.map(([a, b, c, d], i) => [[nose - body.insets[i][0], a], [wheel, b], [-wheel, c], [body.insets[i][2] - nose, d]])
  body.edge = body.rims.at(-1)
  body.cap = Math.min(.42, nose - wheel - body.r - .07)
  body.mirror = cowl[0] - .24
}

// Height at u on a line of points that runs from the nose to the tail.
export function along(line, u) {
  let i = 1
  while (i < line.length - 1 && line[i][0] > u) i++
  const [a, h] = line[i - 1], [b, k] = line[i]
  return h + (k - h) * Math.max(0, Math.min(1, (a - u) / (a - b)))
}
// How far the outer halves of the roof curve down.
const camber = 0.045, arc = t => Math.max(0, 2 * Math.min(1, t) - 1) ** 2
export const roofAt = ({ line, roof, brow, crown }, u, w) => along(line, Math.max(crown[0], Math.min(brow[0], u))) - camber * arc(w / roof)
// The bonnet and the boot, which run on a little under the windows.
export function lid({ line, edge, wide, cowl, deck }, u, w) {
  const low = along(edge, u), middle = along(line, u > 0 ? Math.max(u, cowl[0]) : Math.min(u, deck[0]))
  return low + (middle - low) * (1 - arc(w / (wide - 0.1)))
}

// The same stations round the bumper, for the coachwork and the walker's feet.
export const endStations = [0, .3, .6, .8, .92, .985]
export const bend = u => 1 - .034 * (Math.max(0, Math.abs(u) - .5) / 1.4) ** 2
export const curve = (f, n) => 1 - (1 - f ** n) ** (1 / n)
export function endPoint(body, e, i, f) {
  const { nose, wide, cap, insets, square, rims } = body
  const from = nose - cap
  const x = e * (from + (cap - insets[i][e > 0 ? 0 : 2]) * (1 - curve(f, square ?? 3.2)))
  const w = f * (wide - insets[i][1]) * bend(from), h = along(rims[i], x)
  return [x, h + (i > 5 ? (i - 5) / 2 * (lid(body, x, w) - along(body.edge, x)) : 0), w]
}

// Project the bumper and lamp rows once per body. At the edge a boot rests
// on the bumper, not the full height of the bonnet or tailgate.
function endRows(body, e) {
  return [2, 3, 4, 5, 6, 7].map(i => [...endStations, 1].map(f => endPoint(body, e, i, f)))
}
function endHeight(rows, distance, w, lid) {
  let last, height
  for (const row of rows) {
    let i = 1
    while (i < row.length - 1 && row[i][2] < w) i++
    const a = row[i - 1], b = row[i], t = Math.min(1, (w - a[2]) / (b[2] - a[2]))
    const edge = Math.abs(a[0] + (b[0] - a[0]) * t), h = a[1] + (b[1] - a[1]) * t
    if (distance >= edge) return last === undefined ? h : h + (height - h) * (distance - edge) / (last - edge)
    last = edge
    height = h
  }
  return lid
}
for (const body of Object.values(bodies)) {
  const { nose, wide, r, mirror, spare } = body
  body.front = endRows(body, 1)
  body.back = endRows(body, -1)
  // Keep the mirrors local to their short stems. A full-width rectangle
  // would block the whole passage alongside two cars parked side by side.
  const quarter = rows => rows[0].slice(1).map(([x, , w]) => [x, w])
  const side = [
    ...quarter(body.front),
    [mirror + .06, wide], [mirror + .06, wide + .155], [mirror - .05, wide + .155], [mirror - .05, wide],
    [-.5, wide], ...quarter(body.back).reverse(),
  ]
  if (spare) side.push([-nose, r], [-nose - .14, r])
  body.outline = [...side, ...side.map(([u, w]) => [u, -w]).reverse()]
}

export function carPlan(x, z, angle, type, H, lift = 0.066) {
  // About every third saloon is an old Zhiguli.
  const body = bodies[type === 'car' && Math.abs(Math.round(x * 7 + z * 13)) % 3 === 1 ? 'classic' : type]
  const { nose, wide, wheel, cowl, deck, line, roof, belt } = body
  const cosine = Math.cos(angle), sine = Math.sin(angle), track = wide - 0.12
  const point = (u, v) => [x + cosine * u - sine * v, z + sine * u + cosine * v]
  const ground = (u, v) => { const [X, Z] = point(u, v); return courtFloor(X, Z, H(X, Z) + lift) }
  const a = ground(-wheel, -track), b = ground(-wheel, track), c = ground(wheel, -track), d = ground(wheel, track)
  const grade = (c + d - a - b) / (4 * wheel), cross = (b + d - a - c) / (4 * track), base = (a + b + c + d) / 4
  const plane = (u, v) => base + grade * u + cross * v
  function top(X, Z) {
    const u = (X - x) * cosine + (Z - z) * sine, v = (Z - z) * cosine - (X - x) * sine, w = Math.abs(v), low = lid(body, u, w)
    if (body.spare && u < .06 - nose && w < body.r)
      return plane(u, v) + 1.02 + Math.sqrt(body.r ** 2 - w ** 2)
    if ((u < deck[0] || u > cowl[0]) && Math.abs(u) > nose - body.cap)
      return plane(u, v) + endHeight(u > 0 ? body.front : body.back, Math.abs(u), w, low)
    if (u >= body.mirror - .05 && u <= body.mirror + .06 && w > wide - .03)
      return plane(u, v) + along(body.edge, body.mirror) + .165
    // Between the screens the sides lean in from the ledge to the roof.
    const side = u > cowl[0] || u < deck[0] ? 0 : Math.max(0, Math.min(1, (wide - belt - w) / (wide - belt - roof)))
    return plane(u, v) + low + side * (along(line, u) - camber * arc(w / roof) - low)
  }
  // On uneven ground each wheel finds its own height, by as much as `twist`.
  return { body, length: 2 * nose + 0.06, width: 2 * wide + 0.06, wheel, track, cosine, sine, point, plane, grade, cross, twist: (a - b - c + d) / 4, top }
}

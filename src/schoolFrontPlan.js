// The front of the school at the end of Pionerskaya, from the street view of May 2025 taken
// at 61.126541, 29.879472. The camera was placed with the mapped corners of the school, so
// heights and positions are good to about 0.3 m. The other sides follow the same pattern.
export const storey = 3.78, firstFloor = .88, parapet = 12.85
export const ledge = 4.72, plinth = .92

// Window sills above the yard, for one storey after another.
export const sills = [0, 1, 2].map((i) => firstFloor + .82 + storey * i)
export const windowSize = [1.56, 2.2]

// The stairs stand a storey above the roof between the two blocks: the recessed wall next to
// the main block, then the tower itself with the door.
export const stairs = {
  at: [1013.2, -411.8], top: 16.35, deep: 5.6,
  walls: new Map([
    ['1013.2,-411.8', 'recess'], ['1014.7,-415.8', 'flank'], ['1016.3,-415.2', 'front'], ['1017.6,-418.7', 'flank'],
  ]),
}
// Bays along the walls seen in the view, as parts of their length.
const bays = new Map([
  ['1021.9,-394.6', [.134, .307, .495, .672, .847]],
  ['1015.9,-419.3', [.089, .326, .562, .804]],
])
export function windowRow(x, z, length) {
  const known = bays.get(x + ',' + z)
  if (known) return known.map((t) => t * length)
  const n = Math.max(1, Math.round((length - .6) / 2.72))
  return Array.from({ length: n }, (_, i) => length * (i + .5) / n)
}

// The green mesh fence on the street side. Posts near the gates are measured. Round the corner
// and to the north it follows the drive behind it, which is an estimate.
export const fence = [
  [[1018.8, -384.2], [1024.6, -384.9], [1029.2, -387.6], [1031.9, -391.5], [1032.9, -393.7], [1034.1, -395.6], [1034.8, -397.1]],
  [[1036.7, -403.1], [1037.1, -404.6], [1037.8, -409.8], [1037.9, -414.6], [1036.9, -420], [1033.2, -426.2], [1028.6, -432.4]],
]
// Both leaves of the gate and the wicket are shut. Everyone walks through the gap between them.
export const gate = [[1034.8, -397.1], [1036.1, -400.5]]
export const wicket = [[1036.5, -401.75], [1036.7, -403.1]]
export const high = 1.38
// Kerbs from the gate to the street, round the lawn on one side and the parked cars on the other.
export const kerbs = [
  [[1034.7, -395.4], [1035.7, -395.6], [1037.1, -394.9], [1038.9, -393.9], [1040.2, -392.8], [1041.1, -391.3]],
  [[1037.3, -402.3], [1039.2, -401.2], [1041.2, -400.2], [1043.4, -399.2], [1046, -398]],
]
// Two lamps are in the view. The two on the south side stand where the map of 2013 put them.
export const lamps = [[1026.9, -395.6, 1.2], [1029.9, -411.6, -1.9], [1012.7, -386.8, 2.8], [992.1, -394.1, 2.8]]
// Dandelions grow between the walls and the drive.
export const beds = [
  [[1021.9, -394.6], [1026.3, -407.2], 4.4],
  [[1016.4, -420.6], [1019.8, -430.2], 2.6],
]
// Everything between the kerbs is asphalt: [line, width, height, tone].
export const paved = [
  [[[1035.1, -399.8], [1036.6, -399.05], [1041.95, -396.15], [1046.6, -393.9]], 6.9, .088, 0x9a9792],
  [[[1016.9, -415], [1035.2, -408.7]], 8.7, .08, 0x9b9893],
]
// The yard behind the fence ends along it, and the lawn begins on the other side. The corner
// between the drive and the street reaches to the kerb round the lawn: [outline, height, tone].
export const yards = [
  [[[1025.6, -386.2], [1029.3, -387.3], [1032.15, -391.35], [1034.4, -395.5], [1035.2, -397.1], [1037.05, -403.56], [1030.35, -405.24], [1025.85, -387.24]], .084, 0x97948f],
  [[[1038.9, -393.9], [1040.2, -392.8], [1041.1, -391.3], [1042.6, -390.7], [1044.5, -395.6]], .06, 0x9a9792],
]
// Reddish gravel where cars stand beside the drive.
export const standing = [[[[1038.2, -404.9], [1040.6, -403.9], [1043.4, -402.7], [1046.8, -401.2], [1051.6, -399.1]], 5.4]]
// Tall pines behind the drive to the north.
export const pines = [
  [1017.5, -447.2, 17.5], [1012.3, -450.9, 19], [1016.9, -452.4, 18.2], [1022.3, -447, 16.4], [1013.6, -458.6, 20.3], [1021.4, -455.7, 19.6],
  [1024.7, -450.2, 18.4], [1026.2, -458.9, 20.8], [1030.6, -453.1, 19.3], [1031.8, -461.2, 18], [1018.2, -463.7, 19.1],
]
export const hedge = [[1010.6, -388.1], [989.4, -395.4]]

const tower = [1016.3, -415.2], turn = Math.atan2(-3.5, 1.3)
// Metres along the tower and out from it.
export function outside(u, w) {
  const c = Math.cos(turn), s = Math.sin(turn)
  return [tower[0] + c * u - s * w, tower[1] + s * u + c * w]
}
export const doorway = 1.865
export const portico = { half: 2.31, thick: .8, from: 1.95, to: 2.45, beam: [4, 4.68] }

// The coping over the portal and the lower two slabs above the steps.
// Each box uses the local coordinates of the wall model.
export const canopy = [
  [doorway, portico.beam[1] + .05, portico.to / 2 + .05, 2 * portico.half + .24, .12, portico.to + .2],
  [doorway, 2.66, 1.32, 2 * (portico.half - portico.thick) + .08, .2, 2.64],
  [doorway, 2.79, 1.32, 2 * (portico.half - portico.thick) + .16, .06, 2.74],
]

export function schoolFrontObstacles(terrain) {
  const list = []
  const wall = ([a, b], [c, d], height, r = .05) => {
    const l = Math.hypot(c - a, d - b), x = (d - b) / l * r, z = (a - c) / l * r
    list.push({ ring: [[a + x, b + z], [c + x, d + z], [c - x, d - z], [a - x, b - z]], height })
  }
  for (const line of fence) for (let i = 1; i < line.length; i++) wall(line[i - 1], line[i], high)
  wall(...gate, high)
  wall(...wicket, high)
  // residences.js sets the base at the one mapped entrance of the school.
  const base = terrain?.(1016.9, -416.9) ?? 0
  const { half, thick, from, to, beam: [low, beamTop] } = portico
  const rect = (u, w, d1, d2) => [
    outside(u - w / 2, d1), outside(u + w / 2, d1), outside(u + w / 2, d2), outside(u - w / 2, d2),
  ]
  for (const side of [-1, 1]) {
    const u = doorway + side * (half - thick / 2)
    list.push({ ring: rect(u, thick, from, to), from: -Infinity, to: base + low })
    list.push({ ring: rect(u + .2 * side, .4, 0, from), underside: base + low, to: base + beamTop })
  }
  list.push({ ring: rect(doorway, 2 * half, from, to), underside: base + low, to: base + beamTop })
  for (const [u, y, v, w, h, d] of canopy)
    list.push({ ring: rect(u, w, v - d / 2, v + d / 2), underside: base + y - h / 2, to: base + y + h / 2 })
  return list
}

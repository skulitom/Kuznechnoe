import { courtTrees } from './courtGardens.js'
import { elevations } from './frontage.js'

export const stripedHouse = 58881418
export const vulkan = 38615526
export const fourteen = 60770957,
  sixteen = 34071611,
  eighteen = 60770951
export const twins = new Set([fourteen, sixteen, eighteen])
export const salon = { left: 22.065, right: 29.695, depth: 4.655 }
export const pinePosition = [-99.96, -215.57]
export const stumpPosition = [-112.54, -234.02]
// Pale green pipe rails, each [x, z, x, z] from post to post. The first two
// meet on the grass beside the footpath at 18 and leave the path itself open.
export const greenRails = [
  [-113.75, -235.78, -112.03, -234.22],
  [-112.03, -234.22, -110.93, -235.63],
  [-106.35, -231.44, -105, -232.7],
  [-91.2, -205.85, -89.58, -207.58],
]

export function cabinetRow(id, L) {
  const reverse = id === eighteen
  const offsets = reverse
    ? [1.52, 2.57, 3.64, 4.7, L - 2.7, L - 1.68]
    : [1.82, 2.91, 4.04, 5.15, L - 2.59, L - 1.42]
  return offsets.map((a) => (reverse ? L - a : a))
}

export function westObstacles(data) {
  const result = []
  for (const [id, ring] of data.buildings) {
    if (id !== vulkan && id !== stripedHouse && !twins.has(id) && ![58881420, 171779352].includes(id))
      continue
    for (const { x, z, length, angle, doors } of elevations(ring, data.architecture?.[id]?.entrances ?? [])) {
      const c = Math.cos(angle),
        s = Math.sin(angle)
      const point = (u, w) => [x + c * u - s * w, z + s * u + c * w]
      function rect(a, b, l, r) {
        result.push([point(a, l), point(a, r), point(b, r), point(b, l)])
      }
      if (id === stripedHouse && doors.length) {
        for (const u of [11.15, 14.33, 34.61, 37.62]) rect(u - 0.84, u + 0.84, 0, 1.23)
      }
      if (id === stripedHouse)
        for (const { u } of doors)
          for (const sign of [-1, 1]) rect(u + sign * 1.18 - 0.126, u + sign * 1.18 + 0.126, 0, 1.91)
      if (id === 58881420 && length < 16 && c < 0) rect(length * 0.212 - 1.89, length * 0.212 + 1.89, 0, 1.3)
      if (id === 171779352)
        for (const { u } of doors)
          for (const delta of [-0.964, 0.964]) rect(u + delta - 0.04, u + delta + 0.04, 0, 1.42)
      if (id === vulkan && c < 0) {
        if (length > 16) {
          rect(salon.left, salon.right, 0, salon.depth)
          rect(0.96, 5.36, 0, 0.93)
        } else for (const u of [3.15, 8.66]) rect(u - 0.062, u + 0.062, 2.198, 2.322)
      } else if (twins.has(id) && length < 16 && c > 0) {
        for (const u of cabinetRow(id, length)) rect(u - 0.47, u + 0.47, 0, 0.631)
      }
    }
    if (id === sixteen) {
      const [x, z] = pinePosition
      result.push(
        Array.from({ length: 8 }, (_, i) => [
          x + Math.cos((i * Math.PI) / 4) * 0.292,
          z + Math.sin((i * Math.PI) / 4) * 0.292,
        ]),
      )
    }
  }
  if (data.buildings.some(([id]) => id === 171779352)) {
    for (const [x, z] of [...courtTrees, [170.71, 60.8], [1259.6, -253.36]])
      result.push([
        [x - 0.12, z - 0.12],
        [x - 0.12, z + 0.12],
        [x + 0.12, z + 0.12],
        [x + 0.12, z - 0.12],
      ])
  }
  return result
}

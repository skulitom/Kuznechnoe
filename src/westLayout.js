import { elevations } from './frontage.js'

export const stripedHouse = 58881418
export const cornerCanopy = { id: 24877938, posts: [-.49, 1.47, 3.56], depth: 2.43, radius: .052 }
export const vulkan = 38615526
export const fourteen = 60770957,
  sixteen = 34071611,
  eighteen = 60770951
export const twins = new Set([fourteen, sixteen, eighteen])
// Along each wall, measured from the centre of a doorway. The porch sides
// are open between the concrete returns and the three slim pipes at the lip.
export const twinPorch = {
  offset: 1.07, pierWidth: .28, pierDepth: .415, pierCenter: .197,
  pipes: [-.097, 0, .097], depth: 1.54, radius: .028,
}
export const vulkanCanopy = {
  posts: [3.15, 8.66], depth: 2.26, radius: .057,
  drain: { u: 8.66, depth: 2.38, radius: .045 },
}
export const vulkanPorches = {
  doors: [11.37, 20.53], offset: 1.429, radius: .024,
  depths: Array.from({ length: 5 }, (_, i) => .187 + i * .435),
}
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
    if (id !== vulkan && id !== stripedHouse && !twins.has(id) && ![58881420, 171779352, cornerCanopy.id].includes(id))
      continue
    for (const { x, z, length, angle, doors } of elevations(ring, data.architecture?.[id]?.entrances ?? [])) {
      const c = Math.cos(angle),
        s = Math.sin(angle)
      const point = (u, w) => [x + c * u - s * w, z + s * u + c * w]
      function rect(a, b, l, r) {
        result.push([point(a, l), point(a, r), point(b, r), point(b, l)])
      }
      function post(u, depth, radius) {
        rect(u - radius, u + radius, depth - radius, depth + radius)
      }
      if (id === cornerCanopy.id && length < 16 && c > 0) {
        const { posts, depth, radius } = cornerCanopy
        for (const u of posts) post(u, depth, radius)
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
        if (length < 16) {
          const { posts, depth, radius, drain } = vulkanCanopy
          for (const u of posts) post(u, depth, radius)
          post(drain.u, drain.depth, drain.radius)
        } else {
          rect(salon.left, salon.right, 0, salon.depth)
          rect(0.96, 5.36, 0, 0.93)
          const { doors, offset, depths, radius } = vulkanPorches
          for (const u of doors)
            for (const sign of [-1, 1])
              for (const depth of depths) post(u + sign * offset, depth, radius)
        }
      } else if (twins.has(id)) {
        if (length < 16 && c > 0)
          for (const u of cabinetRow(id, length)) rect(u - 0.47, u + 0.47, 0, 0.631)
        if (length >= 16) {
          const { offset, pierWidth, pierCenter, pierDepth, pipes, depth, radius } = twinPorch
          for (const { u } of doors) for (const sign of [-1, 1]) {
            const x = u + sign * offset
            rect(x - pierWidth / 2, x + pierWidth / 2, pierCenter - pierDepth / 2, pierCenter + pierDepth / 2)
            for (const dx of pipes) post(x + dx, depth, radius)
          }
        }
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
  return result
}

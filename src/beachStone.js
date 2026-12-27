// The granite left lying on the swimming beach. Sizes are measured from the
// winter panoramas of January 2017, using the people beside the stones for
// scale. Positions are estimates: they keep the order along the sand and the
// distances to the court posts, the shoreline and the wood behind.
//
// `tops` are the heights above the sand at the corners, going round from the
// near left one. `skew` moves the same corners sideways, because only the
// two sawn blocks are square. `seat` says where along a slab people sit.
const plan = [
  // The sawn block between the volleyball court and the water.
  { name: 'block', at: [-816.7, -1521.3], angle: 0.12, width: 1.25, depth: 0.72, tops: [0.43, 0.43, 0.43, 0.43], worn: 1,
    tint: [1.02, 0.97, 0.94], seat: {} },
  // A second one with a redder face, on the way to the changing room.
  { name: 'corner', at: [-807.3, -1519.2], angle: -0.52, width: 0.98, depth: 0.76, tops: [0.47, 0.46, 0.44, 0.45],
    tint: [1.13, 0.94, 0.88], seat: {} },
  // Wide and dark, at the very edge of the water.
  { name: 'shore', at: [-827.3, -1512.75], angle: -0.38, width: 2.4, depth: 1.1, tops: [0.33, 0.4, 0.42, 0.37],
    skew: [[0.03, 0.04], [-0.16, 0.13], [-0.04, -0.06], [0.05, 0]], tint: [0.74, 0.73, 0.72], seat: { back: -1 } },
  // One end stands clear of the sand, the other runs down into it.
  { name: 'wedge', at: [-838.3, -1522.1], angle: -2.077, width: 2.7, depth: 0.84, tops: [0.03, 0.57, 0.55, 0.02],
    skew: [[0.04, 0.05], [0, 0], [-0.05, 0.03], [0, -0.07]], tint: [0.83, 0.86, 0.83], seat: { from: 0.5, to: 1.28 } },
  // The longest flat one. It has settled a little towards the lake.
  { name: 'long', at: [-842.7, -1519.9], angle: -1.222, width: 2.7, depth: 0.76, tops: [0.33, 0.5, 0.47, 0.3],
    skew: [[0, 0.03], [-0.04, 0], [0.03, 0.05], [0.06, -0.02]], tint: [0.95, 0.96, 0.96], seat: {} },
  // A narrow offcut, nearly level with the grass.
  { name: 'offcut', at: [-841.6, -1516.1], angle: -0.35, width: 1.55, depth: 0.34, tops: [0.15, 0.18, 0.17, 0.13],
    skew: [[0, 0.02], [0, 0], [-0.09, 0.03], [0.02, -0.03]], tint: [0.88, 0.9, 0.9] },
  // Two cut blocks beside the wide gate, from a street view of September 2025.
  { name: 'gate', at: [-812.9, -1555.1], angle: 0.42, width: 1.02, depth: 0.74, tops: [0.52, 0.5, 0.49, 0.53],
    skew: [[0, 0.03], [-0.04, 0], [0.02, -0.03], [0.03, 0]], tint: [1.04, 0.97, 0.94], seat: {} },
  { name: 'gateside', at: [-812, -1553.5], angle: 0.2, width: 0.86, depth: 0.7, tops: [0.44, 0.46, 0.43, 0.42],
    skew: [[0.03, 0], [0, 0.04], [-0.03, 0], [0, -0.03]], tint: [0.92, 0.91, 0.9], seat: {} },
]
const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]]

export const slabs = plan.map(({ skew = corners.map(() => [0, 0]), ...stone }) => {
  const { at: [x, z], angle, width, depth, tops } = stone
  const c = Math.cos(angle), s = Math.sin(angle)
  const mix = (values, p, q) => (values[0] * (1 - p) + values[1] * p) * (1 - q) + (values[3] * (1 - p) + values[2] * p) * q
  const share = v => Math.max(0, Math.min(1, v))
  // From the square block to the shape it was split into.
  const bent = (u, v) => {
    const p = u / width + 0.5, q = v / depth + 0.5
    return [u + mix(skew.map(o => o[0]), p, q), v + mix(skew.map(o => o[1]), p, q)]
  }
  const world = (u, v) => [x + c * u - s * v, z + s * u + c * v]
  return {
    ...stone, bent, world,
    ring: corners.map(([i, j]) => world(...bent(i * width / 2, j * depth / 2))),
    // Height of the top above the sand, for its own and for world coordinates.
    height: (u, v) => mix(tops, share(u / width + 0.5), share(v / depth + 0.5)),
    heightAt(X, Z) {
      const dx = X - x, dz = Z - z
      return this.height(dx * c + dz * s, dz * c - dx * s)
    },
  }
})
export const shoreBlock = slabs[0]

// Trees and shrubs leave the stones open to the sand.
export function nearSlab(x, z, reach) {
  if (x < -849 || x > -802 || z < -1560 || z > -1507) return false
  return slabs.some(({ at, angle, width, depth }) => {
    const dx = x - at[0], dz = z - at[1], c = Math.cos(angle), s = Math.sin(angle)
    return Math.hypot(Math.max(0, Math.abs(dx * c + dz * s) - width / 2), Math.max(0, Math.abs(dz * c - dx * s) - depth / 2)) < reach
  })
}

// A person sits at the edge, with room for the legs in front.
export function slabSeats(terrain) {
  return slabs.filter(s => s.seat).map(slab => {
    const { at, angle, width, depth, seat: { back = 0, from = -width / 2, to = width / 2 } } = slab
    const middle = (from + to) / 2, end = (to - from) / 2 - 0.34, base = terrain(...at)
    const level = u => base + slab.height(u, 0)
    const [x, z] = slab.world(middle, 0)
    return { x, z, a: angle, width: to - from, y: level(middle), back, pitch: 0, comfortable: false,
      edge: depth / 2 - 0.2, slope: end > 0 ? (level(middle + end) - level(middle - end)) / (2 * end) : 0 }
  })
}

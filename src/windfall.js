// A loud blast can snap one loose branch. Once it falls it's a normal
// shared stick, so anybody can pick it up or leave it until another visit.
export function windfall({ climbs, floor, roofed }) {
  const broken = new Set()
  let land
  function disturb(p) {
    if (!land || p.kind !== 'blast' || p.radius < 9 || p.radius > 32) return
    let nearest = 4.5, source
    climbs.eachTree(p.x, p.z, nearest, tree => {
      const gap = Math.hypot(tree.x - p.x, tree.z - p.z, Math.max(0, tree.foot - p.y - 1, p.y - tree.top))
      if (gap >= nearest) return
      nearest = gap
      source = tree
    })
    if (!source) return
    // Coordinates survive differences in the tree index on smaller devices.
    const i = Math.round(source.x * 10) + 28000, j = Math.round(source.z * 10) + 28000
    const seed = i * 56001 + j
    if (broken.has(seed)) return
    const limb = source.limbs.find(b => b.dead && b.reach > .55) ?? source.limbs.find(b => b.reach > .65)
    if (!limb) return
    const { x, z } = limb.tip
    if (roofed(x, z)) return
    const y = floor(x, z), drop = limb.tip.y - y
    if (drop < .5 || drop > 30) return
    const stick = { k: 'sticks', x, y, z, s: seed, a: limb.yaw, legs: [[0, drop, 0, 0, 0, 0, Math.sqrt(2 * drop / 9.81)]] }
    if (land(stick)) {
      broken.add(seed)
      if (broken.size > 64) broken.delete(broken.values().next().value)
    }
  }
  return {
    disturb, bind(put) { land = put },
    keep: () => [...broken],
    restore(rows) {
      broken.clear()
      if (Array.isArray(rows)) for (const seed of rows.slice(-64))
        if (Number.isSafeInteger(seed) && seed >= 0 && seed < 56001 ** 2) broken.add(seed)
    },
  }
}

// Low growth of dry pine rock: heather and lingonberry in the thin soil along the foot of
// the ledges, and pale reindeer lichen in the hollows on top. These plants are common on
// Karelian granite. Where each one grows here is an estimate.
const { sin, cos, floor, abs, max } = Math

// Broad drifts with ragged edges, roughly between -2.5 and 2.5.
const drift = (x, z) => sin(0.43 * x + 0.21 * z + 1) + cos(0.37 * z - 0.29 * x) + 0.55 * sin(1.7 * x - 1.3 * z)

const ring = [0, 1, 2, 3].map(i => [1.2 * cos(i * 1.571 + 0.4), 1.2 * sin(i * 1.571 + 0.4)])

// Each site is { box: [west, north, east, south], keep, open }. `open` is the share of the
// ground away from the rock that carries some, and a `bare` site has no rock to look for.
// `lichen` is the share that grows on the rock itself. `level` is the rock over the ground H.
// Rows are x, y, z, height and 0 for heather or lingonberry, 1 for lichen.
export function heath(sites, level, H) {
  let seed = 40127
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const rows = [], step = 0.46
  const rock = (x, z) => { const y = H(x, z); return level(x, z, y) - y }
  for (const { box: [west, north, east, south], keep = () => true, open = 0, bare = false, low = false, lichen = 1 } of sites)
    for (let a = west; a < east; a += step)
      for (let b = north; b < south; b += step) {
        const x = a + step * rand(), z = b + step * rand(), size = rand(), chance = rand(), cover = drift(x, z)
        if (cover < -0.9) continue
        // How likely a plant is on the rock, right beside it and further away. Looking for
        // the rock takes the longest, so do it only when the answer matters.
        const shelf = lichen * (0.1 + 0.1 * cover), foot = 0.7 + 0.17 * cover, away = open * (1 + cover)
        // Bare ground has no rock to grow on or beside.
        if (chance > (bare ? away : max(shelf, foot, away)) || !keep(x, z)) continue
        const over = bare ? 0 : rock(x, z)
        if (over > 0.12) {
          // Lichen needs a level shelf. A steep side holds only moss.
          if (chance > shelf) continue
          const y = H(x, z) + over
          if (max(abs(level(x + 0.3, z, H(x + 0.3, z)) - y), abs(level(x, z + 0.3, H(x, z + 0.3)) - y)) > 0.09) continue
          rows.push(x, y - 0.01, z, 0.16 + 0.2 * size, 1)
          continue
        }
        if (chance > foot || chance > away) {
          let beside = false
          for (let i = 0; i < 4 && !beside && !bare; i++) beside = rock(x + ring[i][0], z + ring[i][1]) > 0.15
          if (chance > (beside ? foot : away)) continue
        }
        const pale = !low && chance < 0.07
        // Taller plants are heather, low ones lingonberry. Heather needs more light than a spruce wood has.
        const tall = !low && drift(z * 0.7 + 31, x * 0.7) > -0.2
        rows.push(x, H(x, z) - 0.02, z, pale ? 0.15 + 0.15 * size : tall ? 0.27 + 0.15 * size : 0.13 + 0.09 * size, pale ? 1 : 0)
      }
  return rows
}
export const heatherHeight = 0.25

// How hard it is to push through the bushes at a spot, from 0 in the open to
// nearly 1 where thick ones stand shoulder to shoulder. Low ones are stepped over.
const cell = 4, { floor, hypot, min } = Math
const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)

// The twigs hold a walker well inside the outer leaves, so brushing past is free.
export const spread = h => min(1.8, .5 * h)
export const hold = h => .85 * smooth((h - .5) / .9)

// Rows of x, z and height, as drawn.
export function thickets(rows) {
  const cells = new Map(), key = (i, j) => i * 8192 + j
  for (let i = 0; i < rows.length; i += 3) {
    if (!hold(rows[i + 2])) continue
    const k = key(floor(rows[i] / cell), floor(rows[i + 1] / cell))
    if (cells.has(k)) cells.get(k).push(i)
    else cells.set(k, [i])
  }
  // up is how far the feet are off the ground.
  return (x, z, up = 0) => {
    const a = floor(x / cell), b = floor(z / cell)
    let free = 1
    for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++)
      for (const n of cells.get(key(i, j)) ?? []) {
        const h = rows[n + 2], r = hypot(rows[n] - x, rows[n + 1] - z) / spread(h)
        if (r < 1 && up < .85 * h) free *= 1 - hold(h) * smooth((1 - r) * 1.6)
      }
    return 1 - free
  }
}

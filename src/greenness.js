// How green and how damp the open ground is in summer, as satellites see it from above
// (tools/greens.py). Both numbers lie between two cells of the map more often than on one.
const wide = 1960, cells = 392, coarse = cells / 2
const { abs, floor, max, min } = Math

// How closed the turf is, from 0 on bare grit to 1 in a hay meadow. Red and green light change with it in
// even steps, on the satellite pictures as well as on photographs taken at eye level.
export const closeness = green => {
  const t = min(1, max(0, (green - .3) / .58))
  return t * t * (.8 + .2 * t)
}
export const within = (x, z) => abs(x) < wide && abs(z) < wide

export function greenness(bytes) {
  const look = (from, n, step) => (x, z) => {
    const u = min(n - 1.001, max(0, (x + wide) / step - .5)), v = min(n - 1.001, max(0, (z + wide) / step - .5)), a = floor(u), b = floor(v), p = u - a, q = v - b, k = from + b * n + a
    return (bytes[k] * (1 - p) + bytes[k + 1] * p) * (1 - q) + (bytes[k + n] * (1 - p) + bytes[k + n + 1] * p) * q
  }
  const green = look(0, cells, 10), damp = look(cells * cells, coarse, 20)
  return {
    // From about .3 on bare grit to .9 in a closed hay meadow.
    green: (x, z) => .3 + .04 * green(x, z),
    // From 0 on dry grit to .375 where the ground is wet.
    moist: (x, z) => .025 * damp(x, z),
  }
}

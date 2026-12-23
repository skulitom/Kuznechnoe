const white = 0xe9ebe8

// White frames with one post in the middle, set into the wall.
export function windowPanes(f, [l, r, lo, hi]) {
  const mid = (l + r) / 2, m = (lo + hi) / 2
  for (const y of [lo + 0.035, hi - 0.035]) f.box(mid, y, -0.1, r - l, 0.07, 0.06, white)
  for (const [u, w] of [[l + 0.035, 0.07], [mid, 0.09], [r - 0.035, 0.07]]) f.box(u, m, -0.1, w, hi - lo - 0.02, 0.055, white)
  f.box(mid, lo - 0.025, 0.04, r - l + 0.12, 0.05, 0.15, 0xdfe1dd)
}

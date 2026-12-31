// The sign rests in a wooden foot. Follow its backing all the way to the
// lower edge, where a vertical print would disappear into the tilted board.
export function priceStand({ box, print }, x, y, d) {
  const roll = .22, c = Math.cos(roll), s = Math.sin(roll)
  const h = y + .092
  box(x, y + .008, d, .088, .016, .286, 0x986039)
  box(x, h, d, .012, .17, .27, 0x80522e, 0, 0, roll)
  const line = v => [-.128, .128].map(u => [x + .007 * c - v * s, h + .007 * s + v * c, d + u])
  print.skin('prices', [line(.08), line(-.08)], () => 1.36)
}

// Reuse the case glass. The thick foot, two narrow window reflections
// and the enamel lid keep the silhouette visible against a pale fridge.
export function sweetJars({ sheet, print, glass, produce }, x, y, front) {
  const sweets = [
    [0xd9402f, 0xf0b52e, 5], [0xf6efe0, 0xe58fa5, 6], [0x7a4a2a, 0xc9954f, 4],
  ]
  for (const [i, [dark, light, layers]] of sweets.entries()) {
    const d = front + .24 + .26 * i
    const point = (h, r, a) => [x + r * Math.cos(a), y + h, d + r * Math.sin(a)]
    const ring = (h, r) => Array.from({ length: 21 }, (_, j) => point(h, r, Math.PI * j / 10))
    const wall = [[.236, .068], [.226, .068], [.21, .084], [.198, .09], [.026, .09], [.012, .086]]
    sheet(glass, wall.map(([h, r]) => ring(h, r)), { closed: true })
    print.sheet([ring(.018, .086), ring(.014, .09), ring(.004, .089), ring(0, .08), ring(0, 0)],
      0x9ab9b9, j => [1.1, 1.6, .6, .9, .74][j])
    for (const a of [-.93, .63]) {
      const streak = (h, r, half) => [point(h, r, a - half), point(h, r, a + half)]
      print.sheet([streak(.218, .078, .009), streak(.197, .091, .036),
        streak(.074, .091, .016), streak(.025, .091, 0)], 0xeffffe, j => j === 2 ? 1 : 1.4, false)
    }

    // Nest alternate rows in the spaces between the drops below.
    for (let k = 0; k < layers; k++) {
      const height = .032 + k * .029
      for (let j = 0; j < 10; j++) {
        const a = k * Math.PI / 8 + j * Math.PI / 4
        const r = j < 8 ? .061 : .021, turn = j < 8 ? a : (j - 8) * Math.PI + k * 1.2
        const p = point(height + .002 * Math.cos(j + k * 2), r, turn)
        produce(...p, .022, .016, .021, (j + k) % 3 ? dark : light, .22 * Math.sin(a), .25 * Math.cos(a))
      }
    }

    print.sheet([ring(.24, .077), ring(.237, .078), ring(.23, .075), ring(.229, .068)],
      0xe7dec1, j => j === 1 ? 1.45 : .73)
    print.sheet([ring(.28, 0), ring(.279, .014), ring(.27, .019), ring(.261, .012),
      ring(.257, .054), ring(.251, .076), ring(.246, .082), ring(.239, .082), ring(.237, .076)],
      0xb13629, j => [1.3, 1.34, .93, .64, 1.06, .91, 1.2, .62, .44][j])
  }
}

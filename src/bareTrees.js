// Leafless birches, darker deciduous trees and low shrub thickets for the
// second and third rows of the tree atlas. Keep the root at the same spot
// as the summer trunk. A separate seed avoids changing the forest layout.
export function* bareTrees(g) {
  let seed = 5891
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const between = (a, b) => a + random() * (b - a)
  for (let cell = 0; cell < 8; cell++) {
    const scrub = cell >= 4
    const birch = cell < 2
    const wood = scrub ? '#534338' : birch ? '#9f9b92' : '#51483d'
    const lines = []
    const stroke = (a, b, r, c) => lines.push([a, b, r, c])
    // Branch joints follow the trunk, with a straighter leader and more
    // pendulous secondary shoots in the crowns of the two birches.
    function branch(p, heading, length, r, depth) {
      const n = depth > 1 ? 6 : 4
      let angle = heading
      const bend = between(-0.41, 0.41) + (birch && depth < 3 ? 0.97 * Math.sign(angle) : -0.37 * angle)
      let dir = random() < 0.5 ? -1 : 1
      const step = length / n
      const ink = r > 2.52 ? wood : random() < 0.41 ? '#39312c' : '#483f38'
      for (let i = 1; i <= n; i++) {
        angle += bend / n + between(-0.151, 0.151)
        const q = [p[0] + Math.sin(angle) * step, p[1] - Math.cos(angle) * step]
        const thickness = Math.max(scrub ? 0.456 : 0.416, r * (1 - (0.74 * i) / n))
        stroke(p, q, thickness, ink)
        if (thickness > 1.91 && Math.abs(angle) > 0.58 && random() > 0.42) {
          const d = 0.32 * thickness
          stroke([p[0], p[1] - d], [q[0], q[1] - d], thickness * 0.253, '#a9abab')
        }
        if (i >= 2 && depth > 0 && (i === n || random() > (depth > 2 ? 0.38 : 0.54))) {
          const end = i === n
          const turn = end ? between(-0.226, 0.226) : dir * between(0.32, 0.87)
          branch(
            q,
            angle + turn,
            length * (end ? between(0.45, 0.67) : between(0.31, 0.63)),
            thickness * (end ? 1.11 : 0.57),
            depth - 1,
          )
          dir = -dir
        }
        p = q
      }
    }
    if (scrub) {
      const stems = 8 + (cell % 4)
      for (let i = 0; i < stems; i++) {
        const x = between(-78, 78)
        branch([x, 0], x * 0.007 + between(-0.49, 0.49), between(84, 208), between(1.61, 3.75), 3)
        yield
      }
    } else {
      let p = [0, 0],
        turn = between(-0.12, 0.12)
      const lean = between(-0.084, 0.084)
      const fork = cell % 2 === 0 ? 6 : 4
      for (let i = 0; i < 18; i++) {
        turn = turn * 0.65 + between(-0.106, 0.106)
        const q = [p[0] + (turn + lean) * 23, p[1] - 23]
        const r = (birch ? 9 : 10.6) * (1 - (0.91 * i) / 18) ** 0.89
        stroke(p, q, r, wood)
        stroke([p[0] + r * 0.331, p[1]], [q[0] + r * 0.321, q[1]], r * 0.22, birch ? '#ccc8bf' : '#6d6256')
        for (let j = 0; j < 30; j++) {
          const u = between(-0.41, 0.36) * r,
            t = random(),
            f = Math.min(1, t + between(0.01, 0.42))
          const at = (k) => [p[0] * (1 - k) + q[0] * k + u, p[1] - 23 * k]
          stroke(
            at(t),
            at(f),
            between(0.29, 0.82),
            j % 3 ? (birch ? '#756c60' : '#3c3129') : birch ? '#dfded6' : '#736759',
          )
        }
        if (birch && i < 13) {
          for (let j = 0; j < 8; j++) {
            const x = between(-r * 0.47, r * 0.28),
              y = between(1, 22)
            stroke(
              [p[0] + x, p[1] - y],
              [p[0] + x + between(0.52, r * 0.34), p[1] - y + between(-0.78, 0.45)],
              between(0.54, 1.71),
              '#3e3a38',
            )
          }
        }
        if (i >= fork) {
          for (let j = 0; j < (random() > 0.39 ? 2 : 1); j++) {
            const t = (i + random()) / 18
            const angle = (i % 2 === j ? 1 : -1) * (between(0.41, 1.38) * (1 - 0.54 * t))
            const span = between(78, 158) * (0.96 - 0.58 * t * t)
            branch(q, angle + lean, span, Math.max(r * 0.65, 2), 4)
          }
        }
        p = q
        yield
      }
      branch(p, turn, 51, 2, 3)
      if (cell === 1 || cell === 3) branch([0, 0], cell === 1 ? -0.173 : 0.347, 268, 6.4, 5)
    }
    let width = 0,
      height = 0
    for (const [, p] of lines) {
      width = Math.max(width, Math.abs(p[0]))
      height = Math.max(height, -p[1])
    }
    g.save()
    g.translate(512 * (cell % 4) + 256, scrub ? 1534 : 1022)
    g.beginPath()
    g.rect(-253, -507, 506, 508)
    g.clip()
    g.scale(Math.min(246 / width, scrub ? 1.79 : 1.34), 500 / height)
    g.lineCap = 'round'
    let drawn = 0
    for (const [[x, y], [u, v], r, c] of lines) {
      if (++drawn % 128 === 0) yield
      g.lineWidth = r
      g.strokeStyle = c
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(u, v)
      g.stroke()
    }
    g.restore()
    yield
  }
}

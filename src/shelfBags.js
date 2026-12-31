import { Color } from 'three'

const brass = 0xc69d55, bright = 0xf9df95

// A flat leather strap runs up to the rail and over its hook. The short
// handles use the same cross-section, wrapped around a wider arch.
function handle(w, t, h, v, half, color, hook) {
  const radius = hook ? .013 : half * .82
  const centre = hook ?? { t, y: h + .028 }
  const path = [[t - half, h]]
  for (let i = 0; i <= 8; i++) {
    const angle = Math.PI * i / 8
    path.push([centre.t - Math.cos(angle) * radius, centre.y + Math.sin(angle) * radius])
  }
  path.push([t + half, h])
  const rows = path.map(([x, y], i) => {
    const [a, b] = path[i - 1] ?? path[i], [c, d] = path[i + 1] ?? path[i]
    const scale = .006 / Math.hypot(c - a, d - b)
    const edge = (s, z) => [x + s * (b - d) * scale, y + s * (c - a) * scale, v + z]
    return [edge(-1, .003), edge(1, .003), edge(1, -.003), edge(-1, -.003), edge(-1, .003)]
  })
  w.cloth(w.plain, rows, color, (_, j) => j === 1 ? 1.35 : .82)
}

// Across the face, round a gusset and back along the other side.
const face = [[-1, 0], [-.96, .67], [-.84, .9], [-.54, .98], [0, 1], [.54, .98], [.84, .9], [.96, .67], [1, 0]]
const round = [...face, ...face.slice(0, -1).reverse().map(([u, z]) => [u, -z])]

export function purse(w, t, y, v, wide, tall, color, hook) {
  const shadow = new Color(color).multiplyScalar(.64)
  const skin = new Color(color).multiplyScalar(1.15)
  const saddle = tall >= wide
  const body = (h, width, depth) => round.map(([u, z]) =>
    [t + wide * width * u, y + tall * h, v + depth * z])
  w.cloth(w.plain, [
    body(.47, .39, 0), body(.45, .42, .025), body(.33, .45, .039),
    body(-.14, .5, .047), body(-.36, .49, .046), body(-.49, saddle ? .37 : .45, .041),
    body(-.54, saddle ? .29 : .41, .034), body(-.54, .27, 0),
  ], color, (i, j) => j % 8 === 0 ? .52 : i >= 5 ? .78 : j < 8 ? 1.14 : .84)

  // The flap rolls over the mouth, with a raised welt along its lower edge.
  const tip = saddle ? -.17 : -.055, curve = saddle ? .185 : .074
  const flap = (h, width, depth, lift = 0) => face.map(([u]) =>
    [t + u * width * wide, y + tall * (h + lift * u * u), v + depth * (1 - .17 * u ** 4)])
  w.cloth(w.plain, [
    flap(.463, .39, -.013), flap(.48, .39, .012), flap(.446, .42, .039),
    flap(.26, .445, .048), flap(tip + .03, .43, .052, curve),
    flap(tip, .425, .053, curve), flap(tip - .015, .42, .046, curve),
  ], skin, i => [1, 1.3, 1, 1, .76, 1.23, .42][i])

  const clasp = y + tall * tip
  w.box(t, clasp, v + .054, .024, .043, .005, shadow)
  w.box(t, clasp - .003, v + .058, .031, .021, .004, brass)
  w.box(t, clasp - .003, v + .061, .021, .01, .003, 0x503729)
  w.box(t, clasp - .003, v + .064, .015, .006, .004, bright)
  const half = wide * (hook ? .35 : .265), rim = y + tall * .47
  handle(w, t, rim, v, half, shadow, hook)
  for (const sign of [-1, 1]) {
    w.box(t + sign * half, rim + .006, v, .019, .012, .012, brass)
    w.box(t + sign * half, rim + .007, v + .007, .011, .005, .003, shadow)
  }
}

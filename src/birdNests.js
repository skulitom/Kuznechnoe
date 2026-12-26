import { hash } from './fallenSticks.js'

const { abs, atan2, cos, exp, hypot, max, min, sin } = Math
const wrap = a => atan2(sin(a), cos(a))

// A fork on a real trunk, with a few fallen sticks visible on the ground
// in front of it. Avoid searching a whole forest for a perfect site.
export function nestSite(s, { woods, stems }, place, stand, clear) {
  const trees = []
  woods.each(s.x, s.z, 27, (x, z, h, y, i) => {
    const d = hypot(x - s.x, z - s.z)
    if (h < 6 || d < 8 || d > 27) return
    const facing = (sin(s.yaw) * (s.x - x) + cos(s.yaw) * (s.z - z)) / d
    trees.push({ x, y, z, i, score: abs(d - 11) - 9 * facing })
  })
  for (const p of trees.sort((a, b) => a.score - b.score).slice(0, 8)) {
    if (!clear(s.x, s.z, p.x, p.z)) continue
    const seed = hash(p.x, p.z, 285), h = 2.35 + .85 * seed, trunk = stems(p.i)(h)
    const yaw = atan2(s.x - trunk.x, s.z - trunk.z), y = p.y + h
    const x = trunk.x + sin(yaw) * (trunk.r + .43), z = trunk.z + cos(yaw) * (trunk.r + .43)
    const sticks = []
    for (const a of [-.86, .72, -.31, 1.18, -1.35, .4, 1.53, -1.7]) {
      const angle = yaw + a, d = 3.6 + 2 * hash(p.x, a, 286), u = x + d * sin(angle), v = z + d * cos(angle)
      if (hypot(s.x - u, s.z - v) < 4 || !place(u, v, 'magpie') || !clear(x, z, u, v) || woods.between({ x, z }, { x: u, z: v })) continue
      sticks.push({ x: u, y: stand(u, v), z: v, angle })
      if (sticks.length === 4) break
    }
    if (sticks.length >= 2) return { x, y, z, yaw, seed, trunk, sticks, built: 0 }
  }
}

// The same branch goes from the ground, across the bill, to the rim.
export function building(b, nest, dt, depart) {
  const ground = b.to?.angle != null, t = b.age, twig = nest.sticks[nest.built]
  b.mode = ground ? 'gather' : 'weave'
  const aim = ground ? b.to.angle : nest.yaw + Math.PI
  b.yaw = wrap(b.yaw + wrap(aim - b.yaw) * (1 - exp(-9 * dt)))
  const down = max(0, 1 - abs(t - .94) / .39)
  b.lean = -.77 * down
  b.bow = .27 * down
  if (t >= .93 && !b.placed) {
    if (ground) nest.carrier = b
    else if (nest.carrier) {
      nest.built++
      nest.carrier = null
    }
    b.placed = true
  }
  if (t < (ground ? 1.68 : 2.26) || !twig) return
  const at = ground ? nest : twig, a = ground ? nest.yaw : twig.angle + Math.PI
  const reach = ground ? .19 : .22
  b.placed = false
  depart(b, { x: at.x + reach * sin(a), z: at.z + reach * cos(a), y: at.y + (ground ? .03 * nest.built : 0), angle: ground ? null : twig.angle }, .74, .65)
}

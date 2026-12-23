import { addCrown } from './treePlacement.js'

// A young rowan bent over the verge and heavy with fruit. `site` is the frame at its foot.
export function rowan(site, h, rand, { V, rod, plants, berries }) {
  const { local } = site, bark = 0x776d60, fork = local(-.12 * h, .4 * h, .03 * h)
  rod(local(.02 * h, -.15, 0), local(-.03 * h, .2 * h, .01 * h), .021 * h, bark)
  rod(local(-.03 * h, .2 * h, .01 * h), fork, .016 * h, bark)
  for (let j = 0; j < 7; j++) {
    const a = j * 2.4 + .5 * rand(), reach = h * (.2 + .13 * rand())
    const tip = local(-.12 * h + Math.cos(a) * reach, h * (.55 + .28 * rand()), Math.sin(a) * reach)
    const root = fork.clone().lerp(local(-.15 * h, .72 * h, 0), rand() * .7)
    rod(root, tip, .0065 * h, bark)
    const crown = h * (.36 + .1 * rand())
    addCrown(plants, tip.x, tip.y - crown * .34, tip.z, crown, 5 + j % 2, .3 + .3 * rand(), .3 + .5 * rand(), rand(), .34)
    // Flat bunches of berries hang at the outside of the crown.
    for (let k = 0; k < 6; k++) {
      const t = a + 1.5 * (rand() - .5), far = reach + crown * (.12 + .26 * rand())
      const c = local(-.12 * h + Math.cos(t) * far, h * (.44 + .42 * rand()), Math.sin(t) * far)
      const r = .055 + .04 * rand(), tint = [0xc2321c, 0xb02517, 0xd1482a][k % 3]
      const rim = [0, 1, 2, 3, 4].map((n) => V(c.x + r * Math.cos(n * 1.2566), c.y, c.z + r * Math.sin(n * 1.2566)))
      for (const y of [-.8 * r, .55 * r]) for (let n = 0; n < 5; n++) {
        const p = V(c.x, c.y + y, c.z), q = [rim[n], rim[(n + 1) % 5]]
        berries.face(y < 0 ? [p, ...q] : [p, q[1], q[0]], tint, null, [0, 1, 2])
      }
    }
  }
}

import { hash } from './fallenSticks.js'

// A bath towel or a wider throw over the iron rail. The cloth lies flat on
// the rail, opening into deeper folds as it hangs down either side.
const towels = [
  [0xb56152, 0xf3deb6], [0x4b797c, 0xf4e8ce], [0xe3d7be, 0xa74b3e],
  [0x4a6280, 0xb4c6c2], [0xd3ac69, 0x763e36], [0xd8dcd9, 0x42688a],
]
function airing({ solid, local, u, slab, depth, span }, roll) {
  const [cloth, stripe] = towels[Math.floor(roll(1) * towels.length)]
  const width = .58 + .62 * roll(2), centre = u + (roll(3) - .5) * (span - width - .32)
  const drop = .44 + .32 * roll(4), tilt = .14 * (roll(5) - .5), phase = 6.28 * roll(6)
  const steps = Math.round(width * 9)
  const edge = i => {
    const across = i / steps - .5, x = centre + width * across
    const fold = Math.sin(i * 2.1 + phase) + .45 * Math.sin(i * 1.25)
    const point = (h, d) => local(x, slab + h, depth + d)
    const length = drop + tilt * across + .012 * fold
    const front = t => point(.993 - t * length, .04 + t * (.046 + .03 * fold))
    return [
      point(.59 + tilt * across, -.071 - .02 * fold),
      point(.993, -.04), point(1.015, -.034), point(1.015, .034),
      front(0), front(.72), front(.81), front(.86), front(.9), front(1),
    ]
  }
  const weave = [cloth, cloth, cloth, cloth, cloth, stripe, cloth, stripe, cloth]
  let left = edge(0)
  for (let i = 1; i <= steps; i++) {
    const right = edge(i)
    for (let j = 0; j < weave.length; j++)
      solid.face([left[j + 1], right[j + 1], right[j], left[j]], weave[j])
    left = right
  }
}

// A pair of old cross-country skis leaning against the strip of wall
// beside the window. Their tips curl back out towards the street.
function skis({ solid, local, box, u, slab, span }, roll) {
  const paint = roll(1) < .5 ? 0x9e382b : 0x365774
  for (const i of [-1, 1]) {
    const x = u + span / 2 - .16 + i * .052
    const depth = h => .014 + (1.84 - h) * (.2 + i * .026)
    const section = (h, width, curl = 0) => {
      const d = depth(h) + curl
      return [local(x - width, slab + h, d), local(x + width, slab + h, d),
        local(x + width, slab + h, d - .014), local(x - width, slab + h, d - .014)]
    }
    let bottom = section(.0735, .032)
    for (const [h, w, colour, curl] of [
      [1.59, .029, paint], [1.64, .029, 0xf6dcad], [1.68, .03, paint],
      [1.7, .03, 0xf6dcad], [1.84, .035, paint], [1.94, .029, paint, .053], [1.97, .006, paint, .12],
    ]) {
      const top = section(h, w, curl)
      for (let j = 0; j < 4; j++) {
        const next = (j + 1) % 4
        solid.face([bottom[j], bottom[next], top[next], top[j]], j === 0 ? colour : j === 2 ? 0x473e34 : 0xb88450)
      }
      bottom = top
    }
    solid.face(bottom, paint)
    for (const h of [.78, 1.04]) box(x, slab + h, depth(h) + .018, .068, .068, .056, 0x393838)
  }
}

export function balconyDetails(balcony) {
  const { local, u, slab, depth, span } = balcony
  // Keep the builder's random sequence for windows and doors untouched.
  const { x, z } = local(u, slab, depth)
  const roll = k => hash(Math.round(x), Math.round(z), Math.round(slab / 3) + 10 * k)
  const choice = roll(0)
  if (choice < .17) airing(balcony, roll)
  else if (choice < .27 && span > 2.78) skis(balcony, roll)
}

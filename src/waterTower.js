import * as T from 'three'
import { lotMeadow, lotTrees, tower } from './waterTowerPlan.js'
import { trodden } from './pionerskayaPlan.js'
import { dandelion } from './treePlacement.js'

const sides = 24
// Red brick on concrete piers, with a wider tank and small windows under its rim.
// The roof is gone, so the sky shows through them.
export function waterTower({ V, solid, brick, boulder, plants, petals, roadLookup, H }) {
  const { x, z, facing, foot, pier, shaft, tank, shaftRadius, tankRadius } = tower
  const front = Math.atan2(facing[1], facing[0])
  const at = (r, a, y) => V(x + r * Math.cos(a), y, z + r * Math.sin(a))
  const angle = (i) => front + (i + .5) * 2 * Math.PI / sides
  // The shared brick is dark red. Here the sun has bleached it to a dusty orange.
  const bleached = [1, .93, 1.06, .89, .97].map((k) => new T.Color(.93 * k, 1.82 * k, 2.5 * k)), sooty = new T.Color(.5, .8, 1)
  const red = (i, y) => bleached[Math.abs(Math.floor(3 * Math.sin(i * 2.3 + y)) + i) % 5]
  // One course of wall between two heights, or part of one side of it.
  const wall = (r, i, low, high, from = 0, to = 1, inside = false) => {
    const a = angle(i) + (angle(i + 1) - angle(i)) * from, b = angle(i) + (angle(i + 1) - angle(i)) * to
    const u = r * 2 * Math.PI / sides / 4.16
    const uv = [(i + from) * u, low / 3.08, (i + to) * u, low / 3.08, (i + to) * u, high / 3.08, (i + from) * u, high / 3.08]
    brick.face([at(r, a, low), at(r, b, low), at(r, b, high), at(r, a, high)], inside ? sooty : red(i, low), uv)
  }
  const ring = (r, low, high, colour, under = 0) => {
    for (let i = 0; i < sides; i++) {
      const a = angle(i), b = angle(i + 1)
      solid.face([at(r, a, low), at(r, b, low), at(r, b, high), at(r, a, high)], colour)
      solid.face([at(r, a, high), at(r, b, high), at(under, b, high), at(under, a, high)], colour)
      solid.face([at(under, a, low), at(under, b, low), at(r, b, low), at(r, a, low)], colour)
    }
  }

  // Board-marked piers around a dark core. Each board leaves its own grey stripe.
  const base = foot - .9
  for (let i = 0; i < sides; i++) {
    const a = angle(i), b = angle(i + 1)
    solid.face([at(1.75, a, base), at(1.75, b, base), at(1.75, b, pier), at(1.75, a, pier)], 0x2b2926)
  }
  for (let k = 0; k < 4; k++) {
    const a = front + k * Math.PI / 2 - .16, c = Math.cos(a), s = Math.sin(a)
    const p = (u, d, y) => V(x + c * d - s * u, y, z + s * d + c * u)
    for (let y = base, j = 0; y < pier; y += .29, j++) {
      const high = Math.min(pier, y + .29), tint = [0x9c968a, 0x918b7f, 0xa39d91, 0x89847a][(j * 7 + k) % 4], d = 2.5 + .012 * (j % 2)
      solid.face([p(-1.3, d, y), p(1.3, d, y), p(1.3, d, high), p(-1.3, d, high)], tint)
      for (const u of [-1.3, 1.3]) solid.face([p(u, 1.1, y), p(u, d, y), p(u, d, high), p(u, 1.1, high)], 0x7b766c)
    }
  }
  ring(2.74, pier, pier + .36, 0x908a7e)

  // The shaft, with a slit for the stair on two sides.
  for (let i = 0; i < sides; i++) for (let y = pier + .36; y < shaft - .01; y += 2.2) {
    const high = Math.min(shaft, y + 2.2)
    if ((i === 5 || i === 17) && y > pier + 2 && y < pier + 7) {
      wall(shaftRadius, i, y, y + .7)
      wall(shaftRadius, i, y + 1.6, high)
      wall(shaftRadius, i, y + .7, y + 1.6, 0, .22)
      wall(shaftRadius, i, y + .7, y + 1.6, .78, 1)
    } else wall(shaftRadius, i, y, high)
  }
  for (let i = 0; i < sides; i++)
    solid.face([at(2.3, angle(i), pier), at(2.3, angle(i + 1), pier), at(2.3, angle(i + 1), shaft), at(2.3, angle(i), shaft)], 0x24211f)
  ring(2.78, shaft - .34, shaft - .16, 0xa78c7f, 2.4)
  ring(3.16, shaft - .02, shaft + .26, 0xa39d92, 2.2)

  // The tank. Eight small windows, two sides apart, go right through its thin wall.
  const low = shaft + .26, sill = tank - 1.35, head = tank - .62
  for (let i = 0; i < sides; i++) {
    for (const y of [low, low + 2.4]) wall(tankRadius, i, y, y < low + 1 ? low + 2.4 : sill)
    wall(tankRadius, i, head, tank)
    if (i % 3 === 1) {
      wall(tankRadius, i, sill, head, 0, .18)
      wall(tankRadius, i, sill, head, .82, 1)
      for (const t of [.18, .82]) {
        const a = angle(i) + t * 2 * Math.PI / sides
        solid.face([at(tankRadius, a, sill), at(2.74, a, sill), at(2.74, a, head), at(tankRadius, a, head)], 0x7f6358)
      }
    } else wall(tankRadius, i, sill, head)
    // Inside, below the sill nobody can see.
    const inner = [[sill - .5, sill], [head, tank]]
    for (const [a, b] of inner) wall(2.74, i, a, b, 0, 1, true)
    if (i % 3 !== 1) wall(2.74, i, sill, head, 0, 1, true)
    else {
      wall(2.74, i, sill, head, 0, .18, true)
      wall(2.74, i, sill, head, .82, 1, true)
    }
    solid.face([at(0, 0, sill - .5), at(2.76, angle(i), sill - .5), at(2.76, angle(i + 1), sill - .5)], 0x4b423b, null, [0, 1, 2])
    // What is left of the metal rim.
    const lift = .03 * Math.sin(i * 1.9), bent = i % 7 === 3 ? .1 : 0
    solid.face([at(3.07, angle(i), tank - .16 + lift), at(3.07 + bent, angle(i + 1), tank - .16 + lift), at(3.07 + bent, angle(i + 1), tank + .09), at(3.07, angle(i), tank + .09)], 0x6a4a3b)
    solid.face([at(3.07, angle(i), tank + .09), at(3.07 + bent, angle(i + 1), tank + .09), at(2.7, angle(i + 1), tank + .04), at(2.7, angle(i), tank + .04)], 0x75574a)
  }

  // Fallen brick and rock in the grass at the foot.
  for (const [u, d, w, h, turn, tint] of [[-1.9, 4.4, .5, .3, .4, 0xa88274], [-2.5, 5.6, .34, .24, 1.8, 0x9f7667], [1.8, 5, .42, .26, 2.5, 0xb08c7d], [2.9, 4.1, .9, .62, .8, 0x98948d], [-3.6, 6.4, .7, .46, 2.1, 0x9b9790]])
    boulder(x + facing[0] * d - facing[1] * u, z + facing[1] * d + facing[0] * u, w, h, turn, tint)
  // Poplars and pines on the way up, and young birches along the ledge.
  plants.trees.push(...lotTrees)
  for (const [a, b, h, kind] of [[1081.6, -449.4, 5.2, 0], [1079.2, -446.4, 6.1, 0], [1083.6, -447.8, 4.6, 0], [1097.8, -441.6, 5.4, 0], [1100.6, -439.2, 6.4, 2]])
    plants.trees.push([a, b, h, kind])
  for (const [a, b, h] of [[1085.4, -447.2, 1.5], [1082.4, -445.4, 1.8], [1096.2, -443.4, 1.9], [1094.4, -445.2, 1.3]])
    plants.shrubs.push(a, H(a, b) - .1, b, h, 5, .3, .55, .4)
  // Long grass full of dandelions, from the lot up to the foot of the rock.
  let seed = 1365566201
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < 6800; i++) {
    const a = 1028 + 64 * rand(), b = -448 + 50 * rand()
    if (!lotMeadow(a, b, 6 * rand() * rand()) || roadLookup.blocked(a, b, null, .16) || trodden(a, b)) continue
    const y = H(a, b), patch = Math.sin(a * .43 + b * .2) + Math.cos(b * .37 - a * .11)
    plants.meadow.push(a, y + .012, b, Math.max(.12, Math.min(.41, .2 + .13 * rand() + .05 * patch)))
    if (patch > .3 && i % 5 === 0) dandelion(petals, a, y, b, i, .8 + .4 * rand())
  }
}

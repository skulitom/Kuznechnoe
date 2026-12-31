import { mownLawn } from './gagarinaPlan.js'
import { streetLawn, trodden } from './pionerskayaPlan.js'
import { onLakePlots } from './zaozyornayaPlan.js'
import { onShkolnayaFloor, onShkolnayaPlots } from './shkolnayaPlan.js'
import { onAlmazFloor, onAlmazPlots } from './almazPlan.js'
import { onBackyard } from './backyardPlan.js'
import { onGardenFloor, onGardenStreets } from './gardenStreetsPlan.js'
import { onMiddleFloor, onMiddlePlots } from './tsentralnayaHomesPlan.js'
import { onLadozhskaya } from './ladozhskayaPlan.js'
import { streetLawn as youthLawn, trodden as youthTrodden } from './molodyozhnayaPlan.js'
import { trodden as jubileeTrodden } from './yubileynayaPlan.js'
import * as T from 'three'
import { atlasRows, plantAtlas, tile } from './plantAtlas.js'
import { heatherHeight } from './heath.js'
import { breezeGLSL, detailGLSL } from './treeDetail.js'
import { trackMargin } from './forestPlan.js'
import { switchClearing } from './rockShip.js'
import { centreMeadow } from './centrePlan.js'
import { nearSlab } from './beachStone.js'
import { gardenMargin } from './pondGardens.js'
import { cornerView } from './crossroads.js'

const { cos, sin, floor, PI } = Math
export const kinds = [
  'clover', 'grass', 'cream', 'mugwort', 'fern', 'brush', 'pine', 'heath', 'lichen', 'bracken', 'horsetail', 'lily', 'sorrel', 'fir',
  'cowwheat', 'reed', 'bramble', 'maylily', 'oakfern', 'hairgrass', 'rowan', 'juniper', 'sward',
  'strawberry', 'seal', 'meadowsweet', 'polypody', 'orpine', 'hawkmat',
  'whiteclover', 'silverweed', 'tallhawkweed', 'dock',
  'bogbean', 'cinquefoil', 'calla', 'loosestrife', 'lobelia', 'waterhorsetail', 'umbel',
]
// Those that still stand in winter.
const woodyKinds = new Set(['pine', 'brush', 'fir', 'rowan', 'juniper'])
const up = new T.Vector3(0, 1, 0)
const radial = (a, r, y) => new T.Vector3(cos(a) * r, y, sin(a) * r)

const flowering = new Set([tile.pink, tile.white, tile.cream, tile.heather])

// In metres relative to the plant's scale. Nothing turns to face the eye.
export function plantShape(kind) {
  const positions = [],
    surface = [],
    indices = [],
    blooms = []
  const root = new T.Vector3(0, -0.052, 0)
  function vertex(p, u, v, id) {
    positions.push(...p)
    surface.push(u, v, id)
  }
  // Sweep a strip along the axis, bending leaves down at the tip. Low leaves do with two `parts`.
  function spray(a, b, width, id, roll = 0, arch = 0, parts = 3) {
    const axis = b.clone().sub(a).normalize()
    const across = axis.clone().cross(up)
    if (across.lengthSq() < 0.0001) across.set(1, 0, 0)
    across.normalize().applyAxisAngle(axis, roll)
    if (flowering.has(id)) blooms.push({ a, b, across, width, id })
    const segments = arch ? parts : 1
    for (let i = 0; i <= segments; i++) {
      const t = i / segments
      const centre = a.clone().lerp(b, t)
      centre.y += arch * 4 * t * (1 - t)
      const n = positions.length / 3
      for (const s of [-1, 1]) vertex(centre.clone().addScaledVector(across, (s * width) / 2), (s + 1) / 2, t, id)
      if (i) indices.push(n - 2, n - 1, n, n, n - 1, n + 1)
    }
  }
  // The same with only a piece of the picture, given by its corners from the bottom left.
  function piece(a, b, width, id, [left, low, right, high], roll = 0, arch = 0) {
    const n = positions.length / 3
    spray(a, b, width, id, roll, arch, 2)
    for (let i = 3 * n; i < surface.length; i += 3) {
      surface[i] = left + (right - left) * surface[i]
      surface[i + 1] = low + (high - low) * surface[i + 1]
    }
  }
  // Tapered stems share the same draw as the leaves.
  function stem(a, b, width, taper, id) {
    const axis = b.clone().sub(a).normalize()
    const across = new T.Vector3(1, 0, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(up, axis))
    const n = positions.length / 3
    const sides = width > 0.009 ? 6 : 3
    for (let i = 0; i < sides; i++) {
      const d = across.clone().applyAxisAngle(axis, (i * 2 * PI) / sides)
      vertex(a.clone().addScaledVector(d, width), d.x, 0, id)
      vertex(b.clone().addScaledVector(d, taper), d.x, 1, id)
      const j = n + i * 2,
        k = n + ((i + 1) % sides) * 2
      indices.push(j, j + 1, k, k, j + 1, k + 1)
    }
  }
  // A single thin triangle for whatever is as fine as a bristle.
  function needle(a, b, width, id) {
    const n = positions.length / 3, side = b.clone().sub(a).cross(up).setLength(width)
    for (const p of [a.clone().add(side), a.clone().sub(side), b]) vertex(p, .5, .5, id)
    indices.push(n, n + 1, n + 2)
  }
  if (kind === 'clover') {
    // Cupped carpet visible from above and short, raised flowering stems.
    for (let i = 0; i < 4; i++) {
      const a = 2.4 * i
      spray(radial(a, -0.32, -0.06), radial(a, 0.69, -0.061), 0.93, tile.mat, 0.082 * cos(i), 0.15 + i * 0.024)
      const bloom = i === 1 ? tile.white : i === 2 ? tile.leaves : tile.pink
      spray(radial(a, 0.13, -0.06), radial(a, 0.39, 0.49 + 0.146 * cos(i * 4)), 0.65, bloom, 0.21 * i)
      spray(radial(a, 0.31, -0.09), radial(a, 0.53, 0.36 + 0.11 * sin(i)), 0.64, tile.grass, 0.28 * cos(i))
    }
  } else if (kind === 'mugwort') {
    const head = radial(1, 0.054, 0.87)
    stem(root, head, 0.008, 0.002, -2)
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4,
        t = i / 14
      const p = root.clone().lerp(head, 0.12 + 0.83 * t)
      const r = (0.31 + 0.04 * sin(i)) * (1 - t * 0.78)
      spray(p, p.clone().add(radial(a, r, 0.23 * t + 0.012)), 0.99 * r, tile.divided, 0.47 * sin(i * 4), 0.055)
    }
    for (let i = 0; i < 4; i++)
      // Leaves from the foot, gone in winter.
      spray(root, radial(1.6 * i, 0.23, 0.58 + 0.15 * sin(i * 4)), 0.4, tile.herb + .25, 0.81 * i)
    spray(head.clone().multiplyScalar(0.73), radial(1, 0.065, 1.05), 0.22, tile.herb, 0.87)
  } else if (kind === 'heath') {
    // Loose shoots from one foot. Those in the middle stand, the others lean out between them.
    for (let i = 0; i < 8; i++) {
      const a = 2.4 * i, r = i < 3 ? .12 : .34 + .075 * i
      spray(radial(a, r * .3, -.1), radial(a, r, i < 3 ? 1.03 - .05 * i : .92 - .045 * i), i < 3 ? 1.05 : .86, tile.heather, .5 * cos(3 * i))
    }
  } else if (kind === 'lichen') {
    // Three round cushions of different sizes, each with the whole picture laid over it.
    for (const [a, out, r, high, sides] of [[0, .32, .6, .34, 6], [2.4, .5, .46, .27, 5], [4.4, .52, .36, .21, 5]]) {
      const middle = radial(a, out, 0), n = positions.length / 3
      for (const [part, y] of [[.6, .92 * high], [1, -.06]]) for (let i = 0; i < sides; i++) {
        const t = 2 * PI * i / sides + part
        vertex(middle.clone().add(radial(t, part * r, y)), .5 + .47 * part * cos(t), .5 + .47 * part * sin(t), tile.lichen)
      }
      for (let i = 0; i < sides; i++) {
        const at = n + i, next = n + (i + 1) % sides
        if (i > 1) indices.push(n, at, at - 1)
        indices.push(at, next, at + sides, next, next + sides, at + sides)
      }
    }
  } else if (kind === 'fern') {
    for (let i = 0; i < 9; i++) {
      const t = i / 8
      spray(root, radial(i * 2.4, 0.28 + 0.61 * t, 1 - 0.74 * t), 0.37, tile.fern + .2, 0.31 * cos(i), 0.11 + 0.27 * t)
    }
  } else if (kind === 'bracken') {
    // Each frond is held out flat on a bare stalk, broad at the base like a triangle.
    for (let i = 0; i < 2; i++) {
      const a = 2.6 * i, tall = .74 - .2 * i, knee = radial(a, .1, tall)
      stem(root, knee, .011, .007, -4)
      const at = t => radial(a, .1 + .86 * t, tall + .13 * sin(2.4 * t) - .2 * t * t)
      stem(knee, at(.9), .006, .002, -4)
      for (let j = 0; j < 6; j++) for (const way of [-1, 1]) {
        const t = .02 + .15 * j, p = at(t), long = .56 * (1 - t ** 1.25) + .05
        spray(p, p.clone().add(radial(a + way * (1.3 - .5 * t), long, -.09 * long / .5)), long * .52, tile.fern, .16 * way, .035)
      }
      spray(at(.86), at(1.12), .16, tile.fern, 0)
    }
  } else if (kind === 'horsetail') {
    for (let i = 0; i < 4; i++) {
      const a = 2.4 * i, p = radial(a, .08 + .13 * i, -.03), q = p.clone().add(radial(a, .06, 1.02 - .16 * i))
      for (const roll of [.4 * i, .4 * i + 1.57]) spray(p, q, .62, tile.horsetail, roll)
    }
  } else if (kind === 'lily') {
    for (let i = 0; i < 3; i++) {
      const a = 2.1 * i, p = radial(a, .36, -.04)
      for (const way of [-.8, .8]) spray(p, p.clone().add(radial(a + way, .42, .82 - .1 * i)), .52, tile.lily, .35 * way, .09, 2)
      if (i < 2) spray(p, p.clone().add(radial(a + 1.6, .1, .84)), .56, tile.bells, .7 * i)
    }
  } else if (kind === 'hawkmat') {
    // A mat that lies on the ground, and a smaller one across it.
    spray(radial(0, -.5, .02), radial(0, .5, .02), 1, tile.hawkmat, 0, .03, 2)
    spray(radial(2, -.36, .05), radial(2, .3, .06), .66, tile.hawkmat, .06)
  } else if (kind === 'sorrel') {
    // Small tufts, so that they follow the ground. The fraction marks the lighter green of its leaves.
    for (let i = 0; i < 4; i++) {
      const a = 2.4 * i
      spray(radial(a, -.52 + .1 * i, -.1), radial(a, .8 - .06 * i, -.02 + .16 * (i % 2)), 1.05, tile.mat + .25, .24 * cos(2 * i), .1 + .05 * i, 2)
    }
  } else if (kind === 'cowwheat') {
    // Three thin stems on each picture, leaning a little outwards.
    for (let i = 0; i < 4; i++) {
      const a = 2.4 * i, p = radial(a, .16 * i, -.06)
      spray(p, p.clone().add(radial(a + .6, .34, .98 - .07 * i)), 1.05, tile.cowwheat, .5 * sin(3 * i))
    }
  } else if (kind === 'reed') {
    // Small-reed: a loose tussock of leaves bowed over to every side, with a few tall stems.
    for (let i = 0; i < 2; i++) spray(radial(i, .02, -.06), radial(1.57 * i, .05, .95), 1.3, tile.blades, 1.57 * i)
    for (let i = 0; i < 4; i++) spray(radial(1.57 * i + .7, .06, -.06), radial(1.57 * i + .7, .5 + .1 * sin(2 * i), .68 + .12 * sin(3 * i)), 1.1, tile.blades, .5 * cos(2 * i), .05)
    for (let i = 0; i < 2; i++) spray(radial(2.6 * i, .05, -.05), radial(2.6 * i, .14 + .1 * i, 1.9 - .3 * i), .56, tile.plume, 1.3 * i)
  } else if (kind === 'bramble') {
    // Leaves of three on thin stalks, held out flat. They stand along runners over the ground.
    for (let i = 0; i < 8; i++) {
      const a = 2.4 * i, p = radial(a, .1 + .115 * i, .06), q = p.clone().add(radial(a + .7 * sin(3 * i), .36, .27 + .09 * cos(2 * i)))
      spray(p, q, .37, tile.bramble, .16 * sin(5 * i), .13, 2)
    }
  } else if (kind === 'strawberry') {
    // The same kind of leaf, smaller and lighter, on upright stalks. The fraction marks it.
    for (let i = 0; i < 7; i++) {
      const a = 2.4 * i, p = radial(a, .1 + .1 * i, .02), q = p.clone().add(radial(a + .9 * sin(2 * i), .27, .36 + .16 * cos(3 * i)))
      spray(p, q, .34, tile.bramble + .25, .2 * sin(5 * i))
    }
  } else if (kind === 'maylily') {
    // The fraction marks the small leaves of a carpet, which stay light though they lie low.
    for (let i = 0; i < 4; i++) {
      const a = 2.4 * i, out = i ? .56 : 0, y = .34 - .05 * i, p = radial(a, out, y)
      spray(p.clone().add(radial(a + 1.2, -.44, -.03)), p.clone().add(radial(a + 1.2, .44, .05)), .88, tile.maylily + .25, .14 * cos(3 * i), .06, 2)
    }
  } else if (kind === 'oakfern') {
    // Every frond is parted in three and lies level on a dark stalk as thin as a wire.
    for (let i = 0; i < 5; i++) {
      const a = 2.4 * i, foot = radial(a, .1 + .19 * i, -.05), top = foot.clone().add(radial(a, .12, .66 - .05 * i))
      stem(foot, top, .009, .006, -2)
      for (const way of [-1.15, 0, 1.15]) spray(top, top.clone().add(radial(a + way, way ? .45 : .58, -.07)), way ? .36 : .46, tile.fern + .4)
    }
  } else if (kind === 'sward') {
    // The soft low grass of light woods, without stems.
    for (let i = 0; i < 4; i++) spray(radial(1.7 * i, .06, -.08), radial(1.7 * i, .34 + .12 * sin(3 * i), .84 + .12 * cos(2 * i)), 1.4, tile.blades + .25, .6 * sin(2.3 * i))
  } else if (kind === 'hairgrass') {
    for (let i = 0; i < 3; i++) spray(radial(i, .03, -.05), radial(1.05 * i, .1, .98 - .06 * i), 1.1, tile.hairgrass, 1.05 * i)
  } else if (kind === 'rowan') {
    // A sapling: one or two thin stems with leaves of many leaflets.
    for (const [a, top, count] of [[.4, 1, 18], [3.3, .66, 9]]) {
      const head = radial(a, .13, top)
      stem(root, head, .0085, .0035, -3)
      for (let i = 0; i < count; i++) {
        const t = .24 + .76 * i / (count - 1), p = root.clone().lerp(head, t), turn = a + 2.4 * i, long = .23 - .1 * Math.abs(t - .5)
        spray(p, p.clone().add(radial(turn, long * (1.02 - .55 * (i === count - 1)), .05 + .07 * t - .1 * (1 - t) * sin(5 * i))), .62 * long, tile.rowan, .4 * sin(4 * i))
      }
    }
  } else if (kind === 'juniper') {
    // A few bent stems, bare below, that open like a vase, with loose tufts and gaps farther up.
    for (let i = 0; i < 5; i++) {
      const a = 1.257 * i + .5 * sin(5 * i), top = 1.03 - .13 * i, lean = .06 + .034 * i
      const knee = radial(a, .3 * lean + .02, .36 * top), head = radial(a + .35, lean, top)
      stem(radial(a, .025, -.06), knee, .0105, .0075, -3)
      stem(knee, head, .0075, .0025, -3)
      for (let k = 0; k < 8; k++) {
        const t = k / 7, p = knee.clone().lerp(head, .96 * t - .12 * (k % 2)), turn = a + 2.4 * k, long = .29 - .1 * t
        spray(p, p.clone().add(k > 6 ? radial(turn, .05, .17) : radial(turn, .66 * long, .74 * long)), .235, tile.juniper, 1.3 * sin(3 * k + i))
      }
    }
  } else if (kind === 'polypody') {
    // Leathery fronds out of one crack, the outer ones hanging.
    for (let i = 0; i < 10; i++) {
      const a = 2.4 * i, t = i / 9
      spray(radial(a, .05, 0), radial(a, .42 + .52 * t, .86 - .92 * t), .34, tile.polypody, .35 * cos(2 * i), .1 + .16 * t)
    }
  } else if (kind === 'meadowsweet') {
    for (let i = 0; i < 3; i++) spray(radial(2.1 * i, .05, -.03), radial(2.1 * i, .13, 1 - .07 * i), .78, tile.meadowsweet, 1.05 * i, .05)
  } else if (kind === 'orpine') {
    for (let i = 0; i < 3; i++) spray(radial(2.1 * i, .06, -.04), radial(2.1 * i, .2, .97 - .08 * i), .86, tile.orpine, 1.05 * i, .05)
  } else if (kind === 'whiteclover') {
    // A low mat, highest in the middle, and three rows of heads that stand in it.
    vertex(radial(0, 0, .1), .5, .375, tile.whiteclover)
    for (let i = 0; i < 8; i++) {
      const a = PI * i / 4
      vertex(radial(a, .52, -.02), .5 + .485 * cos(a), .375 + .364 * sin(a), tile.whiteclover)
      indices.push(0, 1 + (i + 1) % 8, 1 + i)
    }
    for (let i = 0; i < 3; i++) piece(radial(2.1 * i, .13, 0), radial(2.1 * i, .16, .175 - .015 * i), .84, tile.whiteclover, [.02, .757, .98, .99])
  } else if (kind === 'silverweed') {
    // Feather leaves bow outwards from one foot, with two runners between them and a flower.
    for (let i = 0; i < 7; i++) {
      const a = 2.4 * i, long = .5 - .055 * (i % 3), left = i % 4 === 1 ? .385 : .008
      piece(radial(a, .02, -.02), radial(a, long, .03 + .05 * (i % 2)), .38 * long, tile.silverweed, [left, .01, left + .36, .97], .3 * sin(4 * i), .11)
    }
    for (const a of [1.3, 4.1]) piece(radial(a, .1, .02), radial(a + .2, .76, -.01), .24, tile.silverweed, [.77, .015, .99, .72])
    piece(radial(.4, .08, .19), radial(.4, .15, .22), .075, tile.silverweed, [.77, .77, .99, .98])
  } else if (kind === 'tallhawkweed') {
    for (let i = 0; i < 3; i++) spray(radial(2.1 * i, .12, -.05), radial(2.1 * i, .2, 1 - .06 * i), .62, tile.tallhawkweed, 1.05 * i)
  } else if (kind === 'dock') {
    // Three groups of stems, and long leaves that bow outwards from their foot.
    for (let i = 0; i < 3; i++) piece(radial(2.1 * i, .03, -.03), radial(2.1 * i, .09, .97 - .07 * i), .39, tile.dock, [0, 0, .63, 1], 1.05 * i)
    for (let i = 0; i < 7; i++) {
      const a = 2.4 * i + .5, long = .3 - .03 * (i % 3)
      piece(radial(a, .02, -.02), radial(a, long, .02 + .07 * (i % 2)), .1, tile.dock, [.645, .01, .985, .99], .3 * sin(5 * i), .1)
    }
  } else if (kind === 'seal') {
    // A loose row of stems that all lean towards the light.
    for (let i = 0; i < 5; i++) {
      const p = radial(2.4 * i, .3 * Math.sqrt(i) * .9, -.04), tilt = .3 * sin(2.3 * i)
      spray(p, p.clone().add(new T.Vector3(.12 * cos(tilt), 1 - .07 * i, .12 * sin(tilt) + .1 * (i % 2))), 1.05, tile.seal, .55 * sin(3 * i), .07)
    }
  } else if (kind === 'bogbean' || kind === 'calla' || kind === 'cinquefoil') {
    // Whole bunches of leaves that lean out to every side and close over the water. Each card has a
    // knee: the stalks stand, and the leaves above it stand too or are held level. A slope between the
    // two would show its edge to somebody on the bank.
    const id = tile[kind], [count, wide, high, long, steep] = { bogbean: [6, 1.25, .42, .74, 1.3], calla: [5, 1.25, .46, .78, 1.2], cinquefoil: [4, 1, .38, .68, 1.35] }[kind]
    for (let i = 0; i < count; i++) {
      const level = i % 2 && kind !== 'cinquefoil', a = 2.4 * i, tilt = level ? .16 - .06 * i : steep - .09 * i
      const side = radial(a + PI / 2 + .3 * sin(5 * i), wide / 2, 0), n = positions.length / 3, knee = radial(a, .12 + .08 * i, level ? high + .2 : high)
      for (const [p, v] of [[radial(a, .06 + .04 * i, -.1), 0], [knee, .36], [knee.clone().add(radial(a + .4 * sin(3 * i), long * cos(tilt), long * sin(tilt))), 1]])
        for (const s of [-1, 1]) vertex(p.clone().addScaledVector(side, s), (s + 1) / 2, v, id)
      for (const k of [n, n + 2]) indices.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
    }
    // The fraction marks flowers and berries, on two crossed cards.
    if (kind !== 'cinquefoil') for (const roll of [0, 1.57]) spray(radial(1, .22, .78), radial(1, .3, kind === 'calla' ? 1.16 : 1.31), .3, id + .25, roll)
  } else if (kind === 'loosestrife') {
    for (const roll of [0, 1.05, 2.1]) spray(radial(1, .01, -.04), radial(1, .03, .8), .46, tile.loosestrife, roll)
  } else if (kind === 'lobelia') {
    // Bare stems out of the water, each with a few small bells near the top.
    for (let i = 0; i < 5; i++) {
      const a = 2.4 * i, foot = radial(a, .15 * Math.sqrt(i), -.08), top = foot.clone().add(radial(a + 1, .02, .3 - .03 * i))
      stem(foot, top, .003, .002, -5)
      for (let k = 0; k < 3; k++) {
        const p = foot.clone().lerp(top, .68 + .14 * k)
        stem(p, p.clone().add(radial(a + 2.1 * k, .015, -.007)), .0025, .0055, -6)
      }
    }
  } else if (kind === 'waterhorsetail') {
    // Thin dark stems that end like a whip, with whorls of fine branches only lower down.
    for (let i = 0; i < 5; i++) {
      const foot = radial(2.4 * i, .16 * Math.sqrt(i), -.1), top = foot.clone().add(radial(5 * i, .06, 1.1 - .09 * i))
      stem(foot, top, .006, .003, -7)
      for (let k = 0; k < 28; k++) {
        const whorl = floor(k / 7), p = foot.clone().lerp(top, .27 + .09 * whorl)
        needle(p, p.clone().add(radial(.9 * k + whorl, .14 - .02 * whorl, .05)), .003, -4)
      }
    }
  } else if (kind === 'umbel') {
    // Cowbane and milk-parsley: one thin stem with feathered leaves, and flat umbels of small white balls.
    const top = radial(1, .06, .94), second = radial(3.6, .16, .8)
    stem(root, top, .005, .003, -4)
    stem(radial(1, .035, .5), second, .003, .002, -4)
    for (const [p, wide] of [[top, .06], [second, .042]]) for (let k = 0; k < 10; k++) {
      const r = wide * Math.sqrt((k + .5) / 10), q = p.clone().add(radial(2.4 * k, r, .035 - 2 * r * r))
      needle(p, q, .002, -4)
      stem(p.clone().lerp(q, .5), q, .003, .0095, -6)
    }
    for (let i = 0; i < 4; i++) spray(radial(2.4 * i, .02, .04 + .13 * i), radial(2.4 * i, .32 - .04 * i, .2 + .15 * i), .28 - .03 * i, tile.divided, .3 * sin(3 * i), .05, 2)
  } else if (kind === 'fir') {
    const top = radial(1, .02, .94)
    stem(root, top, .019, .003, -1)
    for (let level = 0; level < 8; level++) {
      const t = level / 8, p = root.clone().lerp(top, .1 + .84 * t)
      for (let i = 0; i < 6 - (level > 5); i++) {
        const a = 1.047 * i + .52 * level + .3 * sin(3 * i + level), long = .4 * (1 - .82 * t) * (1 + .16 * sin(5 * i + 2 * level))
        spray(p, p.clone().add(radial(a, long, .05 + .1 * t - .16 * long)), .8 * long + .05, tile.fir, .3 * sin(4 * i + level), level < 4 ? .02 + .05 * long : 0)
      }
    }
    for (const roll of [0, 1.57]) spray(radial(1, .02, .84), radial(1, .02, 1.06), .1, tile.fir, roll)
  } else if (kind === 'pine') {
    const top = radial(0.57, 0.03, 0.96)
    stem(root, top, 0.016, 0.003, -1)
    for (let level = 0; level < 5; level++) {
      const p = root.clone().lerp(top, 0.24 + level * 0.157)
      for (let i = 0; i < 5; i++) {
        const a = level * 2.08 + i * 1.257 + 0.23 * sin(level + i)
        const length = (0.24 - 0.029 * level) * (1 + 0.25 * sin(a * 4))
        const q = p.clone().add(radial(a, length, 0.052 * sin(a * 7) + 0.017 * level))
        stem(p, q, 0.0052, 0.0018, -1)
        for (const side of [-1, 1]) {
          const fork = q.clone().lerp(p, 0.22)
          const end = q.clone().add(radial(a + side * 0.65, 0.085, 0.127 + 0.052 * sin(a)))
          spray(fork, end, 0.158, tile.needles, side * 0.81)
          spray(q, end, 0.065, tile.candle, -side * 0.73)
        }
      }
    }
    for (const roll of [0, 1.57])
      spray(top.clone().multiplyScalar(0.89), radial(0.57, 0.031, 1.1), 0.122, tile.candle, roll)
  } else if (kind === 'brush') {
    for (let i = 0; i < 6; i++) {
      const a = 2.4 * i,
        h = 0.71 + 0.16 * sin(5 * i)
      const elbow = radial(a, 0.13 + 0.06 * cos(i), 0.31)
      const end = radial(a + 0.35, 0.32 + 0.17 * sin(i * 4), h)
      stem(root, elbow, 0.015, 0.008, -3)
      stem(elbow, end, 0.009, 0.002, -3)
      for (let j = 0; j < 6; j++) {
        const angle = a + j * 2.4
        const p = elbow.clone().lerp(end, 0.188 * j)
        const tip = p.clone().add(radial(angle, 0.19, 0.19 + 0.083 * cos(j + i)))
        spray(p, tip, 0.285, tile.birch, 0.84 * sin(7 * i + j))
      }
    }
  } else {
    for (let i = 0; i < 4; i++) {
      const a = i * 2.4
      spray(
        root,
        radial(a, 0.23 + 0.3 * sin(i), 0.81 + 0.21 * cos(i * 5)),
        0.74,
        kind === 'cream' && i % 2 ? tile.cream : tile.grass,
        i * 1.1,
      )
    }
  }
  const geo = new T.InstancedBufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('surface', new T.Float32BufferAttribute(surface, 3))
  geo.setIndex(indices)
  geo.userData.blooms = blooms
  return geo
}

// Reuse the surveyed grass clearances and ground heights, including raised
// lawns. Do not consume the town's random sequence or plant on flower cards.
// There is room for 400,000 of these plants and nobody sees farther than a few patches of 16 m, so a patch is set out
// when somebody comes near. Until then every place only belongs to a square of 60 m. The cells of 54 cm and the stands
// of 3 m in which plants keep their distance end where a square ends, so none of them has to know another.
const square = 60
export function plantPatches(plants, roads, walks, wet) {
  const { grass, meadow, heath = [] } = plants, squares = new Map(), beds = new Map()
  // Five numbers for a place: x, y, z, size, and the kind if that is known. A square lists where those of its places begin.
  let places = new Float64Array(5 * (grass.length / 4 + meadow.length / 4 + heath.length / 5)), end = 0, last, mine
  function note(x, y, z, size, kind) {
    const key = floor(x / square) * 1000 + floor(z / square)
    // Neighbours in the lists mostly share a square.
    if (key !== last) {
      mine = squares.get(last = key)
      if (!mine) squares.set(key, mine = [])
    }
    mine.push(end)
    places[end++] = x
    places[end++] = y
    places[end++] = z
    places[end++] = size
    places[end++] = kind
  }
  for (const points of [grass, meadow]) {
    for (let i = 0; i < points.length; i += 4) {
      const x = points[i],
        z = points[i + 2],
        h = points[i + 3]
      if (h < 0.09 || h > 1.16) continue
      const seed = x * 17.391 + z * 53.719
      if (seed - floor(seed) > (points === grass ? 0.44 : 0.33)) continue
      note(x, points[i + 1] + (points === grass ? 0.042 : 0.006), z, h, -1)
    }
  }
  for (let i = 0; i < heath.length; i += 5) note(heath[i], heath[i + 1], heath[i + 2], heath[i + 3], kinds.indexOf(heath[i + 4] ? 'lichen' : 'heath'))
  places = places.slice(0, end)

  function setOut(list) {
    const occupied = new Set(), wood = new Set(), rows = []
    for (const i of list) {
      const x = places[i], y = places[i + 1], z = places[i + 2], h = places[i + 3]
      if (places[i + 4] >= 0) {
        if (trackMargin(x, z) >= h && !roads.blocked(x, z, null, h * 0.6) && !wet(x, z, 0.11)) rows.push(x, y, z, h, places[i + 4], i)
        continue
      }
      const cell = floor(x * 1.85) * 10400 + floor(z * 1.85)
      if (occupied.has(cell)) continue
      const seed = x * 17.391 + z * 53.719
      const roll = seed - floor(seed)
      const t = seed * 7.37 - floor(seed * 7.37)
      const wave = h < 0.26 || t >= 0.7 ? 0 : sin(x * 0.61 + z * 0.32) + cos(z * 0.87 - x * 0.36)
      const u = seed * 31.17 - floor(seed * 31.17)
      const margin = trackMargin(x, z)
      const stand = floor(x / 3) * 2048 + floor(z / 3)
      const wild = t < 0.18 && h > 0.42 && margin > 1 && !wood.has(stand) &&
        !centreMeadow(x, z) && !mownLawn(x, z) && !streetLawn(x, z) && !youthLawn(x, z) && !onLakePlots(x, z) && !onShkolnayaPlots(x, z) && !onAlmazPlots(x, z) && !onGardenStreets(x, z) && !onMiddlePlots(x, z) && !onLadozhskaya(x, z) && !nearSlab(x, z, 3.4) && Math.hypot(x + 839.8, z + 1512.95) > 6 && !gardenMargin(x, z) && !cornerView(x, z) && !roads.blocked(x, z, null, 1.15)
      let kind, size
      if (wild) {
        kind = u < 0.42 ? 'pine' : 'brush'
        size = (kind === 'pine' ? 1.84 : 1.15) * (0.73 + roll * 2.5)
      } else if (h < 0.26 || (wave > 0.46 && t < 0.7)) {
        kind = 'clover'
        size = 0.37 + 0.21 * u
      } else if (wave < -0.83 && t < 0.6) {
        kind = 'fern'
        size = 0.33 + 0.32 * u
      } else if (h > 0.38 && t > 0.64) {
        kind = 'mugwort'
        size = 0.64 + 0.59 * u
      } else {
        kind = h > 0.27 && t > 0.56 ? 'cream' : 'grass'
        size = Math.min(0.87, h * 1.28 + 0.2 * u)
      }
      const spread = size * (kind === 'fern' ? 0.78 : 0.48)
      if (
        (size > 0.56 && switchClearing(x, z)) ||
        margin < spread ||
        roads.blocked(x, z, null, spread) ||
        wet(x, z, 0.11) || trodden(x, z) || youthTrodden(x, z) || jubileeTrodden(x, z) || onShkolnayaFloor(x, z, spread) || onAlmazFloor(x, z, spread) || onBackyard(x, z, spread * .6) || onGardenFloor(x, z, spread) || onMiddleFloor(x, z, spread)
      )
        continue
      occupied.add(cell)
      if (kind === 'pine' || kind === 'brush') wood.add(stand)
      rows.push(x, y, z, size, kinds.indexOf(kind), i)
    }
    walks.trim(rows, 6)
    for (let i = 0; i < rows.length; i += 6) {
      const key = floor(rows[i] / 16) * 1000 + floor(rows[i + 2] / 16)
      if (!beds.has(key)) beds.set(key, [])
      beds.get(key).push(rows.slice(i, i + 6))
    }
  }
  return onArrival(key => {
    const i = Math.round(key / 1000), west = 16 * i, north = 16 * (key - 1000 * i)
    for (let a = floor(west / square); a <= floor((west + 15) / square); a++) for (let b = floor(north / square); b <= floor((north + 15) / square); b++) {
      const list = squares.get(a * 1000 + b)
      if (list) setOut(list)
      squares.delete(a * 1000 + b)
    }
    const bed = beds.get(key)
    if (!bed) return
    beds.delete(key)
    // In the order of the lists, whichever square they come from.
    bed.sort((a, b) => a[5] - b[5])
    const rows = new Float32Array(5 * bed.length)
    bed.forEach((plant, k) => rows.set(plant.slice(0, 5), 5 * k))
    return rows
  })
}

// Patches of plants that `make(key)` sets out once somebody asks for them.
export function onArrival(make, woods) {
  const made = new Map(), spots = new Map()
  return {
    get(key, distant = false) {
      if (!made.has(key)) {
        // A distant view can borrow the woodland rows. Leave the full patch
        // for later, unless it already needs room for something on the ground.
        if (distant && woods && !spots.has(key)) return woods(key)
        const rows = make(key)
        made.set(key, rows)
        for (const spot of spots.get(key) ?? []) keepLow(rows, ...spot)
        spots.delete(key)
      }
      return made.get(key)
    },
    set: (key, rows) => made.set(key, rows),
    // Before that, it only takes a note of the spots where they have to stay small.
    wait(key, spot) {
      if (made.has(key)) return false
      if (!spots.has(key)) spots.set(key, [])
      return !!spots.get(key).push(spot)
    },
  }
}

// The same plants, kept small where they would hide something on the ground.
function keepLow(rows = [], x, z, r) {
  for (let k = 0; k < rows.length; k += 5) if (Math.hypot(rows[k] - x, rows[k + 2] - z) < r + .5 * rows[k + 3]) rows[k + 3] = Math.min(rows[k + 3], .13)
}
export function partPlants(patches, x, z, r) {
  const reach = r + 1, a = floor((x - reach) / 16), b = floor((x + reach) / 16), c = floor((z - reach) / 16), d = floor((z + reach) / 16)
  for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) {
    const key = i * 1000 + j
    if (!patches.wait?.(key, [x, z, r])) keepLow(patches.get(key), x, z, r)
  }
}
// How far each kind has grown in late May and what is left of it early in October: its size and the
// share of the plants in spring, then the same in autumn. In summer all of them stand full grown.
export const seasonal = {
  bracken: [.5, .7, .9, 1], fern: [.55, 1, 1, 1], oakfern: [.65, .8, .9, .35], reed: [.5, 1, 1, 1], hairgrass: [.8, 1, 1, 1], sward: [.75, 1, 1, 1],
  mugwort: [.35, 1, 1, 1], meadowsweet: [.7, 1, 1, 1], horsetail: [.75, 1, .8, .6], grass: [.6, 1, 1, 1], cream: [.75, 1, 1, 1], clover: [.7, 1, 1, 1],
  bramble: [.75, 1, 1, 1], strawberry: [.85, 1, 1, 1], maylily: [.8, 1, 1, .6], lily: [.9, 1, .9, .75], seal: [1, 1, 1, .5], cowwheat: [1, 1, .85, .15],
  whiteclover: [.7, 1, .9, 1], silverweed: [.6, .8, 1, .8], tallhawkweed: [.35, 1, 1, 1], dock: [.5, 1, 1, .8],
  bogbean: [.7, 1, 1, .5], cinquefoil: [.5, 1, 1, 1], calla: [.7, 1, 1, .4], loosestrife: [.6, 1, 1, 1], lobelia: [1, 0, 1, .5],
  waterhorsetail: [.6, 1, .95, .7], umbel: [.4, 1, .9, .6],
}
// What stands above the snow in winter, as the share of the plants: the brown stalks of mugwort and
// meadowsweet, some plumes of small-reed and the tips of the heather. The plant records of the region
// name them from January to March. The shares are estimates.
export const standing = { mugwort: .35, meadowsweet: .5, reed: .12, heath: .5 }
// How far their feet are down in the snow.
const buried = { heath: .2 }
// `time` counts from spring.
export const grownTo = (kind, time) => time % 2 ? 1 : seasonal[kind]?.[time] ?? 1
export const stillUp = (kind, time) => time === 3 ? woodyKinds.has(kind) ? 1 : standing[kind] ?? 0 : time === 1 ? 1 : seasonal[kind]?.[time + 1] ?? 1

// `high` tells how high the plants of a patch can stand.
export function wildPlants(scene, patches, season, overcast, breeze, small, atlas = plantAtlas(), high = () => Infinity) {
  const eye = new T.Vector3()
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      season,
      overcast,
      breeze,
      atlas: { value: atlas },
      treeEye: { value: eye },
      detailRadius: { value: small ? 18 : 27 },
    },
    vertexShader: `
      attribute vec4 root;
      attribute vec3 surface;
      uniform vec3 season;
      varying vec3 st, toEye;
      varying float fade, light;
      flat varying float tone;
      ${breezeGLSL}
      ${detailGLSL}
      void main(){
        float d=distance(treeEye,root.xyz);
        bool woody=root.w<0.;
        float range=detailRadius*(woody?1.6:1.);
        fade=1.-smoothstep(.62*range,range,d);
        if(fade<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
        vec2 seed=fract(root.xz*vec2(17.543,19.73)+root.zx*vec2(.75,.23));
        float a=seed.x*6.283;
        mat2 turn=mat2(cos(a),sin(a),-sin(a),cos(a));
        vec3 p=position*abs(root.w);
        // Cow-wheat lives for one summer. In late May it is a seedling.
        if(surface.z==${tile.cowwheat}.) p*=season.x>.5?.35:1.;
        p.xz=turn*p.xz*(.86+.38*seed.y);
        float bend=position.y*position.y*abs(root.w)*(woody?.032:.108);
        p.xz+=vec2(1.,.42)*gust(root.xz)*bend;
        p+=root.xyz;
        toEye=treeEye-p;
        st=surface;
        if(st.z==${tile.birch}.){
          st.z=mix(${tile.birch}.,${tile.willow}.,step(.52,seed.y));
          if(season.z>.5 || (season.y>.5 && seed.x<.3)) st.z+=4.;
        } else if(st.z==${tile.pink}. || st.z==${tile.white}.){
          if(season.y>.5)st.z=${tile.spent}.;
          else if(season.x>.5 || seed.y<.37)st.z=${tile.leaves}.;
          else if(seed.y<.54)st.z=${tile.white}.;
        } else if(st.z==${tile.cream}. && season.y>.5) st.z=${tile.grass}.;
        else if(st.z==${tile.bells}.) {
          // It flowers around the end of spring, stands in leaf in summer and has berries in autumn.
          if(season.y>.5)st.z=${tile.fruit}.;
          else if(season.x<.5)st.z=${tile.lily}.;
        }
        else if(st.z==${tile.heather}. && root.w<${heatherHeight}) st.z=${tile.lingon}.;
        // Every fifth bogbean and every third water arum flowers at the end of spring. In July one
        // arum in ten has red berries. They stand in the lower corners of the two pictures.
        else if(st.z==${tile.bogbean + .25}||st.z==${tile.calla + .25}) {
          bool arum=st.z>${tile.calla}.;
          if(fract(seed.x*13.+seed.y*7.)>=(season.x>.5?(arum?.33:.2):arum&&season.y<.5?.1:0.)){gl_Position=vec4(2.,2.,2.,1.);return;}
          st.xy=vec2(season.x>.5?.008:.772,0.)+(arum?vec2(.22,.3):vec2(.18,.35))*st.xy;
        }
        // Lobelia and white umbels come up only after spring.
        else if(st.z< -4.5 && st.z> -6.5 && season.x>.5) {gl_Position=vec4(2.,2.,2.,1.);return;}
        tone=seed.y;
        // The mats touch, so none of them may be much lighter than the next.
        light=(surface.z==${tile.hawkmat}.?1.24+.1*seed.x:.68+.51*seed.x)*(.41+.69*smoothstep(-.06,surface.z==${tile.maylily + .25}?.42:surface.z==${tile.lichen}.?.3:surface.z==${tile.hawkmat}.?.05:surface.z==${tile.silverweed}.?.15:surface.z==${tile.dock}.?.35:.85,position.y));
        // A mat of clover gets its light up to the rim.
        if(surface.z==${tile.whiteclover}.) light=(.68+.51*seed.x)*(.8+.3*smoothstep(-.06,.1,position.y));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      uniform sampler2D atlas;
      uniform vec3 season;
      uniform float overcast;
      varying vec3 st, toEye;
      varying float fade, light;
      flat varying float tone;
      ${detailGLSL}
      void main(){
        float cover=fade;
        if(gl_FragCoord.w>1.) cover*=smoothstep(.15,.74,length(toEye));
        if(cover<1. && treeDither(gl_FragCoord.xy)>=cover) discard;
        vec3 c;
        if(st.z<0.){
          c=st.z< -6.5?mix(vec3(.058,.105,.042),vec3(.2,.13,.05),.8*season.y):st.z< -5.5?mix(vec3(.68,.74,.7),vec3(.2,.13,.07),season.y):st.z< -4.5?vec3(.047,.058,.037):st.z< -3.5?mix(vec3(.13,.19,.055),vec3(.3,.17,.06),season.y):st.z< -2.5?vec3(.135,.106,.079):st.z< -1.5?vec3(.162,.048,.045):vec3(.119,.057,.032);
          float fleck=sin(37.*st.x+sin(212.*st.y))*sin(21.*st.x+57.*st.y);
          c*=.82+.28*st.x+.13*st.y+.18*fleck;
          if(season.z>.5 && st.z>-2.5 && st.z<-1.5)c=vec3(.13,.085,.055)*(.8+.4*st.x);
        } else {
          float id=floor(st.z+.5);
          vec2 cell=vec2(mod(id,4.),${atlasRows - 1}.-floor(id/4.));
          // The gaps between the leaflets of a fern show from a little farther off.
          vec4 t=texture2D(atlas,(cell+st.xy)*vec2(.25,${1 / atlasRows}),id==${tile.fern}.?-1.:0.);
          if(t.a<.32)discard;
          // A fan of shoots seen along its edge would look like one long blade.
          if(id==${tile.heather}. && length(vec2(dFdx(st.y),dFdy(st.y)))<.3*length(vec2(dFdx(st.x),dFdy(st.x))))discard;
          vec3 rgb=min(vec3(1.),t.rgb/max(t.a,.47));
          c=rgb*rgb*(.62+.49*st.y);
          if(id==${tile.mat}.) c*=st.z>${tile.mat}.1?vec3(1.56,2.,1.43):vec3(1.9);
          if(id>${tile.fir}.5) {
            // Painted in the colours of the photographs already. Spring has no yellow on the
            // cow-wheat, no plumes on the grasses and no berries. May lily is over or still in bud.
            float pale=min(rgb.r,min(rgb.g,rgb.b)), warm=rgb.r-rgb.b, leaf=smoothstep(.0,.06,rgb.g-rgb.r);
            c*=.8;
            if(id==${tile.cowwheat}. && season.x>.5 && warm>.3)discard;
            if((id==${tile.plume}. || (id==${tile.hairgrass}. && leaf<.3)) && season.x>.5)discard;
            if(id==${tile.hawkmat}.)c*=vec3(.6,.58,.52);
            if(id==${tile.maylily}.){
              c=mix(c*1.25,vec3(.09,.16,.055),smoothstep(.72,.8,pale));
              c=mix(c,vec3(1.5+.5*tone,1.12,.3)*c.g,season.y*.9);
            }
            if(id==${tile.rowan}.){
              // The leaflets turn orange and crimson, and winter takes them.
              if(season.z>.5)discard;
              c=mix(c,mix(vec3(1.7,.62,.12),vec3(1.5,.24,.13),tone)*(c.g+.03),season.y*.94);
            } else if(id==${tile.juniper}.)
              c=mix(c*vec3(1.02,.95,.74),vec3(.67,.73,.79),season.z*.8*smoothstep(.3,.5,rgb.g+.25*st.y-.1));
            else if(id==${tile.cowwheat}.) c=mix(c,vec3(.2,.13,.075)*(.3+.7*rgb.g),season.y*(.7+.3*tone));
            // Solomon's seal turns yellow. Orpine is short in spring and flowers late, then its heads go rusty.
            else if(id==${tile.seal}.) c=mix(c*mix(vec3(1.),vec3(.98,1.14,.8),season.x),vec3(1.5+.3*tone,1.12,.26)*c.g,season.y*.92);
            else if(id==${tile.orpine}.){
              if(season.x>.5 && st.y>.4)discard;
              float head=smoothstep(.62,.72,rgb.r)*smoothstep(.5,.62,st.y);
              c=mix(c,mix(vec3(1.25,.85,.3)*c.g,vec3(.31,.13,.075)*(.35+.75*rgb.g),head),season.y*.85);
            }
            // In spring meadowsweet has only leaves. Its cream heads ripen brown.
            else if(id==${tile.meadowsweet}.){
              if(season.x>.5 && st.y>.5)discard;
              float head=smoothstep(.72,.8,rgb.r)*smoothstep(.6,.7,st.y);
              c=mix(c,mix(vec3(1.5,1.,.34)*c.g,vec3(.3,.19,.09)*(.3+.8*rgb.g),head),season.y*(.45+.5*tone));
            }
            // The sward is a fresher green than the leaves of small-reed.
            else if(st.z>${tile.blades}.1 && id==${tile.blades}.) c=mix(c*mix(vec3(.86,1.,.6),vec3(.95,1.2,.55),season.x),vec3(1.3,1.02,.45)*c.g,season.y*(.25+.45*tone));
            else if(id<${tile.bramble}.5 || id==${tile.hairgrass}.) {
              if(st.z>${tile.bramble}.1)c*=vec3(1.3,1.22,1.1);
              float dry=id==${tile.bramble}.?tone:.35+.5*tone;
              c*=mix(vec3(1.),vec3(.95,1.16,.8),season.x);
              c=mix(c,(id==${tile.bramble}.?vec3(1.75,.82,.2):vec3(1.5,1.16,.6))*c.g,season.y*dry);
            }
          } else
          if(id==${tile.needles}.||id==${tile.candle}.||id==${tile.fir}.) {
            // Young firs are lighter than the grown ones.
            c*=id==${tile.fir}.?vec3(1.9,1.2,1.7):vec3(.77,.85,.84);
            // On a young fir the snow lies on every branch.
            c=mix(c,vec3(.67,.73,.79),season.z*(id==${tile.fir}.?.85*smoothstep(.2,.42,rgb.g+.25*st.y-.1):smoothstep(.33,.79,rgb.g)*(.23+.68*st.y)));
          } else if(id>${tile.lichen}.5) {
            // Lily leaves go yellow first, horsetail turns pale straw. The berries stay red.
            c*=mix(vec3(.9,.82,.95),vec3(.98,1.12,.82),season.x);
            if(id<${tile.bells}.){
              c=mix(c,vec3(1.35+.5*tone,1.02,.24)*c.g,season.y*.9);
              c=mix(c,vec3(.33,.19,.09)*(.4+rgb.g),season.y*step(.55,tone)*smoothstep(.35,.8,st.y)*.7);
            }
          } else if(id>${tile.spent}.5) {
            // Most heather still has whitish buds in July, and the first bushes are pink. In autumn it
            // turns rusty, and the dry bells stay on till spring. The other two stay as they are.
            if(id==${tile.heather}.){
              float bell=smoothstep(.02,.1,rgb.r-rgb.g);
              float open=smoothstep(.3,1.,tone)*(.35+.65*smoothstep(.45,.95,st.y));
              vec3 dull=mix(mix(vec3(.3,.31,.21),vec3(.16,.115,.07),season.x),vec3(.25,.145,.085),season.y)*(.4+.8*rgb.g);
              c=mix(c*vec3(.8,.85,.66),mix(dull,c*vec3(.74,.62,.66),open*(1.-max(season.x,season.y))),bell);
            }
            c*=mix(vec3(1.),vec3(1.12,.83,.72),season.y*.6*step(id,${tile.lingon}.5));
            if(id==${tile.lingon}.) c*=vec3(.78,.7,.6);
            if(id==${tile.lichen}.) c=rgb*rgb*(.82+.26*tone);
          } else if(id!=${tile.bareBirch}. && id!=${tile.bareWillow}.) {
            c*=mix(vec3(.94,1.,.88),vec3(1.04,1.2,.82),season.x);
            // The ears on the sheaves come in summer.
            if(id==${tile.grass}. && season.x>.5 && rgb.r>rgb.g)discard;
            // Bracken goes rust-brown early in October. Wood sorrel, clover and more than half of the
            // grass stay green, wood ferns are brown here and there, and oak fern is pale yellow.
            vec3 straw=vec3(1.04+.84*tone,.57+.31*tone,.23)*c.g;
            float dryness=.93;
            if(st.z>${tile.mat}.1&&st.z<${tile.mat}.5){dryness=.35;straw=vec3(.6+.35*tone,1.02,.25)*c.g;}
            else if(id==${tile.grass}.){dryness=mix(.3,.75,step(.6,tone));straw=vec3(1.35,1.05,.5)*c.g;}
            else if(id==${tile.mat}.||id==${tile.pink}.||id==${tile.white}.||id==${tile.leaves}.||id==${tile.spent}.)dryness=.15;
            else if(id==${tile.divided}.)dryness=.4;
            else if(id==${tile.herb}.)dryness=.75;
            else if(id==${tile.fern}.&&st.z>${tile.fern}.1){
              bool oak=st.z>${tile.fern}.3;
              dryness=oak?.9:mix(.35,.8,step(.65,tone));
              straw=(oak?vec3(1.45,1.05,.35):vec3(1.25,1.02,.35))*c.g;
            }
            c=mix(c,straw,season.y*dryness);
          }
          if(season.z>.5){
            // Brown stalks with their seed heads stand above the snow, and it lies on the heather.
            if(id==${tile.divided}. || id==${tile.blades}.)discard;
            if(id==${tile.herb}.){
              // Mugwort keeps a loose head of short twigs with small round fruits.
              float off=abs(st.x-.5);
              if(st.z>${tile.herb}.1 || st.y<.2 || (off>.035 && length(fract(vec2(st.x*11.,st.y*15.+5.*off))-.5)>.4))discard;
              c=vec3(.17,.11,.065)*(.45+.9*rgb.g);
            }
            else if(id==${tile.meadowsweet}.){if(rgb.g>rgb.r)discard;c=vec3(.2,.13,.08)*(.4+rgb.g);}
            else if(id==${tile.plume}.)c=mix(c,vec3(1.5,1.16,.75)*c.g,.8);
            else if(id==${tile.heather}.)c=mix(vec3(.15,.09,.06)*(.4+.8*rgb.g),vec3(.67,.73,.79),.5*smoothstep(.75,1.,st.y));
          }
          // Wood sorrel flowers in May, with small white stars all over its mats.
          if(season.x>.5 && st.z>${tile.mat}.1 && st.z<${tile.mat}.5){
            vec2 q=st.xy*3.+7.*tone, k=floor(q);
            float w=max(fwidth(q.x),fwidth(q.y)), dice=fract(sin(dot(k+17.*tone,vec2(12.9898,78.233)))*43758.5453);
            q-=k+.32+.36*fract(vec2(7.,13.)*dice);
            float star=length(q)*(1.+.22*cos(5.*atan(q.y,q.x)+6.*dice));
            c=mix(c,vec3(1.1,1.08,1.1)-vec3(.3,.35,.9)*step(star,.035),step(.7,dice)*(1.-smoothstep(.16,.16+w,star))*(1.-smoothstep(.25,.7,w)));
          }
          // Plants of road edges and railway banks.
          if(id>${tile.meadowsweet}.5 && id<${tile.dock}.5) {
            c=rgb*rgb*.8;
            if(id==${tile.whiteclover}.) {
              // The leaves stay green till the snow comes, only duller. The heads open in summer and are
              // brown by autumn.
              float head=smoothstep(-.05,-.015,rgb.r-rgb.g);
              if(season.x>.5 && st.y>.753)discard;
              c=mix(c,vec3(.95,.86,.42)*c.g,season.y*.45);
              c=mix(c,vec3(.12,.17,.1),head*season.x);
              c=mix(c,vec3(.24,.15,.09)*(.3+.7*rgb.g),head*season.y);
            } else if(id==${tile.silverweed}.) {
              // One plant in four has its flower open in July. By autumn every fourth leaf is red.
              if(st.x>.76 && st.y>.75 && (tone>.25 || season.x+season.y>.5))discard;
              if(st.x>.375 && st.x<.76)c=mix(c,vec3(1.9,.72,.2)*c.g,season.y);
            } else if(id==${tile.tallhawkweed}.) {
              // In autumn its leaves are yellow-brown and tan tufts stand where the flowers were.
              float gold=smoothstep(.3,.45,rgb.r-rgb.b)*step(.55,st.y);
              if(gold>.5 && season.x>.5)discard;
              c*=mix(vec3(1.35,1.5,1.6),vec3(1.),gold);
              c=mix(c,mix(vec3(1.35,1.,.45)*c.g,vec3(.36,.29,.2),gold),season.y*.75);
            } else {
              // Dock has only its long leaves in late May. In July every other plant is already brown with
              // fruit, and by autumn the stems are dead and dark.
              bool stems=st.x<.63;
              if(stems && season.x>.5)discard;
              float fruit=stems?smoothstep(-.14,-.09,rgb.r-rgb.g):0.;
              c=mix(c,mix(vec3(.29,.15,.075),vec3(.13,.045,.028),season.y)*(.5+rgb.g),fruit*max(step(.5,tone)*.8,season.y));
              c=mix(c,vec3(1.5,.8,.3)*c.g,season.y*.5*(1.-fruit));
            }
          }
          // The plants of the lake shore.
          if(id>${tile.bogbean}.-.5&&id<${tile.loosestrife}.5) {
            bool bloom=st.z>id+.1;
            if(bloom) c=rgb*rgb*.85;
            else if(id==${tile.bogbean}.?st.x<.19&&st.y<.35:id==${tile.calla}.&&abs(st.x-.5)>.28&&st.y<.3)discard;
            else c*=mix(.6,1.12,smoothstep(.15,.65,st.y));
            if(id==${tile.bogbean}.&&!bloom) c=mix(c*mix(vec3(1.),vec3(1.02,1.12,.8),season.x),vec3(.66,.6,.13)*c.g,season.y*(.75+.25*tone));
            else if(id==${tile.cinquefoil}.) {
              // Only every fourth plant is in flower, and in spring it is all blue-green leaves.
              if(rgb.r>1.9*rgb.g&&(tone>.25||season.x+season.y>.5))discard;
              c=mix(mix(c,vec3(.42,.84,.55)*c.g,season.x),vec3(.68,.33,.16)*c.g,season.y*(.8+.2*tone));
            }
            // One leaf in fifteen is yellow already in July, and all of them in autumn.
            else if(id==${tile.calla}.&&!bloom) c=mix(c,vec3(1.75,1.35,.2)*c.g,max(.92*season.y,.8*(1.-season.x)*step(.86,tone)*step(st.x,.42)*step(.5,st.y)));
            else if(id==${tile.loosestrife}.) {
              // The flowers open in July. Before that the top is green, and afterwards brown.
              float petal=smoothstep(.45,.6,rgb.r-rgb.b)*step(.6,st.y);
              c=mix(c,vec3(.14,.22,.05)*(.5+.6*rgb.g),petal*season.x);
              c=mix(c,vec3(.19,.105,.04)*(.3+.9*rgb.g),season.y*(.7+.3*tone));
            }
          }
        }
        gl_FragColor=vec4(c*light*mix(vec3(1.),vec3(.63,.74,.81),overcast),1.);
        #include <colorspace_fragment>
      }`,
  })
  const groups = kinds.map((kind) => {
    const mesh = new T.Mesh(plantShape(kind), material)
    mesh.name = kind
    mesh.frustumCulled = false
    mesh.visible = false
    scene.add(mesh)
    const woody = woodyKinds.has(kind)
    const range = material.uniforms.detailRadius.value * (woody ? 1.6 : 1)
    return { mesh, woody, range, roots: [] }
  })

  // Stamp into the terrain's contact map, so even on a bank each shadow
  // follows the surface. Winter batches contain just wood and needles.
  function stampPlants(stamp) {
    for (const { roots, woody } of groups) {
      if (!woody && season.value.z > .5) continue
      for (let i = 0; i < roots.length; i += 4) {
        const size = Math.abs(roots[i + 3])
        stamp(roots[i], roots[i + 2], 0.18 + size * (woody ? 0.29 : 0.52), woody ? 0.92 : 0.56)
      }
    }
  }

  // Stream one batch per plant, only when crossing a cell boundary. Keep
  // enough extra roots for the whole camera cell, including its corners.
  const farthest = Math.max(...groups.map((g) => g.range)), tiles = Math.ceil(farthest / 16)
  // Field plants fade sooner than the woody kinds. Leave four metres
  // for roots spilling over a verge or a plot boundary.
  const fieldReach = (material.uniforms.detailRadius.value + 4) ** 2
  const centre = new T.Vector3(Infinity, Infinity, Infinity)
  const lastSeason = new T.Vector3(-1, -1, -1)
  return (camera) => {
    eye.copy(camera.position)
    const x = floor(eye.x / 16),
      y = floor(eye.y / 16),
      z = floor(eye.z / 16)
    if (x === centre.x && y === centre.y && z === centre.z && lastSeason.equals(season.value)) return
    centre.set(x, y, z)
    lastSeason.copy(season.value)
    const time = season.value.z > .5 ? 3 : season.value.y > .5 ? 2 : season.value.x > .5 ? 0 : 1
    for (const g of groups) {
      const { name } = g.mesh
      g.roots.length = 0
      g.size = grownTo(name, time)
      g.share = stillUp(name, time)
      g.down = time < 3 || g.woody ? 0 : buried[name] ?? .3
      // Lower bushes are lingonberries, and lie under the snow.
      g.least = time === 3 && name === 'heath' ? heatherHeight : 0
    }
    for (let a = x - tiles; a <= x + tiles; a++) {
      for (let b = z - tiles; b <= z + tiles; b++) {
        // Flying over them, nobody sees them, and to set out a patch takes a few milliseconds.
        if (high(a, b) < y * 16 - farthest) continue
        // Measure from the whole camera cell so the patch lasts to its far corner.
        const dx = Math.max(0, Math.abs(a - x) - 1) * 16
        const dz = Math.max(0, Math.abs(b - z) - 1) * 16
        const distant = dx * dx + dz * dz > fieldReach
        const rows = patches.get(a * 1000 + b, distant)
        if (!rows) continue
        for (let i = 0; i < rows.length; i += 5) {
          const group = groups[rows[i + 4]]
          if (!group.share || rows[i + 3] < group.least) continue
          const u = rows[i],
            v = rows[i + 1] - group.down,
            w = rows[i + 2]
          if (group.share < 1 && ((u * 7.13 + w * 3.71) % 1 + 1) % 1 >= group.share) continue
          const dx = Math.max(0, Math.abs(u - x * 16 - 8) - 8)
          const dy = Math.max(0, Math.abs(v - y * 16 - 8) - 8)
          const dz = Math.max(0, Math.abs(w - z * 16 - 8) - 8)
          if (dx * dx + dy * dy + dz * dz > group.range ** 2) continue
          group.roots.push(u, v, w, (group.woody ? -rows[i + 3] : rows[i + 3]) * group.size)
        }
      }
    }
    for (const { mesh, roots } of groups) {
      mesh.visible = roots.length > 0
      if (!mesh.visible) continue
      const geo = mesh.geometry
      let buffer = geo.getAttribute('root')
      if (!buffer || buffer.array.length < roots.length) {
        if (buffer) geo.dispose()
        buffer = new T.InstancedBufferAttribute(new Float32Array(Math.max(128, roots.length * 2)), 4)
        buffer.setUsage(T.DynamicDrawUsage)
        geo.setAttribute('root', buffer)
      }
      geo.instanceCount = roots.length / 4
      buffer.array.set(roots)
      // A sparse patch can reuse the space of a whole thicket.
      buffer.clearUpdateRanges()
      buffer.addUpdateRange(0, roots.length)
      buffer.needsUpdate = true
    }
    return stampPlants
  }
}

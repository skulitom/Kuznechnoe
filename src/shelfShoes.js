import { Color } from 'three'

// Half a sole, from heel to toe, in millimetres. The arch lifts slightly
// off the board and the toe turns up. The two feet curve opposite ways.
const last = [
  [-134, 0, 0], [-124, 27, 0], [-86, 40, 0], [-30, 35, 4], [26, 44, 0],
  [79, 47, 0], [113, 40, 3], [131, 23, 8], [135, 0, 11],
]
const quarters = [
  [-127, 0, 68], [-116, 21, 69], [-84, 33, 69], [-34, 30, 69], [13, 34, 61],
  [61, 38, 49], [95, 32, 46], [114, 19, 43], [119, 0, 43],
]
const n = 2 * (last.length - 1)
const ring = f => Array.from({ length: n + 1 }, (_, i) => f(i <= n / 2 ? i : n - i, i < n / 2 ? -1 : 1))
const angles = last.map((_, i) => [Math.cos(i * Math.PI / 8), Math.sin(i * Math.PI / 8)])

// The same print batch as the clothes and paper price cards, even for the
// cut edges, laces and folded cuffs. A shelf full of pairs costs no new draw.
export function shelfShoe(w, t, y, v, upper, sole, foot, {
  k = 1, out, boot, open, plush, sport, rim, breadth = 1,
}) {
  // Stock heights are in metres, measured from the display board.
  const unit = k / 1000
  const at = (a, b, h) => out
    ? [t + unit * breadth * b, y + unit * h, v + unit * a]
    : [t - unit * a, y + unit * h, v + unit * breadth * b]
  const surface = (color, rows, shade) => w.cloth(w.plain, rows, color, shade)
  const trainer = !open && !boot && (sport || sole === 0xf1f1ec)
  const thick = open ? 15 : trainer || boot ? 24 : 19
  const toe = i => foot * Math.max(-4, -last[i][0] * .03)
  const edge = (inset, h) => ring((i, s) => {
    const [a, b, lift] = last[i]
    return at(a * inset, s * b * inset + toe(i), h + lift)
  })
  const lip = edge(.975, thick), under = edge(.95, 0)
  surface(sole, [lip, edge(1, thick - 4), edge(.99, 3), under], i => [1.18, 1, .71, .42][i])
  // The stacked pairs and the studs leave the underside visible.
  surface(sole, last.map((_, i) => [under[n - i], under[i]]), () => .46)

  if (open) {
    // Slippers have a visible footbed, a domed front and an open heel.
    const trim = plush ?? (sole === 0xf1f1ec ? 0xf0ede4 : 0xc9a475)
    const bed = last.map((_, i) => [lip[i], lip[n - i]])
    surface(new Color(sole).lerp(new Color(upper), .32), bed, i => i === 0 ? .6 : .86)
    const arch = (i, a, high, extra = 0) => {
      const [, b, lift] = last[i]
      return Array.from({ length: 7 }, (_, j) => {
        const angle = Math.PI * j / 6
        return at(a, -Math.cos(angle) * (b * .94 + extra) + toe(i),
          thick + lift + (high + extra) * Math.sin(angle) ** .74)
      })
    }
    const front = [3, 4, 5, 6, 7, 8].map((i, j) =>
      arch(i, last[i][0] * .97, [49, 48, 41, 33, 19, 0][j]))
    surface(upper, front, (i, j) => i === 0 ? .63 : j === 3 ? 1.18 : 1)
    surface(trim, [arch(3, -30, 49, 1), arch(3, -22, 50, plush ? 8 : 2), arch(3, plush ? -4 : -16, 49, 1)])
    return
  }

  // Follow the welt up the toe box, over the instep and into the ankle.
  const ankle = (height, length, width, rise = 0) => ring((i, s) => {
    const [x, z] = angles[i]
    return at(-66 - x * length, s * width * z, height + rise * (x * x - .32 * x))
  })
  const throat = boot ? ankle(102, 51, 38) : ankle(73, 56, 40, 17)
  const top = ring((i, s) => {
    const [a, b, z] = quarters[i]
    return at(a, b * s + toe(i), z + (trainer ? 4 : 0))
  })
  const base = edge(.93, thick)
  surface(new Color(upper).multiplyScalar(1.15), [throat, top, edge(.95, thick + 7), base],
    (i, j) => i === 3 ? .58 : i === 1 && j >= 5 && j <= 11 ? 1.33 : 1)
  surface(sole, [base, lip], () => 1.3)

  const high = boot ? boot / unit : 73
  const length = boot ? 59 : 56, width = boot ? 47 : 40, rise = boot ? 0 : 17
  const collar = (h, cut = 0) => ankle(high + h, length - cut, width - cut, rise)
  if (boot) {
    const shaft = high - 102
    const leg = [collar(-12, 1), ankle(102 + shaft * .6, 57, 46), throat]
    if (shaft > 80) leg.splice(2, 0, ankle(102 + shaft * .21, 49, 38))
    surface(upper, leg, (i, j) => j === 0 || j === n ? .72 : i === 1 ? 1.2 : 1)
    surface(sole, [collar(-10), collar(-16, 1)], () => 1.35)
  }
  const piping = boot ? rim ?? sole : trainer ? 0xc8c7bd : upper
  const opening = collar(1, boot ? 7 : 6)
  surface(piping, [opening, collar(4, 2), collar(2), boot ? collar(-11) : throat], i => i === 1 ? 1.45 : .87)
  surface(0x261e1b, [ankle(high - 48, 0, 0), collar(-19, 10), opening], i => i ? .65 : .23)
  if (boot) return

  // Follow each panel across the tongue. Include the diagonal of each
  // triangle pair so a slanted lace doesn't sink under the fabric.
  const cross = (f, skew) => {
    const points = []
    const stitch = (j, end, p) => top[end].map((x, a) =>
      throat[j][a] * (1 - p) + x * p + (a === 1 ? unit * 2.5 : 0))
    for (let j = 6; j <= 10; j++) {
      const p = f + (j - 8) * skew
      points.push(stitch(j, j, p))
      if (j < 10) points.push(stitch(j, j + 1, p / (1 - skew)))
    }
    return points
  }
  const lace = trainer ? 0xf6eedb : 0x7f6953
  for (let i = 0; i < 4; i++) {
    const f = .12 + i * .134, tilt = (i % 2 ? -1 : 1) * (trainer ? .025 : .012)
    surface(lace, [cross(f, tilt), cross(f + (trainer ? .048 : .034), tilt)])
  }
}

// Rise per slipper in a stack, allowing the soft piping to compress.
export const slipperRise = .064

export function pair(w, t, y, v, color, sole, more = {}) {
  const { out, k = 1 } = more
  for (const s of [-1, 1])
    shelfShoe(w, t + s * k * (out ? .05 : .011), y, v + s * k * (out ? 0 : .055), color, sole, s, more)
}

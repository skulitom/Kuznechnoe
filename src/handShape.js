// The joints of one right hand, held out flat and then bent for each thing it
// holds. X points to the little finger, Y along the fingers, and Z out of the
// back of the hand. The wrist is the origin. Metres.
const { atan2, cos, hypot, max, min, sin } = Math

// Where each finger starts, how far it leans to the side, the length of its
// three bones, and how thick it is in a woollen glove.
export const fingers = [
  { at: [-.0355, .094, 0], lean: .09, long: [.042, .028, .021], r: .0137 },
  { at: [-.0115, .098, 0], lean: .02, long: [.046, .031, .022], r: .0137 },
  { at: [.0125, .094, 0], lean: -.05, long: [.042, .029, .021], r: .0132 },
  { at: [.0355, .085, 0], lean: -.14, long: [.033, .023, .018], r: .0121 },
]
export const thumb = { at: [-.024, .024, -.008], lean: .6, long: [.044, .034, .023], r: .0158 }
export const digits = [...fingers, thumb]
for (const d of digits) {
  d.way = [-sin(d.lean), cos(d.lean), 0]
  // Bending turns the finger about this line, towards the palm.
  d.hinge = [-cos(d.lean), -sin(d.lean), 0]
  d.joints = [d.at]
  for (const l of d.long) d.joints.push(d.joints.at(-1).map((c, k) => c + d.way[k] * l))
}
// A soft slab from the wrist to the knuckles.
export const palm = { middle: [0, .056, 0], size: [.098, .1, .041], round: .0195 }
export const palmFace = -palm.size[2] / 2
export const palmBones = [-.028, 0, .028].map(x => ({ a: [x, .027, 0], d: [0, .058, 0], r: -palmFace }))

export function toBone({ a, d, r }, x, y, z) {
  const dx = x - a[0], dy = y - a[1], dz = z - a[2], l = d[0] * d[0] + d[1] * d[1] + d[2] * d[2]
  const t = l ? min(1, max(0, (dx * d[0] + dy * d[1] + dz * d[2]) / l)) : 0
  return Math.sqrt((dx - t * d[0]) ** 2 + (dy - t * d[1]) ** 2 + (dz - t * d[2]) ** 2) - r
}

// Turn a point about a line through `o` by an angle.
function turnAbout(p, o, axis, angle) {
  if (!angle) return p
  const c = cos(angle), s = sin(angle), [x, y, z] = [p[0] - o[0], p[1] - o[1], p[2] - o[2]], [u, v, w] = axis, k = (u * x + v * y + w * z) * (1 - c)
  p[0] = o[0] + x * c + (v * z - w * y) * s + u * k
  p[1] = o[1] + y * c + (w * x - u * z) * s + v * k
  p[2] = o[2] + z * c + (u * y - v * x) * s + w * k
  return p
}
const out = [0, 0, 1]
// The root of the thumb turns three ways at once. Written as one axis and angle.
function swing([across, forward, roll]) {
  let q = [0, 0, 0, 1]
  const times = (axis, angle) => {
    const s = sin(angle / 2), [a, b, c, d] = [axis[0] * s, axis[1] * s, axis[2] * s, cos(angle / 2)], [x, y, z, w] = q
    q = [d * x + a * w + b * z - c * y, d * y - a * z + b * w + c * x, d * z + a * y - b * x + c * w, d * w - a * x - b * y - c * z]
  }
  times(thumb.way, -roll)
  times(thumb.hinge, forward)
  times(out, across)
  const s = hypot(q[0], q[1], q[2])
  return s < 1e-9 ? { axis: out, angle: 0 } : { axis: [q[0] / s, q[1] / s, q[2] / s], angle: 2 * atan2(s, q[3]) }
}
// A pose has four angles for each finger: the bend at each of three joints and
// the turn to the side. The thumb has the three turns of its root and two bends.
export const makeReady = pose => ({ ...pose, root: swing(pose.thumb) })
// Move a point of the flat hand along with bone 0, 1 or 2 of a digit.
export function bendWith(p, digit, ready, bone) {
  const d = digits[digit], [k, l, m] = d.joints, bends = digit === 4 ? ready.thumb.slice(2) : ready.fingers[digit]
  if (bone > 1) turnAbout(p, m, d.hinge, bends[2])
  if (bone > 0) turnAbout(p, l, d.hinge, bends[1])
  if (digit === 4) return turnAbout(p, k, ready.root.axis, ready.root.angle)
  turnAbout(p, k, d.hinge, bends[0])
  return turnAbout(p, k, out, bends[3])
}
// Where the joints and the tip of a bent digit are, and its three bones.
export const posedJoints = (digit, ready) => digits[digit].joints.map((p, i) => bendWith([...p], digit, ready, i - 1))
export function posedDigit(digit, ready) {
  const at = posedJoints(digit, ready), { r } = digits[digit]
  return [0, 1, 2].map(i => ({ a: at[i], d: at[i + 1].map((c, k) => c - at[i][k]), r }))
}
// The middle of the pad at the end of a finger, and the way it faces.
export function padOf(digit, ready) {
  const d = digits[digit], [, , c] = d.joints, middle = c.map((v, k) => v + d.way[k] * d.long[2] * .6)
  const p = bendWith([middle[0], middle[1], middle[2] - d.r], digit, ready, 2), q = bendWith(middle, digit, ready, 2)
  return { at: p, face: p.map((v, k) => (v - q[k]) / d.r) }
}

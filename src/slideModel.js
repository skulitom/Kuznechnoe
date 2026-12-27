import { slideProfile } from './playgroundPlan.js'

// Both ladders have a worn nosing on each tread. The deck ends where
// the metal starts so neither surface comes up through the other.
export function slideSteps({ deck, steps, chute }, box, timber, tread, edge) {
  const [x, y, , width, h, depth] = deck
  const start = x - width / 2, end = chute[0][0]
  box((start + end) / 2, y - .016, 0, end - start, h - .032, depth, timber)
  const pitch = (end - start) / 5
  for (let i = 0; i < 5; i++)
    box(start + (i + .5) * pitch, y + h / 2 - .016, 0, pitch - .005, .032, depth, timber)
  for (const [u, v, w, length, rise, span] of steps) {
    box(u + .013, v, w, length - .026, rise, span, tread)
    box(u - (length - .026) / 2, v, w, .026, rise, span, edge)
  }
}

// Folded sheet, darker inside the bends and worn smooth down the centre.
// Retain the walk profile at every joint, including the height of the rolls.
export function slideChute({ chute, half, rim }, { local, on, box }, solid, rod, foot, { bed, shoulder, side, lip, frame }) {
  const thickness = .03
  // The turned edge of the tray covers the joint with the last board.
  const [start, top] = chute[0]
  const sheet = [[start - .03, top], ...chute]
  for (let j = 1; j < sheet.length; j++) {
    const [a, h] = sheet[j - 1], [b, y] = sheet[j]
    const strip = (l, r, height, paint) => solid.face([
      local(a, h + height, l), local(a, h + height, r),
      local(b, y + height, r), local(b, y + height, l),
    ], paint)
    const lane = half - .063
    strip(-lane, lane, 0, bed)
    strip(half, -half, -thickness, side)
    for (const s of [-1, 1]) {
      const z = s * half, roll = rim - .026
      strip(Math.min(z, s * lane), Math.max(z, s * lane), 0, shoulder)
      const left = local(a, h + roll, z), right = local(b, y + roll, z)
      solid.face([local(a, h - thickness, z), local(b, y - thickness, z), right, left], side)
      rod(left, right, .026, lip)
    }
  }
  const [u, v] = chute.at(-1)
  solid.face([
    local(u, v, half), local(u, v - thickness, half),
    local(u, v - thickness, -half), local(u, v, -half),
  ], lip)

  // The centre of the saddle bears on the underside of the chute. Keep
  // even the downhill corner and both legs below the sliding surface.
  const y = slideProfile(chute, foot) - thickness
  box(foot, y - .03, 0, .086, .06, 2 * half - .016, frame)
  for (const z of [half - .062, .062 - half])
    rod(on(foot, -.08, z), local(foot, y - .03, z), .038, frame)
}

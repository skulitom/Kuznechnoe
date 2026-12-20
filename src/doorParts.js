// The door image includes the backplates. Add the pieces that project
// from the steel leaf. All offsets below use the atlas crop in masonry.js.
export function doorParts(box, u, y, depth, span, height, style) {
  const left = style % 2 === 0
  const dir = left ? 1 : -1
  const x = u + ((dir * (97 - 128)) / 243.2) * span
  const v = y + height * 0.51
  const paint = style === 21 ? 0x827568 : 0x9b9688
  const rim = 0x494443
  for (const a of [-1, 1]) {
    box(u + a * span * 0.48, y + height * 0.5, depth + 0.018, 0.045, height, 0.069, rim)
    box(x, v + a * 0.112, depth + 0.044, 0.032, 0.032, 0.092, paint)
    box(x, v + a * 0.112, depth + 0.01, 0.069, 0.069, 0.025, rim)
    box(u + dir * span * 0.455, y + height * (0.5 + 0.32 * a), depth + 0.031, 0.042, 0.129, 0.056, paint)
  }
  box(x, v, depth + 0.085, 0.032, 0.254, 0.033, paint)
  box(x - 0.008, v, depth + 0.104, 0.008, 0.226, 0.006, 0xd2c5aa)
  box(u, y + height - 0.016, depth + 0.017, span, 0.072, 0.069, rim)
  box(u, y + 0.027, depth + 0.014, span, 0.054, 0.053, 0x6d6357)
  const intercom = u - (dir * span * 80) / 243.2
  box(intercom, y + height * 0.677, depth + 0.036, 0.164, 0.021, 0.094, 0x4a4947)
}

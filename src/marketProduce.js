import * as T from 'three'

// Stem, skin and fruit all go into the same shopping selection.
const varieties = [
  ['aport', 0xb73823, 0xd65c2e],
  ['mandarin', 0xe87412, 0xffa327],
  ['semerenko', 0x79a338, 0xb7c956],
  ['lemon', 0xe9b425, 0xffdf4a],
  ['onion', 0xb87538, 0xe5b474],
  ['tomato', 0xbf291f, 0xec4723],
  ['potato', 0xa2764d, 0xd7aa6c],
  ['cucumber', 0x255331, 0x659237],
]

function piece({ produce, cylinder, box }, id, x, y, d, r, skin, tilt, roll) {
  const stem = (height, radius, length, color) =>
    cylinder(x - height * roll, y + height, d - height * tilt, radius, length, color, tilt, roll)
  switch (id) {
    case 'aport':
    case 'semerenko':
      produce(x, y, d, r, r * 0.95, r * 1.02, skin, tilt, roll)
      stem(r, 0.003, 0.022, 0x55371e)
      if (roll > 0.19) produce(x - r * roll + 0.011, y + r + 0.005, d - r * tilt,
        0.018, 0.003, 0.008, 0x51632b, tilt, -0.31)
      break
    case 'mandarin':
      produce(x, y, d, r, r * 0.84, r, skin, tilt, roll)
      stem(r * 0.81, 0.007, 0.004, 0x65682f)
      break
    case 'lemon':
      produce(x, y, d, r * 0.87, r * 0.83, r * 1.13, skin, tilt, roll)
      produce(x, y + tilt * r, d + r * 1.09, 0.012, 0.012, 0.014, skin, tilt)
      break
    case 'onion':
      produce(x, y, d, r, r * 0.95, r, skin, tilt, roll)
      produce(x - r * roll, y + r * 0.84, d - r * tilt, r * 0.32, r * 0.34, r * 0.32, skin, tilt, roll)
      stem(r * 1.21, 0.006, 0.022, 0xc49555)
      break
    case 'tomato':
      produce(x, y, d, r, r * 0.83, r, skin, tilt, roll)
      stem(r * 0.85, 0.005, 0.014, 0x476220)
      for (let k = 0; k < 3; k++)
        box(x - r * roll * 0.8, y + r * 0.79, d - r * tilt * 0.8,
          0.045, 0.005, 0.008, 0x547029, k * Math.PI / 3 + roll, tilt, roll)
      break
    case 'potato':
      produce(x, y, d, r * 1.1, r * 0.78, r * 0.94, skin, tilt, roll * 1.6)
      for (const side of [-1, 1])
        cylinder(x + side * r * 0.49, y + r * (0.64 + side * roll * 0.52), d + tilt * r,
          0.003, 0.007, 0x7f5837)
      break
    case 'cucumber':
      produce(x, y, d, r * 1.96, r * 0.57, r * 0.56, skin, tilt, roll * 0.44)
      cylinder(x + r * 1.95, y + r * roll * 0.86, d, 0.005, 0.014, 0x93a354, 0, 1.57)
  }
}

// Two banks of sloping, stackable crates. Preserve five draws per item
// from the shop's random stream so changing a crop won't reshuffle the aisles.
export function produceIsland({ x, d, width, depth }, parts, classics, offered, random) {
  const { box } = parts
  box(x, 0.372, d, width - 0.09, 0.384, depth - 0.12, 0x222b26)
  box(x, 0.563, d, width, 0.071, depth, 0x416f37)
  box(x, 0.601, d, width, 0.015, depth, 0xa0b978)
  const pitch = (width - 0.04) / 4
  for (let i = 0; i < 4; i++)
    for (const side of [-1, 1]) {
      const cx = x + (i - 1.5) * pitch
      const [id, dark, light] = varieties[(i + (side < 0 ? 4 : 0) + (x > 10 ? 2 : 0)) % 8]
      const lo = new T.Color(dark), hi = new T.Color(light)
      const rail = (u, h, v, w, t, l, color, slope = 0) =>
        box(cx + u, h, d + side * v, w, t, l, color, 0, -side * slope)
      const rim = i % 2 ? 0x446844 : 0x375b3d
      rail(0, 0.711, 0.357, pitch - 0.032, 0.193, 0.683, 0x1b3024)
      rail(0, 0.82, 0.357, pitch - 0.03, 0.061, 0.669, 0x263929, 0.14)
      for (const k of [-1, 1]) {
        rail(k * (pitch / 2 - 0.021), 0.829, 0.357, 0.023, 0.132, 0.69, rim, 0.14)
        rail(k * (pitch / 2 - 0.021), 0.9, 0.357, 0.035, 0.014, 0.696, 0x5b7c4b, 0.14)
      }
      for (let k = 0; k < 4; k++)
        rail(0, 0.64 + k * 0.048, 0.701, pitch - 0.024, 0.021, 0.021, rim)
      for (let k = -4; k <= 4; k++)
        rail(k * (pitch - 0.057) / 8, 0.722, 0.707, 0.017, 0.212, 0.02, rim)
      rail(0, 0.834, 0.701, pitch - 0.011, 0.027, 0.045, 0x577d50)
      rail(0, 0.919, 0.018, pitch - 0.02, 0.082, 0.026, rim)

      for (let a = 0; a < 5; a++)
        for (let b = 0; b < 6; b++) {
          const r = 0.051 + random() * 0.011
          const skin = lo.clone().lerp(hi, random())
          const roll = (random() - 0.5) * 0.7, tilt = (random() - 0.5) * 0.74
          // Lay the long cucumbers in pairs in the space of two round fruit.
          const long = id === 'cucumber'
          const row = (side === -1 ? a : 4 - a) + (long ? (b % 2 - 0.5) * 0.5 : 0)
          const along = long ? (Math.floor(b / 2) - 1) / 3 : (b - 2.5 + (a % 2 - 0.5) * 0.31) / 6
          const px = cx + along * (pitch - 0.07) + roll * 0.045
          const offset = 0.598 - row * 0.12 + tilt * 0.046
          const pd = d + side * offset
          const surface = 0.851 - (offset - 0.357) * 0.14
          const bottom = surface - random() * 0.011
          const h = r * (long ? 0.57 : 0.83)
          const size = long ? [4 * r, 2 * h, 2 * h]
            : [2 * r, id === 'onion' ? 2.3 * r : 2 * r, id === 'lemon' ? 2.4 * r : 2 * r]
          // Aim between rounded sides and stems without hitting the
          // empty corner of the next fruit's box.
          offered(id, [px, bottom, pd], size,
            () => piece(parts, id, px, bottom + h, pd, r, skin, tilt, roll), { open: true, loose: true })
        }
      // Clip a double-sided card to the outer lip.
      rail(0, 0.884, 0.704, 0.028, 0.097, 0.023, 0x303732)
      rail(0, 0.849, 0.704, 0.055, 0.033, 0.052, 0x343e39)
      rail(0, 0.972, 0.704, 0.262, 0.106, 0.015, 0x25442a)
      for (const face of [-1, 1])
        classics.ticket(id, cx, 0.972, d + side * (0.704 + face * 0.009), 0.246, 0.087, 0, side * face)
    }
}

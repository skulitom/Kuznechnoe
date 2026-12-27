import { basketRack } from './marketPlan.js'

// The doors face into the shop, so their numbers run right to left in local X.
export function lockers({ box, cylinder, label }, { print, locker }) {
  const metal = 0x838c86, graphite = 0x303835
  box(5.51, 0.089, 0.307, 2.94, 0.148, 0.255, graphite)
  box(5.51, 1.055, 0.295, 2.985, 1.816, 0.264, 0x636d63)
  box(5.51, 1.976, 0.311, 3.001, 0.032, 0.305, metal)
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 4; j++) {
      const x = 4.23 + i * 0.427, y = 0.384 + j * 0.443
      const n = (4 - j) * 7 - i, green = j === 2
      box(x, y, 0.438, 0.417, 0.434, 0.034, green ? 0x9fb561 : 0xc9ccbe)
      label(print, x - 0.117, y + 0.144, 0.457, 0.125, 0.061, 0, 1, locker(n))
      for (const h of [-0.144, 0.144])
        box(x - 0.201, y + h, 0.456, 0.012, 0.049, 0.012, metal)
      // Pressed louvres with a dark slot under each folded rim.
      for (const h of [-0.165, -0.137, -0.109]) {
        box(x, y + h, 0.456, 0.171, 0.009, 0.003, green ? 0x47602d : 0x686d62)
        box(x, y + h + 0.006, 0.46, 0.174, 0.008, 0.01, green ? 0xbbcd7c : 0xdfe0d6, 0, -0.45)
      }
      const lock = x + 0.146
      cylinder(lock, y, 0.462, 0.029, 0.014, graphite, Math.PI / 2)
      cylinder(lock, y, 0.472, 0.019, 0.009, 0xc6c9c2, Math.PI / 2)
      box(lock, y, 0.478, 0.004, 0.021, 0.004, graphite)
      if (n % 5 !== 1 && n % 7 !== 3) {
        const tilt = Math.sin(n * 11) * 0.32
        box(lock, y, 0.489, 0.006, 0.014, 0.027, metal)
        box(lock, y - 0.017, 0.502, 0.006, 0.043, 0.009, 0xb6b9b2)
        const tag = lock + 0.028 * Math.sin(tilt)
        box(tag, y - 0.063, 0.503, 0.036, 0.064, 0.008, green ? 0x1c5341 : 0xad2932, 0, 0, tilt)
        label(print, tag, y - 0.065, 0.508, 0.031, 0.017, 0, 1, locker(n))
      }
    }
}

// The floor slopes up from the vestibule. The racks sit on little castors
// with two upright guides, the baskets nested with their handles folded flat.
export function baskets({ box, cylinder }, { x, d }, floorHeight) {
  const dark = 0x2f3030, steel = 0x909798
  const { offset, halfWidth, tube, depth } = basketRack
  for (const z of [d - offset, d + offset]) {
    const base = floorHeight(z) + 0.123
    box(x, base, z, 0.563, 0.043, depth, dark)
    for (const s of [-1, 1]) {
      for (const t of [-1, 1]) {
        const front = z + 0.15 * t, h = floorHeight(front) + 0.041
        box(x + s * 0.214, h + 0.039, front, 0.027, 0.063, 0.053, steel)
        cylinder(x + s * 0.214, h, front, 0.041, 0.034, dark, 0, Math.PI / 2)
        cylinder(x + s * 0.214, h, front, 0.014, 0.039, steel, 0, Math.PI / 2)
      }
      cylinder(x + s * halfWidth, base + 0.26, z, tube, 0.56, steel)
    }
    const count = z < d ? 11 : 9
    const top = base + 0.204 + count * 0.052
    // A shallow reveal under each lip keeps the stacked rims distinct.
    box(x, (base + top) / 2 - 0.07, z, 0.468, top - base - 0.14, 0.344, 0x751522)
    for (let k = 0; k < count; k++) {
      const y = top - 0.165 - k * 0.052
      box(x, y, z, 0.514, 0.041, 0.391, k % 3 ? 0xc6222f : 0xa81d2b)
      box(x, y + 0.017, z, 0.541, 0.013, 0.417, 0xeb3840)
    }
    box(x, top - 0.151, z, 0.502, 0.012, 0.381, 0x9f202b)
    for (let k = -5; k <= 5; k++)
      box(x + k * 0.041, top - 0.143, z, 0.025, 0.004, 0.328, 0x711822)
    for (const s of [-1, 1]) {
      // Open lattice, thickened rim and two U-shaped handles.
      for (let k = -6; k <= 6; k++)
        box(x + k * 0.041, top - 0.075, z + s * 0.19, 0.015, 0.149, 0.013, 0xc52030)
      for (let k = -4; k <= 4; k++)
        box(x + s * 0.246, top - 0.074, z + k * 0.042, 0.013, 0.149, 0.016, 0xc52030)
      for (const h of [-0.075, 0]) {
        box(x, top + h, z + s * 0.19, 0.515, 0.022, 0.023, 0xe7353e)
        box(x + s * 0.246, top + h, z, 0.023, 0.022, 0.378, 0xe7353e)
      }
      box(x + s * 0.243, top + 0.023, z, 0.028, 0.024, 0.408, dark)
      box(x + s * 0.243, top + 0.023, z, 0.035, 0.031, 0.152, 0x404042)
      box(x, top + 0.02, z + s * 0.193, 0.479, 0.018, 0.018, dark)
      cylinder(x, top + 0.004, z + s * 0.199, 0.021, 0.02, dark, Math.PI / 2)
    }
  }
}

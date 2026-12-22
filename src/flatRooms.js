import { prints } from './flatTextiles.js'
import { furniture } from './flatPlan.js'

const walnut = 0x653828,
  oak = 0x995735,
  honey = 0xbc804c,
  bronze = 0xc19358,
  milk = 0xfffcf5,
  pearl = 0xe6e3dd,
  nickel = 0x96999b,
  ink = 0x28232a
const half = Math.PI / 2
const bindings = [0xa63e35, 0x517870, 0xe3c393, 0x494456, 0x957554, 0xe4dbbb, 0x8c5639]

function slippers({ oval }, x, d, c) {
  for (const side of [-1, 1]) {
    const z = d + side * 0.076
    oval(x, 0.043, z, 0.137, 0.026, 0.061, 0x342624)
    oval(x, 0.062, z, 0.132, 0.023, 0.057, c)
    oval(x - 0.053, 0.086, z, 0.086, 0.05, 0.06, c)
    oval(x + 0.042, 0.078, z, 0.055, 0.012, 0.042, ink)
  }
}

export function entrance(kit) {
  const { box, rod, cylinder, oval, face, top } = kit
  top('runner', 3.095, 0.014, 0.166, 5.81, 1.075)
  box(0.51, 0.021, 0.025, 0.72, 0.011, 1.01, 0x564538)
  slippers(kit, 0.528, 0.317, 0x414e6a)
  box(0.436, 0.458, 1.109, 0.412, 0.081, 0.358, 0x9ba7ac)
  for (const x of [0.28, 0.59])
    for (const d of [0.981, 1.235]) {
      cylinder(x, 0.226, d, 0.023, 0.412, walnut)
      for (const y of [0.074, 0.342, 0.39]) oval(x, y, d, 0.032, 0.047, 0.032, walnut)
    }
  slippers(kit, 0.436, 1.108, pearl)
  oval(0.422, 0.538, 1.089, 0.042, 0.042, 0.042, 0xff681b)
  // Surface cable, switch, chime, key clock and pegs.
  box(0.166, 1.306, 0.83, 0.026, 2.58, 0.032, pearl)
  box(0.181, 1.44, 0.675, 0.037, 0.092, 0.092, pearl)
  box(0.201, 1.44, 0.675, 0.015, 0.073, 0.068, milk)
  box(0.179, 2.283, 0.657, 0.048, 0.184, 0.102, honey)
  cylinder(0.213, 2.242, 0.657, 0.046, 0.035, 0x8abc88, 0, half)
  box(0.176, 2.429, 0.657, 0.032, 0.07, 0.105, pearl)
  oval(0.211, 2.435, 0.66, 0.075, 0.062, 0.064, 0xfffdda)
  box(0.79, 2.353, -0.532, 0.174, 0.282, 0.035, oak)
  cylinder(0.79, 2.426, -0.504, 0.092, 0.041, honey, half)
  cylinder(0.79, 2.426, -0.48, 0.07, 0.011, pearl, half)
  rod(0.79, 2.426, -0.471, 0.032, 0.012, 0, 0.004, ink)
  rod(0.79, 2.426, -0.471, -0.007, 0.049, 0, 0.004, ink)
  for (const x of [0.763, 0.82]) {
    cylinder(x, 2.186, -0.492, 0.008, 0.097, nickel)
    box(x, 2.139, -0.492, 0.026, 0.016, 0.011, bronze)
  }
  // Open hall tree. Coats and shelves run along the wall opposite the lounge.
  box(1.553, 2.256, -0.529, 0.929, 0.454, 0.056, walnut)
  for (const y of [0.075, 0.289, 0.48, 2.04, 2.443]) box(1.553, y, -0.423, 0.94, 0.042, 0.294, oak)
  for (const x of [1.103, 1.692, 2.006]) box(x, 1.243, -0.422, 0.043, 2.411, 0.286, walnut)
  for (const [i, x] of [1.26, 1.535].entries()) {
    box(x, 1.25, -0.526, 0.109, 1.518, 0.055, oak)
    rod(x, 1.9, -0.49, 0, 0.025, 0.13, 0.009, bronze)
    const c = [0x222634, 0x66573c][i]
    const short = i === 0
    const end = short ? 0.93 : 0.58
    const mid = (end + 1.737) / 2
    box(x, mid, -0.394, 0.218, 1.737 - end, 0.134, c)
    for (let k = 0; k < 8; k++) oval(x, end + 0.073 + (k * (1.67 - end)) / 7, -0.37, 0.128, 0.096, 0.069, c)
    for (const s of [-1, 1]) oval(x + s * 0.107, 1.405, -0.371, 0.045, 0.332, 0.081, c, 0, s * 0.102)
    oval(x, 1.721, -0.401, 0.11, 0.098, 0.096, c)
    oval(x, 1.812, -0.414, 0.091, 0.119, 0.108, short ? 0xd0baa3 : c)
    box(x, mid, -0.293, 0.009, 1.737 - end, 0.009, nickel)
  }
  for (const [y, x, c] of [
    [0.352, 1.226, pearl],
    [0.134, 1.421, 0x394a3e],
    [0.351, 1.522, 0x50546b],
  ]) {
    for (const s of [-1, 1]) oval(x + 0.059 * s, y, -0.38, 0.056, 0.042, 0.106, c)
  }
  const basket = (x, y, c) => {
    box(x, y, -0.411, 0.247, 0.141, 0.21, c)
    box(x, y + 0.077, -0.411, 0.268, 0.02, 0.229, c)
    for (let i = 0; i < 12; i++) box(x - 0.11 + i * 0.02, y, -0.304, 0.01, 0.089, 0.005, 0x23314a)
    box(x, y + 0.101, -0.41, 0.17, 0.036, 0.145, pearl, 0.1, 0, 0.074)
  }
  basket(1.341, 2.134, 0x358eca)
  basket(1.849, 0.904, 0x634471)
  box(1.849, 0.408, -0.41, 0.27, 0.756, 0.281, walnut)
  for (const [y, h] of [
    [0.304, 0.48],
    [0.679, 0.22],
  ]) {
    face('cherry', 1.849, y, -0.265, 0.264, h, 0, 1)
    box(1.849, y + 0.038, -0.245, 0.134, 0.016, 0.02, bronze)
  }
  box(1.849, 1.531, -0.529, 0.27, 0.949, 0.025, 0x94a09d)
  for (const y of [1.046, 0.801]) box(1.849, y, -0.424, 0.291, 0.031, 0.306, oak)
  for (let i = 0; i < 4; i++) cylinder(1.75 + i * 0.062, 1.114, -0.439, 0.02, 0.099, i % 2 ? 0x593326 : milk)

  // End cupboard, built-in side locker and a folded clothes airer.
  box(6.158, 1.27, 0.187, 0.308, 2.534, 1.466, 0xe3dbc8)
  box(5.988, 1.063, 0.18, 0.048, 2.083, 0.717, pearl)
  for (const d of [-0.209, 0.569]) box(5.978, 1.069, d, 0.068, 2.125, 0.05, milk)
  box(5.979, 2.116, 0.18, 0.067, 0.069, 0.829, milk)
  box(5.95, 1.016, -0.113, 0.023, 0.118, 0.04, nickel)
  box(5.912, 1.017, -0.057, 0.042, 0.022, 0.158, 0x615749)
  for (const [y, h] of [
    [1.053, 2.045],
    [2.337, 0.473],
  ]) {
    box(3.653, y, -0.552, 0.857, h, 0.048, pearl)
    box(3.391, y - 0.049, -0.512, 0.036, 0.034, 0.039, nickel)
  }
  for (const x of [3.231, 4.075]) box(x, 1.313, -0.512, 0.036, 2.59, 0.051, milk)
  for (const x of [2.508, 3.062]) {
    box(x, 1.55, 1.39, 0.357, 0.465, 0.029, honey)
    face(x < 3 ? 'painting' : 'spire', x, 1.55, 1.369, 0.316, 0.423, 0, -1)
  }
  for (const [d, c] of [
    [0.743, nickel],
    [0.795, 0x272a46],
  ]) {
    for (const x of [5.297, 5.684]) rod(x, 0.023, d, 0.146, 1.318, 0.085, 0.014, c)
    for (let i = 0; i <= 9; i++)
      rod(5.297 + i * 0.016, 0.045 + i * 0.144, d + i * 0.009, 0.388, 0, 0, i === 9 ? 0.014 : 0.005, c)
  }
}

function chair({ box }, name, across, fabric, facing = 1) {
  const [l, a, r, b] = furniture[name],
    x = (l + r) / 2,
    d = (a + b) / 2
  const at = (u, v, y, w, h, t, c) =>
    across ? box(x + u, y, d + v, w, h, t, c) : box(x - v, y, d + u * facing, t, h, w, c)
  for (const s of [-1, 1]) for (const t of [-1, 1]) at(s * 0.174, t * 0.162, 0.214, 0.034, 0.421, 0.035, oak)
  at(0, 0, 0.407, 0.438, 0.056, 0.405, oak)
  at(0, 0, 0.462, 0.41, 0.067, 0.389, fabric)
  for (let i = -2; i <= 2; i++) at(-0.184, i * 0.086, 0.674, 0.021, 0.487, 0.028, oak)
  at(-0.184, 0, 0.922, 0.036, 0.08, 0.46, oak)
}

function deskLamp({ cylinder, rod, oval }, x, y, d, color, side = 1) {
  cylinder(x, y + 0.014, d, 0.088, 0.025, ink)
  oval(x, y + 0.033, d, 0.087, 0.019, 0.087, color)
  rod(x, y + 0.04, d, 0.055 * side, 0.232, 0, 0.009, nickel)
  rod(x + 0.055 * side, y + 0.272, d, -0.135 * side, 0.054, 0.016, 0.011, nickel)
  oval(x - 0.081 * side, y + 0.303, d + 0.017, 0.07, 0.085, 0.067, color, 0, -side * 0.26)
  cylinder(x - 0.091 * side, y + 0.25, d + 0.017, 0.068, 0.016, nickel, 0, -side * 0.26)
}

function homework(kit) {
  const { box, top, rod } = kit
  const x = 2.806,
    d = 3.868
  box(x, 0.753, d, 0.66, 0.065, 1.24, honey)
  box(x, 0.688, d, 0.559, 0.093, 1.146, oak)
  for (const u of [2.552, 3.056]) for (const z of [3.344, 4.392]) box(u, 0.326, z, 0.057, 0.634, 0.057, oak)
  chair(kit, 'spindle', true, 0x555360)
  chair(kit, 'sideChair', false, 0x7f6551)
  deskLamp(kit, 3.006, 0.788, 4.269, 0x40bace)
  for (let i = 0; i < 10; i++)
    box(
      2.75 + 0.022 * Math.sin(i),
      0.791 + i * 0.005,
      4 + 0.023 * Math.cos(i),
      0.315,
      0.004,
      0.22,
      i % 3 ? milk : pearl,
      0.16 * Math.sin(2 * i),
    )
  for (let i = 0; i < 10; i++) box(2.726 + 0.015 * i, 0.839, 4, 0.002, 0.002, 0.145, 0xb9bdc6)
  rod(2.674, 0.793, 3.821, 0.147, 0, 0.023, 0.006, 0x24835e)
  for (const [z, name, y] of [
    [3.684, 'geometry', 0.788],
    [3.438, 'algebra', 0.819],
  ]) {
    if (y > 0.8) box(2.764, 0.802, z, 0.293, 0.029, 0.204, 0x66437b)
    box(2.764, y + 0.011, z, 0.285, 0.021, 0.19, pearl)
    top(name, 2.764, y + 0.024, z, 0.291, 0.198)
  }
  box(3.022, 0.83, 3.775, 0.162, 0.083, 0.209, 0x4aa339)
  for (let i = 0; i < 9; i++) box(2.938, 0.827, 3.689 + i * 0.021, 0.008, 0.054, 0.012, 0x225622)
  for (let i = 0; i < 5; i++) box(3.024, 0.874, 3.7 + i * 0.035, 0.122, 0.019, 0.017, bindings[i], 0, 0, i * 0.09)
  box(3.152, 1.021, 4.364, 0.03, 0.089, 0.233, milk)
  rod(3.128, 1.021, 4.32, -0.156, -0.236, 0.031, 0.005, ink)
}

function glassware({ box, oval, cylinder, face, label, glass }) {
  const x = 2.608
  box(x, 1.14, 1.558, 1.047, 2.23, 0.04, walnut)
  for (const u of [2.102, 2.604, 3.109]) box(u, 1.15, 1.731, 0.043, 2.26, 0.388, oak)
  for (const y of [0.504, 0.891, 1.26, 1.648, 1.98, 2.25]) box(x, y, 1.73, 1.057, 0.03, 0.402, oak)
  for (const u of [2.351, 2.86]) {
    for (const [y, h] of [
      [0.278, 0.426],
      [2.116, 0.252],
    ]) {
      box(u, y, 1.731, 0.459, h, 0.368, walnut)
      face('cherry', u, y, 1.92, 0.454, h, 0, 1)
    }
    label(glass, u, 1.072, 1.921, 0.449, 1.094, 0, 1)
    for (const y of [0.548, 0.914, 1.289])
      for (let j = 0; j < 4; j++) {
        const a = u - 0.16 + j * 0.105,
          h = 0.075 + (j % 3) * 0.025
        cylinder(a, y, 1.783, 0.042, 0.012, 0xa4adac)
        cylinder(a, y + h / 2, 1.783, 0.006, h, 0xcfdfdd)
        oval(a, y + h + 0.062, 1.783, 0.049, 0.074, 0.049, j % 2 ? 0xb7ccd0 : 0xafa298)
        cylinder(a, y + h + 0.114, 1.783, 0.041, 0.009, 0xede5da)
      }
  }
  // Small toy lamb, nutcracker and the green LED clock by the doorway.
  for (const x of [2.245, 2.36]) cylinder(x, 1.698, 1.808, 0.017, 0.068, walnut)
  oval(2.303, 1.754, 1.78, 0.098, 0.103, 0.083, milk)
  oval(2.303, 1.815, 1.85, 0.073, 0.079, 0.045, 0xc4a178)
  for (const s of [-1, 1]) {
    oval(2.303 + 0.021 * s, 1.828, 1.894, 0.007, 0.01, 0.006, ink)
    oval(2.303 + 0.068 * s, 1.869, 1.852, 0.039, 0.022, 0.02, milk)
  }
  cylinder(2.853, 1.741, 1.743, 0.057, 0.15, 0xae332a)
  oval(2.853, 1.846, 1.743, 0.048, 0.051, 0.046, 0xffd6b2)
  cylinder(2.853, 1.919, 1.743, 0.052, 0.083, ink)
  box(2.306, 0.571, 1.925, 0.196, 0.084, 0.072, ink)
  face('digits', 2.306, 0.571, 1.965, 0.171, 0.069, 0, 1)
}

function sittingArea(kit, plant) {
  const { box, rod, face, top, oval, cylinder } = kit
  const c = 0xc5a786,
    edge = 0xaa8662
  for (const name of ['armchair', 'sofa', 'returnSeat']) {
    const [l, a, r, b] = furniture[name],
      x = (l + r) / 2,
      d = (a + b) / 2,
      w = r - l,
      len = b - a
    box(x, 0.233, d, w - 0.021, 0.343, len - 0.015, edge)
    box(x, 0.412, d, w, 0.143, len, c)
    top('tapestry', x, 0.486, d, w - 0.005, len - 0.005)
    const end = name === 'returnSeat'
    if (!end) {
      box(l + 0.096, 0.701, d, 0.185, 0.547, len, c)
      face('tapestry', l + 0.192, 0.714, d, len, 0.504, 1, 0)
      for (let i = 0; i < len / 0.16; i++)
        for (const h of [0.654, 0.845]) oval(l + 0.192, h, a + 0.069 + i * 0.16, 0.009, 0.018, 0.017, edge)
      cylinder(l + 0.093, 0.978, d, 0.093, len, c, half)
      for (const z of name === 'sofa' ? [a + 0.076] : [a + 0.074, b - 0.074]) {
        box(x, 0.537, z, w - 0.016, 0.419, 0.144, edge)
        cylinder(x, 0.751, z, 0.074, w, c, 0, half)
      }
    }
    if (name !== 'armchair') {
      box(x, 0.708, 7.556, w, 0.56, 0.174, c)
      face('tapestry', x, 0.718, 7.466, w - 0.002, 0.478, 0, -1)
      cylinder(x, 0.981, 7.556, 0.087, w, c, 0, half)
    }
  }
  box(-0.095, 0.497, 6.053, 0.609, 0.025, 1.217, 0x90bde7)
  top('quilt', -0.093, 0.513, 6.05, 0.607, 1.214, 0x91cfff)
  box(0.23, 0.391, 6.053, 0.021, 0.254, 1.208, 0x81a6c9)
  box(-0.055, 0.666, 7.222, 0.472, 0.361, 0.152, 0x3d3737, 0, -0.093)
  face('kitten', -0.055, 0.668, 7.126, 0.449, 0.32, 0, -1)
  box(0.712, 0.507, 7.093, 0.069, 0.034, 0.179, ink, 0.21)
  // Elliptical tea trolley with a shelf, remote and glass.
  for (const y of [0.126, 0.36, 0.601]) {
    oval(0.864, y, 6.148, 0.274, 0.035, 0.368, walnut)
    if (y < 0.5)
      for (let i = 0; i < 3; i++) box(0.87, y + 0.049 + 0.033 * i, 6.135, 0.219, 0.029, 0.228, bindings[i], 0.12 * i)
  }
  for (const s of [-1, 1]) cylinder(0.863, 0.311, 6.15 + s * 0.265, 0.033, 0.556, oak)
  box(0.866, 0.639, 6.234, 0.226, 0.004, 0.244, 0xbec767)
  cylinder(0.955, 0.697, 6.181, 0.039, 0.117, 0xb1ae9a)
  box(0.829, 0.657, 6.192, 0.063, 0.026, 0.169, ink, -0.22)
  // Flat television across from the corner sofa, above a low media unit.
  box(3.124, 1.476, 6.572, 0.063, 0.728, 1.284, ink)
  box(3.089, 1.48, 6.572, 0.012, 0.676, 1.243, 0x21232a)
  box(3.075, 1.131, 6.071, 0.005, 0.006, 0.012, 0xec5142)
  rod(3.125, 1.123, 6.467, 0, -0.529, 0.094, 0.006, ink)
  for (const y of [0.113, 0.717]) {
    box(2.964, y, 6.51, 0.351, 0.048, 1.088, walnut)
    oval(2.943, y, 6.511, 0.227, 0.034, 0.542, walnut)
  }
  for (const z of [5.992, 6.251, 6.758, 7.024]) box(2.967, 0.411, z, 0.336, 0.58, 0.032, oak)
  for (let i = 0; i < 5; i++) {
    box(2.979, 0.215, 6.021 + 0.039 * i, 0.246, 0.151, 0.034, bindings[i])
    box(2.956, 0.43 + 0.051 * i, 6.514, 0.329, 0.044, 0.419, i % 2 ? ink : 0x594f46)
  }
  plant(kit, 2.969, 0.751, 6.893, 0.325)
  oval(2.929, 0.837, 6.327, 0.061, 0.096, 0.078, 0x6696b2)
  for (const s of [-1, 1]) rod(2.974, 0.752, 6.339, 0, 0.165, 0.078 * s, 0.01, bronze)
  // Ceiling light with three shallow opal shades.
  cylinder(1.25, 2.571, 4.67, 0.022, 0.215, bronze)
  cylinder(1.25, 2.61, 4.67, 0.106, 0.064, oak)
  for (let j = 0; j < 3; j++) {
    const x = 0.274 * Math.cos(j * 2.094),
      z = 0.274 * Math.sin(j * 2.094)
    rod(1.25, 2.483, 4.67, x, 0.049, z, 0.018, bronze)
    cylinder(1.25 + x, 2.473, 4.67 + z, 0.036, 0.112, bronze)
    oval(1.25 + x, 2.392, 4.67 + z, 0.142, 0.077, 0.142, milk)
    oval(1.25 + x, 2.339, 4.67 + z, 0.074, 0.062, 0.074, 0xfff8b7)
  }
}

export function livingRoom(kit, plant) {
  const { box, face, top } = kit
  top('flowers', 1.234, 0.012, 4.818, 3.482, 5.351)
  glassware(kit)
  homework(kit)
  sittingArea(kit, plant)
  box(-0.405, 1.097, 4.28, 0.362, 2.14, 1.671, walnut)
  for (const y of [0.302, 2.016]) for (const d of [3.854, 4.702]) face('cherry', -0.218, y, d, 0.816, 0.317, 1, 0)
  for (const y of [0.565, 0.977, 1.389, 1.797]) box(-0.379, y, 4.279, 0.417, 0.039, 1.72, oak)
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 23; i++) {
      const h = 0.22 + 0.078 * Math.sin(i * 3.73 + j) ** 2
      box(-0.21, 0.587 + j * 0.412 + h / 2, 3.525 + i * 0.068, 0.053, h, 0.062, bindings[(i + 3 * j) % 7])
    }
  box(-0.175, 1.12, 4.298, 0.019, 0.842, 1.017, bronze)
  face('painting', -0.162, 1.12, 4.298, 0.96, 0.781, 1, 0)
}

// A fitted blanket with a softly rounded drop, a free hem and a raised
// pillow end. Use the same UVs around the edge so the design rolls over it.
function blanket(kit, name, motif, across) {
  const [l, a, r, b] = furniture[name]
  const width = across ? b - a : r - l,
    length = across ? r - l : b - a
  const at = (u, v, y) => (across ? [l + v, y, a + u] : [l + u, y, b - v])
  const strip = [
    [-0.017, 0.303, 0],
    [-0.02, 0.435, 0.072],
    [0.009, 0.487, 0.114],
    [0.078, 0.51, 0.155],
    [width * 0.45, 0.504, 0.45],
    [width - 0.075, 0.504, 0.815],
    [width - 0.017, 0.48, 0.874],
    [width + 0.005, 0.43, 0.917],
    [width + 0.012, 0.259, 1],
  ]
  const edge = (i, j) => {
    const [u, y] = strip[i]
    const v = (j * length) / 20
    const wave = Math.sin(j * 1.73 + i) * 0.008 + Math.cos(j * 0.842) * 0.011
    return at(u + (i === 0 || i === 8 ? wave : 0), v, y + wave + Math.max(0, 0.11 - v * 0.31))
  }
  const [x, y, w, h] = prints[motif]
  for (let j = 0; j < 20; j++)
    for (let i = 0; i < strip.length - 1; i++) {
      const u = strip[i][2],
        v = strip[i + 1][2]
      kit.panel(
        kit.fabric,
        [edge(i, j + 1), edge(i + 1, j + 1), edge(i + 1, j), edge(i, j)],
        [x + u * w, y + (j * h) / 20, w * (v - u), h / 20],
      )
    }
}

export function bedrooms(kit, plant) {
  const { box, face, top, oval, cylinder, rod } = kit
  // Bed opposite the doorway from the lounge. Keep Nyusha's sleeping
  // place clear and the balcony accessible between chair and bed.
  top('kilim', 4.823, 0.014, 5.405, 2.789, 2.442)
  box(5.743, 0.239, 5.36, 1.055, 0.401, 1.983, oak)
  box(5.743, 0.443, 5.36, 1.054, 0.085, 1.978, pearl)
  blanket(kit, 'catBed', 'crochet', false)
  for (let i = 0; i < 2; i++) {
    oval(5.735, 0.593 + 0.112 * i, 6.139, 0.45, 0.087, 0.204, i ? milk : 0xd5b88d)
    for (let j = 0; j < 4; j++)
      box(6.207, 0.625 + 0.093 * i, 4.771 + j * 0.113, 0.11, 0.092, 0.107, (i + j) % 2 ? walnut : honey)
  }
  box(3.511, 0.384, 6.363, 0.438, 0.49, 0.717, walnut)
  for (const u of [3.364, 3.657]) for (const z of [6.083, 6.631]) cylinder(u, 0.089, z, 0.024, 0.153, walnut)
  box(3.52, 0.642, 6.361, 0.46, 0.032, 0.744, oak)
  face('cherry', 3.735, 0.379, 6.355, 0.651, 0.428, 1, 0)
  box(3.553, 0.683, 6.273, 0.151, 0.033, 0.235, ink)
  box(3.545, 0.723, 6.273, 0.058, 0.1, 0.065, ink)
  box(3.529, 0.899, 6.273, 0.04, 0.325, 0.54, ink)
  box(3.554, 0.899, 6.273, 0.012, 0.298, 0.508, 0x202730)
  box(3.558, 0.694, 6.574, 0.179, 0.064, 0.108, pearl)
  cylinder(3.554, 0.744, 6.574, 0.023, 0.153, milk, half)
  for (const s of [-1, 1]) oval(3.56, 0.742, 6.574 + s * 0.073, 0.042, 0.039, 0.038, milk)
  for (let i = 0; i < 12; i++) cylinder(3.64, 0.663, 6.642 - i * 0.008, 0.013, 0.005, pearl, half)
  chair(kit, 'bagChair', false, 0x8c633a, -1)
  box(3.932, 0.56, 6.533, 0.238, 0.289, 0.127, 0x625e51)
  for (const u of [3.856, 4.01]) rod(u, 0.699, 6.535, 0, 0.258, 0.095, 0.013, 0x877664)
  cylinder(3.566, 2.46, 6.704, 0.016, 0.554, ink, 0, half)
  for (let i = 0; i < 9; i++) {
    const u = 3.34 + i * 0.056
    box(u, 1.227, 6.709, 0.056, 2.367, 0.053, walnut)
    face('drape', u, 1.227, 6.677, 0.056, 2.367, 0, -1, i % 2 ? 0x927062 : 0x755444)
  }
  // Rust and cream textile, two small animal cushions and a walnut chest.
  top('kilim', 4.889, 0.013, 2.539, 2.393, 2.446, 0xdfbba3)
  box(5.217, 0.244, 3.481, 1.949, 0.404, 0.814, oak)
  box(5.217, 0.447, 3.481, 1.952, 0.074, 0.818, pearl)
  blanket(kit, 'cactusBed', 'cover', true)
  for (const [key, u, z, w, h] of [
    ['kitten', 4.51, 3.554, 0.48, 0.341],
    ['puppy', 5.203, 3.81, 0.398, 0.311],
  ]) {
    box(u, 0.663, z, w, 0.318, 0.115, 0x8c503a)
    face(key, u, 0.669, z - 0.061, w, h, 0, -1)
  }
  box(3.742, 0.426, 3.7, 0.765, 0.829, 0.424, walnut)
  box(3.742, 0.85, 3.681, 0.807, 0.043, 0.476, oak)
  for (let j = 0; j < 4; j++) {
    const y = 0.144 + j * 0.195
    box(3.742, y, 3.479, 0.745, 0.183, 0.03, 0x774431)
    cylinder(3.742, y + 0.011, 3.434, 0.008, 0.432, nickel, 0, half)
    for (const s of [-1, 1]) oval(3.742 + 0.219 * s, y + 0.011, 3.447, 0.015, 0.016, 0.037, bronze)
  }
  cylinder(3.927, 0.887, 3.681, 0.068, 0.033, milk)
  rod(3.927, 0.899, 3.681, 0.01, 0.204, 0, 0.01, milk)
  oval(3.957, 1.107, 3.675, 0.06, 0.018, 0.05, milk, 0, -0.22)
  oval(3.628, 0.972, 3.668, 0.068, 0.105, 0.052, 0xfbe0ae)
  oval(3.628, 1.116, 3.668, 0.044, 0.055, 0.041, walnut)
  oval(3.628, 1.113, 3.644, 0.034, 0.041, 0.031, 0xf1c298)
  for (const s of [-1, 1]) rod(3.628, 1.156, 3.668, 0.054 * s, 0.049, 0, 0.009, bronze)
  box(4.197, 1.718, 3.923, 0.402, 0.586, 0.036, walnut)
  face('spire', 4.197, 1.718, 3.9, 0.367, 0.55, 0, -1)
  box(3.505, 1.182, 3.917, 0.075, 0.074, 0.032, pearl)
  box(6.098, 0.691, 2.18, 0.312, 0.045, 1.432, honey)
  for (const z of [1.559, 2.831]) box(6.103, 0.334, z, 0.26, 0.676, 0.067, oak)
  for (let i = 0; i < 5; i++) plant(kit, 6.068, 0.716, 1.593 + i * 0.281, 0.394 + 0.061 * (i % 3), true)
}

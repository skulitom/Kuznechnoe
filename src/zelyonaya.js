import { site } from './allotmentPlan.js'

// Local metres along the straight by the garden turn on Zelyonaya.
// +u is uphill towards the houses, +v follows the lane towards the station.
const angle = -Math.atan2(25.9, 91.8)
const { point } = site(517.36, 555.1, 0, 0, angle)
const plot = (u, v, width, depth, turn = 0) => site(...point(u, v), width, depth, angle + turn)
const brickHut = site(500.35, 511.05, 8.45, 12.5, -0.236) // OSM 799400803
const parking = [site(504.6, 522.7, 10.6, 6.5, -0.22), site(517.4, 533.2, 12, 4.8, -0.19)]
const drive = plot(13.1, 10.9, 23.4, 3.6, -0.08)
// In the middle of the lane.
export const driveStart = drive.point(-13.1 / Math.cos(0.08), 0)
const heaps = [plot(6.12, -2, 4.3, 4.45), plot(6.56, 2.68, 4, 4.4)]
const fence = [
  plot(14.5, 13.93, 16.4, 0.11),
  plot(6.3, 20.25, 12.64, 0.12, Math.PI / 2),
  plot(6.3, 30.9, 8.66, 0.12, Math.PI / 2),
  plot(14.5, 35.23, 16.4, 0.11),
]
const woodpile = plot(12.9, 3.49, 3.42, 0.69)
export const laneSheds = [
  { ...plot(12.9, 6.12, 4.48, 6.1, Math.PI / 2), eave: 2.38, rise: 0.55, rendered: true, paint: 0xe0dfd1, roofTint: 0xa44031 },
  { ...plot(12.65, 25, 6.84, 7.2, Math.PI / 2), eave: 2.62, rise: 1.38, paint: 0x796250 },
  { ...plot(22.2, -0.32, 3.15, 7, Math.PI / 2), eave: 0.84, rise: 1.57, tunnel: true },
].map(s => ({
  ...s, xz: [s.x, s.z], width: s.w, depth: s.d, angle: s.a,
  level: H => Math.max(H(...s.ring[1]), H(...s.ring[2])) + 0.03,
}))

export const laneObstacles = [
  ...laneSheds,
  ...fence.map(({ ring }) => ({ ring, height: 1.81 })),
  ...heaps.map(({ ring }, i) => ({ ring, height: i ? 0.92 : 1.23 })),
  { ring: woodpile.ring, height: 1.2 },
]

export function onRailApron(x, z, margin = 0) {
  return z > 510 && z < 593 && x > 495 && x < 551 &&
    (drive.contains(x, z, margin) || parking.some(p => p.contains(x, z, margin)) ||
      heaps.some(p => p.contains(x, z, margin)) || laneSheds.some(p => p.contains(x, z, margin)))
}

export function inRailClearing(x, z) {
  if (z < 483 || z > 661 || x < 460 || x > 590) return false
  const u = x - (513.3 + (z - 540.7) * (z < 540.7 ? 0.11 : 0.282) + Math.max(0, z - 632.5) * 0.31)
  return u > -35 && u < (z > 515 && z < 590 ? 26 : 6)
}

function yardOffice({ frame, H, garageBatches, tops }) {
  const { x, z, w, d, a } = brickHut
  const { box, local: p } = frame(x, H(x, z), z, a)
  const r = w / 2, l = d / 2
  box(0, -0.31, 0, w + 0.08, 1.18, d + 0.08, 0x71695e)
  for (const k of [-1, 1]) {
    for (const side of [false, true]) {
      const at = (n, h) => side ? p(k * r, h, n * l) : p(n * r, h, k * l)
      const repeat = (side ? d : w) / 3
      garageBatches.stone.face([at(-1, 0.24), at(1, 0.24), at(1, 3.8), at(-1, 3.8)],
        0xe5dfcd, [0, 0, repeat, 0, repeat, 1.3, 0, 1.3])
    }
    box(k * (r - 0.15), 1.98, l + 0.066, 0.11, 3.84, 0.1, 0x878787)
  }
  box(0, 3.83, 0, w + 0.26, 0.24, d + 0.26, 0x79766d)
  tops.face([p(-r,3.96,-l), p(r,3.96,-l), p(r,3.96,l), p(-r,3.96,l)], 0x77736f)
  for (const [u, v, turn] of [[0, l, 0], [r, -3.9, -Math.PI / 2], [r, -1, -Math.PI / 2]]) {
    const window = frame(...p(u, 0, v), a + turn)
    window.box(0, 1.85, 0.045, 1.72, 1.65, 0.11, 0xf6f4ed)
    for (const k of [-1, 1]) window.box(k * 0.4, 1.85, 0.107, 0.74, 1.47, 0.026, 0x344246)
    window.box(0, 1, 0.11, 1.92, 0.1, 0.28, 0x938e81)
  }
  box(r + 0.06, 1.35, 3, 0.14, 2.24, 1.21, 0x484539)
  box(r + 0.42, 0.11, 3, 0.91, 0.32, 1.5, 0x978f82)
  box(r + 0.49, 2.56, 3, 1.21, 0.12, 1.71, 0x58534a)
}

function gardenEdge({ frame, H, rod, garageBatches }) {
  for (const [i, f] of fence.entries()) {
    const n = Math.ceil(f.w / 2.2)
    const at = u => {
      const [x, z] = f.point(u, 0)
      return frame(x, H(x, z), z, f.a)
    }
    for (let j = 0; j <= n; j++) {
      const u = f.w * (j / n - 0.5), next = u + f.w / n
      const { box, local } = at(u)
      box(0, 0.88, 0, 0.14, 2.07, 0.14, 0x514237)
      if (j === n) continue
      const end = at(next).local
      const gate = i === 1 && j <= 1
      const panel = i === 1 || i === 2 ? garageBatches.metal : garageBatches.boards
      const colour = gate ? 0x78423b : i === 0 ? 0x5a483c : i === 1 ? 0x633e36 : 0x736352
      for (const k of [-1, 1]) {
        const z = k * 0.048
        panel.face([local(0, 0.054, z), end(0, 0.054, z), end(0, 1.81, z), local(0, 1.81, z)],
          colour, [0, 0, 1.14, 0, 1.14, 1, 0, 1])
      }
      rod(local(0, 1.81, 0), end(0, 1.81, 0), 0.055, 0x40342c)
      if (gate) for (const h of [0.32, 1.48]) box(j ? next - u - 0.22 : 0.22, h, 0.078, 0.36, 0.067, 0.036, 0x302b26)
    }
    if (i === 1) {
      const { box } = at(-3.5)
      box(0, 1.19, 0.16, 0.38, 0.46, 0.19, 0xb33224)
      box(0, 1.41, 0.17, 0.42, 0.055, 0.23, 0x862722)
      box(0, 1.33, 0.264, 0.28, 0.042, 0.02, 0x321e1c)
      box(0, 1.2, 0.264, 0.2, 0.06, 0.02, 0xe4dac3)
    }
  }
  const { x, z } = woodpile
  const { box, local } = frame(x, H(x, z), z, angle)
  box(0, 0.51, 0.07, 3.34, 1.16, 0.44, 0x483629)
  for (let row = 0; row < 6; row++) for (let col = 0; col < 16; col++) {
    const u = (col - 7.5) * 0.2 + (row % 2) * 0.09, h = 0.1 + row * 0.177
    rod(local(u, h, 0.23), local(u, h, -0.28 - 0.06 * Math.sin(row + col * 17)), 0.099,
      [0x887152, 0x755236, 0xaa8858, 0x614733, 0xa17a55][(row * 7 + col * 3) % 5])
  }
  box(0, 1.14, 0, 3.56, 0.078, 0.79, 0x635546)
}

// Broken profiles for the loose gravel and the folds in the weighted tarp.
function roadside({ H, frame, solid, tops, rod }, rand) {
  for (const [i, { x, z, w, d }] of heaps.entries()) {
    const { local } = frame(x, H(x, z), z, angle)
    let prev
    const sides = 24
    for (const [r, h] of [[1.04, -0.25], [0.96, 0.12], [0.62, 0.71], [0.4, 0.94], [0.18, 1], [0, 1.02]]) {
      const ring = []
      for (let j = 0; j < sides; j++) {
        const t = j * 2 * Math.PI / sides
        const scale = r * (1 + (rand() - 0.5) * 0.16 + (i ? 0.078 * Math.cos(t * 9) : 0))
        ring.push(local(w * 0.5 * scale * Math.cos(t) + 0.27 * h, h * (i ? 0.97 : 1.34) +
          r * (rand() - 0.5) * 0.19, d * 0.5 * scale * Math.sin(t)))
      }
      if (prev) for (let j = 0; j < sides; j++) {
        const k = (j + 1) % sides
        const palette = i ? [0xb5a287, 0xbca989, 0xc6b79c] : [0x706f6c, 0x676669, 0x777777]
        const tint = palette[Math.floor(rand() * 3)]
        if (r === 0) tops.face([prev[j], prev[k], ring[j]], tint, null, [0, 1, 2])
        else tops.face([prev[j], prev[k], ring[k], ring[j]], tint)
      }
      prev = ring
    }
  }
  // Stacks of worn tyres: a hollow tread, two sidewalls and a dark inner lip.
  function tyre(u, v, height, tilt, tint) {
    const [x, z] = point(u, v)
    const { local } = frame(x, H(x, z) + height, z, angle)
    function section(j) {
      const t = (Math.PI * j) / 7
      return [[0.19, -0.087], [0.32, -0.087], [0.345, -0.062], [0.345, 0.062], [0.32, 0.087], [0.19, 0.087]]
        .map(([r, y]) => {
          const a = r * Math.cos(t)
          return local(a * Math.cos(tilt) + y * Math.sin(tilt), y * Math.cos(tilt) - a * Math.sin(tilt), r * Math.sin(t))
        })
    }
    let a = section(0)
    for (let j = 1; j <= 14; j++) {
      const b = section(j)
      for (let k = 0; k < a.length; k++) {
        const l = (k + 1) % a.length
        solid.face([a[k], a[l], b[l], b[k]], k === 5 ? 0x161918 : tint)
      }
      a = b
    }
  }
  tyre(4.87, 2.43, 0.48, -0.67, 0x363634)
  tyre(4.49, -4.68, 0.33, -1.26, 0x383737)
  for (let j = 0; j < 3; j++) tyre(4.18, 21.7, 0.09 + j * 0.174, 0, j === 2 ? 0x477190 : 0x282a2a)
  tyre(4.46, 22.52, 0.11, -0.05, 0x343538)
  for (const [u, v] of [[5.12, -5.32], [7.81, -6.49]]) {
    const [x, z] = point(u, v)
    const { local, box } = frame(x, H(x, z), z, angle)
    rod(local(0, -0.21, 0), local(0, 0.25, 0), 0.62, 0x989386)
    rod(local(0, 0.25, 0), local(0, 0.32, 0), 0.68, 0xb3ac9f)
    box(0, 0.34, 0, 0.35, 0.042, 0.065, 0x5e5347)
  }
  for (let i = 0; i < 48; i++) {
    const [x, z] = point(3.31 + 0.98 * rand(), -3.9 + rand() * 4.15)
    const size = 0.02 + rand() ** 3 * 0.14
    frame(x, H(x,z), z, rand() * 3).box(0, 0.014, 0, size, size * 0.71, size * 0.78, 0x8c8780)
  }
}

function wires({ frame, H, rod, cable }) {
  function span(a, b, sag) {
    let prev = a
    for (let j = 1; j <= 8; j++) {
      const t = j / 8, next = a.clone().lerp(b, t)
      next.y -= 4 * sag * t * (1 - t)
      cable(prev, next, 0x373630)
      prev = next
    }
  }
  // The nearer siding diverges from the wired main line at the bend.
  let last
  for (const [x, z] of [[470.72, 478], [484.49, 522], [495.13, 556], [501.5, 576.4], [515.79, 610], [532.23, 656], [545.9, 699]]) {
    const { local: p, box } = frame(x, H(x, z), z, angle)
    const truss = z >= 610 && z <= 656
    if (truss) {
      for (const u of [-14, 4.2]) box(u, 4.31, 0, 0.36, 9.36, 0.36, 0x776e5f)
      for (const h of [8.21, 8.93]) box(-4.9, h, 0, 18.55, 0.095, 0.1, 0x49433e)
      for (let j = 0; j < 26; j++) {
        const u = 4.2 - j * 0.7
        rod(p(u, j % 2 ? 8.21 : 8.93, 0), p(u - 0.7, j % 2 ? 8.93 : 8.21, 0), 0.038, 0x49433e)
      }
      for (const u of [-10.6, -5.5, 0]) rod(p(u, 8.21, 0), p(u, 6.65, 0), 0.038, 0x363331)
    } else {
      box(4.2, 4.25, 0, 0.29, 9.08, 0.29, 0x847f73)
      box(4.2, 0.43, 0, 0.46, 1.17, 0.46, 0x666058)
      rod(p(4.2, 7.32, 0), p(-0.38, 7.32, 0), 0.069, 0x42372e)
      rod(p(4.2, 5.28, 0), p(0.15, 7.32, 0), 0.055, 0x433931)
      rod(p(4.2, 8.5, 0), p(0, 7.32, 0), 0.032, 0x332f2b)
      rod(p(0, 7.32, 0), p(0, 6.65, 0), 0.046, 0x302d2a)
      for (let k = 0; k < 4; k++) box(0, 7.09 - k * 0.095, 0, 0.22, 0.055, 0.22, 0x352f28)
    }
    if (last) {
      cable(last(0, 6.65, 0), p(0, 6.65, 0))
      span(last(0, 7.32, 0), p(0, 7.32, 0), 0.47)
      span(last(4.2, 8.62, 0), p(4.2, 8.62, 0), 0.63)
    }
    last = p
  }

  // Narrow rusted lattice pole just north of the turnout.
  const { local: p, box } = frame(523, H(523, 525), 525, angle)
  const ends = [[477, 461], [585, 573]].map(([x, z]) => {
    const end = frame(x, H(x, z), z, angle)
    end.box(0, 4.8, 0, 0.24, 10.13, 0.24, 0x61574d)
    for (const h of [7.5, 9.5]) end.box(0, h, 0, 4.11, 0.12, 0.13, 0x403c37)
    return end
  })
  for (const k of [-1, 1]) {
    const side = (j, s) => p(s * (0.94 - 0.075 * j), j * 1.66 - 0.4, k * (0.94 - 0.075 * j))
    for (let i = 0; i < 10; i++) {
      rod(side(i, k), side(i + 1, k), 0.072, 0x5c4035)
      rod(side(i, k), side(i, -k), 0.036, 0x5c4035)
      for (const s of [-1, 1]) rod(side(i, s), side(i + 1, -s), 0.033, 0x5c4035)
    }
    for (const h of [12, 15]) {
      box(k, h, 0, 2, 0.13, 0.17, 0x48352e)
      rod(p(k * 1.91, h, 0), p(k * 1.91, h - 0.55, 0), 0.079, 0x2d2d2e)
      for (const end of ends) {
        span(p(k * 1.91, h - 0.55, 0), end.local(k * 1.91, h === 12 ? 7.5 : 9.5, 0), 1.81)
      }
    }
  }
}

function verge({ frame, H, plants, rod }, rand) {
  for (const [u, v, h, k] of [[8.17, 6.28, 5.42, 2], [5.21, 25.4, 9.4, 0], [19, 20, 6.3, 3],
    [15, 32.5, 8, 2], [25, 27, 8.9, 1], [26, 2.8, 5.9, 0], [28, 18, 7, -1], [18, -9, 4.7, 2]]) {
    plants.trees.push([...point(u, v), h, k])
  }
  for (const [x, z, h] of [[490, 515, 7.1], [497, 526, 4.1], [497, 530, 5.7], [522, 521, 6.1],
    [526, 526, 5.3], [543, 513, 8.8], [505, 584, 3.7], [521, 602, 4.4]]) {
    plants.trees.push([x, z, h, 2])
  }
  // A forked rowan frames the low shed without closing off the driveway.
  const [x, z] = point(8.17, 6.28)
  const { local } = frame(x, H(x, z), z, angle)
  for (const k of [-1, 1]) {
    rod(local(0, 0.08, 0), local(k * 0.52, 2.64, 0.32), 0.057, 0x504737)
    plants.trees.push([x + k * 0.59, z + 0.32, 2.36, 5, 1.75])
  }

  for (let i = 0; i < 175; i++) {
    const [x, z] = point(4.25 + rand() * 18, -9.54 + rand() * 17.34)
    if (onRailApron(x, z, 0.52) || woodpile.contains(x, z, 0.5)) continue
    plants.meadow.push(x, H(x, z) - 0.02, z, 0.19 + rand() * 0.49)
    if (i % 4 === 0) plants.shrubs.push(x, H(x, z) - 0.08, z, 0.36 + rand() * 0.85, 5, rand(), rand(), rand())
  }
  for (let i = 0; i < 1680; i++) {
    const [u, v] = i < 1100 ? [-3.55 - rand() * 12.8, -22 + rand() * 106] :
      [3.5 + rand() * 2.66, -10 + rand() * 75]
    const [x, z] = point(u, v)
    if (onRailApron(x, z, 0.34) || (v > 19.9 && v < 23 && u > 3.7 && u < 4.97)) continue
    const y = H(x, z)
    const clump = Math.sin(v * 0.41 + u * 0.73) * 0.18 + 0.32
    plants.meadow.push(x, y - 0.035, z, 0.19 + clump * rand())
    if (Math.abs(u) > 5 && rand() < 0.095) {
      const h = (u < -9 ? 1.54 : 0.62) * (clump + rand())
      plants.shrubs.push(x, y - 0.09, z, h, 4 + i % 4, rand(), rand(), rand())
    }
  }
}

export function zelyonaya(context) {
  const { strip, gravel } = context
  let seed = 6491
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (const pad of [drive, ...parking]) {
    strip(gravel, [pad === drive ? driveStart : pad.point(-pad.w / 2, 0), pad.point(pad.w / 2, 0)], pad.d, 0.063, 0x998879, 4.5)
  }
  yardOffice(context)
  gardenEdge(context)
  roadside(context, rand)
  wires(context)
  verge(context, rand)
}

// The blocks between the joints of every cliff: where each one lies and how its front is broken.
// This holds numbers only, so hands and boots find the rock exactly where it is drawn, and the
// tests need no graphics. The shader in crags.js builds the same fronts from the same numbers.
const { abs, floor: whole, hypot, max, min, sign } = Math

// Three axes and a middle for each block, as in an instance matrix. `look` holds the kind of
// rock, a shade and the height of the foot. The blocks of column i run from first[i] to
// first[i + 1], from the top down.
export function cragBlocks(plan) {
  const { columns } = plan
  let seed = 90211, count = 0, matrix = new Float32Array(16 * 8 * max(1, columns.length)), look = new Float32Array(3 * 8 * max(1, columns.length))
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const first = new Uint32Array(columns.length + 1)
  const larger = list => {
    const more = new Float32Array(2 * list.length)
    more.set(list)
    return more
  }
  columns.forEach((c, order) => {
    first[order] = count
    const prior = c.before && hypot(c.before.x - c.x, c.before.z - c.z) < 9 ? c.before : null
    // Cut the column at the shared bedding joints, leaving some of them closed.
    const joints = [c.top - 0.34 + 0.12 * rand()]
    for (let i = c.beds.length - 1; i >= 0; i--)
      if (rand() > (c.cut ? 0.36 : 0.24)) joints.push(c.beds[i] + (rand() - 0.5) * (c.cut ? 0.7 : 0.3))
    joints.push(c.foot - 1.6)
    joints.sort((a, b) => b - a)
    let ledge = 0
    const after = columns[order + 1]?.before === c ? columns[order + 1] : null
    // Height of the lip to either side, so that no corner of the top block breaks through it.
    const lip = (u) => {
      const p = u < 0 ? prior : after
      const t = p ? min(1, abs(u) / max(0.5, hypot(p.x - c.x, p.z - c.z))) : 0
      return min(plan.brow(c, c.out - 0.3), plan.brow(c, -2.2)) * (1 - t) +
        (p ? min(plan.brow(p, p.out - 0.3), plan.brow(p, -2.2)) : 0) * t
    }
    const left = lip(-c.half), right = lip(c.half), rake = (right - left) / (2 * c.half)
    joints[0] = (left + right) / 2 - 0.1 - max(0, lip(0) < (left + right) / 2 ? (left + right) / 2 - lip(0) : 0)
    const twist = (rand() - 0.5) * (c.cut ? 0.5 : 0.3)
    const slant = c.slope + (rand() - 0.5) * 0.05
    for (let i = 1; i < joints.length; i++) {
      const high = joints[i - 1], low = joints[i], y = (high + low) / 2, tall = (high - low) / 2 + 0.03
      if (tall < 0.16) continue
      ledge += (rand() - 0.38) * (c.cut ? 0.62 : 0.5)
      const front = c.out + c.lean * (c.top - y) + max(-0.45, min(0.85, ledge)) * min(1, i - 1) - 0.12
      const deep = (front + 2.4) / 2, d = front - deep
      const top = i === 1 ? 0.25 : 1
      const yaw = (twist + (rand() - 0.5) * (c.cut ? 0.3 : 0.2)) * top, tilt = (rand() - 0.5) * 0.12 * top
      const roll = i === 1 ? rake : slant + (rand() - 0.5) * (c.cut ? 0.11 : 0.09)
      const nx = c.nx * Math.cos(yaw) - c.tx * Math.sin(yaw), nz = c.nz * Math.cos(yaw) - c.tz * Math.sin(yaw)
      const tx = nz, tz = -nx
      const wide = c.half + 0.06 + 0.12 * rand()
      if (16 * (count + 1) > matrix.length) [matrix, look] = [larger(matrix), larger(look)]
      matrix.set([
        tx * wide, roll * wide, tz * wide, 0,
        -nx * c.lean * tall, tall, -nz * c.lean * tall, 0,
        nx * deep, tilt * deep, nz * deep, 0,
        c.x + c.nx * d, y, c.z + c.nz * d, 1,
      ], 16 * count)
      look.set([c.cut, 0.8 + 0.42 * rand(), c.foot], 3 * count)
      count++
    }
  })
  first[columns.length] = count
  return { count, first, matrix: matrix.slice(0, 16 * count), look: look.slice(0, 3 * count) }
}

// Where the top block ends lower than the lip, rock hangs down from there and closes the gap. How
// far, in metres.
export function lipDrop(plan, { first, matrix }, c) {
  const i = 16 * first[c.index]
  if (first[c.index] === first[c.index + 1]) return 0
  const open = plan.brow(c, c.out - 0.22) - matrix[i + 13] - matrix[i + 5]
  return open > 0.05 ? open + 0.25 : 0
}

// The front of a block is a grid of these lines across and up. The outer ones are its chipped arris.
export const frontLines = [-1, -0.8, -0.3, 0.3, 0.8, 1]
const n = frontLines.length
export const frontIndex = []
for (let j = 0; j < n - 1; j++)
  for (let i = 0; i < n - 1; i++) {
    const a = j * n + i
    if ((i + j) % 2) frontIndex.push(a, a + 1, a + n + 1, a, a + n + 1, a + n)
    else frontIndex.push(a, a + 1, a + n, a + 1, a + n + 1, a + n)
  }
// From the corners of the front to the four corners at the back: the underside, the ledge on
// top and both flanks.
export const frontRim = [0, n - 1, n * n - 1, n * n - n]
export const flanks = (rim, back, from = 0) => rim.slice(from).flatMap((a, k) => {
  const i = k + from, j = (i + 1) % 4
  return [a, back + i, back + j, a, back + j, rim[j]]
})
export const blockIndex = [...frontIndex, ...flanks(frontRim, n * n)]

// Four numbers from 0 to 1 for one corner of the front of one block. Whole numbers come out the
// same on every graphics card and here, which a sine of a large number does not.
export const chipShader = `
  vec4 chips(vec3 place,vec2 corner){
    uvec4 v=uvec4(floatBitsToUint(place),uint(int(round(corner.x*10.))*64+int(round(corner.y*10.))+4096));
    v=v*1664525u+1013904223u;
    v.x+=v.y*v.w; v.y+=v.z*v.x; v.z+=v.x*v.y; v.w+=v.y*v.z;
    v^=v>>16u;
    v.x+=v.y*v.w; v.y+=v.z*v.x; v.z+=v.x*v.y; v.w+=v.y*v.z;
    return vec4(v>>8u)/16777216.;
  }
`
const mix = v => Math.imul(v, 1664525) + 1013904223 | 0
const chip = new Float64Array(4)
export function chips(a, b, c, across, up) {
  let x = mix(a), y = mix(b), z = mix(c), w = mix(Math.round(across * 10) * 64 + Math.round(up * 10) + 4096)
  for (let pass = 0; pass < 2; pass++) {
    x = x + Math.imul(y, w) | 0
    y = y + Math.imul(z, x) | 0
    z = z + Math.imul(x, y) | 0
    w = w + Math.imul(y, z) | 0
    if (pass) break
    x ^= x >>> 16
    y ^= y >>> 16
    z ^= z >>> 16
    w ^= w >>> 16
  }
  chip[0] = (x >>> 8) / 16777216
  chip[1] = (y >>> 8) / 16777216
  chip[2] = (z >>> 8) / 16777216
  chip[3] = (w >>> 8) / 16777216
  return chip
}

// The corners of block i as it is drawn close by: the front from the bottom left, then the back.
export function blockCorners({ matrix }, i, out = new Float64Array(3 * (n * n + 4))) {
  const at = 16 * i, e = k => matrix[at + k], bits = new Int32Array(matrix.buffer, matrix.byteOffset + 4 * (at + 12), 3)
  const wide = hypot(e(0), e(1), e(2)), tall = hypot(e(4), e(5), e(6)), deep = hypot(e(8), e(9), e(10))
  const bulk = min(1, min(wide, tall) * 0.62)
  const put = (k, x, y, z) => {
    for (let j = 0; j < 3; j++) out[3 * k + j] = x * e(j) + y * e(4 + j) + z * e(8 + j) + e(12 + j)
  }
  for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) {
    const u = frontLines[k], v = frontLines[j], h = chips(bits[0], bits[1], bits[2], u, v)
    const innerX = abs(u) < 0.9, innerY = abs(v) < 0.9, middleX = abs(u) < 0.5, middleY = abs(v) < 0.5
    let x = u * wide, y = v * tall
    // Broken corners and a chipped arris of 5 to 40 cm.
    if (innerX) x = middleX ? x + (h[0] - 0.5) * wide * 0.42 : sign(u) * (wide - min(wide * 0.45, 0.05 + 0.38 * h[0] ** 3))
    if (innerY) y = middleY ? y + (h[1] - 0.5) * tall * 0.42 : sign(v) * (tall - min(tall * 0.45, 0.05 + 0.38 * h[1] ** 3))
    const z = deep + (innerX && innerY ? 0.04 + bulk * (0.1 + 0.5 * h[2] * h[2]) : -0.16 * h[3] * bulk)
    if (!innerX && !innerY) {
      x -= sign(u) * wide * 0.05 * h[2]
      y -= sign(v) * tall * 0.09 * h[3]
    }
    put(j * n + k, x / wide, y / tall, z / deep)
  }
  frontRim.forEach((corner, k) => put(n * n + k, sign(frontLines[corner % n]), sign(frontLines[whole(corner / n)]), -1))
  return out
}

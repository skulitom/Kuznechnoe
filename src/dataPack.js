// The published site has the terrain, the trees, the statue and the greenness of the ground in a form that
// compresses well. Every number is stored as its distance from a guess, and the
// low and high bytes are kept apart. Whole numbers restore everything exactly.

const zigzag = d => (d << 1 ^ d >> 31) & 65535
const back = z => z >>> 1 ^ -(z & 1)

// Each part is one column of the data: `count` words, `step` apart. In a grid
// the neighbours in the row and the two rows above make a much better guess
// than the last value alone. Their weights suit this terrain.
function* guesses(at, { count, row, plain }) {
  if (!row) {
    for (let i = 0; i < count; i++) yield i && !plain ? at(i - 1) : 0
    return
  }
  for (let i = 0; i < count; i++) {
    const x = i % row
    if (i < 2 * row || x < 2 || x === row - 1) yield x ? at(i - 1) : i ? at(i - row) : 0
    else yield 63 * at(i - 1) + 42 * at(i - row) - 28 * at(i - row - 1) + 11 * at(i - row + 1) - 12 * at(i - 2) - 12 * at(i - 2 * row) + 32 >> 6
  }
}

// What is in each file. The statue starts with the number of its points.
const columns = (from, count, step, more) => Array.from({ length: step }, (_, i) => ({ from: from + i, step, count, ...more }))
export const layouts = {
  height: length => [{ from: 0, step: 1, count: length / 2, row: Math.sqrt(length / 2) }],
  trees: length => {
    const [x, z, kind] = columns(0, length / 6, 3)
    return [x, z, { ...kind, plain: true }]
  },
  stonemason: (length, points) => [
    { from: 0, step: 1, count: 2, plain: true },
    ...columns(2, points, 3),
    ...columns(2 + 3 * points, (length - 4 - 7 * points) / 6, 3),
    { from: length - points, step: 1, count: points, bytes: true },
  ],
  // A square of bytes and one with half as many to a side.
  greens: length => [{ from: 0, step: 1, count: length, row: Math.sqrt(length * .8), bytes: true }],
}
function partsOf(name, length, points) {
  const parts = layouts[name](length, points), size = parts.reduce((sum, p) => sum + p.count * (p.bytes ? 1 : 2), 0)
  if (size !== length || parts.some(p => !Number.isInteger(p.count) || p.count < 0 || p.row && !Number.isInteger(p.row))) throw new Error('Incomplete data: ' + name)
  return parts
}

export function pack(name, input) {
  const { buffer, byteOffset, length } = input, bytes = new Uint8Array(buffer.slice(byteOffset, byteOffset + length))
  const words = new Int16Array(bytes.buffer, 0, length >> 1), packed = new Uint8Array(length)
  let k = 0
  for (const part of partsOf(name, length, words[0] & 65535 | words[1] << 16)) {
    const { from, step, count } = part
    if (part.bytes) {
      for (let i = 0; i < count; i++) packed[k++] = bytes[from + i] - (i ? bytes[from + i - 1] : 0)
      continue
    }
    let i = 0
    for (const guess of guesses(j => words[from + j * step], part)) {
      const z = zigzag(words[from + i * step] - guess << 16 >> 16)
      packed[k + i] = z
      packed[k + count + i++] = z >> 8
    }
    k += 2 * count
  }
  return packed
}

export function unpack(name, packed) {
  const { length } = packed, bytes = new Uint8Array(length), words = new Int16Array(bytes.buffer, 0, length >> 1)
  // The first part of the statue is this number.
  const head = [0, 1].map(i => back(packed[i] | packed[i + 2] << 8) & 65535)
  let k = 0
  for (const { from, step, count, row, plain, bytes: small } of partsOf(name, length, head[0] | head[1] << 16)) {
    if (small) {
      for (let i = 0, last = 0; i < count; i++) bytes[from + i] = last = last + packed[k++]
      continue
    }
    const difference = i => back(packed[k + i] | packed[k + count + i] << 8)
    if (row) {
      // The same guesses as above, without a call for each of two million heights.
      for (let i = 0, x = 0; i < count; i++) {
        words[i] = difference(i) + (i < 2 * row || x < 2 || x === row - 1
          ? x ? words[i - 1] : i ? words[i - row] : 0
          : 63 * words[i - 1] + 42 * words[i - row] - 28 * words[i - row - 1] + 11 * words[i - row + 1] - 12 * words[i - 2] - 12 * words[i - 2 * row] + 32 >> 6)
        if (++x === row) x = 0
      }
    } else for (let i = 0, last = 0; i < count; i++) {
      words[from + i * step] = last = difference(i) + (plain ? 0 : last)
    }
    k += 2 * count
  }
  return bytes.buffer
}

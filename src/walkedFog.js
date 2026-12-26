import { cell, half, side } from './trodden.js'

// Everything a map leaves out because nobody has been there: the bare screen of the device, with a
// soft edge. One picture element for each square, drawn large.
export const bare = '#12343a'
const [red, green, blue] = [1, 3, 5].map(i => parseInt(bare.slice(i, i + 2), 16))
const { max, min } = Math
export function walkedFog(record) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = side
  const c = canvas.getContext('2d'), image = c.createImageData(side, side), { data } = image, seen = new Uint8Array(side * side)
  let drawn = 0
  function clear() {
    drawn = 0
    seen.fill(0)
    for (let i = 0; i < data.length; i += 4) [data[i], data[i + 1], data[i + 2], data[i + 3]] = [red, green, blue, 255]
  }
  clear()
  c.putImageData(image, 0, 0)
  // The first `n` squares of the record, or all of them.
  function show(n = record.order.length) {
    if (n === drawn) return false
    if (n < drawn) clear()
    while (drawn < n) {
      const at = record.order[drawn++], i = at % side, j = (at - i) / side
      seen[at] = 1
      for (let b = max(0, j - 1); b <= min(side - 1, j + 1); b++) for (let a = max(0, i - 1); a <= min(side - 1, i + 1); a++)
        data[4 * (b * side + a) + 3] -= 255 / 16 * (a === i ? 2 : 1) * (b === j ? 2 : 1)
    }
    c.putImageData(image, 0, 0)
    return true
  }
  // Onto a canvas that is set to metres.
  function paint(c) {
    c.imageSmoothingEnabled = true
    c.imageSmoothingQuality = 'high'
    c.drawImage(canvas, -half, -half, 2 * half, 2 * half)
    c.fillStyle = bare
    const far = 60000, edge = half - cell
    for (const box of [[-far, -far, 2 * far, far - edge], [-far, edge, 2 * far, far], [-far, -far, far - edge, 2 * far], [edge, -far, far, 2 * far]]) c.fillRect(...box)
  }
  return { show, paint }
}

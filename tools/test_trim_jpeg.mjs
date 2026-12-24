import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import sharp from 'sharp'
import { original, packedPath } from './pagesAssets.mjs'
import { trimJpeg } from './trimJpeg.mjs'
import { cell } from './usedPhotos.mjs'

const pixels = file => sharp(file).raw().toBuffer({ resolveWithObject: true })
const squares = ({ width, height }) => [Math.ceil(width / cell), Math.ceil(height / cell)]

// The largest difference within what is kept, and how far the average colour of any other
// square is off. Neighbouring pixels share their colours, so leave out the very rim.
async function compare(before, after, cells) {
  const [a, b] = await Promise.all([before, after].map(pixels)), { width, height } = a.info, [wide, high] = squares(a.info)
  assert.deepEqual([b.info.width, b.info.height], [width, height])
  const kept = (x, y) => x < 0 || y < 0 || x >= width || y >= height || cells[Math.floor(y / cell) * wide + Math.floor(x / cell)]
  const off = new Float64Array(wide * high * 3)
  let exact = 0
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const safe = kept(x - 1, y - 1) && kept(x + 1, y - 1) && kept(x - 1, y + 1) && kept(x + 1, y + 1)
    const square = Math.floor(y / cell) * wide + Math.floor(x / cell)
    for (let c = 0; c < 3; c++) {
      const i = (y * width + x) * 3 + c, d = a.data[i] - b.data[i]
      if (safe) exact = Math.max(exact, Math.abs(d))
      off[square * 3 + c] += d / cell / cell
    }
  }
  return { exact, tone: Math.max(...off.map(Math.abs)) }
}

test('a trimmed JPEG keeps every pixel of the squares that are asked for and the average colour of the others', async () => {
  const width = 300, height = 170, noise = Buffer.from(Array.from({ length: width * height * 3 }, (_, i) => 60 + 40 * Math.sin(i / 900) + i * 7919 % 97))
  const [wide, high] = squares({ width, height }), cells = Array.from({ length: wide * high }, (_, i) => i % 5 === 1 || i % 7 === 2)
  for (const chromaSubsampling of ['4:2:0', '4:4:4']) {
    const before = await sharp(noise, { raw: { width, height, channels: 3 } }).withExif({ IFD0: { Artist: 'nobody' } }).jpeg({ quality: 88, chromaSubsampling }).toBuffer()
    const after = trimJpeg(before, { wide, cells }, cell), { exact, tone } = await compare(before, after, cells)
    assert.equal(exact, 0, chromaSubsampling)
    assert.ok(tone < 1.5, `${chromaSubsampling}: ${tone}`)
    assert.ok(after.length < .6 * before.length)
    assert.ok(before.includes('nobody') && !after.includes('nobody'))
    // The rest of the file stays the same if every square is kept.
    const all = trimJpeg(before, { wide, cells: cells.map(() => true) }, cell)
    assert.ok(all.equals(Buffer.concat([before.subarray(0, 2), before.subarray(before.length - all.length + 2)])))
  }
  assert.throws(() => trimJpeg(Buffer.from([0xff, 0xd8, 0xff, 0xda, 0, 3, 1]), { wide, cells }, cell), /baseline/)
})

test('the published JPEGs are the photographs themselves wherever a wall shows them', async () => {
  const list = JSON.parse(readFileSync('packed/index.json', 'utf8')), names = Object.keys(list).filter(name => packedPath(name).endsWith('.jpg'))
  assert.deepEqual(names, ['pioner13', 'station', 'train'])
  for (const name of names) {
    const [wide, high] = squares(await sharp(original(name)).metadata()), bytes = Buffer.from(list[name].kept, 'base64')
    const cells = Array.from({ length: wide * high }, (_, i) => bytes[i >> 3] >> (i & 7) & 1)
    const { exact, tone } = await compare(readFileSync(original(name)), readFileSync(packedPath(name)), cells)
    assert.equal(exact, 0, name)
    assert.ok(tone < 3, `${name}: ${tone}`)
  }
})

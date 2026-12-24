// Make AVIF versions of the photographic textures for the published site.
//
//   node tools/pack_pictures.mjs [name ...]
//
// The walls show only parts of the house photographs. The sky and the trees
// around them would take up most of the file, so they are blurred here. The
// blur keeps the average colours, which a distant wall may still touch.
//
// Then look for the smallest AVIF whose visible parts are at least as close to
// the original as the WebP of the build, by four measures: the error in
// brightness, the error in all colours, the likeness of structures (SSIM), and
// the tint of small squares, because the ground is so dark in places that a
// slight tint would show. Keep it in packed/ if it saves at least 3 %. Run this
// again after changing an original, or after moving a wall to another part.
//
// A few photographs are smaller as they are than as WebP. They stay JPEG, with
// every visible pixel as it was, and only lose the detail of what nobody sees.
import { mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs'
import sharp from 'sharp'
import { bits, original, packedPath, print, webp } from './pagesAssets.mjs'
import { cell, usedParts } from './usedPhotos.mjs'
import { trimJpeg } from './trimJpeg.mjs'
import { landscapeTextures, pieces, townTextures } from '../src/sceneAssets.js'

sharp.concurrency(4)
const pixels = async file => (await sharp(file).toColourspace('srgb').removeAlpha().raw().toBuffer({ resolveWithObject: true }))

// Everything outside the used squares becomes a smooth change between their average colours.
function blurred({ data, info: { width, height } }, { wide, high, cells }) {
  const mean = new Float32Array(wide * high * 3), out = Buffer.from(data)
  for (let v = 0; v < high; v++) for (let u = 0; u < wide; u++) {
    const right = Math.min(width, (u + 1) * cell), bottom = Math.min(height, (v + 1) * cell), count = (right - u * cell) * (bottom - v * cell)
    for (let y = v * cell; y < bottom; y++) for (let x = u * cell; x < right; x++)
      for (let c = 0; c < 3; c++) mean[(v * wide + u) * 3 + c] += data[(y * width + x) * 3 + c] / count
  }
  const between = (at, most) => {
    const t = Math.min(most - 1, Math.max(0, (at + .5) / cell - .5)), i = Math.min(most - 2, Math.floor(t))
    return [i, t - i]
  }
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (cells[Math.floor(y / cell) * wide + Math.floor(x / cell)]) continue
    const [u, s] = between(x, wide), [v, t] = between(y, high), k = v * wide + u
    for (let c = 0; c < 3; c++) {
      const colour = i => mean[i * 3 + c]
      out[(y * width + x) * 3 + c] = Math.round((colour(k) * (1 - s) + colour(k + 1) * s) * (1 - t) + (colour(k + wide) * (1 - s) + colour(k + wide + 1) * s) * t)
    }
  }
  return out
}

function closeness({ data: a, info: { width, height } }, { data: b }, parts) {
  const seen = (x, y) => !parts || parts.cells[Math.floor(y / cell) * parts.wide + Math.floor(x / cell)]
  let bright = 0, all = 0, alike = 0, blocks = 0, squares = 0
  const off = [0, 0, 0], light = (p, i) => .299 * p[i] + .587 * p[i + 1] + .114 * p[i + 2]
  for (let y = 0; y + 8 <= height; y += 8) for (let x = 0; x + 8 <= width; x += 8) {
    if (!seen(x, y)) continue
    let ma = 0, mb = 0, aa = 0, bb = 0, ab = 0
    for (let j = 0; j < 64; j++) {
      const i = ((y + (j >> 3)) * width + x + (j & 7)) * 3, p = light(a, i), q = light(b, i)
      bright += (p - q) ** 2
      all += ((a[i] - b[i]) ** 2 + (a[i + 1] - b[i + 1]) ** 2 + (a[i + 2] - b[i + 2]) ** 2) / 3
      ma += p / 64; mb += q / 64; aa += p * p / 64; bb += q * q / 64; ab += p * q / 64
    }
    alike += (2 * ma * mb + 6.5) * (2 * (ab - ma * mb) + 58.5) / ((ma * ma + mb * mb + 6.5) * (aa - ma * ma + bb - mb * mb + 58.5))
    blocks++
  }
  // How far the average colour of a square of 16 pixels is off, for the worst of red, green and blue.
  for (let y = 0; y + 16 <= height; y += 16) for (let x = 0; x + 16 <= width; x += 16) {
    if (!seen(x, y)) continue
    squares++
    for (let c = 0; c < 3; c++) {
      let sum = 0
      for (let j = 0; j < 256; j++) {
        const i = ((y + (j >> 4)) * width + x + (j & 15)) * 3 + c
        sum += a[i] - b[i]
      }
      off[c] += (sum / 256) ** 2
    }
  }
  const decibels = error => 10 * Math.log10(65025 * 64 * blocks / error)
  return [decibels(bright), decibels(all), alike / blocks, -Math.sqrt(Math.max(...off) / squares)]
}

const list = existsSync('packed/index.json') ? JSON.parse(readFileSync('packed/index.json', 'utf8')) : {}
// Not the one of the House of Culture: the granite bust takes its colours from there in a shader, which `used` does not know.
const jpegs = ['pioner13', 'station', 'train']
const possible = [...new Set([...townTextures, ...landscapeTextures, 'ground', ...jpegs])].filter(name => !pieces[name] && name !== 'foliage')
mkdirSync('packed', { recursive: true })
const used = await usedParts(48)
async function improve(name) {
  if (!possible.includes(name)) throw new Error('Not a photograph without see-through parts: ' + name)
  const source = original(name), parts = used[name]
  if (jpegs.includes(name)) {
    const before = readFileSync(source), after = trimJpeg(before, parts, cell)
    console.log(name, before.length, '->', after.length)
    return keep(name, after, source, parts)
  }
  const truth = await pixels(source), { width, height } = truth.info
  const before = await webp(name, source).toBuffer(), goal = closeness(truth, await pixels(before), parts)
  const plain = sharp(parts ? blurred(truth, parts) : truth.data, { raw: { width, height, channels: 3 } })
  let low = 54, high = 85, best
  while (low <= high) {
    const quality = low + high >> 1, avif = await plain.clone().avif({ quality, effort: 6, chromaSubsampling: '4:2:0' }).toBuffer()
    const found = closeness(truth, await pixels(avif), parts)
    if (found.every((value, i) => value >= goal[i])) {
      best = { avif, quality, found }
      high = quality - 1
    } else low = quality + 1
  }
  const show = values => values.map((v, i) => v.toFixed(i === 2 ? 4 : 2)).join(' ')
  const good = best && best.avif.length < .97 * before.length
  console.log(name, before.length, show(goal), best ? `-> quality ${best.quality}: ${best.avif.length}, ${show(best.found)}` : '', good ? '' : 'stays WebP')
  keep(name, good && best.avif, source, parts)
}
function keep(name, bytes, source, parts) {
  delete list[name]
  if (bytes) {
    writeFileSync(packedPath(name), bytes)
    list[name] = { original: print(source), ...parts && { kept: bits(parts.cells).toString('base64') } }
  } else rmSync(packedPath(name), { force: true })
  writeFileSync('packed/index.json', JSON.stringify(Object.fromEntries(Object.entries(list).sort()), null, 2) + '\n')
}
const queue = process.argv.length > 2 ? process.argv.slice(2) : [...possible]
await Promise.all([1, 2].map(async () => { while (queue.length) await improve(queue.shift()) }))

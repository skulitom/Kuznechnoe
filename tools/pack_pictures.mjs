// Make AVIF versions of the photographic textures for the published site.
//
//   node tools/pack_pictures.mjs [name ...]
//
// Looks for the smallest AVIF that is at least as close to the original as the
// WebP of the build, by four measures: the error in brightness, the error in
// all colours, the likeness of structures (SSIM), and the tint of small squares,
// because the ground is so dark in places that a slight tint would show. Keeps it
// in packed/ if it saves at least 3 %. Run it again after changing an original.
import { mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs'
import sharp from 'sharp'
import { original, print, webp } from './pagesAssets.mjs'
import { landscapeTextures, pieces, townTextures } from '../src/sceneAssets.js'

sharp.concurrency(4)
const pixels = async file => (await sharp(file).toColourspace('srgb').removeAlpha().raw().toBuffer({ resolveWithObject: true }))
function closeness({ data: a, info: { width, height } }, { data: b }) {
  const count = width * height, A = new Float32Array(count), B = new Float32Array(count)
  let bright = 0, all = 0, alike = 0, blocks = 0
  for (let k = 0, i = 0; k < count; k++, i += 3) {
    A[k] = .299 * a[i] + .587 * a[i + 1] + .114 * a[i + 2]
    B[k] = .299 * b[i] + .587 * b[i + 1] + .114 * b[i + 2]
    bright += (A[k] - B[k]) ** 2
    all += ((a[i] - b[i]) ** 2 + (a[i + 1] - b[i + 1]) ** 2 + (a[i + 2] - b[i + 2]) ** 2) / 3
  }
  for (let y = 0; y + 8 <= height; y += 8) for (let x = 0; x + 8 <= width; x += 8, blocks++) {
    let ma = 0, mb = 0, aa = 0, bb = 0, ab = 0
    for (let j = 0; j < 64; j++) {
      const at = (y + (j >> 3)) * width + x + (j & 7), p = A[at], q = B[at]
      ma += p / 64; mb += q / 64; aa += p * p / 64; bb += q * q / 64; ab += p * q / 64
    }
    alike += (2 * ma * mb + 6.5) * (2 * (ab - ma * mb) + 58.5) / ((ma * ma + mb * mb + 6.5) * (aa - ma * ma + bb - mb * mb + 58.5))
  }
  const decibels = error => 10 * Math.log10(65025 * count / error)
  return [decibels(bright), decibels(all), alike / blocks, -tint(a, b, width, height)]
}

// How far the average colour of a square of 16 pixels is off, for the worst of red, green and blue.
function tint(a, b, width, height) {
  const wide = width >> 4, high = height >> 4, off = [0, 0, 0]
  for (let y = 0; y < high; y++) for (let x = 0; x < wide; x++) for (let c = 0; c < 3; c++) {
    let sum = 0
    for (let j = 0; j < 256; j++) {
      const at = 3 * ((y * 16 + (j >> 4)) * width + x * 16 + (j & 15)) + c
      sum += a[at] - b[at]
    }
    off[c] += (sum / 256) ** 2
  }
  return Math.sqrt(Math.max(...off) / (wide * high))
}

const list = existsSync('packed/index.json') ? JSON.parse(readFileSync('packed/index.json', 'utf8')) : {}
const possible = [...townTextures, ...landscapeTextures, 'ground'].filter(name => !pieces[name] && name !== 'foliage' && name !== 'pioner13')
mkdirSync('packed', { recursive: true })
async function improve(name) {
  if (!possible.includes(name)) throw new Error('Not a photograph without see-through parts: ' + name)
  const source = original(name), before = await webp(name, source).toBuffer(), truth = await pixels(source), goal = closeness(truth, await pixels(before))
  let low = 54, high = 85, best
  while (low <= high) {
    const quality = low + high >> 1, avif = await sharp(source).avif({ quality, effort: 6, chromaSubsampling: '4:2:0' }).toBuffer()
    const found = closeness(truth, await pixels(avif))
    if (found.every((value, i) => value >= goal[i])) {
      best = { avif, quality, found }
      high = quality - 1
    } else low = quality + 1
  }
  const show = values => values.map((v, i) => v.toFixed(i === 2 ? 4 : 2)).join(' ')
  const good = best && best.avif.length < .97 * before.length
  console.log(name, before.length, show(goal), best ? `-> quality ${best.quality}: ${best.avif.length}, ${show(best.found)}` : '', good ? '' : 'stays WebP')
  delete list[name]
  if (good) {
    writeFileSync(`packed/${name}.avif`, best.avif)
    list[name] = print(source)
  } else rmSync(`packed/${name}.avif`, { force: true })
  writeFileSync('packed/index.json', JSON.stringify(Object.fromEntries(Object.entries(list).sort()), null, 2) + '\n')
}
const queue = process.argv.length > 2 ? process.argv.slice(2) : [...possible]
await Promise.all([1, 2].map(async () => { while (queue.length) await improve(queue.shift()) }))

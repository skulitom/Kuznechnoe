import { copyFile, readFile, readdir, writeFile, unlink, mkdir } from 'node:fs/promises'
import { existsSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { places } from '../src/places.js'
import { basename, dirname, join } from 'node:path'
import { gzipSync } from 'node:zlib'
import sharp from 'sharp'
import { layouts, pack, unpack } from '../src/dataPack.js'
import { downloads } from '../src/downloads.js'
import { landscapeTextures, paints, maskPath, masks, pieceAt, pieces, townTextures, texturePath } from '../src/sceneAssets.js'

// Check the actual round trip on each build.
export function packData(name, input) {
  const packed = pack(name, input)
  if (!input.equals(Buffer.from(unpack(name, packed)))) throw new Error('Round trip failed: ' + name)
  return gzipSync(packed, { level: 9 })
}

// Pictures packed by tools/pack_pictures.mjs, as long as nobody has changed the
// originals since, or put a part on a wall that is not kept in the packed one.
// Any other is served whole, as WebP, until it is packed again. `used` tells
// which parts the walls need now.
const print = file => createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 16)
export const original = (name, root = 'public') => join(root, texturePath(name, false))
export const packedPath = (name, root = '.') => join(root, 'packed', basename(texturePath(name, true, [name])))
export const bits = cells => Buffer.from(Array.from({ length: Math.ceil(cells.length / 8) }, (_, i) => cells.slice(8 * i, 8 * i + 8).reduce((byte, one, j) => byte | one << j, 0)))
export function packedPictures(used, root = '.') {
  const list = join(root, 'packed/index.json')
  if (!existsSync(list)) return []
  return Object.entries(JSON.parse(readFileSync(list, 'utf8'))).filter(([name, { original: mark, kept }]) => {
    const parts = kept && Buffer.from(kept, 'base64')
    const fresh = existsSync(packedPath(name, root)) && print(original(name, join(root, 'public'))) === mark &&
      (!kept || used?.[name] && bits(used[name].cells).every((byte, i) => !(byte & ~parts[i])))
    if (!fresh) console.warn(`${name} or the walls with it have changed. Run node tools/pack_pictures.mjs ${name} to make its download smaller again.`)
    return fresh
  }).map(([name]) => name)
}
export { print }

// Nothing can be built before these are here. The page asks for them together
// with the script, which would otherwise have to arrive first. The land comes
// first, then what the walls are painted from. The statue and the trees are put
// up later, so they must not hold up any of these.
export const firstFiles = packed => [
  'geo/town.json', 'geo/far.bin', 'geo/height.packed.bin',
  ...paints.map(name => texturePath(name, true, packed)),
]

// The page knows each file by its contents, since the date says nothing on GitHub Pages.
export const markOf = bytes => createHash('sha256').update(bytes).digest('base64').slice(0, 12)
export async function markFiles(dir, first) {
  const marks = {}
  for (const folder of ['geo', 'textures']) for (const name of (await readdir(join(dir, folder))).sort()) {
    marks[folder + '/' + name] = markOf(await readFile(join(dir, folder, name)))
  }
  for (const path of first) if (!marks[path]) throw new Error('Not in the build: ' + path)
  const code = (await readdir(join(dir, 'assets'))).filter(name => name.endsWith('.js')).sort().map(name => 'assets/' + name)
  const scripts = code.filter(path => /\/(ground|paint)Worker-/.test(path))
  if (scripts.length !== 2) throw new Error('The scripts of the workers have other names now')
  const page = join(dir, 'index.html'), text = await readFile(page, 'utf8'), place = '<script type="module"'
  if (text.split(place).length !== 2) throw new Error('No single place for the downloads in the page')
  const script = `<script id="downloads">window.downloads=(${downloads})(${[marks, first, scripts].map(list => JSON.stringify(list))})</script>`
  // The build only has the parts of our script fetched early. As scripts of their own, in the
  // same order, they also run while the next ones are still on their way. What is imported on
  // demand is only fetched: the next publication removes it while someone still walks.
  const early = /\s*<link rel="modulepreload" crossorigin href="([^"]+)">/g
  const parts = [...text.matchAll(early)].map(([, path]) => `${place} crossorigin src="${path}"></script>`)
  const later = code.filter(path => !scripts.includes(path) && !text.includes(path)).map(path => `  <link rel="modulepreload" crossorigin href="./${path}">\n  `)
  await writeFile(page, text.replace(early, '').replace(place, () => [script, ...parts, place].join('\n    ')).replace('</head>', () => later.join('') + '</head>'))
}

// Cut the needed parts out of a picture and put them side by side.
async function strip(name, source) {
  const parts = pieces[name], width = pieceAt(name, parts.length) - 8, height = Math.max(...parts.map(part => part[3]))
  const layers = await Promise.all(parts.map(async ([left, top, width, height], i) =>
    ({ input: await sharp(source).ensureAlpha().extract({ left, top, width, height }).png().toBuffer(), left: pieceAt(name, i), top: 0 })))
  return sharp({ create: { width, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(layers).png().toBuffer()
}

// Preserve the exact tile dimensions and UVs of the photographic atlases. More
// effort would make these smaller, but also a little less like the originals.
export const webp = (name, source) => sharp(source).webp({
  quality: name.endsWith('_n') ? 93 : name.endsWith('work') || name === 'terraces' ? 76 : 85,
  alphaQuality: 100,
})

// Nobody sees most colours of these leaves. The windows of the parked cars only take their
// shapes, which stay exact. The windows of the Solnishko shop are painted from the upper half,
// but faintly, so that a little less does for them.
export async function leaves(source) {
  const { data, info } = await sharp(source).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  for (let i = data.length / 2; i < data.length; i++) if (i % 4 < 3) data[i] = 0
  return sharp(data, { raw: info }).webp({ quality: 76, alphaQuality: 100 })
}

// One entry per output, even after many edits. The first 32 bytes check the
// recipe, input and encoded bytes together, so a partial write is a miss too.
export async function imageCache(directory, recipe) {
  await mkdir(directory, { recursive: true })
  return async (source, output, encode) => {
    // A gallery preview and a full texture can both be called terraces.webp.
    const name = basename(dirname(output)) + '-' + basename(output)
    const file = join(directory, name + '.bin')
    const input = await readFile(source)
    const key = createHash('sha256').update(JSON.stringify([recipe, name, input.length])).update(input)
    const digest = bytes => key.copy().update(bytes).digest()
    const saved = await readFile(file).catch(error => {
      if (error.code !== 'ENOENT') throw error
    })
    let bytes = saved?.subarray(32)
    if (!saved || !saved.subarray(0, 32).equals(digest(bytes))) {
      bytes = await encode(input)
      await writeFile(file, Buffer.concat([digest(bytes), bytes]))
    }
    await writeFile(output, bytes)
  }
}

export async function pagesAssets(dir, packed) {
  const image = await imageCache('.cache/webp', [sharp.versions, print('tools/pagesAssets.mjs'), print('src/sceneAssets.js')])
  for (const name in layouts) {
    const stem = join(dir, 'geo', name)
    await writeFile(stem + '.packed.bin', packData(name, await readFile(stem + '.bin')))
  }
  // The maps of the land keep every pixel.
  for (const name of masks) {
    const source = join(dir, maskPath(name, false)), output = join(dir, maskPath(name, true))
    await image(source, output, input => sharp(input).webp({ lossless: true, exact: true, quality: 100, effort: 6 }).toBuffer())
    const [before, after] = await Promise.all([source, output].map(file => sharp(file).removeAlpha().toColourspace('srgb').raw().toBuffer()))
    if (!before.equals(after)) throw new Error('Round trip failed: ' + name)
    await unlink(source)
  }
  for (const name in pieces) {
    const source = join(dir, texturePath(name, false))
    await image(source, join(dir, texturePath(name, true)), async input => {
      // The small windows are cheap to keep exactly as they are in the photograph.
      return sharp(await strip(name, input)).webp(name === 'school' ? { lossless: true, quality: 100, effort: 6 } : { quality: 85, alphaQuality: 100 }).toBuffer()
    })
    await unlink(source)
  }
  // Older browsers still get the WebP of these.
  for (const name of packed) await copyFile(packedPath(name), join(dir, texturePath(name, true, [name])))
  // Limit concurrent full-resolution decodes on small CI runners.
  const queue = [...townTextures, ...landscapeTextures, 'ground'].filter(name => !pieces[name])
  async function encode() {
    while (queue.length) {
      const name = queue.pop()
      const source = join(dir, texturePath(name, false))
      const output = join(dir, texturePath(name, true, []))
      if (output === source) continue
      await image(source, output, async input => (name === 'foliage' ? await leaves(input) : webp(name, input)).toBuffer())
      await unlink(source)
    }
  }
  await Promise.all([encode(), encode()])

  // The scroll strip is only 160 CSS pixels wide per tile. Leave the full
  // pictures untouched for the gallery.
  const previews = join(dir, 'previews')
  await mkdir(previews, { recursive: true })
  for (const id of new Set(places.map(place => place.photos[0]))) {
    await image(join(dir, 'photos', id + '.jpg'), join(previews, id + '.webp'),
      input => sharp(input).resize(320, 208, { fit: 'cover' }).webp({ quality: 78 }).toBuffer())
  }
}

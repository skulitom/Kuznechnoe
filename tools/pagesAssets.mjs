import { readFile, writeFile, unlink, mkdir } from 'node:fs/promises'
import { places } from '../src/places.js'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import sharp from 'sharp'
import { channels, restoreGrid, landscapeTextures, townTextures, texturePath } from '../src/sceneAssets.js'

// Separate low/high bytes of neighbouring differences so the repeated
// sign bytes compress well. Check the actual round trip on each build.
export function packGrid(input, stride) {
  const length = input.length / 2
  const packed = Buffer.alloc(input.length)
  for (let i = 0, k = 0; i < stride; i++) {
    let previous = 0
    for (let j = i; j < length; j += stride, k++) {
      const word = input.readUInt16LE(2 * j)
      const delta = word - previous
      packed[k] = delta
      packed[k + length] = delta >> 8
      previous = word
    }
  }
  if (!input.equals(Buffer.from(restoreGrid(packed, stride)))) throw new Error('Terrain round trip failed')
  return gzipSync(packed)
}

export async function pagesAssets(dir) {
  for (const [name, stride] of Object.entries(channels)) {
    const stem = join(dir, 'geo', name)
    const raw = await readFile(stem + '.bin')
    await writeFile(stem + '.delta.bin', packGrid(raw, stride))
  }
  // Limit concurrent full-resolution decodes on small CI runners.
  const queue = [...townTextures, ...landscapeTextures, 'ground']
  async function encode() {
    while (queue.length) {
      const name = queue.pop()
      const source = join(dir, texturePath(name, false))
      const output = join(dir, texturePath(name, true))
      if (output === source) continue
      // Preserve the exact tile dimensions and UVs of the photographic atlases.
      const quality = name.endsWith('_n') ? 93 : name.endsWith('work') || name === 'terraces' ? 76 : 85
      await sharp(source).webp({ quality, alphaQuality: 100 }).toFile(output)
      await unlink(source)
    }
  }
  await Promise.all([encode(), encode()])

  // The scroll strip is only 160 CSS pixels wide per tile. Leave the full
  // photographs untouched for the gallery, credits and projected facades.
  const previews = join(dir, 'previews')
  await mkdir(previews, { recursive: true })
  for (const id of new Set(places.map(place => place.photos[0]))) {
    await sharp(join(dir, 'photos', id + '.jpg'))
      .resize(320, 208, { fit: 'cover' })
      .webp({ quality: 78 })
      .toFile(join(previews, id + '.webp'))
  }
}

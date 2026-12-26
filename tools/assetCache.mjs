import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { createHash } from 'node:crypto'

export const print = file => createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 16)

// One entry per output, even after many edits. The first 32 bytes check the
// recipe, input and encoded bytes together, so a partial write is a miss too.
export async function assetCache(directory, recipe) {
  await mkdir(directory, { recursive: true })
  return async (source, output, encode, verify) => {
    // A gallery preview and a full texture can both be called terraces.webp.
    const name = basename(dirname(output)) + '-' + basename(output)
    const file = join(directory, name + '.bin')
    const input = await readFile(source)
    const key = createHash('sha256').update(JSON.stringify([recipe, name, input.length])).update(input)
    const digest = bytes => key.copy().update(bytes).digest()
    const saved = await readFile(file).catch(error => {
      if (error.code !== 'ENOENT') throw error
    })
    const cached = saved?.subarray(32)
    const hit = saved && saved.subarray(0, 32).equals(digest(cached))
    const bytes = hit ? cached : await encode(input)
    await verify?.(input, bytes)
    if (!hit) await writeFile(file, Buffer.concat([digest(bytes), bytes]))
    await writeFile(output, bytes)
  }
}

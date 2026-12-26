// The website and Friends share the same walls. Keep just the last scan.
// The originals, packed files and their index are checked separately on every build.
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { deserialize, serialize } from 'node:v8'
import { REVISION } from 'three'

function inputs(root, margin) {
  const hash = createHash('sha256').update(JSON.stringify([process.version, process.arch, process.platform, REVISION, margin]))
  const files = ['package-lock.json', 'tools/usedPhotos.mjs', 'tools/wallCache.mjs'].map(file => join(root, file))
  for (const folder of ['src', 'public/geo']) {
    const entries = readdirSync(join(root, folder), { recursive: true, withFileTypes: true })
    for (const entry of entries) if (!entry.isDirectory()) files.push(join(entry.parentPath, entry.name))
  }
  for (const file of files.sort()) {
    const bytes = readFileSync(file)
    hash.update(JSON.stringify([file, bytes.length])).update(bytes)
  }
  return hash.digest()
}

async function scanTown(margin) {
  const { usedParts } = await import('./usedPhotos.mjs')
  return usedParts(margin)
}

export async function cachedWalls(margin, root = '.', scan = scanTown) {
  const folder = join(root, '.cache'), path = join(folder, 'walls.bin')
  const key = inputs(root, margin)
  const digest = data => createHash('sha256').update(key).update(data).digest()
  try {
    const saved = readFileSync(path), data = saved.subarray(32)
    if (saved.subarray(0, 32).equals(digest(data))) return deserialize(data)
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  const used = await scan(margin)
  // Don't remember a town that was being edited while we built it.
  if (inputs(root, margin).equals(key)) {
    const data = serialize(used)
    mkdirSync(folder, { recursive: true })
    writeFileSync(path, Buffer.concat([digest(data), data]))
  }
  return used
}

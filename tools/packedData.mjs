import { join } from 'node:path'
import { gzipSync, gunzipSync } from 'node:zlib'
import { layouts, pack, unpack } from '../src/dataPack.js'
import { assetCache, print } from './assetCache.mjs'

export const packData = (name, input) => gzipSync(pack(name, input), { level: 9 })

// Share compressed files between local builds, but still run the full
// decoding path against the original data on every build.
export async function packGeo(dir, cache = '.cache/packed') {
  const data = await assetCache(cache, [process.versions.zlib, print('tools/packedData.mjs'), print('src/dataPack.js')])
  for (const name in layouts) {
    const stem = join(dir, 'geo', name)
    await data(stem + '.bin', stem + '.packed.bin', input => packData(name, input), (input, bytes) => {
      if (!input.equals(Buffer.from(unpack(name, gunzipSync(bytes))))) throw new Error('Round trip failed: ' + name)
    })
  }
}

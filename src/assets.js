import { layouts, unpack } from './dataPack.js'

// A standalone, offline copy can supply object URLs for the same public assets.
// It has only those pictures that every browser can read.
export const asset = (path) => window.bundledAssets?.[path] || window.bundledAssets?.[path.replace(/\.avif$/, '.webp')] || './' + path
// The published page has its own way to fetch these (src/downloads.js).
export const download = (url, options) => globalThis.downloads ? globalThis.downloads.get(url, options) : fetch(url, options)
export const photoURL = (id) => asset('photos/' + id + '.jpg')
export const previewURL = (id) =>
  import.meta.env?.PROD && !window.bundledAssets ? asset('previews/' + id + '.webp') : photoURL(id)

export async function binary(name) {
  const stem = 'geo/' + name
  if (import.meta.env?.PROD && layouts[name] && !window.bundledAssets && typeof DecompressionStream === 'function') {
    try {
      const response = await download(asset(stem + '.packed.bin'))
      if (response.ok) {
        const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
        return unpack(name, new Uint8Array(await new Response(stream).arrayBuffer()))
      }
    } catch {
      // Recover from an interrupted or undecodable download using the raw file.
    }
  }
  const raw = await download(asset(stem + '.bin'))
  if (!raw.ok) throw new Error('Failed to load ' + stem)
  return raw.arrayBuffer()
}

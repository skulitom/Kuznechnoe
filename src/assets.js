import { channels, restoreGrid } from './sceneAssets.js'

// A standalone, offline copy can supply object URLs for the same public assets.
export const asset = (path) => window.bundledAssets?.[path] || './' + path
export const photoURL = (id) => asset('photos/' + id + '.jpg')
export const previewURL = (id) =>
  import.meta.env?.PROD && !window.bundledAssets ? asset('previews/' + id + '.webp') : photoURL(id)

export async function binary(name) {
  const stem = 'geo/' + name
  const stride = channels[name]
  if (import.meta.env?.PROD && stride && !window.bundledAssets && typeof DecompressionStream === 'function') {
    try {
      const response = await fetch(asset(stem + '.delta.bin'))
      if (response.ok) {
        const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
        return restoreGrid(new Uint8Array(await new Response(stream).arrayBuffer()), stride)
      }
    } catch {
      // Recover from an interrupted or undecodable download using the raw grid.
    }
  }
  const raw = await fetch(asset(stem + '.bin'))
  if (!raw.ok) throw new Error('Failed to load ' + stem)
  return raw.arrayBuffer()
}

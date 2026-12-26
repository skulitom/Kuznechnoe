import * as T from 'three'

// Bake a small one-channel shadow map when the shop is fitted. Each plinth
// shades just its footprint and a soft skirt around it. Adjacent cases share
// the darker value so there is no seam where they meet.
export function floorShade({ left, right, front, back }, cubes) {
  const w = Math.min(256, Math.ceil((right - left) * 16))
  const h = Math.min(256, Math.ceil((back - front) * 16))
  const dx = (right - left) / w, dd = (back - front) / h
  const pixels = new Uint8Array(w * h).fill(255)
  for (const [x, y, z, width, height, depth, , angle, tilt, roll] of cubes) {
    const bottom = y - height / 2
    if (bottom > 0.14 || y + height / 2 < 0.08 || height < 0.07 || tilt || roll) continue
    const c = Math.cos(angle), s = Math.sin(angle)
    const pad = 0.32 + Math.min(height, 1) * 0.4
    const strength = 0.6 - Math.max(0, bottom) * 1.4
    const rx = (Math.abs(c) * width + Math.abs(s) * depth) / 2 + pad
    const rd = (Math.abs(c) * depth + Math.abs(s) * width) / 2 + pad
    const x0 = Math.max(0, Math.floor((x - left - rx) / dx))
    const d0 = Math.max(0, Math.floor((-z - front - rd) / dd))
    const x1 = Math.min(w, Math.ceil((x - left + rx) / dx))
    const d1 = Math.min(h, Math.ceil((-z - front + rd) / dd))
    for (let j = d0; j < d1; j++) {
      const v = front + (j + 0.5) * dd + z
      for (let i = x0; i < x1; i++) {
        const u = left + (i + 0.5) * dx - x
        const a = Math.max(0, Math.abs(u * c + v * s) - width / 2)
        const b = Math.max(0, Math.abs(v * c - u * s) - depth / 2)
        const fade = Math.max(0, 1 - Math.sqrt(a * a + b * b) / pad)
        const k = j * w + i
        pixels[k] = Math.min(pixels[k], 255 * (1 - strength * fade * fade))
      }
    }
  }
  const shade = new T.DataTexture(pixels, w, h, T.RedFormat)
  shade.minFilter = shade.magFilter = T.LinearFilter
  shade.needsUpdate = true
  return shade
}

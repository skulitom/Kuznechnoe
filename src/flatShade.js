import { furniture } from './flatPlan.js'
import { away } from './sheet.js'

export function floorShade(surface) {
  return away(surface, 'floorShade')(256, 512, function* (g) {
    g.fillStyle = 'white'
    g.fillRect(0, 0, 256, 512)
    for (const blur of [6, 2]) {
      g.filter = 'blur(' + blur + 'px)'
      g.fillStyle = 'rgba(0,0,0,.24)'
      for (const [l, a, r, b] of Object.values(furniture))
        g.fillRect(30 + l * 34, 310 - b * 34, (r - l) * 34, (b - a) * 34)
    }
    // Keep a second, tileable field for the mottled wallpaper in the green
    // channel, and small pearly flakes for the hall in the blue one. Only
    // the red channel is used for the floor contact shadow.
    const pixels = g.getImageData(0, 0, 256, 512)
    const { sin, abs, min, max, PI } = Math
    let seed = 89
    for (let i = 1; i < pixels.data.length; i += 4) {
      if (i % 16384 === 1) yield
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      pixels.data[i] = seed >>> 24
      const u = (((i >> 2) % 256) * PI) / 128, v = ((i >> 10) * PI) / 128
      const curl = sin(11 * u + 2.3 * sin(9 * v + 1.7 * sin(5 * u)) + 1.4 * sin(7 * u - 8 * v))
      const flake = sin(10 * u + 2 * sin(8 * v)) * sin(11 * v + 2.1 * sin(9 * u + sin(4 * v)))
      const rim = 1 - min(1, abs(flake - 0.16) / 0.13)
      pixels.data[i + 1] = 118 + 62 * min(1, max(0, flake * 3 - 0.4)) + 26 * curl - 34 * rim
    }
    g.putImageData(pixels, 0, 0)
  }, { willReadFrequently: true })
}

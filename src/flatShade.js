import { chairs, furniture } from './flatPlan.js'
import { away } from './sheet.js'

export function floorShade(surface) {
  return away(surface, 'floorShade')(256, 512, function* (g) {
    let seed = 89
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    const { sin, cos, abs, min, max, PI } = Math
    // Bundles of curled strokes, combed into the plaster of the papers. Those
    // near an edge are drawn again on the far side, so that the pattern repeats.
    g.fillStyle = '#808080'
    g.fillRect(0, 0, 256, 512)
    g.lineCap = 'round'
    for (let i = 0; i < 520; i++) {
      if (i % 125 === 124) {
        // The canvas only draws once somebody looks at it.
        g.getImageData(0, 0, 1, 1)
        yield
      }
      const x = rand() * 256, y = rand() * 512, a = rand() * 2 * PI, l = 6 + 9 * rand(), bend = l * (rand() < 0.5 ? -1 : 1) * (0.5 + 0.7 * rand())
      const light = i % 5 < 3, bundle = light ? 3 : 1, c = cos(a), s = sin(a)
      g.strokeStyle = light ? 'rgba(255,255,255,.42)' : 'rgba(0,0,0,.5)'
      g.lineWidth = light ? 1.5 : 1
      for (const u of [x - 256, x, x + 256]) for (const v of [y - 512, y, y + 512]) {
        if (u < -20 || u > 276 || v < -20 || v > 532) continue
        for (let k = 0; k < bundle; k++) {
          const p = u - s * k * 2.6, q = v + c * k * 2.6
          g.beginPath()
          g.moveTo(p - c * l, q - s * l)
          g.quadraticCurveTo(p - s * bend, q + c * bend, p + c * l, q + s * l)
          g.stroke()
        }
      }
    }
    const strokes = g.getImageData(0, 0, 256, 512).data
    yield
    g.fillStyle = 'white'
    g.fillRect(0, 0, 256, 512)
    for (const blur of [6, 2]) {
      g.filter = 'blur(' + blur + 'px)'
      g.fillStyle = 'rgba(0,0,0,.24)'
      let i = 0
      for (const [name, [l, a, r, b]] of Object.entries(furniture)) {
        // Movable chairs cast their own shadows at their current positions.
        if (chairs.some(c => c.name === name)) continue
        g.fillRect(30 + l * 34, 310 - b * 34, (r - l) * 34, (b - a) * 34)
        if (++i % 6 === 0) {
          g.getImageData(0, 0, 1, 1)
          yield
        }
      }
    }
    // Keep a second, tileable field for the mottled wallpaper in the green
    // channel, and the combed strokes over soft pearly flakes in the blue one.
    // Only the red channel is used for the floor contact shadow.
    const pixels = g.getImageData(0, 0, 256, 512)
    for (let i = 1; i < pixels.data.length; i += 4) {
      if (i % 16384 === 1) yield
      pixels.data[i] = rand() * 256
      const u = (((i >> 2) % 256) * PI) / 128, v = ((i >> 10) * PI) / 128
      const curl = sin(11 * u + 2.3 * sin(9 * v + 1.7 * sin(5 * u)) + 1.4 * sin(7 * u - 8 * v))
      const flake = sin(10 * u + 2 * sin(8 * v)) * sin(11 * v + 2.1 * sin(9 * u + sin(4 * v)))
      const rim = 1 - min(1, abs(flake - 0.16) / 0.13)
      pixels.data[i + 1] = strokes[i] - 8 + 24 * min(1, max(0, flake * 3 - 0.4)) + 10 * curl - 12 * rim
    }
    g.putImageData(pixels, 0, 0)
  }, { willReadFrequently: true })
}

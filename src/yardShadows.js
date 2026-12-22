import { market, marketLawns, marketVerge, windowSteps, docks, shedCenter, storeShed, palletStacks, yardBins, binFence } from './novostroyekPlan.js'
import { away } from './sheet.js'

export function yardShadows(surface) {
  return away(surface, 'yardShadows')(1020, 780, (c) => {
    c.scale(20, 20)
    c.translate(18, 7)
    const shadow = (x, d, w, l, t, alpha) => {
      c.fillStyle = 'rgba(24,20,19,' + alpha + ')'
      c.filter = 'blur(' + t + 'px)'
      c.fillRect(x - w / 2, d - l / 2, w, l)
    }
    for (const edge of [...marketLawns, marketVerge]) {
      c.beginPath()
      for (const [u, v] of edge) c.lineTo(u, -v)
      if (edge !== marketVerge) c.closePath()
      c.lineWidth = .21
      c.lineJoin = 'round'
      c.strokeStyle = 'rgba(40,31,19,.41)'
      c.filter = 'blur(1.7px)'
      c.stroke()
    }
    const { width, start, top, count, run } = windowSteps
    const end = top + (count - 1) * run
    shadow(-width / 2, (start + end) / 2, width, end - start, 3, .48)
    shadow(0, market.d / 2, .43, market.d, 4, .57)
    shadow(15, 17.85, 30, 0.44, 5, 0.55)
    for (const { side, mid, width, depth } of docks) {
      if (side) continue
      shadow(market.w - mid, market.d + depth / 2, width, depth, 6, 0.52)
    }
    for (const [x, v] of [...palletStacks, ...yardBins]) {
      shadow(x, -v, 1.42, 1.12, 4, 0.51)
      shadow(x, -v, 0.99, 0.77, 2, 0.32)
    }
    shadow(shedCenter[0], -shedCenter[1], storeShed.w + 0.26, storeShed.d + 0.24, 6, 0.55)
    for (const [x, v, w, d] of binFence) shadow(x, -v, w + 0.26, d + 0.16, 4, 0.42)
    c.filter = 'none'
  })
}

// E does what the player is looking at. Each `provide` may offer one thing and
// says how far from the middle of the view it is, in radians. The first in line
// goes first when both are about as close, and right in the middle nothing else
// is asked.
export function choose(providers) {
  let best
  for (const provide of providers) {
    const next = provide()
    if (!next || (best && next.off > Math.min(.12, best.off - .1))) continue
    best = next
    if (best.off < .1) break
  }
  return best
}

// A seat can still be offered directly below the player, or behind them.
// Let the action button stand alone if the ring would fall outside the view.
export function focusPosition(offer, project, width, height) {
  if (!offer?.at) return
  const { x, y, z } = offer.at
  const [u, v, depth] = project(x, y, z)
  if (depth >= -1 && depth <= 1 && u >= 10 && v >= 10 && u <= width - 10 && v <= height - 10)
    return [Math.round(u), Math.round(v)]
}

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

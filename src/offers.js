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

// These providers return the actual object in the world. Buying, throwing
// things away and spending supplies still require the action button.
const objects = new Set(['cat', 'animal', 'find', 'plant', 'strip', 'tin'])
function tappable(offer) {
  if (!offer?.at || !offer.what) return false
  const { kind, what, id } = offer
  return objects.has(kind) || kind === 'seat' || kind === 'lamp' ||
    kind === 'action' && what === 'pickup' && id != null
}

// Read the ring the player can see. It has no box while a menu or belt hides
// it, and its 16 px drawing can stay small inside a finger-sized target.
export function tappedOffer(offer, mark, { clientX, clientY }) {
  if (!tappable(offer) || mark.hidden) return
  const { left, top, width, height } = mark.getBoundingClientRect()
  if (width && height && Math.hypot(clientX - left - width / 2, clientY - top - height / 2) <= 24) return offer
}

export function sameOffer(first, next) {
  if (!tappable(first) || !tappable(next) || first.kind !== next.kind) return false
  if (first.kind === 'action') return first.id === next.id
  if (objects.has(first.kind)) return first.what === next.what
  // Seats and switches are calculated anew each time. A neighbour may have
  // taken this exact place on a bench, or already turned the light on.
  const a = first.what, b = next.what
  if (first.kind === 'lamp') return a.name === b.name && a.on === b.on && first.at === next.at
  return a.x === b.x && a.y === b.y && a.z === b.z && a.yaw === b.yaw && a.lying === b.lying
}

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

const directed = offer => offer?.kind === 'pal' || offer?.kind === 'help' || offer?.kind === 'belay'
function samePal(a, b) {
  return directed(a) && a.kind === b?.kind && a.visit === b.visit &&
    a.what.friend?.slot === b.what.friend?.slot && a.what.act === b.what.act && a.what.k === b.what.k &&
    !!a.what.cancel === !!b.what.cancel && !!a.what.pocket === !!b.what.pocket
}
function sameRope(a, b) {
  if (a?.kind !== 'rope' || b?.kind !== 'rope' || a.what.act !== b.what.act) return false
  if (a.what.act !== 'tie') return a.what.id === b.what.id
  return a.what.rope.x === b.what.rope.x && a.what.rope.z === b.what.rope.z
}

// A pocket action names what will happen and, where it matters, the exact
// object or person it belongs to. A stale button must never spend a different
// supply, switch recipients or fall through to an unrelated action.
export function sameIntent(a, b) {
  return !!a?.intent && a.kind === b?.kind && a.intent === b.intent && a.subject === b.subject &&
    (!directed(a) || samePal(a, b))
}

// Only the first action competes with other objects in the scene. The
// remaining choices belong to this one target and share its reach check.
export function choices(list) {
  const [first, ...more] = list
  return more.length ? { ...first, more } : first
}

export function resolveChoice(current, picked) {
  if (sameIntent(current, picked)) return current
  return current?.more?.find(other => sameIntent(other, picked))
}

// While walking, an ordinary glance can reuse the last answer for 100 ms.
// Check a turn immediately, then limit full searches during a continuous pan.
// At a shelf even a small correction can point at a different pack, so in
// between those searches check just the shelf under the crosshair.
export function actionPrompt(s, find, shelf, missing) {
  let shown, x, z, height, yaw, pitch
  let checked = -Infinity, turnAt = -Infinity, next = Infinity
  function clear() {
    shown = undefined
    checked = turnAt = -Infinity
    next = Infinity
  }
  // Ask again on the next frame. Keep the displayed offer for a press
  // that arrives before the button has caught up.
  function refresh() {
    next = -Infinity
  }
  function update(now) {
    if (s.mode !== 'walk') return clear()
    const y = s.jump - s.crouch + s.bob
    const buying = shown?.kind === 'ware'
    const turned = Math.max(Math.abs(yaw - s.yaw), Math.abs(pitch - s.pitch)) > (buying ? .005 : .045)
    // Walking straight across empty ground keeps the usual search rate.
    const moved = shown && Math.max(Math.abs(x - s.x), Math.abs(z - s.z), Math.abs(height - y)) > (buying ? .01 : .12)
    const changed = checked !== -Infinity && (turned || moved)
    const gone = buying ? shown.what.gone : shown?.what === 'pickup' && missing(shown.id)
    next = Math.min(next, checked + 100, changed ? turnAt : Infinity)
    if (now < next && !gone) {
      if (!buying || !changed) return shown
      shown = shelf()
    } else {
      if (changed) turnAt = now + 32
      checked = now
      next = Infinity
      shown = find()
    }
    x = s.x
    z = s.z
    height = y
    yaw = s.yaw
    pitch = s.pitch
    return shown
  }
  // Input can arrive before the next paint. Re-check reach and competing
  // actions, and never substitute another pack for the one on the button.
  function action(expected, picked) {
    const current = find()
    checked = -Infinity
    if (picked?.intent) return resolveChoice(current, picked)
    // A pointer can stay down across several repaints, even on a single
    // action. Check the original target as well as the last painted one.
    if (picked && !sameButton(picked, current)) return
    if (expected && !sameOffer(expected, current)) return
    if ((shown?.intent || current?.intent) && !sameIntent(shown, current)) return
    // A friend can take the displayed item between frames. E and the
    // controller must not pick up its neighbour or use a nearby switch.
    if (shown && (shown.kind === 'action' || current?.kind === 'action') && !sameButton(shown, current)) return
    if ((shown?.kind === 'ware' || current?.kind === 'ware') && !sameButton(shown, current)) return
    // Boarding clears the prompt before the next frame offers to step
    // down. That seated action has no ring, so compare the ride directly.
    if (shown?.kind === 'siding' || current?.kind === 'siding') {
      if (shown?.kind !== current?.kind || shown.what !== current.what || shown.act !== current.act) return
    }
    // A small step at a cliff can change "Tie" into "Climb down". Never
    // spend the rope or go over the edge on a press meant for the other.
    if ((shown?.kind === 'rope' || current?.kind === 'rope') && !sameRope(shown, current)) return
    if ((shown?.kind === 'strand' || current?.kind === 'strand') && !sameOffer(shown, current)) return
    // A pulled drawer can reveal a second action at the same screen point.
    // Never take the contents on a press that was still showing the handle.
    if ((shown?.kind === 'fixture' || shown?.kind === 'carton') && !sameOffer(shown, current)) return
    // A hand can finish a throw before the label changes. Never spend
    // other empties or take a letter on a second press meant for one pack.
    if (shown?.kind === 'discard' || current?.kind === 'discard') {
      if (shown?.kind !== current?.kind || shown.what !== current.what || shown.at !== current.at) return
    }
    // A friend can sit down while a hand reaches for a moving board.
    // Do not turn that press into a push or steal it for the next seat.
    if (shown?.kind === 'playground' && shown.at && !sameOffer(shown, current)) return
    if (shown?.kind === 'seat' && shown.what.chair && shown.at && !sameOffer(shown, current)) return
    // A second friend can cross the reticle between a paint and a tap.
    // Poses change continuously, but the visit belongs to this player.
    if (directed(shown) || directed(current)) {
      if (!samePal(shown, current)) return
    }
    return current
  }
  return { clear, refresh, update, action, due: now => now >= next, get shown() { return shown } }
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
const objects = new Set(['market', 'carton', 'anomaly', 'calendar', 'roomReply', 'thread', 'cat', 'animal', 'banknote', 'token', 'slip', 'claim', 'tune', 'railway', 'sketch', 'writerRadio', 'grandma', 'specimen', 'strand', 'feeder', 'shift', 'parcel', 'tare', 'shoes', 'hallClothes', 'dressings', 'find', 'plant', 'strip', 'tin'])
function tappable(offer) {
  if (!offer?.at || !offer.what) return false
  if (offer.kind === 'fixture' || offer.kind === 'discard') return true
  const { kind, what, id } = offer
  return objects.has(kind) || kind === 'heavy' && what.act === 'push' || kind === 'hoop' || kind === 'sandcastle' || kind === 'playground' || kind === 'cycle' || kind === 'seat' || kind === 'lamp' || kind === 'carbonDoor' || kind === 'direct' || kind === 'samovar' || kind === 'teaLift' || kind === 'coachGlass' || kind === 'loadHatch' || kind === 'siding' ||
    kind === 'action' && what === 'pickup' && id != null
}

function sameButton(first, next) {
  if (!first || !next || next.intent || first.kind !== next.kind || first.id !== next.id) return false
  if (tappable(first) || tappable(next)) return sameOffer(first, next)
  if (first.kind === 'rope') return sameRope(first, next)
  if (directed(first)) return samePal(first, next)
  if (first.kind === 'bin' && first.at !== next.at) return false
  if (first.kind === 'ware') return first.what === next.what && first.stock?.part === next.stock?.part
  if (first.what === next.what) return true
  if (!first.what || !next.what || typeof first.what !== 'object' || typeof next.what !== 'object') return false
  // Some targets, such as the rope and the bars, recalculate the
  // available move each frame. Their usual reach checks still apply.
  return first.what.act === next.what.act && first.what.slot === next.what.slot && first.what.id === next.what.id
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
  if ((first.intent || next.intent) && !sameIntent(first, next)) return false
  if (first.kind === 'fixture') {
    const a = first.what, b = next.what
    return a.act === b.act && a.index === b.index && a.open === b.open && a.out === b.out
  }
  if (first.kind === 'sandcastle') {
    const a = first.what, b = next.what
    return a.site === b.site && a.code === b.code && a.i === b.i
  }
  if (first.kind === 'playground') {
    const a = first.what, b = next.what
    return a.key === b.key && a.seat === b.seat && a.act === b.act && a.slot === b.slot
  }
  if (first.kind === 'hoop' || first.kind === 'cycle' || first.kind === 'heavy') return first.what.id === next.what.id
  if (first.kind === 'coachGlass') return first.what === next.what && first.act === next.act && first.seat === next.seat
  if (first.kind === 'carbonDoor' || first.kind === 'direct' || first.kind === 'samovar' || first.kind === 'teaLift' || first.kind === 'loadHatch' || first.kind === 'siding')
    return first.what === next.what && first.act === next.act
  if (first.kind === 'action') return first.id === next.id
  if (first.kind === 'discard') return first.what === next.what && first.at === next.at
  if (first.kind === 'strand' && first.what.act === 'rescue')
    return next.what.act === 'rescue' && first.what.slot === next.what.slot && first.what.visit === next.what.visit
  if (objects.has(first.kind)) return first.what === next.what
  // Seats and switches are calculated anew each time. A neighbour may have
  // taken this exact place on a bench, or already turned the light on.
  const a = first.what, b = next.what
  if (first.kind === 'lamp') return a.name === b.name && a.on === b.on && first.at === next.at
  return a.x === b.x && a.y === b.y && a.z === b.z && a.yaw === b.yaw && a.lying === b.lying
}

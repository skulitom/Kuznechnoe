import { binKey, collectionStop, quantity } from './collection.js'
import { titleOf } from './items.js'
import { tr } from './language.js'
import { paperBearing } from './routeSlip.js'

const number = b => '№' + String(b.i + 1).padStart(3, '0')

// A different sender may mean a different nearest collection point for
// each stack. The paper is a view of the current contents, never a claim.
export function mailNotice(bag, bins = [], at) {
  if (!bag.neural || !bag.hasMail) return []
  return bag.luggage.map(p => {
    const source = bins.find(b => binKey(b) === p.source)
    const nearest = at && collectionStop(bins, at, p)
    const distance = nearest && Math.round(Math.hypot(nearest.x - at.x, nearest.z - at.z))
    const stop = nearest ? number(nearest) + ' · ' + distance + tr(' м', ' m') + ' · ' + paperBearing(at, nearest) : ''
    return {
      id: p.id,
      item: titleOf(p.id) + ' ' + quantity(p.id, p.count),
      sender: source && number(source),
      destination: stop || tr('Другой бак', 'Another bin'),
    }
  })
}

// Use one pair of knocks on approaching the first eligible lid each morning.
// Do not spend the cue on a walk upstairs, in a menu, or at the sender.
function approaching(canOpen, mail) {
  let day, checked
  return (s, bins, eye, from) => {
    if (!s.watch || day === s.watch.day || !from || s.mode !== 'walk' || s.seat || s.ride || s.jump ||
        s.climb || s.lidResponse || s.knock || s.stairStep > 0) return
    // Keep the nearest lid while turning on the spot. No need to search
    // the town every frame to decide whether the walker can see it yet.
    if (checked?.from !== from || checked.day !== s.watch.day || Math.hypot(checked.x - s.x, checked.z - s.z) >= .6) {
      const next = collectionStop(bins, s, { ready: true, source: from })
      const sender = !mail && bins.find(b => binKey(b) === from)
      checked = { day: s.watch.day, from, x: s.x, z: s.z, next, sender }
    }
    const { next, sender } = checked
    if (!next) return
    const dx = next.x - s.x, dz = next.z - s.z, distance = Math.hypot(dx, dz)
    if (distance > 7) return
    if (!mail) {
      // Let the first two clacks die away before the paper answers.
      // A pair of adjacent lids already put on the whole show at posting.
      if (sender && Math.hypot(sender.x - s.x, sender.z - s.z) <= 7) return
      if (!Number.isFinite(s.yaw) || -Math.sin(s.yaw) * dx - Math.cos(s.yaw) * dz < .6 * distance) return
    }
    if (!canOpen(s) || Math.abs(eye() - next.y) > 3) return
    day = s.watch.day
    return { age: 0, day, key: binKey(next), x: next.x, y: next.y, z: next.z, mail }
  }
}

export function mailCall(canOpen = () => true) {
  return approaching(s => s.neural && s.overnight?.gear && canOpen(), true)
}

// The first paper travels before the walker has an insert. The sound
// belongs to the lid they actually find, even on the other side of town.
export function copyCall(canOpen = () => true) {
  const answer = approaching(s => !s.sheltered && !s.hasToken && canOpen(), false)
  return (s, bins, eye) => {
    if (s.claimStage === 'posted' && !s.hasDuplicate) return answer(s, bins, eye, s.replyFrom)
  }
}

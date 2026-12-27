import { bagArt } from './bagArt.js'
import { binKey, collectionStop, quantity } from './collection.js'
import { titleOf } from './items.js'
import { tr } from './language.js'
import { carbonLabel } from './pencil.js'
import { paperBearing } from './routeSlip.js'
import { storyDate } from './storyClock.js'

const number = b => '№' + String(b.i + 1).padStart(3, '0')

// A different sender may mean a different nearest collection point for
// each stack. The paper is a view of the current contents, never a claim.
export function mailNotice(bag, bins = [], at) {
  if (!bag.neural || !bag.hasMail) return ''
  const rows = bag.luggage.map(p => {
    const source = bins.find(b => binKey(b) === p.source)
    const nearest = at && collectionStop(bins, at, p)
    const distance = nearest && Math.round(Math.hypot(nearest.x - at.x, nearest.z - at.z))
    const stop = nearest ? number(nearest) + ' · ' + distance + tr(' м', ' m') + ' · ' + paperBearing(at, nearest) : ''
    return `<div class="mailLine" data-arrived="${p.id}">${bagArt({ id: p.id })}
      <div>${titleOf(p.id)} ${quantity(p.id, p.count)}
        <span>${source ? `<s>${number(source)}</s> → ` : ''}${stop || tr('Другой бак', 'Another bin')}</span>
      </div></div>`
  }).join('')
  return `<div class="returnSlip mailNotice">
    <div class="mailTimes">${storyDate(true)} 23:59 → ${storyDate(true)} 06:00</div>
    <strong>${tr('К выдаче · ближайший бак', 'Ready · nearest bin')}</strong>
    ${rows}
    <div class="mailSeal">${carbonLabel(bag.pencil)}<b>7–20</b></div>
  </div>`
}

// Use one pair of knocks on approaching the first eligible lid each morning.
// Do not spend the cue on a walk upstairs, in a menu, or at the sender.
export function mailCall(canOpen = () => true) {
  let day, checked
  return (s, bins, eye, from) => {
    if (!s.watch || day === s.watch.day || !from || !s.neural || !s.overnight?.gear || s.mode !== 'walk' ||
        s.seat || s.ride || s.jump || s.climb || s.lidResponse || s.knock || s.stairStep > 0 || !canOpen()) return
    if (checked?.from === from && checked.day === s.watch.day && Math.hypot(checked.x - s.x, checked.z - s.z) < .6) return
    checked = { day: s.watch.day, from, x: s.x, z: s.z }
    const next = collectionStop(bins, s, { ready: true, source: from })
    if (!next || Math.hypot(next.x - s.x, next.z - s.z) > 7 || Math.abs(eye() - next.y) > 3) return
    day = s.watch.day
    return { age: 0, day, key: binKey(next), x: next.x, y: next.y, z: next.z, mail: true }
  }
}

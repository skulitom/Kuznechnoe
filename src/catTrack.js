import { outNow } from './cats.js'
import { roomOf } from './hiders.js'
import { labelOf, tr } from './language.js'
import { places } from './places.js'

export function catLandmark({ x, z }) {
  const far = ({ walk }) => Math.hypot(walk[0] - x, walk[1] - z)
  return labelOf(places.reduce((best, place) => far(place) < far(best) ? place : best))
}

function range(d) {
  if (d <= 15) return tr('В пределах 15 м', 'Within 15 m')
  if (d <= 50) return tr('В пределах 50 м', 'Within 50 m')
  const upper = Math.ceil(d / 50) * 50
  return `${upper - 50}–${upper}` + tr(' м', ' m')
}

// Close to a hiding place, a second floor or a wall matters more than
// horizontal distance. The poster's riddle still identifies the spot.
function search(s, cat, level, d) {
  if (d > 15) return (d > 150 ? tr('Холодно', 'Cold') : tr('Тепло', 'Warm')) + ' · ' + range(d)
  const room = roomOf(s.x, s.z)
  if (cat.room && cat.room !== room) return tr('Горячо · поищите внутри', 'Hot · check indoors')
  if (cat.room === undefined && room) return tr('Горячо · поищите снаружи', 'Hot · check outside')
  const up = cat.y - (level?.(s.x, s.z) + (s.jump || 0))
  if (up > 1.5) return tr('Горячо · посмотрите выше', 'Hot · look higher')
  if (up < -.6) return tr('Горячо · посмотрите ниже', 'Hot · look lower')
  return d <= 3 ? tr('Совсем рядом · оглянитесь', 'Very close · look around') : tr('Горячо · в пределах 15 м', 'Hot · within 15 m')
}

// Return a clue only. Exact bearings and map pins still require a pet.
export function catTrack(s, bag, cat, positions, level) {
  const grade = bag.craftGrade('tracker')
  if (!grade || s.mode !== 'walk' || bag.seen.has(cat.name) || cat.name === 'Nyusha') return ''
  if (cat.hidden) {
    if (grade < 2 || !bag.heard.has(cat.name)) return ''
    return search(s, cat, level, Math.hypot(cat.x - s.x, cat.z - s.z))
  }
  const at = positions.find(c => c.name === cat.name)
  if (!at || !outNow(cat, s)) return ''
  // Street cats already have a landmark. Visitors have a rumour instead.
  return (cat.when ? catLandmark(at) + ' · ' : '') + range(Math.hypot(at.x - s.x, at.z - s.z))
}

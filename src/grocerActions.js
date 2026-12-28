import { Fish, Recycle } from 'lucide'
import { fishPrices } from './fishMarket.js'
import { story } from './gameMode.js'
import { counter, counterTop, grocerCoords, grocerLevel, grocerPoint, scales, till } from './grocerPlan.js'
import { tr } from './language.js'
import { choices } from './offers.js'

function display({ x: u, d }, height, inset) {
  const [x, z] = grocerPoint(u, d - inset)
  return { x, y: grocerLevel + counterTop + height, z }
}
export const scaleFace = display(scales, .46, .052)
export const tillFace = display(till, .275, .037)
const species = Object.keys(fishPrices)

// The tools still own the quote and confirmation. Looking at the counter
// only offers a shortcut to a transaction that is actually possible.
export function grocerOffer(s, bag, eye, offBy, available) {
  if (!story() || s.mode !== 'walk' || s.seat || s.jump || s.seatMotion) return
  const p = grocerCoords(s.x, s.z)
  if (!p || p[0] < 7.1 || p[0] > counter.right || p[1] <= 0 || p[1] >= counter.front) return
  const y = eye()
  if (y < grocerLevel || y > grocerLevel + 2.3 || !available()) return
  let at, off
  for (const point of [scaleFace, tillFace]) {
    const d = Math.hypot(point.x - s.x, point.y - y, point.z - s.z)
    if (d > 2) continue
    const angle = offBy(point)
    if (angle < .045 + Math.atan2(point === scaleFace ? .29 : .23, d) && (!at || angle < off)) {
      at = point
      off = angle
    }
  }
  if (!at) return
  const offer = what => ({ kind: 'market', what, at, off, intent: what, subject: at })
  const list = []
  if (bag.craftGrade('creel') && species.some(id => bag.fishQuote([id]))) list.push(offer('creel'))
  if (bag.returnValue) list.push(offer('ledger'))
  return choices(at === tillFace ? list.reverse() : list)
}

export function grocerLabel(what) {
  return what === 'creel' ? [tr('Выбрать рыбу для продажи', 'Choose fish to sell'), Fish]
    : [tr('Проверить тару для сдачи', 'Review container returns'), Recycle]
}

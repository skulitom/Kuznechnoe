import { Hand, HeartPulse, Trees } from 'lucide'
import { tr } from './language.js'

// Show the requirements even on a valid trip. Only the walk can say whether
// the player meets them. Reuse its first refusal, then check again on boarding.
export function travelMarks(icon, map, obstacle) {
  const label = map ? tr('Карту можно держать в руке.', 'You can hold the map.')
    : tr('Проезд без карты.', 'Travel without a map.')
  return `<span class="travelMarks">
    <span>${icon(Trees, 16)}${tr('На улице', 'Outside')}</span>
    <span>${icon(HeartPulse, 16)}${tr('Отдохни', 'Rested')}</span>
    <span>${icon(Hand, 16)}${tr('Руки свободны', 'Hands free')}</span>
  </span>
  <small>${label}</small><small class="travelBlock" role="status">${obstacle || ''}</small>`
}

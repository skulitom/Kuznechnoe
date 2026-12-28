import { story } from './gameMode.js'
import { tr } from './language.js'
import { hasLight } from './wornTools.js'
import { mains } from './powerCut.js'

// A brief signal can move the needle. Closing the contact needs a steady supply.
export function feederState(s) {
  const engaged = !!s.feederOn && story()
  const ready = !engaged && !!(s.strandWire || s.strandA && s.strandB || s.strandPower || s.surveyOn) && story()
  const mine = engaged || ready || !!(s.quarryPulse || s.dutyPhoneOpen) && story()
  return { town: mains(s), mine, ready, engaged }
}

// Only the control house and its telephone are on the local circuit.
export const feederSupply = s => s.feederOn && story() ? 1 : mains(s)
export const expressAvailable = (s, bag) => !!(s?.feederOn && s.neural && s.overnight?.gear && !bag.expressUsed && story())

export const flashAvailable = (s, bag) => !!(bag?.flashCell && s && !s.feederOn && s.neural && s.overnight?.gear &&
  !bag.expressUsed && hasLight(bag) && story())

export function feederAction(s) {
  const { ready, engaged } = feederState(s)
  return ready ? 'connect' : engaged ? 'read' : 'test'
}

export function feederLabel(act) {
  if (act === 'tag') return tr('Осмотреть бирку', 'Inspect the tag')
  if (act === 'connect') return tr('Замкнуть обратную линию', 'Connect return line')
  if (act === 'read') return tr('Проверить обратную линию', 'Check return line')
  return tr('Проверить счётчик', 'Check the meter')
}

export function feederReading(s, bag) {
  const { engaged, town, mine, ready } = feederState(s)
  if (ready) return tr('Стрелка за нулём. Защёлка отошла.', 'Below zero. The catch is open.')
  if (!engaged) return mine
    ? tr('Стрелка ушла за ноль и дрогнула. Защёлка не поддалась.', 'A flicker below zero. The catch is still locked.')
    : tr('Линия карьера молчит. Обе метки в жёлтой краске.', 'Quarry line quiet. Yellow paint on both contacts.')
  const power = town <= .5
    ? tr('В посёлке темно. Дежурка питается от карьера.', 'Town dark. The quarry powers the duty room.')
    : tr('Ток идёт от карьера.', 'Power from the quarry.')
  if (!s.neural || !s.overnight?.gear) return power + tr(' Телефон работает.', ' The phone works.')
  return power + (bag.expressUsed
    ? tr(' Твой срочный рейс выполнен. Счёт выставлен на завтра.', ' Your express run is complete. Tomorrow gets the bill.')
    : tr(' На табло один срочный рейс.', ' One express run on the board.'))
}

// Same two impressions as the ink on the lens in Inspect.
export function flashStamp() {
  return `<svg class="flashStamp" viewBox="0 0 48 24" width="38" height="19" role="img"
    aria-label="${tr('Молния в кружке и конверт', 'A circled lightning bolt and an envelope')}">
    <rect width="48" height="24" fill="#ffefbc" rx="2"/>
    <circle cx="12" cy="12" r="8.5" fill="none" stroke="#ac3424" stroke-width="2"/>
    <path fill="#ac3424" d="M15.5 5 7.5 13H11L9 19 16.5 11H13Z"/>
    <path stroke="#1d3f4b" stroke-width="2" fill="none" d="M25 6H44V18H25ZM25 6 34.5 13 44 6"/>
  </svg>`
}

export function lightReserve(s, bag) {
  if (!bag.flashCell || !s.neural || !s.overnight?.gear || !story()) return ''
  if (!hasLight(bag)) return bag.knows('flash-faded')
    ? tr('Фонарь снят. В прошлый раз в кармане штамп исчез.', 'Light unclipped. Last time the stamp faded in my pocket.')
    : tr('Фонарь снят. Штамп ещё виден.', 'Light unclipped. The stamp is still there.')
  if (bag.knows('flash-post') && flashAvailable(s, bag)) return tr('Хватит ещё на одну вспышку у бака.',
    'Enough for one more flash under a lid.')
  return tr('На стекле фонаря проступил штамп. Красная молния и конверт.',
    'A stamp on the lens. A red lightning bolt and an envelope.')
}

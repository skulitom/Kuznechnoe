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
  const { engaged, town, mine } = feederState(s)
  if (!engaged) return mine
    ? tr('Стрелка ушла за ноль и дрогнула. Защёлка не поддалась.', 'A flicker below zero. The catch is still locked.')
    : tr('Линия карьера молчит. Обе метки в жёлтой краске.', 'Quarry line quiet. Yellow paint on both contacts.')
  if (town <= .5) return tr('В посёлке темно. Дежурка питается от карьера. Телефон работает.',
    'Town supply offline. The quarry is feeding the duty room. The phone works.')
  if (bag.expressUsed) return tr('Срочная доставка выполнена. Расход электричества отнесён на завтра.',
    'Priority delivery complete. Electricity billed to tomorrow.')
  if (expressAvailable(s, bag)) return tr('Ток идёт от карьера. В баке работает срочная почта.',
    'Power from the quarry. Express delivery available at any bin.')
  return tr('Карьер отдаёт ток. Счёт выставлен на завтра.',
    'The quarry is supplying power. Tomorrow is picking up the bill.')
}

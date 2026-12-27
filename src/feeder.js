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
    : tr(' Тебе положен один срочный рейс из любого бака.', ' One express run available at any bin.'))
}

export function lightReserve(s, bag) {
  if (!bag.flashCell || !s.neural || !s.overnight?.gear || !story()) return ''
  if (!hasLight(bag)) return tr('Фонарь снят. К утру заряд пропадёт.', 'Light unclipped. The charge will be gone by morning.')
  if (flashAvailable(s, bag)) return tr('Фонарь заряжен. Одна вспышка у бака отправит посылку без тока от карьера.',
    'Light charged. One flash at a bin can send a parcel without quarry power.')
  return tr('Резерв на утро. Пока линия карьера отключена, вспышка заменит ток. Не снимай фонарь на ночь.',
    'Morning reserve. One flash can power a bin while the quarry line is off. Keep the light clipped on overnight.')
}

import { story } from './gameMode.js'
import { tr } from './language.js'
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

export function feederAction(s) {
  const { ready, engaged } = feederState(s)
  return ready ? 'connect' : engaged ? 'read' : 'test'
}

export function feederLabel(act) {
  if (act === 'connect') return tr('Замкнуть обратную линию', 'Connect return line')
  if (act === 'read') return tr('Проверить обратную линию', 'Check return line')
  return tr('Проверить счётчик', 'Check the meter')
}

export function feederReading(s, bag) {
  const { engaged, town, mine } = feederState(s)
  if (!engaged) return mine
    ? tr('Стрелка ушла за ноль. Две кнопки во дворе или самописец у карьера. Провод за гаражами.',
      'The needle dipped below zero. Try both yard switches or the quarry recorder. Spare wire behind the garages.')
    : tr('Линия карьера молчит. Две кнопки во дворе или самописец у карьера. Провод за гаражами.',
      'Quarry line idle. Check both yard switches or the quarry recorder. Spare wire behind the garages.')
  if (town <= .5) return tr('В посёлке темно. Дежурка питается от карьера. Телефон работает.',
    'Town supply offline. The quarry is feeding the duty room. The phone works.')
  if (bag.expressUsed) return tr('Срочная доставка выполнена. Расход электричества отнесён на завтра.',
    'Priority delivery complete. Electricity billed to tomorrow.')
  if (expressAvailable(s, bag)) return tr('Ток идёт от карьера. Следующее отправление в баке прибудет сразу.',
    'Current flows from the quarry. Your next bin delivery arrives immediately.')
  return tr('Карьер отдаёт ток. Счёт выставлен на завтра.',
    'The quarry is supplying power. Tomorrow is picking up the bill.')
}

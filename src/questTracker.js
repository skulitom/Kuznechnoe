import { pressLeads } from './pressLeads.js'
import { facesPress } from './pressSidingPlan.js'
import { freightLead } from './freightLead.js'
import { flashAvailable } from './feeder.js'
import { railwayTask } from './railwayLead.js'
import { firstLead } from './claimDesk.js'
import { Check, ChevronUp, ListChecks } from 'lucide'
import { readPreference, savePreference } from './conditions.js'
import { dialId, sockets, validDial } from './dialPlan.js'
import { story } from './gameMode.js'
import { english, tr } from './language.js'
import { mapperId } from './mapperPlan.js'
import { dispatchPoint, scalePoint } from './quarryPath.js'
import { money } from './money.js'
import { stampPrice } from './pocket.js'
import { hookId, wireId } from './strandTools.js'

// The bit numbers travel with the walk. Append new finds at the end.
// They record things seen or done, not who is holding an object right now.
// The old registration bit now activates the crew's bins. Each walker's
// equipment travels with their own chip.
const issued = 1, tea = 2, map = 4, hook = 8, mark = 16
const dial = 32, hour = 64, weather = 128, season = 256
const wire = 512, power = 1024, latch = 2048, room = 4096
const span = 8192, survey = 16384, inside = 32768, fitted = 65536
const met = 131072, feeder = 262144
export { feeder }
// Reading a paper is a discovery. Walking past its wall is not.
export const clues = Object.freeze({ air: 1 << 19, call: 1 << 20, shift: 1 << 21, ice: 1 << 22, meter: 1 << 23,
  receipt: 1 << 24, copy: 1 << 25, dispatch: 1 << 26, left: 1 << 27, right: 1 << 28,
  developed: 1 << 29, weighed: 1 << 30 })
export const knowsRecorder = bits => !!(bits & survey)
export const knowsRoute = bits => !!(bits & clues.receipt) && !!(bits & clues.copy)
export const questMask = 2 * clues.weighed - 1
export const previousDiscoveries = bits => bits & issued ? bits | met : bits

export const morningCups = (bits, walkers) => bits & tea ? Math.min(walkers, 4) + Number(!!(bits & inside)) : 0

// The journal remembers a repair even when a friend takes the device home.
export const overnight = bits => ({
  gear: !!(bits & issued),
  limit: bits & season ? 3 : bits & weather ? 2 : bits & hour ? 1 : 0,
})

export function questBits(s, bag) {
  if (!story()) return 0
  const visits = bag.visits, devices = bag.noted.devices, level = bag.dial
  let bits = 0
  if (bag.issued) bits |= issued
  // A sheet in a closed folder hasn't told anyone where it came from.
  // Older walks already had the route before the post office kept postmarks.
  if (bag.receipt && (bag.paperSeen?.('receipt') || !bag.postmarks?.night)) bits |= clues.receipt
  if (bag.paperSeen?.('summitCopy')) bits |= clues.copy
  if (visits?.met) bits |= met
  if (visits?.tea) bits |= tea
  if (visits?.mark) bits |= mark
  if (visits?.inside) bits |= inside
  if (devices.has(mapperId) || s.mapper) bits |= map
  if (devices.has(hookId)) bits |= hook
  if (devices.has(wireId)) bits |= wire
  if (devices.has(dialId)) bits |= dial
  if (validDial(level)) {
    bits |= dial
    if (level >= 1) bits |= hour
    if (level >= 2) bits |= weather
    if (level >= 3) bits |= season
  }
  if (s.strandPower || s.strandWire || s.strandA && s.strandB) bits |= power
  if (s.strandLatch) bits |= latch
  if (s.foldOn) bits |= room
  if (s.strandSpan) bits |= span
  if (s.surveyOn) bits |= survey
  if (s.feederOn) bits |= feeder
  if (bag.fitted('felt') || bag.fitted('lens')) bits |= fitted
  return bits
}

const notes = {
  [issued]: ['Сверить клеймо на телевизоре', 'Check the stamp on the old TV'],
  [met]: ['Заглянуть к бабушке', 'Check on Grandma'],
  [tea]: ['Попить чаю с бабушкой', 'Share tea with Grandma'],
  [map]: ['Найти карту', 'Find the map'],
  [hook]: ['Поискать у синего кольца', 'Search by the blue ring'],
  [mark]: ['Показать бабушке крюк', 'Show Grandma the hook'],
  [dial]: ['Найти прибор', 'Find the device'],
  [hour]: ['Починить часы', 'Repair the clock'],
  [weather]: ['Починить регулятор погоды', 'Repair the weather control'],
  [season]: ['Починить переключатель сезонов', 'Repair the season control'],
  [wire]: ['Заглянуть за гаражи', 'Look behind the garages'],
  [power]: ['Подать ток во двор', 'Power the yard'],
  [latch]: ['Дотянуться до защёлки', 'Reach the latch'],
  [room]: ['Проверить, что за дверью', 'Look beyond the door'],
  [span]: ['Соединить берега', 'Link the banks'],
  [feeder]: ['Проверить обратную линию', 'Check the return line'],
  [survey]: ['Найти метку у карьера', 'Follow the quarry mark'],
  [inside]: ['Спросить про 7–20', 'Ask about 7–20'],
  [fitted]: ['Улучшить снаряжение', 'Refit a piece of gear'],
  [clues.air]: ['Прочитать записку на лестнице', 'Read the note on the landing'],
  [clues.call]: ['Прочитать записку у ящиков', 'Read the note by the mailboxes'],
  [clues.shift]: ['Изучить рисунок в дежурке', 'Study the duty room sketch'],
  [clues.ice]: ['Изучить рисунок у ворот', 'Study the gate sketch'],
  [clues.receipt]: ['Осмотреть ночную квитанцию', 'Examine the night receipt'],
  [clues.copy]: ['Прочитать второй экземпляр', 'Read the carbon copy'],
  [clues.dispatch]: ['Прочитать наряд', 'Read the shift order'],
  [clues.left]: ['Сколоть левый край', 'Chip the left edge'],
  [clues.right]: ['Сколоть правый край', 'Chip the right edge'],
  [clues.weighed]: ['Снять ленту с весов', 'Take the scale strip'],
  [clues.meter]: ['Проверить счётчик', 'Check the meter'],
}

// A shared discovery survives the night. The physical contacts do not.
export const knowsWorkshop = bits => !!(bits & (room | survey))

function neighbourhood(s) {
  if (!s) return ''
  const near = (x, z, r) => (s.x - x) ** 2 + (s.z - z) ** 2 < r * r
  if (near(1211, 94, 17)) return 'flat'
  if (near(1188, 114, 52)) return 'bins'
  if (near(777, 1066, 112)) return 'railway'
  if (near(1039, 1465, 22)) return 'siding'
  if (near(427, -97, 26)) return 'yard'
  if (near(464, -110, 73)) return 'station'
  if (near(579, -113, 42)) return 'pond'
  if (near(265, -126, 59)) return 'bridge'
  if (near(1193, -1498, 50)) return 'cliff'
  if (near(dispatchPoint.x, dispatchPoint.z, 55) || near(scalePoint.x, scalePoint.z, 145)) return 'bench'
  if (near(947, -1524, 86)) return 'quarry'
  return ''
}

// The sketch has two ends. Arriving at the tin first changes only this
// walker's reading, without marking the recorder as used for the crew.
export const receiptAtCliff = (bits, s) => knowsRecorder(bits) || neighbourhood(s) === 'cliff'

const nearby = {
  flat: [inside, mark, tea, met, map, hook],
  bins: [hook, map, mark],
  station: [dial, hour, weather, season, wire, power, latch, room],
  yard: [wire, power, latch, room, dial],
  pond: [season, dial], bridge: [span], quarry: [survey],
}
const sharedOrder = [power, latch, room, hour, weather, season, inside, fitted, tea, mark, span, survey, hook, wire, dial, met, map, issued, feeder]
const roadOrder = [dial, inside, hour, weather, season, power, latch, room, hook, wire, fitted, span, survey, mark, met, map, tea, 0]

// A crew learns where somebody found a tool. Claiming it, dropping it
// or deciding to take it home is per player.
const sources = [
  [map, mapperId, ['Старый телевизор', 'Old TV']],
  [hook, hookId, ['Синее кольцо во дворе', 'Blue ring in the yard']],
  [dial, dialId, ['Телефон в дежурке', 'Duty room telephone']],
  [wire, wireId, ['За гаражами подстанции', 'Behind the substation garages']],
]
export function personalFinds(bits, bag) {
  if (!bag.neural) return []
  return sources.filter(([flag, id]) => (bits & flag) && !bag.noted.devices.has(id)).map(([, id, at]) => ({ id, at: tr(...at) }))
}

// The mark is shared. Each person can take a rubbing of the paper.
export function quarryStage(bits, bag) {
  if (!bag?.neural || !knowsRoute(bits)) return
  if (!(bits & clues.dispatch)) return bag.stampCount ? 'rim' : undefined
  if (!(bits & (clues.left | clues.right))) return 'down'
  if (!(bits & clues.developed)) return 'wait'
  if (!(bits & clues.weighed) || !bag.weighbill) return 'collect'
  return ['meter', 'printer', 'filed'][bag.weighbill - 1]
}

// The crew shares the cut. Each passenger can tear off one ticket, until
// they collect their own strip. The permanent map stop is independent.
export function benchFare(bits, bag) {
  if (bag && story() && (bits & issued) && !bag.weighbill && quarryStage(bits, bag) === 'collect' &&
      bag.benchTicket !== 'used') return bag.benchTicket || 'tray'
}

// Only the lead waits for a reading. Someone who recognises a place can
// walk there and use the apparatus without first opening the phone.
export function unreadShift(stage, bag) {
  if (stage === 'rim' && bag.hasPaper?.('workOrder')) return 'workOrder'
  if (stage === 'printer' && bag.hasPaper?.('waybill')) return 'waybill'
  const id = stage === 'meter' ? 'rubbing' : stage === 'printer' ? 'meterStrip' : null
  // Losing the strip cannot teach the phone what was stamped on it.
  if (id && (bag.hasPaper?.(id) || bag.crumpled?.(id)) && !bag.paperSeen(id)) return id
}

const unreadPapers = {
  receipt: [['Осмотреть ночную квитанцию', 'Examine the night receipt'],
    ['Из бака вместе с посылкой вылезла длинная квитанция. Что там насчитали?',
      'A very long receipt came out with my parcel. What did they charge me for?']],
  summitCopy: [['Рассмотреть вкладыш из жестянки', 'Examine the insert from the tin'],
    ['Между страницами лежала синяя копия. На пальцах осталась краска.',
      'A carbon copy between the pages. I’ve got blue ink on my fingers.']],
  workOrder: [['Осмотреть наряд', 'Inspect the work order'],
    ['На бланке из ящика печать карьера.', 'The form from the box carries the quarry seal.']],
  rubbing: [['Рассмотреть ленту с весов', 'Examine the scale strip'],
    ['Камень цел. А на бумаге остался вчерашний вес.', 'The stone is whole. The paper still has yesterday’s weight.']],
  meterStrip: [['Рассмотреть ленту счётчика', 'Examine the meter strip'],
    ['Как только линии совпали, счётчик выдал вторую ленту.', 'As soon as the lines met, the meter spat out a second strip.']],
  waybill: [['Осмотреть накладную', 'Inspect the waybill'],
    ['И опять синяя копия.', 'More blue carbon.']],
  counterfoil: [['Проверить корешок', 'Check the counterfoil'],
    ['Вернули деньги за проезд. А кого везли?', 'A fare refund. Who was the passenger?']],
}

const workOrders = {
  rim: [['Проверить пересадку', 'Check the transfer'],
    ['Под остановками на билете — пересадка на «Ровном». Зелёный ящик и жёлтый столбик с номером 01.',
      'Below the stops on the pass there’s a transfer at Rovnoye. A green box and a yellow post marked 01.']],
  down: [['Спуститься к весовой', 'Find the scales'],
    ['По наряду спуск начинается на западе. Следуй вдоль жёлтых столбиков. На весах лежит контрольная проба.',
      'The shift order sends you west first. Follow the yellow posts down to the test block on the scales.']],
  wait: [['Оставить пробу до утра', 'Leave the sample overnight'],
    ['Зажим опечатан до шести. Утром можно будет сравнить вес.', 'The clamp is sealed until six. I can compare the weight in the morning.']],
  collect: [['Сверить вес', 'Check the weight'],
    ['Смена кончилась. Возьми оттиск ленты на весовой. От края карьера иди по жёлтым столбикам.',
      'The shift is over. Copy the strip at the scales. Follow the yellow posts from the quarry rim.']],
  meter: [['Проверить счётчик в дежурке', 'Check the duty room meter'],
    ['Под обоими показаниями весов — синий штамп старой подстанции. Что там насчитал счётчик?',
      'A blue stamp under the two weights. What did the meter at the old substation record?']],
  printer: [['Проверить принтер дома', 'Check the printer at home'],
    ['На второй ленте под знаком принтера — моя метка с конверта.',
      'Under the printer stamp on the second strip I found my envelope mark.']],
}

function canPost(s, bag) {
  const { limit, gear } = s?.overnight ?? {}
  return bag.atRisk().some(id => bag.canDeposit(id, limit, gear))
}

const canStore = (s, bag) => !!(s?.watch?.late && s.overnight?.gear && bag?.neural &&
  (bag.delivered || bag.receipt) && bag.knows('carry-loss') && canPost(s, bag))

// Some older deliveries carry no record of the service used. Keep the
// receipt and route intact. A fresh pickup can supply a missing print.
export const unmarkedMail = (bag, proofs = bag.postmarks) =>
  (bag.delivered || bag.receipt) && !proofs.night && !proofs.express

export const followPostmark = (s, bag, proofs = bag?.postmarks, flash = flashAvailable(s, bag)) =>
  !flash && proofs?.night && !proofs.express && bag.knows('post-line') && !bag.expressUsed && !s?.feederOn

// The short line is for the walker. The second, in Inventory, can say
// how a lead connects to an earlier find.
export function dayPlan(bits, s, bag, limit = 2) {
  if (bag && !bag.neural) {
    if (bag.tokenOut) return [{ task: 'token', after: 0,
      text: ['Подобрать жетон', 'Pick up the token'],
      detail: ['Жетон лежит там, куда я его бросил. Если не найду, утром посмотрю на столе возле принтера.',
        'The token is where I threw it. If I can’t find it, I’ll check the desk beside the printer in the morning.'] }]
    if (bag.linked) return [{ task: 'token', after: 0, ...(bag.hasToken ? {
      text: ['Вернуть жетон за ухо', 'Put the token back on'],
      detail: ['Жетон в сумке. Без него телефон показывает только старые записи.',
        'The token is in my bag. The phone is stuck on its last sync.'],
    } : {
      text: ['Забрать свой жетон', 'Recover your token'],
      detail: ['Я снял жетон перед сном. В прошлый раз он лежал на столе возле принтера.',
        'I took it off before bed. Last time it was on the desk beside the printer.'],
    }) }]
    const lead = bag.hasToken ? bag.tokenOpen ? {
      text: ['Примерить пластинку', 'Try on the insert'],
      detail: ['На гравировке под крышкой видна тонкая пластинка за ухом.', 'The engraving shows a thin sliver just behind the ear.'],
    } : {
      text: ['Осмотреть тёплый шов жетона', 'Inspect the warm seam on the token'],
      detail: ['На жетоне выбито 7–20. На ощупь одна сторона теплее.',
        'The token is stamped 7–20. Only one side feels warm.'],
    } : firstLead(bag, s?.watch?.day)
    return lead ? [{ task: 'token', after: 0, ...lead }] : []
  }
  const area = neighbourhood(s), dark = s?.timeOfDay === 'night'
  const leads = new Map()
  const order = s ? [...(nearby[area] ?? []), ...roadOrder] : sharedOrder.slice()
  const own = id => !!bag?.portions(id)
  const bench = bits & room ? room : bits & survey ? survey : 0
  const knows = knowsWorkshop(bits)
  const home = !dark && !s?.grandma?.basket
  const current = flag => !!(bits & flag)
  const on = s ? s.strandWire || s.strandPower || (s.strandA && s.strandB) : current(power)
  const open = s ? s.strandLatch : current(latch)
  const needLens = bag ? current(survey) && bag.lenses && !bag.fitted('lens') : false
  const needFelt = bag ? current(room) && !bag.fitted('felt') : false
  function add(task, after, detail, text = notes[task]) {
    leads.set(task, { task, after, text, detail })
  }
  let held
  function examine(task, paper) {
    const [text, detail] = unreadPapers[paper]
    leads.set(task, { task, after: 0, text, detail, paper })
    if (paper === s?.paper) held = task
  }
  const holdingUnread = id => s?.paper === id && bag?.hasPaper?.(id) && !bag.paperSeen?.(id)
  // Place can rank known leads. Only an interaction can supply a new one.
  // Routes can be shared. Conversations with Grandma are personal.
  const visits = bag ? bag.visits : { met: current(met), tea: current(tea), mark: current(mark), inside: current(inside) }
  const ask = knows && visits?.mark && !visits.inside
  const heard = visits?.tea && !visits.mark && (!bag || bag.knows('hook-knot'))
  const show = heard && (bag ? own(hookId) : current(hook))
  const brew = visits?.met && !visits.tea
  if (home) {
    if (ask) add(inside, bench,
      ['На приборе метка 7–20. Бабушка уже видела такую у карьера.',
        'The machine is stamped 7–20. Grandma recognised that mark from the quarry.'])
    if (show) add(mark, hook, ['Две петельки, как бабушка и говорила. Красная и белая.',
      'Two loops, just as Grandma said. One red, one cream.'])
    if (brew) add(tea, met, bag?.portions('home-tea') ?
      ['Чай уже у меня. Бабушка ждёт.', 'I have the tea. Grandma is waiting.'] : s?.tea?.breakfast & 1 ?
      ['Бабушка уже налила чай. Возьми стакан со стола и посиди с ней.',
        'Grandma poured the tea. Take your glass from the table and join her.'] :
      ['За чаем можно посидеть с бабушкой. Чайник на кухне.',
        'We could share some tea. The kettle is in the kitchen.'])
  }
  if (current(map) && bag && !bag.noted.devices.has(mapperId))
    add(map, 0, s?.sharedJournal ? ['У старого телевизора напротив дома уже нашли карту. Там может оказаться ещё одна.',
      'Someone in your group found a map by the old TV across from home. Check there for your own.'] :
      ['В прошлый раз карта лежала у старого телевизора напротив дома.', 'Last time the map was by the old TV across from home.'],
      ['Найти свою карту', 'Find your own map'])
  if (heard && (bag ? !bag.noted.devices.has(hookId) : !current(hook))) add(hook, tea,
    ['За чаем бабушка рассказала о крюке с её узелком у синего кольца во дворе.',
      'Over tea, Grandma mentioned a hook with her knot on it, near the blue ring in the yard.'])
  const station = area === 'station' || area === 'yard'
  if (current(dial) && bag && !bag.noted.devices.has(dialId) && (station || !current(season))) add(dial, 0,
    ['Прибор нашли на столе в дежурке старой подстанции, рядом с телефоном.',
      'The device was on the desk by the telephone in the old substation’s duty room.'],
    ['Найти свой прибор', 'Find your own device'])
  else if (!current(dial)) {
    if (current(clues.shift)) add(dial, clues.shift,
      ['На рисунке в дежурке прибор со стрелкой. Осмотри стол.', 'The sketch shows a device with a dial. Check the duty room desk.'],
      ['Осмотреть стол дежурного', 'Check the duty desk'])
  }
  const n = bag ? bag.dial : [hour, weather, season].findIndex(bit => !current(bit))
  if (current(dial) && validDial(n) && n < sockets.length) {
    const next = [hour, weather, season][n], last = [dial, hour, weather][n]
    const ready = own(sockets[n]) && bag?.dial === n
    const raining = !ready && s?.partForecast?.id === sockets[n]
    // At the garages the rocket has its own local lead. Carrying a
    // spare for the dial needn't turn that lead into a repair hint.
    if (area !== 'bridge' && (raining || ready && (area !== 'yard' || s?.food === dialId))) order.unshift(next)
    if (raining) add(next, last,
      ['На оттиске капли летят вверх. Судя по прогнозу, дождь идёт над одной деталью.',
        'The drops on the print are going up. The whole shower fits over one part.'],
      [['Найти конденсатор под дождём', 'Find the capacitor in the rain'],
        ['Найти плату под дождём', 'Find the board in the rain'],
        ['Найти трансформатор под дождём', 'Find the transformer in the rain']][n])
    else if (ready) add(next, last,
      ['Контакты на детали в сумке как раз под это гнездо.', 'The contacts on the part in my bag line up with the empty socket.'],
      [['Вставить конденсатор', 'Fit the capacitor'], ['Вставить плату', 'Fit the circuit board'], ['Вставить трансформатор', 'Fit the transformer']][n])
    else if (n === 1 && current(clues.shift) && !bag?.knows('west-gate')) {
      add(next, clues.shift, ['На рисунке в дежурке две створки разъехались в стороны. Над ними месяц. На приборе теперь работают часы.',
        'In the duty room sketch, two halves slide apart under a crescent moon. The clock works now.'],
        ['Проверить раздвижные ворота', 'Try the sliding gate'])
      leads.get(next).paper = 'tracing-shift'
    } else if (n === 2 && current(clues.ice)) {
      add(next, clues.ice, ['На рисунке у ворот — рыбацкий ящик на льду. На берегу оранжевый колышек. Подпись — «Пруд на Зелёной».',
        'On the gate sketch there’s a fishing box on the ice and an orange stake on the bank. “Zelyonaya pond.”'],
        ['Найти колышек у пруда', 'Find the stake by the pond'])
      leads.get(next).paper = 'tracing-ice'
    } else add(next, last, [
      ['На синей вставке между двумя контактами выбито «470». Кнопку рядом затёрли до блеска.',
        'Between two contacts, a blue plate stamped “470”. Someone’s worn the red button smooth.'],
      ['Под облаком пустая прорезь. На дне тонкие медные дорожки.',
        'A thin slot under the cloud. Copper tracks along the bottom.'],
      ['Последнее деление — листок. В гнезде четыре цвета. Красный, жёлтый, синий, зелёный.',
        'A leaf at the last stop. Four colours in the socket. Red, yellow, blue, green.'],
    ][n], bag ? [['Осмотреть гнездо часов', 'Check the clock socket'], ['Осмотреть гнездо с облаком', 'Check the weather symbol'],
      ['Осмотреть гнездо с листком', 'Check the leaf socket']][n] : notes[next])
    if (bag && !raining) leads.get(next).inspect = dialId
  }
  const proofs = bag?.postmarks
  const flash = flashAvailable(s, bag)
  const circuit = bag?.paperSeen?.('meterStrip', true)
  const unanswered = bag && !bag.knows('direct-line') && !s?.direct?.answered
  const pair = unanswered && (circuit || bag.knows('line-tag'))
  const traceLine = pair && !s?.feederOn && (circuit || current(clues.meter)) || current(issued) && followPostmark(s, bag, proofs, flash)
  if (traceLine && !current(clues.meter)) {
    if (circuit) {
      order.unshift('circuit')
      add('circuit', 0, ['На обороте ленты стрелка счётчика за нулём. Под ней два жёлтых контакта.',
        'The back of the meter strip shows a needle below zero and two yellow contacts underneath.'],
        ['Проверить контакты счётчика', 'Check the meter contacts'])
      leads.get('circuit').paper = 'meterStrip'
    } else {
      order.unshift('post-line')
      add('post-line', 0, ['Под уголком ночного штампа — телефон и счётчик. Красным карандашом подписано «Старая подстанция».',
        'The corner of the night postmark hides a telephone and a meter. “Old substation” in red pencil.'],
        ['Найти счётчик с рисунка', 'Find the meter in the sketch'])
    }
  }
  if (!s?.feederOn && (current(clues.meter) || current(feeder)) &&
    (traceLine || !current(feeder) || !flash && bag?.parcels.some(p => !p.ready && !p.nightOnly) && !bag.expressUsed) &&
    (s ? (station || traceLine && current(clues.meter)) && (on || s.surveyOn) : bits & (power | survey))) {
    const after = current(survey) && !on ? survey : power
    if (traceLine && current(clues.meter)) order.unshift(feeder)
    else if (station) {
      if (area === 'yard') order.unshift(power, latch, room, feeder)
      else order.unshift(feeder)
    }
    add(feeder, after,
      ['На счётчике напротив телефона те же клейма. Изменилась ли стрелка?',
        'The meter opposite the phone has the same markings. Has the needle moved?'])
  }
  if (current(clues.meter) && !current(wire)) add(wire, clues.meter,
    ['На бирке счётчика красный провод уходит за двое гаражных ворот.',
      'On the meter tag a loop of red wire disappears behind two garage doors.'])
  else if (current(wire) && bag && !bag.noted.devices.has(wireId) && (!current(span) || station && traceLine)) add(wire, 0,
    ['Ракету нашли за гаражами подстанции.', 'The wire rocket was behind the substation garages.'],
    ['Найти свою ракету', 'Find your own wire rocket'])
  const pressed = s?.strandA || s?.strandB
  const restore = traceLine && current(clues.meter) && !on && !s?.surveyOn
  if (restore) order.unshift(power, wire)
  if (restore || ![room, power, latch].every(current) && (bits & (power | latch | wire | clues.meter) || pressed || on || open)) {
    if (!on) add(power, [power, wire, latch, clues.meter].find(current),
      pressed ? ['Горит одна лампа. Найди вторую кнопку во дворе.', 'One light is on. Find the other yard switch.']
        : current(clues.meter) ? ['На бирке два жёлтых кружка, I и II. Во дворе на рычагах такая же краска.',
          'Two yellow circles on the tag, I and II. The yard handles have the same paint.']
        : current(power) ? ['Обе лампы во дворе опять погасли.', 'Both yard lights are out again.']
        : ['От катушки за гаражами красный кабель тянется к столбику во дворе.',
          'A red cable runs from the reel behind the garages to a post in the yard.'],
      current(power) ? ['Снова включить двор', 'Restore yard power'] : notes[power])
    else if (!open) add(latch, current(power) ? power : wire,
      ['Ступени загорелись одна за другой. Над ставней синее кольцо.',
        'The steps lit up one by one. There’s a blue ring above the shutter.'],
      current(latch) ? ['Снова открыть защёлку', 'Release the latch again'] : notes[latch])
    else add(room, latch, ['Вернись вниз. Теперь можно пройти под ставней.', 'Head back down. You can walk through the shutter now.'])
  }
  if (!bag && knows && !current(fitted)) add(fitted, bench,
    ['Осмотри вещи у работающего станка.', 'Check your equipment at the running machine.'])
  const focusFelt = needFelt && (station || !needLens)
  if (s && focusFelt && bag.hasPair('felt')) {
    if (station) order.unshift(fitted)
    add(fitted, room, s.foldOn
      ? ['На станке подошва со снежинкой. Размер моих тапочек.', 'A snowflake on a sole. The same size as my felt slippers.']
      : ['У ручки в мастерской помнится подошва со стежками. Теперь у меня есть такие тапочки.', 'The workshop dial had a stitched sole beside it. I have a pair like that now.'],
      s.foldOn ? ['Подшить тапочки', 'Refit the slippers'] : ['Вернуть станок в строй', 'Reopen the workshop'])
  } else if (focusFelt && s?.foldOn) {
    add(fitted, room,
      ['На станке тапочка со снежинкой. Похожие есть в «Одежде +».', 'A slipper with a snowflake, right there on the machine. Odezhda + stocks a similar pair.'],
      ['Примерить войлочные тапочки', 'Try on felt slippers'])
  } else if (s && needLens) {
    if (area === 'quarry') order.unshift(fitted)
    add(fitted, survey, s.surveyOn
      ? ['На табличке рядом с красной кнопкой два окуляра с делениями. У моего бинокля таких нет.',
        'Two eyepieces with fine ticks beside the red button. The glass in my binoculars is plain.']
      : ['На табличке самописца тот же бинокль, но на стёклах деления.', 'The recorder plate shows my binoculars with extra lines on the glass.'],
      s.surveyOn ? ['Настроить бинокль', 'Refit the binoculars'] : ['Запустить самописец', 'Restart the recorder'])
  }
  const sketch = bag ? bag.knows('wire-stamp') : current(wire)
  if (own(wireId) && !sketch && (!current(span) || !current(survey) && !current(mark))) {
    add('reel', 0, ['Проволока намотана на медь. А под пальцами сзади четыре латунных винта.',
      'Copper windings. Four little brass screws under my fingers on the back.'],
    ['Осмотреть катушку ракеты', 'Examine the rocket reel'])
    leads.get('reel').inspect = wireId
    order.push('reel')
  }
  if (sketch && !current(span) && (!bag || own(wireId))) add(span, 0,
    ['На бирке катушки — два берега в камышах. По красной клемме на каждом.',
      'The plate on the reel shows two banks lined with reeds. A red contact on each bank.'])
  if (!current(survey) && (sketch || current(mark))) add(survey, current(mark) ? mark : 0,
    current(mark) ? ['Бабушка видела ящик с такой же меткой у карьера.',
      'Grandma saw a box with the same mark by the quarry.']
      : ['На катушке нарисован край карьера. На ящике часы слева, красная клемма посередине.',
        'The plate shows a quarry rim. A box with a clock on the left and a red contact in the middle.'])
  if (s && bag && current(clues.receipt) && !current(clues.copy)) {
    const close = receiptAtCliff(bits, s)
    const task = close ? clues.copy : survey
    if (area === 'bins' || area === 'cliff' || area === 'quarry') order.unshift(task)
    else if (area === 'station' || area === 'yard' || area === 'flat') order.push(task)
    else order.unshift(task)
    if (!close) add(survey, clues.receipt,
      ['В квитанции указан пассажир. Отправление от самописца у карьера «Ровное». На билете есть азимут.',
        'The receipt lists a passenger. Departure from the recorder at Rovnoye quarry. The ticket gives a bearing.'],
      ['Сверить место отправления', 'Check the departure point'])
    else add(clues.copy, current(survey) ? survey : clues.receipt, area === 'cliff'
      ? ['На рисунке в квитанции между камнями пирамидки зажата зелёная жестянка.',
        'The sketch on the receipt shows a green tin wedged between the stones of the cairn.']
      : ['На квитанции от самописца к жестянке на обрыве тянется ряд красных флажков.',
        'On the receipt a line of red flags runs from the recorder to the tin on the cliff.'],
      ['Проверить жестянку', 'Check the tin'])
    if (bag.hasPaper?.('receipt')) leads.get(task).paper = 'receipt'
  }
  if (bag && knowsRoute(bits) && !bag.stampCount && current(issued)) {
    if (area === 'bins' || area === 'cliff') order.unshift('stamp')
    else order.push('stamp')
    if (bag.signed.size) {
      const enough = bag.roubles >= stampPrice
      add('stamp', clues.copy, enough
        ? ['В баке можно оплатить постоянную остановку в месте, где ты расписался. Понадобится карта.',
          'At a bin, pay for a permanent stop where you signed. Travel with your map.']
        : ['Ищи купюры на улице или сдавай пустую упаковку в бак. На первый штамп нужно ' + money(stampPrice) + '.',
          'Look for banknotes on the street or recycle empties at a bin. Your first stamp costs ' + money(stampPrice) + '.'],
        enough ? ['Пробить билет в баке', 'Punch a ticket at a bin'] : ['Найти купюры или сдать тару', 'Find banknotes or recycle empties'])
    } else if (!current(clues.dispatch) || area === 'cliff') add('stamp', clues.copy,
      ['Второй экземпляр требует подпись пассажира в тетради. Подойдёт любая вершина.',
        'The carbon copy calls for the passenger’s signature in a summit notebook. Any summit will do.'],
      ['Расписаться в тетради', 'Sign the notebook'])
    if (leads.has('stamp') && bag.hasPaper?.('summitCopy')) leads.get('stamp').paper = 'summitCopy'
  }
  if (!home && (brew || show || ask))
    add(0, ask ? bench : show ? hook : met,
      dark ? ['Бабушка уже спит. Вернись к ней утром.', 'Grandma is asleep. Check on her in the morning.']
        : ['Бабушка ушла по грибы. Она вернётся в квартиру.', 'Grandma is out foraging. She’ll come back to the flat.'],
      dark ? ['Навестить бабушку утром', 'Visit Grandma in the morning'] : ['Дождаться бабушку', 'Catch Grandma later'])
  if (!current(issued) && bag?.neural) {
    if (area === 'flat' || area === 'bins') order.unshift(issued)
    else order.push(issued)
    add(issued, 0,
      ['Под ручкой телевизора выбито 7–20. Такой же след на латуни.',
        '7–20 under the dial. The same stamp on the brass.'])
  }
  // A friend's receipt opens the route, but this walker's first parcel
  // still needs its own lid, dispatch and collection.
  const firstPost = !bag?.delivered && !bag?.receipt && (s?.sharedJournal || !current(clues.receipt))
  const needReceipt = current(clues.copy) && !current(clues.receipt) && !bag?.receipt
  const unmarked = proofs && unmarkedMail(bag, proofs)
  const store = canStore(s, bag)
  if (current(issued) && bag?.neural && (firstPost || needReceipt || unmarked && bag.knows('bin')) && !bag.parcel && !store) {
    if (area === 'bins' || area === 'flat' && s?.sharedJournal && firstPost) order.unshift('dispatch')
    else order.push('dispatch')
    if (needReceipt && (!firstPost || bag.knows('bin') && canPost(s, bag))) add('dispatch', clues.copy,
      ['Для билета нужна квитанция. Оставь посылку в баке на ночь и утром забери из другого. Срочные не считаются.',
        'The copy calls for a receipt. Send a parcel overnight and collect it at another bin. Express skips the night shift.'],
      ['Дождаться ночной почты', 'Try the overnight post'])
    else if (unmarked) add('dispatch', 0,
      ['На старом корешке нет оттиска. Какой штамп поставят на следующую посылку?',
        'The old stub is blank. What will they stamp on the next parcel?'],
      canPost(s, bag) ? ['Проверить штамп новой посылки', 'Check the stamp on a new parcel'] :
        ['Найти что-нибудь для отправки', 'Find something to post'])
    else if (bag.knows('bin')) {
      const ready = canPost(s, bag)
      add('dispatch', 0, ready
        ? ['На крышке два времени. Выемка в 23:59, выдача в 06:00. Что станет с посылкой к утру?',
          'Two times on the lid. Pickup at 23:59, delivery at 06:00. What will come through in the morning?']
        : ['На крышке нарисованы еда, грибы и радиодетали. Для проверки хватит одной вещи.',
          'The lid shows food, mushrooms and loose radio parts. One item would do for a test.'],
        ready ? ['Отправить пробную посылку', 'Send a test parcel'] : ['Найти что-нибудь для отправки', 'Find something to post'])
    } else add('dispatch', bag.issued ? issued : 0, bag.issued ?
      ['Щёлкнула пластинка. По очереди хлопнули две крышки.', 'One click at the plate. Two lids answered in turn.'] :
      ['У телевизора уже отметились. В общей описи появились баки.', 'Someone clocked in at the TV. Bins appeared on the shared manifest.'],
      bag.issued ? ['Проверить, где щёлкнули крышки', 'Check the lids that answered'] :
        ['Проверить баки у телевизора', 'Check the bins by the TV'])
    if (leads.get('dispatch').after === clues.copy && bag.hasPaper?.('summitCopy')) leads.get('dispatch').paper = 'summitCopy'
  }
  const stage = quarryStage(bits, bag)
  if (stage && workOrders[stage]) {
    const riding = stage === 'collect' && area !== 'bench' && benchFare(bits, bag) === 'held'
    const close = area === 'bench' || riding || stage === 'meter' && station || stage === 'printer' && area === 'flat'
    const [text, detail] = workOrders[stage]
    const notch = bits & (clues.left | clues.right)
    const after = { down: clues.dispatch, wait: notch, collect: notch, meter: clues.weighed }[stage]
    if (close || bag.stampCount && (stage === 'collect' || stage !== 'wait' && area !== 'flat' && !station)) order.unshift('quarry')
    else order.push('quarry')
    const paper = holdingUnread('workOrder') ? 'workOrder' : unreadShift(stage, bag)
    if (paper) examine('quarry', paper)
    else if (stage === 'printer' && !bag.claim?.mark) {
      add('quarry', 0, ['На второй ленте штамп «На дом · факс».', 'The second strip is stamped “Home printer”.'], text)
    } else if (riding) {
      add('quarry', 0, ['На талоне вместо адреса отправителя — весовая. На месте кассы нарисован бак.',
        'The sender’s address is the quarry scales. The ticket office looks suspiciously like a bin.'],
        ['Вернуться к весам по талону', 'Take the return ticket to a bin'])
    } else add('quarry', after || 0, detail, text)
  }
  if (bag?.counterfoil && !bag.paperSeen?.('counterfoil') && (stage === 'filed' || s?.paper === 'counterfoil')) {
    examine('counterfoil', 'counterfoil')
    order.push('counterfoil')
  }
  if (stage === 'filed' && !bag.counterfoil) {
    const ready = bag.tracingCount === 3
    if (area === 'flat' || ready) order.unshift('imprint')
    else order.push('imprint')
    if (!bag.knows('roll-back')) add('imprint', 0,
      ['Уголок накладной загнулся. Краска синяя, хотя в принтере только чёрная.',
        'The waybill has a bent corner. Blue ink, in a printer that only takes black.'],
      ['Рассмотреть синее пятно на накладной', 'Check the blue smudge on the waybill'])
    else if (ready) add('imprint', 0,
      ['Все три оттиска совпадают с вмятинами на обороте накладной.',
        'All three rubbings match dents on the back of the waybill.'],
      ['Сверить оттиски дома', 'Compare the marks at home'])
    else add('imprint', 0,
      ['На обороте три неглубокие вмятины. Такие остаются от клейма.',
        'Three shallow dents on the reverse. The edges look stamped.'],
      ['Найти клейма', 'Look for matching stamps'])
  }
  if (bag?.parcels.some(p => p.ready)) {
    order.unshift('parcel')
    add('parcel', 0, ['Получатель, отправитель и дата совпадают. Не совпадает только бак.',
      'Same sender, same recipient, same date. Different bin.'],
      ['Забрать отправление', 'Collect your parcel'])
  } else if (bag?.parcel && (!bag.receipt || unmarked)) {
    if (area === 'bins' || area === 'flat') order.unshift('parcel')
    else order.push('parcel')
    add('parcel', 0, ['На крышке стоит 06:00. Ночная почта приходит в другой бак. Можно поспать дома или погулять до полуночи.',
      'The lid says 06:00. After the night pickup, a different bin gets the parcel. Sleep at home or stay out until midnight.'],
      ['Проверить почту утром', 'Check the morning post'])
  }
  if (store) {
    order.unshift('store')
    add('store', 0, ['Из карманов у меня уже пропадали вещи. На крышке бака выемка в 23:59.',
      'Things have gone missing from my pockets before. The lid says pickup at 23:59.'],
      ['Сдать припасы в бак', 'Leave supplies in a bin'])
  }
  if (current(issued) && proofs && !bag.matched) {
    const both = proofs.night && proofs.express
    if (both) {
      if (area === 'bins' || !store && !bag.parcel) order.unshift('post')
      else order.push('post')
      add('post', 0, !bag.paperSeen?.('postmarks')
        ? ['Две посылки, два разных штампа. Под крышкой бака их можно положить рядом.',
          'Two parcels, two different stamps. There’s room to lay them side by side under a bin lid.']
        : ['На двух оттисках под крышкой дырочки на одном расстоянии.',
          'The two postmarks under the lid have holes the same distance apart.'],
        ['Сравнить штампы в баке', 'Compare postmarks at a bin'])
    } else if (!bag.parcel && !store && !leads.has('dispatch')) {
      const live = flash || s?.feederOn && !bag.expressUsed
      const folded = proofs.night && !live && !current(clues.meter) && !bag.knows('post-line')
      if (folded && (area === 'bins' || area === 'flat')) order.splice(order.findIndex(id => leads.has(id)) + 1, 0, 'post')
      else if (area === 'bins' || station && proofs.night && live) order.unshift('post')
      else order.push('post')
      if (proofs.express) add('post', 0, ['На срочную посылку поставили штамп. А что ставят на ночную?',
        'The express parcel came with a stamp. What do they put on overnight mail?'],
        ['Получить ночное отправление', 'Collect an overnight parcel'])
      else if (proofs.night && flash) add('post', 0,
        ['На фонаре проявился такой же знак молнии, как на крышке бака.',
          'The flash on the lens matches the lightning mark on the lid.'],
        ['Проверить вспышку у бака', 'Try the flash at a bin'])
      else if (proofs.night && s?.feederOn && !bag.expressUsed) add('post', 0,
        ['Пошёл ток с карьера. Под крышкой есть место для срочного штампа.',
          'The quarry line is live. There’s a space for an express postmark under the lid.'],
        ['Опробовать срочную почту', 'Try express delivery'])
      else if (folded) add('post', 0,
        ['К квитанции прилип синий штамп. Один уголок отходит.',
          'A blue postmark came stuck to the receipt. One corner is coming loose.'],
        ['Рассмотреть ночной штамп', 'Examine the night postmark'])
    }
  }
  // A bin has several services, the duty desk has several mechanisms.
  // Put the piece of paper this one just produced ahead of an unrelated
  // repair or optional service. Turning it over may lead somewhere else.
  if (area === 'bins' && !store && !bag?.parcel && !leads.has('dispatch') && !proofs?.express &&
      bag?.signed.size && (stage === 'rim' || leads.has('stamp'))) order.unshift(stage === 'rim' ? 'quarry' : 'stamp')
  if (stage === 'printer' && area === 'station' && (!circuit || !unanswered)) order.unshift('quarry')
  if (area === 'flat' && bag?.stampCount && stage === 'wait' && !store) order.unshift('quarry')
  const load = freightLead(bag)
  if (load) {
    leads.set(load.task, { ...load, after: 0 })
    if (area === 'railway' || area === 'siding' || load.task === 'siding') order.unshift(load.task)
    else if (area === 'bench' || area === 'flat') order.splice(1, 0, load.task)
    else order.push(load.task)
  }
  const train = bag && railwayTask(bag, s)
  if (train) {
    add('railway', 0, train.detail, train.text)
    if (load && (area === 'siding' || area === 'railway' && load.task === 'spill')) order.push('railway')
    else if (area === 'bench' || station || area === 'flat' && stage === 'printer') order.push('railway')
    else order.unshift('railway')
  }
  // A friend can open the route while I'm still holding my own copy.
  // Give me the chance to read it. Putting it away keeps the crew's lead.
  if (bag?.receipt && (!current(clues.receipt) || holdingUnread('receipt'))) {
    examine('receipt', 'receipt')
    order.unshift('receipt')
  }
  if ((!current(clues.copy) || holdingUnread('summitCopy')) && bag?.hasPaper?.('summitCopy')) {
    if (leads.get(survey)?.after === clues.receipt) leads.delete(survey)
    leads.delete(clues.copy)
    examine('insert', 'summitCopy')
    order.unshift('insert')
  }
  if (unanswered && (s?.direct || pair && s?.feederOn)) {
    if (s.direct || area === 'station') order.unshift('handsets')
    else order.push('handsets')
    if (s.direct) add('handsets', 0,
      ['Щелчок. На белом телефоне горит зелёный глазок.',
        'A click. There’s a green light on the ivory set.'],
      ['Ответить на звонок', 'Answer the ringing phone'])
    else add('handsets', 0, bag.knows('line-tag')
      ? ['В реле проявились два телефона с дежурного стола. Диск для набора есть только у чёрного.',
        'The pair on the relay look like the phones on the duty desk. Only the black one has a dial.']
      : ['На схеме два телефона, а провод один. Старая подстанция.',
        'Two phones and a single wire on the diagram. Old substation.'],
      ['Проверить пару телефонов', 'Try the paired phones'])
    if (circuit) leads.get('handsets').paper = 'meterStrip'
  }
  // An unread reply or a die that just stuck takes precedence over
  // the walker's pin. Other jamming controls remain separate, pinnable
  // observations. They do not keep pushing a live experiment off the HUD.
  let foreground
  for (const lead of pressLeads(s, bag, stage)) {
    const { task } = lead
    const present = task === s?.roomProof?.cue || task === 'return-room' || task === 'night-room'
    if (!present && task === 'ivory-mark' && (leads.has('handsets') || leads.has('circuit'))) continue
    if (!present && task === 'wagon-mark' && leads.has('sample')) continue
    leads.set(task, lead)
    if (present) foreground = task
    // The connection is freshest at home after signing, and near the
    // train. Elsewhere it must not bury a ringing phone or a new receipt.
    const retry = task === 'retry-press' && (area === 'railway' ||
      area === 'flat' && !bag.parcel && !bag.receipt && !bag.knows('bin'))
    if (area === 'siding' || task === 'little-room' || retry) order.unshift(task)
    else order.push(task)
  }
  // A sheet currently held gets a look even on a crowded route.
  if (held && !s.direct) order.unshift(held)
  // Ranking can never introduce a task the player hasn't uncovered.
  const tasks = [...new Set(order)].filter(id => leads.has(id))
  if (bag?.focusLead) {
    const index = tasks.findIndex(id => String(id) === bag.focusLead)
    if (index > 0) tasks.unshift(...tasks.splice(index, 1))
  }
  if (foreground) {
    const index = tasks.indexOf(foreground)
    if (index > 0) tasks.unshift(...tasks.splice(index, 1))
  }
  return tasks.slice(0, limit).map(id => leads.get(id))
}

// The phone keeps every lead. A second line on the walk is useful when
// it follows from the same observation or belongs to the same errand.
function sameErrand(a, b) {
  if (a.after === clues.receipt && ['post', 'post-line'].includes(b.task)) return true
  if (a.after && a.after === b.after) return true
  if ([power, wire, latch, room, feeder, 'reel'].includes(a.task))
    return [power, wire, latch, room, feeder, 'reel'].includes(b.task)
  if (['post', 'stamp', 'parcel', 'store'].includes(a.task)) return ['post', 'stamp', 'parcel', 'store'].includes(b.task)
  return false
}

export function questRows(bits, s, bag) {
  // Give the player time to look around at both ends of the fold.
  // Deliberate pins remain visible and the phone still has every lead.
  if (s?.seat?.wagon || s?.seatMotion?.wagon || s?.pressCycle != null && s.pressCycle < 1) return []
  const todo = dayPlan(bits, s, bag)
  const first = todo[0]
  if (!first) return []
  const only = () => [{ text: tr(...first.text), done: false }]
  if (s?.roomProof) return first.task === s.roomProof.cue ? only() : []
  if (first.press || first.task === 'siding') return only()
  if (bag?.neural && String(first.task) !== bag.focusLead) {
    if (bag.roomPrint?.seen && ['flat', 'siding'].includes(neighbourhood(s))) return []
    // A friend can work the light without pulling a print of their own.
    if (s && facesPress(s) && !(s.paper && first.paper === s.paper)) return []
  }
  if (first.task === 'spill' || first.task === 'handsets') return only()
  // A tick belongs to the active experiment. The crew's receipt also
  // explains why a newcomer and a friend can be on different mail steps.
  const crewPost = s?.sharedJournal && ['dispatch', 'parcel'].includes(first.task) &&
    [clues.receipt, clues.copy].includes(todo[1]?.after)
  const prior = first.after || (crewPost && todo[1].after)
  const tick = (prior & bits) && !todo.some(open => open.task === prior) && prior
  const rows = todo.filter(row => !bag || row === first || sameErrand(first, row))
    .map(row => ({ text: tr(...row.text), done: false }))
  if (tick) {
    const text = tick === (clues.left | clues.right)
      ? tr('Сколоть оба края', 'Chip both edges')
      : tick === mark ? tr('Узнать клеймо у бабушки', 'Ask Grandma about the stamp')
      : tick === wire ? tr('Найти ракету с проволокой', 'Find the wire rocket')
      : tick === hook ? tr('Найти крюк', 'Find the hook')
      : tick === clues.dispatch && s?.sharedJournal && !bag?.paperSeen?.('workOrder')
      ? tr('В бригаде прочли наряд', 'Crew read the shift order')
      : tick === clues.receipt && s?.sharedJournal && !bag?.paperSeen?.('receipt')
      ? tr('Бригада получила ночную квитанцию', 'Crew received the night receipt')
      : tick === clues.copy && s?.sharedJournal && !bag?.paperSeen?.('summitCopy')
        ? tr('Бригада нашла второй экземпляр', 'Crew found the carbon copy') : tr(...notes[tick])
    rows.unshift({ text, done: true })
  }
  return rows
}

export function dayContext(s, bag) {
  return [neighbourhood(s), s.sharedJournal, bag.flashCell, bag.flashCell && flashAvailable(s, bag), bag.knows('bin'), bag.knows('bin') && !bag.parcel && bag.revision, bag.focusLead, canStore(s, bag), s.season, s.timeOfDay, s.grandma?.basket, s.strandPower, s.strandWire, !!(s.strandA || s.strandB), !!(s.strandA && s.strandB), s.strandLatch, s.foldOn, s.surveyOn, s.feederOn, bag.expressUsed,
    bag.paperSeen?.('rubbing', true), bag.paperSeen?.('calendarLeaf', true), bag.knows('wagon-leaf'), bag.knows('west-gate'),
    bag.paperSeen?.('meterStrip', true), bag.knows('line-tag'), bag.knows('direct-line'), !!s.direct, s.direct?.answered,
    !!s.seat?.wagon, !!s.seatMotion?.wagon, facesPress(s), !!s.roomProof, s.pressCycle != null && s.pressCycle < 1,
    bag.knows('wire-stamp'), bag.knows('sample'), bag.knows('spill'), bag.knows('granite-run'), bag.knows('blank-press'), bag.knows('day-press') && bag.revision, s.roomProof?.cue, s.roomProof?.stamps, s.roomProof?.filed,
    s.watch?.day, bag.fitted('lens'), bag.fitted('felt'), bag.signed.size, bag.stampCount, bag.weighbill, bag.benchTicket, bag.knows('roll-back'), bag.tracingCount, bag.counterfoil, bag.paperSeen?.('counterfoil'), bag.roubles >= stampPrice,
    bag.hasPaper?.('waybill'), bag.hasPaper?.('workOrder'), bag.hasPaper?.('duplicate'), bag.hasPaper?.('reply'),
    s.paper, s.food === dialId, bag.hasPaper?.('summitCopy'), bag.paperSeen?.('rubbing'), bag.paperSeen?.('meterStrip'),
    bag.paperSeen?.('receipt'), bag.paperSeen?.('summitCopy'), bag.paperSeen?.('workOrder'),
    bag.claimStage === 'copy' && bag.paperSeen?.('duplicate', true), bag.needsFax, bag.hasPaper?.('fax'), bag.hasPaper?.('envelope'),
    bag.claimStage, bag.knows('post-line'), bag.paperSeen?.('postmarks'), bag.tokenOpen, bag.railway, bag.paperSeen?.('railTicket'), bag.matched, bag.bay, s.tea?.breakfast, !!bag.portions('home-tea'), bag.hasToken, bag.neural, bag.issued, bag.delivered, bag.receipt, bag.parcels.map(p => p.id + Number(p.ready)).join(' '), bag.visits?.met, bag.visits?.tea, bag.knows('hook-knot'), bag.visits?.mark, bag.visits?.inside, !!bag.portions(hookId), bag.dial, s.partForecast?.id, !!bag.portions(sockets[bag.dial]), !!bag.lenses, bag.hasPair('felt'),
    bag.noted.devices.has(mapperId), bag.noted.devices.has(hookId), bag.noted.devices.has(wireId),
    bag.noted.devices.has(dialId), !!bag.portions(wireId), !!(bag.portions(mapperId) || bag.portions(hookId) || bag.portions(wireId) || bag.portions(dialId))].join()
}

export const objectivesTitle = () => tr('Цели', 'Objectives')

export function mountQuest({ app, icon, s, bag }) {
  if (!story()) return () => {}
  const panel = document.createElement('aside')
  panel.id = 'questTracker'
  panel.className = 'glass'
  panel.hidden = true
  panel.innerHTML = `<button aria-controls="questList">${icon(ListChecks, 17)}<span></span>${icon(ChevronUp, 14)}</button>
    <ul id="questList" aria-live="polite" aria-atomic="true"></ul>`
  app.append(panel)
  const button = panel.querySelector('button'), list = panel.querySelector('ul')
  let folded = readPreference('questFolded') === 'true'
  let previous, language, context
  function fold() {
    list.hidden = folded
    button.setAttribute('aria-pressed', String(!folded))
    button.title = folded ? tr('Показать цели', 'Show objectives') : tr('Свернуть цели', 'Collapse objectives')
  }
  button.onclick = () => {
    folded = !folded
    fold()
    savePreference('questFolded', folded)
  }
  return (bits, visible = true) => {
    const key = s && dayContext(s, bag)
    if (bits !== previous || language !== english || context !== key) {
      context = key
      previous = bits
      language = english
      button.setAttribute('aria-label', objectivesTitle())
      button.querySelector('span').textContent = objectivesTitle()
      fold()
      list.innerHTML = questRows(bits, s, bag).map(({ text, done }) =>
        `<li${done ? ' class="done"' : ''}><i aria-hidden="true">${done ? icon(Check, 12) : ''}</i>${
          done ? `<span class="spoken">${tr('Готово', 'Done')} · </span>` : ''}${text}</li>`).join('')
    }
    const hide = !visible || !!s?.seat?.wagon || !list.children.length
    if (panel.hidden !== hide) panel.hidden = hide
  }
}

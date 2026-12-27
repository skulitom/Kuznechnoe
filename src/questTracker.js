import { railwayTask } from './railwayLead.js'
import { firstLead } from './claimDesk.js'
import { Check, ChevronUp, ListChecks } from 'lucide'
import { readPreference, savePreference } from './conditions.js'
import { dialId, sockets, validDial } from './dialPlan.js'
import { story } from './gameMode.js'
import { english, tr } from './language.js'
import { mapperId } from './mapperPlan.js'
import { dispatchPoint, scalePoint } from './quarryPath.js'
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
  const cloth = bag.kerchief, devices = bag.noted.devices, level = bag.dial
  let bits = 0
  if (bag.issued) bits |= issued
  if (bag.receipt) bits |= clues.receipt
  if (cloth?.met) bits |= met
  if (cloth?.tea) bits |= tea
  if (cloth?.mark) bits |= mark
  if (cloth?.inside) bits |= inside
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
  [issued]: ['Отметиться у телевизора', 'Clock in at the TV'],
  [met]: ['Заглянуть к бабушке', 'Check on Grandma'],
  [tea]: ['Чай на двоих', 'Tea for two'],
  [map]: ['Найти карту', 'Find the map'],
  [hook]: ['Поискать у синего кольца', 'Search by the blue ring'],
  [mark]: ['Показать находку бабушке', 'Show Grandma a find'],
  [dial]: ['Найти прибор', 'Find the device'],
  [hour]: ['Вернуть ход часам', 'Get the clock ticking'],
  [weather]: ['Взяться за погоду', 'Get the weather working'],
  [season]: ['Вернуть времена года', 'Bring back the seasons'],
  [wire]: ['Заглянуть за гаражи', 'Look behind the garages'],
  [power]: ['Подать ток во двор', 'Power the yard'],
  [latch]: ['Дотянуться до защёлки', 'Reach the latch'],
  [room]: ['Проверить, что за дверью', 'Look beyond the door'],
  [span]: ['Соединить берега', 'Link the banks'],
  [feeder]: ['Проверить обратную линию', 'Check the return line'],
  [survey]: ['Найти метку у карьера', 'Follow the quarry mark'],
  [inside]: ['Спросить про изнанку', 'Ask about the other side'],
  [fitted]: ['Улучшить одну вещь', 'Refit an old favourite'],
  [clues.air]: ['Записка на лестнице', 'Note on the landing'],
  [clues.call]: ['Записка у почтовых ящиков', 'Note by the mailboxes'],
  [clues.shift]: ['Рисунок в дежурке', 'Duty room sketch'],
  [clues.ice]: ['Рисунок у ворот', 'Gate sketch'],
  [clues.receipt]: ['Получить ночную квитанцию', 'Collect the night receipt'],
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
  if (near(427, -97, 26)) return 'yard'
  if (near(464, -110, 73)) return 'station'
  if (near(579, -113, 42)) return 'pond'
  if (near(265, -126, 59)) return 'bridge'
  if (near(1193, -1498, 50)) return 'cliff'
  if (near(dispatchPoint.x, dispatchPoint.z, 55) || near(scalePoint.x, scalePoint.z, 145)) return 'bench'
  if (near(947, -1524, 86)) return 'quarry'
  return ''
}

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

const workOrders = {
  rim: [['Проверить пересадку', 'Check the transfer'],
    ['На обороте билета указан край карьера «Ровное». Ищи зелёный ящик у каменной пирамидки.',
      'The ticket lists a transfer at the rim of Rovnoye quarry. Look for the green box beside the cairn.']],
  down: [['Спуститься к весовой', 'Find the scales'],
    ['По наряду спуск начинается на западе. Следуй вдоль жёлтых столбиков. На весах лежит контрольная проба.',
      'The shift order sends you west first. Follow the yellow posts down to the test block on the scales.']],
  wait: [['Оставить пробу до утра', 'Leave the sample overnight'],
    ['Камень взвешен. Сравни показания после сна или полуночи. Перевод стрелок смену не закроет.',
      'The scales have your reading. Compare after sleep or midnight. Moving the hands won’t end the shift.']],
  collect: [['Сверить вес', 'Check the weight'],
    ['Смена кончилась. Возьми оттиск ленты на весовой. От края карьера иди по жёлтым столбикам.',
      'The shift is over. Copy the strip at the scales. Follow the yellow posts from the quarry rim.']],
  meter: [['Сопоставить две ленты', 'Match the two strips'],
    ['На ленте указан счётчик обратной линии. Он напротив телефона в дежурке старой подстанции.',
      'The strip names the return meter opposite the telephone in the old substation’s duty room.']],
  printer: [['Проверить принтер дома', 'Check the printer at home'],
    ['На обеих лентах один получатель. Принтер на столе у дивана, где ты просыпаешься.',
      'Both strips name the same recipient. The printer beside the sofa bed where you wake up.']],
}

function canStore(s, bag) {
  if (!s?.watch?.late || !s.overnight?.gear || !bag?.neural) return false
  const { limit, gear } = s.overnight
  return bag.atRisk().some(id => bag.canDeposit(id, limit, gear))
}

// The short line is for the walker. The second, in Inventory, can say
// how today's lead connects to an earlier find.
export function dayPlan(bits, s, bag) {
  if (bag && !bag.neural) {
    const lead = bag.hasToken ? bag.tokenOpen ? {
      text: ['Примерить вкладыш', 'Try the insert'],
      detail: ['Под крышкой — гравировка уха. Открыть жетон в осмотре.', 'An ear is etched beneath the cover. Inspect the token again.'],
    } : {
      text: ['Тёплый шов на жетоне', 'A warm seam on the token'],
      detail: ['На жетоне выбито 7–20. На ощупь одна сторона теплее. Осмотреть в сумке · R',
        'The token is stamped 7–20. Only one side feels warm. Inspect in your bag · R'],
    } : firstLead(bag)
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
  // Place can rank known leads. Only an interaction can supply a new one.
  // Routes can be shared. A request from Grandma follows the conversation
  // of the player whose handkerchief is in this inventory.
  const cloth = bag ? bag.kerchief : { met: current(met), tea: current(tea), mark: current(mark), inside: current(inside) }
  const ask = knows && cloth?.mark && !cloth.inside
  const show = cloth?.tea && !cloth.mark && (bag ? own(hookId) : current(hook))
  const brew = cloth?.met && !cloth.tea
  if (home) {
    if (ask) add(inside, bench,
      ['На приборе та же метка 7–20, что на платке. Спроси бабушку про изнанку.',
        'The machine bears the same 7–20 mark as the handkerchief. Ask Grandma about the other side.'])
    if (show) add(mark, hook, ['Бабушка узнала свой узелок. Покажи ей крюк.',
      'Grandma asked to see her knot. Hold up the hook for her.'])
    if (brew) add(tea, met, bag?.portions('home-tea') ?
      ['Чай уже у меня. Бабушка ждёт.', 'I have the tea. Grandma is waiting.'] : s?.tea?.breakfast & 1 ?
      ['Бабушка уже налила чай. Возьми стакан со стола и посиди с ней.',
        'Grandma poured the tea. Take your glass from the table and join her.'] :
      ['Бабушка попросила чаю. Вскипяти чайник, завари чай и подойди к ней со стаканом.',
        'Grandma asked for tea. Boil the kettle, brew a pot and take a glass to her.'])
  }
  if (current(clues.air) && !current(map)) add(map, clues.air,
    ['На лестнице нарисовали приёмник. Под ним написано «Антенна у баков».',
      'The sketch on the landing shows a radio. Underneath it someone wrote “Aerial by the bins.”'],
    ['Осмотреться у баков', 'Look by the bins'])
  else if (current(map) && bag && !bag.noted.devices.has(mapperId))
    add(map, 0, ['У старого телевизора напротив дома уже нашли карту. Там может оказаться ещё одна.',
      'Someone in your group found a map by the old TV across from home. Check there for your own.'],
      ['Найти свою карту', 'Find your own map'])
  if (cloth?.tea && !cloth.mark && (bag ? !bag.noted.devices.has(hookId) : !current(hook))) add(hook, tea,
    ['За чаем бабушка рассказала о крюке с её узелком у синего кольца во дворе.',
      'Over tea, Grandma mentioned a hook with her knot on it, near the blue ring in the yard.'])
  const station = area === 'station' || area === 'yard'
  if (current(dial) && bag && !bag.noted.devices.has(dialId) && (station || !current(season))) add(dial, 0,
    ['Ваша бригада нашла прибор рядом с телефоном в дежурке. Проверь стол.',
      'Your crew found a device by the duty room telephone. Check the desk for your own.'],
    ['Найти свой прибор', 'Find your own device'])
  else if (!current(dial)) {
    if (current(clues.shift)) add(dial, clues.shift,
      ['На рисунке в дежурке прибор со стрелкой. Осмотри стол.', 'The sketch shows a device with a dial. Check the duty room desk.'],
      ['Осмотреть стол дежурного', 'Check the duty desk'])
    else if (current(clues.call)) add(dial, clues.call,
      ['«Звонили с подстанции». На записке у почтовых ящиков нарисован телефон. Подстанция к западу от дома.',
        '“The substation called.” The note by the mailboxes shows a telephone. The station is west of home.'],
      station ? ['Осмотреться у телефона', 'Look by the telephone'] : ['К старой подстанции', 'Find the old substation'])
  }
  const n = bag ? bag.dial : [hour, weather, season].findIndex(bit => !current(bit))
  if (current(dial) && validDial(n) && n < sockets.length) {
    const next = [hour, weather, season][n], last = [dial, hour, weather][n]
    const ready = own(sockets[n]) && bag?.dial === n
    if (ready && area !== 'bridge') order.unshift(next)
    const clue = [
      ['На первом гнезде значок часов. Нужен конденсатор.', 'The first socket has a clock on it. A capacitor would fit.'],
      ['На втором гнезде значок погоды. Не хватает платы.', 'The weather control has an empty slot for a circuit board.'],
      current(clues.ice)
        ? ['На рисунке у ворот снежинка, как на приборе. Подпись — «Пруд на Зелёной».',
          'The gate sketch shows a snowflake and an arrow. The caption reads “Zelyonaya pond.”']
        : ['Последнее гнездо отвечает за времена года. Нужен трансформатор.',
          'The season control has one socket left. It takes a transformer.'],
    ][n]
    add(next, !ready && n === 2 && current(clues.ice) ? clues.ice : last,
      !ready ? clue : !current(issued)
        ? ['Деталь в сумке. Вставь её в свободное гнездо.', 'The part is in your bag. Fit it to the empty socket.']
      : current(next) ? ['Деталь в сумке. Установи её в свой прибор. Бригада уже добавила место в баке.',
        'The part fits your device. Your crew already added this bin slot.']
      : ['Деталь в сумке. Вставь её в прибор, чтобы в баке стало на одно место больше.',
        'The part is in your bag. Fit it to the device to add a slot to the bins.'],
      ready ? [['Вставить конденсатор', 'Fit the capacitor'], ['Вставить плату', 'Fit the circuit board'], ['Вставить трансформатор', 'Fit the transformer']][n] : notes[next])
  }
  if (!s?.feederOn && (!current(feeder) || bag?.parcels.some(p => !p.ready) && !bag.expressUsed) &&
    (s ? station && (on || s.surveyOn) : bits & (power | survey))) {
    const after = current(survey) && !on ? survey : power
    if (station) {
      if (area === 'yard') order.unshift(power, latch, room, feeder)
      else order.unshift(feeder)
    }
    add(feeder, after,
      ['На схеме напротив телефона стрелка ушла за ноль. Попробуй рычаг рядом с ней.',
        'On the diagram opposite the telephone, the needle has gone below zero. Try the lever beside it.'])
  }
  if (current(clues.meter) && !current(wire)) add(wire, clues.meter,
    ['У счётчика приписка о запасном проводе за гаражами. Ищи красные клеммы.',
      'The meter tag mentions spare wire behind the garages. Look for red terminals.'])
  else if (current(wire) && bag && !bag.noted.devices.has(wireId) && !current(span)) add(wire, 0,
    ['Ваша бригада нашла ракету за гаражами подстанции.', 'Your crew found a wire rocket behind the substation garages.'],
    ['Найти свою ракету', 'Find your own wire rocket'])
  const pressed = s?.strandA || s?.strandB
  if (![room, power, latch].every(current) && (bits & (power | latch | wire | clues.meter) || pressed || on || open)) {
    if (!on) add(power, [power, wire, latch, clues.meter].find(current),
      pressed ? ['Горит одна лампа. Найди вторую кнопку во дворе.', 'One light is on. Find the other yard switch.']
        : ['Во дворе две кнопки. Красные клеммы можно замкнуть проводом.', 'There are two yard switches. Wire can bridge the red terminals.'],
      current(power) ? ['Снова включить двор', 'Restore yard power'] : notes[power])
    else if (!open) add(latch, current(power) ? power : wire,
      ['Дотянись с мостика или зацепись за синее кольцо снизу.', 'Reach from the walkway or catch the blue ring from below.'],
      current(latch) ? ['Снова открыть защёлку', 'Release the latch again'] : notes[latch])
    else add(room, latch, ['Вернись вниз. Теперь можно пройти под ставней.', 'Head back down. You can walk through the shutter now.'])
  }
  if (!bag && knows && !current(fitted)) add(fitted, bench,
    ['Осмотри вещи у работающего станка.', 'Check your equipment at the running machine.'])
  const focusFelt = needFelt && (station || !needLens)
  if (s && focusFelt && bag.hasPair('felt')) {
    if (station) order.unshift(fitted)
    add(fitted, room, s.foldOn
      ? ['Открой инвентарь у включённого станка. Пригодятся войлочные тапочки.', 'Open Inventory at the running machine. Bring felt slippers.']
      : ['Снова открой мастерскую и включи станок. В инвентаре появится новый шов.', 'Reopen the workshop and switch it on. Look for a new stitch in Inventory.'],
      s.foldOn ? ['Подшить тапочки', 'Refit the slippers'] : ['Вернуть станок в строй', 'Reopen the workshop'])
  } else if (focusFelt && s?.foldOn) {
    add(fitted, room,
      ['В магазине одежды есть войлочные тапочки. Принеси их к работающему станку.', 'Look for felt slippers at the clothes shop. Take them to the running machine.'],
      ['Примерить войлочные тапочки', 'Try on felt slippers'])
  } else if (s && needLens) {
    if (area === 'quarry') order.unshift(fitted)
    add(fitted, survey, s.surveyOn
      ? ['Открой инвентарь у включённого самописца с биноклем в сумке или на шее.',
        'Open Inventory at the running recorder with binoculars packed or worn.']
      : ['У работающего самописца загляни в инвентарь. Пригодится бинокль.', 'Check Inventory by the running recorder. Bring binoculars.'],
      s.surveyOn ? ['Настроить бинокль', 'Refit the binoculars'] : ['Запустить самописец', 'Restart the recorder'])
  }
  if (current(wire) && !current(span) && (!bag || own(wireId))) add(span, wire,
    ['На болотной тропе ищи красные клеммы по обе стороны воды.', 'Look for matching red contacts across the water on the marsh path.'])
  if (!current(survey) && (bits & (wire | mark))) add(survey, current(mark) ? mark : wire,
    current(mark) ? ['Бабушка видела у карьера ящик с такой же меткой, как на платке.',
      'Grandma remembers a box at the quarry with the same mark as the handkerchief.']
      : ['На ракете указаны красные клеммы у карьера.', 'The wire rocket lists red terminals at the quarry.'])
  if (s && bag && current(clues.receipt) && !current(clues.copy)) {
    const close = area === 'cliff' || current(survey)
    const task = close ? clues.copy : survey
    if (area === 'bins' || area === 'cliff' || area === 'quarry') order.unshift(task)
    else if (area === 'station' || area === 'yard' || area === 'flat') order.push(task)
    else order.unshift(task)
    if (!close) add(survey, clues.receipt,
      ['В квитанции указан пассажир. Отправление от самописца у карьера «Ровное». На билете есть азимут.',
        'The receipt lists a passenger. Departure from the recorder at Rovnoye quarry. The ticket gives a bearing.'],
      ['Сверить место отправления', 'Check the departure point'])
    else add(clues.copy, current(survey) ? survey : clues.receipt,
      ['На билете нарисована жестянка. От самописца пройди 247 м на восток к каменной пирамидке на обрыве.',
        'A tin is sketched on the ticket. From the recorder, head 247 m east to the cairn on the cliff.'],
      ['Проверить жестянку', 'Check the tin'])
  }
  if (bag && knowsRoute(bits) && !bag.stampCount && current(issued)) {
    if (area === 'bins' || area === 'cliff') order.unshift('stamp')
    else order.push('stamp')
    if (bag.signed.size) {
      const enough = bag.roubles >= stampPrice
      add('stamp', clues.copy, enough
        ? ['В баке можно оплатить постоянную остановку в месте, где ты расписался. Понадобится карта.',
          'At a bin, pay for a permanent stop where you signed. Travel with your map.']
        : ['В баке платят за пустую упаковку. На штамп для первой остановки нужно ' + stampPrice + ' ₽.',
          'Bins pay for empties. A stamp for your first stop costs ₽' + stampPrice + '.'],
        enough ? ['Пробить билет в баке', 'Punch a ticket at a bin'] : ['Сдать пустую упаковку', 'Recycle some empties'])
    } else if (area === 'cliff') add('stamp', clues.copy,
      ['Второй экземпляр требует подпись пассажира в тетради. Подойдёт любая вершина.',
        'The carbon copy calls for the passenger’s signature in a summit notebook. Any summit will do.'],
      ['Расписаться в тетради', 'Sign the notebook'])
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
      ['На старом телевизоре у баков было написано «Следующий сеанс — с жетоном».',
        'The old TV by the bins said “Next transmission requires a token.”'])
  }
  const store = canStore(s, bag)
  if (current(issued) && bag?.neural && !current(clues.receipt) && (!bag.delivered || current(clues.copy) || bag.expressUsed) && !bag.parcel && !store) {
    if (area === 'bins') order.unshift('dispatch')
    else order.push('dispatch')
    if (current(clues.copy)) add('dispatch', clues.copy,
      ['Для билета нужна квитанция. Оставь посылку в баке на ночь и утром забери из другого. Срочные не считаются.',
        'The copy calls for a receipt. Send a parcel overnight and collect it at another bin. Express skips the night shift.'],
      ['Дождаться ночной почты', 'Try the overnight post'])
    else if (bag.expressUsed) add('dispatch', 0,
      ['На срочной посылке нет ночного штампа. Оставь другую до утра и сравни.',
        'No night stamp on the express parcel. Leave another until morning and compare.'],
      ['Сравнить почтовые штампы', 'Compare the postmarks'])
    else add('dispatch', bag.issued ? issued : 0, ['После отметки бригады доступны баки. Оставь еду или радиодеталь в баке у телевизора. Утром проверь другой бак.',
      'Clocking in linked the crew to the bins. Leave food or a loose radio part in the bin beside the TV. Try a different bin in the morning.'],
      ['Проверить ночной сбор', 'Try the night collection'])
  }
  const stage = quarryStage(bits, bag)
  if (stage && workOrders[stage]) {
    const close = area === 'bench' || stage === 'meter' && station || stage === 'printer' && area === 'flat'
    const [text, detail] = workOrders[stage]
    const notch = bits & clues.left || bits & clues.right
    const after = { down: clues.dispatch, wait: notch, collect: notch, meter: clues.weighed }[stage]
    if (close || bag.stampCount && (stage === 'collect' || stage !== 'wait' && area !== 'flat' && !station)) order.unshift('quarry')
    else order.push('quarry')
    add('quarry', after || 0, detail, text)
  }
  if (stage === 'filed' && !bag.counterfoil) {
    const ready = bag.tracingCount === 3
    if (area === 'flat' || ready) order.unshift('imprint')
    else order.push('imprint')
    if (ready) add('imprint', 0,
      ['Три оттиска подошли к рисункам. Переверни накладную в принтере у дивана.',
        'All three rubbings match the drawings. Turn over the waybill in the printer by the sofa bed.'],
      ['Сверить оттиски дома', 'Compare the marks at home'])
    else add('imprint', 0,
      ['На обороте накладной три значка. Осмотри вещи в инвентаре (R) со всех сторон. Мелкие клейма лучше видны вблизи.',
        'Three symbols on the back of the waybill. Inspect items in Inventory (R) from all sides. Look closely for small stamps.'],
      ['Найти клейма', 'Look for matching stamps'])
  }
  if (bag?.parcels.some(p => p.ready)) {
    order.unshift('parcel')
    add('parcel', 0, ['Загляни в любой другой бак. Отправитель и получатель совпадают. Даты — нет.',
      'Look into any other bin. The sender and recipient match. The dates don’t.'],
      ['Забрать отправление', 'Collect your parcel'])
  }
  if (store) {
    order.unshift('store')
    add('store', issued, ['Полночь проверяет сумки. Сдай припасы в бак, а утром забери из другого.',
      'Midnight inspects bags. Deposit supplies in a bin and collect them from a different one tomorrow.'],
      ['Сдать припасы в бак', 'Leave supplies in a bin'])
  }
  const train = bag && railwayTask(bag, s)
  if (train) {
    add('railway', 0, train.detail, train.text)
    order.unshift('railway')
  }
  return [...new Set(order)].filter(id => leads.has(id)).slice(0, 2).map(id => leads.get(id))
}

export function questRows(bits, s, bag) {
  const todo = dayPlan(bits, s, bag)
  const tick = todo.find(row => (row.after & bits) && !todo.some(open => open.task === row.after))?.after
  const rows = todo.map(row => ({ text: tr(...row.text), done: false }))
  if (tick) rows.unshift({ text: tr(...notes[tick]), done: true })
  return rows
}

export function dayContext(s, bag) {
  return [neighbourhood(s), canStore(s, bag), s.season, s.timeOfDay, s.grandma?.basket, s.strandPower, s.strandWire, !!(s.strandA || s.strandB), !!(s.strandA && s.strandB), s.strandLatch, s.foldOn, s.surveyOn, s.feederOn, bag.expressUsed,
    bag.fitted('lens'), bag.fitted('felt'), bag.signed.size, bag.stampCount, bag.weighbill, bag.tracingCount, bag.counterfoil, bag.roubles >= stampPrice,
    bag.claimStage, bag.tokenOpen, bag.railway, s.tea?.breakfast, !!bag.portions('home-tea'), bag.hasToken, bag.neural, bag.issued, bag.delivered, bag.parcels.map(p => p.id + Number(p.ready)).join(' '), bag.kerchief?.met, bag.kerchief?.tea, bag.kerchief?.mark, bag.kerchief?.inside, !!bag.portions(hookId), bag.dial, !!bag.portions(sockets[bag.dial]), !!bag.lenses, bag.hasPair('felt'),
    bag.noted.devices.has(mapperId), bag.noted.devices.has(hookId), bag.noted.devices.has(wireId),
    bag.noted.devices.has(dialId), !!bag.portions(wireId), !!(bag.portions(mapperId) || bag.portions(hookId) || bag.portions(wireId) || bag.portions(dialId))].join()
}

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
    button.title = folded ? tr('Показать дела', 'Show objectives') : tr('Свернуть дела', 'Fold objectives')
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
      button.setAttribute('aria-label', tr('Дела на сегодня', 'Today’s objectives'))
      button.querySelector('span').textContent = tr('На сегодня', 'Today')
      fold()
      list.innerHTML = questRows(bits, s, bag).map(({ text, done }) =>
        `<li${done ? ' class="done"' : ''}><i aria-hidden="true">${done ? icon(Check, 12) : ''}</i>${
          done ? `<span class="spoken">${tr('Готово', 'Done')} · </span>` : ''}${text}</li>`).join('')
    }
    const hide = !visible || !list.children.length
    if (panel.hidden !== hide) panel.hidden = hide
  }
}

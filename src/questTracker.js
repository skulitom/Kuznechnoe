import { Check, ChevronUp, ListChecks } from 'lucide'
import { readPreference, savePreference } from './conditions.js'
import { dialId, sockets, validDial } from './dialPlan.js'
import { story } from './gameMode.js'
import { english, tr } from './language.js'
import { mapperId } from './mapperPlan.js'
import { hookId, wireId } from './strandTools.js'

// The bit numbers travel with the walk. Append new finds at the end.
// They record things seen or done, not who is holding an object right now.
// Bit 1 has always entitled the crew to carry gear. New greetings have
// their own bit so earlier saves keep exactly the allowance they earned.
const issued = 1, tea = 2, map = 4, hook = 8, mark = 16
const dial = 32, hour = 64, weather = 128, season = 256
const wire = 512, power = 1024, latch = 2048, room = 4096
const span = 8192, survey = 16384, inside = 32768, fitted = 65536
const met = 131072, feeder = 262144
export const questMask = 2 * feeder - 1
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
  [map]: ['Осмотреться у баков', 'Look by the bins'],
  [hook]: ['Поискать у синего кольца', 'Search by the blue ring'],
  [mark]: ['Показать находку бабушке', 'Show Grandma a find'],
  [dial]: ['Проверить подстанцию', 'Check the substation'],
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

function canStore(s, bag) {
  if (!s?.watch?.late || !s.overnight?.limit) return false
  const { limit, gear } = s.overnight
  const locked = bag.protectedItems(limit, gear).length
  return locked < limit && locked < bag.atRisk(gear).length
}

// The short line is for the walker. The second, in Inventory, can say
// how today's lead connects to an earlier find.
export function dayPlan(bits, s, bag) {
  const area = neighbourhood(s), dark = s?.timeOfDay === 'night'
  const leads = new Map()
  const order = s ? [...(nearby[area] ?? []), ...roadOrder] : sharedOrder.slice()
  const own = id => !!bag?.portions(id)
  const first = [hook, map, wire, dial].find(bit => bits & bit)
  const bench = bits & room ? room : bits & survey ? survey : 0
  const knows = knowsWorkshop(bits)
  const home = !dark && !s?.grandma?.basket
  const current = flag => !!(bits & flag)
  const on = s ? s.strandWire || s.strandPower || (s.strandA && s.strandB) : current(power)
  const open = s ? s.strandLatch : current(latch)
  const done = s && bag ? bag.kerchief?.inside : current(inside)
  const needsShop = !current(fitted) && (bag ? !bag.fitted('lens') && !bag.fitted('felt') : true)
  function add(task, after, detail, text = notes[task]) {
    leads.set(task, { task, after, text, detail })
  }
  if (home) {
    if (knows && !done) add(inside, bench,
      ['Покажи бабушке изнанку, даже если всё погасло ещё вчера. Она вышьет дорогу домой.',
        'Tell Grandma what you saw, even if it was yesterday. She can stitch a way home.'])
    if (!current(met)) add(met, 0,
      ['Загляни в комнаты. Если бабушка с Нюшей, учти, что у кошки здесь старшинство.',
        'Look around the flat. If Grandma’s with Nyusha, the cat has seniority.'])
    if (first && !current(mark) && (!bag || [mapperId, hookId, wireId, dialId].some(own)))
      add(mark, first, ['Возьми находку в руку. Бабушка узнаёт такие вещи.',
        'Hold up a device where Grandma can see it. She knows the stitching.'])
    if (current(met) && !current(tea)) add(tea, met,
      ['Вскипяти чайник, завари чай и подойди к бабушке со стаканом. Глоток поможет оправиться в пути.',
        'Boil the kettle, brew a pot and take a glass to Grandma. A sip helps you heal on the move.'])
  }
  if (!current(map) || (area === 'bins' || area === 'flat' || done) && bag && !bag.noted.devices.has(mapperId)) add(map, 0,
    ['За площадью остался старый телевизор. Рядом с ним что-то мигает.',
      'There’s an old TV by the bins across the square. Something beside it still blinks.'])
  if ((!current(hook) || area === 'bins' && bag && !bag.noted.devices.has(hookId) && !current(room)) && bits & (tea | map | power | wire | mark))
    add(hook, [map, tea, power, wire, mark].find(current),
      ['Загляни за последний бак. Синие кольца помогут срезать путь.',
        'Look past the last bin. The blue rings are a shortcut.'])
  const station = area === 'station' || area === 'yard'
  const needsDevice = bag && !bag.noted.devices.has(dialId) && (station || !current(season))
  if ((!current(dial) || needsDevice) && (first || station || area === 'pond')) add(dial, first === dial ? 0 : first,
    ['Иди на запад от дома. В дежурке ищи телефон. Починишь часы — сбережёшь припасы.',
      'West of the flat, look for the old duty room telephone. Fixing the clock saves supplies.'],
    station ? notes[dial] : ['К старой подстанции', 'Find the old substation'])
  const n = bag ? bag.dial : [hour, weather, season].findIndex(bit => !current(bit))
  if (current(dial) && validDial(n) && n < sockets.length) {
    const next = [hour, weather, season][n], last = [dial, hour, weather][n]
    const ready = own(sockets[n]) && bag?.dial === n
    if (ready && area !== 'bridge') order.unshift(next)
    const clue = [
      ['Проверь стол возле телефона. Вставь деталь в прибор в инвентаре.', 'Check the desk by the telephone. Fit the part in Inventory.'],
      ['Посмотри на землю у ворот или поищи среди радиодеталей у дома.', 'Try the ground by the gate or the radio scraps back near home.'],
      s?.season === 0 || s?.season === 3
        ? ['Покажи прибор грибнику у пруда. Проследи за его рукой.', 'Show the device to the mushroom picker by the pond. Watch his hand.']
        : ['Покажи грибнику у пруда съедобный гриб. Проследи за его рукой.', 'Show the picker by the pond an edible mushroom. Watch his hand.'],
    ][n]
    add(next, last,
      ready && current(next) ? ['Деталь в сумке. Установи её в свой прибор. Общий тайник уже открыт.',
        'The part fits your device. Your crew already unlocked this storage slot.']
      : ready ? ['Подходящая деталь уже в сумке. Вставь её в прибор, чтобы сохранить ещё одни припасы.',
        'The part is in your bag. Fit it to the device to protect another stack.'] : clue,
      ready ? [['Вставить конденсатор', 'Fit the capacitor'], ['Вставить плату', 'Fit the circuit board'], ['Вставить трансформатор', 'Fit the transformer']][n] : notes[next])
  }
  if (!s?.feederOn && (!current(feeder) || bag?.parcel?.ready === false && !bag.expressUsed) &&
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
  const needsWire = bag && !bag.noted.devices.has(wireId) && !current(span)
  if ((!current(wire) || needsWire) && (bits & (hook | mark | dial | wire) || station)) add(wire, [hook, mark, dial].find(current),
    ['Обойди гаражи у старой подстанции. Ищи пару красных клемм.', 'Circle the garages at the old substation. Look for two red contacts.'],
    station ? notes[wire] : ['К гаражам подстанции', 'Check the substation garages'])
  if (![room, power, latch].every(current) && (bits & (power | latch | wire) || area === 'yard')) {
    if (!on) add(power, bits & wire ? wire : latch,
      ['Подойдут обе кнопки во дворе или одна красная клемма с проводом.', 'Try both yard switches on foot, or a single red contact with the wire.'],
      current(power) ? ['Снова включить двор', 'Restore yard power'] : notes[power])
    else if (!open) add(latch, current(power) ? power : wire,
      ['Дотянись с мостика или зацепись за синее кольцо снизу.', 'Reach from the walkway or catch the blue ring from below.'],
      current(latch) ? ['Снова открыть защёлку', 'Release the latch again'] : notes[latch])
    else add(room, latch, ['Вернись вниз. Теперь можно пройти под ставней.', 'Head back down. You can walk through the shutter now.'])
  }
  if (needsShop && knows) {
    const slippers = s?.foldOn && bag?.hasPair('felt')
    const lens = s?.surveyOn && bag?.lenses && !(station && slippers)
    if (area === 'quarry' && current(survey) || station && current(room) && bag?.hasPair('felt')) order.unshift(fitted)
    if (lens || slippers || !s) add(fitted, !s ? bench : lens ? survey : room,
      lens ? ['Открой инвентарь у включённого самописца с биноклем в сумке или на шее.',
        'Open Inventory at the running recorder with binoculars packed or worn.']
        : ['Открой инвентарь у включённого станка. Пригодятся войлочные тапочки.', 'Open Inventory at the running machine. Bring felt slippers.'])
    else if (s.foldOn && !s.surveyOn) add(fitted, room,
      ['В магазине одежды есть войлочные тапочки. Принеси их к работающему станку.', 'Look for felt slippers at the clothes shop. Take them to the running machine.'],
      ['Примерить войлочные тапочки', 'Try on felt slippers'])
    else if (current(survey) && bag?.lenses) add(fitted, survey,
      ['У работающего самописца загляни в инвентарь. Пригодится бинокль.', 'Check Inventory by the running recorder. Bring binoculars.'],
      ['Запустить самописец', 'Restart the recorder'])
    else if (current(room) && bag?.hasPair('felt')) add(fitted, room,
      ['Снова открой мастерскую и включи станок. В инвентаре появится новый шов.', 'Reopen the workshop and switch it on. Look for a new stitch in Inventory.'],
      ['Вернуть станок в строй', 'Reopen the workshop'])
  }
  if (current(wire) && !current(span) && (!bag || own(wireId))) add(span, wire,
    ['На болотной тропе ищи красные клеммы по обе стороны воды.', 'Look for matching red contacts across the water on the marsh path.'])
  if ((bits & (wire | mark | room) || area === 'quarry') && !current(survey)) add(survey, [span, mark, room, wire].find(current),
    ['На краю карьера есть самописец. Его можно включить и рукой.', 'Find the recorder on the quarry rim. You can start it by hand.'])
  if (!home && (!current(met) || !current(tea) || first && !current(mark) || knows && !done))
    add(0, 0, dark ? ['Бабушка уже спит. Вернись к ней утром.', 'Grandma is asleep. Check on her in the morning.']
      : ['Бабушка ушла по грибы. Она вернётся в квартиру.', 'Grandma is out foraging. She’ll come back to the flat.'],
      dark ? ['Навестить бабушку утром', 'Visit Grandma in the morning'] : ['Дождаться бабушку', 'Catch Grandma later'])
  if (!current(issued) && (bag?.neural || !bag && current(map))) {
    if (area === 'bins' || area === 'flat') order.unshift(issued)
    else order.push(issued)
    add(issued, map,
      ['У баков напротив дома приложи жетон к считывателю на старом телевизоре. Выданное снаряжение ночная смена не забирает.',
        'Check in at the reader on the old TV across from home. The night shift leaves issued gear alone.'])
  }
  if (bag?.noted.devices.has(mapperId) && !bag.neural) {
    order.unshift('chip')
    add('chip', map, ['Под картой оказался шахтёрский жетон. Открой инвентарь. На обороте жетона — контакты.',
      'There was a miner’s token under the map. Open Inventory. The back of the token has contacts.'],
      ['Осмотреть жетон', 'Inspect the mine token'])
  }
  if (current(issued) && bag?.neural && !bag.delivered && !bag.parcel && area === 'bins') {
    order.unshift('dispatch')
    add('dispatch', issued, ['Загляни в бак рядом с телевизором. Оставь что-нибудь съедобное или радиодеталь. Утром проверь другой бак.',
      'Look into a bin beside the TV. Leave food or a loose radio part. Try a different bin in the morning.'],
      ['Проверить ночной сбор', 'Try the night collection'])
  }
  if (bag?.parcel?.ready) {
    order.unshift('parcel')
    add('parcel', 0, ['Загляни в любой другой бак. Отправитель и получатель совпадают. Даты — нет.',
      'Look into any other bin. The sender and recipient match. The dates don’t.'],
      ['Забрать отправление', 'Collect your parcel'])
  }
  if (canStore(s, bag)) {
    order.unshift('store')
    add('store', 0, ['В полночь проводится опись. Всё без замка спишут. Замки внизу страницы.',
      'Midnight audit. Unlocked supplies go missing. The locks are at the bottom of this page.'],
      ['Сберечь припасы', 'Protect supplies'])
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
  return [neighbourhood(s), canStore(s, bag), s.season, s.timeOfDay, s.grandma?.basket, s.strandPower, s.strandWire, s.strandA && s.strandB, s.strandLatch, s.foldOn, s.surveyOn, s.feederOn, bag.expressUsed,
    bag.neural, bag.delivered, bag.parcel?.ready, bag.kerchief?.inside, bag.dial, !!bag.portions(sockets[bag.dial]), !!bag.lenses, bag.hasPair('felt'),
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

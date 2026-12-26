import { Check, ChevronUp, ListChecks } from 'lucide'
import { readPreference, savePreference } from './conditions.js'
import { dialId, validDial } from './dialPlan.js'
import { story } from './gameMode.js'
import { english, tr } from './language.js'
import { mapperId } from './mapperPlan.js'
import { hookId, wireId } from './strandTools.js'

// The bit numbers travel with the walk. Append new finds at the end.
// They record things seen or done, not who is holding an object right now.
const met = 1, tea = 2, map = 4, hook = 8, mark = 16
const dial = 32, hour = 64, weather = 128, season = 256
const wire = 512, power = 1024, latch = 2048, room = 4096
const span = 8192, survey = 16384, inside = 32768, fitted = 65536
export const questMask = 2 * fitted - 1

// The journal remembers a repair even when a friend takes the device home.
export const overnight = bits => ({
  gear: !!(bits & met),
  limit: bits & season ? 3 : bits & weather ? 2 : bits & hour ? 1 : 0,
})

export function questBits(s, bag) {
  if (!story()) return 0
  const cloth = bag.kerchief, devices = bag.noted.devices, level = bag.dial
  let bits = 0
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
  if (bag.fitted('felt') || bag.fitted('lens')) bits |= fitted
  return bits
}

const notes = {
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
  [survey]: ['Найти метку у карьера', 'Follow the quarry mark'],
  [inside]: ['Спросить про изнанку', 'Ask about the other side'],
  [fitted]: ['Улучшить одну вещь', 'Refit an old favourite'],
}

// Follow a lead picked up out of order. Keep one tick beside the next
// two clues, without queuing up future errands on the screen.
export function questRows(bits) {
  const todo = []
  let tick
  function suggest(task, after) {
    if (bits & task || todo.length >= 2 || todo.includes(task)) return
    if (!tick && bits & after) tick = after
    todo.push(task)
  }
  if (bits & power) {
    if (bits & latch) suggest(room, latch)
    else suggest(bits & hook ? latch : hook, power)
  } else if (bits & (wire | latch)) suggest(power, bits & wire ? wire : latch)

  if (bits & dial) {
    if (!(bits & hour)) suggest(hour, dial)
    else if (!(bits & weather)) suggest(weather, hour)
    else suggest(season, weather)
  }
  if (bits & (room | survey)) {
    const bench = bits & room ? room : survey
    suggest(inside, bench)
    suggest(fitted, bench)
  }
  if (bits & met) suggest(tea, met)
  const find = [hook, map, wire, dial].find(bit => bits & bit)
  if (find) suggest(mark, find)
  if (bits & wire) {
    suggest(span, wire)
    suggest(survey, bits & span ? span : wire)
  }
  if (bits & (tea | map)) suggest(hook, bits & map ? map : tea)
  if (bits & (hook | mark)) suggest(wire, bits & mark ? mark : hook)
  if (bits & (map | hook)) suggest(dial, bits & map ? map : hook)
  suggest(met)
  suggest(map)
  if (tick) todo.unshift(tick)
  return todo.map(bit => ({ text: tr(...notes[bit]), done: !!(bit & bits) }))
}

export function mountQuest({ app, icon }) {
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
  let previous, language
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
    if (bits !== previous || language !== english) {
      previous = bits
      language = english
      button.setAttribute('aria-label', tr('Дела на сегодня', 'Today’s objectives'))
      button.querySelector('span').textContent = tr('На сегодня', 'Today')
      fold()
      list.innerHTML = questRows(bits).map(({ text, done }) =>
        `<li${done ? ' class="done"' : ''}><i aria-hidden="true">${done ? icon(Check, 12) : ''}</i>${
          done ? `<span class="spoken">${tr('Готово', 'Done')} · </span>` : ''}${text}</li>`).join('')
    }
    const hide = !visible || !list.children.length
    if (panel.hidden !== hide) panel.hidden = hide
  }
}

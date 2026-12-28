import { ArrowRight, Check, Play, Plus, Backpack, ChevronLeft, ChevronRight, Combine, Footprints, HardHat, Package, X } from 'lucide'
import { pieId, pieNeeds, squares } from './berryPie.js'
import { itemPicture } from './craftMaterials.js'
import { tokenArt } from './collection.js'
import { craftArt } from './craftArt.js'
import { canCraft, craftStep, matchesPart, projectIds } from './craftPlan.js'
import { dialId, socketMarks, sockets } from './dialPlan.js'
import { garmentArt } from './equipmentPortrait.js'
import { onStick, skewerFor } from './firePlan.js'
import { fitting, fitIds, toolOf } from './fitPlan.js'
import { food, isRest } from './foodPlan.js'
import { isSketch } from './summitRiddles.js'
import { story } from './gameMode.js'
import { carried } from './items.js'
import { tr } from './language.js'
import { fitsSkewer } from './lostPlan.js'
import { inspectionName } from './pocketMirror.js'
import { heldHelmet } from './powerHousePlan.js'
import { layerRack, linedName, liningWire, shoeRack } from './shoes.js'
import { deckId, isTape, tapeIds, tapeNumber } from './tapeList.js'
import { watchParts } from './watchPlan.js'

export function receiverName(s, id, bag) {
  const made = craftStep(id, bag?.craftGrade?.(id))
  if (made) return tr(...made.name)
  if (id === 'coat' && bag?.fitted('coat')) return tr(...linedName)
  const fitted = id === deckId && toolOf(id, s.deck?.fit)
  return fitted ? tr(...fitted.name) : inspectionName(id)
}

// The same pair works from either end. Only show a result once both pieces
// belong to this walker, even if another player's equipment is within reach.
const hidden = projectIds.filter(isSketch)
const scraps = new Set(hidden.flatMap(id => {
  const { base, material } = craftStep(id, 1)
  return [base, material]
}))
function pairing(s, bag, a, b, combine, testing = false) {
  const mismatch = tr('Не подходит', 'Doesn’t fit')
  const walk = tr('Только на прогулке', 'Only while walking')
  if (combine.bake && combine.baking && ((a === 'muka' && b === 'blueberries') || (b === 'muka' && a === 'blueberries'))) {
    if (s.mode !== 'walk') return { reason: walk }
    const available = combine.baking()
    if (available === 'away') return { reason: tr('У плиты дома', 'By the stove at home') }
    if (available === 'busy') return { reason: tr('Плита занята', 'Stove in use') }
    if (available !== 'ready') return { reason: tr('Черника', 'Blueberries') + ' · ' + bag.stackSize('blueberries') + '/' + pieNeeds.blueberries }
    return { action: 'bake', result: tr('Черничный пирог', 'Blueberry pie'),
      effect: tr('Черника', 'Blueberries') + ' × ' + pieNeeds.blueberries + ' + ' + tr('мука', 'flour') +
        ' → ' + squares + tr(' куска', ' slices') }
  }
  if (combine.skewer && (a === 'sticks' || b === 'sticks')) {
    const part = a === 'sticks' ? b : a
    if (onStick[part]) {
      if (s.mode !== 'walk') return { reason: walk }
      if (bag.portions(onStick[part])) return { reason: tr('Уже есть на палке', 'Already on a stick') }
      const dish = skewerFor(s, bag, part)
      if (!dish) return { reason: mismatch }
      if (!fitsSkewer(s, bag, part)) return { reason: tr('Нужно место в сумке', 'Make room in your bag') }
      return { action: 'skewer', part, result: tr(...food(dish).name),
        effect: tr('1 палка и 1 порция. Подержите над костром до румяной корочки.',
          'Uses 1 stick and 1 portion. Hold over a campfire until golden.') }
    }
  }
  if (combine.craft && (isRest(a) || isRest(b))) {
    for (const project of projectIds) {
      const fit = bag.craftGrade(project) + 1
      const next = craftStep(project, fit)
      if (!next) continue
      const [part, base] = matchesPart(a, next.material) ? [a, b] : [b, a]
      if (!canCraft(bag, project, fit, part, base)) continue
      if (s.mode !== 'walk') return { reason: walk }
      if (fit === 1 && isSketch(project) && !bag.knowsRecipe(project)) {
        if (testing) return { action: 'experiment', project, part, base, fit }
        break
      }
      return { action: 'craft', project, part, base, fit, result: tr(...next.name), effect: tr(...next.effect) }
    }
    // Give real and fruitless experiments the same preview and list position.
    const scrap = id => isRest(id) && scraps.has(food(id)?.kind) && bag.portions(id) > 0 && !bag.lent.has(id)
    if (!testing && scrap(a) && scrap(b) && food(a).kind !== food(b).kind && hidden.some(id => !bag.knowsRecipe(id))) {
      if (s.mode !== 'walk') return { reason: walk }
      return { action: 'experiment', result: tr('Пробная сборка', 'Experiment'),
        effect: tr('Если подойдут, уйдёт по 1 штуке. При неудаче обе останутся.',
          'A match uses 1 of each. If they don’t fit, keep both.') }
    }
    return { reason: mismatch }
  }
  if (a === 'coat' || b === 'coat') {
    const part = a === 'coat' ? b : a
    if (part !== liningWire || !story() || !bag.neural || !bag.hasLayer('coat') || !bag.portions(part) ||
        bag.lent.has(part) || !combine.fitCoat) return { reason: mismatch }
    if (bag.fitted('coat')) return { reason: tr('Уже установлено', 'Already fitted') }
    if (!combine.canLine?.()) return { reason: bag.knows('pale-stitches') || bag.knows('four-stitches')
      ? tr('Петельки у листка бесцветные', 'The stitches by the leaf are pale') : mismatch }
    if (s.mode !== 'walk') return { reason: walk }
    return { action: 'fitCoat', part, result: tr(...linedName) }
  }
  if (a === 'watch' || b === 'watch') {
    const part = a === 'watch' ? b : a, pos = watchParts.indexOf(part)
    if (!story() || !combine.fitWatch || pos < 0 || !bag.portions(part)) return { reason: mismatch }
    if (!bag.noticedRepeat) {
      if (!(bag.threadMask & (1 << pos))) return { reason: mismatch }
      const today = bag.checkedDate && bag.checkedDate === s.watch?.day
      return {
        reason: today ? tr('В окошке даты — 14', '14 in the date window') : tr('У окошка даты две риски', 'Two notches by the date window'),
        trace: tr('Контакты совпали. Медная дорожка ведёт к дате.', 'The contacts line up. A copper trace runs to the date.'),
      }
    }
    if (pos < bag.watchGrade) return { reason: tr('Уже установлено', 'Already fitted') }
    if (pos !== bag.watchGrade) return { reason: tr('Нужна первая доработка', 'Needs the first upgrade') }
    if (s.mode !== 'walk') return { reason: walk }
    if (bag.wornTools().watch !== 'watch') return { reason: tr('Сначала наденьте часы', 'Wear the watch first') }
    const result = tr('Часовой механизм', 'Watch movement') + (pos ? ' · II' : ' · I')
    return { action: 'fitWatch', part, result }
  }
  const [host, part] = a === deckId || a === dialId ? [a, b] : [b, a]
  const strap = host === deckId && part === 'backpack'
  if (host === part || !bag.portions(host) || !(strap ? bag.hasPack : bag.portions(part))) return { reason: mismatch }
  if (host === dialId && sockets.includes(part) && story() && combine.fitDial) {
    const pos = sockets.indexOf(part)
    if (pos < bag.dial) return { reason: tr('Уже установлено', 'Already fitted') }
    if (pos !== bag.dial || s.dial !== bag.dial) return { reason: tr('Не тот разъём', 'Wrong socket') }
    if (s.mode !== 'walk') return { reason: walk }
    const result = tr(...socketMarks[pos])
    return { action: 'socket', part, result }
  }
  if (host !== deckId) return { reason: mismatch }
  if (strap) {
    const fit = s.deck?.fit
    const action = bag.receiver ? 'detachReceiver' : 'attachReceiver'
    if (!story() || !combine[action] || !toolOf(host, fit)?.far) return { reason: mismatch }
    if (s.mode !== 'walk') return { reason: walk }
    if (!bag.pack) return { reason: tr('Сначала наденьте рюкзак', 'Equip backpack first') }
    const player = combine.music?.()
    if (!s.deck.mine || s.tapes || s.deck.swap > 0 || player && (!player.mine() || !player.handy()))
      return { reason: tr('Приёмник занят', 'Receiver busy') }
    const result = bag.receiver ? tr('Снять с лямки', 'Detach from strap') : tr('Закрепить на лямке', 'Attach to strap')
    return { action, part, fit, result }
  }
  const tape = isTape(part), index = fitting(host, part)
  if (tape ? !combine.changeTape : !combine.fitPart || index === undefined) return { reason: mismatch }
  if (s.mode !== 'walk') return { reason: walk }
  const player = combine.music?.()
  if (!player?.mine() || !player.handy()) return { reason: tr('Магнитофон занят', 'Player busy') }
  const back = tape ? tapeIds[s.deck.tape] : fitIds[s.deck.fit]
  if (back === part) return { reason: tr('Уже внутри', 'Already inside') }
  if (tape) return { action: 'insert', part, back, result: tr('Вставить и играть', 'Insert and play') }
  return { action: 'refit', part, back, result: tr(...toolOf(host, index).name) }
}

// carried() keeps individual tapes and parts distinct and includes clipped
// tools. The rest of the clothing can be worn or stowed, never both.
export function combineChoices(s, bag, id, combine) {
  const items = carried(s, bag, false).filter(item => !item.wear && item.count !== 0 && !isRest(item.id))
  for (const key of bag.rests()) items.push({ id: key, name: inspectionName(key), count: bag.amount(key) })
  if (combine.craft && isRest(id)) for (const key of projectIds) {
    if (key === 'light') continue // already in gear
    const grade = bag.craftGrade(key)
    if (grade && canCraft(bag, key, grade + 1, id))
      items.push({ id: key, name: receiverName(s, key, bag), art: craftArt(key, grade) })
  }
  const gear = ['watch', 'light']
  if (bag.hasToken) gear.push('token')
  if (heldHelmet(s)) gear.push('helmet')
  if (bag.hasPack) gear.push('backpack')
  for (const pair of shoeRack) if (bag.hasPair(pair.id)) gear.push(pair.id)
  for (const layer of layerRack) if (bag.hasLayer(layer.id)) gear.push(layer.id)
  for (const key of gear) {
    const shape = key === 'helmet' ? HardHat : key === 'backpack' ? Backpack : Footprints
    const art = key === 'token' ? tokenArt : garmentArt(key, 0, bag.hasLayer(key))
    items.push({ id: key, name: receiverName(s, key, bag), art, shape })
  }
  const rank = item => item.action === 'experiment' || item.trace ? 1 : item.action ? 0 : 2
  return items.filter(item => item.id !== id)
    .map(item => ({ ...item, ...pairing(s, bag, id, item.id, combine) }))
    .sort((a, b) => rank(a) - rank(b))
}

// A handover, day change or a late reply from the host can invalidate the
// preview. Don't substitute another part or displace a different cassette.
export function joinPair(s, bag, id, selected, combine) {
  const plan = pairing(s, bag, id, selected.id, combine, true)
  if (selected.action === 'experiment') return plan.action === 'experiment' &&
    combine.craft(plan.project, plan.fit, plan.part, plan.base)
  if (!plan.action || plan.action !== selected.action || plan.part !== selected.part ||
      plan.back !== selected.back || plan.fit !== selected.fit) return false
  if (plan.action === 'bake') return combine.bake()
  if (plan.action === 'skewer') return combine.skewer(plan.part)
  if (plan.action === 'craft') return plan.project === selected.project && plan.base === selected.base &&
    combine.craft(plan.project, plan.fit, plan.part, plan.base)
  if (plan.action === 'fitWatch' || plan.action === 'fitCoat') return combine[plan.action](plan.part)
  if (plan.action === 'attachReceiver' || plan.action === 'detachReceiver') return combine[plan.action]()
  if (plan.action === 'socket') {
    const before = bag.dial
    combine.fitDial(plan.part)
    if (bag.dial !== before + 1) return false
    combine.refresh?.()
    return true
  }
  const done = plan.action === 'insert' ? combine.changeTape(tapeNumber(plan.part)) : combine.fitPart(plan.part)
  if (!done || done === 'refused') return false
  if (s.food === plan.part) combine.hold?.(bag.receiver ? null : deckId)
  return true
}

export function inspectCombine({ panel, s, bag, icon, combine, id, close }) {
  if (!combine) return
  const host = panel.querySelector('[data-combine-host]')
  const title = tr('Соединить', 'Combine')
  host.innerHTML = `<button data-combine aria-label="${title}" aria-keyshortcuts="C" title="${title} · C"
    aria-expanded="false">${icon(Combine, 19)}<span>${title} · C</span></button>`
  const toggle = host.firstElementChild
  let menu, observer, frame, page, pages, selected, choices, covered, feedback, line
  const liningAvailable = () => (id === 'coat' || id === liningWire) && !!(bag.neural && combine.canLine?.())
  const active = () => panel.isConnected && panel.closest('dialog')?.open && panel.dataset.item === id
  const turn = by => {
    if (page + by < 0 || page + by >= pages) return
    page += by
    selected = null
    feedback = ''
    draw()
  }
  function dismiss() {
    if (!menu) return
    observer.disconnect()
    cancelAnimationFrame(frame)
    menu.remove()
    menu = null
    for (const sibling of covered) sibling.inert = false
    toggle.setAttribute('aria-expanded', 'false')
    if (active()) toggle.focus({ preventScroll: true })
  }
  function draw() {
    if (!menu) return
    const list = menu.querySelector('.combineList')
    const cols = list.clientWidth >= 460 ? 2 : 1
    const size = cols * Math.max(1, Math.floor((list.clientHeight + 8) / 74))
    pages = Math.max(1, Math.ceil(choices.length / size))
    page = selected ? Math.floor(choices.indexOf(selected) / size) : Math.min(page, pages - 1)
    menu.querySelector('[data-pair-prev]').disabled = page === 0
    menu.querySelector('[data-pair-next]').disabled = page + 1 === pages
    menu.querySelector('.combinePage').textContent = (page + 1) + ' / ' + pages
    menu.querySelector('.combinePages').hidden = pages <= 1
    list.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`
    list.innerHTML = choices.slice(page * size, (page + 1) * size).map(item => {
      const count = item.count > 1 ? ' × ' + item.count : ''
      return `<button data-pair="${item.id}" aria-pressed="${selected === item}" ${item.reason ? 'disabled' : ''}>
        ${item.art || itemPicture(item.id) || icon(item.shape || Package, 28)}
        <span>${item.name}${count}<small>${item.reason || item.result}</small></span></button>`
    }).join('')
    describe()
  }
  // Do not ask the crafting system which experiment would work. The visible
  // choice alone determines its drawing, just as it determines the caption.
  function preview() {
    const picture = key => itemPicture(key) || garmentArt(key, 0, bag.hasLayer(key)) || icon(Package, 24)
    const first = picture(id)
    if (!selected) return first
    const pair = first + icon(Plus, 14) + (selected.art || picture(selected.id))
    const result = selected.action === 'craft' ? craftArt(selected.project, selected.fit)
      : selected.action === 'experiment' ? '<b>?</b>'
      : selected.action === 'bake' ? picture(pieId)
      : selected.action === 'skewer' ? '<i class="skewerPreview">' + picture(selected.part) + '</i>'
      : selected.action === 'insert' ? icon(Play, 21) : icon(Check, 21)
    return pair + icon(ArrowRight, 16) + result +
      (selected.back ? icon(Backpack, 15) + picture(selected.back) : '')
  }
  let lastPreview
  function describe() {
    const strip = menu.querySelector('.pairPreview')
    if (!strip.childElementCount || selected !== lastPreview) {
      strip.innerHTML = preview()
      lastPreview = selected
    }
    const action = menu.querySelector('[data-join]')
    action.disabled = !selected
    action.textContent = selected?.action === 'insert' ? tr('Играть', 'Play')
      : selected?.action === 'bake' ? tr('Испечь', 'Bake')
      : selected?.action === 'skewer' ? tr('Насадить', 'Skewer')
      : selected?.action === 'craft' ? tr('Собрать', 'Craft')
      : selected?.action === 'experiment' ? tr('Пробовать', 'Try')
      : selected?.action === 'attachReceiver' ? tr('Закрепить', 'Attach')
      : selected?.action === 'detachReceiver' ? tr('Снять', 'Detach') : tr('Установить', 'Fit')
    const status = menu.querySelector('[role=status]')
    if (selected?.effect) status.textContent = selected.effect
    else if (selected) {
      status.textContent = selected.name + (selected.back ?
        tr(' · В карманы — ', ' · To pockets — ') + inspectionName(selected.back) : ' → ' + selected.result)
    } else if (feedback) status.textContent = feedback
    else status.textContent = choices.some(item => item.action)
      ? tr('С чем соединить?', 'Choose an item to combine.')
      : choices[0]?.trace ?? tr('Подходящих вещей при себе нет.', 'Nothing you have fits.')
  }
  function open() {
    if (menu || !active()) return
    page = 0
    selected = null
    feedback = ''
    line = liningAvailable()
    choices = combineChoices(s, bag, id, combine)
    menu = document.createElement('div')
    menu.className = 'combineShade'
    menu.setAttribute('role', 'dialog')
    menu.setAttribute('aria-modal', 'true')
    menu.setAttribute('aria-label', title)
    const button = (key, shape, name) => `<button data-pair-${key} aria-label="${name}">${icon(shape, 19)}</button>`
    menu.innerHTML = `<section class="combineBox">
      <div class="combineHeading"><span class="pairPreview" aria-hidden="true"></span><h3>${receiverName(s, id, bag)}</h3>
        ${button('close', X, tr('Назад', 'Back'))}</div>
      <div class="combineList"></div>
      <div class="combinePages">
        ${button('prev', ChevronLeft, tr('Назад', 'Previous page'))}
        <span class="combinePage"></span>
        ${button('next', ChevronRight, tr('Далее', 'Next page'))}
      </div>
      <div class="combineConfirm"><span role="status"></span><button data-join disabled></button></div>
    </section>`
    covered = [...panel.children].filter(sibling => !sibling.inert)
    for (const sibling of covered) sibling.inert = true
    panel.append(menu)
    toggle.setAttribute('aria-expanded', 'true')
    menu.onclick = e => {
      e.stopPropagation()
      if (e.target === menu) return dismiss()
      const button = e.target.closest('button')
      if (!menu || !active() || !button || button.disabled) return
      const data = button.dataset
      if ('pairClose' in data) return dismiss()
      if ('pairPrev' in data) return turn(-1)
      if ('pairNext' in data) return turn(1)
      if (data.pair) {
        feedback = ''
        selected = choices.find(item => item.id === data.pair && item.action)
        for (const row of menu.querySelectorAll('[data-pair]')) row.setAttribute('aria-pressed', String(row === button))
        describe()
      } else if ('join' in data && selected) {
        const experiment = selected.action === 'experiment'
        button.disabled = true
        if (joinPair(s, bag, id, selected, combine)) {
          dismiss()
          close()
          return
        }
        selected = null
        choices = combineChoices(s, bag, id, combine)
        feedback = experiment ?
          tr('Не получилось. Материалы не потрачены.', 'No luck. No materials used.') :
          tr('Не получилось. Проверьте вещи.', 'Couldn’t fit that. Check your items.')
        draw()
      }
    }
    // Showing or hiding the page controls changes the list's own height.
    // Let layout settle before redrawing in response to that change.
    draw()
    observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(draw)
    })
    observer.observe(menu.querySelector('.combineList'))
    menu.querySelector('[data-pair-close]').focus({ preventScroll: true })
  }
  toggle.onclick = open
  return {
    get showing() { return !!menu },
    syncLine() {
      if (!menu || !active()) return
      const live = liningAvailable()
      if (live === line) return
      line = live
      const focused = document.activeElement?.dataset.pair
      choices = combineChoices(s, bag, id, combine)
      selected = choices.find(item => item.id === selected?.id && item.action)
      feedback = ''
      draw()
      if (focused) {
        const target = [...menu.querySelectorAll('[data-pair]:enabled')].find(b => b.dataset.pair === focused)
          ?? menu.querySelector('[data-pair-close]')
        target.focus({ preventScroll: true })
      }
    },
    key(k) {
      if (!menu && k !== 'c') return false
      if (!menu) open()
      else if (['c', 'escape', 'r'].includes(k)) dismiss()
      else if (['pageup', 'arrowleft'].includes(k)) turn(-1)
      else if (['pagedown', 'arrowright'].includes(k)) turn(1)
      else return !['tab', 'enter', ' '].includes(k)
      return true
    },
    dispose() {
      dismiss()
      toggle.remove()
    },
  }
}

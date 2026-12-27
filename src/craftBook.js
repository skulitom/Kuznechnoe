import { ArrowLeft, BookOpen, Check, Crosshair, Hammer, LockKeyhole, Navigation, PanelsTopLeft, PawPrint, Wallet } from 'lucide'
import { craftArt } from './craftArt.js'
import { canCraft, craftStep, matchesPart, projectIds, projects } from './craftPlan.js'
import { moneyBook, townGuide } from './craftJournal.js'
import { finderView, organizerView } from './fieldTools.js'
import { story } from './gameMode.js'
import { tr } from './language.js'

const materials = {
  tetrad: [['Лист тетради', 'Notebook page'], ['Тетради есть на стеллаже в «Продуктах» у станции.', 'Find school notebooks on the rack at the station grocery.']],
  sticks: [['Палка', 'Stick'], ['Ищите под деревьями в лесу.', 'Look under trees in the woods.']],
  wrapper: [['Обёртка', 'Wrapper'], ['Доешьте шоколадку «Алёнка».', 'Finish an Alyonka chocolate bar.']],
  carton: [['Пакет от молока', 'Empty carton'], ['Допейте молоко из пакета.', 'Finish a carton of milk.']],
  pack: [['Пустая пачка', 'Empty packet'], ['Доешьте пачку сухариков.', 'Finish a packet of croutons.']],
  bottle: [['Пустая бутылка', 'Empty bottle'], ['Допейте лимонад или воду.', 'Finish a bottle of water or soda.']],
  jar: [['Стеклянная банка', 'Empty jar'], ['Доешьте мёд, варенье или огурцы из банки.', 'Finish a jar of honey, jam or pickles.']],
  tin: [['Жестянка', 'Empty tin'], ['Доешьте горошек или сгущёнку.', 'Finish a tin of peas or condensed milk.']],
  cup: [['Пустой стаканчик', 'Empty cup'], ['Доешьте йогурт «Чудо» или сметану.', 'Finish a Chudo yogurt or sour cream.']],
}
const tools = {
  light: ['Фонарик', 'Flashlight'],
  pouch: ['Подсумок', 'Belt pouch'],
  pole: ['Посох', 'Walking pole'],
  tracker: ['Поиск кошек', 'Cat tracker'],
  laser: ['Указка', 'Laser pointer'],
  guide: ['Путеводитель', 'Town guide'],
  ledger: ['Книга учёта', 'Ledger'],
  organizer: ['Органайзер', 'Organizer'],
  finder: ['Искатель', 'Finder'],
  wraps: ['Накладки', 'Climbing wraps'],
  pads: ['Наколенники', 'Knee pads'],
  sling: ['Сачок', 'Catching sling'],
}

// One card per tool. The material is an exact inventory id by the time the
// button is drawn, so clicking it can never spend a replacement after a trade.
export function craftBook(s, bag, icon, reading, bearing, inside, finder) {
  const available = projectIds.filter(id => id !== 'ledger' || story())
  const head = (title, filter = '') => `<div class="craftHead">
    <button data-craft-back aria-label="${reading ? tr('К сборке', 'Back to crafting') : tr('К инвентарю', 'Back to inventory')}">${icon(ArrowLeft, 19)}</button>
    <h2>${title}</h2>${filter}
  </div>`
  const way = spot => s.mode === 'walk' ? bearing(spot) : ''
  if (reading && bag.craftGrade(reading)) {
    const body = reading === 'finder' ? finderView(s, bag, icon, finder) :
      reading === 'organizer' ? organizerView(s, bag, icon) :
      reading === 'guide' ? townGuide(s, bag, icon, way) : moneyBook(bag, icon, way, inside)
    return `${head(tr(...tools[reading]))}<section class="craftBody craftJournal">${body}</section>`
  }
  const readers = { tracker: PawPrint, guide: BookOpen, ledger: Wallet, organizer: PanelsTopLeft, finder: Navigation }
  const shortcut = (id, small = false) => {
    if (!bag.craftGrade(id)) return ''
    if (id === 'laser') {
      const label = s.laserOn ? tr('Убрать', 'Stow') : tr('Взять', 'Use')
      return `<button data-laser aria-pressed="${!!s.laserOn}" ${s.mode === 'walk' ? '' : 'disabled'}>${icon(Crosshair, 16)}${small ? label : tr('Указка', 'Laser') + ' · ' + label}</button>`
    }
    if (!readers[id]) return ''
    const label = id === 'tracker' ? tr('Кошки', 'Cats') : tr(...tools[id])
    const link = id === 'tracker' ? 'data-app="cats"' : `data-read="${id}"`
    return `<button ${link}>${icon(readers[id], 16)}${small ? tr('Открыть', 'Open') : label}</button>`
  }
  const shortcuts = available.map(id => shortcut(id)).join('')
  const empties = bag.rests().filter(id => !bag.lent.has(id))
  const walking = s.mode === 'walk'
  let readyCount = 0
  const card = id => {
    const grade = bag.craftGrade(id)
    const complete = grade === projects[id].length
    const next = craftStep(id, grade + 1)
    const find = kind => empties.find(p => matchesPart(p, kind))
    const part = next && find(next.material)
    const base = next?.base === 'carton' ? find('carton') : next?.base
    const ready = walking && part && canCraft(bag, id, grade + 1, part, base)
    if (ready) readyCount++
    const missing = []
    function row(step, index) {
      const made = index < grade, locked = index > grade
      const cost = kind => {
        const have = (kind === 'sticks' || kind === 'tetrad') ? bag.stackSize(kind) > 0 && !bag.lent.has(kind) : !!find(kind)
        if (!have && !locked) missing.push(tr(...materials[kind][1]))
        return `<span class="${!locked && have ? 'supplied' : ''}">${!locked && have ? icon(Check, 13) : ''}1 × ${tr(...materials[kind][0])}</span>`
      }
      return `<li class="${made ? 'done' : locked ? 'later' : 'now'}">
        <i>${made ? icon(Check, 16) : locked ? icon(LockKeyhole, 13) : index + 1}</i>
        <div><b>${tr(...step.name)}</b><p>${tr(...step.effect)}</p>
        ${made ? '' : `<div class="craftCost">${materials[step.base] ? cost(step.base) : ''}${cost(step.material)}</div>`}</div>
      </li>`
    }
    const steps = projects[id].map(row).join('')
    const action = grade || id === 'light' ? tr('Улучшить', 'Upgrade') : tr('Собрать', 'Craft')
    const label = next ? tr(...next.name) : tr(...tools[id])
    return `<article data-project="${id}" tabindex="-1">
      <div class="craftTitle"><div><h3>${tr(...tools[id])}</h3><span>${grade} / ${projects[id].length}</span>${shortcut(id, true)}</div>
        ${craftArt(id, grade || 1)}</div>
      <ol>${steps}</ol>
      <div class="craftAction">
        ${complete ? `<strong>${icon(Check, 16)}${tr('Готово', 'Fully upgraded')}</strong>` :
          `<p>${walking ? missing.join(' ') : tr('Перейдите в прогулку.', 'Switch to Walk to craft.')}</p>
          <button data-make="${id}" data-grade="${grade + 1}" data-part="${part ?? ''}" data-base="${base ?? ''}" ${ready ? '' : 'disabled'}
            aria-label="${action} · ${label}">${icon(Hammer, 16)}${action}</button>`}
      </div>
    </article>`
  }
  const cards = available.map(card).join('')
  const filter = !walking ? '' : `<button data-ready-only aria-pressed="false" ${readyCount ? '' : 'disabled'}
    title="${tr('Показать только доступные рецепты', 'Show only recipes you can make now')}">
    ${tr('Доступно', 'Ready')}<b>${readyCount}</b></button>`
  return `${head(tr('Мастерская', 'Crafting'), filter)}<section class="craftBody">
    ${shortcuts ? `<div class="craftLinks">${shortcuts}</div>` : ''}
    <p role="status">${tr('Инструменты не занимают ячеек. Откройте записи здесь, а для фонарика нажмите F.',
      'Tools take no bag space. Read your notes here and press F to use the flashlight.')}</p>
    <div class="craftCards">${cards}</div>
  </section>`
}

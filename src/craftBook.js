import { ArrowLeft, BookOpen, Check, ChevronDown, CookingPot, Crosshair, Droplet, FlagTriangleRight, Flame, Footprints, Hammer, Info, LockKeyhole, Navigation, NotebookPen, PackageOpen, PanelsTopLeft, PawPrint, Pin, Plus, Search, ShoppingBasket, Wallet } from 'lucide'
import { craftArt } from './craftArt.js'
import { craftBenefit } from './craftBenefits.js'
import { materialArt } from './craftMaterials.js'
import { canCraft, craftAvailable, craftStep, matchesPart, projectIds, projects, usedContainer } from './craftPlan.js'
import { creelView, moneyBook, townGuide } from './craftJournal.js'
import { diaryView } from './catDiary.js'
import { recipeBox } from './recipeBox.js'
import { beaconView, finderView, organizerView } from './fieldTools.js'
import { flaskOptions } from './flask.js'
import { story } from './gameMode.js'
import { tishkaSeen } from './tishkaCase.js'
import { tr } from './language.js'
import { sketchPairs } from './summitRiddles.js'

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
  signal: ['Сигнальный свисток', 'Signal whistle'],
  laser: ['Указка', 'Laser pointer'],
  guide: ['Путеводитель', 'Town guide'],
  ledger: ['Книга учёта', 'Ledger'],
  organizer: ['Органайзер', 'Organizer'],
  finder: ['Искатель', 'Finder'],
  wraps: ['Накладки', 'Climbing wraps'],
  pads: ['Наколенники', 'Knee pads'],
  sling: ['Сачок', 'Catching sling'],
  roll: ['Пенал', 'Parts roll'],
  flask: ['Фляга', 'Trail flask'],
  viewer: ['Лупа для купюр', 'Banknote lens'],
  bite: ['Сигнализатор', 'Bite indicator'],
  beacon: ['Флажок', 'Rally flag'],
  diary: ['Дневник кошек', 'Cat diary'],
  cleats: ['Ледоступы', 'Cleats'],
  creel: ['Корзина для рыбы', 'Fish creel'],
  cookbook: ['Коробка рецептов', 'Recipe box'],
  fins: ['Ласты', 'Swim fins'],
  guard: ['Подставка', 'Skewer rest'],
  scope: ['Насадка', 'Binocular lens'],
}

// The refreshed card already previews the next grade. Show the actual
// ingredients and the item that just went into the bag in the header.
export function craftResult(id, grade, icon) {
  const step = craftStep(id, grade)
  return `<span class="craftStamp fresh">
    <span class="craftAssembly" aria-hidden="true">
      ${materialArt(step.base)}${materialArt(step.material)}${craftArt(id, grade)}
      <i>${icon(Check, 13)}</i>
    </span>
    <span class="craftMade">${tr('Готово · ', 'Made · ')}${tr(...step.name)}</span>
  </span>`
}

// One card per tool. The material is an exact inventory id by the time the
// button is drawn, so clicking it can never spend a replacement after a trade.
export function craftBook(s, bag, icon, reading, bearing, inside, finder, fresh = new Set()) {
  const available = projectIds.filter(craftAvailable)
  const pins = bag.craftGrade('roll') ? [...bag.partsRoll().reserved.keys()] : []
  const head = (title, filter = '') => `<div class="craftHead">
    <button data-craft-back aria-label="${reading ? tr('К сборке', 'Back to crafting') : tr('К инвентарю', 'Back to inventory')}">${icon(ArrowLeft, 19)}</button>
    <h2>${title}</h2>${filter ? '<span class="craftResult" role="status" aria-atomic="true"></span>' : ''}${filter}
  </div>`
  const way = spot => s.mode === 'walk' && bearing ? bearing(spot) : ''
  if (reading && (bag.craftGrade(reading) || reading === 'beacon')) {
    const body = reading === 'roll' ? rollView(bag, icon) :
      reading === 'flask' ? flaskView(s, bag, icon) :
      reading === 'beacon' ? beaconView(s, bag, icon, finder) :
      reading === 'cookbook' ? recipeBox(bag, icon, way) :
      reading === 'creel' ? creelView(bag, icon, way, inside) :
      reading === 'diary' ? diaryView(s, bag, icon, finder) :
      reading === 'finder' ? finderView(s, bag, icon, finder) :
      reading === 'organizer' ? organizerView(s, bag, icon) :
      reading === 'guide' ? townGuide(s, bag, icon, way) : moneyBook(bag, icon, way, inside)
    return `${head(tr(...tools[reading]))}<section class="craftBody craftJournal">${body}</section>`
  }
  const readers = { tracker: PawPrint, guide: BookOpen, ledger: Wallet, organizer: PanelsTopLeft, finder: Navigation, roll: PackageOpen, flask: Droplet, beacon: FlagTriangleRight, diary: PawPrint,
    creel: ShoppingBasket, cookbook: CookingPot }
  const shortcut = (id, small = false) => {
    if (!bag.craftGrade(id)) {
      if (id !== 'beacon' || small || !finder?.beacons?.().length) return ''
      return `<button data-read="beacon">${icon(FlagTriangleRight, 16)}${tr('Общие флажки', 'Shared flags')}</button>`
    }
    if (id === 'cleats') {
      const label = s.cleatsGrade ? tr('Снять', 'Remove') : tr('Надеть', 'Fit')
      return `<button data-cleats aria-pressed="${!!s.cleatsGrade}" ${s.mode === 'walk' ? '' : 'disabled'}>${icon(Footprints, 16)}${small ? label : tr(...tools[id]) + ' · ' + label}</button>`
    }
    if (id === 'viewer') {
      const label = s.viewerGrade ? tr('Убрать', 'Stow') : tr('Взять', 'Use')
      return `<button data-viewer aria-pressed="${!!s.viewerGrade}" ${s.mode === 'walk' ? '' : 'disabled'}>${icon(Search, 16)}${small ? label : tr('Лупа', 'Lens') + ' · ' + label}</button>`
    }
    if (id === 'laser') {
      const label = s.laserOn ? tr('Убрать', 'Stow') : tr('Взять', 'Use')
      return `<button data-laser aria-pressed="${!!s.laserOn}" ${s.mode === 'walk' ? '' : 'disabled'}>${icon(Crosshair, 16)}${small ? label : tr('Указка', 'Laser') + ' · ' + label}</button>`
    }
    if (id === 'signal') {
      if (!small && bag.craftGrade('tracker')) return ''
      return `<button data-app="cats" data-call-album>${icon(PawPrint, 16)}${tr('Кошки', 'Cats')}</button>`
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
    const base = usedContainer(next?.base) ? find(next.base) : next?.base
    const ready = walking && part && canCraft(bag, id, grade + 1, part, base)
    if (ready) readyCount++
    const missing = []
    function ingredient(kind) {
      const tool = !materials[kind]
      const have = tool || (kind === 'sticks' || kind === 'tetrad'
        ? bag.stackSize(kind) > 0 && !bag.lent.has(kind) : !!find(kind))
      const name = tr(...(tool ? tools[kind] : materials[kind][0]))
      if (!have) missing.push(kind)
      const count = have ? '1/1' : '0/1'
      const picture = `<span>${materialArt(kind)}<small>${have ? icon(Check, 12) : ''}${count}</small></span>`
      if (have) return `<div class="craftPart supplied" data-supplied="${kind}" title="${name}">${picture}${name}</div>`
      return `<button class="craftPart needed" data-ingredient="${kind}" aria-expanded="false" aria-controls="clue-${id}" title="${name}"
        aria-label="${name} · ${count} · ${tr('Где найти?', 'Where to find it')}" data-hint="${tr(...materials[kind][1])}">
        ${picture}<i aria-hidden="true">?</i>${name}</button>`
    }
    const cost = next ? `<div class="craftCost">
      ${ingredient(next.base)}${icon(Plus, 18)}${ingredient(next.material)}
    </div>` : ''
    const action = grade || id === 'light' ? tr('Улучшить', 'Upgrade') : tr('Собрать', 'Craft')
    const label = next ? tr(...next.name) : tr(...tools[id])
    const badge = fresh.has(id) && !grade ? `<small data-new-recipe>${tr('Новое', 'New')}</small>` : ''
    const preview = complete ? grade : grade + 1
    const stages = projects[id].map((step, index) => {
      const made = index < grade, locked = index > grade
      return `<li class="${made ? 'done' : locked ? 'later' : 'now'}">
        <i>${made ? icon(Check, 16) : locked ? icon(LockKeyhole, 13) : index + 1}</i>
        <div><b>${tr(...step.name)}</b><p>${tr(...step.effect)}</p>
          ${locked ? `<span>${materialArt(step.material)}+ 1 × ${tr(...materials[step.material][0])}</span>` : ''}
        </div>
      </li>`
    }).join('')
    return `<article data-project="${id}" tabindex="-1">
      <div class="craftRecipe">
        <div class="craftTitle">
          <div>
            <div class="craftLevel">
              <meter min="0" max="${projects[id].length}" value="${grade}" aria-label="${tr('Уровень', 'Level')}"></meter>
              ${grade} / ${projects[id].length}${pins.includes(id) ? icon(Pin, 14) : ''}${badge}
            </div>
            <h3>${tr(...tools[id])}</h3>
            <div class="craftBenefit">${craftBenefit(id, preview)}</div>
            ${shortcut(id, true)}
          </div>
          ${craftArt(id, preview)}
        </div>
        ${cost}
      </div>
      ${missing.length ? `<p class="craftClue" id="clue-${id}" aria-live="polite"></p>` : ''}
      <div class="craftAction">
        <details>
          <summary aria-label="${tr('Детали', 'Details')} · ${tr(...tools[id])}">${icon(Info, 16)}${tr('Детали', 'Details')}${icon(ChevronDown, 14)}</summary>
          ${missing.map(kind => `<div class="craftSource">${materialArt(kind)}${tr(...materials[kind][1])}</div>`).join('')}
          <ol>${stages}</ol>
          <p class="craftStorage">${tr('Инструменты не занимают ячеек.', 'Tools take no bag space.')}</p>
        </details>
        ${complete ? `<strong>${icon(Check, 16)}${tr('Готово', 'Fully upgraded')}</strong>` :
          `<button data-make="${id}" data-grade="${grade + 1}" data-part="${part ?? ''}" data-base="${base ?? ''}" ${ready ? '' : 'disabled'}
            aria-label="${action} · ${label}">${icon(Hammer, 16)}${action}</button>`}
      </div>
    </article>`
  }
  const known = available.filter(bag.knowsRecipe)
  const drawings = Object.entries(sketchPairs).filter(([id, pair]) => !bag.knowsRecipe(id) &&
    (!story() || pair.some(top => bag.solvedSketch(top) || bag.signed.has(top)))).length
  const missingCat = !bag.knowsRecipe('signal') && (!story() || tishkaSeen(bag))
  const hidden = drawings + Number(missingCat)
  const hints = hidden ? `<details class="craftHints">
    <summary>${icon(NotebookPen, 15)}${story() ? tr('Наброски', 'Sketches') : tr('Тайные рецепты', 'Hidden recipes')} · ${hidden}</summary>
    ${drawings ? `<p>${story() ? tr('На листке из коробки видны продавленные линии.', 'There are dents in the slip from the tin.') :
      tr('Осмотрите пустую упаковку и попробуйте соединить её с другой. Или ищите листки в тетрадях на вершинах. Две половины рисунка откроют рецепт.',
      'Inspect an empty container and try combining it with another. Or follow pencil marks in the summit notebooks. Two halves of a sketch reveal a recipe.')}</p>
    <button data-app="summits">${icon(FlagTriangleRight, 15)}${tr('Вершины', 'Summits')}</button>` : ''}
    ${missingCat ? `<p data-cat-lead>${story() ? tr('Кошки → Пропавшие · Тишка', 'Cats → Missing · Tishka') :
      tr('На крыльце дома 4 по улице Новостроек остались следы лап. Куда они ведут? Загляните в «Кошки → Пропавшие».',
      'Pawprints on the porch at 4 Novostroyek. Where do they lead? Check Cats → Missing as you go.')}</p>` : ''}
  </details>` : ''
  const others = known.filter(id => !pins.includes(id)).sort((a, b) => fresh.has(b) - fresh.has(a))
  const cards = [...pins, ...others].map(card).join('')
  const filter = !walking || !cards ? '' : `<button data-ready-only aria-pressed="false" ${readyCount ? '' : 'disabled'}
    title="${tr('Показать только доступные рецепты', 'Show only recipes you can make now')}">
    ${tr('Доступно', 'Ready')}<b>${readyCount}</b></button>`
  return `${head(tr('Мастерская', 'Crafting'), filter)}<section class="craftBody">
    ${shortcuts ? `<div class="craftLinks">${shortcuts}</div>` : ''}
    ${cards ? `<div class="craftOverview">
      <div class="craftCount" title="${tr('Открыто рецептов', 'Recipes found')}">
        ${icon(BookOpen, 17)}<b>${known.length} / ${available.length}</b>
        <progress value="${known.length}" max="${available.length}" aria-label="${tr('Открыто рецептов', 'Recipes found')}"></progress>
      </div>
      ${hints}
    </div>
    <p role="status">${walking ? '' : tr('Перейдите в прогулку.', 'Switch to Walk to craft.')}</p>
    <div class="craftCards">${cards}</div>` : firstRecipe() + hints}
  </section>`
}

function firstRecipe() {
  const hints = [
    ['sticks', 'Палка из леса', 'Stick from the woods'],
    ['carton', 'Пакет из-под молока', 'Empty milk carton'],
    ['tetrad', 'Тетрадь из «Продуктов» у станции', 'Notebook from the station grocery'],
  ]
  return `<div class="craftEmpty">
    <h3>${tr('Как открыть первый рецепт', 'Find your first recipe')}</h3>
    <p role="status">${tr('Найдите любой из этих материалов.', 'Find any one of these materials.')}</p>
    <ul>${hints.map(([kind, ru, en]) => `<li>${materialArt(kind)}${tr(ru, en)}</li>`).join('')}</ul>
  </div>`
}

export function rollView(bag, icon) {
  const limit = bag.craftGrade('roll')
  const { reserved } = bag.partsRoll()
  const project = id => {
    const grade = bag.craftGrade(id)
    const next = craftStep(id, grade + 1)
    if (!next) return ''
    const parts = reserved.get(id)
    const locked = !parts && reserved.size >= limit
    const needs = parts ?? [usedContainer(next.base) && next.base, next.material].filter(Boolean).map(kind => ({ kind }))
    const detail = needs.map(({ kind, part }) => {
      const state = part ? tr('Отложено', 'Kept') : tr('Нужно', 'Need')
      const label = state + ' · ' + tr(...materials[kind][0])
      return `<span class="${part ? 'keptPart' : ''}" role="img" aria-label="${label}" title="${label}">
        ${materialArt(kind)}${part ? icon(Check, 13) : ''}</span>`
    }).join('')
    return `<button data-pin-project="${id}" aria-pressed="${!!parts}" ${locked ? 'disabled' : ''}>
      ${craftArt(id, grade + 1)}<span><b>${tr(...tools[id])}</b><small>${detail}</small></span>
      ${icon(Pin, 18)}</button>`
  }
  const available = projectIds.filter(craftAvailable)
  const list = [...reserved.keys(), ...available.filter(id => bag.knowsRecipe(id) && !reserved.has(id))].map(project).join('')
  const empty = available.every(bag.knowsRecipe) ? tr('Всё собрано.', 'All projects complete.') :
    tr('Найдите новые материалы, чтобы открыть ещё рецепты.', 'Find new materials to discover more recipes.')
  const slots = Array.from({ length: limit }, (_, i) => {
    const id = [...reserved.keys()][i]
    return `<span>${id ? craftArt(id, bag.craftGrade(id) + 1) : icon(Pin, 16)}</span>`
  }).join('')
  return `<div class="fieldTool rollTool">
    <h3>${tr('Закреплено', 'Pinned')}<span class="pinSlots" aria-hidden="true">${slots}</span><small>${reserved.size} / ${limit}</small></h3>
    <details><summary>${icon(Check, 16)}${tr('Сохраняется при сдаче тары', 'Kept on bulk returns')}</summary>
      <p>${tr('Закрепите проект нажатием. Тару с галочкой можно использовать и отдавать друзьям.',
        'Tap a project to pin or unpin. You can still use or give away checked items.')}
        ${limit === 2 ? tr('Сначала откладываем на следующий шаг каждого проекта, затем на улучшения.',
          'The next step of each project takes priority over upgrades.') : ''}</p>
    </details>
    <p role="status">${!list ? empty : ''}</p>
    <div class="partChoices">${list}</div></div>`
}

export function flaskView(s, bag, icon) {
  const grade = bag.craftGrade('flask'), water = bag.flask
  const hot = water?.kind === 'hot'
  const enabled = flaskOptions(s, bag)
  const name = !water ? tr('Пустая фляга', 'Empty flask') : hot ? tr('Горячая вода', 'Hot water') : tr('Холодная вода', 'Cool water')
  const option = (action, shape, label) => `<button data-flask="${action}" ${enabled[action] ? '' : 'disabled'}>${icon(shape, 17)}${label}</button>`
  const charges = Array.from({ length: grade }, (_, i) =>
    `<i class="${i < water?.left ? 'filled' : ''}">${icon(hot ? Flame : Droplet, 17)}</i>`).join('')
  return `<div class="fieldTool flaskTool">
    <article class="keySet">
      <div class="toolIntro"><span class="canteen ${hot ? 'heated' : ''}" aria-hidden="true">
        ${craftArt('flask', grade)}<span>${charges}</span></span><div>
        <h3>${name}<small>${water?.left ?? 0} / ${grade}</small></h3>
        <p>${!water ? tr('Откройте кран на кухне.', 'Run the kitchen tap.') : hot ?
          tr('Защита от холода +1 · 60 с', 'Cold resistance +1 · 60 s') :
          tr('Защита от жары +1 · 60 с', 'Heat resistance +1 · 60 s')}</p></div></div>
      <div class="keyActions">
        ${option('fill', Droplet, water ? tr('Долить', 'Top up') : tr('Наполнить', 'Fill'))}
        ${option('heat', Flame, tr('Согреть', 'Heat'))}
        ${option('drink', Droplet, tr('Выпить', 'Drink'))}
      </div>
    </article>
    <p role="status">${tr('Наберите воду из крана на кухне. Согрейте у вскипевшего чайника или костра. Утром фляга пуста.',
      'Fill at the running kitchen tap. Heat by a boiling kettle or campfire. The flask empties each morning.')}</p>
  </div>`
}
